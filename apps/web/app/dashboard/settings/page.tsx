'use client';

import { useEffect, useState } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { mockUser } from '@/lib/mock-data';
import { getStoredUser } from '@/lib/api';
import { PageHeader } from '@/components/ui/PageHeader';
import { CheckoutModal, type CheckoutPlan } from '@/components/billing/CheckoutModal';
import { Clock, CheckCircle2, XCircle } from 'lucide-react';

const checkoutPlans: Record<string, CheckoutPlan> = {
  basic: { id: 'basic', name: 'Basic', priceUsd: 10, routerRange: '1', recurring: true },
  business: { id: 'business', name: 'Business', priceUsd: 20, routerRange: '2–15', recurring: true },
  enterprise: { id: 'enterprise', name: 'Enterprise', priceUsd: 50, routerRange: '16–100', recurring: true },
  lifetime: { id: 'lifetime', name: 'Lifetime', priceUsd: 500, routerRange: 'unlimited', recurring: false },
};

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState('profile');
  const [trialEndsAt, setTrialEndsAt] = useState<string | null>(null);
  const [checkoutPlan, setCheckoutPlan] = useState<CheckoutPlan | null>(null);
  const [billingResult, setBillingResult] = useState<'success' | 'cancelled' | null>(null);

  useEffect(() => {
    setTrialEndsAt(getStoredUser()?.trialEndsAt ?? null);
    const p = new URLSearchParams(window.location.search).get('billing');
    if (p === 'success' || p === 'cancelled') {
      setBillingResult(p);
      setActiveTab('billing');
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, []);

  const trialDaysLeft = trialEndsAt
    ? Math.ceil((new Date(trialEndsAt).getTime() - Date.now()) / 86400000)
    : 0;
  const trialing = trialDaysLeft > 0;
  const [profile, setProfile] = useState({
    firstName: mockUser.firstName,
    lastName: mockUser.lastName,
    email: mockUser.email,
    phone: '+263771234567',
  });
  const [tenant, setTenant] = useState({
    name: 'Demo Hotspot Business',
    email: 'business@example.com',
    phone: '+263770000000',
    country: 'ZW',
    currency: 'USD',
  });

  const handleProfileSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    alert('Profile updated (demo)');
  };

  const handleTenantSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    alert('Business settings updated (demo)');
  };

  return (
    <div>
      <PageHeader title="Settings" subtitle="Manage your profile, business, and security" />

      <div className="mb-6 inline-flex rounded-xl border border-line bg-card p-1 shadow-sm">
        {(['profile', 'business', 'billing', 'security'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`rounded-lg px-4 py-1.5 text-[13px] font-medium capitalize transition-colors duration-150 ${
              activeTab === tab
                ? 'bg-brand-600 text-white shadow-sm'
                : 'text-muted hover:bg-hover hover:text-foreground'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {activeTab === 'profile' && (
        <Card>
          <CardHeader>
            <CardTitle>Profile Settings</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleProfileSubmit} className="space-y-4 max-w-md">
              <div className="grid grid-cols-2 gap-4">
                <Input
                  label="First Name"
                  value={profile.firstName}
                  onChange={(e) => setProfile({ ...profile, firstName: e.target.value })}
                />
                <Input
                  label="Last Name"
                  value={profile.lastName}
                  onChange={(e) => setProfile({ ...profile, lastName: e.target.value })}
                />
              </div>
              <Input
                label="Email"
                type="email"
                value={profile.email}
                onChange={(e) => setProfile({ ...profile, email: e.target.value })}
              />
              <Input
                label="Phone"
                value={profile.phone}
                onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
              />
              <Button type="submit">Save Changes</Button>
            </form>
          </CardContent>
        </Card>
      )}

      {activeTab === 'business' && (
        <Card>
          <CardHeader>
            <CardTitle>Business Settings</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleTenantSubmit} className="space-y-4 max-w-md">
              <Input
                label="Business Name"
                value={tenant.name}
                onChange={(e) => setTenant({ ...tenant, name: e.target.value })}
              />
              <Input
                label="Email"
                type="email"
                value={tenant.email}
                onChange={(e) => setTenant({ ...tenant, email: e.target.value })}
              />
              <Input
                label="Phone"
                value={tenant.phone}
                onChange={(e) => setTenant({ ...tenant, phone: e.target.value })}
              />
              <Select
                label="Country"
                value={tenant.country}
                onChange={(e) => setTenant({ ...tenant, country: e.target.value })}
                options={[
                  { value: 'ZW', label: 'Zimbabwe' },
                  { value: 'ZA', label: 'South Africa' },
                  { value: 'ZM', label: 'Zambia' },
                  { value: 'MW', label: 'Malawi' },
                  { value: 'MZ', label: 'Mozambique' },
                ]}
              />
              <Select
                label="Currency"
                value={tenant.currency}
                onChange={(e) => setTenant({ ...tenant, currency: e.target.value })}
                options={[
                  { value: 'USD', label: 'US Dollar' },
                  { value: 'ZWL', label: 'Zimbabwean Dollar' },
                  { value: 'ZAR', label: 'South African Rand' },
                  { value: 'ZMW', label: 'Zambian Kwacha' },
                ]}
              />
              <Button type="submit">Save Changes</Button>
            </form>
          </CardContent>
        </Card>
      )}

      {activeTab === 'billing' && (
        <Card>
          <CardHeader>
            <CardTitle>Billing & Subscription</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {billingResult === 'success' && (
                <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-500/25 dark:bg-emerald-500/10 dark:text-emerald-300">
                  <CheckCircle2 size={16} className="mt-0.5 shrink-0" />
                  Payment successful — your plan is now active.
                </div>
              )}
              {billingResult === 'cancelled' && (
                <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-500/25 dark:bg-amber-500/10 dark:text-amber-300">
                  <XCircle size={16} className="mt-0.5 shrink-0" />
                  Checkout was cancelled — no charge was made.
                </div>
              )}
              {trialing && (
                <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-500/25 dark:bg-amber-500/10 dark:text-amber-300">
                  <Clock size={16} className="mt-0.5 shrink-0" />
                  <p>
                    <span className="font-medium">
                      Free trial — {trialDaysLeft} day{trialDaysLeft === 1 ? '' : 's'} remaining
                    </span>{' '}
                    (ends {new Date(trialEndsAt!).toLocaleDateString()}). Routers enrolled
                    during your trial are permanently registered and can't be re-trialed
                    on another account. Pick a plan below to keep them online.
                  </p>
                </div>
              )}
              <div className="rounded-xl border border-brand-200 bg-brand-50 p-4 dark:border-brand-500/25 dark:bg-brand-500/10">
                <h3 className="font-semibold text-foreground">Current Plan: Business</h3>
                <p className="text-sm text-muted">$20/month • Up to 15 routers • Renews on Jan 15, 2027</p>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="rounded-xl border border-line bg-field p-4">
                  <h4 className="font-medium text-foreground">Basic</h4>
                  <p className="tnum font-display text-2xl font-semibold text-foreground">$10<span className="text-sm font-normal text-muted">/mo</span></p>
                  <p className="mt-1 text-xs text-subtle">1 router</p>
                  <Button variant="outline" className="mt-2 w-full" onClick={() => setCheckoutPlan(checkoutPlans.basic)}>Downgrade</Button>
                </div>
                <div className="relative rounded-xl border-2 border-brand-500 bg-card p-4">
                  <span className="absolute -top-2.5 right-3 rounded-full bg-brand-600 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">
                    Active
                  </span>
                  <h4 className="font-medium text-foreground">Business</h4>
                  <p className="tnum font-display text-2xl font-semibold text-foreground">$20<span className="text-sm font-normal text-muted">/mo</span></p>
                  <p className="mt-1 text-xs text-subtle">2–15 routers</p>
                  <Button variant="primary" className="mt-2 w-full" disabled>Current Plan</Button>
                </div>
                <div className="rounded-xl border border-line bg-field p-4">
                  <h4 className="font-medium text-foreground">Enterprise</h4>
                  <p className="tnum font-display text-2xl font-semibold text-foreground">$50<span className="text-sm font-normal text-muted">/mo</span></p>
                  <p className="mt-1 text-xs text-subtle">16–100 routers</p>
                  <Button variant="outline" className="mt-2 w-full" onClick={() => setCheckoutPlan(checkoutPlans.enterprise)}>Upgrade</Button>
                </div>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-line bg-field p-4">
                  <h4 className="font-medium text-foreground">Custom</h4>
                  <p className="tnum font-display text-2xl font-semibold text-foreground">Negotiable</p>
                  <p className="mt-1 text-xs text-subtle">Huge fleets & special needs</p>
                  <a href="mailto:sales@hotspotcloud.com" className="mt-2 block">
                    <Button variant="outline" className="w-full">Contact sales</Button>
                  </a>
                </div>
                <div className="rounded-xl border border-line bg-field p-4">
                  <h4 className="font-medium text-foreground">Lifetime</h4>
                  <p className="tnum font-display text-2xl font-semibold text-foreground">$500<span className="text-sm font-normal text-muted"> once</span></p>
                  <p className="mt-1 text-xs text-subtle">Unlimited routers</p>
                  <Button variant="outline" className="mt-2 w-full" onClick={() => setCheckoutPlan(checkoutPlans.lifetime)}>Buy once</Button>
                  <a href="/terms#fair-usage" className="mt-2 block text-center text-[11px] text-subtle transition-colors hover:text-muted">
                    Fair Usage Policy applies
                  </a>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {activeTab === 'security' && (
        <Card>
          <CardHeader>
            <CardTitle>Security Settings</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4 max-w-md">
              <div>
                <h3 className="font-medium mb-2">Change Password</h3>
                <Input label="Current Password" type="password" />
                <Input label="New Password" type="password" className="mt-2" />
                <Input label="Confirm New Password" type="password" className="mt-2" />
                <Button className="mt-4">Update Password</Button>
              </div>
              <div className="border-t border-line/70 pt-4">
                <h3 className="font-medium mb-2 text-foreground">Two-Factor Authentication</h3>
                <p className="text-sm text-muted mb-2">Add an extra layer of security to your account.</p>
                <Button variant="outline">Enable 2FA</Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <CheckoutModal
        plan={checkoutPlan}
        onClose={() => setCheckoutPlan(null)}
        onSuccess={() => {
          setCheckoutPlan(null);
          setBillingResult('success');
          setTrialEndsAt(null);
        }}
      />
    </div>
  );
}
