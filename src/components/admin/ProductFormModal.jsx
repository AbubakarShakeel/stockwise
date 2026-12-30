import { useEffect, useState } from 'react';
import { Button } from '../common/Button';
import { Input } from '../common/Input';
import { Modal } from '../common/Modal';
import { Select } from '../common/Select';

const INITIAL_FORM = {
  name: '',
  sku: '',
  category: 'Laptops & Computing',
  price: '',
  stock: '',
  minStockThreshold: '5',
  status: 'Active',
  image: '',
  description: '',
};

export function ProductFormModal({ isOpen, onClose, onSubmit, product, categories = [], loading = false }) {
  const [form, setForm] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (product) {
      setForm({
        name: product.name || '',
        sku: product.sku || '',
        category: product.category || 'Laptops & Computing',
        price: String(product.price ?? ''),
        stock: String(product.stock ?? 0),
        minStockThreshold: String(product.minStockThreshold ?? 5),
        status: product.status || 'Active',
        image: product.image || '',
        description: product.description || '',
      });
    } else {
      setForm(INITIAL_FORM);
    }
    setErrors({});
  }, [product, isOpen]);

  const validate = () => {
    const errs = {};
    if (!form.name.trim()) errs.name = 'Product name is required.';
    if (form.price === '' || Number(form.price) <= 0) errs.price = 'Price must be greater than 0.';
    if (form.stock === '' || Number(form.stock) < 0) errs.stock = 'Stock cannot be negative.';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;
    onSubmit({
      ...form,
      price: Number(form.price),
      stock: Number(form.stock),
      minStockThreshold: Number(form.minStockThreshold || 5),
    });
  };

  const categoryOptions = (categories.length
    ? categories
    : [
        { name: 'Laptops & Computing' },
        { name: 'Audio & Headphones' },
        { name: 'Monitors & Displays' },
        { name: 'Peripherals' },
        { name: 'Smart Accessories' },
      ]
  ).map((c) => ({ value: c.name, label: c.name }));

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={product ? `Edit Product (${product.id})` : 'Add New Product'}
      subtitle="Changes are saved directly to the PostgreSQL products & inventory tables."
      maxWidth="max-w-xl"
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button type="submit" form="product-form" loading={loading}>
            {product ? 'Save Changes' : 'Create Product'}
          </Button>
        </>
      }
    >
      <form id="product-form" onSubmit={handleSubmit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Product Name"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            error={errors.name}
            placeholder="e.g., ProBook Ultra 15"
          />
          <Input
            label="SKU Code"
            value={form.sku}
            onChange={(e) => setForm({ ...form, sku: e.target.value })}
            placeholder="e.g., SW-LPT-015"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Select
            label="Category"
            value={form.category}
            onChange={(e) => setForm({ ...form, category: e.target.value })}
            options={categoryOptions}
          />
          <Select
            label="Product Status"
            value={form.status}
            onChange={(e) => setForm({ ...form, status: e.target.value })}
            options={[
              { value: 'Active', label: 'Active' },
              { value: 'Draft', label: 'Draft' },
              { value: 'Archived', label: 'Archived' },
            ]}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <Input
            label="Price ($)"
            type="number"
            step="0.01"
            min="0"
            value={form.price}
            onChange={(e) => setForm({ ...form, price: e.target.value })}
            error={errors.price}
          />
          <Input
            label="Stock Quantity"
            type="number"
            min="0"
            value={form.stock}
            onChange={(e) => setForm({ ...form, stock: e.target.value })}
            error={errors.stock}
          />
          <Input
            label="Low Stock Threshold"
            type="number"
            min="0"
            value={form.minStockThreshold}
            onChange={(e) => setForm({ ...form, minStockThreshold: e.target.value })}
          />
        </div>

        <Input
          label="Product Image URL"
          value={form.image}
          onChange={(e) => setForm({ ...form, image: e.target.value })}
          placeholder="https://images.unsplash.com/..."
          helperText="Leave blank to use a default hardware image."
        />

        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700">Description</label>
          <textarea
            rows={3}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Describe key specs and intended use..."
            className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
          />
        </div>
      </form>
    </Modal>
  );
}
