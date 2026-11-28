<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ProgressReport extends Model
{
    protected $fillable = ['intern_id', 'project_id', 'type', 'report_date', 'work_done', 'challenges', 'next_steps', 'hours_spent', 'status', 'supervisor_comment', 'reviewed_by', 'reviewed_at'];

    protected $casts = ['report_date' => 'date:Y-m-d', 'reviewed_at' => 'datetime', 'hours_spent' => 'float'];

    public function intern() { return $this->belongsTo(User::class, 'intern_id'); }
    public function project() { return $this->belongsTo(Project::class); }
    public function reviewer() { return $this->belongsTo(User::class, 'reviewed_by'); }
}
