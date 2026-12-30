import { Database, Layers, Lock, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '../../components/common/Button';
import { Card, CardBody } from '../../components/common/Card';

export function AboutPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <span className="inline-flex items-center rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-700">
          University ADBMS Project
        </span>
        <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
          STOCKWISE: Smart E-Commerce Inventory &amp; Order System
        </h1>
        <p className="mt-4 text-base leading-relaxed text-slate-600">
          STOCKWISE is designed around a core database systems challenge:{' '}
          <strong className="text-slate-900">
            preventing overselling under concurrent checkout workloads using PostgreSQL
          </strong>
          . When multiple customers attempt to purchase the final unit of a product at the exact
          same millisecond, naive read-then-write application logic can produce negative inventory
          and unfulfillable orders.
        </p>

        <div className="mt-8 grid gap-5 sm:grid-cols-2">
          <Card>
            <CardBody>
              <Lock className="h-6 w-6 text-teal-600" />
              <h3 className="mt-3 text-base font-semibold text-slate-900">
                Concurrency-Safe Checkout Architecture
              </h3>
              <p className="mt-1.5 text-sm text-slate-600">
                Structured to compare Optimistic Concurrency Control, Pessimistic Row-Level Locking
                (<code className="rounded bg-slate-100 px-1 py-0.5 text-xs">SELECT ... FOR UPDATE</code>),
                Read Committed, and Serializable isolation in PostgreSQL.
              </p>
            </CardBody>
          </Card>

          <Card>
            <CardBody>
              <Database className="h-6 w-6 text-sky-600" />
              <h3 className="mt-3 text-base font-semibold text-slate-900">
                Complete Inventory Auditability
              </h3>
              <p className="mt-1.5 text-sm text-slate-600">
                Every customer checkout, supplier restock, and manual stock correction records a
                traceable before-and-after inventory audit entry.
              </p>
            </CardBody>
          </Card>

          <Card>
            <CardBody>
              <Layers className="h-6 w-6 text-teal-600" />
              <h3 className="mt-3 text-base font-semibold text-slate-900">
                Node.js, Express &amp; PostgreSQL Backend
              </h3>
              <p className="mt-1.5 text-sm text-slate-600">
                Connected through a clean REST API adapter to PostgreSQL tables for users,
                products, stock levels, orders, payments, and inventory audit logs.
              </p>
            </CardBody>
          </Card>

          <Card>
            <CardBody>
              <ShieldCheck className="h-6 w-6 text-sky-600" />
              <h3 className="mt-3 text-base font-semibold text-slate-900">
                ACID Transaction Integrity
              </h3>
              <p className="mt-1.5 text-sm text-slate-600">
                Checkouts, stock adjustments, and concurrent order tests execute inside PostgreSQL
                transactions with automatic rollback protection on failure.
              </p>
            </CardBody>
          </Card>
        </div>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link to="/shop">
            <Button>Explore Storefront</Button>
          </Link>
          <Link to="/admin/concurrency">
            <Button variant="outline">Open Concurrency Control</Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
