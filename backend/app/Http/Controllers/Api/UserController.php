<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class UserController extends Controller
{
    private const PROFILE_FIELDS = ['supervisor_id', 'institution', 'course', 'department', 'start_date', 'end_date', 'skills', 'bio'];

    /** Admin: all users. Supervisor: their interns + other supervisors (for dropdowns). */
    public function index(Request $request)
    {
        $me = $request->user();
        $q = User::query()->with('profile.supervisor')->withCount(['tasks', 'projects'])->orderBy('name');

        if ($request->filled('role')) {
            $q->where('role', $request->role);
        }
        if ($request->filled('search')) {
            $s = '%'.$request->search.'%';
            $q->where(fn ($w) => $w->where('name', 'like', $s)->orWhere('email', 'like', $s));
        }
        if ($me->isSupervisor()) {
            if ($request->boolean('all_interns')) {
                // supervisors may pick any intern when assigning to their project
                $q->where(fn ($w) => $w->where('role', 'intern')->orWhere('role', 'supervisor'));
            } else {
                $ids = $me->visibleInternIds();
                $q->where(fn ($w) => $w->whereIn('id', $ids)->orWhere('role', 'supervisor'));
            }
        }

        return $q->get();
    }

    public function show(Request $request, User $user)
    {
        $this->authorizeView($request->user(), $user);

        return $user->load(['profile.supervisor', 'projects.supervisor', 'tasks.project', 'evaluations.supervisor'])
            ->loadCount(['tasks', 'reports']);
    }

    public function store(Request $request)
    {
        $data = $this->validated($request);
        $user = DB::transaction(function () use ($data) {
            $user = User::create(collect($data)->only(['name', 'email', 'password', 'role', 'phone', 'is_active'])->all());
            if ($user->isIntern()) {
                $user->profile()->create(collect($data)->only(self::PROFILE_FIELDS)->all());
            }

            return $user;
        });

        return response()->json($user->load('profile.supervisor'), 201);
    }

    public function update(Request $request, User $user)
    {
        $data = $this->validated($request, $user);
        if ($user->id === $request->user()->id && isset($data['role']) && $data['role'] !== 'admin') {
            abort(422, 'You cannot remove your own admin role.');
        }
        DB::transaction(function () use ($user, $data) {
            $fields = collect($data)->only(['name', 'email', 'role', 'phone', 'is_active']);
            if (! empty($data['password'])) {
                $fields['password'] = $data['password'];
            }
            $user->update($fields->all());
            if ($user->isIntern()) {
                $user->profile()->updateOrCreate(['user_id' => $user->id], collect($data)->only(self::PROFILE_FIELDS)->all());
            }
        });

        return $user->fresh()->load('profile.supervisor');
    }

    public function destroy(Request $request, User $user)
    {
        if ($user->id === $request->user()->id) {
            abort(422, 'You cannot delete your own account.');
        }
        $user->delete();

        return response()->noContent();
    }

    private function validated(Request $request, ?User $user = null): array
    {
        return $request->validate([
            'name' => 'required|string|max:255',
            'email' => ['required', 'email', 'max:255', Rule::unique('users')->ignore($user?->id)],
            'password' => [$user ? 'nullable' : 'required', 'string', 'min:8'],
            'role' => ['required', Rule::in(['admin', 'supervisor', 'intern'])],
            'phone' => 'nullable|string|max:30',
            'is_active' => 'boolean',
            'supervisor_id' => ['nullable', Rule::exists('users', 'id')->where('role', 'supervisor')],
            'institution' => 'nullable|string|max:255',
            'course' => 'nullable|string|max:255',
            'department' => 'nullable|string|max:255',
            'start_date' => 'nullable|date',
            'end_date' => 'nullable|date|after_or_equal:start_date',
            'skills' => 'nullable|string',
            'bio' => 'nullable|string',
        ]);
    }

    private function authorizeView(User $me, User $target): void
    {
        if ($me->isAdmin() || $me->id === $target->id || $target->isSupervisor()) {
            return;
        }
        $ids = $me->visibleInternIds();
        abort_unless(in_array($target->id, $ids ?? [], true), 403, 'You cannot view this user.');
    }
}
