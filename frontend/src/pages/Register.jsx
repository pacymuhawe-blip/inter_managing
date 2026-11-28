import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { parseError } from '../api'
import { Alert, Field } from '../components/ui'
import { useAuth } from '../context/AuthContext'

export default function Register() {
  const { register } = useAuth()
  const nav = useNavigate()
  const [f, setF] = useState({ name: '', email: '', phone: '', password: '', password_confirmation: '', institution: '', course: '', department: '', start_date: '', end_date: '', skills: '' })
  const [err, setErr] = useState(null)
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const fe = err?.fields || {}

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true); setErr(null)
    try { await register(f); nav('/') } catch (ex) { setErr(parseError(ex)) } finally { setBusy(false) }
  }

  return (
    <div className="auth-page">
      <div className="auth-side">
        <div className="brand brand-lg"><span className="brand-mark">IH</span> InternHub</div>
        <h1>Join as an intern.</h1>
        <p>Create your profile to receive project assignments, track your tasks and submit progress reports to your supervisor.</p>
      </div>
      <div className="auth-form-wrap">
        <form className="auth-card auth-card-wide" onSubmit={submit}>
          <h2>Intern registration</h2>
          <Alert>{err && !Object.keys(fe).length && err.message}</Alert>
          <h3 className="form-section">Account</h3>
          <div className="grid-2">
            <Field label="Full name *" error={fe.name}><input required value={f.name} onChange={set('name')} /></Field>
            <Field label="Email *" error={fe.email}><input type="email" required value={f.email} onChange={set('email')} /></Field>
            <Field label="Password *" error={fe.password} hint="At least 8 characters"><input type="password" required value={f.password} onChange={set('password')} /></Field>
            <Field label="Confirm password *"><input type="password" required value={f.password_confirmation} onChange={set('password_confirmation')} /></Field>
            <Field label="Phone" error={fe.phone}><input value={f.phone} onChange={set('phone')} /></Field>
          </div>
          <h3 className="form-section">Internship details</h3>
          <div className="grid-2">
            <Field label="Institution / University" error={fe.institution}><input value={f.institution} onChange={set('institution')} /></Field>
            <Field label="Course / Programme" error={fe.course}><input value={f.course} onChange={set('course')} /></Field>
            <Field label="Department" error={fe.department}><input value={f.department} onChange={set('department')} placeholder="e.g. Software" /></Field>
            <Field label="Skills" error={fe.skills}><input value={f.skills} onChange={set('skills')} placeholder="Comma separated" /></Field>
            <Field label="Start date" error={fe.start_date}><input type="date" value={f.start_date} onChange={set('start_date')} /></Field>
            <Field label="End date" error={fe.end_date}><input type="date" value={f.end_date} onChange={set('end_date')} /></Field>
          </div>
          <button className="btn btn-primary btn-block" disabled={busy}>{busy ? 'Creating account…' : 'Create account'}</button>
          <p className="muted center">Already registered? <Link to="/login">Sign in</Link></p>
        </form>
      </div>
    </div>
  )
}
