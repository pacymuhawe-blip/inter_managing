import { useCallback, useEffect, useState } from 'react'
import api from './api'

/** GET a resource; returns { data, loading, error, reload } */
export function useFetch(url, initial = null) {
  const [data, setData] = useState(initial)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const reload = useCallback(() => {
    if (!url) return
    setLoading(true)
    return api.get(url)
      .then((r) => { setData(r.data); setError(null) })
      .catch((e) => setError(e.response?.data?.message || e.message))
      .finally(() => setLoading(false))
  }, [url])

  useEffect(() => { reload() }, [reload])
  return { data, setData, loading, error, reload }
}
