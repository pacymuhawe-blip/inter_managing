import { useEffect, useState } from 'react'
import { initials, label } from '../utils'

export function Modal({ title, onClose, children, wide }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`modal ${wide ? 'modal-wide' : ''}`} role="dialog" aria-modal="true" aria-label={title}>
        <div className="modal-head">
          <h2>{title}</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Close">✕</button>
        </div>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  )
}

export function Badge({ value, kind }) {
  if (!value) return null
  return <span className={`badge badge-${kind || value}`}>{label(value)}</span>
}

export function Progress({ value }) {
  const v = Math.max(0, Math.min(100, value || 0))
  return (
    <div className="progress" title={`${v}% complete`}>
      <div className="progress-bar" style={{ width: `${v}%` }} />
    </div>
  )
}

export function Avatar({ name, size = 32 }) {
  const hue = [...(name || '')].reduce((a, c) => a + c.charCodeAt(0), 0) % 360
  return (
    <span className="avatar" style={{ width: size, height: size, fontSize: size * 0.4, background: `hsl(${hue} 55% 92%)`, color: `hsl(${hue} 45% 32%)` }}>
      {initials(name)}
    </span>
  )
}

export function Field({ label, error, children, hint }) {
  return (
    <label className={`field ${error ? 'has-error' : ''}`}>
      <span className="field-label">{label}</span>
      {children}
      {hint && !error && <span className="field-hint">{hint}</span>}
      {error && <span className="field-error">{error}</span>}
    </label>
  )
}

export function Stars({ value, onChange }) {
  return (
    <span className="stars" role={onChange ? 'radiogroup' : undefined}>
      {[1, 2, 3, 4, 5].map((n) => (
        <button type="button" key={n} disabled={!onChange} className={n <= value ? 'on' : ''} onClick={() => onChange?.(n)} aria-label={`${n} of 5`}>★</button>
      ))}
    </span>
  )
}

export function Empty({ title, children }) {
  return (
    <div className="empty">
      <div className="empty-title">{title}</div>
      {children && <div className="muted">{children}</div>}
    </div>
  )
}

export function Spinner() {
  return <div className="spinner-wrap"><div className="spinner" /></div>
}

export function Alert({ children, kind = 'error' }) {
  if (!children) return null
  return <div className={`alert alert-${kind}`}>{children}</div>
}

/** Button that asks for confirmation inline before running onConfirm */
export function ConfirmButton({ onConfirm, children = 'Delete', className = 'btn btn-danger-ghost btn-sm' }) {
  const [ask, setAsk] = useState(false)
  if (!ask) return <button type="button" className={className} onClick={() => setAsk(true)}>{children}</button>
  return (
    <span className="confirm">
      <span className="muted">Sure?</span>
      <button type="button" className="btn btn-danger btn-sm" onClick={() => { setAsk(false); onConfirm() }}>Yes</button>
      <button type="button" className="btn btn-ghost btn-sm" onClick={() => setAsk(false)}>No</button>
    </span>
  )
}

export function PageHeader({ title, subtitle, children }) {
  return (
    <div className="page-header">
      <div>
        <h1>{title}</h1>
        {subtitle && <p className="muted">{subtitle}</p>}
      </div>
      <div className="page-actions">{children}</div>
    </div>
  )
}
