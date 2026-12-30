import { useEffect, useState } from 'react';
import { Button } from '../common/Button';
import { Input } from '../common/Input';
import { Modal } from '../common/Modal';
import { Select } from '../common/Select';

export function InventoryAdjustModal({ isOpen, onClose, item, onSubmit, loading = false }) {
  const [mode, setMode] = useState('restock');
  const [amount, setAmount] = useState('5');
  const [reason, setReason] = useState('Supplier restock');

  useEffect(() => {
    if (item) {
      setMode('restock');
      setAmount('5');
      setReason('Supplier restock');
    }
  }, [item, isOpen]);

  if (!item) return null;

  const currentStock = Number(item.stock ?? 0);
  const parsedAmount = Math.max(0, Number(amount || 0));
  const computedNewStock =
    mode === 'restock'
      ? currentStock + parsedAmount
      : mode === 'deduct'
        ? Math.max(0, currentStock - parsedAmount)
        : parsedAmount;

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit({
      productId: item.productId || item.id,
      newStock: computedNewStock,
      reason: reason.trim() || 'Manual inventory adjustment',
    });
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Adjust Inventory"
      subtitle={`${item.name} (${item.productId || item.id})`}
      maxWidth="max-w-md"
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button type="submit" form="inventory-adjust-form" loading={loading}>
            Apply Adjustment
          </Button>
        </>
      }
    >
      <form id="inventory-adjust-form" onSubmit={handleSubmit} className="space-y-4">
        <div className="flex items-center justify-between rounded-xl bg-slate-50 p-4 text-sm">
          <div>
            <p className="text-xs text-slate-500">Current Stock</p>
            <p className="text-xl font-bold text-slate-900">{currentStock}</p>
          </div>
          <div className="text-slate-400">→</div>
          <div className="text-right">
            <p className="text-xs text-slate-500">New Stock</p>
            <p className="text-xl font-bold text-teal-600">{computedNewStock}</p>
          </div>
        </div>

        <Select
          label="Adjustment Type"
          value={mode}
          onChange={(e) => {
            const nextMode = e.target.value;
            setMode(nextMode);
            if (nextMode === 'restock') setReason('Supplier restock');
            else if (nextMode === 'deduct') setReason('Damaged / shrinkage write-off');
            else setReason('Physical stock count reconciliation');
          }}
          options={[
            { value: 'restock', label: 'Restock (Add units)' },
            { value: 'set', label: 'Set Exact Quantity' },
            { value: 'deduct', label: 'Manual Deduction (Remove units)' },
          ]}
        />

        <Input
          label={mode === 'set' ? 'Exact New Stock Quantity' : 'Quantity Delta'}
          type="number"
          min="0"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
        />

        <Input
          label="Audit Reason"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          helperText="Recorded automatically in Admin → Inventory Audit Log."
        />
      </form>
    </Modal>
  );
}
