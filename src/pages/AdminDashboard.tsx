import { lazy, Suspense, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Navbar } from '../components/Navbar';
import { useAdmin } from '../hooks/useAdmin';

const AdminPanel = lazy(() => import('../components/AdminPanel').then((m) => ({ default: m.AdminPanel })));

export default function AdminDashboard() {
  const admin = useAdmin();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (email && password) void admin.signIn(email, password);
  };

  const signOutButton = (
    <button type="button" className="btn-soft min-h-10 text-base" onClick={() => void admin.signOut()}>
      Sign out
    </button>
  );

  return (
    <div className="flex min-h-dvh flex-col">
      <Navbar right={admin.state === 'admin' || admin.state === 'denied' ? signOutButton : undefined} />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-12">
        {(admin.state === 'loading' || admin.state === 'checking') && <p className="mt-16 text-center" role="status">Checking access…</p>}
        {admin.state === 'signed-out' && (
          <form onSubmit={submit} className="mx-auto mt-12 flex max-w-sm flex-col gap-3 rounded-3xl border-[3px] border-ink bg-white/90 p-6">
            <h1 className="font-display text-3xl font-semibold">Organiser sign-in</h1>
            <label className="flex flex-col gap-1 font-semibold">
              Email
              <input type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} className="h-12 rounded-xl border-[3px] border-ink px-3 font-normal" />
            </label>
            <label className="flex flex-col gap-1 font-semibold">
              Password
              <input type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} className="h-12 rounded-xl border-[3px] border-ink px-3 font-normal" />
            </label>
            {admin.error && <p role="alert" className="font-semibold text-toyred">{admin.error}</p>}
            <button type="submit" className="btn-toy">Sign in</button>
          </form>
        )}
        {admin.state === 'denied' && (
          <div className="mt-16 flex flex-col items-center gap-3 text-center">
            <h1 className="title-3d text-4xl">Not authorised</h1>
            <p>This account doesn’t have organiser access. Ask the event admin to run the set-admin script for you, then sign in again.</p>
            <Link to="/" className="underline">Back to the quiz</Link>
          </div>
        )}
        {admin.state === 'admin' && (
          <Suspense fallback={<p role="status">Loading dashboard…</p>}>
            <AdminPanel />
          </Suspense>
        )}
      </main>
    </div>
  );
}
