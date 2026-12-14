'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { admin, setToken } from '@/lib/admin';
import { Logo } from '@/components/Logo';

export default function Login() {
  const router = useRouter();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const { token } = await admin.post('/login', Object.fromEntries(new FormData(event.currentTarget)));
      setToken(token);
      router.replace('/admin');
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <main className="grid min-h-dvh place-items-center bg-ink p-4 text-ink">
      <form onSubmit={submit} className="w-full max-w-sm space-y-4 rounded-3xl bg-white p-8 shadow-2xl">
        <Logo />
        <h1 className="text-2xl font-semibold">Admin sign in</h1>
        <label className="block"><span className="label">Email</span><input name="email" type="email" required autoComplete="username" className="field" /></label>
        <label className="block"><span className="label">Password</span><input name="password" type="password" required autoComplete="current-password" className="field" /></label>
        {error && <p role="alert" className="text-sm font-medium text-rose-600">{error}</p>}
        <button className="btn-primary w-full" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
      </form>
    </main>
  );
}
