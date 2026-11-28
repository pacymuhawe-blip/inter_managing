import { useState } from 'react'
import api from '../api'
import { useSubmit } from '../components/forms'
import { Alert, Avatar, ConfirmButton, Empty, Field, Modal, PageHeader, Progress, Spinner, Stars } from '../components/ui'
import { useAuth } from '../context/AuthContext'
import { useFetch } from '../hooks'
import { CRITERIA, fmtDate } from '../utils'

function EvaluationForm({ evaluation, onClose, onSaved }) {
  const { data: interns } = useFetch('/users?role=intern', [])
  const { data: projects } = useFetch('/projects', [])
  const [f, setF] = useState({
    intern_id: evaluation?.intern_id || '', project_id: evaluation?.project_id || '', period: evaluation?.period || '',
    ...Object.fromEntries(CRITERIA.map(([k]) => [k, evaluation?.[k] || 3])),
    strengths: evaluation?.strengths || '', improvements: evaluation?.improvements || '', comments: evaluation?.comments || '',
  })
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const avg = (CRITERIA.reduce((a, [k]) => a + Number(f[k]), 0) / CRITERIA.length).toFixed(2)
  const payload = { ...f, project_id: f.project_id || null }
  const { busy, err, fe, submit } = useSubmit(() => (evaluation ? api.put(`/evaluations/${evaluation.id}`, payload) : api.post('/evaluations', payload)), onSaved)

  return (
    <Modal title={evaluation ? 'Edit evaluation' : 'New evaluation'} onClose={onClose} wide>
      <form onSubmit={submit}>
        <Alert>{err && !Object.keys(fe).length && err.message}</Alert>
        <div className="grid-3">
          <Field label="Intern *" error={fe.intern_id}>
            <select required value={f.intern_id} onChange={set('intern_id')}><option value="">Select intern…</option>{interns.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}</select>
          </Field>
          <Field label="Evaluation period *" error={fe.period}><input required value={f.period} onChange={set('period')} placeholder="e.g. Month 1, Week 4, Final" /></Field>
          <Field label="Project" error={fe.project_id}>
            <select value={f.project_id} onChange={set('project_id')}><option value="">General</option>{projects.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}</select>
          </Field>
        </div>
        <div className="criteria">
          {CRITERIA.map(([k, l]) => (
            <div key={k} className="criterion"><span>{l}</span><Stars value={Number(f[k])} onChange={(n) => setF({ ...f, [k]: n })} /></div>
          ))}
          <div className="criterion total"><span>Overall score</span><b>{avg} / 5</b></div>
        </div>
        <div className="grid-2">
          <Field label="Strengths" error={fe.strengths}><textarea rows={3} value={f.strengths} onChange={set('strengths')} /></Field>
          <Field label="Areas for improvement" error={fe.improvements}><textarea rows={3} value={f.improvements} onChange={set('improvements')} /></Field>
        </div>
        <Field label="General comments" error={fe.comments}><textarea rows={2} value={f.comments} onChange={set('comments')} /></Field>
        <div className="modal-foot">
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Save evaluation'}</button>
        </div>
      </form>
    </Modal>
  )
}

export function EvaluationCard({ e, onEdit, onDelete, showIntern = true }) {
  return (
    <article className="card evaluation">
      <div className="row-between">
        <div className="person">
          {showIntern && <Avatar name={e.intern?.name} />}
          <div><b>{showIntern ? e.intern?.name : e.period}</b><div className="muted sm">{showIntern && `${e.period} · `}{e.project?.title || 'General'} · by {e.supervisor?.name || '—'} · {fmtDate(e.created_at)}</div></div>
        </div>
        <div className="score"><span>{Number(e.overall_score).toFixed(1)}</span>/5</div>
      </div>
      <div className="criteria-mini">
        {CRITERIA.map(([k, l]) => (
          <div key={k}><span className="sm muted">{l}</span><Progress value={e[k] * 20} /><span className="sm">{e[k]}</span></div>
        ))}
      </div>
      {e.strengths && <p className="sm"><b>Strengths:</b> {e.strengths}</p>}
      {e.improvements && <p className="sm"><b>To improve:</b> {e.improvements}</p>}
      {e.comments && <p className="sm muted">“{e.comments}”</p>}
      {(onEdit || onDelete) && (
        <div className="report-actions">
          {onEdit && <button className="btn btn-ghost btn-sm" onClick={() => onEdit(e)}>Edit</button>}
          {onDelete && <ConfirmButton onConfirm={() => onDelete(e)} />}
        </div>
      )}
    </article>
  )
}

export default function Evaluations() {
  const { user } = useAuth()
  const intern = user.role === 'intern'
  const { data, loading, reload } = useFetch('/evaluations', [])
  const [form, setForm] = useState(null)
  const canEdit = (e) => user.role === 'admin' || e.supervisor_id === user.id

  return (
    <>
      <PageHeader title={intern ? 'My Feedback & Evaluations' : 'Evaluations'} subtitle={intern ? 'Performance evaluations from your supervisor.' : 'Rate intern performance across key criteria.'}>
        {!intern && <button className="btn btn-primary" onClick={() => setForm({})}>+ New evaluation</button>}
      </PageHeader>
      {loading && !data.length ? <Spinner /> : !data.length ? <Empty title="No evaluations yet" /> : (
        <div className="report-list">
          {data.map((e) => (
            <EvaluationCard key={e.id} e={e} showIntern={!intern}
              onEdit={!intern && canEdit(e) ? setForm : null}
              onDelete={!intern && canEdit(e) ? async () => { await api.delete(`/evaluations/${e.id}`); reload() } : null} />
          ))}
        </div>
      )}
      {form && <EvaluationForm evaluation={form.id ? form : null} onClose={() => setForm(null)} onSaved={() => { setForm(null); reload() }} />}
    </>
  )
}
