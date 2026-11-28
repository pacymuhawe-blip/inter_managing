<?php

namespace Database\Seeders;

use App\Models\Evaluation;
use App\Models\ProgressReport;
use App\Models\Project;
use App\Models\Task;
use App\Models\User;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $pw = 'password';
        $admin = User::create(['name' => 'System Admin', 'email' => 'admin@ims.test', 'password' => $pw, 'role' => 'admin']);

        $sup1 = User::create(['name' => 'Grace Uwase', 'email' => 'supervisor@ims.test', 'password' => $pw, 'role' => 'supervisor', 'phone' => '+250 788 000 001']);
        $sup2 = User::create(['name' => 'Eric Mugisha', 'email' => 'eric@ims.test', 'password' => $pw, 'role' => 'supervisor', 'phone' => '+250 788 000 002']);

        $internData = [
            ['Aline Ishimwe', 'intern@ims.test', 'University of Rwanda', 'Computer Science', 'Software', 'React, JavaScript, CSS', $sup1],
            ['Kevin Habimana', 'kevin@ims.test', 'AUCA', 'Information Technology', 'Software', 'PHP, Laravel, MySQL', $sup1],
            ['Diane Mukamana', 'diane@ims.test', 'INES Ruhengeri', 'Software Engineering', 'Software', 'Python, Django', $sup1],
            ['Patrick Niyonzima', 'patrick@ims.test', 'University of Rwanda', 'Information Systems', 'Data', 'SQL, Power BI, Excel', $sup2],
            ['Sandrine Uwimana', 'sandrine@ims.test', 'ULK', 'Networking', 'Infrastructure', 'Linux, Networking, Docker', $sup2],
            ['Jean Bosco Iradukunda', 'bosco@ims.test', 'Kepler', 'Business IT', 'Data', 'Data analysis, Figma', $sup2],
        ];
        $interns = collect($internData)->map(function ($d, $i) use ($pw) {
            $u = User::create(['name' => $d[0], 'email' => $d[1], 'password' => $pw, 'role' => 'intern', 'phone' => '+250 789 10'.str_pad($i, 4, '0', STR_PAD_LEFT)]);
            $u->profile()->create([
                'supervisor_id' => $d[6]->id, 'institution' => $d[2], 'course' => $d[3], 'department' => $d[4],
                'skills' => $d[5], 'start_date' => now()->subMonths(2)->startOfMonth(), 'end_date' => now()->addMonths(1)->endOfMonth(),
                'bio' => 'Final-year student passionate about building useful technology.',
            ]);

            return $u;
        });

        $projects = [
            ['Company Website Redesign', 'Rebuild the public website with a modern responsive design.', 'active', $sup1, [0, 1], [
                ['Design wireframes', 'done', 'high', -30], ['Set up React project', 'done', 'medium', -25], ['Build home page', 'done', 'high', -15],
                ['Build services pages', 'in_progress', 'medium', 3], ['Contact form API', 'review', 'medium', 1], ['SEO optimisation', 'todo', 'low', 14],
            ]],
            ['Inventory Management API', 'REST API for tracking stock levels across branches.', 'active', $sup1, [1, 2], [
                ['Database schema design', 'done', 'high', -20], ['Product endpoints', 'done', 'high', -10], ['Stock movement endpoints', 'in_progress', 'high', -2],
                ['Authentication', 'todo', 'high', 5], ['Write API docs', 'todo', 'low', 12],
            ]],
            ['Sales Analytics Dashboard', 'Power BI dashboard summarising monthly sales KPIs.', 'completed', $sup2, [3, 5], [
                ['Collect sales data', 'done', 'medium', -40], ['Clean dataset', 'done', 'medium', -35], ['Build visuals', 'done', 'high', -25], ['Present to management', 'done', 'medium', -18],
            ]],
            ['Office Network Upgrade', 'Plan and document upgrade of the office LAN and Wi-Fi.', 'planning', $sup2, [4], [
                ['Audit current network', 'in_progress', 'high', 4], ['Prepare equipment budget', 'todo', 'medium', 10], ['Draft topology diagram', 'todo', 'low', 16],
            ]],
            ['Intern Onboarding Portal', 'Internal portal with onboarding guides and resources.', 'on_hold', $sup1, [0, 2], [
                ['Gather requirements', 'done', 'medium', -12], ['Prototype in Figma', 'todo', 'medium', -3],
            ]],
        ];

        foreach ($projects as [$title, $desc, $status, $sup, $members, $tasks]) {
            $p = Project::create(['title' => $title, 'description' => $desc, 'status' => $status, 'supervisor_id' => $sup->id,
                'created_by' => $admin->id, 'start_date' => now()->subWeeks(7), 'end_date' => now()->addWeeks($status === 'completed' ? -2 : 5)]);
            $p->interns()->sync($interns->only($members)->pluck('id'));
            foreach ($tasks as $i => [$t, $st, $pr, $due]) {
                Task::create(['project_id' => $p->id, 'title' => $t, 'status' => $st, 'priority' => $pr, 'created_by' => $sup->id,
                    'assigned_to' => $interns[$members[$i % count($members)]]->id, 'due_date' => now()->addDays($due),
                    'description' => "$t for the {$title} project.",
                    'completed_at' => $st === 'done' ? now()->addDays($due - rand(0, 3)) : null]);
            }
        }

        // progress reports
        $activities = ['Worked on UI components and fixed layout bugs.', 'Implemented API endpoints and wrote tests.', 'Attended stand-up and pair-programmed with my supervisor.',
            'Researched best practices and documented findings.', 'Cleaned data and prepared charts for review.'];
        foreach ($interns as $intern) {
            $projectId = $intern->projects()->value('projects.id');
            foreach (range(1, 5) as $d) {
                $reviewed = $d > 2;
                ProgressReport::create([
                    'intern_id' => $intern->id, 'project_id' => $projectId, 'type' => $d === 5 ? 'weekly' : 'daily',
                    'report_date' => now()->subDays($d * 2), 'work_done' => $activities[array_rand($activities)],
                    'challenges' => $d % 2 ? 'Some unclear requirements; resolved after discussion.' : null,
                    'next_steps' => 'Continue with the next assigned task.', 'hours_spent' => $d === 5 ? 38 : rand(6, 9),
                    'status' => $reviewed ? 'reviewed' : 'submitted',
                    'supervisor_comment' => $reviewed ? 'Good progress, keep it up.' : null,
                    'reviewed_by' => $reviewed ? $intern->profile->supervisor_id : null, 'reviewed_at' => $reviewed ? now()->subDays($d) : null,
                ]);
            }
        }

        // evaluations
        foreach ($interns as $i => $intern) {
            foreach (['Month 1', 'Month 2'] as $m => $period) {
                Evaluation::create([
                    'intern_id' => $intern->id, 'supervisor_id' => $intern->profile->supervisor_id, 'project_id' => $intern->projects()->value('projects.id'),
                    'period' => $period, 'technical_skills' => min(5, 3 + $m + ($i % 2)), 'communication' => 3 + ($i % 3 === 0 ? 1 : 0) + $m,
                    'teamwork' => 4, 'punctuality' => min(5, 4 + $m), 'initiative' => 3 + ($i % 2),
                    'strengths' => 'Quick learner and reliable team member.', 'improvements' => 'Ask questions earlier when blocked.',
                    'comments' => $m ? 'Clear improvement since last evaluation.' : 'Solid start to the internship.',
                ]);
            }
        }
    }
}
