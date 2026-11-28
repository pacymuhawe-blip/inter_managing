export const fmtDate = (d) => (d ? new Date(d.length === 10 ? d + 'T00:00:00' : d).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : '—')

export const label = (s) => (s ? s.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()) : '')

export const initials = (name = '') => name.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0]).join('').toUpperCase()

export const today = () => new Date().toISOString().slice(0, 10)

export const TASK_STATUSES = ['todo', 'in_progress', 'review', 'done']
export const PROJECT_STATUSES = ['planning', 'active', 'on_hold', 'completed']
export const PRIORITIES = ['low', 'medium', 'high']
export const CRITERIA = [
  ['technical_skills', 'Technical skills'],
  ['communication', 'Communication'],
  ['teamwork', 'Teamwork'],
  ['punctuality', 'Punctuality'],
  ['initiative', 'Initiative'],
]
