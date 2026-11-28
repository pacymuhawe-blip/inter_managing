import { Link } from 'react-router-dom'
import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Badge, Empty, PageHeader, Progress, Spinner } from '../components/ui'
import { useAuth } from '../context/AuthContext'
import { useFetch } from '../hooks'
import { fmtDate, label } from '../utils'

const STATUS_COLORS = { todo: '#94a3b8', in_progress: '#3b82f6', review: '#f59e0b', done: '#10b981', planning: '#a78bfa', active: '#3b82f6', on_hold: '#f59e0b', completed: '#10b981' }

function Stat({ title, value, sub, tone = 'blue' }) {
  return (
    <div className={`stat stat-${tone}`}>
      <div className="stat-title">{title}</div>
      <div className="stat-value">{value}</div>
      {sub && <div className="stat-sub">{sub}</div>}
    </div>
  )
}

function Donut({ data }) {
  const total = data.reduce((a, d) => a + d.count, 0)
  if (!total) return <Empty title="No data yet" />
  return (
    <div className="donut">
      <ResponsiveContainer width="100%" height={200}>
        <PieChart>
          <Pie data={data} dataKey="count" nameKey="status" innerRadius={55} outerRadius={85} paddingAngle={2} stroke="none">
            {data.map((d) => <Cell key={d.status} fill={STATUS_COLORS[d.status]} />)}
          </Pie>
          <Tooltip formatter={(v, n) => [v, label(n)]} />
        </PieChart>
      </ResponsiveContainer>
      <ul className="legend">
        {data.map((d) => (
          <li key={d.status}><span className="dot" style={{ background: STATUS_COLORS[d.status] }} />{label(d.status)}<b>{d.count}</b></li>
        ))}
      </ul>
    </div>
  )
}

export default function Dashboard() {
  const { user } = useAuth()
  const { data: d, loading, error } = useFetch('/dashboard')
  if (loading && !d) return <Spinner />
  if (error) return <div className="alert alert-error">{error}</div>
  const c = d.cards
  const intern = user.role === 'intern'

  return (
    <>
      <PageHeader title={`Welcome, ${user.name.split(' ')[0]}`} subtitle={intern ? 'Here is an overview of your internship progress.' : 'Overview of projects, tasks and intern performance.'} />

      <div className="stats">
        {!intern && <Stat title="Interns" value={c.interns} sub={user.role === 'admin' ? `${c.supervisors} supervisors` : 'under your supervision'} tone="violet" />}
        <Stat title={intern ? 'My projects' : 'Projects'} value={c.projects} sub={`${c.active_projects} active · ${c.completed_projects} completed`} />
        <Stat title="Task completion" value={`${c.completion_rate}%`} sub={`${c.tasks_done} of ${c.tasks} tasks done`} tone="green" />
        <Stat title="Overdue tasks" value={c.overdue_tasks} sub="past their deadline" tone={c.overdue_tasks ? 'red' : 'slate'} />
        <Stat title={intern ? 'Reports awaiting feedback' : 'Reports to review'} value={c.pending_reports} sub={`${c.reports} reports total`} tone="amber" />
        <Stat title={intern ? 'My average score' : 'Average evaluation'} value={c.avg_score ? `${c.avg_score}/5` : '—'} sub="across evaluations" tone="violet" />
      </div>

      <div className="grid-dash">
        <section className="card span-2">
          <div className="card-head"><h3>Project completion</h3><Link to="/projects" className="link-sm">All projects →</Link></div>
          {d.project_progress.length ? (
            <ResponsiveContainer width="100%" height={Math.max(180, d.project_progress.length * 42)}>
              <BarChart data={d.project_progress} layout="vertical" margin={{ left: 10, right: 30 }}>
                <CartesianGrid horizontal={false} stroke="#eef2f7" />
                <XAxis type="number" domain={[0, 100]} unit="%" tick={{ fontSize: 12 }} />
                <YAxis type="category" dataKey="title" width={170} tick={{ fontSize: 12 }} />
                <Tooltip formatter={(v, _n, p) => [`${v}% (${p.payload.done}/${p.payload.tasks} tasks)`, 'Progress']} />
                <Bar dataKey="progress" radius={[0, 6, 6, 0]} barSize={18}>
                  {d.project_progress.map((p) => <Cell key={p.id} fill={STATUS_COLORS[p.status]} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : <Empty title="No projects yet" />}
        </section>

        <section className="card">
          <div className="card-head"><h3>Tasks by status</h3></div>
          <Donut data={d.task_status} />
        </section>

        <section className="card span-2">
          <div className="card-head"><h3>Tasks completed per week</h3></div>
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={d.weekly_completed} margin={{ right: 20 }}>
              <CartesianGrid stroke="#eef2f7" vertical={false} />
              <XAxis dataKey="week" tick={{ fontSize: 12 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
              <Tooltip />
              <Line type="monotone" dataKey="completed" stroke="#3b82f6" strokeWidth={2.5} dot={{ r: 3 }} />
            </LineChart>
          </ResponsiveContainer>
        </section>

        <section className="card">
          <div className="card-head"><h3>Projects by status</h3></div>
          <Donut data={d.project_status} />
        </section>

        <section className="card span-2">
          <div className="card-head"><h3>Upcoming deadlines</h3><Link to="/tasks" className="link-sm">All tasks →</Link></div>
          {d.upcoming_tasks.length ? (
            <ul className="list">
              {d.upcoming_tasks.map((t) => (
                <li key={t.id}>
                  <div>
                    <div className="list-title">{t.title}</div>
                    <div className="muted sm">{t.project?.title}{!intern && t.assignee && ` · ${t.assignee.name}`}</div>
                  </div>
                  <div className="list-right">
                    <Badge value={t.status} />
                    <span className={`sm ${t.is_overdue ? 'text-red' : 'muted'}`}>{t.is_overdue ? 'Overdue · ' : ''}{fmtDate(t.due_date)}</span>
                  </div>
                </li>
              ))}
            </ul>
          ) : <Empty title="Nothing due">All caught up.</Empty>}
        </section>

        <section className="card">
          {intern ? (
            <>
              <div className="card-head"><h3>My recent reports</h3><Link to="/reports" className="link-sm">View →</Link></div>
              {d.recent_reports.length ? (
                <ul className="list">
                  {d.recent_reports.map((r) => (
                    <li key={r.id}><div><div className="list-title">{label(r.type)} · {fmtDate(r.report_date)}</div><div className="muted sm">{r.project?.title || 'General'}</div></div><Badge value={r.status} /></li>
                  ))}
                </ul>
              ) : <Empty title="No reports yet" />}
            </>
          ) : (
            <>
              <div className="card-head"><h3>Top performers</h3><Link to="/evaluations" className="link-sm">Evaluations →</Link></div>
              {d.top_interns.length ? (
                <ul className="list">
                  {d.top_interns.map((t, i) => (
                    <li key={t.intern_id}>
                      <div><div className="list-title">{i + 1}. {t.intern?.name}</div><div className="muted sm">{t.evaluations} evaluation(s)</div></div>
                      <div style={{ width: 90 }}><b>{Number(t.score).toFixed(2)}</b><Progress value={(t.score / 5) * 100} /></div>
                    </li>
                  ))}
                </ul>
              ) : <Empty title="No evaluations yet" />}
            </>
          )}
        </section>
      </div>
    </>
  )
}
