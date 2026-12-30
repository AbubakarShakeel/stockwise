import { Eye } from 'lucide-react';
import { useState } from 'react';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { Card } from '../../components/common/Card';
import { DataTable } from '../../components/common/DataTable';
import { OrderDetailModal } from '../../components/common/OrderDetailModal';
import { Select } from '../../components/common/Select';
import { useStore } from '../../context/StoreContext';
import { useAsyncData } from '../../hooks/useAsyncData';
import { stockwiseService } from '../../services/api/stockwiseService';
import {
  formatCurrency,
  formatDateTime,
  getOrderStatusVariant,
  getPaymentStatusVariant,
} from '../../utils/formatters';

export function AdminOrdersPage() {
  const { dataVersion, notifyDataChange, addToast } = useStore();
  const [statusFilter, setStatusFilter] = useState('All');
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [updating, setUpdating] = useState(false);

  const { data: orders, loading } = useAsyncData(
    () => stockwiseService.getOrders({ status: statusFilter }),
    [statusFilter, dataVersion]
  );

  const handleStatusChange = async (orderId, nextStatus) => {
    setUpdating(true);
    try {
      const updated = await stockwiseService.updateOrderStatus(orderId, nextStatus);
      setSelectedOrder(updated);
      notifyDataChange();
      addToast({
        title: 'Order Status Updated',
        message: `${orderId} status changed to ${nextStatus}.`,
        variant: 'success',
      });
    } catch (err) {
      addToast({ title: 'Update Failed', message: err.message, variant: 'error' });
    } finally {
      setUpdating(false);
    }
  };

  const columns = [
    {
      key: 'id',
      label: 'Order ID',
      render: (r) => <span className="font-mono font-semibold text-slate-900">{r.id}</span>,
    },
    {
      key: 'customerName',
      label: 'Customer',
      render: (r) => (
        <div>
          <p className="font-medium text-slate-900">{r.customerName}</p>
          <p className="text-xs text-slate-400">{r.customerEmail}</p>
        </div>
      ),
    },
    {
      key: 'createdAt',
      label: 'Order Date',
      render: (r) => <span className="text-slate-600">{formatDateTime(r.createdAt)}</span>,
    },
    {
      key: 'totalAmount',
      label: 'Total Amount',
      render: (r) => <span className="font-semibold text-slate-900">{formatCurrency(r.totalAmount)}</span>,
    },
    {
      key: 'orderStatus',
      label: 'Order Status',
      render: (r) => <Badge variant={getOrderStatusVariant(r.orderStatus)}>{r.orderStatus}</Badge>,
    },
    {
      key: 'paymentStatus',
      label: 'Payment Status',
      render: (r) => <Badge variant={getPaymentStatusVariant(r.paymentStatus)}>{r.paymentStatus}</Badge>,
    },
    {
      key: 'actions',
      label: 'Inspect',
      render: (r) => (
        <Button size="sm" variant="outline" onClick={() => setSelectedOrder(r)}>
          <Eye className="h-3.5 w-3.5" />
          Details
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">Order Management</h2>
          <p className="text-sm text-slate-500">
            Inspect customer orders and update order fulfillment statuses in PostgreSQL.
          </p>
        </div>
        <div className="w-56">
          <Select
            label="Filter by Status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            options={[
              { value: 'All', label: 'All Orders' },
              { value: 'Pending', label: 'Pending' },
              { value: 'Confirmed', label: 'Confirmed' },
              { value: 'Shipped', label: 'Shipped' },
              { value: 'Delivered', label: 'Delivered' },
              { value: 'Cancelled', label: 'Cancelled' },
            ]}
          />
        </div>
      </div>

      <Card>
        <DataTable
          columns={columns}
          data={orders || []}
          loading={loading}
          emptyTitle="No orders placed yet"
          emptyDescription="Orders created from the storefront will appear here in real time."
        />
      </Card>

      <OrderDetailModal
        order={selectedOrder}
        onClose={() => setSelectedOrder(null)}
        allowStatusChange
        onStatusChange={handleStatusChange}
        updating={updating}
      />
    </div>
  );
}
