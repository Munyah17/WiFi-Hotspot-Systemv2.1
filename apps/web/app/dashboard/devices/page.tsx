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
  const [viewing, setViewing] = useState<Device | null>(null);
  const [editing, setEditing] = useState<Device | null>(null);
  const [deleting, setDeleting] = useState<Device | null>(null);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    vendor: 'mikrotik',
    model: '',
    ipAddress: '',
    macAddress: '',
    serialNumber: '',
    siteId: '',
    username: '',
    password: '',
    baseUrl: '',
    appId: '',
    appSecret: '',
    omadacId: '',
    cloudSiteId: '',
    clientId: '',
    clientSecret: '',
  });

  const resetForm = () =>
    setFormData({
      name: '', vendor: 'mikrotik', model: '', ipAddress: '', macAddress: '', serialNumber: '',
      siteId: '', username: '', password: '', baseUrl: '', appId: '', appSecret: '',
      omadacId: '', cloudSiteId: '', clientId: '', clientSecret: '',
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
        username: formData.username || undefined,
        password: formData.password || undefined,
        baseUrl: formData.baseUrl || undefined,
        appId: formData.appId || undefined,
        appSecret: formData.appSecret || undefined,
        omadacId: formData.omadacId || undefined,
        cloudSiteId: formData.cloudSiteId || undefined,
        clientId: formData.clientId || undefined,
        clientSecret: formData.clientSecret || undefined,
        ipAddress: formData.ipAddress || '0.0.0.0',
      });
      setDevices([...devices, created]);
      setIsModalOpen(false);
      resetForm();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to create device');
    }
  };

  const openEdit = (device: Device) => {
    setFormData({
      name: device.name,
      vendor: device.vendor,
      model: device.model,
      ipAddress: device.ipAddress || '',
      macAddress: device.macAddress || '',
      serialNumber: device.serialNumber || '',
      siteId: device.siteId || '',
      username: '', password: '', baseUrl: '', appId: '', appSecret: '',
      omadacId: '', cloudSiteId: '', clientId: '', clientSecret: '',
    });
    setEditing(device);
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      const updated = await api.patch<Device>(`/devices/${editing.id}`, {
        name: formData.name,
        model: formData.model,
        ipAddress: formData.ipAddress || undefined,
        macAddress: formData.macAddress || undefined,
        serialNumber: formData.serialNumber || undefined,
        siteId: formData.siteId || undefined,
      });
      setDevices(devices.map((d) => (d.id === editing.id ? { ...d, ...updated } : d)));
      setEditing(null);
      resetForm();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to update device');
    } finally {
      setSaving(false);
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
      huawei: 'bg-red-500/10 text-red-700 ring-1 ring-inset ring-red-500/25 dark:text-red-300',
      cudy: 'bg-orange-500/10 text-orange-700 ring-1 ring-inset ring-orange-500/25 dark:text-orange-300',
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
                      <Button variant="outline" size="sm" onClick={() => setViewing(device)}>View</Button>
                      {writable && <Button variant="outline" size="sm" onClick={() => openEdit(device)}>Edit</Button>}
                      {writable && <Button variant="danger" size="sm" onClick={() => setDeleting(device)}>Delete</Button>}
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
              { value: 'ruijie', label: 'Ruijie (Cloud)' },
              { value: 'tplink', label: 'TP-Link Omada' },
              { value: 'huawei', label: 'Huawei' },
              { value: 'wavlink', label: 'Wavlink' },
              { value: 'cudy', label: 'Cudy' },
              { value: 'openwrt', label: 'OpenWrt' },
            ]}
          />
          <Input
            label="Model"
            value={formData.model}
            onChange={(e) => setFormData({ ...formData, model: e.target.value })}
            required
          />

          {/* Local devices: reached directly on the LAN */}
          {['mikrotik', 'huawei', 'wavlink', 'cudy', 'openwrt'].includes(formData.vendor) && (
            <>
              <Input
                label="IP Address"
                value={formData.ipAddress}
                onChange={(e) => setFormData({ ...formData, ipAddress: e.target.value })}
                required
              />
              <div className="grid grid-cols-2 gap-4">
                <Input
                  label="Admin username"
                  placeholder={formData.vendor === 'mikrotik' ? 'admin' : 'root'}
                  value={formData.username}
                  onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                />
                <Input
                  label="Admin password"
                  type="password"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                />
              </div>
            </>
          )}

          {/* Ruijie: cloud API credentials + device serial */}
          {formData.vendor === 'ruijie' && (
            <>
              <div className="grid grid-cols-2 gap-4">
                <Input
                  label="App ID"
                  value={formData.appId}
                  onChange={(e) => setFormData({ ...formData, appId: e.target.value })}
                  required
                />
                <Input
                  label="App Secret"
                  type="password"
                  value={formData.appSecret}
                  onChange={(e) => setFormData({ ...formData, appSecret: e.target.value })}
                  required
                />
              </div>
              <Input
                label="Cloud region host (optional)"
                placeholder="https://cloud-as.ruijienetworks.com"
                value={formData.baseUrl}
                onChange={(e) => setFormData({ ...formData, baseUrl: e.target.value })}
              />
              <Input
                label="User Group ID (optional — required to issue vouchers)"
                value={formData.cloudSiteId}
                onChange={(e) => setFormData({ ...formData, cloudSiteId: e.target.value })}
              />
              <p className="text-[11.5px] leading-relaxed text-subtle">
                Ruijie Cloud keys devices by serial number — fill in the device serial below.
                API access must be granted on your Ruijie account first.
              </p>
            </>
          )}

          {/* TP-Link Omada: cloud controller credentials */}
          {formData.vendor === 'tplink' && (
            <>
              <div className="grid grid-cols-2 gap-4">
                <Input
                  label="Client ID"
                  value={formData.clientId}
                  onChange={(e) => setFormData({ ...formData, clientId: e.target.value })}
                  required
                />
                <Input
                  label="Client Secret"
                  type="password"
                  value={formData.clientSecret}
                  onChange={(e) => setFormData({ ...formData, clientSecret: e.target.value })}
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <Input
                  label="Omada Controller ID"
                  placeholder="omadacId"
                  value={formData.omadacId}
                  onChange={(e) => setFormData({ ...formData, omadacId: e.target.value })}
                  required
                />
                <Input
                  label="Omada Site ID"
                  value={formData.cloudSiteId}
                  onChange={(e) => setFormData({ ...formData, cloudSiteId: e.target.value })}
                  required
                />
              </div>
              <Input
                label="Controller host (optional — local controllers)"
                placeholder="https://192.168.0.100:8043"
                value={formData.baseUrl}
                onChange={(e) => setFormData({ ...formData, baseUrl: e.target.value })}
              />
              <p className="text-[11.5px] leading-relaxed text-subtle">
                Omada keys devices by MAC — fill in the device MAC below. Create API
                credentials under Controller → Settings → Platform Integration.
              </p>
            </>
          )}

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

      <Modal isOpen={!!viewing} onClose={() => setViewing(null)} title={viewing?.name || 'Device'}>
        {viewing && (
          <DetailList>
            <DetailRow label="Vendor">{getVendorBadge(viewing.vendor)}</DetailRow>
            <DetailRow label="Model">{viewing.model}</DetailRow>
            <DetailRow label="IP Address"><span className="font-mono">{viewing.ipAddress || 'N/A'}</span></DetailRow>
            <DetailRow label="MAC"><span className="font-mono">{viewing.macAddress || 'N/A'}</span></DetailRow>
            <DetailRow label="Serial"><span className="font-mono">{viewing.serialNumber || 'N/A'}</span></DetailRow>
            <DetailRow label="Site">{mockSites.find((s) => s.id === viewing.siteId)?.name || 'N/A'}</DetailRow>
            <DetailRow label="Status">{getStatusBadge(viewing.status)}</DetailRow>
            <DetailRow label="Firmware">{viewing.firmwareVersion || 'N/A'}</DetailRow>
            <DetailRow label="Last Seen">
              {viewing.lastSeenAt ? new Date(viewing.lastSeenAt).toLocaleString() : 'Never'}
            </DetailRow>
          </DetailList>
        )}
      </Modal>

      <Modal isOpen={!!editing} onClose={() => setEditing(null)} title={`Edit ${editing?.name || 'Device'}`}>
        <form onSubmit={handleEdit} className="space-y-4">
          <Input
            label="Device Name"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            required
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
          />
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="MAC Address"
              value={formData.macAddress}
              onChange={(e) => setFormData({ ...formData, macAddress: e.target.value })}
            />
            <Input
              label="Serial Number"
              value={formData.serialNumber}
              onChange={(e) => setFormData({ ...formData, serialNumber: e.target.value })}
            />
          </div>
          <Select
            label="Site"
            value={formData.siteId}
            onChange={(e) => setFormData({ ...formData, siteId: e.target.value })}
            options={mockSites.map((site) => ({ value: site.id, label: site.name }))}
          />
          <p className="text-[11.5px] leading-relaxed text-subtle">
            Connection credentials aren't shown here. To change them, delete and re-add the device.
          </p>
          <div className="flex justify-end space-x-2">
            <Button variant="outline" type="button" onClick={() => setEditing(null)}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save Changes'}</Button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={!!deleting}
        title="Delete Device"
        message={`Remove ${deleting?.name} from the console? Stored credentials and its live connection session will be dropped.`}
        onClose={() => setDeleting(null)}
        onConfirm={async () => {
          if (!deleting) return;
          await api.delete(`/devices/${deleting.id}`);
          setDevices(devices.filter((d) => d.id !== deleting.id));
        }}
      />
    </div>
  );
}
