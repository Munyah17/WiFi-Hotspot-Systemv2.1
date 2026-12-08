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
import { PageHeader } from '@/components/ui/PageHeader';
import { TableSkeleton } from '@/components/ui/Skeleton';
import { canWrite, getRole } from '@/lib/roles';
import { Plus, Layers } from 'lucide-react';
import type { Voucher, Package } from '@/lib/types';

export default function VouchersPage() {
  const writable = canWrite(getRole());
  const [vouchers, setVouchers] = useState<Voucher[]>([]);
  const [packages, setPackages] = useState<Package[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [bulkModalOpen, setBulkModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    packageId: '',
    quantity: 1,
    maxDevices: 1,
  });

  useEffect(() => {
    Promise.all([
      api.get<Voucher[]>('/vouchers'),
      api.get<Package[]>('/packages'),
    ])
      .then(([v, p]) => {
        setVouchers(v);
        setPackages(p);
        if (p.length > 0 && !formData.packageId) {
          setFormData(prev => ({ ...prev, packageId: p[0].id }));
        }
      })
      .catch((err) => setError(err instanceof ApiError ? err.message : 'Failed to load vouchers'))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleGenerate = async () => {
    setError('');
    try {
      if (bulkModalOpen) {
        const created = await api.post<Voucher[]>('/vouchers/bulk', {
          packageId: formData.packageId,
          quantity: formData.quantity,
          maxDevices: formData.maxDevices,
        });
        setVouchers([...vouchers, ...created]);
      } else {
        const created = await api.post<Voucher>('/vouchers', {
          packageId: formData.packageId,
          maxDevices: formData.maxDevices,
        });
        setVouchers([...vouchers, created]);
      }
      setIsModalOpen(false);
      setBulkModalOpen(false);
      setFormData({ packageId: formData.packageId, quantity: 1, maxDevices: 1 });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to generate vouchers');
    }
  };

  const handleRevoke = async (id: string) => {
    try {
      await api.delete(`/vouchers/${id}`);
      setVouchers(vouchers.map(v => v.id === id ? { ...v, status: 'revoked' } : v));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to revoke voucher');
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'active': return <Badge variant="success">Active</Badge>;
      case 'unused': return <Badge variant="info">Unused</Badge>;
      case 'expired': return <Badge variant="warning">Expired</Badge>;
      case 'revoked': return <Badge variant="danger">Revoked</Badge>;
      case 'suspended': return <Badge variant="default">Suspended</Badge>;
      default: return <Badge variant="default">Unknown</Badge>;
    }
  };

  const getPackageName = (packageId: string) => {
    return packages.find(p => p.id === packageId)?.name || 'Unknown';
  };

  const packageOptions = packages.map(p => ({ value: p.id, label: p.name }));

  return (
    <div>
      <PageHeader
        title="Vouchers"
        subtitle="Generate and manage access codes"
        actions={
          writable ? (
            <>
              <Button variant="outline" onClick={() => setBulkModalOpen(true)}>
                <Layers size={15} /> Bulk Generate
              </Button>
              <Button onClick={() => setIsModalOpen(true)}>
                <Plus size={15} /> Generate Voucher
              </Button>
            </>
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
                <TableHead>Code</TableHead>
                <TableHead>Username</TableHead>
                <TableHead>Package</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Data Used</TableHead>
                <TableHead>Time Used</TableHead>
                <TableHead>Expires</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {vouchers.map((voucher) => (
                <TableRow key={voucher.id}>
                  <TableCell className="font-mono font-medium">{voucher.code}</TableCell>
                  <TableCell>{voucher.username}</TableCell>
                  <TableCell>{getPackageName(voucher.packageId)}</TableCell>
                  <TableCell>{getStatusBadge(voucher.status)}</TableCell>
                  <TableCell>{voucher.dataUsedMb} MB</TableCell>
                  <TableCell>{voucher.timeUsedMinutes} min</TableCell>
                  <TableCell>
                    {voucher.expiresAt ? new Date(voucher.expiresAt).toLocaleDateString() : 'N/A'}
                  </TableCell>
                  <TableCell>
                    <div className="flex space-x-2">
                      <Button variant="outline" size="sm">View</Button>
                      {writable && <Button variant="outline" size="sm">Edit</Button>}
                      {writable && voucher.status !== 'revoked' && (
                        <Button variant="danger" size="sm" onClick={() => handleRevoke(voucher.id)}>Revoke</Button>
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

      {/* Single Voucher Modal */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Generate Voucher">
        <div className="space-y-4">
          <Select
            label="Package"
            value={formData.packageId}
            onChange={(e) => setFormData({ ...formData, packageId: e.target.value })}
            options={packageOptions}
          />
          <Input
            label="Max Devices"
            type="number"
            value={formData.maxDevices}
            onChange={(e) => setFormData({ ...formData, maxDevices: parseInt(e.target.value) })}
            min="1"
          />
          <div className="flex justify-end space-x-2">
            <Button variant="outline" onClick={() => setIsModalOpen(false)}>Cancel</Button>
            <Button onClick={handleGenerate}>Generate</Button>
          </div>
        </div>
      </Modal>

      {/* Bulk Generate Modal */}
      <Modal isOpen={bulkModalOpen} onClose={() => setBulkModalOpen(false)} title="Bulk Generate Vouchers">
        <div className="space-y-4">
          <Select
            label="Package"
            value={formData.packageId}
            onChange={(e) => setFormData({ ...formData, packageId: e.target.value })}
            options={packageOptions}
          />
          <Input
            label="Quantity"
            type="number"
            value={formData.quantity}
            onChange={(e) => setFormData({ ...formData, quantity: parseInt(e.target.value) })}
            min="1"
            max="1000"
          />
          <Input
            label="Max Devices per Voucher"
            type="number"
            value={formData.maxDevices}
            onChange={(e) => setFormData({ ...formData, maxDevices: parseInt(e.target.value) })}
            min="1"
          />
          <div className="flex justify-end space-x-2">
            <Button variant="outline" onClick={() => setBulkModalOpen(false)}>Cancel</Button>
            <Button onClick={handleGenerate}>Generate {formData.quantity} Vouchers</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
