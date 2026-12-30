import { ShoppingCart, Zap } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useStore } from '../../context/StoreContext';
import { formatCurrency, getStockStatus } from '../../utils/formatters';
import { Badge } from '../common/Badge';
import { Button } from '../common/Button';

const FALLBACK_IMAGE =
  'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="600" height="450" viewBox="0 0 600 450"><rect width="600" height="450" fill="%23f1f5f9"/><text x="50%25" y="50%25" dominant-baseline="middle" text-anchor="middle" fill="%2364748b" font-family="sans-serif" font-size="22">STOCKWISE Product</text></svg>';

export function ProductCard({ product }) {
  const { addToCart } = useStore();
  const navigate = useNavigate();
  const stockInfo = getStockStatus(product.stock, product.minStockThreshold);
  const isOutOfStock = product.stock <= 0;

  const handleBuyNow = () => {
    if (isOutOfStock) return;
    navigate('/checkout', {
      state: {
        directItem: {
          productId: product.id,
          name: product.name,
          price: product.price,
          image: product.image,
          category: product.category,
          quantity: 1,
          maxStock: product.stock,
        },
      },
    });
  };

  return (
    <div className="group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
      <Link to={`/product/${product.id}`} className="relative aspect-[4/3] overflow-hidden bg-slate-100">
        <img
          src={product.image}
          alt={product.name}
          onError={(e) => {
            e.currentTarget.src = FALLBACK_IMAGE;
          }}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          <Badge variant={stockInfo.variant}>{stockInfo.label}</Badge>
        </div>
        {product.bestSeller && (
          <div className="absolute right-3 top-3">
            <Badge variant="teal">Best Seller</Badge>
          </div>
        )}
      </Link>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-teal-700">{product.category}</span>
          <span className="text-xs text-slate-400">
            {isOutOfStock ? '0 left' : `${product.stock} in stock`}
          </span>
        </div>

        <Link
          to={`/product/${product.id}`}
          className="mt-1.5 line-clamp-2 text-base font-semibold text-slate-900 transition-colors hover:text-teal-600"
        >
          {product.name}
        </Link>

        <div className="mt-3 flex items-baseline gap-2">
          <span className="text-lg font-bold text-slate-900">{formatCurrency(product.price)}</span>
          {product.originalPrice > product.price && (
            <span className="text-xs text-slate-400 line-through">
              {formatCurrency(product.originalPrice)}
            </span>
          )}
        </div>

        <div className="mt-4 flex items-center gap-2 pt-2">
          <Button
            size="sm"
            variant="outline"
            className="flex-1"
            disabled={isOutOfStock}
            onClick={() => addToCart(product, 1)}
          >
            <ShoppingCart className="h-3.5 w-3.5" />
            {isOutOfStock ? 'Sold Out' : 'Add to Cart'}
          </Button>
          <Button
            size="sm"
            className="flex-1"
            disabled={isOutOfStock}
            onClick={handleBuyNow}
          >
            <Zap className="h-3.5 w-3.5" />
            Buy Now
          </Button>
        </div>
      </div>
    </div>
  );
}
