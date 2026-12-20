'use client';

import { useState } from 'react';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/Table';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { DetailList, DetailRow } from '@/components/ui/DetailRow';
import { mockSites } from '@/lib/mock-data';
import { canWrite, getRole } from '@/lib/roles';
import { PageHeader } from '@/components/ui/PageHeader';
import { Plus } from 'lucide-react';

type Site = (typeof mockSites)[number];

const emptyForm = { name: '', address: '', city: '', country: 'ZW' };

export default function SitesPage() {
  const writable = canWrite(getRole());
  const [sites, setSites] = useState(mockSites);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [viewing, setViewing] = useState<Site | null>(null);
  const [editing, setEditing] = useState<Site | null>(null);
  const [deleting, setDeleting] = useState<Site | null>(null);
  const [formData, setFormData] = useState(emptyForm);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newSite = {
      id: String(Date.now()),
      ...formData,
      status: 'online',
    };
    setSites([...sites, newSite]);
    setIsModalOpen(false);
    setFormData(emptyForm);
  };

  const openEdit = (site: Site) => {
    setFormData({ name: site.name, address: site.address, city: site.city, country: site.country });
    setEditing(site);
  };

  const handleEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSites(sites.map((s) => (s.id === editing.id ? { ...s, ...formData } : s)));
    setEditing(null);
    setFormData(emptyForm);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'online': return <Badge variant="success">Online</Badge>;
      case 'offline': return <Badge variant="danger">Offline</Badge>;
      case 'degraded': return <Badge variant="warning">Degraded</Badge>;
      default: return <Badge variant="default">Unknown</Badge>;
    }
  };

  const formFields = (
    <>
      <Input
        label="Site Name"
        value={formData.name}
        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
        required
      />
      <Input
        label="Address"
        value={formData.address}
        onChange={(e) => setFormData({ ...formData, address: e.target.value })}
      />
      <Input
        label="City"
        value={formData.city}
        onChange={(e) => setFormData({ ...formData, city: e.target.value })}
      />
      <Input
        label="Country"
        value={formData.country}
        onChange={(e) => setFormData({ ...formData, country: e.target.value })}
      />
    </>
  );

  return (
    <div>
      <PageHeader
        title="Sites"
        subtitle="Physical locations where your hotspots operate"
        actions={
          writable ? (
            <Button onClick={() => setIsModalOpen(true)}>
              <Plus size={15} /> Add Site
            </Button>
          ) : undefined
        }
      />

      <Card>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Address</TableHead>
                <TableHead>City</TableHead>
                <TableHead>Country</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sites.map((site) => (
                <TableRow key={site.id}>
                  <TableCell className="font-medium">{site.name}</TableCell>
                  <TableCell>{site.address}</TableCell>
                  <TableCell>{site.city}</TableCell>
                  <TableCell>{site.country}</TableCell>
                  <TableCell>{getStatusBadge(site.status)}</TableCell>
                  <TableCell>
                    <div className="flex space-x-2">
                      <Button variant="outline" size="sm" onClick={() => setViewing(site)}>View</Button>
                      {writable && <Button variant="outline" size="sm" onClick={() => openEdit(site)}>Edit</Button>}
                      {writable && <Button variant="danger" size="sm" onClick={() => setDeleting(site)}>Delete</Button>}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Add Site">
        <form onSubmit={handleSubmit} className="space-y-4">
          {formFields}
          <div className="flex justify-end space-x-2">
            <Button variant="outline" type="button" onClick={() => setIsModalOpen(false)}>Cancel</Button>
            <Button type="submit">Add Site</Button>
          </div>
        </form>
      </Modal>

      <Modal isOpen={!!viewing} onClose={() => setViewing(null)} title={viewing?.name || 'Site'}>
        {viewing && (
          <DetailList>
            <DetailRow label="Address">{viewing.address || 'N/A'}</DetailRow>
            <DetailRow label="City">{viewing.city || 'N/A'}</DetailRow>
            <DetailRow label="Country">{viewing.country}</DetailRow>
            <DetailRow label="Status">{getStatusBadge(viewing.status)}</DetailRow>
          </DetailList>
        )}
      </Modal>

      <Modal isOpen={!!editing} onClose={() => setEditing(null)} title={`Edit ${editing?.name || 'Site'}`}>
        <form onSubmit={handleEdit} className="space-y-4">
          {formFields}
          <div className="flex justify-end space-x-2">
            <Button variant="outline" type="button" onClick={() => setEditing(null)}>Cancel</Button>
            <Button type="submit">Save Changes</Button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={!!deleting}
        title="Delete Site"
        message={`Delete ${deleting?.name}? Devices assigned to this site will be unlinked.`}
        onClose={() => setDeleting(null)}
        onConfirm={() => {
          if (deleting) setSites(sites.filter((s) => s.id !== deleting.id));
        }}
      />
    </div>
  );
}
