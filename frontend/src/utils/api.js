const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:4000/api';

async function request(path, opts = {}) {
  const headers = opts.headers || {};
  headers['Content-Type'] = 'application/json';
  const token = localStorage.getItem('zl_token');
  if (token) headers['Authorization'] = `Bearer ${token}`;
  opts.headers = headers;
  const res = await fetch(API_BASE + path, opts);
  if (!res.ok) {
    const txt = await res.text();
    try {
      const json = JSON.parse(txt);
      throw new Error(json.message || txt);
    } catch {
      throw new Error(txt || 'Request failed');
    }
  }
  return res.json();
}

export const apiPost = (path, body) => request(path, { method: 'POST', body: JSON.stringify(body) });
export const apiGet = (path) => request(path, { method: 'GET' });
export const apiPut = (path, body) => request(path, { method: 'PUT', body: JSON.stringify(body) });
