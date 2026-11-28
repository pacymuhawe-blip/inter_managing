<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Project;
use App\Models\Task;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class TaskController extends Controller
{
    public function index(Request $request)
    {
        $me = $request->user();
        $q = Task::with(['project:id,title', 'assignee:id,name'])->orderByRaw('due_date IS NULL, due_date');

        if ($me->isIntern()) {
            $q->where('assigned_to', $me->id);
        } elseif (($ids = $me->visibleProjectIds()) !== null) {
            $q->whereIn('project_id', $ids);
        }
        foreach (['project_id', 'status', 'priority', 'assigned_to'] as $f) {
            if ($request->filled($f)) {
                $q->where($f, $request->input($f));
            }
        }
        if ($request->boolean('overdue')) {
            $q->where('status', '!=', 'done')->whereDate('due_date', '<', now()->toDateString());
        }

        return $q->get();
    }

    public function store(Request $request)
    {
        $data = $this->validated($request);
        $this->authorizeProject($request->user(), Project::findOrFail($data['project_id']));
        $data['created_by'] = $request->user()->id;
        $data['completed_at'] = ($data['status'] ?? 'todo') === 'done' ? now() : null;
        $task = Task::create($data);

        return response()->json($task->load(['project:id,title', 'assignee:id,name']), 201);
    }

    public function show(Request $request, Task $task)
    {
        $this->authorizeView($request->user(), $task);

        return $task->load(['project:id,title', 'assignee:id,name,email', 'creator:id,name']);
    }

    public function update(Request $request, Task $task)
    {
        $me = $request->user();

        if ($me->isIntern()) {
            // Interns may only move their own tasks through the workflow
            abort_unless($task->assigned_to === $me->id, 403, 'This task is not assigned to you.');
            $data = $request->validate(['status' => ['required', Rule::in(['todo', 'in_progress', 'review'])]]);
        } else {
            $this->authorizeProject($me, $task->project);
            $data = $this->validated($request, $task);
            if (isset($data['project_id']) && $data['project_id'] !== $task->project_id) {
                $this->authorizeProject($me, Project::findOrFail($data['project_id']));
            }
        }

        if (isset($data['status'])) {
            $data['completed_at'] = $data['status'] === 'done' ? ($task->completed_at ?? now()) : null;
        }
        $task->update($data);

        return $task->fresh()->load(['project:id,title', 'assignee:id,name']);
    }

    public function destroy(Request $request, Task $task)
    {
        $this->authorizeProject($request->user(), $task->project);
        $task->delete();

        return response()->noContent();
    }

    private function validated(Request $request, ?Task $task = null): array
    {
        $data = $request->validate([
            'project_id' => [$task ? 'sometimes' : 'required', 'exists:projects,id'],
            'assigned_to' => ['nullable', Rule::exists('users', 'id')->where('role', 'intern')],
            'title' => [$task ? 'sometimes' : 'required', 'string', 'max:255'],
            'description' => 'nullable|string',
            'priority' => ['sometimes', Rule::in(['low', 'medium', 'high'])],
            'status' => ['sometimes', Rule::in(['todo', 'in_progress', 'review', 'done'])],
            'due_date' => 'nullable|date',
        ]);

        // assignee must be a member of the project
        if (! empty($data['assigned_to'])) {
            $project = Project::find($data['project_id'] ?? $task?->project_id);
            if ($project && ! $project->interns()->where('users.id', $data['assigned_to'])->exists()) {
                $project->interns()->attach($data['assigned_to']);
            }
        }

        return $data;
    }

    private function authorizeView(User $me, Task $task): void
    {
        if ($me->isIntern()) {
            abort_unless($task->assigned_to === $me->id, 403);

            return;
        }
        $ids = $me->visibleProjectIds();
        abort_unless($ids === null || in_array($task->project_id, $ids, true), 403);
    }

    private function authorizeProject(User $me, Project $project): void
    {
        abort_unless($me->isAdmin() || $project->supervisor_id === $me->id || $project->created_by === $me->id, 403,
            'Only the project supervisor or an admin can manage tasks for this project.');
    }
}
