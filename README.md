# InternHub — Web-Based Internship & Project Management System

A full-stack web application for managing interns, assigning projects and tasks, collecting progress reports, and evaluating performance.

| Layer | Technology |
|---|---|
| Frontend | React 19 (Vite), React Router, Axios, Recharts |
| Backend | Laravel 12 (REST API), Laravel Sanctum (token auth) |
| Database | MySQL / MariaDB |
| Version control | Git & GitHub |

## Features

| # | Requirement | Where it lives |
|---|---|---|
| 1 | **Admin authentication & role management**: login/logout, token auth, three roles (Admin, Supervisor, Intern), admin can create users, change roles, and activate or deactivate accounts | `AuthController`, `UserController`, `EnsureRole` middleware · *Users & Roles* page |
| 2 | **Intern registration & profile management**: public intern sign-up, profile (institution, course, department, dates, skills, bio, supervisor), self-service profile and password edit | `/register`, *My Profile*, *Interns* pages |
| 3 | **Project creation & assignment**: CRUD projects, status, dates, supervisor, assign multiple interns | *Projects* & project detail pages |
| 4 | **Task allocation & deadlines**: tasks with assignee, priority, deadline, status workflow (To do → In progress → Review → Done), kanban board with drag & drop, overdue detection | *Tasks* page, project board |
| 5 | **Daily / weekly progress reporting**: interns submit reports (work done, challenges, next steps, hours) | *Progress Reports* page |
| 6 | **Supervisor feedback & evaluation**: supervisors comment on reports and rate interns 1–5 on five criteria, with an auto-computed overall score | *Reports* review modal, *Evaluations* page |
| 7 | **Dashboard with completion statistics**: role-aware KPIs, per-project completion chart, task/project status donuts, weekly completion trend, upcoming deadlines, top performers | *Dashboard* |

### Roles & permissions

| Action | Admin | Supervisor | Intern |
|---|:-:|:-:|:-:|
| Manage users & roles | ✅ | – | – |
| View interns | all | own interns / project members | – |
| Create / edit projects | all | own projects | view assigned |
| Create / edit tasks | all | on own projects | move own tasks up to *Review* |
| Mark task *Done* | ✅ | ✅ | – (supervisor approves) |
| Submit progress reports | – | – | ✅ (editable until reviewed) |
| Review reports / evaluate | ✅ | own interns | view own feedback |

## Project structure

```
managing interns/
├── backend/                 Laravel 12 API
│   ├── app/Http/Controllers/Api/   Auth, User, Project, Task, Report, Evaluation, Dashboard
│   ├── app/Http/Middleware/EnsureRole.php
│   ├── app/Models/                 User, InternProfile, Project, Task, ProgressReport, Evaluation
│   ├── database/migrations/        schema
│   ├── database/seeders/           demo data
│   └── routes/api.php
└── frontend/                React (Vite) SPA
    └── src/
        ├── api.js, hooks.js, utils.js
        ├── context/AuthContext.jsx
        ├── components/   Layout, TaskBoard, forms, ui
        └── pages/        Dashboard, Projects, ProjectDetail, Tasks, Reports, Evaluations, Interns, InternDetail, Users, Profile, Login, Register
```

## Database schema

- `users`: name, email, password, **role** (admin | supervisor | intern), phone, is_active
- `intern_profiles`: user_id, supervisor_id, institution, course, department, start_date, end_date, skills, bio
- `projects`: title, description, status (planning | active | on_hold | completed), start/end date, supervisor_id, created_by
- `project_user`: intern ↔ project assignments (pivot)
- `tasks`: project_id, assigned_to, title, description, priority, status, due_date, completed_at
- `progress_reports`: intern_id, project_id, type (daily | weekly), report_date, work_done, challenges, next_steps, hours_spent, status, supervisor_comment, reviewed_by, reviewed_at
- `evaluations`: intern_id, supervisor_id, project_id, period, technical_skills, communication, teamwork, punctuality, initiative (1–5), overall_score, strengths, improvements, comments

## Getting started

### Requirements
PHP ≥ 8.2 (with `pdo_mysql`, `mbstring`, `xml`, `dom`), Composer, Node.js ≥ 20, and MySQL/MariaDB (XAMPP works).

### 1. Backend

```bash
cd backend
composer install
cp .env.example .env          # then set DB_* (see below)
php artisan key:generate
```

Create the database and set the connection in `.env`:

```env
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=intern_mgmt
DB_USERNAME=root
DB_PASSWORD=
```

```bash
mysql -uroot -e "CREATE DATABASE intern_mgmt"
php artisan migrate --seed     # creates tables and demo data
php artisan serve              # http://127.0.0.1:8000
```

> On XAMPP for Linux, use `/opt/lampp/bin/php` if your system PHP lacks the `dom`/`xml` extensions.

### 2. Frontend

```bash
cd frontend
npm install
npm run dev                    # http://localhost:5173
```

In development, Vite proxies `/api` to `http://127.0.0.1:8000`. For a production build, set `VITE_API_URL` (see `frontend/.env.example`) and run `npm run build`.

### Demo accounts
All passwords are `password`.

| Role | Email |
|---|---|
| Admin | admin@ims.test |
| Supervisor | supervisor@ims.test (also eric@ims.test) |
| Intern | intern@ims.test (also kevin@, diane@, patrick@, sandrine@, bosco@ims.test) |

## API overview

All endpoints are prefixed with `/api` and, except register and login, need `Authorization: Bearer <token>`.

| Method | Endpoint | Description |
|---|---|---|
| POST | `/register`, `/login`, `/logout` | Authentication |
| GET/PUT | `/me`, `/me/password` | Own account & profile |
| GET | `/dashboard` | Role-scoped statistics |
| GET/POST/PUT/DELETE | `/users` | User & role management (admin; supervisors read) |
| GET/POST/PUT/DELETE | `/projects` | Projects (+ `intern_ids` for assignment) |
| GET/POST/PUT/DELETE | `/tasks` | Tasks (filters: project_id, status, priority, assigned_to, overdue) |
| GET/POST/PUT/DELETE | `/reports`, POST `/reports/{id}/review` | Progress reports & supervisor feedback |
| GET/POST/PUT/DELETE | `/evaluations` | Performance evaluations |
