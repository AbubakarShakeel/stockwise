import { CheckCircle2, CreditCard, Lock, ShieldCheck, XCircle } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { Card, CardBody, CardHeader } from '../../components/common/Card';
import { EmptyState } from '../../components/common/EmptyState';
import { Input } from '../../components/common/Input';
import { CartSummary } from '../../components/customer/CartSummary';
import { useAuth } from '../../context/AuthContext';
import { useStore } from '../../context/StoreContext';
import { stockwiseService } from '../../services/api/stockwiseService';
import { formatCurrency, getOrderStatusVariant, getPaymentStatusVariant } from '../../utils/formatters';

export function CheckoutPage() {
  const { user } = useAuth();
  const { cart, clearCart, addToast, notifyDataChange } = useStore();
  const location = useLocation();
  const directItem = location.state?.directItem || null;

  const activeItems = useMemo(
    () => (directItem ? [directItem] : cart),
    [directItem, cart]
  );

  const activeSummary = useMemo(() => {
    const itemCount = activeItems.reduce((sum, item) => sum + item.quantity, 0);
    const subtotal = activeItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const shipping = subtotal > 0 && subtotal < 500 ? 15 : 0;
    const tax = subtotal * 0.05;
    const total = subtotal + shipping + tax;
    return { itemCount, subtotal, shipping, tax, total };
  }, [activeItems]);

  const [form, setForm] = useState({
    customerName: user?.name || '',
    customerEmail: user?.email || '',
    phone: user?.phone || '',
    address: user?.address || '',
    city: 'Islamabad',
    postalCode: '44000',
    deliveryNotes: '',
    paymentMethod: 'Credit / Debit Card',
    simulatedPaymentOutcome: 'success',
  });

  useEffect(() => {
    if (user) {
      setForm((prev) => ({
        ...prev,
        customerName: prev.customerName || user.name || '',
        customerEmail: prev.customerEmail || user.email || '',
        phone: prev.phone || user.phone || '',
        address: prev.address || user.address || '',
      }));
    }
  }, [user]);

  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [checkoutResult, setCheckoutResult] = useState(null);

  const validate = () => {
    const nextErrors = {};
    if (!form.customerName.trim()) nextErrors.customerName = 'Customer name is required.';
    if (!form.customerEmail.trim() || !form.customerEmail.includes('@')) {
      nextErrors.customerEmail = 'Valid email address is required.';
    }
    if (!form.address.trim()) nextErrors.address = 'Delivery street address is required.';
    if (!form.city.trim()) nextErrors.city = 'City is required.';
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    try {
      const payload = {
        customerName: form.customerName.trim(),
        customerEmail: form.customerEmail.trim(),
        shippingAddress: `${form.address.trim()}, ${form.city.trim()} ${form.postalCode.trim()}`,
        paymentMethod: form.paymentMethod,
        simulatedPaymentOutcome: form.simulatedPaymentOutcome,
        totalAmount: Number(activeSummary.total.toFixed(2)),
        items: activeItems.map((item) => ({
          productId: item.productId,
          name: item.name,
          price: item.price,
          quantity: item.quantity,
        })),
      };

      const result = await stockwiseService.createOrder(payload);
      setCheckoutResult(result);
      notifyDataChange();

      if (result.success) {
        if (!directItem) {
          clearCart();
        }
        addToast({
          title: 'Order Confirmed',
          message: `Order ${result.order.id} saved to PostgreSQL.`,
          variant: 'success',
        });
      } else {
        addToast({
          title: 'Payment Declined',
          message: `Order ${result.order.id} marked Cancelled. Stock was not deducted.`,
          variant: 'error',
        });
      }
    } catch (err) {
      addToast({
        title: 'Checkout Rejected',
        message: err.message || 'Unable to process checkout.',
        variant: 'error',
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (checkoutResult) {
    const { success, order, payment, message } = checkoutResult;
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
        <Card>
          <CardBody className="p-8">
            <div className="flex flex-col items-center text-center">
              {success ? (
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                  <CheckCircle2 className="h-8 w-8" />
                </div>
              ) : (
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-rose-50 text-rose-600">
                  <XCircle className="h-8 w-8" />
                </div>
              )}

              <h1 className="mt-4 text-2xl font-bold text-slate-900">
                {success ? 'Order Confirmed' : 'Payment Declined'}
              </h1>
              <p className="mt-1.5 max-w-md text-sm text-slate-600">{message}</p>
            </div>

            <div className="mt-6 grid gap-4 rounded-xl border border-slate-200 bg-slate-50 p-5 sm:grid-cols-4">
              <div>
                <p className="text-xs text-slate-500">Order ID</p>
                <p className="mt-1 font-mono text-sm font-bold text-slate-900">{order.id}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Order Status</p>
                <Badge variant={getOrderStatusVariant(order.orderStatus)} className="mt-1">
                  {order.orderStatus}
                </Badge>
              </div>
              <div>
                <p className="text-xs text-slate-500">Payment Status</p>
                <Badge variant={getPaymentStatusVariant(order.paymentStatus)} className="mt-1">
                  {order.paymentStatus}
                </Badge>
              </div>
              <div>
                <p className="text-xs text-slate-500">Total Amount</p>
                <p className="mt-1 text-sm font-bold text-slate-900">
                  {formatCurrency(order.totalAmount)}
                </p>
              </div>
            </div>

            <div className="mt-4 rounded-xl border border-slate-200 p-4 text-xs text-slate-600">
              <p>
                <span className="font-semibold text-slate-800">Transaction Reference:</span>{' '}
                <span className="font-mono">{payment.reference}</span>
              </p>
              <p className="mt-1">
                <span className="font-semibold text-slate-800">Inventory Audit:</span>{' '}
                {success
                  ? 'Stock deduction and audit log committed inside PostgreSQL.'
                  : 'Because payment was declined, no inventory quantities were deducted.'}
              </p>
            </div>

            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link to="/orders">
                <Button>View Order History</Button>
              </Link>
              <Link to="/shop">
                <Button variant="outline">Back to Shop</Button>
              </Link>
              {!success && (
                <Button variant="navy" onClick={() => setCheckoutResult(null)}>
                  Retry Checkout
                </Button>
              )}
            </div>
          </CardBody>
        </Card>
      </div>
    );
  }

  if (activeItems.length === 0) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:px-8">
        <EmptyState
          title="No items to checkout"
          description="Add products to your cart before proceeding to checkout."
          action={
            <Link to="/shop">
              <Button>Browse Products</Button>
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="border-b border-slate-200 pb-6">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">Checkout</h1>
        <p className="mt-1 text-sm text-slate-500">
          Complete customer &amp; delivery details to submit your order.
        </p>
      </div>

      <form onSubmit={handlePlaceOrder} className="mt-8 grid gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          {/* Customer Information */}
          <Card>
            <CardHeader title="1. Customer Information" subtitle="Used to associate order & audit trail" />
            <CardBody className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Full Name"
                value={form.customerName}
                onChange={(e) => setForm({ ...form, customerName: e.target.value })}
                error={errors.customerName}
              />
              <Input
                label="Email Address"
                type="email"
                value={form.customerEmail}
                onChange={(e) => setForm({ ...form, customerEmail: e.target.value })}
                error={errors.customerEmail}
              />
              <Input
                label="Phone Number"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
            </CardBody>
          </Card>

          {/* Delivery Information */}
          <Card>
            <CardHeader title="2. Delivery Information" subtitle="Shipping destination for this order" />
            <CardBody className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Input
                  label="Street Address"
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  error={errors.address}
                />
              </div>
              <Input
                label="City"
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                error={errors.city}
              />
              <Input
                label="Postal Code"
                value={form.postalCode}
                onChange={(e) => setForm({ ...form, postalCode: e.target.value })}
              />
              <div className="sm:col-span-2">
                <Input
                  label="Delivery Notes (Optional)"
                  placeholder="Leave at front desk, call on arrival..."
                  value={form.deliveryNotes}
                  onChange={(e) => setForm({ ...form, deliveryNotes: e.target.value })}
                />
              </div>
            </CardBody>
          </Card>

          {/* Payment Method & Authorization */}
          <Card>
            <CardHeader
              title="3. Payment Selection"
              subtitle="Choose payment method and authorization mode"
            />
            <CardBody className="space-y-5">
              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Payment Method
                </p>
                <div className="grid gap-3 sm:grid-cols-3">
                  {['Credit / Debit Card', 'Digital Wallet', 'Bank Transfer'].map((method) => (
                    <button
                      key={method}
                      type="button"
                      onClick={() => setForm({ ...form, paymentMethod: method })}
                      className={`flex items-center gap-2.5 rounded-xl border p-3.5 text-left text-sm font-medium transition ${
                        form.paymentMethod === method
                          ? 'border-teal-600 bg-teal-50 text-teal-900 ring-2 ring-teal-500/20'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <CreditCard className="h-4 w-4 shrink-0 text-teal-600" />
                      {method}
                    </button>
                  ))}
                </div>
              </div>

              <div className="border-t border-slate-100 pt-4">
                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Payment Authorization Result
                </p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label
                    className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition ${
                      form.simulatedPaymentOutcome === 'success'
                        ? 'border-emerald-500 bg-emerald-50/70'
                        : 'border-slate-200 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <input
                      type="radio"
                      name="outcome"
                      value="success"
                      checked={form.simulatedPaymentOutcome === 'success'}
                      onChange={(e) =>
                        setForm({ ...form, simulatedPaymentOutcome: e.target.value })
                      }
                      className="mt-1 accent-emerald-600"
                    />
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        Approve Payment
                      </p>
                      <p className="mt-0.5 text-xs text-slate-600">
                        Confirms order, deducts PostgreSQL stock &amp; logs inventory audit.
                      </p>
                    </div>
                  </label>

                  <label
                    className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition ${
                      form.simulatedPaymentOutcome === 'failed'
                        ? 'border-rose-500 bg-rose-50/70'
                        : 'border-slate-200 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <input
                      type="radio"
                      name="outcome"
                      value="failed"
                      checked={form.simulatedPaymentOutcome === 'failed'}
                      onChange={(e) =>
                        setForm({ ...form, simulatedPaymentOutcome: e.target.value })
                      }
                      className="mt-1 accent-rose-600"
                    />
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        Decline Payment (Test Rollback)
                      </p>
                      <p className="mt-0.5 text-xs text-slate-600">
                        Marks order Cancelled &amp; leaves PostgreSQL stock untouched.
                      </p>
                    </div>
                  </label>
                </div>
              </div>
            </CardBody>
          </Card>
        </div>

        {/* Order Summary Sidebar */}
        <div className="space-y-4 lg:col-span-4">
          <Card>
            <CardHeader title="Items in Order" subtitle={`${activeSummary.itemCount} unit(s)`} />
            <CardBody className="divide-y divide-slate-100 py-2">
              {activeItems.map((item) => (
                <div key={item.productId} className="flex items-center justify-between gap-3 py-3 text-sm">
                  <div className="min-w-0">
                    <p className="truncate font-medium text-slate-900">{item.name}</p>
                    <p className="text-xs text-slate-500">
                      Qty: {item.quantity} × {formatCurrency(item.price)}
                    </p>
                  </div>
                  <span className="shrink-0 font-semibold text-slate-900">
                    {formatCurrency(item.price * item.quantity)}
                  </span>
                </div>
              ))}
            </CardBody>
          </Card>

          <CartSummary
            summary={activeSummary}
            action={
              <Button type="submit" size="lg" className="w-full" loading={submitting}>
                <Lock className="h-4 w-4" />
                Place Order
              </Button>
            }
          />

          <div className="flex items-start gap-2 rounded-xl border border-slate-200 bg-white p-3.5 text-xs text-slate-500">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" />
            <span>
              Protected by PostgreSQL transactional row-level locking (<code className="font-mono">SELECT ... FOR UPDATE</code>).
            </span>
          </div>
        </div>
      </form>
    </div>
  );
}
