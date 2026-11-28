<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Evaluation;
use App\Models\ProgressReport;
use App\Models\Project;
use App\Models\Task;
use App\Models\User;
use Illuminate\Http\Request;

class DashboardController extends Controller
{
    public function __invoke(Request $request)
    {
        $me = $request->user();
        $projectIds = $me->visibleProjectIds();
        $internIds = $me->visibleInternIds();

        $projects = Project::query()->when($projectIds !== null, fn ($q) => $q->whereIn('id', $projectIds));
        $tasks = Task::query()
            ->when($me->isIntern(), fn ($q) => $q->where('assigned_to', $me->id))
            ->when(! $me->isIntern() && $projectIds !== null, fn ($q) => $q->whereIn('project_id', $projectIds));
        $reports = ProgressReport::query()->when($internIds !== null, fn ($q) => $q->whereIn('intern_id', $internIds));
        $evals = Evaluation::query()->when($internIds !== null, fn ($q) => $q->whereIn('intern_id', $internIds));

        $taskStatus = (clone $tasks)->selectRaw('status, count(*) c')->groupBy('status')->pluck('c', 'status');
        $projectStatus = (clone $projects)->selectRaw('status, count(*) c')->groupBy('status')->pluck('c', 'status');
        $totalTasks = $taskStatus->sum();
        $doneTasks = (int) ($taskStatus['done'] ?? 0);

        $projectProgress = (clone $projects)
            ->withCount(['tasks', 'tasks as done_tasks_count' => fn ($t) => $t->where('status', 'done')])
            ->orderByDesc('updated_at')->limit(8)->get(['id', 'title', 'status', 'end_date'])
            ->map(fn ($p) => ['id' => $p->id, 'title' => $p->title, 'status' => $p->status, 'end_date' => $p->end_date?->toDateString(),
                'progress' => $p->progress, 'tasks' => $p->tasks_count, 'done' => $p->done_tasks_count]);

        // tasks completed per week, last 8 weeks
        $since = now()->startOfWeek()->subWeeks(7);
        $completed = (clone $tasks)->whereNotNull('completed_at')->where('completed_at', '>=', $since)->pluck('completed_at');
        $weekly = collect(range(0, 7))->map(function ($i) use ($since, $completed) {
            $start = $since->copy()->addWeeks($i);
            $end = $start->copy()->addWeek();

            return ['week' => $start->format('M d'), 'completed' => $completed->filter(fn ($d) => $d >= $start && $d < $end)->count()];
        });

        return [
            'role' => $me->role,
            'cards' => [
                'interns' => $me->isIntern() ? null : ($internIds === null ? User::where('role', 'intern')->count() : count($internIds)),
                'supervisors' => $me->isAdmin() ? User::where('role', 'supervisor')->count() : null,
                'projects' => $projectStatus->sum(),
                'active_projects' => (int) ($projectStatus['active'] ?? 0),
                'completed_projects' => (int) ($projectStatus['completed'] ?? 0),
                'tasks' => $totalTasks,
                'tasks_done' => $doneTasks,
                'overdue_tasks' => (clone $tasks)->where('status', '!=', 'done')->whereDate('due_date', '<', now()->toDateString())->count(),
                'completion_rate' => $totalTasks ? round($doneTasks / $totalTasks * 100) : 0,
                'pending_reports' => (clone $reports)->where('status', 'submitted')->count(),
                'reports' => (clone $reports)->count(),
                'avg_score' => round((float) (clone $evals)->avg('overall_score'), 2),
            ],
            'task_status' => collect(['todo', 'in_progress', 'review', 'done'])->map(fn ($s) => ['status' => $s, 'count' => (int) ($taskStatus[$s] ?? 0)]),
            'project_status' => collect(['planning', 'active', 'on_hold', 'completed'])->map(fn ($s) => ['status' => $s, 'count' => (int) ($projectStatus[$s] ?? 0)]),
            'project_progress' => $projectProgress,
            'weekly_completed' => $weekly,
            'upcoming_tasks' => (clone $tasks)->with(['project:id,title', 'assignee:id,name'])->where('status', '!=', 'done')
                ->whereNotNull('due_date')->orderBy('due_date')->limit(6)->get(),
            'recent_reports' => (clone $reports)->with(['intern:id,name', 'project:id,title'])->latest()->limit(5)->get(),
            'top_interns' => $me->isIntern() ? [] : (clone $evals)->selectRaw('intern_id, round(avg(overall_score),2) score, count(*) evaluations')
                ->groupBy('intern_id')->orderByDesc('score')->limit(5)->with('intern:id,name')->get(),
        ];
    }
}
