import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ProjectForm } from '../components/forms'
import { Avatar, Badge, Empty, PageHeader, Progress, Spinner } from '../components/ui'
import { useAuth } from '../context/AuthContext'
import { useFetch } from '../hooks'
import { fmtDate, label, PROJECT_STATUSES } from '../utils'

export default function Projects() {
  const { user } = useAuth()
  const [status, setStatus] = useState('')
  const [search, setSearch] = useState('')
  const [form, setForm] = useState(null)
  const { data, loading, reload } = useFetch(`/projects?status=${status}`, [])
  const canManage = user.role !== 'intern'
  const list = data.filter((p) => p.title.toLowerCase().includes(search.toLowerCase()))

  return (
    <>
      <PageHeader title={user.role === 'intern' ? 'My Projects' : 'Projects'} subtitle="Create projects, assign interns and follow completion.">
        {canManage && <button className="btn btn-primary" onClick={() => setForm({})}>+ New project</button>}
      </PageHeader>
      <div className="toolbar">
        <input className="search" placeholder="Search projects…" value={search} onChange={(e) => setSearch(e.target.value)} />
        <div className="chips">
          {['', ...PROJECT_STATUSES].map((s) => (
            <button key={s} className={`chip ${status === s ? 'active' : ''}`} onClick={() => setStatus(s)}>{s ? label(s) : 'All'}</button>
          ))}
        </div>
      </div>
      {loading && !data.length ? <Spinner /> : list.length ? (
        <div className="cards">
          {list.map((p) => (
            <Link to={`/projects/${p.id}`} key={p.id} className="card project-card">
              <div className="row-between"><Badge value={p.status} /><span className="muted sm">Due {fmtDate(p.end_date)}</span></div>
              <h3>{p.title}</h3>
              <p className="muted clamp">{p.description || 'No description'}</p>
              <div className="row-between sm"><span>{p.done_tasks_count}/{p.tasks_count} tasks</span><b>{p.progress}%</b></div>
              <Progress value={p.progress} />
              <div className="row-between">
                <div className="avatars">{p.interns.slice(0, 5).map((i) => <Avatar key={i.id} name={i.name} size={26} />)}{p.interns.length > 5 && <span className="muted sm">+{p.interns.length - 5}</span>}</div>
                <span className="muted sm">{p.supervisor?.name || 'No supervisor'}</span>
              </div>
            </Link>
          ))}
        </div>
      ) : <Empty title="No projects found">{canManage ? 'Create a project to get started.' : 'You have not been assigned to any project yet.'}</Empty>}
      {form && <ProjectForm user={user} onClose={() => setForm(null)} onSaved={() => { setForm(null); reload() }} />}
    </>
  )
}
