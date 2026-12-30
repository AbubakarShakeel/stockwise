import { ClipboardList, Eye } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { Card } from '../../components/common/Card';
import { DataTable } from '../../components/common/DataTable';
import { EmptyState } from '../../components/common/EmptyState';
import { OrderDetailModal } from '../../components/common/OrderDetailModal';
import { useAuth } from '../../context/AuthContext';
import { useStore } from '../../context/StoreContext';
import { useAsyncData } from '../../hooks/useAsyncData';
import { stockwiseService } from '../../services/api/stockwiseService';
import {
  formatCurrency,
  formatDateTime,
  getOrderStatusVariant,
  getPaymentStatusVariant,
} from '../../utils/formatters';

export function OrderHistoryPage() {
  const { user } = useAuth();
  const { dataVersion } = useStore();
  const [selectedOrder, setSelectedOrder] = useState(null);

  const { data: orders, loading } = useAsyncData(
    () => stockwiseService.getOrders(),
    [user?.id, dataVersion]
  );

  const columns = [
    {
      key: 'id',
      label: 'Order ID',
      render: (row) => <span className="font-mono font-semibold text-slate-900">{row.id}</span>,
    },
    {
      key: 'createdAt',
      label: 'Order Date',
      render: (row) => <span className="text-slate-600">{formatDateTime(row.createdAt)}</span>,
    },
    {
      key: 'items',
      label: 'Items',
      render: (row) => (
        <span className="text-slate-600">
          {row.items.reduce((sum, i) => sum + i.quantity, 0)} item(s)
        </span>
      ),
    },
    {
      key: 'totalAmount',
      label: 'Total Amount',
      render: (row) => <span className="font-semibold text-slate-900">{formatCurrency(row.totalAmount)}</span>,
    },
    {
      key: 'orderStatus',
      label: 'Order Status',
      render: (row) => <Badge variant={getOrderStatusVariant(row.orderStatus)}>{row.orderStatus}</Badge>,
    },
    {
      key: 'paymentStatus',
      label: 'Payment Status',
      render: (row) => <Badge variant={getPaymentStatusVariant(row.paymentStatus)}>{row.paymentStatus}</Badge>,
    },
    {
      key: 'actions',
      label: 'Details',
      render: (row) => (
        <Button size="sm" variant="outline" onClick={() => setSelectedOrder(row)}>
          <Eye className="h-3.5 w-3.5" />
          View Order
        </Button>
      ),
    },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">Order History</h1>
          <p className="mt-1 text-sm text-slate-500">
            Showing orders for <strong className="text-slate-800">{user?.name}</strong>.
          </p>
        </div>
        <Link to="/shop">
          <Button variant="outline">Continue Shopping</Button>
        </Link>
      </div>

      <div className="mt-8">
        {!loading && (!orders || orders.length === 0) ? (
          <EmptyState
            icon={ClipboardList}
            title="No orders placed yet"
            description="Complete a checkout to see your orders and payment status here."
            action={
              <Link to="/shop">
                <Button>Start Shopping</Button>
              </Link>
            }
          />
        ) : (
          <Card>
            <DataTable columns={columns} data={orders || []} loading={loading} />
          </Card>
        )}
      </div>

      <OrderDetailModal order={selectedOrder} onClose={() => setSelectedOrder(null)} />
    </div>
  );
}
