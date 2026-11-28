<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ProgressReport;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class ReportController extends Controller
{
    public function index(Request $request)
    {
        $q = ProgressReport::with(['intern:id,name', 'project:id,title', 'reviewer:id,name'])
            ->orderByDesc('report_date')->orderByDesc('id');

        if (($ids = $request->user()->visibleInternIds()) !== null) {
            $q->whereIn('intern_id', $ids);
        }
        foreach (['intern_id', 'project_id', 'type', 'status'] as $f) {
            if ($request->filled($f)) {
                $q->where($f, $request->input($f));
            }
        }

        return $q->get();
    }

    public function store(Request $request)
    {
        $me = $request->user();
        abort_unless($me->isIntern(), 403, 'Only interns submit progress reports.');
        $data = $this->validated($request, $me);
        $report = $me->reports()->create($data);

        return response()->json($report->load(['project:id,title', 'intern:id,name']), 201);
    }

    public function show(Request $request, ProgressReport $report)
    {
        $this->authorizeView($request->user(), $report);

        return $report->load(['intern:id,name,email', 'project:id,title', 'reviewer:id,name']);
    }

    public function update(Request $request, ProgressReport $report)
    {
        $me = $request->user();
        abort_unless($report->intern_id === $me->id, 403, 'You can only edit your own reports.');
        abort_if($report->status === 'reviewed', 422, 'A reviewed report can no longer be edited.');
        $report->update($this->validated($request, $me));

        return $report->fresh()->load(['project:id,title', 'intern:id,name']);
    }

    /** Supervisor/admin feedback on a report. */
    public function review(Request $request, ProgressReport $report)
    {
        $me = $request->user();
        $this->authorizeView($me, $report);
        $data = $request->validate(['supervisor_comment' => 'required|string']);
        $report->update($data + ['status' => 'reviewed', 'reviewed_by' => $me->id, 'reviewed_at' => now()]);

        return $report->fresh()->load(['intern:id,name', 'project:id,title', 'reviewer:id,name']);
    }

    public function destroy(Request $request, ProgressReport $report)
    {
        $me = $request->user();
        abort_unless($me->isAdmin() || ($report->intern_id === $me->id && $report->status !== 'reviewed'), 403);
        $report->delete();

        return response()->noContent();
    }

    private function validated(Request $request, User $me): array
    {
        return $request->validate([
            'project_id' => ['nullable', Rule::in($me->visibleProjectIds())],
            'type' => ['required', Rule::in(['daily', 'weekly'])],
            'report_date' => 'required|date|before_or_equal:today',
            'work_done' => 'required|string',
            'challenges' => 'nullable|string',
            'next_steps' => 'nullable|string',
            'hours_spent' => 'required|numeric|min:0|max:168',
        ], ['project_id.in' => 'You can only report on projects you are assigned to.']);
    }

    private function authorizeView(User $me, ProgressReport $report): void
    {
        $ids = $me->visibleInternIds();
        abort_unless($ids === null || in_array($report->intern_id, $ids, true), 403);
    }
}
