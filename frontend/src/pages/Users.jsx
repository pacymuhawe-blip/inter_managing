import { useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../api'
import { useSubmit } from '../components/forms'
import { Alert, Avatar, Badge, ConfirmButton, Empty, Field, Modal, PageHeader, Spinner } from '../components/ui'
import { useAuth } from '../context/AuthContext'
import { useFetch } from '../hooks'
import { label } from '../utils'

export function UserForm({ user, defaultRole = 'intern', onClose, onSaved }) {
  const { data: supervisors } = useFetch('/users?role=supervisor', [])
  const p = user?.profile || {}
  const [f, setF] = useState({
    name: user?.name || '', email: user?.email || '', password: '', role: user?.role || defaultRole, phone: user?.phone || '', is_active: user?.is_active ?? true,
    supervisor_id: p.supervisor_id || '', institution: p.institution || '', course: p.course || '', department: p.department || '',
    start_date: p.start_date || '', end_date: p.end_date || '', skills: p.skills || '', bio: p.bio || '',
  })
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const payload = { ...f, supervisor_id: f.supervisor_id || null, start_date: f.start_date || null, end_date: f.end_date || null }
  const { busy, err, fe, submit } = useSubmit(() => (user ? api.put(`/users/${user.id}`, payload) : api.post('/users', payload)), onSaved)

  return (
    <Modal title={user ? `Edit ${user.name}` : 'Add user'} onClose={onClose} wide>
      <form onSubmit={submit}>
        <Alert>{err && !Object.keys(fe).length && err.message}</Alert>
        <div className="grid-2">
          <Field label="Full name *" error={fe.name}><input required value={f.name} onChange={set('name')} /></Field>
          <Field label="Email *" error={fe.email}><input type="email" required value={f.email} onChange={set('email')} /></Field>
          <Field label={user ? 'New password' : 'Password *'} error={fe.password} hint={user ? 'Leave blank to keep current password' : 'At least 8 characters'}>
            <input type="password" required={!user} value={f.password} onChange={set('password')} autoComplete="new-password" />
          </Field>
          <Field label="Phone" error={fe.phone}><input value={f.phone} onChange={set('phone')} /></Field>
          <Field label="Role *" error={fe.role}>
            <select value={f.role} onChange={set('role')}>
              <option value="intern">Intern</option><option value="supervisor">Supervisor</option><option value="admin">Admin</option>
            </select>
          </Field>
          <Field label="Account status">
            <select value={f.is_active ? '1' : '0'} onChange={(e) => setF({ ...f, is_active: e.target.value === '1' })}>
              <option value="1">Active</option><option value="0">Deactivated</option>
            </select>
          </Field>
        </div>
        {f.role === 'intern' && <>
          <h3 className="form-section">Intern profile</h3>
          <div className="grid-2">
            <Field label="Supervisor" error={fe.supervisor_id}>
              <select value={f.supervisor_id} onChange={set('supervisor_id')}><option value="">— None —</option>{supervisors.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
            </Field>
            <Field label="Institution" error={fe.institution}><input value={f.institution} onChange={set('institution')} /></Field>
            <Field label="Course" error={fe.course}><input value={f.course} onChange={set('course')} /></Field>
            <Field label="Department" error={fe.department}><input value={f.department} onChange={set('department')} /></Field>
            <Field label="Start date" error={fe.start_date}><input type="date" value={f.start_date} onChange={set('start_date')} /></Field>
            <Field label="End date" error={fe.end_date}><input type="date" value={f.end_date} onChange={set('end_date')} /></Field>
          </div>
          <Field label="Skills" error={fe.skills}><input value={f.skills} onChange={set('skills')} /></Field>
        </>}
        <div className="modal-foot">
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Save'}</button>
        </div>
      </form>
    </Modal>
  )
}

export default function Users() {
  const { user: me } = useAuth()
  const [role, setRole] = useState('')
  const [search, setSearch] = useState('')
  const { data, loading, reload } = useFetch(`/users?role=${role}`, [])
  const [form, setForm] = useState(null)
  const [error, setError] = useState(null)
  const list = data.filter((u) => `${u.name} ${u.email}`.toLowerCase().includes(search.toLowerCase()))

  const toggleActive = async (u) => {
    setError(null)
    try { await api.put(`/users/${u.id}`, { ...u, ...(u.profile || {}), id: undefined, is_active: !u.is_active }); reload() } catch (e) { setError(e.response?.data?.message) }
  }

  return (
    <>
      <PageHeader title="Users & Roles" subtitle="Manage accounts, assign roles and activate or deactivate access.">
        <button className="btn btn-primary" onClick={() => setForm({})}>+ Add user</button>
      </PageHeader>
      <div className="toolbar">
        <input className="search" placeholder="Search name or email…" value={search} onChange={(e) => setSearch(e.target.value)} />
        <div className="chips">
          {['', 'admin', 'supervisor', 'intern'].map((r) => <button key={r} className={`chip ${role === r ? 'active' : ''}`} onClick={() => setRole(r)}>{r ? label(r) + 's' : 'All'}</button>)}
        </div>
      </div>
      {error && <div className="alert alert-error">{error}</div>}
      {loading && !data.length ? <Spinner /> : !list.length ? <Empty title="No users found" /> : (
        <div className="card table-wrap">
          <table className="table">
            <thead><tr><th>User</th><th>Role</th><th>Phone</th><th>Status</th><th /></tr></thead>
            <tbody>
              {list.map((u) => (
                <tr key={u.id}>
                  <td><span className="person"><Avatar name={u.name} /><span>{u.role === 'intern' ? <Link to={`/interns/${u.id}`}><b>{u.name}</b></Link> : <b>{u.name}</b>}<div className="muted sm">{u.email}</div></span></span></td>
                  <td><Badge value={u.role} kind={`role-${u.role}`} /></td>
                  <td>{u.phone || '—'}</td>
                  <td><Badge value={u.is_active ? 'active' : 'inactive'} kind={u.is_active ? 'done' : 'overdue'} /></td>
                  <td className="actions">
                    <button className="btn btn-ghost btn-sm" onClick={() => setForm(u)}>Edit</button>
                    {u.id !== me.id && <button className="btn btn-ghost btn-sm" onClick={() => toggleActive(u)}>{u.is_active ? 'Deactivate' : 'Activate'}</button>}
                    {u.id !== me.id && <ConfirmButton onConfirm={async () => { await api.delete(`/users/${u.id}`); reload() }} />}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {form && <UserForm user={form.id ? form : null} onClose={() => setForm(null)} onSaved={() => { setForm(null); reload() }} />}
    </>
  )
}
