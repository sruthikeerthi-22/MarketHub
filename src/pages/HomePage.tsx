import {useEffect, useState} from 'react';
import {ArrowRight, Filter, RotateCcw, Search, Star, Store} from 'lucide-react';
import {apiRequest} from '../lib/api';
import type {Category, Product, SellerProfile} from '../types';
import {ProductCard} from '../components/ProductCard';
import {ProductImage} from '../components/ProductImage';

interface HomePageProps {
  onSelectProduct: (productId: number) => void;
  onSelectSeller: (sellerId: number) => void;
}

export function HomePage({onSelectProduct, onSelectSeller}: HomePageProps) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [sellers, setSellers] = useState<SellerProfile[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Filter states
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedSeller, setSelectedSeller] = useState<string>('all');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [minRating, setMinRating] = useState<string>('0');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sortBy, setSortBy] = useState('featured');

  useEffect(() => {
    Promise.all([
      apiRequest<{categories: Category[]}>('/api/categories'),
      apiRequest<{sellers: SellerProfile[]}>('/api/sellers'),
    ])
      .then(([catRes, selRes]) => {
        setCategories(catRes.categories);
        setSellers(selRes.sellers);
      })
      .catch(() => {
        // Non-fatal metadata load
      });
  }, []);

  const fetchProducts = async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (searchQuery.trim()) params.set('q', searchQuery.trim());
      if (selectedCategory !== 'all') params.set('category', selectedCategory);
      if (selectedSeller !== 'all') params.set('seller_id', selectedSeller);
      if (minPrice.trim()) params.set('min_price', minPrice.trim());
      if (maxPrice.trim()) params.set('max_price', maxPrice.trim());
      if (Number(minRating) > 0) params.set('min_rating', minRating);
      if (inStockOnly) params.set('in_stock', 'true');
      params.set('sort', sortBy);
      params.set('per_page', '48');

      const res = await apiRequest<{products: Product[]}>(`/api/products?${params.toString()}`);
      setProducts(res.products);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load catalog');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = window.setTimeout(() => {
      fetchProducts();
    }, 180);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchQuery, selectedCategory, selectedSeller, minPrice, maxPrice, minRating, inStockOnly, sortBy]);

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedCategory('all');
    setSelectedSeller('all');
    setMinPrice('');
    setMaxPrice('');
    setMinRating('0');
    setInStockOnly(false);
    setSortBy('featured');
  };

  const scrollToSection = (id: string) => {
    document.getElementById(id)?.scrollIntoView({behavior: 'smooth'});
  };

  return (
    <div className="space-y-16 pb-20">
      {/* 1. Editorial 2-Column Split Hero */}
      <section className="bg-[#0B1D39] text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
              <p className="text-xs font-medium tracking-widest uppercase text-orange-400">
                Multi-Vendor Curated Marketplace
              </p>
              <h1
                className="font-display font-bold tracking-tight text-white leading-[1.08]"
                style={{fontSize: 'clamp(2.25rem, 4vw, 3.5rem)', textWrap: 'balance'}}
              >
                Everyday craft from independent studios, delivered together.
              </h1>
              <p className="text-base text-slate-300 leading-relaxed max-w-xl">
                Shop reference acoustics, architectural lighting, specialty coffee gear, and heirloom leather goods directly from verified independent storefronts with unified multi-seller checkout.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <button
                  type="button"
                  onClick={() => scrollToSection('catalog-section')}
                  className="inline-flex items-center gap-2 px-6 py-3 bg-[#EA580C] hover:bg-[#C2410C] text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap"
                >
                  <span>Browse Collection</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollToSection('sellers-section')}
                  className="inline-flex items-center gap-2 px-5 py-3 border border-white/25 hover:border-white/50 text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap"
                >
                  <span>Meet the Sellers</span>
                </button>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="aspect-[16/9] lg:aspect-auto lg:h-full min-h-[280px] rounded-2xl overflow-hidden border border-white/10 bg-[#163056]">
                <ProductImage
                  src="/src/assets/images/hero_markethub_curated_1796041533889.jpg"
                  alt="Curated MarketHub studio objects on architectural limestone"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>

          {/* 4-Column Marketplace Commitments Strip below hero */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mt-12 pt-8 border-t border-white/15">
            <div>
              <p className="font-display text-sm font-semibold text-white">Verified Storefronts</p>
              <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                Every merchant is reviewed and approved by platform administrators before listing.
              </p>
            </div>
            <div>
              <p className="font-display text-sm font-semibold text-white">Seller-Wise Splitting</p>
              <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                One checkout automatically creates independent trackable orders per seller.
              </p>
            </div>
            <div>
              <p className="font-display text-sm font-semibold text-white">Transparent Stock</p>
              <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                Live inventory counts and free shipping from each seller over $150.
              </p>
            </div>
            <div>
              <p className="font-display text-sm font-semibold text-white">Verified Buyer Reviews</p>
              <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                Real ratings and detailed reviews tied directly to each catalog item.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Categories Navigation Grid */}
      <section id="categories-section" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#0B1D39]">Shop by Category</h2>
            <p className="text-sm text-slate-600 mt-1">
              Six curated departments spanning electronics, home craft, carry, and workspace.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {categories.map((cat) => {
            const active = selectedCategory === cat.slug;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setSelectedCategory(active ? 'all' : cat.slug);
                  scrollToSection('catalog-section');
                }}
                className={`text-left p-5 rounded-xl border transition-all ${
                  active
                    ? 'bg-[#0B1D39] text-white border-[#0B1D39]'
                    : 'bg-white text-[#0B1D39] border-slate-200 hover:border-[#0B1D39]/40'
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <h3 className="font-display text-base font-semibold">{cat.name}</h3>
                  <span
                    className={`font-mono text-xs tabular-nums ${
                      active ? 'text-orange-300' : 'text-slate-500'
                    }`}
                  >
                    {cat.product_count} items
                  </span>
                </div>
                <p
                  className={`text-xs mt-1.5 line-clamp-2 ${
                    active ? 'text-slate-300' : 'text-slate-500'
                  }`}
                >
                  {cat.description}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* 3. Full Searchable & Filterable Product Catalog */}
      <section id="catalog-section" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#0B1D39]">Marketplace Catalog</h2>
            <p className="text-sm text-slate-600 mt-1 tabular-nums">
              Showing {products.length} product{products.length === 1 ? '' : 's'}
              {selectedCategory !== 'all' ? ` in ${selectedCategory.replace('-', ' & ')}` : ''}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search products, SKUs, or sellers..."
                className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#EA580C]"
              />
            </div>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label="Sort products"
              className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-[#0B1D39] focus:outline-none focus:border-[#EA580C]"
            >
              <option value="featured">Sort: Featured</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="rating">Highest Rated</option>
              <option value="newest">Newest Arrivals</option>
            </select>
          </div>
        </div>

        {/* Interactive Filter Controls */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 mb-8 space-y-4">
          {/* Category Segmented Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setSelectedCategory('all')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 transition-colors ${
                selectedCategory === 'all'
                  ? 'bg-[#0B1D39] text-white'
                  : 'bg-slate-100 text-slate-600 hover:text-[#0B1D39]'
              }`}
            >
              All Categories
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.slug)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 transition-colors ${
                  selectedCategory === cat.slug
                    ? 'bg-[#0B1D39] text-white'
                    : 'bg-slate-100 text-slate-600 hover:text-[#0B1D39]'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-slate-100 text-xs">
            <div className="flex items-center gap-1.5 text-slate-500 font-semibold">
              <Filter className="w-3.5 h-3.5" />
              <span>Filters:</span>
            </div>

            <select
              value={selectedSeller}
              onChange={(e) => setSelectedSeller(e.target.value)}
              aria-label="Filter by seller"
              className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-[#0B1D39]"
            >
              <option value="all">All Sellers</option>
              {sellers.map((s) => (
                <option key={s.id} value={String(s.id)}>
                  {s.store_name}
                </option>
              ))}
            </select>

            <div className="flex items-center gap-1.5">
              <input
                type="number"
                min="0"
                placeholder="Min $"
                value={minPrice}
                onChange={(e) => setMinPrice(e.target.value)}
                className="w-20 px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg font-mono tabular-nums"
              />
              <span className="text-slate-400">–</span>
              <input
                type="number"
                min="0"
                placeholder="Max $"
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                className="w-20 px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg font-mono tabular-nums"
              />
            </div>

            <select
              value={minRating}
              onChange={(e) => setMinRating(e.target.value)}
              aria-label="Minimum rating"
              className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-[#0B1D39]"
            >
              <option value="0">Any Rating</option>
              <option value="4">4.0★ & above</option>
              <option value="4.5">4.5★ & above</option>
            </select>

            <label className="inline-flex items-center gap-1.5 cursor-pointer px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-[#0B1D39]">
              <input
                type="checkbox"
                checked={inStockOnly}
                onChange={(e) => setInStockOnly(e.target.checked)}
                className="accent-[#EA580C]"
              />
              <span>In Stock Only</span>
            </label>

            <button
              type="button"
              onClick={resetFilters}
              className="ml-auto inline-flex items-center gap-1 text-slate-500 hover:text-[#EA580C] font-semibold"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          </div>
        </div>

        {/* Product Grid States: Loading, Error, Empty, Populated */}
        {error ? (
          <div className="bg-white border border-red-200 rounded-xl p-8 text-center">
            <p className="text-sm font-semibold text-red-700">{error}</p>
            <button
              type="button"
              onClick={fetchProducts}
              className="mt-3 px-4 py-2 bg-[#0B1D39] text-white text-xs font-semibold rounded-lg"
            >
              Retry
            </button>
          </div>
        ) : loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({length: 6}).map((_, idx) => (
              <div
                key={idx}
                className="bg-white border border-slate-200 rounded-xl overflow-hidden animate-pulse"
              >
                <div className="aspect-[4/3] bg-slate-200" />
                <div className="p-4 space-y-3">
                  <div className="h-3 w-1/2 bg-slate-200 rounded" />
                  <div className="h-5 w-3/4 bg-slate-200 rounded" />
                  <div className="h-4 w-1/3 bg-slate-200 rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
            <p className="font-display text-lg font-semibold text-[#0B1D39]">
              No matching products found
            </p>
            <p className="text-sm text-slate-500 mt-1">
              Try broadening your price range, clearing the search query, or switching categories.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-4 px-5 py-2.5 bg-[#EA580C] hover:bg-[#C2410C] text-white text-xs font-semibold rounded-lg transition-colors"
            >
              Reset All Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {products.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onSelectProduct={onSelectProduct}
                onSelectSeller={onSelectSeller}
              />
            ))}
          </div>
        )}
      </section>

      {/* 4. Curated Seller Storefronts */}
      <section id="sellers-section" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-6">
          <h2 className="font-display text-2xl font-bold text-[#0B1D39]">
            Independent Seller Storefronts
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Explore dedicated merchant shops with direct fulfillment and independent order tracking.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {sellers.map((seller) => (
            <div
              key={seller.id}
              className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between hover:border-[#0B1D39]/40 transition-colors"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <Store className="w-5 h-5 text-[#EA580C]" />
                  <span className="text-xs text-slate-500">{seller.location}</span>
                </div>
                <h3 className="font-display text-base font-bold text-[#0B1D39]">
                  {seller.store_name}
                </h3>
                <p className="text-xs text-slate-600 mt-1.5 line-clamp-3 leading-relaxed">
                  {seller.description}
                </p>
              </div>

              <div className="mt-5 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                <div className="flex items-center gap-2 text-slate-600 tabular-nums">
                  <span>{seller.product_count} products</span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-0.5 font-medium text-[#0B1D39]">
                    <Star className="w-3 h-3 fill-[#EA580C] text-[#EA580C]" />
                    {seller.rating > 0 ? seller.rating.toFixed(1) : 'New'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onSelectSeller(seller.id)}
                  className="font-semibold text-[#EA580C] hover:text-[#C2410C]"
                >
                  Visit Store
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
