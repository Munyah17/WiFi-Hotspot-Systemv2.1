'use client';

import { useState } from 'react';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/Table';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { mockAgents } from '@/lib/mock-data';
import { PageHeader } from '@/components/ui/PageHeader';
import { Plus } from 'lucide-react';

export default function AgentsPage() {
  const [agents, setAgents] = useState(mockAgents);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    commissionRate: 10,
  });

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
    setFormData({ name: '', phone: '', commissionRate: 10 });
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'active': return <Badge variant="success">Active</Badge>;
      case 'suspended': return <Badge variant="warning">Suspended</Badge>;
      default: return <Badge variant="default">Unknown</Badge>;
    }
  };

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
                      <Button variant="outline" size="sm">View</Button>
                      <Button variant="outline" size="sm">Edit</Button>
                      <Button variant="danger" size="sm">Delete</Button>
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
          <div className="flex justify-end space-x-2">
            <Button variant="outline" type="button" onClick={() => setIsModalOpen(false)}>Cancel</Button>
            <Button type="submit">Add Agent</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
