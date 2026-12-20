'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/Table';
import { Modal } from '@/components/ui/Modal';
import { DetailList, DetailRow } from '@/components/ui/DetailRow';
import { api, ApiError } from '@/lib/api';
import { canWrite, getRole } from '@/lib/roles';
import { PageHeader } from '@/components/ui/PageHeader';
import { TableSkeleton } from '@/components/ui/Skeleton';
import type { Payment, Customer } from '@/lib/types';

export default function PaymentsPage() {
  const writable = canWrite(getRole());
  const [payments, setPayments] = useState<Payment[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [viewing, setViewing] = useState<Payment | null>(null);

  useEffect(() => {
    Promise.all([
      api.get<Payment[]>('/payments'),
      api.get<Customer[]>('/customers'),
    ])
      .then(([p, c]) => {
        setPayments(p);
        setCustomers(c);
      })
      .catch((err) => setError(err instanceof ApiError ? err.message : 'Failed to load payments'))
      .finally(() => setLoading(false));
  }, []);

  const handleConfirm = async (id: string) => {
    try {
      await api.post(`/payments/${id}/confirm`);
      setPayments(payments.map(p => p.id === id ? { ...p, status: 'completed' } : p));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to confirm payment');
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'completed': return <Badge variant="success">Completed</Badge>;
      case 'pending': return <Badge variant="warning">Pending</Badge>;
      case 'failed': return <Badge variant="danger">Failed</Badge>;
      case 'refunded': return <Badge variant="info">Refunded</Badge>;
      default: return <Badge variant="default">Unknown</Badge>;
    }
  };

  const getMethodBadge = (method: string) => {
    const colors: Record<string, string> = {
      ecocash: 'bg-emerald-500/10 text-emerald-700 ring-1 ring-inset ring-emerald-500/25 dark:text-emerald-300',
      paynow: 'bg-teal-500/10 text-teal-700 ring-1 ring-inset ring-teal-500/25 dark:text-teal-300',
      stripe: 'bg-violet-500/10 text-violet-700 ring-1 ring-inset ring-violet-500/25 dark:text-violet-300',
      onemoney: 'bg-sky-500/10 text-sky-700 ring-1 ring-inset ring-sky-500/25 dark:text-sky-300',
      card: 'bg-violet-500/10 text-violet-700 ring-1 ring-inset ring-violet-500/25 dark:text-violet-300',
      cash: 'bg-amber-500/10 text-amber-700 ring-1 ring-inset ring-amber-500/25 dark:text-amber-300',
      innbucks: 'bg-yellow-500/10 text-yellow-700 ring-1 ring-inset ring-yellow-500/25 dark:text-yellow-300',
      zipit: 'bg-red-500/10 text-red-700 ring-1 ring-inset ring-red-500/25 dark:text-red-300',
    };
    return <span className={`rounded-md px-2 py-0.5 text-xs font-medium capitalize ${colors[method] || 'bg-hover text-muted ring-1 ring-inset ring-line'}`}>{method}</span>;
  };

  const getCustomerName = (customerId: string) => {
    return customers.find(c => c.id === customerId)?.name || 'Unknown';
  };

  const totalRevenue = payments
    .filter(p => p.status === 'completed')
    .reduce((sum, p) => sum + p.amount, 0);

  return (
    <div>
      <PageHeader
        title="Payments"
        subtitle="Transactions and revenue across all methods"
        actions={
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-right shadow-sm dark:border-emerald-500/25 dark:bg-emerald-500/10">
            <p className="text-[11px] font-medium uppercase tracking-wide text-emerald-600 dark:text-emerald-400">Total revenue</p>
            <p className="tnum font-display text-lg font-semibold leading-tight text-emerald-700 dark:text-emerald-300">
              ${totalRevenue.toFixed(2)}
            </p>
          </div>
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
                <TableHead>Transaction ID</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Method</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {payments.map((payment) => (
                <TableRow key={payment.id}>
                  <TableCell className="font-mono">{payment.transactionId || 'N/A'}</TableCell>
                  <TableCell>{getCustomerName(payment.customerId)}</TableCell>
                  <TableCell className="font-medium">${payment.amount.toFixed(2)} {payment.currency}</TableCell>
                  <TableCell>{getMethodBadge(payment.paymentMethod)}</TableCell>
                  <TableCell>{getStatusBadge(payment.status)}</TableCell>
                  <TableCell>{new Date(payment.createdAt).toLocaleString()}</TableCell>
                  <TableCell>
                    <div className="flex space-x-2">
                      <Button variant="outline" size="sm" onClick={() => setViewing(payment)}>View</Button>
                      {writable && payment.status === 'pending' && (
                        <Button variant="primary" size="sm" onClick={() => handleConfirm(payment.id)}>Confirm</Button>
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

      <Modal isOpen={!!viewing} onClose={() => setViewing(null)} title="Payment Detail">
        {viewing && (
          <DetailList>
            <DetailRow label="Transaction"><span className="font-mono">{viewing.transactionId || 'N/A'}</span></DetailRow>
            <DetailRow label="Customer">{getCustomerName(viewing.customerId)}</DetailRow>
            <DetailRow label="Amount">${viewing.amount.toFixed(2)} {viewing.currency}</DetailRow>
            <DetailRow label="Method">{getMethodBadge(viewing.paymentMethod)}</DetailRow>
            <DetailRow label="Status">{getStatusBadge(viewing.status)}</DetailRow>
            <DetailRow label="Date">{new Date(viewing.createdAt).toLocaleString()}</DetailRow>
          </DetailList>
        )}
      </Modal>
    </div>
  );
}
