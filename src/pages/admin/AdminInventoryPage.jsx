import { AlertTriangle, PackagePlus, Search, Sliders } from 'lucide-react';
import { useMemo, useState } from 'react';
import { InventoryAdjustModal } from '../../components/admin/InventoryAdjustModal';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { Card } from '../../components/common/Card';
import { DataTable } from '../../components/common/DataTable';
import { Select } from '../../components/common/Select';
import { LowStockAlertList } from '../../components/dashboard/LowStockAlertList';
import { useStore } from '../../context/StoreContext';
import { useAsyncData } from '../../hooks/useAsyncData';
import { stockwiseService } from '../../services/api/stockwiseService';
import { formatDateTime, getStockStatus } from '../../utils/formatters';

export function AdminInventoryPage() {
  const { dataVersion, notifyDataChange, addToast } = useStore();
  const [search, setSearch] = useState('');
  const [stockFilter, setStockFilter] = useState('all');
  const [adjustTarget, setAdjustTarget] = useState(null);
  const [saving, setSaving] = useState(false);

  const { data: inventory, loading } = useAsyncData(
    () => stockwiseService.getInventory(),
    [dataVersion]
  );

  const filtered = useMemo(() => {
    const list = inventory || [];
    return list.filter((item) => {
      const matchesSearch =
        !search.trim() ||
        item.name.toLowerCase().includes(search.toLowerCase()) ||
        item.productId.toLowerCase().includes(search.toLowerCase());

      if (!matchesSearch) return false;
      if (stockFilter === 'low_stock') return item.stock > 0 && item.stock <= item.minStockThreshold;
      if (stockFilter === 'out_of_stock') return item.stock <= 0;
      if (stockFilter === 'alerts') return item.stock <= item.minStockThreshold;
      if (stockFilter === 'healthy') return item.stock > item.minStockThreshold;
      return true;
    });
  }, [inventory, search, stockFilter]);

  const lowStockItems = useMemo(
    () => (inventory || []).filter((i) => i.stock <= i.minStockThreshold),
    [inventory]
  );

  const handleAdjustSubmit = async (payload) => {
    setSaving(true);
    try {
      const res = await stockwiseService.updateInventory(payload);
      notifyDataChange();
      setAdjustTarget(null);
      addToast({
        title: 'Inventory Adjusted',
        message: `${res.product.name}: ${res.auditEntry.previousStock} → ${res.auditEntry.newStock} units (${res.auditEntry.id}).`,
        variant: 'success',
      });
    } catch (err) {
      addToast({ title: 'Adjustment Failed', message: err.message, variant: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    {
      key: 'productId',
      label: 'Product ID',
      render: (row) => <span className="font-mono font-semibold text-slate-900">{row.productId}</span>,
    },
    {
      key: 'name',
      label: 'Product Name',
      render: (row) => (
        <div>
          <p className="font-semibold text-slate-900">{row.name}</p>
          <p className="text-xs text-slate-400">{row.category}</p>
        </div>
      ),
    },
    {
      key: 'stock',
      label: 'Current Stock',
      render: (row) => <span className="text-base font-bold text-slate-900">{row.stock}</span>,
    },
    {
      key: 'minStockThreshold',
      label: 'Min Threshold',
      render: (row) => <span className="text-slate-500">{row.minStockThreshold}</span>,
    },
    {
      key: 'status',
      label: 'Stock Status',
      render: (row) => {
        const st = getStockStatus(row.stock, row.minStockThreshold);
        return <Badge variant={st.variant}>{st.label}</Badge>;
      },
    },
    {
      key: 'updatedAt',
      label: 'Last Updated',
      render: (row) => <span className="text-xs text-slate-500">{formatDateTime(row.updatedAt)}</span>,
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (row) => (
        <div className="flex items-center gap-2">
          <Button size="sm" variant="primary" onClick={() => setAdjustTarget(row)}>
            <PackagePlus className="h-3.5 w-3.5" />
            Restock / Adjust
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">Inventory Management</h2>
          <p className="text-sm text-slate-500">
            Monitor stock quantities, resolve low-stock alerts, and log every adjustment to the audit trail.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant={stockFilter === 'alerts' ? 'navy' : 'outline'}
            onClick={() => setStockFilter(stockFilter === 'alerts' ? 'all' : 'alerts')}
          >
            <AlertTriangle className="h-4 w-4 text-amber-500" />
            Low &amp; Out-of-Stock ({lowStockItems.length})
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-3">
        <div className="sm:col-span-2">
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500">
            Search Inventory
          </label>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by product name or Product ID..."
              className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
            />
          </div>
        </div>
        <Select
          label="Stock Filter"
          value={stockFilter}
          onChange={(e) => setStockFilter(e.target.value)}
          options={[
            { value: 'all', label: 'All Products' },
            { value: 'alerts', label: 'All Alerts (Low + Out of Stock)' },
            { value: 'low_stock', label: 'Low Stock Only' },
            { value: 'out_of_stock', label: 'Out of Stock Only' },
            { value: 'healthy', label: 'Healthy Stock' },
          ]}
        />
      </div>

      {/* Main Inventory Table */}
      <Card>
        <DataTable
          columns={columns}
          data={filtered}
          loading={loading}
          keyField="productId"
          emptyTitle="No matching inventory items"
        />
      </Card>

      {/* Low Stock Alerts Section */}
      <div className="pt-2">
        <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-700">
          <Sliders className="h-4 w-4 text-teal-600" />
          <span>Active Low Stock &amp; Out-of-Stock Alerts</span>
        </div>
        <LowStockAlertList items={lowStockItems} onAdjust={(item) => setAdjustTarget(item)} />
      </div>

      <InventoryAdjustModal
        isOpen={Boolean(adjustTarget)}
        onClose={() => setAdjustTarget(null)}
        item={adjustTarget}
        onSubmit={handleAdjustSubmit}
        loading={saving}
      />
    </div>
  );
}
