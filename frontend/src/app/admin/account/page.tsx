'use client';
import { useState } from 'react';
import { admin, setToken, useAdmin } from '@/lib/admin';
import { useUser } from '@/components/admin/Shell';
import { State, Title, btn, panel } from '@/components/admin/ui';

export default function Account() {
  const user = useUser();
  const [status, setStatus] = useState('');
  return (
    <>
      <Title title="Password & team" />
      <form className={`${panel} mb-6 grid max-w-md gap-3 p-5`} onSubmit={(e) => {
        e.preventDefault();
        const form = e.currentTarget;
        admin.post('/password', Object.fromEntries(new FormData(form)))
          .then(({ token }) => { setToken(token); form.reset(); setStatus('Password changed.'); })
          .catch((err) => setStatus(err.message));
      }}>
        <h2 className="text-lg font-semibold">Change your password</h2>
        <label><span className="label">Current password</span><input name="current" type="password" required autoComplete="current-password" className="field" /></label>
        <label><span className="label">New password (8+ characters)</span><input name="next" type="password" required minLength={8} autoComplete="new-password" className="field" /></label>
        <button className={`${btn} btn-primary justify-self-start`}>Change password</button>
        <span role="status" className="text-sm font-medium text-muted">{status}</span>
      </form>
      {user?.role === 'owner' && <Team me={user.id} />}
    </>
  );
}

function Team({ me }: { me: number }) {
  const { data, error, reload } = useAdmin<any[]>('/users');
  const [message, setMessage] = useState('');
  return (
    <section className={`${panel} max-w-2xl p-5`}>
      <h2 className="text-lg font-semibold">Team</h2>
      <p className="text-sm text-muted">Staff can manage bookings and content. Only owners change settings, the team, and delete bookings.</p>
      <State error={error || message} loading={!data} />
      <ul className="my-4 divide-y divide-ink/8 text-sm">
        {data?.map((u) => (
          <li key={u.id} className="flex justify-between gap-3 py-2">
            <span><b>{u.name || u.email}</b> · {u.email} · {u.role}</span>
            {u.id !== me && <button type="button" className="font-medium text-rose-600" onClick={() => { if (confirm(`Remove ${u.email}?`)) admin.del(`/users/${u.id}`).then(reload).catch((e) => setMessage(e.message)); }}>Remove</button>}
          </li>
        ))}
      </ul>
      <form className="grid gap-3 sm:grid-cols-2" onSubmit={(e) => {
        e.preventDefault();
        const form = e.currentTarget;
        setMessage('');
        admin.post('/users', Object.fromEntries(new FormData(form))).then(() => { form.reset(); reload(); }).catch((err) => setMessage(err.message));
      }}>
        <input name="name" placeholder="Name" aria-label="Name" className="field" />
        <input name="email" type="email" required placeholder="Email" aria-label="Email" className="field" />
        <input name="password" type="password" required minLength={8} placeholder="Temporary password" aria-label="Temporary password" autoComplete="new-password" className="field" />
        <select name="role" aria-label="Role" className="field"><option value="staff">Staff</option><option value="owner">Owner</option></select>
        <button className={`${btn} btn-dark justify-self-start`}>Add person</button>
      </form>
    </section>
  );
}
