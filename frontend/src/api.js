import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  headers: { Accept: 'application/json' },
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  (r) => r,
  (err) => {
    if (err.response?.status === 401 && !err.config.url.includes('/login')) {
      localStorage.removeItem('token')
      if (location.pathname !== '/login') location.href = '/login'
    }
    return Promise.reject(err)
  },
)

/** Turn a Laravel error response into { message, fields } */
export function parseError(err) {
  const data = err?.response?.data
  const fields = {}
  if (data?.errors) for (const [k, v] of Object.entries(data.errors)) fields[k] = v[0]
  return { message: data?.message || err.message || 'Something went wrong', fields }
}

export default api
