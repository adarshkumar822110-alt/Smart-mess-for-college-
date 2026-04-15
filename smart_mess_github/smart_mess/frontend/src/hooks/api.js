import { useState, useEffect, useCallback } from 'react'
import { api } from '../api/client'

export function useApi(path, params = {}) {
  const [data, setData]       = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError]     = useState(null)

  const paramStr = JSON.stringify(params)

  const load = useCallback(async () => {
    if (!path) return
    setLoading(true)
    setError(null)
    try {
      const parsed = JSON.parse(paramStr)
      const qs = Object.entries(parsed)
        .filter(([, v]) => v !== undefined && v !== '')
        .map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&')
      const url = qs ? `${path}?${qs}` : path
      const res = await api(url)
      setData(res)
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }, [path, paramStr])

  useEffect(() => { load() }, [load])

  return { data, loading, error, reload: load }
}
