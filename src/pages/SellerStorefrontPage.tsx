import {useEffect, useState} from 'react';
import {ArrowLeft, MapPin, Star, Store} from 'lucide-react';
import {apiRequest} from '../lib/api';
import type {Product, SellerProfile} from '../types';
import {ProductCard} from '../components/ProductCard';

interface SellerStorefrontPageProps {
  sellerId: number;
  onBack: () => void;
  onSelectProduct: (productId: number) => void;
  onSelectSeller: (sellerId: number) => void;
}

export function SellerStorefrontPage({
  sellerId,
  onBack,
  onSelectProduct,
  onSelectSeller,
}: SellerStorefrontPageProps) {
  const [seller, setSeller] = useState<SellerProfile | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    setError('');
    apiRequest<{seller: SellerProfile; products: Product[]}>(`/api/sellers/${sellerId}`)
      .then((res) => {
        setSeller(res.seller);
        setProducts(res.products);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Unable to load storefront');
      })
      .finally(() => setLoading(false));
  }, [sellerId]);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-center text-sm text-slate-500">
        Loading storefront...
      </div>
    );
  }

  if (error || !seller) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <p className="text-base font-semibold text-[#0B1D39]">{error || 'Storefront not found'}</p>
        <button
          type="button"
          onClick={onBack}
          className="mt-4 px-5 py-2.5 bg-[#0B1D39] text-white text-sm font-semibold rounded-lg"
        >
          Back to Marketplace
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-20 space-y-10">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-[#0B1D39]"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Marketplace</span>
      </button>

      <div className="bg-[#0B1D39] text-white rounded-2xl p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <div className="flex items-center gap-3 text-xs text-orange-300">
            <span className="inline-flex items-center gap-1">
              <Store className="w-3.5 h-3.5" />
              Verified MarketHub Storefront
            </span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1 text-slate-300">
              <MapPin className="w-3.5 h-3.5" />
              {seller.location}
            </span>
          </div>
          <h1 className="font-display text-3xl font-bold">{seller.store_name}</h1>
          <p className="text-sm text-slate-300 leading-relaxed">{seller.description}</p>
        </div>

        <div className="flex items-center gap-8 shrink-0 border-t md:border-t-0 md:border-l border-white/15 pt-4 md:pt-0 md:pl-8">
          <div>
            <p className="text-xs text-slate-300">Catalog</p>
            <p className="font-mono text-2xl font-bold tabular-nums">{products.length}</p>
          </div>
          <div>
            <p className="text-xs text-slate-300">Store Rating</p>
            <p className="font-mono text-2xl font-bold tabular-nums flex items-center gap-1">
              <Star className="w-5 h-5 fill-[#EA580C] text-[#EA580C]" />
              {seller.rating > 0 ? seller.rating.toFixed(1) : 'New'}
            </p>
          </div>
        </div>
      </div>

      {products.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center text-sm text-slate-500">
          This storefront does not have any active products listed yet.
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
    </div>
  );
}
