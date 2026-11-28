import { useState } from 'react'
import api, { parseError } from '../api'
import { useAuth } from '../context/AuthContext'
import { fmtDate, label, TASK_STATUSES } from '../utils'
import { Avatar, Badge, ConfirmButton } from './ui'

/** Kanban board of tasks. Interns can move their own tasks up to "review"; staff can do anything. */
export default function TaskBoard({ tasks, onChange, onEdit, showProject = true }) {
  const { user } = useAuth()
  const staff = user.role !== 'intern'
  const [dragId, setDragId] = useState(null)
  const [error, setError] = useState(null)
  const allowed = staff ? TASK_STATUSES : TASK_STATUSES.filter((s) => s !== 'done')

  const move = async (task, status) => {
    if (task.status === status) return
    if (!allowed.includes(status)) { setError('Only a supervisor can mark a task as done. Move it to Review when finished.'); return }
    setError(null)
    try { await api.put(`/tasks/${task.id}`, { status }); onChange() } catch (e) { setError(parseError(e).message) }
  }
  const remove = async (task) => { await api.delete(`/tasks/${task.id}`); onChange() }

  return (
    <>
      {error && <div className="alert alert-error">{error}</div>}
      <div className="board">
        {TASK_STATUSES.map((s) => {
          const col = tasks.filter((t) => t.status === s)
          return (
            <div key={s} className={`column col-${s}`} onDragOver={(e) => e.preventDefault()}
              onDrop={() => { const t = tasks.find((x) => x.id === dragId); if (t) move(t, s); setDragId(null) }}>
              <div className="column-head"><span>{label(s)}</span><span className="count">{col.length}</span></div>
              {col.map((t) => (
                <div key={t.id} className={`task-card ${t.is_overdue ? 'overdue' : ''}`} draggable onDragStart={() => setDragId(t.id)}>
                  <div className="row-between"><Badge value={t.priority} kind={`p-${t.priority}`} />{t.is_overdue && <span className="badge badge-overdue">Overdue</span>}</div>
                  <div className="task-title">{t.title}</div>
                  {showProject && <div className="muted sm">{t.project?.title}</div>}
                  {t.description && <div className="muted sm clamp">{t.description}</div>}
                  <div className="row-between task-meta">
                    <span className="sm muted">📅 {fmtDate(t.due_date)}</span>
                    {t.assignee && <span title={t.assignee.name}><Avatar name={t.assignee.name} size={22} /></span>}
                  </div>
                  <div className="task-actions">
                    <select value={t.status} onChange={(e) => move(t, e.target.value)} aria-label="Change status">
                      {TASK_STATUSES.map((o) => <option key={o} value={o} disabled={!allowed.includes(o)}>{label(o)}</option>)}
                    </select>
                    {staff && <button className="btn btn-ghost btn-sm" onClick={() => onEdit(t)}>Edit</button>}
                    {staff && <ConfirmButton onConfirm={() => remove(t)} />}
                  </div>
                </div>
              ))}
              {!col.length && <div className="column-empty">No tasks</div>}
            </div>
          )
        })}
      </div>
    </>
  )
}
