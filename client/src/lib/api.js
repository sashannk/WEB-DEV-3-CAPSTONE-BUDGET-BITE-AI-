// Thin Fetch API wrapper: attaches the access token and silently refreshes it once on 401.
const BASE = import.meta.env.VITE_API_URL || '/api';
const KEY = 'budgetbite.tokens';

export const tokenStore = {
  get() {
    try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; }
  },
  set(tokens) { localStorage.setItem(KEY, JSON.stringify(tokens)); },
  clear() { localStorage.removeItem(KEY); },
};

export class ApiError extends Error {
  constructor(message, status, errors) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}

let refreshing = null; // single-flight so parallel 401s trigger only one refresh

async function refreshTokens() {
  const { refreshToken } = tokenStore.get();
  if (!refreshToken) throw new ApiError('Session expired', 401);
  if (!refreshing) {
    refreshing = fetch(`${BASE}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    })
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new ApiError(data.message || 'Session expired', res.status);
        tokenStore.set({ accessToken: data.accessToken, refreshToken: data.refreshToken });
        return data;
      })
      .finally(() => { refreshing = null; });
  }
  return refreshing;
}

export async function api(path, { method = 'GET', body, auth = true, _retried = false } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  const { accessToken } = tokenStore.get();
  if (auth && accessToken) headers.Authorization = `Bearer ${accessToken}`;

  let res;
  try {
    res = await fetch(`${BASE}${path}`, { method, headers, body: body ? JSON.stringify(body) : undefined });
  } catch {
    throw new ApiError('Cannot reach the server. Is the API running?', 0);
  }

  const data = await res.json().catch(() => ({}));

  if (res.status === 401 && auth && !_retried && tokenStore.get().refreshToken && path !== '/auth/refresh') {
    try {
      await refreshTokens();
      return api(path, { method, body, auth, _retried: true });
    } catch (err) {
      tokenStore.clear();
      window.dispatchEvent(new Event('auth:logout'));
      throw err;
    }
  }

  if (!res.ok) throw new ApiError(data.message || `Request failed (${res.status})`, res.status, data.errors);
  return data;
}
