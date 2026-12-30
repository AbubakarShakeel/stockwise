import { Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { ProductFormModal } from '../../components/admin/ProductFormModal';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { Card } from '../../components/common/Card';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { DataTable } from '../../components/common/DataTable';
import { Select } from '../../components/common/Select';
import { useStore } from '../../context/StoreContext';
import { useAsyncData } from '../../hooks/useAsyncData';
import { useDebounce } from '../../hooks/useDebounce';
import { stockwiseService } from '../../services/api/stockwiseService';
import { formatCurrency, getStockStatus } from '../../utils/formatters';

export function AdminProductsPage() {
  const { dataVersion, notifyDataChange, addToast } = useStore();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const debouncedSearch = useDebounce(search, 200);

  const [formOpen, setFormOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [deletingProduct, setDeletingProduct] = useState(null);
  const [saving, setSaving] = useState(false);

  const { data: categories } = useAsyncData(() => stockwiseService.getCategories(), [dataVersion]);
  const { data: products, loading } = useAsyncData(
    () => stockwiseService.getProducts({ search: debouncedSearch, category }),
    [debouncedSearch, category, dataVersion]
  );

  const handleOpenCreate = () => {
    setEditingProduct(null);
    setFormOpen(true);
  };

  const handleOpenEdit = (product) => {
    setEditingProduct(product);
    setFormOpen(true);
  };

  const handleFormSubmit = async (payload) => {
    setSaving(true);
    try {
      if (editingProduct) {
        await stockwiseService.updateProduct(editingProduct.id, payload);
        addToast({ title: 'Product Updated', message: `${payload.name} saved.`, variant: 'success' });
      } else {
        await stockwiseService.createProduct(payload);
        addToast({ title: 'Product Created', message: `${payload.name} added to catalogue.`, variant: 'success' });
      }
      notifyDataChange();
      setFormOpen(false);
    } catch (err) {
      addToast({ title: 'Error', message: err.message, variant: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingProduct) return;
    setSaving(true);
    try {
      await stockwiseService.deleteProduct(deletingProduct.id);
      notifyDataChange();
      addToast({
        title: 'Product Deleted',
        message: `${deletingProduct.name} removed from PostgreSQL catalog.`,
        variant: 'info',
      });
      setDeletingProduct(null);
    } catch (err) {
      addToast({ title: 'Delete Failed', message: err.message, variant: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    {
      key: 'product',
      label: 'Product',
      render: (row) => (
        <div className="flex items-center gap-3">
          <img
            src={row.image}
            alt={row.name}
            className="h-10 w-12 rounded-lg bg-slate-100 object-cover"
          />
          <div>
            <p className="font-semibold text-slate-900">{row.name}</p>
            <p className="font-mono text-xs text-slate-400">
              {row.id} · {row.sku}
            </p>
          </div>
        </div>
      ),
    },
    { key: 'category', label: 'Category' },
    {
      key: 'price',
      label: 'Price',
      render: (row) => <span className="font-semibold text-slate-900">{formatCurrency(row.price)}</span>,
    },
    {
      key: 'stock',
      label: 'Stock',
      render: (row) => {
        const st = getStockStatus(row.stock, row.minStockThreshold);
        return (
          <div className="flex items-center gap-2">
            <span className="font-semibold">{row.stock}</span>
            <Badge variant={st.variant}>{st.label}</Badge>
          </div>
        );
      },
    },
    {
      key: 'status',
      label: 'Status',
      render: (row) => (
        <Badge variant={row.status === 'Active' ? 'teal' : 'neutral'}>{row.status}</Badge>
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (row) => (
        <div className="flex items-center gap-2">
          <Button size="sm" variant="outline" onClick={() => handleOpenEdit(row)}>
            <Pencil className="h-3.5 w-3.5" />
            Edit
          </Button>
          <Button
            size="sm"
            variant="ghost"
            className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
            onClick={() => setDeletingProduct(row)}
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">Products</h2>
          <p className="text-sm text-slate-500">
            Create, edit, search, and delete products saved in PostgreSQL.
          </p>
        </div>
        <Button onClick={handleOpenCreate}>
          <Plus className="h-4 w-4" />
          Add Product
        </Button>
      </div>

      {/* Filters */}
      <div className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-3">
        <div className="sm:col-span-2">
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500">
            Search Products
          </label>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter by product name, SKU, or ID..."
              className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
            />
          </div>
        </div>
        <Select
          label="Category"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          options={[
            { value: 'All', label: 'All Categories' },
            ...(categories || []).map((c) => ({ value: c.name, label: c.name })),
          ]}
        />
      </div>

      <Card>
        <DataTable columns={columns} data={products || []} loading={loading} />
      </Card>

      <ProductFormModal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        onSubmit={handleFormSubmit}
        product={editingProduct}
        categories={categories || []}
        loading={saving}
      />

      <ConfirmDialog
        isOpen={Boolean(deletingProduct)}
        onClose={() => setDeletingProduct(null)}
        onConfirm={handleConfirmDelete}
        title="Delete Product"
        message={`Are you sure you want to delete "${deletingProduct?.name}" (${deletingProduct?.id}) from PostgreSQL?`}
        confirmLabel="Delete Product"
        loading={saving}
      />
    </div>
  );
}
