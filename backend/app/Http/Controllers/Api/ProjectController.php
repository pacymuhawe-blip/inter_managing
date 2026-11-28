<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Project;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class ProjectController extends Controller
{
    public function index(Request $request)
    {
        $ids = $request->user()->visibleProjectIds();
        $q = Project::with(['supervisor:id,name', 'interns:id,name,email'])
            ->withCount(['tasks', 'tasks as done_tasks_count' => fn ($t) => $t->where('status', 'done')])
            ->latest();

        if ($ids !== null) {
            $q->whereIn('id', $ids);
        }
        if ($request->filled('status')) {
            $q->where('status', $request->status);
        }
        if ($request->filled('search')) {
            $q->where('title', 'like', '%'.$request->search.'%');
        }

        return $q->get();
    }

    public function show(Request $request, Project $project)
    {
        $this->authorizeView($request->user(), $project);

        return $project->load(['supervisor:id,name,email', 'creator:id,name', 'interns:id,name,email', 'tasks.assignee:id,name'])
            ->loadCount(['tasks', 'tasks as done_tasks_count' => fn ($t) => $t->where('status', 'done')]);
    }

    public function store(Request $request)
    {
        $me = $request->user();
        $data = $this->validated($request);
        if ($me->isSupervisor()) {
            $data['supervisor_id'] = $data['supervisor_id'] ?? $me->id;
        }
        $project = Project::create($data + ['created_by' => $me->id]);
        $project->interns()->sync($request->input('intern_ids', []));

        return response()->json($this->show($request, $project), 201);
    }

    public function update(Request $request, Project $project)
    {
        $this->authorizeManage($request->user(), $project);
        $project->update($this->validated($request));
        if ($request->has('intern_ids')) {
            $project->interns()->sync($request->input('intern_ids', []));
        }

        return $this->show($request, $project->fresh());
    }

    public function destroy(Request $request, Project $project)
    {
        $this->authorizeManage($request->user(), $project);
        $project->delete();

        return response()->noContent();
    }

    private function validated(Request $request): array
    {
        $request->validate([
            'intern_ids' => 'array',
            'intern_ids.*' => [Rule::exists('users', 'id')->where('role', 'intern')],
        ]);

        return $request->validate([
            'title' => 'required|string|max:255',
            'description' => 'nullable|string',
            'status' => ['required', Rule::in(['planning', 'active', 'on_hold', 'completed'])],
            'start_date' => 'nullable|date',
            'end_date' => 'nullable|date|after_or_equal:start_date',
            'supervisor_id' => ['nullable', Rule::exists('users', 'id')->whereIn('role', ['supervisor', 'admin'])],
        ]);
    }

    private function authorizeView(User $me, Project $project): void
    {
        $ids = $me->visibleProjectIds();
        abort_unless($ids === null || in_array($project->id, $ids, true), 403, 'You cannot access this project.');
    }

    private function authorizeManage(User $me, Project $project): void
    {
        abort_unless($me->isAdmin() || $project->supervisor_id === $me->id || $project->created_by === $me->id, 403,
            'Only the project supervisor or an admin can modify this project.');
    }
}
