import { formatCurrency, formatDateTime, getOrderStatusVariant, getPaymentStatusVariant } from '../../utils/formatters';
import { Badge } from './Badge';
import { Button } from './Button';
import { Modal } from './Modal';

export function OrderDetailModal({ order, onClose, allowStatusChange = false, onStatusChange, updating = false }) {
  if (!order) return null;

  const allowedStatuses = ['Pending', 'Confirmed', 'Shipped', 'Delivered', 'Cancelled'];

  return (
    <Modal
      isOpen={Boolean(order)}
      onClose={onClose}
      title={`Order ${order.id}`}
      subtitle={`Placed on ${formatDateTime(order.createdAt)}`}
      maxWidth="max-w-2xl"
      footer={
        <Button variant="outline" onClick={onClose}>
          Close
        </Button>
      }
    >
      <div className="space-y-5">
        {/* Status Badges */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 p-4">
          <div className="flex flex-wrap items-center gap-3">
            <div>
              <p className="text-xs text-slate-500">Order Status</p>
              <Badge variant={getOrderStatusVariant(order.orderStatus)} className="mt-1">
                {order.orderStatus}
              </Badge>
            </div>
            <div className="h-8 w-px bg-slate-200" />
            <div>
              <p className="text-xs text-slate-500">Payment Status</p>
              <Badge variant={getPaymentStatusVariant(order.paymentStatus)} className="mt-1">
                {order.paymentStatus}
              </Badge>
            </div>
          </div>
          <div className="text-right">
            <p className="text-xs text-slate-500">Total Amount</p>
            <p className="text-lg font-bold text-slate-900">{formatCurrency(order.totalAmount)}</p>
          </div>
        </div>

        {/* Customer & Shipping */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-slate-200 p-4 text-sm">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Customer</p>
            <p className="mt-1.5 font-semibold text-slate-900">{order.customerName}</p>
            <p className="text-slate-600">{order.customerEmail}</p>
            <p className="mt-1 text-xs text-slate-500">Payment: {order.paymentMethod}</p>
          </div>
          <div className="rounded-xl border border-slate-200 p-4 text-sm">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Delivery Address</p>
            <p className="mt-1.5 leading-relaxed text-slate-700">{order.shippingAddress}</p>
          </div>
        </div>

        {/* Line Items */}
        <div>
          <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
            Order Items
          </h4>
          <div className="overflow-hidden rounded-xl border border-slate-200">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-xs text-slate-500">
                <tr>
                  <th className="px-4 py-2.5 text-left font-medium">Product</th>
                  <th className="px-4 py-2.5 text-right font-medium">Unit Price</th>
                  <th className="px-4 py-2.5 text-right font-medium">Qty</th>
                  <th className="px-4 py-2.5 text-right font-medium">Subtotal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {order.items.map((item) => (
                  <tr key={`${order.id}-${item.productId}`}>
                    <td className="px-4 py-3 font-medium text-slate-900">{item.name}</td>
                    <td className="px-4 py-3 text-right text-slate-600">{formatCurrency(item.price)}</td>
                    <td className="px-4 py-3 text-right text-slate-600">{item.quantity}</td>
                    <td className="px-4 py-3 text-right font-semibold text-slate-900">
                      {formatCurrency(item.price * item.quantity)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Admin Demo Status Controls */}
        {allowStatusChange && onStatusChange && (
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Update Order Status
            </p>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {allowedStatuses.map((status) => (
                <Button
                  key={status}
                  size="sm"
                  variant={order.orderStatus === status ? 'navy' : 'outline'}
                  disabled={updating || order.orderStatus === status}
                  onClick={() => onStatusChange(order.id, status)}
                >
                  {status}
                </Button>
              ))}
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
