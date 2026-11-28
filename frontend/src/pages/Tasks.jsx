import { useState } from 'react'
import { TaskForm } from '../components/forms'
import TaskBoard from '../components/TaskBoard'
import { Avatar, Badge, Empty, PageHeader, Spinner } from '../components/ui'
import { useAuth } from '../context/AuthContext'
import { useFetch } from '../hooks'
import { fmtDate, label, PRIORITIES } from '../utils'

export default function Tasks() {
  const { user } = useAuth()
  const staff = user.role !== 'intern'
  const [filters, setFilters] = useState({ project_id: '', priority: '', assigned_to: '', overdue: '' })
  const [view, setView] = useState('board')
  const [form, setForm] = useState(null)
  const qs = new URLSearchParams(Object.entries(filters).filter(([, v]) => v)).toString()
  const { data, loading, reload } = useFetch(`/tasks?${qs}`, [])
  const { data: projects } = useFetch('/projects', [])
  const { data: people } = useFetch(staff ? '/users?role=intern' : null, [])
  const set = (k) => (e) => setFilters({ ...filters, [k]: e.target.value })

  return (
    <>
      <PageHeader title={staff ? 'Tasks' : 'My Tasks'} subtitle={staff ? 'Allocate tasks, set deadlines and track their status.' : 'Drag a task between columns or use the status menu to update progress.'}>
        <div className="seg">
          <button className={view === 'board' ? 'active' : ''} onClick={() => setView('board')}>Board</button>
          <button className={view === 'list' ? 'active' : ''} onClick={() => setView('list')}>List</button>
        </div>
        {staff && <button className="btn btn-primary" onClick={() => setForm({})}>+ New task</button>}
      </PageHeader>
      <div className="toolbar">
        <select value={filters.project_id} onChange={set('project_id')}><option value="">All projects</option>{projects.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}</select>
        {staff && <select value={filters.assigned_to} onChange={set('assigned_to')}><option value="">All interns</option>{people.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>}
        <select value={filters.priority} onChange={set('priority')}><option value="">Any priority</option>{PRIORITIES.map((p) => <option key={p} value={p}>{label(p)}</option>)}</select>
        <label className="inline-check"><input type="checkbox" checked={!!filters.overdue} onChange={(e) => setFilters({ ...filters, overdue: e.target.checked ? '1' : '' })} /> Overdue only</label>
      </div>
      {loading && !data.length ? <Spinner /> : !data.length ? <Empty title="No tasks found" /> : view === 'board' ? (
        <TaskBoard tasks={data} onChange={reload} onEdit={(t) => setForm(t)} />
      ) : (
        <div className="card table-wrap">
          <table className="table">
            <thead><tr><th>Task</th><th>Project</th>{staff && <th>Assignee</th>}<th>Priority</th><th>Status</th><th>Deadline</th>{staff && <th />}</tr></thead>
            <tbody>
              {data.map((t) => (
                <tr key={t.id}>
                  <td><b>{t.title}</b></td>
                  <td>{t.project?.title}</td>
                  {staff && <td>{t.assignee ? <span className="person"><Avatar name={t.assignee.name} size={24} />{t.assignee.name}</span> : <span className="muted">Unassigned</span>}</td>}
                  <td><Badge value={t.priority} kind={`p-${t.priority}`} /></td>
                  <td><Badge value={t.status} /></td>
                  <td className={t.is_overdue ? 'text-red' : ''}>{fmtDate(t.due_date)}{t.is_overdue && ' · overdue'}</td>
                  {staff && <td><button className="btn btn-ghost btn-sm" onClick={() => setForm(t)}>Edit</button></td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {form && <TaskForm task={form.id ? form : null} onClose={() => setForm(null)} onSaved={() => { setForm(null); reload() }} />}
    </>
  )
}
