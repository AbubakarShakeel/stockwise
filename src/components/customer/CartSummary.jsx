import { formatCurrency } from '../../utils/formatters';
import { Card, CardBody, CardHeader } from '../common/Card';

export function CartSummary({ summary, action }) {
  return (
    <Card>
      <CardHeader title="Order Summary" subtitle={`${summary.itemCount} item(s) selected`} />
      <CardBody className="space-y-3 text-sm">
        <div className="flex items-center justify-between text-slate-600">
          <span>Subtotal</span>
          <span className="font-medium text-slate-900">{formatCurrency(summary.subtotal)}</span>
        </div>
        <div className="flex items-center justify-between text-slate-600">
          <span>Estimated Shipping</span>
          <span className="font-medium text-slate-900">
            {summary.shipping === 0 ? 'Free' : formatCurrency(summary.shipping)}
          </span>
        </div>
        <div className="flex items-center justify-between text-slate-600">
          <span>Estimated Tax (5%)</span>
          <span className="font-medium text-slate-900">{formatCurrency(summary.tax)}</span>
        </div>
        <div className="border-t border-slate-200 pt-3">
          <div className="flex items-center justify-between text-base font-bold text-slate-900">
            <span>Total</span>
            <span>{formatCurrency(summary.total)}</span>
          </div>
        </div>
        {summary.shipping > 0 && (
          <p className="text-xs text-slate-500">
            Free shipping unlocked on orders over {formatCurrency(500)}.
          </p>
        )}
        {action && <div className="pt-2">{action}</div>}
      </CardBody>
    </Card>
  );
}
