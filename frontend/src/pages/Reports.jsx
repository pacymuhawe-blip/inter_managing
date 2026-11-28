import { useState } from 'react'
import api from '../api'
import { useSubmit } from '../components/forms'
import { Alert, Avatar, Badge, ConfirmButton, Empty, Field, Modal, PageHeader, Spinner } from '../components/ui'
import { useAuth } from '../context/AuthContext'
import { useFetch } from '../hooks'
import { fmtDate, label, today } from '../utils'

function ReportForm({ report, onClose, onSaved }) {
  const { data: projects } = useFetch('/projects', [])
  const [f, setF] = useState({
    type: report?.type || 'daily', report_date: report?.report_date || today(), project_id: report?.project_id || '',
    work_done: report?.work_done || '', challenges: report?.challenges || '', next_steps: report?.next_steps || '', hours_spent: report?.hours_spent ?? 8,
  })
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const payload = { ...f, project_id: f.project_id || null }
  const { busy, err, fe, submit } = useSubmit(() => (report ? api.put(`/reports/${report.id}`, payload) : api.post('/reports', payload)), onSaved)

  return (
    <Modal title={report ? 'Edit report' : 'Submit progress report'} onClose={onClose} wide>
      <form onSubmit={submit}>
        <Alert>{err && !Object.keys(fe).length && err.message}</Alert>
        <div className="grid-4">
          <Field label="Report type" error={fe.type}>
            <select value={f.type} onChange={(e) => setF({ ...f, type: e.target.value, hours_spent: e.target.value === 'weekly' ? 40 : 8 })}>
              <option value="daily">Daily</option><option value="weekly">Weekly</option>
            </select>
          </Field>
          <Field label={f.type === 'weekly' ? 'Week ending' : 'Date'} error={fe.report_date}><input type="date" max={today()} required value={f.report_date} onChange={set('report_date')} /></Field>
          <Field label="Project" error={fe.project_id}>
            <select value={f.project_id} onChange={set('project_id')}><option value="">General</option>{projects.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}</select>
          </Field>
          <Field label="Hours spent" error={fe.hours_spent}><input type="number" step="0.5" min="0" required value={f.hours_spent} onChange={set('hours_spent')} /></Field>
        </div>
        <Field label="Work completed *" error={fe.work_done}><textarea rows={4} required value={f.work_done} onChange={set('work_done')} placeholder="What did you accomplish?" /></Field>
        <div className="grid-2">
          <Field label="Challenges / blockers" error={fe.challenges}><textarea rows={3} value={f.challenges} onChange={set('challenges')} /></Field>
          <Field label="Plan for next period" error={fe.next_steps}><textarea rows={3} value={f.next_steps} onChange={set('next_steps')} /></Field>
        </div>
        <div className="modal-foot">
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" disabled={busy}>{busy ? 'Submitting…' : report ? 'Save changes' : 'Submit report'}</button>
        </div>
      </form>
    </Modal>
  )
}

function ReviewModal({ report, onClose, onSaved }) {
  const [comment, setComment] = useState(report.supervisor_comment || '')
  const { busy, fe, submit } = useSubmit(() => api.post(`/reports/${report.id}/review`, { supervisor_comment: comment }), onSaved)
  return (
    <Modal title={`${label(report.type)} report — ${report.intern?.name}`} onClose={onClose} wide>
      <ReportBody r={report} />
      <form onSubmit={submit}>
        <Field label="Supervisor feedback *" error={fe.supervisor_comment}><textarea rows={4} required autoFocus value={comment} onChange={(e) => setComment(e.target.value)} /></Field>
        <div className="modal-foot">
          <button type="button" className="btn btn-ghost" onClick={onClose}>Close</button>
          <button className="btn btn-primary" disabled={busy}>{report.status === 'reviewed' ? 'Update feedback' : 'Mark as reviewed'}</button>
        </div>
      </form>
    </Modal>
  )
}

function ReportBody({ r }) {
  return (
    <div className="report-body">
      <div className="muted sm">{fmtDate(r.report_date)} · {r.project?.title || 'General'} · {r.hours_spent} h</div>
      <h4>Work completed</h4><p>{r.work_done}</p>
      {r.challenges && <><h4>Challenges</h4><p>{r.challenges}</p></>}
      {r.next_steps && <><h4>Next steps</h4><p>{r.next_steps}</p></>}
    </div>
  )
}

export default function Reports() {
  const { user } = useAuth()
  const intern = user.role === 'intern'
  const [filters, setFilters] = useState({ status: '', type: '', intern_id: '' })
  const qs = new URLSearchParams(Object.entries(filters).filter(([, v]) => v)).toString()
  const { data, loading, reload } = useFetch(`/reports?${qs}`, [])
  const { data: people } = useFetch(intern ? null : '/users?role=intern', [])
  const [form, setForm] = useState(null)
  const [review, setReview] = useState(null)
  const set = (k) => (e) => setFilters({ ...filters, [k]: e.target.value })
  const done = () => { setForm(null); setReview(null); reload() }

  return (
    <>
      <PageHeader title={intern ? 'My Progress Reports' : 'Progress Reports'} subtitle={intern ? 'Submit daily or weekly updates for your supervisor.' : 'Review intern reports and leave feedback.'}>
        {intern && <button className="btn btn-primary" onClick={() => setForm({})}>+ Submit report</button>}
      </PageHeader>
      <div className="toolbar">
        <select value={filters.status} onChange={set('status')}><option value="">All statuses</option><option value="submitted">Awaiting review</option><option value="reviewed">Reviewed</option></select>
        <select value={filters.type} onChange={set('type')}><option value="">Daily & weekly</option><option value="daily">Daily</option><option value="weekly">Weekly</option></select>
        {!intern && <select value={filters.intern_id} onChange={set('intern_id')}><option value="">All interns</option>{people.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>}
      </div>
      {loading && !data.length ? <Spinner /> : !data.length ? <Empty title="No reports found">{intern && 'Submit your first progress report.'}</Empty> : (
        <div className="report-list">
          {data.map((r) => (
            <article key={r.id} className="card report">
              <div className="row-between">
                <div className="person">
                  {!intern && <Avatar name={r.intern?.name} />}
                  <div>
                    <b>{intern ? `${label(r.type)} report` : r.intern?.name}</b>
                    <div className="muted sm">{!intern && `${label(r.type)} · `}{fmtDate(r.report_date)} · {r.project?.title || 'General'} · {r.hours_spent} h</div>
                  </div>
                </div>
                <Badge value={r.status} />
              </div>
              <p className="report-text">{r.work_done}</p>
              {r.challenges && <p className="sm"><b>Challenges:</b> {r.challenges}</p>}
              {r.next_steps && <p className="sm"><b>Next:</b> {r.next_steps}</p>}
              {r.supervisor_comment && (
                <div className="feedback"><b>Feedback from {r.reviewer?.name || 'supervisor'}</b><span className="muted sm"> · {fmtDate(r.reviewed_at)}</span><p>{r.supervisor_comment}</p></div>
              )}
              <div className="report-actions">
                {intern && r.status === 'submitted' && <>
                  <button className="btn btn-ghost btn-sm" onClick={() => setForm(r)}>Edit</button>
                  <ConfirmButton onConfirm={async () => { await api.delete(`/reports/${r.id}`); reload() }} />
                </>}
                {!intern && <button className="btn btn-primary btn-sm" onClick={() => setReview(r)}>{r.status === 'reviewed' ? 'Edit feedback' : 'Review'}</button>}
              </div>
            </article>
          ))}
        </div>
      )}
      {form && <ReportForm report={form.id ? form : null} onClose={() => setForm(null)} onSaved={done} />}
      {review && <ReviewModal report={review} onClose={() => setReview(null)} onSaved={done} />}
    </>
  )
}
