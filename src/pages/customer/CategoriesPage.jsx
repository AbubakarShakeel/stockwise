import { ArrowRight, Cpu, Headphones, Keyboard, Laptop, Monitor } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { ProductCard } from '../../components/customer/ProductCard';
import { useStore } from '../../context/StoreContext';
import { useAsyncData } from '../../hooks/useAsyncData';
import { stockwiseService } from '../../services/api/stockwiseService';

const ICONS = { Laptop, Headphones, Monitor, Keyboard, Cpu };

export function CategoriesPage() {
  const { dataVersion } = useStore();
  const [selectedCategory, setSelectedCategory] = useState('All');

  const { data: categories, loading: loadingCats } = useAsyncData(
    () => stockwiseService.getCategories(),
    [dataVersion]
  );
  const { data: products, loading: loadingProducts } = useAsyncData(
    () => stockwiseService.getProducts({ category: selectedCategory }),
    [selectedCategory, dataVersion]
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="border-b border-slate-200 pb-6">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">Product Categories</h1>
        <p className="mt-1 text-sm text-slate-500">
          Select a department below to explore available inventory and specifications.
        </p>
      </div>

      {loadingCats ? (
        <LoadingSpinner />
      ) : (
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {(categories || []).map((cat) => {
            const Icon = ICONS[cat.icon] || Cpu;
            const active = selectedCategory === cat.name;
            return (
              <button
                type="button"
                key={cat.id}
                onClick={() => setSelectedCategory(active ? 'All' : cat.name)}
                className={`flex flex-col justify-between rounded-xl border p-5 text-left transition-all ${
                  active
                    ? 'border-teal-600 bg-teal-50/60 ring-2 ring-teal-500/20'
                    : 'border-slate-200 bg-white hover:border-slate-300 hover:shadow-sm'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-slate-900 text-teal-400">
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                      {cat.productCount ?? 0} Items
                    </span>
                  </div>
                  <h2 className="mt-4 text-lg font-semibold text-slate-900">{cat.name}</h2>
                  <p className="mt-1 text-xs leading-relaxed text-slate-500">{cat.description}</p>
                </div>
                <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-teal-700">
                  {active ? 'Showing Category (Click to Reset)' : 'Filter Category'}
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </button>
            );
          })}
        </div>
      )}

      <div className="mt-12">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-slate-900">
            {selectedCategory === 'All' ? 'All Category Products' : selectedCategory}
          </h2>
          <Link to="/shop" className="text-sm font-semibold text-teal-600 hover:text-teal-700">
            Open Full Catalogue →
          </Link>
        </div>

        {loadingProducts ? (
          <LoadingSpinner />
        ) : (
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {(products || []).map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
