import { Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Badge } from '../../components/common/Badge';
import { Card } from '../../components/common/Card';
import { DataTable } from '../../components/common/DataTable';
import { useStore } from '../../context/StoreContext';
import { useAsyncData } from '../../hooks/useAsyncData';
import { stockwiseService } from '../../services/api/stockwiseService';
import { formatCurrency, formatDate } from '../../utils/formatters';

export function AdminCustomersPage() {
  const { dataVersion } = useStore();
  const [search, setSearch] = useState('');

  const { data: customers, loading } = useAsyncData(
    () => stockwiseService.getCustomers(),
    [dataVersion]
  );

  const filtered = useMemo(() => {
    const list = customers || [];
    if (!search.trim()) return list;
    const q = search.toLowerCase();
    return list.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.id.toLowerCase().includes(q)
    );
  }, [customers, search]);

  const columns = [
    {
      key: 'id',
      label: 'Customer ID',
      render: (r) => <span className="font-mono font-semibold text-slate-900">{r.id}</span>,
    },
    {
      key: 'name',
      label: 'Name',
      render: (r) => <span className="font-semibold text-slate-900">{r.name}</span>,
    },
    { key: 'email', label: 'Email' },
    {
      key: 'registeredAt',
      label: 'Registration Date',
      render: (r) => formatDate(r.registeredAt),
    },
    {
      key: 'totalOrders',
      label: 'Total Orders',
      render: (r) => <Badge variant="info">{r.totalOrders} order(s)</Badge>,
    },
    {
      key: 'totalSpent',
      label: 'Lifetime Value',
      render: (r) => <span className="font-semibold text-slate-900">{formatCurrency(r.totalSpent)}</span>,
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-slate-900">Customer Management</h2>
        <p className="text-sm text-slate-500">
          Registered customer accounts from PostgreSQL and their live order activity.
        </p>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="relative max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search customers by name, email, or ID..."
            className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
          />
        </div>
      </div>

      <Card>
        <DataTable columns={columns} data={filtered} loading={loading} />
      </Card>
    </div>
  );
}
