import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import api from '../api'
import { ProjectForm, TaskForm } from '../components/forms'
import TaskBoard from '../components/TaskBoard'
import { Avatar, Badge, ConfirmButton, Empty, PageHeader, Progress, Spinner } from '../components/ui'
import { useAuth } from '../context/AuthContext'
import { useFetch } from '../hooks'
import { fmtDate } from '../utils'

export default function ProjectDetail() {
  const { id } = useParams()
  const { user } = useAuth()
  const nav = useNavigate()
  const { data: p, loading, error, reload } = useFetch(`/projects/${id}`)
  const [editing, setEditing] = useState(false)
  const [taskForm, setTaskForm] = useState(null)

  if (loading && !p) return <Spinner />
  if (error) return <div className="alert alert-error">{error}</div>
  const canManage = user.role === 'admin' || p.supervisor_id === user.id || p.created_by === user.id
  const tasks = user.role === 'intern' ? p.tasks.filter((t) => t.assigned_to === user.id) : p.tasks
  const withProject = tasks.map((t) => ({ ...t, project: { title: p.title } }))

  return (
    <>
      <div className="crumbs"><Link to="/projects">Projects</Link> / {p.title}</div>
      <PageHeader title={p.title} subtitle={p.description}>
        {canManage && <>
          <button className="btn btn-ghost" onClick={() => setEditing(true)}>Edit project</button>
          <button className="btn btn-primary" onClick={() => setTaskForm({})}>+ Add task</button>
          <ConfirmButton className="btn btn-danger-ghost" onConfirm={async () => { await api.delete(`/projects/${p.id}`); nav('/projects') }}>Delete</ConfirmButton>
        </>}
      </PageHeader>

      <div className="detail-grid">
        <section className="card">
          <div className="kv"><span>Status</span><Badge value={p.status} /></div>
          <div className="kv"><span>Supervisor</span><b>{p.supervisor?.name || '—'}</b></div>
          <div className="kv"><span>Start</span><b>{fmtDate(p.start_date)}</b></div>
          <div className="kv"><span>Deadline</span><b>{fmtDate(p.end_date)}</b></div>
          <div className="kv"><span>Tasks</span><b>{p.done_tasks_count} / {p.tasks_count} done</b></div>
          <div className="kv-progress"><Progress value={p.progress} /><b>{p.progress}%</b></div>
        </section>
        <section className="card">
          <div className="card-head"><h3>Team ({p.interns.length})</h3></div>
          {p.interns.length ? (
            <ul className="list">
              {p.interns.map((i) => {
                const mine = p.tasks.filter((t) => t.assigned_to === i.id)
                return (
                  <li key={i.id}>
                    <span className="person"><Avatar name={i.name} />
                      <span>{user.role === 'intern' ? i.name : <Link to={`/interns/${i.id}`}>{i.name}</Link>}<div className="muted sm">{i.email}</div></span>
                    </span>
                    <span className="muted sm">{mine.filter((t) => t.status === 'done').length}/{mine.length} tasks</span>
                  </li>
                )
              })}
            </ul>
          ) : <Empty title="No interns assigned" />}
        </section>
      </div>

      <h2 className="section-title">Tasks</h2>
      {withProject.length ? <TaskBoard tasks={withProject} onChange={reload} onEdit={(t) => setTaskForm(t)} showProject={false} />
        : <Empty title="No tasks yet">{canManage && 'Add the first task for this project.'}</Empty>}

      {editing && <ProjectForm project={p} user={user} onClose={() => setEditing(false)} onSaved={() => { setEditing(false); reload() }} />}
      {taskForm && <TaskForm task={taskForm.id ? taskForm : null} projectId={p.id} onClose={() => setTaskForm(null)} onSaved={() => { setTaskForm(null); reload() }} />}
    </>
  )
}
