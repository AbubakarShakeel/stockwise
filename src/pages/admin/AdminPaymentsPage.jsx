import { useState } from 'react';
import { Alert } from '../../components/common/Alert';
import { Badge } from '../../components/common/Badge';
import { Card } from '../../components/common/Card';
import { DataTable } from '../../components/common/DataTable';
import { Select } from '../../components/common/Select';
import { useStore } from '../../context/StoreContext';
import { useAsyncData } from '../../hooks/useAsyncData';
import { stockwiseService } from '../../services/api/stockwiseService';
import { formatCurrency, formatDateTime, getPaymentStatusVariant } from '../../utils/formatters';

export function AdminPaymentsPage() {
  const { dataVersion } = useStore();
  const [statusFilter, setStatusFilter] = useState('All');

  const { data: payments, loading } = useAsyncData(
    () => stockwiseService.getPayments(),
    [dataVersion]
  );

  const filtered = (payments || []).filter(
    (p) => statusFilter === 'All' || p.status === statusFilter
  );

  const columns = [
    {
      key: 'id',
      label: 'Payment ID',
      render: (r) => <span className="font-mono font-semibold text-slate-900">{r.id}</span>,
    },
    {
      key: 'orderId',
      label: 'Order ID',
      render: (r) => <span className="font-mono text-teal-700 font-medium">{r.orderId}</span>,
    },
    { key: 'customerName', label: 'Customer' },
    {
      key: 'amount',
      label: 'Amount',
      render: (r) => <span className="font-semibold text-slate-900">{formatCurrency(r.amount)}</span>,
    },
    {
      key: 'status',
      label: 'Payment Status',
      render: (r) => <Badge variant={getPaymentStatusVariant(r.status)}>{r.status}</Badge>,
    },
    {
      key: 'paidAt',
      label: 'Payment Date',
      render: (r) => <span className="text-slate-600">{formatDateTime(r.paidAt)}</span>,
    },
    {
      key: 'reference',
      label: 'Transaction Reference',
      render: (r) => <span className="font-mono text-xs text-slate-500">{r.reference}</span>,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            Payment Management
          </h2>
          <p className="text-sm text-slate-500">
            Payment authorization records saved in PostgreSQL during customer checkouts.
          </p>
        </div>
        <div className="w-52">
          <Select
            label="Filter Status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            options={[
              { value: 'All', label: 'All Payments' },
              { value: 'Succeeded', label: 'Succeeded' },
              { value: 'Failed', label: 'Failed' },
            ]}
          />
        </div>
      </div>

      <Alert variant="info" title="Payment Ledger">
        Every order checkout records its payment authorization status and transaction reference
        in the PostgreSQL <code className="font-mono">payments</code> table.
      </Alert>

      <Card>
        <DataTable columns={columns} data={filtered} loading={loading} />
      </Card>
    </div>
  );
}
