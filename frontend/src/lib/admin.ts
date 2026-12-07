'use client';
import { useCallback, useEffect, useState } from 'react';
import { API_URL } from './config';

const KEY = 'w2g_admin_token';
export const getToken = () => { try { return localStorage.getItem(KEY) || ''; } catch { return ''; } };
export const setToken = (token: string) => {
  if (token) localStorage.setItem(KEY, token);
  else localStorage.removeItem(KEY);
};

async function request(path: string, method: string, body?: unknown) {
  const isFile = body instanceof FormData;
  const token = getToken();
  const res = await fetch(`${API_URL}/api/admin${path}`, {
    method,
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(body !== undefined && !isFile ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body === undefined ? undefined : isFile ? body : JSON.stringify(body),
  }).catch(() => { throw new Error('Cannot reach the server. A sleeping server can take a minute to wake up.'); });

  if (res.status === 401 && path !== '/login') {
    setToken('');
    window.location.assign('/admin/login');
  }
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || 'Request failed.');
  return res;
}

export const admin = {
  get: <T = any>(path: string) => request(path, 'GET').then((r) => r.json() as Promise<T>),
  post: <T = any>(path: string, body: unknown = {}) => request(path, 'POST', body).then((r) => r.json() as Promise<T>),
  put: <T = any>(path: string, body: unknown) => request(path, 'PUT', body).then((r) => r.json() as Promise<T>),
  patch: <T = any>(path: string, body: unknown) => request(path, 'PATCH', body).then((r) => r.json() as Promise<T>),
  del: (path: string) => request(path, 'DELETE').then((r) => r.json()),
  async download(path: string, filename: string) {
    const blob = await (await request(path, 'GET')).blob();
    const link = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: filename });
    link.click();
    URL.revokeObjectURL(link.href);
  },
};

// Loads data and exposes reload(). Pass every changing input in the path.
export function useAdmin<T = any>(path: string, refreshMs = 0) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState('');
  const reload = useCallback(async () => {
    try {
      setData(await admin.get<T>(path));
      setError('');
    } catch (err) {
      setError((err as Error).message);
    }
  }, [path]);
  useEffect(() => {
    setData(null);
    reload();
    if (!refreshMs) return;
    const timer = setInterval(reload, refreshMs);
    return () => clearInterval(timer);
  }, [reload, refreshMs]);
  return { data, error, reload };
}
