import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { parseError } from '../api'
import { Alert, Field } from '../components/ui'
import { useAuth } from '../context/AuthContext'

const DEMO = [['Admin', 'admin@ims.test'], ['Supervisor', 'supervisor@ims.test'], ['Intern', 'intern@ims.test']]

export default function Login() {
  const { login } = useAuth()
  const nav = useNavigate()
  const [form, setForm] = useState({ email: '', password: '' })
  const [err, setErr] = useState(null)
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true); setErr(null)
    try { await login(form.email, form.password); nav('/') } catch (ex) { setErr(parseError(ex)) } finally { setBusy(false) }
  }

  return (
    <div className="auth-page">
      <div className="auth-side">
        <div className="brand brand-lg"><span className="brand-mark">IH</span> InternHub</div>
        <h1>Manage interns, projects and progress in one place.</h1>
        <p>Assign tasks with deadlines, collect daily and weekly reports, give feedback and track completion at a glance.</p>
      </div>
      <div className="auth-form-wrap">
        <form className="auth-card" onSubmit={submit}>
          <h2>Sign in</h2>
          <p className="muted">Welcome back. Enter your credentials to continue.</p>
          <Alert>{err?.message !== err?.fields?.email && err?.message}</Alert>
          <Field label="Email" error={err?.fields?.email}>
            <input type="email" required autoFocus value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </Field>
          <Field label="Password" error={err?.fields?.password}>
            <input type="password" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          </Field>
          <button className="btn btn-primary btn-block" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
          <p className="muted center">New intern? <Link to="/register">Create an account</Link></p>
          <div className="demo">
            <span className="muted">Demo accounts (password: <code>password</code>)</span>
            <div className="demo-btns">
              {DEMO.map(([r, email]) => (
                <button type="button" key={r} className="btn btn-ghost btn-sm" onClick={() => setForm({ email, password: 'password' })}>{r}</button>
              ))}
            </div>
          </div>
        </form>
      </div>
    </div>
  )
}
