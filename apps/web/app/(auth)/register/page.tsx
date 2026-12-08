'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { authApi, setAuth, ApiError } from '@/lib/api';
import { Zap, Mail, Lock, User, Building2, ArrowRight, Loader2 } from 'lucide-react';

export default function RegisterPage() {
  const router = useRouter();
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    firstName: '',
    lastName: '',
    tenantName: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const tokens = await authApi.register(formData);
      setAuth(tokens);
      router.push('/dashboard');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Registration failed. Is the API running?');
      setLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const inputCls =
    'mt-1.5 block w-full rounded-lg border border-line bg-field px-3.5 py-2.5 pl-10 text-sm text-foreground shadow-sm transition-[border-color,box-shadow,background-color] duration-150 placeholder:text-subtle focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-500/15';

  const field = (
    name: keyof typeof formData,
    label: string,
    type = 'text',
    icon: React.ReactNode = <User size={15} />,
    autoComplete?: string,
  ) => (
    <div>
      <label htmlFor={name} className="block text-[13px] font-medium text-foreground/80">
        {label}
      </label>
      <div className="relative">
        <span className="pointer-events-none absolute left-3.5 top-1/2 mt-1 -translate-y-1/2 text-subtle">
          {icon}
        </span>
        <input
          id={name}
          name={name}
          type={type}
          autoComplete={autoComplete}
          value={formData[name]}
          onChange={handleChange}
          className={inputCls}
          required
        />
      </div>
    </div>
  );

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-background px-4 py-10">
      <div className="pointer-events-none absolute -top-48 left-1/2 h-[28rem] w-[46rem] -translate-x-1/2 rounded-full bg-brand-500/25 blur-3xl animate-aurora-drift" />
      <div className="pointer-events-none absolute -bottom-48 -left-24 h-96 w-96 rounded-full bg-violet-500/20 blur-3xl animate-aurora-drift [animation-delay:-6s]" />
      <div className="pointer-events-none absolute -right-24 top-1/3 h-80 w-80 rounded-full bg-cyan-500/15 blur-3xl animate-aurora-drift [animation-delay:-12s]" />

      <div className="relative w-full max-w-md animate-fade-up">
        <div className="mb-8 flex flex-col items-center">
          <div className="relative mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-500 via-brand-600 to-violet-600 shadow-glow animate-float">
            <span className="absolute inset-0 rounded-2xl shadow-inner-hi" />
            <Zap size={26} className="text-white" fill="currentColor" />
          </div>
          <h1 className="font-display text-[26px] font-semibold tracking-tight text-foreground">
            Create your account
          </h1>
          <p className="mt-1.5 text-sm text-muted">Start managing Wi-Fi hotspots in minutes</p>
        </div>

        <div className="rounded-2xl border border-line bg-card p-7 shadow-pop backdrop-blur-2xl">
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-sm text-red-600 dark:text-red-300">
                {error}
              </div>
            )}
            {field('tenantName', 'Business Name', 'text', <Building2 size={15} />, 'organization')}
            <div className="grid grid-cols-2 gap-3">
              {field('firstName', 'First Name', 'text', <User size={15} />, 'given-name')}
              {field('lastName', 'Last Name', 'text', <User size={15} />, 'family-name')}
            </div>
            {field('email', 'Email', 'email', <Mail size={15} />, 'email')}
            {field('password', 'Password', 'password', <Lock size={15} />, 'new-password')}
            <button
              type="submit"
              disabled={loading}
              className="group flex w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-b from-brand-500 to-brand-600 py-2.5 text-sm font-medium text-white shadow-[inset_0_1px_0_0_rgb(255_255_255/0.22),0_8px_24px_-6px_rgb(99_102_241/0.6)] transition-all duration-150 hover:from-brand-400 hover:to-brand-600 hover:shadow-[inset_0_1px_0_0_rgb(255_255_255/0.25),0_12px_32px_-6px_rgb(99_102_241/0.7)] active:scale-[0.98] disabled:pointer-events-none disabled:opacity-60"
            >
              {loading ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <>
                  Create Account
                  <ArrowRight size={15} className="transition-transform group-hover:translate-x-0.5" />
                </>
              )}
            </button>
          </form>
        </div>

        <p className="mt-6 text-center text-sm text-muted">
          Already have an account?{' '}
          <a href="/login" className="font-medium text-brand-500 transition-colors hover:text-brand-400 dark:text-brand-300 dark:hover:text-brand-200">
            Sign in
          </a>
        </p>
      </div>
    </div>
  );
}
