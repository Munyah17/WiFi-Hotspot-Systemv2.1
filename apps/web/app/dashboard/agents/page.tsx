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
import { mockAgents } from '@/lib/mock-data';
import { PageHeader } from '@/components/ui/PageHeader';
import { Plus } from 'lucide-react';

type Agent = (typeof mockAgents)[number];

const emptyForm = { name: '', phone: '', commissionRate: 10 };

export default function AgentsPage() {
  const [agents, setAgents] = useState(mockAgents);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [viewing, setViewing] = useState<Agent | null>(null);
  const [editing, setEditing] = useState<Agent | null>(null);
  const [deleting, setDeleting] = useState<Agent | null>(null);
  const [formData, setFormData] = useState(emptyForm);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newAgent = {
      id: String(Date.now()),
      ...formData,
      balance: 0,
      status: 'active',
    };
    setAgents([...agents, newAgent]);
    setIsModalOpen(false);
    setFormData(emptyForm);
  };

  const openEdit = (agent: Agent) => {
    setFormData({ name: agent.name, phone: agent.phone, commissionRate: agent.commissionRate });
    setEditing(agent);
  };

  const handleEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setAgents(agents.map((a) => (a.id === editing.id ? { ...a, ...formData } : a)));
    setEditing(null);
    setFormData(emptyForm);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'active': return <Badge variant="success">Active</Badge>;
      case 'suspended': return <Badge variant="warning">Suspended</Badge>;
      default: return <Badge variant="default">Unknown</Badge>;
    }
  };

  const formFields = (
    <>
      <Input
        label="Agent Name"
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
        label="Commission Rate (%)"
        type="number"
        value={formData.commissionRate}
        onChange={(e) => setFormData({ ...formData, commissionRate: parseFloat(e.target.value) })}
        min="0"
        max="100"
      />
    </>
  );

  return (
    <div>
      <PageHeader
        title="Agents"
        subtitle="Field agents selling vouchers on commission"
        actions={
          <Button onClick={() => setIsModalOpen(true)}>
            <Plus size={15} /> Add Agent
          </Button>
        }
      />

      <Card>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Phone</TableHead>
                <TableHead>Commission</TableHead>
                <TableHead>Balance</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {agents.map((agent) => (
                <TableRow key={agent.id}>
                  <TableCell className="font-medium">{agent.name}</TableCell>
                  <TableCell>{agent.phone}</TableCell>
                  <TableCell>{agent.commissionRate}%</TableCell>
                  <TableCell>${agent.balance.toFixed(2)}</TableCell>
                  <TableCell>{getStatusBadge(agent.status)}</TableCell>
                  <TableCell>
                    <div className="flex space-x-2">
                      <Button variant="outline" size="sm" onClick={() => setViewing(agent)}>View</Button>
                      <Button variant="outline" size="sm" onClick={() => openEdit(agent)}>Edit</Button>
                      <Button variant="danger" size="sm" onClick={() => setDeleting(agent)}>Delete</Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Add Agent">
        <form onSubmit={handleSubmit} className="space-y-4">
          {formFields}
          <div className="flex justify-end space-x-2">
            <Button variant="outline" type="button" onClick={() => setIsModalOpen(false)}>Cancel</Button>
            <Button type="submit">Add Agent</Button>
          </div>
        </form>
      </Modal>

      <Modal isOpen={!!viewing} onClose={() => setViewing(null)} title={viewing?.name || 'Agent'}>
        {viewing && (
          <DetailList>
            <DetailRow label="Phone">{viewing.phone}</DetailRow>
            <DetailRow label="Commission">{viewing.commissionRate}%</DetailRow>
            <DetailRow label="Balance">${viewing.balance.toFixed(2)}</DetailRow>
            <DetailRow label="Status">{getStatusBadge(viewing.status)}</DetailRow>
          </DetailList>
        )}
      </Modal>

      <Modal isOpen={!!editing} onClose={() => setEditing(null)} title={`Edit ${editing?.name || 'Agent'}`}>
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
        title="Delete Agent"
        message={`Delete ${deleting?.name}? Their outstanding balance of $${deleting?.balance.toFixed(2)} will be forfeited.`}
        onClose={() => setDeleting(null)}
        onConfirm={() => {
          if (deleting) setAgents(agents.filter((a) => a.id !== deleting.id));
        }}
      />
    </div>
  );
}
