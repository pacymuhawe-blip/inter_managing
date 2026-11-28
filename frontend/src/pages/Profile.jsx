import { useState } from 'react'
import api from '../api'
import { useSubmit } from '../components/forms'
import { Alert, Avatar, Badge, Field, PageHeader } from '../components/ui'
import { useAuth } from '../context/AuthContext'

export default function Profile() {
  const { user, setUser } = useAuth()
  const p = user.profile || {}
  const intern = user.role === 'intern'
  const [f, setF] = useState({ name: user.name, email: user.email, phone: user.phone || '', institution: p.institution || '', course: p.course || '', department: p.department || '', start_date: p.start_date || '', end_date: p.end_date || '', skills: p.skills || '', bio: p.bio || '' })
  const [pw, setPw] = useState({ current_password: '', password: '', password_confirmation: '' })
  const [msg, setMsg] = useState(null)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const setP = (k) => (e) => setPw({ ...pw, [k]: e.target.value })

  const profile = useSubmit(() => api.put('/me', { ...f, start_date: f.start_date || null, end_date: f.end_date || null }), (u) => { setUser(u); setMsg('Profile saved.') })
  const password = useSubmit(() => api.put('/me/password', pw), () => { setPw({ current_password: '', password: '', password_confirmation: '' }); setMsg('Password changed.') })

  return (
    <>
      <PageHeader title="My Profile" subtitle="Keep your details up to date." />
      <Alert kind="success">{msg}</Alert>
      <div className="detail-grid">
        <form className="card" onSubmit={(e) => { setMsg(null); profile.submit(e) }}>
          <div className="person profile-head"><Avatar name={user.name} size={56} /><div><h3>{user.name}</h3><Badge value={user.role} kind={`role-${user.role}`} /></div></div>
          <Alert>{profile.err && !Object.keys(profile.fe).length && profile.err.message}</Alert>
          <div className="grid-2">
            <Field label="Full name" error={profile.fe.name}><input required value={f.name} onChange={set('name')} /></Field>
            <Field label="Email" error={profile.fe.email}><input type="email" required value={f.email} onChange={set('email')} /></Field>
            <Field label="Phone" error={profile.fe.phone}><input value={f.phone} onChange={set('phone')} /></Field>
            {intern && <Field label="Supervisor"><input disabled value={p.supervisor?.name || 'Not assigned yet'} /></Field>}
          </div>
          {intern && <>
            <h3 className="form-section">Internship</h3>
            <div className="grid-2">
              <Field label="Institution" error={profile.fe.institution}><input value={f.institution} onChange={set('institution')} /></Field>
              <Field label="Course" error={profile.fe.course}><input value={f.course} onChange={set('course')} /></Field>
              <Field label="Department" error={profile.fe.department}><input value={f.department} onChange={set('department')} /></Field>
              <Field label="Skills" error={profile.fe.skills}><input value={f.skills} onChange={set('skills')} /></Field>
              <Field label="Start date" error={profile.fe.start_date}><input type="date" value={f.start_date} onChange={set('start_date')} /></Field>
              <Field label="End date" error={profile.fe.end_date}><input type="date" value={f.end_date} onChange={set('end_date')} /></Field>
            </div>
            <Field label="Short bio" error={profile.fe.bio}><textarea rows={3} value={f.bio} onChange={set('bio')} /></Field>
          </>}
          <button className="btn btn-primary" disabled={profile.busy}>{profile.busy ? 'Saving…' : 'Save profile'}</button>
        </form>
        <form className="card" onSubmit={(e) => { setMsg(null); password.submit(e) }}>
          <div className="card-head"><h3>Change password</h3></div>
          <Field label="Current password" error={password.fe.current_password}><input type="password" required value={pw.current_password} onChange={setP('current_password')} /></Field>
          <Field label="New password" error={password.fe.password}><input type="password" required value={pw.password} onChange={setP('password')} /></Field>
          <Field label="Confirm new password"><input type="password" required value={pw.password_confirmation} onChange={setP('password_confirmation')} /></Field>
          <button className="btn btn-primary" disabled={password.busy}>Update password</button>
        </form>
      </div>
    </>
  )
}
