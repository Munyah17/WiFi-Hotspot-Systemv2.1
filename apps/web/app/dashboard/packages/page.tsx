'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/Table';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { api, ApiError } from '@/lib/api';
import { canWrite, getRole } from '@/lib/roles';
import { PageHeader } from '@/components/ui/PageHeader';
import { TableSkeleton } from '@/components/ui/Skeleton';
import { Plus } from 'lucide-react';
import type { Package } from '@/lib/types';

const emptyForm = {
  name: '',
  description: '',
  durationMinutes: 60,
  price: 0,
  currency: 'USD',
  downloadSpeedKbps: 2048,
  uploadSpeedKbps: 1024,
  dataLimitMb: '',
  maxDevices: 1,
  isActive: true,
};

export default function PackagesPage() {
  const writable = canWrite(getRole());
  const [packages, setPackages] = useState<Package[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState(emptyForm);

  useEffect(() => {
    api.get<Package[]>('/packages')
      .then(setPackages)
      .catch((err) => setError(err instanceof ApiError ? err.message : 'Failed to load packages'))
      .finally(() => setLoading(false));
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const created = await api.post<Package>('/packages', {
        ...formData,
        dataLimitMb: formData.dataLimitMb ? parseInt(formData.dataLimitMb) : undefined,
      });
      setPackages([...packages, created]);
      setIsModalOpen(false);
      setFormData(emptyForm);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to create package');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await api.delete(`/packages/${id}`);
      setPackages(packages.filter(p => p.id !== id));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to delete package');
    }
  };

  const formatDuration = (minutes: number) => {
    if (minutes < 60) return `${minutes} min`;
    if (minutes < 1440) return `${Math.floor(minutes / 60)} hr`;
    if (minutes < 10080) return `${Math.floor(minutes / 1440)} day${Math.floor(minutes / 1440) > 1 ? 's' : ''}`;
    return `${Math.floor(minutes / 10080)} week${Math.floor(minutes / 10080) > 1 ? 's' : ''}`;
  };

  const formatSpeed = (kbps: number) => {
    if (kbps >= 1024) return `${(kbps / 1024).toFixed(1)} Mbps`;
    return `${kbps} Kbps`;
  };

  return (
    <div>
      <PageHeader
        title="Packages"
        subtitle="Pricing plans, speeds, and usage limits"
        actions={
          writable ? (
            <Button onClick={() => setIsModalOpen(true)}>
              <Plus size={15} /> Create Package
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
            <TableSkeleton rows={4} cols={8} />
          ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Duration</TableHead>
                <TableHead>Price</TableHead>
                <TableHead>Speed</TableHead>
                <TableHead>Max Devices</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {packages.map((pkg) => (
                <TableRow key={pkg.id}>
                  <TableCell className="font-medium">{pkg.name}</TableCell>
                  <TableCell>{pkg.description || 'N/A'}</TableCell>
                  <TableCell>{formatDuration(pkg.durationMinutes)}</TableCell>
                  <TableCell>${pkg.price.toFixed(2)} {pkg.currency}</TableCell>
                  <TableCell>{formatSpeed(pkg.downloadSpeedKbps)} / {formatSpeed(pkg.uploadSpeedKbps)}</TableCell>
                  <TableCell>{pkg.maxDevices}</TableCell>
                  <TableCell>
                    {pkg.isActive ? <Badge variant="success">Active</Badge> : <Badge variant="default">Inactive</Badge>}
                  </TableCell>
                  <TableCell>
                    <div className="flex space-x-2">
                      {writable ? (
                        <>
                          <Button variant="outline" size="sm">Edit</Button>
                          <Button variant="danger" size="sm" onClick={() => handleDelete(pkg.id)}>Delete</Button>
                        </>
                      ) : (
                        <span className="text-xs text-subtle">Read-only</span>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          )}
        </CardContent>
      </Card>

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Create Package">
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Package Name"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            required
          />
          <Input
            label="Description"
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
          />
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Duration (minutes)"
              type="number"
              value={formData.durationMinutes}
              onChange={(e) => setFormData({ ...formData, durationMinutes: parseInt(e.target.value) })}
              required
            />
            <Input
              label="Price"
              type="number"
              step="0.01"
              value={formData.price}
              onChange={(e) => setFormData({ ...formData, price: parseFloat(e.target.value) })}
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Download Speed (Kbps)"
              type="number"
              value={formData.downloadSpeedKbps}
              onChange={(e) => setFormData({ ...formData, downloadSpeedKbps: parseInt(e.target.value) })}
              required
            />
            <Input
              label="Upload Speed (Kbps)"
              type="number"
              value={formData.uploadSpeedKbps}
              onChange={(e) => setFormData({ ...formData, uploadSpeedKbps: parseInt(e.target.value) })}
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Data Limit (MB) - Optional"
              type="number"
              value={formData.dataLimitMb}
              onChange={(e) => setFormData({ ...formData, dataLimitMb: e.target.value })}
            />
            <Input
              label="Max Devices"
              type="number"
              value={formData.maxDevices}
              onChange={(e) => setFormData({ ...formData, maxDevices: parseInt(e.target.value) })}
              required
            />
          </div>
          <div className="flex justify-end space-x-2">
            <Button variant="outline" type="button" onClick={() => setIsModalOpen(false)}>Cancel</Button>
            <Button type="submit">Create Package</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
