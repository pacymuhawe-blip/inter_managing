<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Evaluation;
use App\Models\User;
use Illuminate\Http\Request;

class EvaluationController extends Controller
{
    public function index(Request $request)
    {
        $q = Evaluation::with(['intern:id,name', 'supervisor:id,name', 'project:id,title'])->latest();
        if (($ids = $request->user()->visibleInternIds()) !== null) {
            $q->whereIn('intern_id', $ids);
        }
        if ($request->filled('intern_id')) {
            $q->where('intern_id', $request->intern_id);
        }

        return $q->get();
    }

    public function show(Request $request, Evaluation $evaluation)
    {
        $this->authorizeIntern($request->user(), $evaluation->intern_id);

        return $evaluation->load(['intern:id,name,email', 'supervisor:id,name', 'project:id,title']);
    }

    public function store(Request $request)
    {
        $data = $this->validated($request);
        $this->authorizeIntern($request->user(), $data['intern_id']);
        $evaluation = Evaluation::create($data + ['supervisor_id' => $request->user()->id]);

        return response()->json($evaluation->load(['intern:id,name', 'supervisor:id,name', 'project:id,title']), 201);
    }

    public function update(Request $request, Evaluation $evaluation)
    {
        $this->authorizeOwner($request->user(), $evaluation);
        $data = $this->validated($request);
        $this->authorizeIntern($request->user(), $data['intern_id']);
        $evaluation->update($data);

        return $evaluation->fresh()->load(['intern:id,name', 'supervisor:id,name', 'project:id,title']);
    }

    public function destroy(Request $request, Evaluation $evaluation)
    {
        $this->authorizeOwner($request->user(), $evaluation);
        $evaluation->delete();

        return response()->noContent();
    }

    private function validated(Request $request): array
    {
        $score = 'required|integer|between:1,5';

        return $request->validate([
            'intern_id' => 'required|exists:users,id',
            'project_id' => 'nullable|exists:projects,id',
            'period' => 'required|string|max:100',
            'technical_skills' => $score,
            'communication' => $score,
            'teamwork' => $score,
            'punctuality' => $score,
            'initiative' => $score,
            'strengths' => 'nullable|string',
            'improvements' => 'nullable|string',
            'comments' => 'nullable|string',
        ]);
    }

    private function authorizeIntern(User $me, int $internId): void
    {
        $ids = $me->visibleInternIds();
        abort_unless($ids === null || in_array($internId, $ids, true), 403, 'You cannot evaluate this intern.');
    }

    private function authorizeOwner(User $me, Evaluation $evaluation): void
    {
        abort_unless($me->isAdmin() || $evaluation->supervisor_id === $me->id, 403);
    }
}
