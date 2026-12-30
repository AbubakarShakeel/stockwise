import { ArrowDownRight, ArrowUpRight, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Alert } from '../../components/common/Alert';
import { Badge } from '../../components/common/Badge';
import { Card } from '../../components/common/Card';
import { DataTable } from '../../components/common/DataTable';
import { useStore } from '../../context/StoreContext';
import { useAsyncData } from '../../hooks/useAsyncData';
import { stockwiseService } from '../../services/api/stockwiseService';
import { formatDateTime } from '../../utils/formatters';

export function AdminInventoryAuditPage() {
  const { dataVersion } = useStore();
  const [search, setSearch] = useState('');

  const { data: auditRows, loading } = useAsyncData(
    () => stockwiseService.getInventoryAudit(),
    [dataVersion]
  );

  const filtered = useMemo(() => {
    const list = auditRows || [];
    if (!search.trim()) return list;
    const q = search.toLowerCase();
    return list.filter(
      (a) =>
        a.id.toLowerCase().includes(q) ||
        a.productId.toLowerCase().includes(q) ||
        a.productName.toLowerCase().includes(q) ||
        a.reason.toLowerCase().includes(q)
    );
  }, [auditRows, search]);

  const columns = [
    {
      key: 'id',
      label: 'Audit ID',
      render: (r) => <span className="font-mono font-semibold text-slate-900">{r.id}</span>,
    },
    {
      key: 'productId',
      label: 'Product ID',
      render: (r) => <span className="font-mono text-xs text-slate-600">{r.productId}</span>,
    },
    {
      key: 'productName',
      label: 'Product Name',
      render: (r) => <span className="font-semibold text-slate-900">{r.productName}</span>,
    },
    {
      key: 'previousStock',
      label: 'Old Stock',
      render: (r) => <span className="font-mono text-slate-600">{r.previousStock}</span>,
    },
    {
      key: 'newStock',
      label: 'New Stock',
      render: (r) => {
        const delta = r.newStock - r.previousStock;
        const increased = delta > 0;
        return (
          <div className="flex items-center gap-2">
            <span className="font-mono font-bold text-slate-900">{r.newStock}</span>
            <Badge variant={increased ? 'success' : 'warning'}>
              {increased ? (
                <ArrowUpRight className="h-3 w-3" />
              ) : (
                <ArrowDownRight className="h-3 w-3" />
              )}
              {delta > 0 ? `+${delta}` : delta}
            </Badge>
          </div>
        );
      },
    },
    {
      key: 'reason',
      label: 'Change Reason',
      render: (r) => <span className="text-slate-700">{r.reason}</span>,
    },
    {
      key: 'timestamp',
      label: 'Change Date & Time',
      render: (r) => <span className="text-xs text-slate-500">{formatDateTime(r.timestamp)}</span>,
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-slate-900">Inventory Audit Log</h2>
        <p className="text-sm text-slate-500">
          Immutable-style ledger tracking every stock deduction, restock, and adjustment.
        </p>
      </div>

      <Alert variant="info" title="ADBMS Database Audit Design">
        In PostgreSQL, this table maps to an <code className="font-mono">inventory_audit_log</code>{' '}
        relation populated inside the same ACID transaction (or trigger) that updates{' '}
        <code className="font-mono">products.stock</code>.
      </Alert>

      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="relative max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by Audit ID, Product Name, or Reason..."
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
