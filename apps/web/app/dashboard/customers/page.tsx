'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/Table';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { DetailList, DetailRow } from '@/components/ui/DetailRow';
import { api, ApiError } from '@/lib/api';
import { canWrite, getRole } from '@/lib/roles';
import { PageHeader } from '@/components/ui/PageHeader';
import { TableSkeleton } from '@/components/ui/Skeleton';
import { Plus, Smartphone, Zap, Trash2, Loader2 } from 'lucide-react';
import type { Customer, CustomerDevice, Entitlement, Package } from '@/lib/types';

const emptyForm = { name: '', phone: '', email: '' };
const emptyTopup = { packageId: '', dataLimitMb: '', rateLimitKbps: '', durationDays: '' };

function fmtGb(mb?: number) {
  if (!mb) return 'Unlimited';
  return mb >= 1024 ? `${(mb / 1024).toFixed(mb % 1024 ? 1 : 0)} GB` : `${mb} MB`;
}
function fmtMbps(kbps?: number) {
  if (!kbps) return 'Uncapped';
  return kbps >= 1024 ? `${(kbps / 1024).toFixed(kbps % 1024 ? 1 : 0)} Mbps` : `${kbps} Kbps`;
}

const entBadge = (s: string) =>
  s === 'active' ? <Badge variant="success">Active</Badge>
  : s === 'expired' ? <Badge variant="default">Expired</Badge>
  : <Badge variant="danger">Revoked</Badge>;

export default function CustomersPage() {
  const writable = canWrite(getRole());
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [viewing, setViewing] = useState<Customer | null>(null);
  const [editing, setEditing] = useState<Customer | null>(null);
  const [deleting, setDeleting] = useState<Customer | null>(null);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState(emptyForm);

  // Profile state — registered devices + entitlements for the open customer.
  const [custDevices, setCustDevices] = useState<CustomerDevice[]>([]);
  const [entitlements, setEntitlements] = useState<Entitlement[]>([]);
  const [newMac, setNewMac] = useState({ macAddress: '', label: '' });
  const [macBusy, setMacBusy] = useState(false);
  const [topupTarget, setTopupTarget] = useState<CustomerDevice | null>(null);
  const [topupForm, setTopupForm] = useState(emptyTopup);
  const [topupBusy, setTopupBusy] = useState(false);
  const [topupResult, setTopupResult] = useState<string | null>(null);
  const [packages, setPackages] = useState<Package[]>([]);

  useEffect(() => {
    api.get<Customer[]>('/customers')
      .then(setCustomers)
      .catch((err) => setError(err instanceof ApiError ? err.message : 'Failed to load customers'))
      .finally(() => setLoading(false));
    api.get<Package[]>('/packages').then(setPackages).catch(() => {});
  }, []);

  const loadProfile = async (customerId: string) => {
    try {
      const [devs, ents] = await Promise.all([
        api.get<CustomerDevice[]>(`/customers/${customerId}/devices`),
        api.get<Entitlement[]>(`/customers/${customerId}/entitlements`),
      ]);
      setCustDevices(devs);
      setEntitlements(ents);
    } catch { /* empty profile is fine for older customers */ }
  };

  const openProfile = (customer: Customer) => {
    setViewing(customer);
    setCustDevices([]);
    setEntitlements([]);
    loadProfile(customer.id);
  };

  const addDevice = async () => {
    if (!viewing || !newMac.macAddress.trim()) return;
    setMacBusy(true);
    try {
      const d = await api.post<CustomerDevice>(`/customers/${viewing.id}/devices`, {
        macAddress: newMac.macAddress,
        label: newMac.label || undefined,
      });
      setCustDevices([...custDevices, d]);
      setNewMac({ macAddress: '', label: '' });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not register device');
    } finally {
      setMacBusy(false);
    }
  };

  const removeDevice = async (deviceId: string) => {
    try {
      await api.delete(`/customer-devices/${deviceId}`);
      setCustDevices(custDevices.filter((d) => d.id !== deviceId));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not remove device');
    }
  };

  const handleTopup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topupTarget) return;
    setTopupBusy(true);
    setTopupResult(null);
    try {
      const ent = await api.post<Entitlement>(`/customer-devices/${topupTarget.id}/topup`, {
        packageId: topupForm.packageId || undefined,
        dataLimitMb: topupForm.dataLimitMb ? Number(topupForm.dataLimitMb) : undefined,
        rateLimitKbps: topupForm.rateLimitKbps ? Number(topupForm.rateLimitKbps) : undefined,
        durationDays: topupForm.durationDays ? Number(topupForm.durationDays) : undefined,
      });
      const applied = ent.pushes.filter((p) => p.ok).length;
      setTopupResult(
        ent.pushes.length === 0
          ? 'Grant saved — no reachable routers to push it to yet. It will apply when a router connects.'
          : `Pushed to ${applied}/${ent.pushes.length} routers`,
      );
      if (viewing) loadProfile(viewing.id);
    } catch (err) {
      setTopupResult(err instanceof ApiError ? err.message : 'Top-up failed');
    } finally {
      setTopupBusy(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const created = await api.post<Customer>('/customers', {
        ...formData,
        email: formData.email || undefined,
      });
      setCustomers([...customers, created]);
      setIsModalOpen(false);
      setFormData(emptyForm);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to create customer');
    }
  };

  const openEdit = (customer: Customer) => {
    setFormData({ name: customer.name, phone: customer.phone || '', email: customer.email || '' });
    setEditing(customer);
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      const updated = await api.patch<Customer>(`/customers/${editing.id}`, {
        ...formData,
        email: formData.email || undefined,
      });
      setCustomers(customers.map((c) => (c.id === editing.id ? { ...c, ...updated } : c)));
      setEditing(null);
      setFormData(emptyForm);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to update customer');
    } finally {
      setSaving(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'active': return <Badge variant="success">Active</Badge>;
      case 'suspended': return <Badge variant="warning">Suspended</Badge>;
      case 'blocked': return <Badge variant="danger">Blocked</Badge>;
      default: return <Badge variant="default">Unknown</Badge>;
    }
  };

  const formFields = (
    <>
      <Input
        label="Full Name"
        value={formData.name}
        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
        required
      />
      <Input
        label="Phone"
        value={formData.phone}
        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
        required
      />
      <Input
        label="Email"
        type="email"
        value={formData.email}
        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
      />
    </>
  );

  return (
    <div>
      <PageHeader
        title="Customers"
        subtitle="People who buy vouchers and use your hotspots"
        actions={
          writable ? (
            <Button onClick={() => setIsModalOpen(true)}>
              <Plus size={15} /> Add Customer
            </Button>
          ) : undefined
        }
      />

      {error && (
        <p className="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-sm text-red-600 dark:text-red-400">
          {error}
        </p>
      )}

      <Card>
        <CardContent className="p-0">
          {loading ? (
            <TableSkeleton rows={4} cols={7} />
          ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Phone</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Total Spent</TableHead>
                <TableHead>Last Purchase</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {customers.map((customer) => (
                <TableRow key={customer.id}>
                  <TableCell className="font-medium">{customer.name}</TableCell>
                  <TableCell>{customer.phone || 'N/A'}</TableCell>
                  <TableCell>{customer.email || 'N/A'}</TableCell>
                  <TableCell>{getStatusBadge(customer.status)}</TableCell>
                  <TableCell>${customer.totalSpent.toFixed(2)}</TableCell>
                  <TableCell>
                    {customer.lastPurchaseAt ? new Date(customer.lastPurchaseAt).toLocaleDateString() : 'Never'}
                  </TableCell>
                  <TableCell>
                    <div className="flex space-x-2">
                      <Button variant="outline" size="sm" onClick={() => openProfile(customer)}>View</Button>
                      {writable && <Button variant="outline" size="sm" onClick={() => openEdit(customer)}>Edit</Button>}
                      {writable && <Button variant="danger" size="sm" onClick={() => setDeleting(customer)}>Delete</Button>}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          )}
        </CardContent>
      </Card>

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Add Customer">
        <form onSubmit={handleSubmit} className="space-y-4">
          {formFields}
          <div className="flex justify-end space-x-2">
            <Button variant="outline" type="button" onClick={() => setIsModalOpen(false)}>Cancel</Button>
            <Button type="submit">Add Customer</Button>
          </div>
        </form>
      </Modal>

      {/* ── Customer profile: details + registered devices + access ── */}
      <Modal isOpen={!!viewing} onClose={() => setViewing(null)} title={viewing?.name || 'Customer'}>
        {viewing && (
          <div className="space-y-5">
            <DetailList>
              <DetailRow label="Phone">{viewing.phone || 'N/A'}</DetailRow>
              <DetailRow label="Email">{viewing.email || 'N/A'}</DetailRow>
              <DetailRow label="Status">{getStatusBadge(viewing.status)}</DetailRow>
              <DetailRow label="Total Spent">${viewing.totalSpent.toFixed(2)}</DetailRow>
            </DetailList>

            {/* Registered devices — identified forever by MAC */}
            <div>
              <h3 className="flex items-center gap-1.5 text-[13px] font-semibold text-foreground">
                <Smartphone size={14} className="text-subtle" /> Registered devices
              </h3>
              <div className="mt-2 space-y-1.5">
                {custDevices.length === 0 && (
                  <p className="text-[12.5px] text-subtle">No devices registered — add the customer's phone/laptop MAC to enable voucher-free top-ups.</p>
                )}
                {custDevices.map((d) => (
                  <div key={d.id} className="flex items-center justify-between rounded-lg border border-line/70 bg-raised/30 px-3 py-2">
                    <div className="min-w-0">
                      <p className="font-mono text-[12.5px] font-medium text-foreground">{d.macAddress}</p>
                      {d.label && <p className="text-[11.5px] text-subtle">{d.label}</p>}
                    </div>
                    <div className="flex items-center gap-1.5">
                      {writable && (
                        <>
                          <Button size="sm" onClick={() => { setTopupTarget(d); setTopupForm(emptyTopup); setTopupResult(null); }}>
                            <Zap size={12} /> Top up
                          </Button>
                          <Button variant="ghost" size="sm" onClick={() => removeDevice(d.id)} title="Remove device">
                            <Trash2 size={13} className="text-red-500" />
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                ))}
                {writable && (
                  <div className="flex gap-2 pt-1">
                    <div className="flex-1">
                      <Input
                        placeholder="MAC — AA:BB:CC:DD:EE:FF"
                        value={newMac.macAddress}
                        onChange={(e) => setNewMac({ ...newMac, macAddress: e.target.value })}
                      />
                    </div>
                    <div className="w-28">
                      <Input
                        placeholder="Label"
                        value={newMac.label}
                        onChange={(e) => setNewMac({ ...newMac, label: e.target.value })}
                      />
                    </div>
                    <Button variant="outline" size="sm" onClick={addDevice} disabled={macBusy || !newMac.macAddress.trim()}>
                      {macBusy ? <Loader2 size={13} className="animate-spin" /> : <Plus size={13} />}
                    </Button>
                  </div>
                )}
              </div>
            </div>

            {/* Active access entitlements */}
            <div>
              <h3 className="text-[13px] font-semibold text-foreground">Access grants</h3>
              <div className="mt-2 space-y-1.5">
                {entitlements.length === 0 && (
                  <p className="text-[12.5px] text-subtle">No grants yet — issue a voucher or top up a registered device.</p>
                )}
                {entitlements.map((e) => (
                  <div key={e.id} className="flex items-center justify-between rounded-lg border border-line/70 bg-raised/30 px-3 py-2 text-[12.5px]">
                    <div>
                      <span className="font-medium text-foreground">{fmtGb(e.dataLimitMb)}</span>
                      <span className="text-subtle"> · {fmtMbps(e.rateLimitKbps)}</span>
                      {e.expiresAt && <span className="text-subtle"> · until {new Date(e.expiresAt).toLocaleDateString()}</span>}
                    </div>
                    {entBadge(e.status)}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* ── Direct top-up: data + speed + window, straight to the MAC ── */}
      <Modal
        isOpen={!!topupTarget}
        onClose={() => setTopupTarget(null)}
        title={`Top up ${topupTarget?.label || topupTarget?.macAddress || ''}`}
      >
        <form onSubmit={handleTopup} className="space-y-4">
          <p className="text-[12.5px] leading-relaxed text-subtle">
            Grants access straight to <span className="font-mono">{topupTarget?.macAddress}</span> —
            no voucher needed. Pick a package or set custom limits; pushed to every reachable router.
          </p>
          <Select
            label="Package (fills limits below)"
            value={topupForm.packageId}
            onChange={(e) => setTopupForm({ ...topupForm, packageId: e.target.value })}
            options={[
              { value: '', label: 'Custom limits…' },
              ...packages.map((p) => ({ value: p.id, label: `${p.name} — $${p.price.toFixed(2)}` })),
            ]}
          />
          {!topupForm.packageId && (
            <>
              <div className="grid grid-cols-2 gap-4">
                <Input
                  label="Data (MB)"
                  type="number"
                  placeholder="20480"
                  value={topupForm.dataLimitMb}
                  onChange={(e) => setTopupForm({ ...topupForm, dataLimitMb: e.target.value })}
                />
                <Input
                  label="Speed cap (Kbps)"
                  type="number"
                  placeholder="5120"
                  value={topupForm.rateLimitKbps}
                  onChange={(e) => setTopupForm({ ...topupForm, rateLimitKbps: e.target.value })}
                />
              </div>
              <Input
                label="Period (days)"
                type="number"
                placeholder="7"
                value={topupForm.durationDays}
                onChange={(e) => setTopupForm({ ...topupForm, durationDays: e.target.value })}
              />
            </>
          )}
          {topupResult && (
            <p className="rounded-lg border border-brand-500/25 bg-brand-500/10 px-4 py-2.5 text-[13px] text-brand-700 dark:text-brand-300">
              {topupResult}
            </p>
          )}
          <div className="flex justify-end space-x-2">
            <Button variant="outline" type="button" onClick={() => setTopupTarget(null)}>Close</Button>
            <Button type="submit" disabled={topupBusy}>
              {topupBusy ? <Loader2 size={14} className="animate-spin" /> : <Zap size={14} />}
              Apply top-up
            </Button>
          </div>
        </form>
      </Modal>

      <Modal isOpen={!!editing} onClose={() => setEditing(null)} title={`Edit ${editing?.name || 'Customer'}`}>
        <form onSubmit={handleEdit} className="space-y-4">
          {formFields}
          <div className="flex justify-end space-x-2">
            <Button variant="outline" type="button" onClick={() => setEditing(null)}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save Changes'}</Button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={!!deleting}
        title="Delete Customer"
        message={`Delete ${deleting?.name}? Their purchase history will be removed. This cannot be undone.`}
        onClose={() => setDeleting(null)}
        onConfirm={async () => {
          if (!deleting) return;
          await api.delete(`/customers/${deleting.id}`);
          setCustomers(customers.filter((c) => c.id !== deleting.id));
        }}
      />
    </div>
  );
}
