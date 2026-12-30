import { Cpu, Headphones, Keyboard, Laptop, Monitor, ShieldCheck, Sparkles, Truck, Zap } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '../../components/common/Button';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { HeroCarousel } from '../../components/customer/HeroCarousel';
import { ProductCard } from '../../components/customer/ProductCard';
import { useStore } from '../../context/StoreContext';
import { useAsyncData } from '../../hooks/useAsyncData';
import { stockwiseService } from '../../services/api/stockwiseService';

const CATEGORY_ICONS = {
  Laptop,
  Headphones,
  Monitor,
  Keyboard,
  Cpu,
};

export function HomePage() {
  const { dataVersion } = useStore();
  const { data: products, loading: loadingProducts } = useAsyncData(
    () => stockwiseService.getProducts(),
    [dataVersion]
  );
  const { data: categories } = useAsyncData(() => stockwiseService.getCategories(), [dataVersion]);

  const featuredProducts = (products || []).filter((p) => p.featured).slice(0, 4);
  const bestSellers = (products || []).filter((p) => p.bestSeller).slice(0, 4);

  return (
    <div>
      {/* Clickable Product Carousel Slider */}
      <HeroCarousel products={products || []} />

      {/* Value Pillars */}
      <section className="border-b border-slate-200 bg-slate-50 py-6">
        <div className="mx-auto grid max-w-7xl gap-4 px-4 sm:grid-cols-3 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4">
            <Truck className="h-5 w-5 shrink-0 text-teal-600" />
            <div>
              <p className="text-sm font-semibold text-slate-900">Free Express Shipping</p>
              <p className="text-xs text-slate-500">On all orders above $500</p>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4">
            <ShieldCheck className="h-5 w-5 shrink-0 text-teal-600" />
            <div>
              <p className="text-sm font-semibold text-slate-900">Stock-Protected Checkout</p>
              <p className="text-xs text-slate-500">Quantities validated against live inventory</p>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4">
            <Zap className="h-5 w-5 shrink-0 text-teal-600" />
            <div>
              <p className="text-sm font-semibold text-slate-900">Real-Time Order Sync</p>
              <p className="text-xs text-slate-500">Instant order updates across storefront and admin</p>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Categories */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900">Featured Categories</h2>
            <p className="mt-1 text-sm text-slate-500">Explore hardware curated for modern workspaces.</p>
          </div>
          <Link to="/categories" className="text-sm font-semibold text-teal-600 hover:text-teal-700">
            All Categories →
          </Link>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {(categories || []).map((cat) => {
            const Icon = CATEGORY_ICONS[cat.icon] || Cpu;
            return (
              <Link
                key={cat.id}
                to={`/shop?category=${encodeURIComponent(cat.name)}`}
                className="group rounded-xl border border-slate-200 bg-white p-5 transition-all hover:-translate-y-0.5 hover:border-teal-300 hover:shadow-sm"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-teal-50 text-teal-700 transition-colors group-hover:bg-teal-600 group-hover:text-white">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-sm font-semibold text-slate-900">{cat.name}</h3>
                <p className="mt-1 text-xs text-slate-500">{cat.productCount ?? 0} product(s)</p>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Featured Products */}
      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900">Featured Products</h2>
            <p className="mt-1 text-sm text-slate-500">Handpicked hardware with transparent stock levels.</p>
          </div>
          <Link to="/shop" className="text-sm font-semibold text-teal-600 hover:text-teal-700">
            View All →
          </Link>
        </div>

        {loadingProducts ? (
          <LoadingSpinner />
        ) : (
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {featuredProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* Special Offers Banner */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-6 rounded-2xl bg-slate-900 px-6 py-8 text-white sm:px-10 lg:flex-row lg:items-center">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-teal-500/20 px-3 py-1 text-xs font-semibold text-teal-300">
              <Sparkles className="h-3.5 w-3.5" />
              Seasonal Workspace Bundle
            </div>
            <h2 className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">
              Save up to $150 on 4K Monitors &amp; Pro Laptops
            </h2>
            <p className="mt-2 max-w-xl text-sm text-slate-300">
              Limited units remaining in stock. Order directly with live inventory protection before
              high-demand items sell out.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link to="/shop">
              <Button size="lg">Shop Offers</Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Best-Selling Products */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900">Best-Selling Products</h2>
            <p className="mt-1 text-sm text-slate-500">Top-rated items most ordered by STOCKWISE customers.</p>
          </div>
          <Link to="/shop?sort=best_selling" className="text-sm font-semibold text-teal-600 hover:text-teal-700">
            Explore Best Sellers →
          </Link>
        </div>

        {loadingProducts ? (
          <LoadingSpinner />
        ) : (
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {bestSellers.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
