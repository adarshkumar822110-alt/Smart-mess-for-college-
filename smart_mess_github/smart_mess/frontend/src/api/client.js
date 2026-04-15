const BASE = (import.meta.env?.VITE_API_URL || '/api').replace(/\/$/, '')

let _accessToken = null
let _refreshToken = localStorage.getItem('refreshToken') || null
let _refreshPromise = null

export function setTokens(access, refresh) {
  _accessToken = access
  _refreshToken = refresh
  if (refresh) localStorage.setItem('refreshToken', refresh)
  else localStorage.removeItem('refreshToken')
}

export function clearTokens() {
  _accessToken = null
  _refreshToken = null
  localStorage.removeItem('refreshToken')
}

export function getAccessToken() { return _accessToken }

async function doRefresh() {
  if (!_refreshToken) throw new Error('No refresh token')
  const res = await fetch(`${BASE}/auth/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refreshToken: _refreshToken }),
  })
  if (!res.ok) { clearTokens(); throw new Error('Session expired') }
  const data = await res.json()
  _accessToken = data.accessToken
  if (data.refreshToken) {
    _refreshToken = data.refreshToken
    localStorage.setItem('refreshToken', _refreshToken)
  }
  return _accessToken
}

async function getToken() {
  if (_accessToken) return _accessToken
  if (!_refreshPromise) _refreshPromise = doRefresh().finally(() => { _refreshPromise = null })
  return _refreshPromise
}

export async function api(path, options = {}) {
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) }

  try {
    const token = await getToken()
    headers['Authorization'] = `Bearer ${token}`
  } catch {
    /* public endpoint */
  }

  const res = await fetch(`${BASE}${path}`, { ...options, headers })

  if (res.status === 401 && _refreshToken && !options._retry) {
    try {
      _accessToken = null
      const token = await getToken()
      headers['Authorization'] = `Bearer ${token}`
      const retry = await fetch(`${BASE}${path}`, { ...options, headers, _retry: true })
      if (!retry.ok) {
        const err = await retry.json().catch(() => ({}))
        throw Object.assign(new Error(err.message || retry.statusText), { status: retry.status })
      }
      return retry.status === 204 ? null : retry.json()
    } catch {
      clearTokens()
      window.location.href = '/login'
      throw new Error('Session expired')
    }
  }

  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw Object.assign(new Error(err.message || res.statusText), { status: res.status })
  }

  return res.status === 204 ? null : res.json()
}

export const apiPublic = async (path, options = {}) => {
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) }
  const res = await fetch(`${BASE}${path}`, { ...options, headers })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw Object.assign(new Error(err.message || res.statusText), { status: res.status })
  }
  return res.status === 204 ? null : res.json()
}
