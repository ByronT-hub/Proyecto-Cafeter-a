// src/services/pagos.api.js
const API_BASE = import.meta.env.VITE_API_BASE || 'http://127.0.0.1:8000';

export async function autorizarPago(token, body) {
  const resp = await fetch(`${API_BASE}/api/pagos/autorizar`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    },
    body: JSON.stringify(body)
  });

  const data = await resp.json().catch(() => ({}));
  return { ok: resp.ok, status: resp.status, data };
}
