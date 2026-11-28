import { Link, useParams } from 'react-router-dom'
import { Avatar, Badge, Empty, PageHeader, Progress, Spinner } from '../components/ui'
import { useFetch } from '../hooks'
import { fmtDate } from '../utils'
import { EvaluationCard } from './Evaluations'

export default function InternDetail() {
  const { id } = useParams()
  const { data: u, loading, error } = useFetch(`/users/${id}`)
  const { data: reports } = useFetch(`/reports?intern_id=${id}`, [])
  if (loading && !u) return <Spinner />
  if (error) return <div className="alert alert-error">{error}</div>
  const p = u.profile || {}
  const done = u.tasks.filter((t) => t.status === 'done').length
  const hours = reports.reduce((a, r) => a + Number(r.hours_spent), 0)

  return (
    <>
      <div className="crumbs"><Link to="/interns">Interns</Link> / {u.name}</div>
      <PageHeader title={<span className="person"><Avatar name={u.name} size={44} />{u.name}</span>} subtitle={`${u.email}${u.phone ? ' · ' + u.phone : ''}`} />
      <div className="detail-grid">
        <section className="card">
          <div className="card-head"><h3>Profile</h3></div>
          <div className="kv"><span>Institution</span><b>{p.institution || '—'}</b></div>
          <div className="kv"><span>Course</span><b>{p.course || '—'}</b></div>
          <div className="kv"><span>Department</span><b>{p.department || '—'}</b></div>
          <div className="kv"><span>Supervisor</span><b>{p.supervisor?.name || '—'}</b></div>
          <div className="kv"><span>Internship</span><b>{fmtDate(p.start_date)} – {fmtDate(p.end_date)}</b></div>
          <div className="kv"><span>Skills</span><b>{p.skills || '—'}</b></div>
          {p.bio && <p className="muted sm">{p.bio}</p>}
        </section>
        <section className="card">
          <div className="card-head"><h3>Performance</h3></div>
          <div className="mini-stats">
            <div><b>{u.projects.length}</b><span>Projects</span></div>
            <div><b>{done}/{u.tasks.length}</b><span>Tasks done</span></div>
            <div><b>{reports.length}</b><span>Reports</span></div>
            <div><b>{hours}</b><span>Hours logged</span></div>
          </div>
          <div className="kv-progress"><Progress value={u.tasks.length ? (done / u.tasks.length) * 100 : 0} /><b>{u.tasks.length ? Math.round((done / u.tasks.length) * 100) : 0}%</b></div>
          <h4>Projects</h4>
          <ul className="list">{u.projects.map((pr) => <li key={pr.id}><Link to={`/projects/${pr.id}`}>{pr.title}</Link><Badge value={pr.status} /></li>)}</ul>
        </section>
      </div>
      <h2 className="section-title">Tasks</h2>
      {u.tasks.length ? (
        <div className="card table-wrap"><table className="table">
          <thead><tr><th>Task</th><th>Project</th><th>Status</th><th>Deadline</th></tr></thead>
          <tbody>{u.tasks.map((t) => <tr key={t.id}><td>{t.title}</td><td>{t.project?.title}</td><td><Badge value={t.status} /></td><td className={t.is_overdue ? 'text-red' : ''}>{fmtDate(t.due_date)}</td></tr>)}</tbody>
        </table></div>
      ) : <Empty title="No tasks assigned" />}
      <h2 className="section-title">Evaluations</h2>
      {u.evaluations.length ? <div className="report-list">{u.evaluations.map((e) => <EvaluationCard key={e.id} e={e} showIntern={false} />)}</div> : <Empty title="Not evaluated yet" />}
    </>
  )
}
