'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/Table';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { api, ApiError } from '@/lib/api';
import { mockSites } from '@/lib/mock-data';
import { PageHeader } from '@/components/ui/PageHeader';
import { TableSkeleton } from '@/components/ui/Skeleton';
import { canWrite, getRole } from '@/lib/roles';
import { Plus } from 'lucide-react';
import type { Device } from '@/lib/types';

export default function DevicesPage() {
  const writable = canWrite(getRole());
  const [devices, setDevices] = useState<Device[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    vendor: 'mikrotik',
    model: '',
    ipAddress: '',
    macAddress: '',
    serialNumber: '',
    siteId: '',
  });

  const loadDevices = () => {
    api.get<Device[]>('/devices')
      .then(setDevices)
      .catch((err) => setError(err instanceof ApiError ? err.message : 'Failed to load devices'))
      .finally(() => setLoading(false));
  };

  useEffect(loadDevices, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const created = await api.post<Device>('/devices', {
        ...formData,
        siteId: formData.siteId || undefined,
        macAddress: formData.macAddress || undefined,
        serialNumber: formData.serialNumber || undefined,
      });
      setDevices([...devices, created]);
      setIsModalOpen(false);
      setFormData({ name: '', vendor: 'mikrotik', model: '', ipAddress: '', macAddress: '', serialNumber: '', siteId: '' });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to create device');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await api.delete(`/devices/${id}`);
      setDevices(devices.filter(d => d.id !== id));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to delete device');
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'online': return <Badge variant="success">Online</Badge>;
      case 'offline': return <Badge variant="danger">Offline</Badge>;
      case 'degraded': return <Badge variant="warning">Degraded</Badge>;
      default: return <Badge variant="default">Unknown</Badge>;
    }
  };

  const getVendorBadge = (vendor: string) => {
    const colors: Record<string, string> = {
      mikrotik: 'bg-sky-500/10 text-sky-700 ring-1 ring-inset ring-sky-500/25 dark:text-sky-300',
      ruijie: 'bg-emerald-500/10 text-emerald-700 ring-1 ring-inset ring-emerald-500/25 dark:text-emerald-300',
      tplink: 'bg-violet-500/10 text-violet-700 ring-1 ring-inset ring-violet-500/25 dark:text-violet-300',
      wavlink: 'bg-amber-500/10 text-amber-700 ring-1 ring-inset ring-amber-500/25 dark:text-amber-300',
      openwrt: 'bg-hover text-muted ring-1 ring-inset ring-line',
    };
    return <span className={`rounded-md px-2 py-0.5 text-xs font-medium capitalize ${colors[vendor] || 'bg-hover text-muted ring-1 ring-inset ring-line'}`}>{vendor}</span>;
  };

  return (
    <div>
      <PageHeader
        title="Devices"
        subtitle="Routers and access points across your sites"
        actions={
          writable ? (
            <Button onClick={() => setIsModalOpen(true)}>
              <Plus size={15} /> Add Device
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
                <TableHead>Vendor</TableHead>
                <TableHead>Model</TableHead>
                <TableHead>IP Address</TableHead>
                <TableHead>Site</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {devices.map((device) => (
                <TableRow key={device.id}>
                  <TableCell className="font-medium">{device.name}</TableCell>
                  <TableCell>{getVendorBadge(device.vendor)}</TableCell>
                  <TableCell>{device.model}</TableCell>
                  <TableCell>{device.ipAddress || 'N/A'}</TableCell>
                  <TableCell>{mockSites.find(s => s.id === device.siteId)?.name || 'N/A'}</TableCell>
                  <TableCell>{getStatusBadge(device.status)}</TableCell>
                  <TableCell>
                    <div className="flex space-x-2">
                      <Button variant="outline" size="sm">View</Button>
                      {writable && <Button variant="outline" size="sm">Edit</Button>}
                      {writable && <Button variant="danger" size="sm" onClick={() => handleDelete(device.id)}>Delete</Button>}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          )}
        </CardContent>
      </Card>

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Add Device">
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <p className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-600 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
              {error}
            </p>
          )}
          <Input
            label="Device Name"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            required
          />
          <Select
            label="Vendor"
            value={formData.vendor}
            onChange={(e) => setFormData({ ...formData, vendor: e.target.value })}
            options={[
              { value: 'mikrotik', label: 'MikroTik' },
              { value: 'ruijie', label: 'Ruijie' },
              { value: 'tplink', label: 'TP-Link' },
              { value: 'wavlink', label: 'Wavlink' },
              { value: 'openwrt', label: 'OpenWrt' },
            ]}
          />
          <Input
            label="Model"
            value={formData.model}
            onChange={(e) => setFormData({ ...formData, model: e.target.value })}
            required
          />
          <Input
            label="IP Address"
            value={formData.ipAddress}
            onChange={(e) => setFormData({ ...formData, ipAddress: e.target.value })}
            required
          />
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="MAC Address"
              placeholder="AA:BB:CC:DD:EE:FF"
              value={formData.macAddress}
              onChange={(e) => setFormData({ ...formData, macAddress: e.target.value })}
            />
            <Input
              label="Serial Number"
              value={formData.serialNumber}
              onChange={(e) => setFormData({ ...formData, serialNumber: e.target.value })}
            />
          </div>
          <p className="text-[11.5px] leading-relaxed text-subtle">
            During your trial, each router's hardware fingerprint (MAC or serial) is registered
            permanently and can't be used on another trial.
          </p>
          <Select
            label="Site"
            value={formData.siteId}
            onChange={(e) => setFormData({ ...formData, siteId: e.target.value })}
            options={mockSites.map(site => ({ value: site.id, label: site.name }))}
          />
          <div className="flex justify-end space-x-2">
            <Button variant="outline" type="button" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Add Device</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
