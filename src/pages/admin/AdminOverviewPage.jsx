import {
  AlertTriangle,
  Clock,
  DollarSign,
  Package,
  ShoppingCart,
  Users,
} from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { InventoryAdjustModal } from '../../components/admin/InventoryAdjustModal';
import { RevenueLineChart } from '../../components/charts/RevenueLineChart';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { Card, CardBody, CardHeader } from '../../components/common/Card';
import { DataTable } from '../../components/common/DataTable';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { KpiCard } from '../../components/dashboard/KpiCard';
import { LowStockAlertList } from '../../components/dashboard/LowStockAlertList';
import { useStore } from '../../context/StoreContext';
import { useAsyncData } from '../../hooks/useAsyncData';
import { stockwiseService } from '../../services/api/stockwiseService';
import {
  formatCurrency,
  formatDate,
  getOrderStatusVariant,
  getPaymentStatusVariant,
} from '../../utils/formatters';

export function AdminOverviewPage() {
  const { dataVersion, notifyDataChange, addToast } = useStore();
  const [adjustItem, setAdjustItem] = useState(null);
  const [savingAdjust, setSavingAdjust] = useState(false);

  const { data: overview, loading } = useAsyncData(async () => {
    const [products, orders, customers, reports] = await Promise.all([
      stockwiseService.getProducts(),
      stockwiseService.getOrders(),
      stockwiseService.getCustomers(),
      stockwiseService.getSalesReports(),
    ]);
    return { products, orders, customers, reports };
  }, [dataVersion]);

  const handleAdjustSubmit = async (payload) => {
    setSavingAdjust(true);
    try {
      await stockwiseService.updateInventory(payload);
      notifyDataChange();
      setAdjustItem(null);
      addToast({
        title: 'Inventory Updated',
        message: 'Stock updated and logged to Inventory Audit.',
        variant: 'success',
      });
    } catch (err) {
      addToast({ title: 'Update Failed', message: err.message, variant: 'error' });
    } finally {
      setSavingAdjust(false);
    }
  };

  if (loading || !overview) {
    return <LoadingSpinner label="Loading admin overview..." />;
  }

  const { products, orders, customers, reports } = overview;
  const lowStockProducts = products.filter((p) => p.stock <= p.minStockThreshold);
  const outOfStockCount = products.filter((p) => p.stock <= 0).length;
  const pendingOrdersCount = orders.filter((o) => o.orderStatus === 'Pending').length;
  const totalRevenue = orders
    .filter((o) => o.paymentStatus === 'Paid')
    .reduce((sum, o) => sum + o.totalAmount, 0);
  const totalUnitsInStock = products.reduce((sum, p) => sum + p.stock, 0);

  const recentOrdersCols = [
    {
      key: 'id',
      label: 'Order ID',
      render: (r) => <span className="font-mono font-semibold text-slate-900">{r.id}</span>,
    },
    { key: 'customerName', label: 'Customer' },
    {
      key: 'createdAt',
      label: 'Date',
      render: (r) => formatDate(r.createdAt),
    },
    {
      key: 'totalAmount',
      label: 'Total',
      render: (r) => <span className="font-semibold">{formatCurrency(r.totalAmount)}</span>,
    },
    {
      key: 'orderStatus',
      label: 'Status',
      render: (r) => <Badge variant={getOrderStatusVariant(r.orderStatus)}>{r.orderStatus}</Badge>,
    },
    {
      key: 'paymentStatus',
      label: 'Payment',
      render: (r) => <Badge variant={getPaymentStatusVariant(r.paymentStatus)}>{r.paymentStatus}</Badge>,
    },
  ];

  return (
    <div className="space-y-6">
      {/* 6 KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <KpiCard
          title="Total Products"
          value={products.length}
          subtitle={`${totalUnitsInStock} total units`}
          icon={Package}
          tone="navy"
        />
        <KpiCard
          title="Total Orders"
          value={orders.length}
          subtitle="Live customer orders"
          icon={ShoppingCart}
          tone="sky"
        />
        <KpiCard
          title="Total Customers"
          value={customers.length}
          subtitle="Registered accounts"
          icon={Users}
          tone="teal"
        />
        <KpiCard
          title="Total Revenue"
          value={formatCurrency(totalRevenue)}
          subtitle="Confirmed paid orders"
          icon={DollarSign}
          tone="emerald"
        />
        <KpiCard
          title="Low Stock Items"
          value={lowStockProducts.length}
          subtitle={`${outOfStockCount} out of stock`}
          icon={AlertTriangle}
          tone="amber"
        />
        <KpiCard
          title="Pending Orders"
          value={pendingOrdersCount}
          subtitle="Awaiting confirmation"
          icon={Clock}
          tone="rose"
        />
      </div>

      {/* Sales Overview Chart + Low Stock Alerts */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader
            title="Sales Overview (Last 7 Days)"
            subtitle="Daily revenue trend across storefront"
            action={
              <Link to="/admin/reports">
                <Button size="sm" variant="outline">
                  Full Reports
                </Button>
              </Link>
            }
          />
          <CardBody>
            <RevenueLineChart data={reports.dailySales} xKey="date" height={270} />
          </CardBody>
        </Card>

        <div className="lg:col-span-5">
          <LowStockAlertList
            items={lowStockProducts}
            onAdjust={(item) => setAdjustItem(item)}
          />
        </div>
      </div>

      {/* Recent Orders + Best-Selling & Inventory Summary */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader
            title="Recent Orders"
            subtitle="Latest customer checkout activity"
            action={
              <Link to="/admin/orders">
                <Button size="sm" variant="outline">
                  Manage Orders
                </Button>
              </Link>
            }
          />
          <DataTable
            columns={recentOrdersCols}
            data={orders.slice(0, 5)}
            emptyTitle="No orders placed yet"
            emptyDescription="When a customer buys a product, the order will appear here in real time."
          />
        </Card>

        <div className="space-y-6 lg:col-span-5">
          <Card>
            <CardHeader title="Best-Selling Products" subtitle="Top units sold across catalog" />
            <CardBody className="divide-y divide-slate-100 p-0">
              {reports.bestSellers.slice(0, 4).map((p) => (
                <div key={p.id} className="flex items-center justify-between px-5 py-3 text-sm">
                  <div className="min-w-0 pr-3">
                    <p className="truncate font-semibold text-slate-900">{p.name}</p>
                    <p className="text-xs text-slate-500">{p.category}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-bold text-slate-900">{p.soldCount} sold</p>
                    <p className="text-xs text-slate-500">{formatCurrency(p.price)}</p>
                  </div>
                </div>
              ))}
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Inventory Summary" subtitle="Stock health breakdown" />
            <CardBody className="grid grid-cols-3 gap-3 text-center">
              <div className="rounded-lg bg-emerald-50 p-3">
                <p className="text-xs font-medium text-emerald-700">Healthy</p>
                <p className="mt-1 text-xl font-bold text-emerald-900">
                  {products.filter((p) => p.stock > p.minStockThreshold).length}
                </p>
              </div>
              <div className="rounded-lg bg-amber-50 p-3">
                <p className="text-xs font-medium text-amber-700">Low Stock</p>
                <p className="mt-1 text-xl font-bold text-amber-900">
                  {products.filter((p) => p.stock > 0 && p.stock <= p.minStockThreshold).length}
                </p>
              </div>
              <div className="rounded-lg bg-rose-50 p-3">
                <p className="text-xs font-medium text-rose-700">Out of Stock</p>
                <p className="mt-1 text-xl font-bold text-rose-900">{outOfStockCount}</p>
              </div>
            </CardBody>
          </Card>
        </div>
      </div>

      <InventoryAdjustModal
        isOpen={Boolean(adjustItem)}
        onClose={() => setAdjustItem(null)}
        item={adjustItem}
        onSubmit={handleAdjustSubmit}
        loading={savingAdjust}
      />
    </div>
  );
}
