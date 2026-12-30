import { AlertTriangle, Wrench } from 'lucide-react';
import { getStockStatus } from '../../utils/formatters';
import { Badge } from '../common/Badge';
import { Button } from '../common/Button';
import { Card, CardBody, CardHeader } from '../common/Card';

export function LowStockAlertList({ items = [], onAdjust }) {
  return (
    <Card>
      <CardHeader
        title="Low Stock Alerts"
        subtitle="Products at or below minimum threshold"
        action={
          <Badge variant={items.length > 0 ? 'warning' : 'success'}>
            {items.length} Alert(s)
          </Badge>
        }
      />
      <CardBody className="divide-y divide-slate-100 p-0">
        {items.length === 0 ? (
          <p className="p-5 text-sm text-slate-500">All products have healthy inventory levels.</p>
        ) : (
          items.map((item) => {
            const status = getStockStatus(item.stock, item.minStockThreshold);
            return (
              <div
                key={item.productId || item.id}
                className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5"
              >
                <div className="flex items-start gap-3">
                  <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
                    <AlertTriangle className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{item.name}</p>
                    <p className="text-xs text-slate-500">
                      Current: <strong className="text-slate-800">{item.stock}</strong> · Min Threshold:{' '}
                      {item.minStockThreshold}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Badge variant={status.variant}>{status.label}</Badge>
                  {onAdjust && (
                    <Button size="sm" variant="outline" onClick={() => onAdjust(item)}>
                      <Wrench className="h-3.5 w-3.5" />
                      Restock
                    </Button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </CardBody>
    </Card>
  );
}
