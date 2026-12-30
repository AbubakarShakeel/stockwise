import { ArrowLeft, Check, Minus, Plus, ShieldAlert, ShoppingCart, Zap } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Alert } from '../../components/common/Alert';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { EmptyState } from '../../components/common/EmptyState';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { useStore } from '../../context/StoreContext';
import { useAsyncData } from '../../hooks/useAsyncData';
import { stockwiseService } from '../../services/api/stockwiseService';
import { formatCurrency, getStockStatus } from '../../utils/formatters';

const FALLBACK_IMAGE =
  'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" viewBox="0 0 800 600"><rect width="800" height="600" fill="%23f1f5f9"/><text x="50%25" y="50%25" dominant-baseline="middle" text-anchor="middle" fill="%2364748b" font-family="sans-serif" font-size="24">STOCKWISE Product</text></svg>';

export function ProductDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addToCart, cart, dataVersion } = useStore();

  const { data: product, loading, error } = useAsyncData(
    () => stockwiseService.getProductById(id),
    [id, dataVersion]
  );

  const [quantity, setQuantity] = useState(1);

  const inCartQty = cart.find((item) => item.productId === id)?.quantity || 0;
  const maxAddable = product ? Math.max(0, product.stock - inCartQty) : 0;

  useEffect(() => {
    if (product) {
      setQuantity(maxAddable > 0 ? 1 : 0);
    }
  }, [product, maxAddable]);

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <LoadingSpinner label="Loading product details..." />
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
        <EmptyState
          title="Product Not Found"
          description={error || 'The requested product could not be located.'}
          action={
            <Link to="/shop">
              <Button variant="outline">Back to Shop</Button>
            </Link>
          }
        />
      </div>
    );
  }

  const stockInfo = getStockStatus(product.stock, product.minStockThreshold);
  const isOutOfStock = product.stock <= 0;

  const handleDecrease = () => setQuantity((q) => Math.max(1, q - 1));
  const handleIncrease = () => setQuantity((q) => Math.min(maxAddable, q + 1));

  const handleAddToCart = () => {
    if (quantity <= 0 || maxAddable <= 0) return;
    addToCart(product, quantity);
  };

  const handleBuyNow = () => {
    if (isOutOfStock) return;
    const chosenQty = Math.min(product.stock, Math.max(1, quantity || 1));
    navigate('/checkout', {
      state: {
        directItem: {
          productId: product.id,
          name: product.name,
          price: product.price,
          image: product.image,
          category: product.category,
          quantity: chosenQty,
          maxStock: product.stock,
        },
      },
    });
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        to="/shop"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-teal-600"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Product Catalogue
      </Link>

      <div className="mt-6 grid gap-10 lg:grid-cols-12">
        {/* Product Image */}
        <div className="lg:col-span-6">
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
            <img
              src={product.image}
              alt={product.name}
              onError={(e) => {
                e.currentTarget.src = FALLBACK_IMAGE;
              }}
              className="aspect-[4/3] w-full rounded-xl object-cover"
            />
          </div>
        </div>

        {/* Details & Purchase Controls */}
        <div className="lg:col-span-6">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="teal">{product.category}</Badge>
            <Badge variant={stockInfo.variant}>{stockInfo.label}</Badge>
            <span className="text-xs font-mono text-slate-400">SKU: {product.sku}</span>
          </div>

          <h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-900">{product.name}</h1>

          <div className="mt-4 flex items-baseline gap-3">
            <span className="text-3xl font-extrabold text-slate-900">
              {formatCurrency(product.price)}
            </span>
            {product.originalPrice > product.price && (
              <span className="text-base text-slate-400 line-through">
                {formatCurrency(product.originalPrice)}
              </span>
            )}
          </div>

          <p className="mt-4 text-sm leading-relaxed text-slate-600">{product.description}</p>

          {/* Stock Availability Callout */}
          <div className="mt-6 rounded-xl border border-slate-200 bg-white p-4">
            <div className="flex items-center justify-between text-sm">
              <span className="font-medium text-slate-600">Available Stock</span>
              <span className="font-bold text-slate-900">
                {product.stock} unit(s)
              </span>
            </div>
            {inCartQty > 0 && (
              <p className="mt-1 text-xs text-teal-700">
                You already have {inCartQty} unit(s) in your cart ({maxAddable} more available to add).
              </p>
            )}
          </div>

          {isOutOfStock && (
            <Alert variant="error" title="Out of Stock Warning" className="mt-4">
              This item currently has 0 units available in inventory. Checkout and cart
              additions are disabled to prevent overselling.
            </Alert>
          )}

          {!isOutOfStock && product.stock <= product.minStockThreshold && (
            <Alert variant="warning" title="Low Stock Notice" className="mt-4">
              Only {product.stock} unit(s) left. Quantities above available stock cannot be selected.
            </Alert>
          )}

          {/* Quantity Selector + Actions */}
          <div className="mt-6 space-y-4">
            <div>
              <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-slate-500">
                Quantity (Max {maxAddable})
              </label>
              <div className="inline-flex items-center rounded-lg border border-slate-300 bg-white">
                <button
                  type="button"
                  onClick={handleDecrease}
                  disabled={isOutOfStock || quantity <= 1}
                  className="p-2.5 text-slate-600 hover:bg-slate-50 disabled:opacity-40"
                  aria-label="Decrease quantity"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="min-w-[3rem] text-center text-sm font-semibold text-slate-900">
                  {isOutOfStock ? 0 : quantity}
                </span>
                <button
                  type="button"
                  onClick={handleIncrease}
                  disabled={isOutOfStock || quantity >= maxAddable}
                  className="p-2.5 text-slate-600 hover:bg-slate-50 disabled:opacity-40"
                  aria-label="Increase quantity"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
              {!isOutOfStock && maxAddable === 0 && (
                <p className="mt-1.5 flex items-center gap-1 text-xs text-amber-700">
                  <ShieldAlert className="h-3.5 w-3.5" />
                  All available stock is currently in your shopping cart.
                </p>
              )}
            </div>

            <div className="flex flex-wrap gap-3">
              <Button
                size="lg"
                className="flex-1 min-w-[180px]"
                disabled={isOutOfStock || maxAddable <= 0}
                onClick={handleAddToCart}
              >
                <ShoppingCart className="h-5 w-5" />
                Add to Cart
              </Button>
              <Button
                size="lg"
                variant="navy"
                className="flex-1 min-w-[180px]"
                disabled={isOutOfStock}
                onClick={handleBuyNow}
              >
                <Zap className="h-5 w-5" />
                Buy Now
              </Button>
            </div>
          </div>

          {/* Specifications */}
          {product.specs && product.specs.length > 0 && (
            <div className="mt-8 border-t border-slate-200 pt-6">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500">
                Key Specifications
              </h2>
              <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                {product.specs.map((spec) => (
                  <li key={spec} className="flex items-center gap-2 text-sm text-slate-700">
                    <Check className="h-4 w-4 shrink-0 text-teal-600" />
                    <span>{spec}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
