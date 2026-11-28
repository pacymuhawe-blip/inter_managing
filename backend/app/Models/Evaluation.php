<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Evaluation extends Model
{
    public const CRITERIA = ['technical_skills', 'communication', 'teamwork', 'punctuality', 'initiative'];

    protected $fillable = ['intern_id', 'supervisor_id', 'project_id', 'period', 'technical_skills', 'communication', 'teamwork', 'punctuality', 'initiative', 'overall_score', 'strengths', 'improvements', 'comments'];

    protected $casts = ['overall_score' => 'decimal:2'];

    protected static function booted(): void
    {
        static::saving(function (Evaluation $e) {
            $e->overall_score = round(collect(self::CRITERIA)->avg(fn ($c) => (int) $e->{$c}), 2);
        });
    }

    public function intern() { return $this->belongsTo(User::class, 'intern_id'); }
    public function supervisor() { return $this->belongsTo(User::class, 'supervisor_id'); }
    public function project() { return $this->belongsTo(Project::class); }
}
