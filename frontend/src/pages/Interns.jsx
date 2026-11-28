import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Avatar, Empty, PageHeader, Spinner } from '../components/ui'
import { useAuth } from '../context/AuthContext'
import { useFetch } from '../hooks'
import { fmtDate } from '../utils'
import { UserForm } from './Users'

export default function Interns() {
  const { user } = useAuth()
  const [search, setSearch] = useState('')
  const { data, loading, reload } = useFetch('/users?role=intern', [])
  const [adding, setAdding] = useState(false)
  const list = data.filter((u) => `${u.name} ${u.email} ${u.profile?.institution} ${u.profile?.department}`.toLowerCase().includes(search.toLowerCase()))

  return (
    <>
      <PageHeader title="Interns" subtitle={user.role === 'admin' ? 'All registered interns.' : 'Interns you supervise or who work on your projects.'}>
        {user.role === 'admin' && <button className="btn btn-primary" onClick={() => setAdding(true)}>+ Add intern</button>}
      </PageHeader>
      <div className="toolbar"><input className="search" placeholder="Search by name, institution, department…" value={search} onChange={(e) => setSearch(e.target.value)} /></div>
      {loading && !data.length ? <Spinner /> : !list.length ? <Empty title="No interns found" /> : (
        <div className="cards">
          {list.map((u) => (
            <Link key={u.id} to={`/interns/${u.id}`} className="card intern-card">
              <div className="person"><Avatar name={u.name} size={44} /><div><b>{u.name}</b><div className="muted sm">{u.email}</div></div></div>
              <div className="kv"><span>Institution</span><b>{u.profile?.institution || '—'}</b></div>
              <div className="kv"><span>Department</span><b>{u.profile?.department || '—'}</b></div>
              <div className="kv"><span>Supervisor</span><b>{u.profile?.supervisor?.name || '—'}</b></div>
              <div className="kv"><span>Period</span><b className="sm">{fmtDate(u.profile?.start_date)} – {fmtDate(u.profile?.end_date)}</b></div>
              <div className="row-between muted sm"><span>{u.projects_count} project(s)</span><span>{u.tasks_count} task(s)</span>{!u.is_active && <span className="text-red">Inactive</span>}</div>
            </Link>
          ))}
        </div>
      )}
      {adding && <UserForm defaultRole="intern" onClose={() => setAdding(false)} onSaved={() => { setAdding(false); reload() }} />}
    </>
  )
}
