import { BarChart3, CheckCircle2, DollarSign, ShoppingBag, XCircle } from 'lucide-react';
import { RevenueLineChart } from '../../components/charts/RevenueLineChart';
import { SalesBarChart } from '../../components/charts/SalesBarChart';
import { Badge } from '../../components/common/Badge';
import { Card, CardBody, CardHeader } from '../../components/common/Card';
import { DataTable } from '../../components/common/DataTable';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { KpiCard } from '../../components/dashboard/KpiCard';
import { useStore } from '../../context/StoreContext';
import { useAsyncData } from '../../hooks/useAsyncData';
import { stockwiseService } from '../../services/api/stockwiseService';
import { formatCurrency } from '../../utils/formatters';

export function AdminSalesReportsPage() {
  const { dataVersion } = useStore();
  const { data: report, loading } = useAsyncData(
    () => stockwiseService.getSalesReports(),
    [dataVersion]
  );

  if (loading || !report) {
    return <LoadingSpinner label="Generating sales reports..." />;
  }

  const { dailySales, monthlySales, bestSellers, summary } = report;

  const bestSellerCols = [
    {
      key: 'id',
      label: 'Product ID',
      render: (r) => <span className="font-mono font-semibold text-slate-900">{r.id}</span>,
    },
    { key: 'name', label: 'Product Name', render: (r) => <span className="font-medium text-slate-900">{r.name}</span> },
    { key: 'category', label: 'Category' },
    {
      key: 'price',
      label: 'Unit Price',
      render: (r) => formatCurrency(r.price),
    },
    {
      key: 'soldCount',
      label: 'Units Sold',
      render: (r) => <Badge variant="teal">{r.soldCount} sold</Badge>,
    },
    {
      key: 'estRevenue',
      label: 'Est. Product Revenue',
      render: (r) => <span className="font-semibold text-slate-900">{formatCurrency(r.price * r.soldCount)}</span>,
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-slate-900">Sales Reports</h2>
        <p className="text-sm text-slate-500">
          Daily and monthly revenue analytics, order statistics, and best-selling hardware.
        </p>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          title="Confirmed Revenue"
          value={formatCurrency(summary.totalRevenue)}
          subtitle="From paid orders in PostgreSQL"
          icon={DollarSign}
          tone="emerald"
        />
        <KpiCard
          title="Average Order Value"
          value={formatCurrency(summary.avgOrderValue)}
          subtitle="Per successful order"
          icon={BarChart3}
          tone="teal"
        />
        <KpiCard
          title="Paid Orders"
          value={summary.paidOrdersCount}
          subtitle={`${summary.totalOrders} total order records`}
          icon={CheckCircle2}
          tone="sky"
        />
        <KpiCard
          title="Cancelled / Failed"
          value={summary.cancelledOrdersCount}
          subtitle="Rolled-back or declined orders"
          icon={XCircle}
          tone="rose"
        />
      </div>

      {/* Monthly & Daily Charts */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Monthly Revenue Trend" subtitle="6-month sales trajectory" />
          <CardBody>
            <RevenueLineChart data={monthlySales} xKey="month" height={280} />
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Daily Order Volume" subtitle="Orders processed over the past 7 days" />
          <CardBody>
            <SalesBarChart data={dailySales} xKey="date" yKey="orders" label="Orders" height={280} />
          </CardBody>
        </Card>
      </div>

      <Card>
        <CardHeader title="Daily Revenue Breakdown" subtitle="Last 7 days revenue performance" />
        <CardBody>
          <SalesBarChart
            data={dailySales}
            xKey="date"
            yKey="revenue"
            label="Revenue ($)"
            height={250}
          />
        </CardBody>
      </Card>

      {/* Best Sellers Table */}
      <Card>
        <CardHeader
          title="Best-Selling Products"
          subtitle="Ranked by total units sold"
          action={<ShoppingBag className="h-4 w-4 text-teal-600" />}
        />
        <DataTable columns={bestSellerCols} data={bestSellers} />
      </Card>
    </div>
  );
}
