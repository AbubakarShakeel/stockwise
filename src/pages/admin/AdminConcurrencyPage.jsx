import {
  Activity,
  ArrowRight,
  CheckCircle2,
  Database,
  GitBranch,
  Layers,
  Lock,
  Play,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  XCircle,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Alert } from '../../components/common/Alert';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { Card, CardBody, CardHeader } from '../../components/common/Card';
import { Input } from '../../components/common/Input';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { Select } from '../../components/common/Select';
import { useStore } from '../../context/StoreContext';
import { useAsyncData } from '../../hooks/useAsyncData';
import { stockwiseService } from '../../services/api/stockwiseService';

const CONCURRENCY_STRATEGIES = [
  {
    id: 'optimistic',
    title: 'Optimistic Concurrency Control',
    badge: 'Version Column / CAS',
    icon: GitBranch,
    color: 'text-sky-600 bg-sky-50',
    summary:
      'Allows transactions to read inventory without locking, then verifies a version number or stock check at UPDATE time.',
    detail:
      'If Customer A commits first, the row version changes; Customer B detects a conflict (0 rows updated) and is rejected or retried safely.',
  },
  {
    id: 'pessimistic',
    title: 'Pessimistic Row-Level Locking',
    badge: 'SELECT ... FOR UPDATE',
    icon: Lock,
    color: 'text-teal-600 bg-teal-50',
    summary:
      'Locks the target product row immediately when Transaction A reads it, forcing Transaction B to wait until A commits or rolls back.',
    detail:
      'Eliminates overselling under high contention on final-unit inventory, at the cost of brief row lock waiting.',
  },
  {
    id: 'read_committed',
    title: 'Read Committed',
    badge: 'PostgreSQL Default',
    icon: Layers,
    color: 'text-amber-600 bg-amber-50',
    summary:
      'Each SQL statement sees data committed before that statement began, rather than a frozen transaction-wide snapshot.',
    detail:
      'Requires atomic conditional updates (WHERE stock >= qty) or explicit FOR UPDATE locks; naive SELECT-then-UPDATE can still race.',
  },
  {
    id: 'serializable',
    title: 'Serializable Isolation',
    badge: 'Strictest ACID Level',
    icon: ShieldCheck,
    color: 'text-emerald-600 bg-emerald-50',
    summary:
      'Executes concurrent transactions so the outcome matches a strict serial order using Serializable Snapshot Isolation (SSI).',
    detail:
      'PostgreSQL automatically detects read-write conflicts and aborts conflicting transactions with SQLSTATE 40001 for safe retry.',
  },
];

export function AdminConcurrencyPage() {
  const { dataVersion, notifyDataChange, addToast } = useStore();
  const { data: products, loading } = useAsyncData(
    () => stockwiseService.getProducts(),
    [dataVersion]
  );

  const [selectedProductId, setSelectedProductId] = useState('PROD-101');
  const [qtyA, setQtyA] = useState(1);
  const [qtyB, setQtyB] = useState(1);
  const [strategy, setStrategy] = useState('pessimistic');
  const [persistToDatabase, setPersistToDatabase] = useState(false);

  const [simulating, setSimulating] = useState(false);
  const [result, setResult] = useState(null);

  const [concurrentUsers, setConcurrentUsers] = useState(20);
  const [testStock, setTestStock] = useState(5);
  const [maxOptimisticRetries, setMaxOptimisticRetries] = useState(2);
  const [benchmarking, setBenchmarking] = useState(false);
  const [benchmarkReport, setBenchmarkReport] = useState(null);

  useEffect(() => {
    if (products && products.length > 0 && !products.some((p) => p.id === selectedProductId)) {
      const lowItem = products.find((p) => p.stock === 1) || products[0];
      setSelectedProductId(lowItem.id);
    }
  }, [products, selectedProductId]);

  const selectedProduct = (products || []).find((p) => p.id === selectedProductId);

  const handleSimulate = async () => {
    if (!selectedProduct) return;
    setSimulating(true);
    try {
      const sim = await stockwiseService.simulateConcurrentCheckout({
        productId: selectedProduct.id,
        qtyA: Number(qtyA) || 1,
        qtyB: Number(qtyB) || 1,
        strategy,
        persistToDatabase,
      });
      setResult(sim);
      if (persistToDatabase) {
        notifyDataChange();
      }
      addToast({
        title: 'Concurrency Simulation Completed',
        message: `Successful: ${sim.successfulOrders}, Rejected: ${sim.rejectedOrders}, Final Stock: ${sim.finalStock}`,
        variant: 'info',
      });
    } catch (err) {
      addToast({ title: 'Simulation Error', message: err.message, variant: 'error' });
    } finally {
      setSimulating(false);
    }
  };

  const handleReset = () => {
    setResult(null);
    setQtyA(1);
    setQtyB(1);
  };

  const handleRunBenchmark = async () => {
    if (!selectedProduct) return;
    setBenchmarking(true);
    try {
      const report = await stockwiseService.runConcurrencyBenchmark({
        productId: selectedProduct.id,
        concurrentUsers: Number(concurrentUsers) || 20,
        qtyPerUser: 1,
        testStock: Number(testStock) || 5,
        maxOptimisticRetries: Number(maxOptimisticRetries) || 0,
      });
      setBenchmarkReport(report);
      addToast({
        title: '4-Strategy Benchmark Complete',
        message: `Executed ${report.concurrentUsers} concurrent PostgreSQL transactions across all 4 strategies.`,
        variant: 'success',
      });
    } catch (err) {
      addToast({ title: 'Benchmark Error', message: err.message, variant: 'error' });
    } finally {
      setBenchmarking(false);
    }
  };

  if (loading) {
    return <LoadingSpinner label="Loading concurrency simulator..." />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Badge variant="info">ADBMS Research Core Module</Badge>
            <Badge variant="success">Live PostgreSQL Transactions</Badge>
          </div>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
            Concurrent Checkout Execution
          </h2>
          <p className="mt-1 max-w-3xl text-sm text-slate-600">
            Execute two parallel PostgreSQL transactions (Customer A and Customer B) against live
            inventory to verify overselling prevention under the chosen concurrency strategy.
          </p>
        </div>
      </div>

      <Alert variant="info" title="Live PostgreSQL Concurrency Execution">
        Clicking &ldquo;Run Concurrent Checkout&rdquo; executes two real parallel database clients
        via <code className="font-mono">POST /api/concurrency/simulate</code> against your{' '}
        <code className="font-mono">products</code> table in PostgreSQL.
      </Alert>

      {/* Interactive Simulator Controls */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader
            title="Simulation Setup"
            subtitle="Configure competing checkout requests"
          />
          <CardBody className="space-y-4">
            <Select
              label="1. Select Product"
              value={selectedProductId}
              onChange={(e) => {
                setSelectedProductId(e.target.value);
                setResult(null);
              }}
              options={(products || []).map((p) => ({
                value: p.id,
                label: `${p.name} (Stock: ${p.stock})`,
              }))}
            />

            {/* Current Inventory Readout */}
            {selectedProduct && (
              <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 p-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Current Inventory Quantity
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">{selectedProduct.id} · {selectedProduct.sku}</p>
                </div>
                <div className="text-right">
                  <span
                    className={`text-3xl font-extrabold ${
                      selectedProduct.stock <= 1 ? 'text-amber-600' : 'text-slate-900'
                    }`}
                  >
                    {selectedProduct.stock}
                  </span>
                  <span className="ml-1 text-xs text-slate-500">unit(s)</span>
                </div>
              </div>
            )}

            <Select
              label="Target Concurrency Strategy (For Future Backend)"
              value={strategy}
              onChange={(e) => setStrategy(e.target.value)}
              options={[
                { value: 'pessimistic', label: 'Pessimistic Row-Level Locking (FOR UPDATE)' },
                { value: 'optimistic', label: 'Optimistic Concurrency Control (Version)' },
                { value: 'serializable', label: 'Serializable Isolation' },
                { value: 'read_committed', label: 'Read Committed + Atomic Guard' },
              ]}
            />

            <div className="grid grid-cols-2 gap-3">
              <Input
                label="Customer A Qty"
                type="number"
                min="1"
                max="20"
                value={qtyA}
                onChange={(e) => setQtyA(e.target.value)}
              />
              <Input
                label="Customer B Qty"
                type="number"
                min="1"
                max="20"
                value={qtyB}
                onChange={(e) => setQtyB(e.target.value)}
              />
            </div>

            <label className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs text-slate-700">
              <input
                type="checkbox"
                checked={persistToDatabase}
                onChange={(e) => setPersistToDatabase(e.target.checked)}
                className="accent-teal-600"
              />
              <span>
                Keep deducted stock in PostgreSQL &amp; write an Audit Log entry (uncheck to restore stock after test)
              </span>
            </label>

            <div className="flex flex-wrap gap-2 pt-2">
              <Button
                size="lg"
                className="flex-1"
                onClick={handleSimulate}
                loading={simulating}
                disabled={!selectedProduct}
              >
                <Play className="h-4 w-4" />
                Run Concurrent Checkout
              </Button>
              {result && (
                <Button size="lg" variant="outline" onClick={handleReset}>
                  <RotateCcw className="h-4 w-4" />
                </Button>
              )}
            </div>
          </CardBody>
        </Card>

        {/* Transaction Flow Visualization & Outcome */}
        <Card className="lg:col-span-7">
          <CardHeader
            title="Concurrent Transaction Flow &amp; Outcome"
            subtitle={
              result
                ? `Executed on PostgreSQL under ${result.strategy.replace('_', ' ').toUpperCase()}`
                : 'Click "Run Concurrent Checkout" to execute two parallel transactions'
            }
          />
          <CardBody className="space-y-6">
            {/* Step 1: Competing Requests */}
            <div className="grid gap-4 sm:grid-cols-2">
              {/* Transaction A */}
              <div
                className={`rounded-xl border p-4 transition ${
                  result?.transactionA.status === 'Successful'
                    ? 'border-emerald-300 bg-emerald-50/60'
                    : result?.transactionA.status === 'Rejected'
                      ? 'border-rose-300 bg-rose-50/60'
                      : 'border-slate-200 bg-white'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <UserCheck className="h-4 w-4 text-slate-700" />
                    <span className="text-sm font-bold text-slate-900">Transaction A</span>
                  </div>
                  {result ? (
                    <Badge
                      variant={
                        result.transactionA.status === 'Successful' ? 'success' : 'danger'
                      }
                    >
                      {result.transactionA.status === 'Successful' ? (
                        <CheckCircle2 className="h-3 w-3" />
                      ) : (
                        <XCircle className="h-3 w-3" />
                      )}
                      {result.transactionA.status}
                    </Badge>
                  ) : (
                    <Badge variant="neutral">Ready</Badge>
                  )}
                </div>

                <p className="mt-2 text-xs text-slate-600">
                  Customer A requests <strong>{qtyA}</strong> unit(s) of{' '}
                  <span className="font-medium">{selectedProduct?.name}</span>
                </p>

                <div className="mt-3 flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
                  <span>BEGIN</span>
                  <ArrowRight className="h-3 w-3" />
                  <span>LOCK / CHECK</span>
                  <ArrowRight className="h-3 w-3" />
                  <span className="font-semibold text-slate-800">
                    {result
                      ? result.transactionA.status === 'Successful'
                        ? 'COMMIT'
                        : 'ROLLBACK'
                      : 'PENDING'}
                  </span>
                </div>

                {result && (
                  <div className="mt-3 space-y-1.5">
                    <p className="rounded-lg bg-white/80 p-2.5 text-xs leading-relaxed text-slate-700 border border-slate-200/70">
                      {result.transactionA.reason}
                    </p>
                    <p className="text-[11px] font-mono text-slate-500">
                      Latency: {result.transactionA.latencyMs ?? '—'} ms · Retries: {result.transactionA.retries ?? 0}
                    </p>
                  </div>
                )}
              </div>

              {/* Transaction B */}
              <div
                className={`rounded-xl border p-4 transition ${
                  result?.transactionB.status === 'Successful'
                    ? 'border-emerald-300 bg-emerald-50/60'
                    : result?.transactionB.status === 'Rejected'
                      ? 'border-rose-300 bg-rose-50/60'
                      : 'border-slate-200 bg-white'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <UserCheck className="h-4 w-4 text-slate-700" />
                    <span className="text-sm font-bold text-slate-900">Transaction B</span>
                  </div>
                  {result ? (
                    <Badge
                      variant={
                        result.transactionB.status === 'Successful' ? 'success' : 'danger'
                      }
                    >
                      {result.transactionB.status === 'Successful' ? (
                        <CheckCircle2 className="h-3 w-3" />
                      ) : (
                        <XCircle className="h-3 w-3" />
                      )}
                      {result.transactionB.status}
                    </Badge>
                  ) : (
                    <Badge variant="neutral">Ready</Badge>
                  )}
                </div>

                <p className="mt-2 text-xs text-slate-600">
                  Customer B requests <strong>{qtyB}</strong> unit(s) of{' '}
                  <span className="font-medium">{selectedProduct?.name}</span>
                </p>

                <div className="mt-3 flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
                  <span>BEGIN</span>
                  <ArrowRight className="h-3 w-3" />
                  <span>LOCK / CHECK</span>
                  <ArrowRight className="h-3 w-3" />
                  <span className="font-semibold text-slate-800">
                    {result
                      ? result.transactionB.status === 'Successful'
                        ? 'COMMIT'
                        : 'ROLLBACK'
                      : 'PENDING'}
                  </span>
                </div>

                {result && (
                  <div className="mt-3 space-y-1.5">
                    <p className="rounded-lg bg-white/80 p-2.5 text-xs leading-relaxed text-slate-700 border border-slate-200/70">
                      {result.transactionB.reason}
                    </p>
                    <p className="text-[11px] font-mono text-slate-500">
                      Latency: {result.transactionB.latencyMs ?? '—'} ms · Retries: {result.transactionB.retries ?? 0}
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Step 2: Summary Metrics */}
            <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-4">
              <div>
                <p className="text-xs text-slate-500">Initial Stock</p>
                <p className="mt-1 text-2xl font-bold text-slate-900">
                  {result ? result.initialStock : selectedProduct?.stock ?? 0}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Final Stock</p>
                <p className="mt-1 text-2xl font-bold text-teal-700">
                  {result ? result.finalStock : '—'}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Successful Orders</p>
                <p className="mt-1 text-2xl font-bold text-emerald-600">
                  {result ? result.successfulOrders : '—'}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Rejected Orders</p>
                <p className="mt-1 text-2xl font-bold text-rose-600">
                  {result ? result.rejectedOrders : '—'}
                </p>
              </div>
            </div>

            {!result && (
              <div className="flex items-center gap-2.5 rounded-xl border border-dashed border-slate-300 bg-white p-4 text-xs text-slate-500">
                <Activity className="h-4 w-4 shrink-0 text-teal-600" />
                <span>
                  Tip: Select <strong>ProBook Ultra 15 Laptop</strong> (stock = 1) and keep both
                  Customer A and Customer B at <strong>1 unit</strong> to demonstrate the classic
                  final-item race prevention scenario.
                </span>
              </div>
            )}

            {result && (
              <div className="flex items-center gap-2 text-xs text-slate-600">
                <ShieldAlert className="h-4 w-4 shrink-0 text-teal-600" />
                <span>
                  Overselling Prevented: Final inventory remained non-negative ({result.finalStock} unit(s)).
                </span>
              </div>
            )}
          </CardBody>
        </Card>
      </div>

      {/* Multi-Worker Concurrency & Isolation Comparison */}
      <Card>
        <CardHeader
          title="Multi-Worker Concurrency &amp; Isolation Comparison"
          subtitle="Runs all 4 PostgreSQL strategies against identical contention and restores original stock afterwards"
          action={
            <Button onClick={handleRunBenchmark} loading={benchmarking} disabled={!selectedProduct}>
              <Play className="h-4 w-4" />
              Run 4-Strategy Benchmark
            </Button>
          }
        />
        <CardBody className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-3">
            <Input
              label="Concurrent Workers (N)"
              type="number"
              min="2"
              max="100"
              value={concurrentUsers}
              onChange={(e) => setConcurrentUsers(e.target.value)}
              helperText="Simultaneous checkout connections (2–100)"
            />
            <Input
              label="Test Starting Stock"
              type="number"
              min="1"
              max="50"
              value={testStock}
              onChange={(e) => setTestStock(e.target.value)}
              helperText="Units available during each strategy test"
            />
            <Input
              label="Optimistic Max Retries"
              type="number"
              min="0"
              max="5"
              value={maxOptimisticRetries}
              onChange={(e) => setMaxOptimisticRetries(e.target.value)}
              helperText="Retries allowed on version conflict"
            />
          </div>

          {benchmarkReport ? (
            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="min-w-full divide-y divide-slate-200 text-left text-xs sm:text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Strategy</th>
                    <th className="px-4 py-3">Isolation Level</th>
                    <th className="px-4 py-3 text-right">Committed</th>
                    <th className="px-4 py-3 text-right">Out of Stock</th>
                    <th className="px-4 py-3 text-right">Conflicts / 40001</th>
                    <th className="px-4 py-3 text-right">Retries</th>
                    <th className="px-4 py-3 text-right">Final Stock</th>
                    <th className="px-4 py-3 text-right">Avg (ms)</th>
                    <th className="px-4 py-3 text-right">P95 (ms)</th>
                    <th className="px-4 py-3 text-right">Throughput</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {benchmarkReport.results.map((row) => (
                    <tr key={row.strategy}>
                      <td className="px-4 py-3 font-semibold text-slate-900">{row.label}</td>
                      <td className="px-4 py-3 font-mono text-xs text-slate-600">
                        {row.isolationLevel}
                      </td>
                      <td className="px-4 py-3 text-right font-bold text-emerald-700">
                        {row.committedOrders}
                      </td>
                      <td className="px-4 py-3 text-right text-slate-600">
                        {row.rejectedOutOfStock}
                      </td>
                      <td className="px-4 py-3 text-right font-medium text-amber-700">
                        {row.conflicts}
                      </td>
                      <td className="px-4 py-3 text-right text-slate-600">{row.retries}</td>
                      <td className="px-4 py-3 text-right">
                        <Badge variant={row.oversold ? 'danger' : 'success'}>
                          {row.finalStock} {row.oversold ? '(Oversold!)' : '(Safe)'}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-slate-700">
                        {row.avgLatencyMs}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-slate-700">
                        {row.p95LatencyMs}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-teal-700">
                        {row.throughputPerSec} tx/s
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 text-xs text-slate-600">
              Click <strong>Run 4-Strategy Benchmark</strong> to compare Pessimistic Locking,
              Optimistic Concurrency Control, Read Committed, and Serializable isolation on{' '}
              <strong>{selectedProduct?.name}</strong>.
            </div>
          )}
        </CardBody>
      </Card>

      {/* Database Concurrency Strategy Section */}
      <section className="pt-4">
        <div className="mb-4 flex items-center gap-2">
          <Database className="h-5 w-5 text-teal-600" />
          <div>
            <h3 className="text-xl font-bold tracking-tight text-slate-900">
              Database Concurrency Strategy
            </h3>
            <p className="text-xs text-slate-500">
              Core PostgreSQL concurrency &amp; isolation strategies executed above.
            </p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {CONCURRENCY_STRATEGIES.map((item) => {
            const Icon = item.icon;
            const isSelected = strategy === item.id;
            return (
              <Card
                key={item.id}
                className={`transition-all ${
                  isSelected ? 'border-teal-500 ring-2 ring-teal-500/20' : ''
                }`}
              >
                <CardBody className="flex h-full flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${item.color}`}>
                        <Icon className="h-5 w-5" />
                      </div>
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-600">
                        {item.badge}
                      </span>
                    </div>
                    <h4 className="mt-4 text-base font-bold text-slate-900">{item.title}</h4>
                    <p className="mt-2 text-xs leading-relaxed text-slate-600">{item.summary}</p>
                  </div>
                  <p className="mt-4 border-t border-slate-100 pt-3 text-xs leading-relaxed text-slate-500">
                    {item.detail}
                  </p>
                </CardBody>
              </Card>
            );
          })}
        </div>
      </section>
    </div>
  );
}
