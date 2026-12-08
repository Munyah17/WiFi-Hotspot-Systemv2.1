'use client';

import { useState } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { mockUser } from '@/lib/mock-data';
import { PageHeader } from '@/components/ui/PageHeader';

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState('profile');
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

      <div className="mb-6 inline-flex rounded-xl border border-line bg-card p-1 shadow-sm backdrop-blur-xl">
        {(['profile', 'business', 'billing', 'security'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`rounded-lg px-4 py-1.5 text-[13px] font-medium capitalize transition-all duration-150 ${
              activeTab === tab
                ? 'bg-gradient-to-b from-brand-500 to-brand-600 text-white shadow-[inset_0_1px_0_0_rgb(255_255_255/0.2),0_4px_12px_-4px_rgb(99_102_241/0.5)]'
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
              <div className="rounded-xl border border-brand-500/25 bg-brand-500/10 p-4">
                <h3 className="font-semibold text-foreground">Current Plan: Growth</h3>
                <p className="text-sm text-muted">$7.99/month • Renews on Dec 15, 2026</p>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="rounded-xl border border-line bg-field p-4">
                  <h4 className="font-medium text-foreground">Starter</h4>
                  <p className="tnum font-display text-2xl font-semibold text-foreground">$3.99<span className="text-sm font-normal text-muted">/mo</span></p>
                  <Button variant="outline" className="mt-2 w-full">Downgrade</Button>
                </div>
                <div className="relative rounded-xl border-2 border-brand-500/60 bg-brand-500/10 p-4 shadow-glow-sm">
                  <span className="absolute -top-2.5 right-3 rounded-full bg-gradient-to-r from-brand-500 to-violet-500 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">
                    Active
                  </span>
                  <h4 className="font-medium text-foreground">Growth</h4>
                  <p className="tnum font-display text-2xl font-semibold text-foreground">$7.99<span className="text-sm font-normal text-muted">/mo</span></p>
                  <Button variant="primary" className="mt-2 w-full" disabled>Current Plan</Button>
                </div>
                <div className="rounded-xl border border-line bg-field p-4">
                  <h4 className="font-medium text-foreground">Business</h4>
                  <p className="tnum font-display text-2xl font-semibold text-foreground">$14.99<span className="text-sm font-normal text-muted">/mo</span></p>
                  <Button variant="outline" className="mt-2 w-full">Upgrade</Button>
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
    </div>
  );
}
