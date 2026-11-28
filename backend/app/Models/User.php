<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable
{
    use HasApiTokens, HasFactory, Notifiable;

    protected $fillable = ['name', 'email', 'password', 'role', 'phone', 'is_active'];

    protected $hidden = ['password', 'remember_token'];

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'is_active' => 'boolean',
        ];
    }

    public function isAdmin(): bool { return $this->role === 'admin'; }
    public function isSupervisor(): bool { return $this->role === 'supervisor'; }
    public function isIntern(): bool { return $this->role === 'intern'; }

    public function profile() { return $this->hasOne(InternProfile::class); }
    public function projects() { return $this->belongsToMany(Project::class)->withTimestamps(); }
    public function supervisedProjects() { return $this->hasMany(Project::class, 'supervisor_id'); }
    public function tasks() { return $this->hasMany(Task::class, 'assigned_to'); }
    public function reports() { return $this->hasMany(ProgressReport::class, 'intern_id'); }
    public function evaluations() { return $this->hasMany(Evaluation::class, 'intern_id'); }
    public function supervisedInterns() { return $this->hasMany(InternProfile::class, 'supervisor_id'); }

    /** IDs of interns this user may see/manage (null = unrestricted). */
    public function visibleInternIds(): ?array
    {
        if ($this->isAdmin()) {
            return null;
        }
        if ($this->isIntern()) {
            return [$this->id];
        }
        $fromProfiles = InternProfile::where('supervisor_id', $this->id)->pluck('user_id');
        $fromProjects = \DB::table('project_user')
            ->join('projects', 'projects.id', '=', 'project_user.project_id')
            ->where('projects.supervisor_id', $this->id)
            ->pluck('project_user.user_id');

        return $fromProfiles->merge($fromProjects)->unique()->values()->all();
    }

    /** IDs of projects this user may see (null = unrestricted). */
    public function visibleProjectIds(): ?array
    {
        if ($this->isAdmin()) {
            return null;
        }
        if ($this->isSupervisor()) {
            return Project::where('supervisor_id', $this->id)->orWhere('created_by', $this->id)->pluck('id')->all();
        }

        return $this->projects()->pluck('projects.id')->all();
    }
}
