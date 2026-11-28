<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class InternProfile extends Model
{
    protected $fillable = ['user_id', 'supervisor_id', 'institution', 'course', 'department', 'start_date', 'end_date', 'skills', 'bio'];

    protected $casts = ['start_date' => 'date:Y-m-d', 'end_date' => 'date:Y-m-d'];

    public function user() { return $this->belongsTo(User::class); }
    public function supervisor() { return $this->belongsTo(User::class, 'supervisor_id'); }
}
