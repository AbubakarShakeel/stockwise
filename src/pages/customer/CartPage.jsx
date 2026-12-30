import { ArrowRight, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '../../components/common/Button';
import { EmptyState } from '../../components/common/EmptyState';
import { CartSummary } from '../../components/customer/CartSummary';
import { useStore } from '../../context/StoreContext';
import { useAsyncData } from '../../hooks/useAsyncData';
import { stockwiseService } from '../../services/api/stockwiseService';
import { formatCurrency } from '../../utils/formatters';

export function CartPage() {
  const { cart, cartSummary, updateCartQuantity, removeFromCart, clearCart, dataVersion } = useStore();
  const { data: liveProducts } = useAsyncData(() => stockwiseService.getProducts(), [dataVersion]);

  const getLiveStock = (productId, fallbackMax) => {
    const match = (liveProducts || []).find((p) => p.id === productId);
    return match ? match.stock : fallbackMax;
  };

  if (cart.length === 0) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:px-8">
        <EmptyState
          icon={ShoppingBag}
          title="Your shopping cart is empty"
          description="Browse our hardware catalogue and add items to test cart calculations and simulated checkout."
          action={
            <Link to="/shop">
              <Button>Continue Shopping</Button>
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">Shopping Cart</h1>
          <p className="mt-1 text-sm text-slate-500">
            Review items and adjust quantities. Totals update immediately.
          </p>
        </div>
        <Button variant="ghost" size="sm" onClick={clearCart}>
          Clear Cart
        </Button>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        {/* Cart Items */}
        <div className="space-y-4 lg:col-span-8">
          {cart.map((item) => {
            const liveStock = getLiveStock(item.productId, item.maxStock);
            return (
              <div
                key={item.productId}
                className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-center gap-4">
                  <img
                    src={item.image}
                    alt={item.name}
                    className="h-20 w-24 rounded-lg bg-slate-100 object-cover"
                  />
                  <div>
                    <span className="text-xs font-medium text-teal-700">{item.category}</span>
                    <Link
                      to={`/product/${item.productId}`}
                      className="block text-base font-semibold text-slate-900 hover:text-teal-600"
                    >
                      {item.name}
                    </Link>
                    <p className="mt-1 text-sm font-medium text-slate-600">
                      {formatCurrency(item.price)} each ·{' '}
                      <span className="text-xs text-slate-400">{liveStock} in stock</span>
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-4 sm:justify-end">
                  <div className="inline-flex items-center rounded-lg border border-slate-300 bg-white">
                    <button
                      type="button"
                      onClick={() => updateCartQuantity(item.productId, item.quantity - 1, liveStock)}
                      className="p-2 text-slate-600 hover:bg-slate-50"
                      aria-label="Decrease quantity"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="min-w-[2.5rem] text-center text-sm font-semibold text-slate-900">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateCartQuantity(item.productId, item.quantity + 1, liveStock)}
                      disabled={item.quantity >= liveStock}
                      className="p-2 text-slate-600 hover:bg-slate-50 disabled:opacity-40"
                      aria-label="Increase quantity"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <p className="w-24 text-right text-base font-bold text-slate-900">
                    {formatCurrency(item.price * item.quantity)}
                  </p>

                  <button
                    type="button"
                    onClick={() => removeFromCart(item.productId)}
                    className="rounded-lg p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                    aria-label="Remove product"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}

          <div className="pt-2">
            <Link to="/shop">
              <Button variant="outline">Continue Shopping</Button>
            </Link>
          </div>
        </div>

        {/* Summary Sidebar */}
        <div className="lg:col-span-4">
          <CartSummary
            summary={cartSummary}
            action={
              <Link to="/checkout" className="block">
                <Button size="lg" className="w-full">
                  Proceed to Checkout
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            }
          />
        </div>
      </div>
    </div>
  );
}
