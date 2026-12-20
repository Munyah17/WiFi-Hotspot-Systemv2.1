'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { authApi, setSuperAdminAuth, ApiError } from '@/lib/api';
import { ShieldCheck, User, Lock, ArrowRight, Loader2 } from 'lucide-react';

export default function AdminLoginPage() {
  const router = useRouter();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const looksLikeEmail = identifier.includes('@');
      const tokens = await authApi.login(identifier, password, looksLikeEmail ? 'email' : 'username');
      if (tokens.user.role !== 'superadmin') {
        setError('This portal is for the platform super admin only.');
        setLoading(false);
        return;
      }
      setSuperAdminAuth(tokens);
      router.push('/admin');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Login failed. Is the API running?');
      setLoading(false);
    }
  };

  const inputCls =
    'mt-1.5 block w-full rounded-lg border border-line bg-field px-3.5 py-2.5 pl-10 text-sm text-foreground shadow-sm transition-[border-color,box-shadow,background-color] duration-150 placeholder:text-subtle focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-500/15';

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-background px-4">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-[radial-gradient(40rem_18rem_at_50%_-10%,rgb(14_165_233/0.08),transparent_70%)]" />

      <div className="relative w-full max-w-md animate-fade-up">
        <div className="mb-8 flex flex-col items-center">
          <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-600 shadow-sm">
            <ShieldCheck size={26} className="text-white" />
          </div>
          <h1 className="font-display text-[26px] font-semibold tracking-tight text-foreground">
            Super Admin Portal
          </h1>
          <p className="mt-1.5 text-sm text-muted">
            Platform operations — monitoring, maintenance, support
          </p>
        </div>

        <div className="rounded-xl border border-line bg-card p-7 shadow-pop">
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-600 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
                {error}
              </div>
            )}

            <div>
              <label className="text-[13px] font-medium text-foreground">Username or email</label>
              <div className="relative">
                <User size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-subtle" />
                <input
                  type="text"
                  required
                  autoComplete="username"
                  value={identifier}
                  onChange={e => setIdentifier(e.target.value)}
                  placeholder="munyah"
                  className={inputCls}
                />
              </div>
            </div>

            <div>
              <label className="text-[13px] font-medium text-foreground">Password</label>
              <div className="relative">
                <Lock size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-subtle" />
                <input
                  type="password"
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className={inputCls}
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="group flex w-full items-center justify-center gap-2 rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-brand-500 disabled:opacity-60"
            >
              {loading ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <>
                  Enter portal
                  <ArrowRight size={15} className="transition-transform group-hover:translate-x-0.5" />
                </>
              )}
            </button>
          </form>
        </div>

        <p className="mt-6 text-center text-[12px] leading-relaxed text-subtle">
          Restricted area. Sessions and support actions are logged.
        </p>
      </div>
    </div>
  );
}
