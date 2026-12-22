'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { authApi, setAuth, setSuperAdminAuth, ApiError } from '@/lib/api';
import { Wifi, Mail, Lock, ArrowRight, ArrowLeft, Loader2 } from 'lucide-react';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const tokens = await authApi.login(email, password);
      if (tokens.user.role === 'superadmin') {
        setSuperAdminAuth(tokens);
        router.push('/admin');
        return;
      }
      setAuth(tokens);
      router.push('/dashboard');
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

      <a
        href="/"
        className="absolute left-5 top-5 inline-flex items-center gap-1.5 rounded-lg border border-line bg-card px-3 py-1.5 text-[12.5px] font-medium text-muted shadow-sm transition-colors hover:bg-raised hover:text-foreground"
      >
        <ArrowLeft size={13} /> Home
      </a>

      <div className="relative w-full max-w-md animate-fade-up">
        <div className="mb-8 flex flex-col items-center">
          <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-600 shadow-sm">
            <Wifi size={26} className="text-white" />
          </div>
          <h1 className="font-display text-[26px] font-semibold tracking-tight text-foreground">
            Welcome back
          </h1>
          <p className="mt-1.5 text-sm text-muted">Sign in to your HotspotCloud account</p>
        </div>

        <div className="rounded-xl border border-line bg-card p-7 shadow-pop">
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-600 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
                {error}
              </div>
            )}
            <div>
              <label htmlFor="email" className="block text-[13px] font-medium text-foreground/80">
                Email
              </label>
              <div className="relative">
                <Mail size={15} className="pointer-events-none absolute left-3.5 top-1/2 mt-1 -translate-y-1/2 text-subtle" />
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={inputCls}
                  required
                />
              </div>
            </div>
            <div>
              <div className="flex items-center justify-between">
                <label htmlFor="password" className="block text-[13px] font-medium text-foreground/80">
                  Password
                </label>
                <a
                  href="/forgot-password"
                  className="text-[12.5px] font-medium text-brand-600 transition-colors hover:text-brand-500 dark:text-brand-400"
                >
                  Forgot password?
                </a>
              </div>
              <div className="relative">
                <Lock size={15} className="pointer-events-none absolute left-3.5 top-1/2 mt-1 -translate-y-1/2 text-subtle" />
                <input
                  id="password"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={inputCls}
                  required
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={loading}
              className="group flex w-full items-center justify-center gap-2 rounded-lg bg-brand-600 py-2.5 text-sm font-medium text-white shadow-sm transition-all duration-150 hover:bg-brand-500 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-60"
            >
              {loading ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <>
                  Sign in
                  <ArrowRight size={15} className="transition-transform group-hover:translate-x-0.5" />
                </>
              )}
            </button>
          </form>

        </div>

        <p className="mt-6 text-center text-sm text-muted">
          New to HotspotCloud?{' '}
          <a href="/register" className="font-medium text-brand-600 transition-colors hover:text-brand-500 dark:text-brand-400">
            Start your 14-day free trial
          </a>
        </p>
      </div>
    </div>
  );
}
