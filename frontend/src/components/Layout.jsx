import { useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { label } from '../utils'
import { Avatar } from './ui'

const I = {
  dash: 'M3 13h8V3H3v10zm0 8h8v-6H3v6zm10 0h8V11h-8v10zm0-18v6h8V3h-8z',
  proj: 'M10 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2h-8l-2-2z',
  task: 'M19 3h-4.18C14.4 1.84 13.3 1 12 1s-2.4.84-2.82 2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-9 14l-4-4 1.41-1.41L10 14.17l6.59-6.59L18 9l-8 8z',
  report: 'M14 2H6c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z',
  eval: 'M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z',
  interns: 'M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z',
  users: 'M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4zm0 10.99h7c-.53 4.12-3.28 7.79-7 8.94V12H5V6.3l7-3.11v8.8z',
  profile: 'M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z',
}
const Icon = ({ d }) => <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d={d} /></svg>

export default function Layout() {
  const { user, logout } = useAuth()
  const nav = useNavigate()
  const [open, setOpen] = useState(false)
  const staff = user.role !== 'intern'

  const links = [
    ['/', 'Dashboard', I.dash],
    ['/projects', 'Projects', I.proj],
    ['/tasks', staff ? 'Tasks' : 'My Tasks', I.task],
    ['/reports', staff ? 'Progress Reports' : 'My Reports', I.report],
    ['/evaluations', staff ? 'Evaluations' : 'My Feedback', I.eval],
    staff && ['/interns', 'Interns', I.interns],
    user.role === 'admin' && ['/users', 'Users & Roles', I.users],
    ['/profile', 'My Profile', I.profile],
  ].filter(Boolean)

  return (
    <div className="shell">
      <aside className={`sidebar ${open ? 'open' : ''}`}>
        <div className="brand"><span className="brand-mark">IH</span> InternHub</div>
        <nav onClick={() => setOpen(false)}>
          {links.map(([to, text, icon]) => (
            <NavLink key={to} to={to} end={to === '/'} className="nav-link"><Icon d={icon} />{text}</NavLink>
          ))}
        </nav>
        <div className="sidebar-foot">
          <Avatar name={user.name} size={34} />
          <div className="who">
            <div className="who-name">{user.name}</div>
            <div className="who-role">{label(user.role)}</div>
          </div>
          <button className="icon-btn" title="Sign out" aria-label="Sign out" onClick={async () => { await logout(); nav('/login') }}>⎋</button>
        </div>
      </aside>
      {open && <div className="scrim" onClick={() => setOpen(false)} />}
      <div className="main">
        <header className="topbar">
          <button className="icon-btn menu-btn" onClick={() => setOpen(true)} aria-label="Open menu">☰</button>
          <span className="topbar-title">Internship & Project Management</span>
        </header>
        <main className="content"><Outlet /></main>
      </div>
    </div>
  )
}
