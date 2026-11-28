import { useState } from 'react'
import api, { parseError } from '../api'
import { useFetch } from '../hooks'
import { label, PRIORITIES, PROJECT_STATUSES, TASK_STATUSES } from '../utils'
import { Alert, Field, Modal } from './ui'

/** Shared submit helper: handles busy + validation errors */
function useSubmit(fn, onDone) {
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState(null)
  const submit = async (e) => {
    e?.preventDefault()
    setBusy(true); setErr(null)
    try { const r = await fn(); onDone(r?.data) } catch (ex) { setErr(parseError(ex)) } finally { setBusy(false) }
  }
  return { busy, err, fe: err?.fields || {}, submit }
}

export function ProjectForm({ project, user, onClose, onSaved }) {
  const { data: people } = useFetch('/users?all_interns=1', [])
  const [f, setF] = useState({
    title: project?.title || '', description: project?.description || '', status: project?.status || 'planning',
    start_date: project?.start_date || '', end_date: project?.end_date || '',
    supervisor_id: project?.supervisor_id || (user.role === 'supervisor' ? user.id : ''),
    intern_ids: project?.interns?.map((i) => i.id) || [],
  })
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const toggle = (id) => setF({ ...f, intern_ids: f.intern_ids.includes(id) ? f.intern_ids.filter((x) => x !== id) : [...f.intern_ids, id] })
  const payload = { ...f, supervisor_id: f.supervisor_id || null, start_date: f.start_date || null, end_date: f.end_date || null }
  const { busy, err, fe, submit } = useSubmit(() => (project ? api.put(`/projects/${project.id}`, payload) : api.post('/projects', payload)), onSaved)
  const interns = people.filter((p) => p.role === 'intern')
  const supervisors = people.filter((p) => p.role === 'supervisor')

  return (
    <Modal title={project ? 'Edit project' : 'New project'} onClose={onClose} wide>
      <form onSubmit={submit}>
        <Alert>{err && !Object.keys(fe).length && err.message}</Alert>
        <Field label="Title *" error={fe.title}><input required value={f.title} onChange={set('title')} autoFocus /></Field>
        <Field label="Description" error={fe.description}><textarea rows={3} value={f.description} onChange={set('description')} /></Field>
        <div className="grid-2">
          <Field label="Status" error={fe.status}>
            <select value={f.status} onChange={set('status')}>{PROJECT_STATUSES.map((s) => <option key={s} value={s}>{label(s)}</option>)}</select>
          </Field>
          <Field label="Supervisor" error={fe.supervisor_id}>
            <select value={f.supervisor_id} onChange={set('supervisor_id')} disabled={user.role === 'supervisor'}>
              <option value="">— None —</option>
              {supervisors.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </Field>
          <Field label="Start date" error={fe.start_date}><input type="date" value={f.start_date} onChange={set('start_date')} /></Field>
          <Field label="End date (deadline)" error={fe.end_date}><input type="date" value={f.end_date} onChange={set('end_date')} /></Field>
        </div>
        <Field label={`Assign interns (${f.intern_ids.length} selected)`} error={fe.intern_ids}>
          <div className="check-grid">
            {interns.map((i) => (
              <label key={i.id} className={`check ${f.intern_ids.includes(i.id) ? 'checked' : ''}`}>
                <input type="checkbox" checked={f.intern_ids.includes(i.id)} onChange={() => toggle(i.id)} />
                <span>{i.name}<small className="muted">{i.profile?.department || i.email}</small></span>
              </label>
            ))}
            {!interns.length && <span className="muted">No interns available.</span>}
          </div>
        </Field>
        <div className="modal-foot">
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Save project'}</button>
        </div>
      </form>
    </Modal>
  )
}

export function TaskForm({ task, projectId, onClose, onSaved }) {
  const { data: projects } = useFetch('/projects', [])
  const { data: people } = useFetch('/users?all_interns=1', [])
  const [f, setF] = useState({
    project_id: task?.project_id || projectId || '', title: task?.title || '', description: task?.description || '',
    assigned_to: task?.assigned_to || '', priority: task?.priority || 'medium', status: task?.status || 'todo', due_date: task?.due_date || '',
  })
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const project = projects.find((p) => p.id === Number(f.project_id))
  const members = new Set(project?.interns?.map((i) => i.id) || [])
  const interns = people.filter((p) => p.role === 'intern').sort((a, b) => members.has(b.id) - members.has(a.id))
  const payload = { ...f, assigned_to: f.assigned_to || null, due_date: f.due_date || null }
  const { busy, err, fe, submit } = useSubmit(() => (task ? api.put(`/tasks/${task.id}`, payload) : api.post('/tasks', payload)), onSaved)

  return (
    <Modal title={task ? 'Edit task' : 'New task'} onClose={onClose}>
      <form onSubmit={submit}>
        <Alert>{err && !Object.keys(fe).length && err.message}</Alert>
        <Field label="Project *" error={fe.project_id}>
          <select required value={f.project_id} onChange={set('project_id')} disabled={!!projectId}>
            <option value="">Select project…</option>
            {projects.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
          </select>
        </Field>
        <Field label="Title *" error={fe.title}><input required value={f.title} onChange={set('title')} /></Field>
        <Field label="Description" error={fe.description}><textarea rows={3} value={f.description} onChange={set('description')} /></Field>
        <div className="grid-2">
          <Field label="Assign to" error={fe.assigned_to} hint="Non-members are added to the project automatically">
            <select value={f.assigned_to} onChange={set('assigned_to')}>
              <option value="">— Unassigned —</option>
              {interns.map((i) => <option key={i.id} value={i.id}>{i.name}{members.has(i.id) ? '' : ' (not on project)'}</option>)}
            </select>
          </Field>
          <Field label="Deadline" error={fe.due_date}><input type="date" value={f.due_date} onChange={set('due_date')} /></Field>
          <Field label="Priority" error={fe.priority}>
            <select value={f.priority} onChange={set('priority')}>{PRIORITIES.map((p) => <option key={p} value={p}>{label(p)}</option>)}</select>
          </Field>
          <Field label="Status" error={fe.status}>
            <select value={f.status} onChange={set('status')}>{TASK_STATUSES.map((s) => <option key={s} value={s}>{label(s)}</option>)}</select>
          </Field>
        </div>
        <div className="modal-foot">
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Save task'}</button>
        </div>
      </form>
    </Modal>
  )
}

export { useSubmit }
