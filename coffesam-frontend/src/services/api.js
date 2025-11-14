const API_BASE = import.meta.env.VITE_API_BASE || 'http://127.0.0.1:8000';

export async function apiGet(path, token = '') {
  const resp = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    }
  });
  const data = await resp.json().catch(() => ({}));
  return { ok: resp.ok, status: resp.status, data };
}
