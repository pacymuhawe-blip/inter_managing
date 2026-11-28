<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Task extends Model
{
    protected $fillable = ['project_id', 'assigned_to', 'created_by', 'title', 'description', 'priority', 'status', 'due_date', 'completed_at'];

    protected $casts = ['due_date' => 'date:Y-m-d', 'completed_at' => 'datetime'];

    protected $appends = ['is_overdue'];

    public function project() { return $this->belongsTo(Project::class); }
    public function assignee() { return $this->belongsTo(User::class, 'assigned_to'); }
    public function creator() { return $this->belongsTo(User::class, 'created_by'); }

    public function getIsOverdueAttribute(): bool
    {
        return $this->due_date && $this->status !== 'done' && $this->due_date->isPast() && ! $this->due_date->isToday();
    }
}
