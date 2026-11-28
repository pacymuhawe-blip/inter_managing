<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Project extends Model
{
    protected $fillable = ['title', 'description', 'status', 'start_date', 'end_date', 'supervisor_id', 'created_by'];

    protected $casts = ['start_date' => 'date:Y-m-d', 'end_date' => 'date:Y-m-d'];

    protected $appends = ['progress'];

    public function supervisor() { return $this->belongsTo(User::class, 'supervisor_id'); }
    public function creator() { return $this->belongsTo(User::class, 'created_by'); }
    public function interns() { return $this->belongsToMany(User::class)->withTimestamps(); }
    public function tasks() { return $this->hasMany(Task::class); }

    /** Percentage of tasks completed. */
    public function getProgressAttribute(): int
    {
        $total = $this->tasks_count ?? $this->tasks()->count();
        if (! $total) {
            return $this->status === 'completed' ? 100 : 0;
        }
        $done = $this->done_tasks_count ?? $this->tasks()->where('status', 'done')->count();

        return (int) round($done / $total * 100);
    }
}
