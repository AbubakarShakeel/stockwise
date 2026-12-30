import { RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Button } from '../../components/common/Button';
import { EmptyState } from '../../components/common/EmptyState';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { Select } from '../../components/common/Select';
import { ProductCard } from '../../components/customer/ProductCard';
import { useStore } from '../../context/StoreContext';
import { useAsyncData } from '../../hooks/useAsyncData';
import { useDebounce } from '../../hooks/useDebounce';
import { stockwiseService } from '../../services/api/stockwiseService';

export function CataloguePage() {
  const { dataVersion } = useStore();
  const [searchParams, setSearchParams] = useSearchParams();

  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [category, setCategory] = useState(searchParams.get('category') || 'All');
  const [availability, setAvailability] = useState(searchParams.get('availability') || 'all');
  const [sortBy, setSortBy] = useState(searchParams.get('sort') || 'featured');

  useEffect(() => {
    setSearch(searchParams.get('search') || '');
    setCategory(searchParams.get('category') || 'All');
    setSortBy(searchParams.get('sort') || 'featured');
  }, [searchParams]);

  const debouncedSearch = useDebounce(search, 200);

  const { data: categories } = useAsyncData(() => stockwiseService.getCategories(), [dataVersion]);
  const { data: products, loading, error } = useAsyncData(
    () =>
      stockwiseService.getProducts({
        search: debouncedSearch,
        category,
        availability: availability === 'all' ? undefined : availability,
        sortBy: sortBy === 'featured' ? undefined : sortBy,
      }),
    [debouncedSearch, category, availability, sortBy, dataVersion]
  );

  const resetFilters = () => {
    setSearch('');
    setCategory('All');
    setAvailability('all');
    setSortBy('featured');
    setSearchParams({});
  };

  const categoryOptions = [
    { value: 'All', label: 'All Categories' },
    ...(categories || []).map((c) => ({ value: c.name, label: c.name })),
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 md:flex-row md:items-end">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">Product Catalogue</h1>
          <p className="mt-1 text-sm text-slate-500">
            Browse all STOCKWISE inventory with real-time stock availability and filtering.
          </p>
        </div>
        <p className="text-sm font-medium text-slate-600">
          Showing {products?.length ?? 0} product(s)
        </p>
      </div>

      {/* Filters Toolbar */}
      <div className="mt-6 grid gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-5">
        <div className="lg:col-span-2">
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500">
            Search
          </label>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by product name, category, or SKU..."
              className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
            />
          </div>
        </div>

        <Select
          label="Category"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          options={categoryOptions}
        />

        <Select
          label="Availability"
          value={availability}
          onChange={(e) => setAvailability(e.target.value)}
          options={[
            { value: 'all', label: 'All Availability' },
            { value: 'available', label: 'Available (> 0)' },
            { value: 'in_stock', label: 'Healthy Stock' },
            { value: 'low_stock', label: 'Low Stock Only' },
            { value: 'out_of_stock', label: 'Out of Stock' },
          ]}
        />

        <Select
          label="Sort By"
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
          options={[
            { value: 'featured', label: 'Default / Featured' },
            { value: 'best_selling', label: 'Best Selling' },
            { value: 'price_asc', label: 'Price: Low to High' },
            { value: 'price_desc', label: 'Price: High to Low' },
            { value: 'name_asc', label: 'Name: A to Z' },
            { value: 'name_desc', label: 'Name: Z to A' },
          ]}
        />
      </div>

      {/* Product Grid */}
      <div className="mt-8">
        {loading ? (
          <LoadingSpinner label="Loading product catalogue..." />
        ) : error ? (
          <EmptyState title="Unable to load products" description={error} />
        ) : !products || products.length === 0 ? (
          <EmptyState
            icon={SlidersHorizontal}
            title="No matching products"
            description="No items matched your current search or filter criteria."
            action={
              <Button variant="outline" onClick={resetFilters}>
                <RotateCcw className="h-4 w-4" />
                Reset Filters
              </Button>
            }
          />
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
