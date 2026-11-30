import {useState} from 'react';
import {ShoppingBag, Star} from 'lucide-react';
import {useAuth} from '../context/AuthContext';
import type {Product} from '../types';
import {ProductImage} from './ProductImage';

interface ProductCardProps {
  product: Product;
  onSelectProduct: (productId: number) => void;
  onSelectSeller: (sellerId: number) => void;
}

export function ProductCard({
  product,
  onSelectProduct,
  onSelectSeller,
}: ProductCardProps) {
  const {addToCart, showToast} = useAuth();
  const [adding, setAdding] = useState(false);

  const handleAdd = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (product.stock <= 0 || adding) return;
    setAdding(true);
    try {
      await addToCart(product.id, 1);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to add item', 'error');
    } finally {
      setAdding(false);
    }
  };

  return (
    <article className="group bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
      <button
        type="button"
        onClick={() => onSelectProduct(product.id)}
        className="relative aspect-[4/3] w-full bg-[#F2F0EB] overflow-hidden text-left block"
      >
        <ProductImage
          src={product.image_url}
          alt={product.title}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
      </button>

      <div className="p-4 flex-1 flex flex-col">
        {/* Clean unboxed typographic metadata (no pill spam) */}
        <div className="flex items-center gap-1.5 text-xs text-slate-500 mb-1.5 truncate">
          <span className="font-medium text-slate-600 truncate">{product.category_name}</span>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onSelectSeller(product.seller_id);
            }}
            className="hover:text-[#0B1D39] hover:underline truncate"
          >
            {product.seller_name}
          </button>
        </div>

        <button
          type="button"
          onClick={() => onSelectProduct(product.id)}
          className="text-left font-display text-base font-semibold text-[#0B1D39] leading-snug line-clamp-2 hover:text-[#EA580C] transition-colors mb-2"
        >
          {product.title}
        </button>

        <div className="flex items-center justify-between text-xs text-slate-500 mb-4">
          <div className="flex items-center gap-1">
            <Star className="w-3.5 h-3.5 fill-[#EA580C] text-[#EA580C]" />
            <span className="font-medium text-[#0B1D39] tabular-nums">
              {product.rating_avg > 0 ? product.rating_avg.toFixed(1) : 'New'}
            </span>
            <span className="tabular-nums">({product.review_count})</span>
          </div>

          <span
            className={`font-medium tabular-nums ${
              product.stock <= 0
                ? 'text-red-600'
                : product.stock <= 5
                ? 'text-amber-700'
                : 'text-emerald-700'
            }`}
          >
            {product.stock <= 0
              ? 'Out of Stock'
              : product.stock <= 5
              ? `Low Stock (${product.stock})`
              : `In Stock (${product.stock})`}
          </span>
        </div>

        <div className="mt-auto pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
          <div className="flex items-baseline gap-2">
            <span className="font-mono text-base font-semibold text-[#0B1D39] tabular-nums">
              ${product.price.toFixed(2)}
            </span>
            {product.compare_at_price && product.compare_at_price > product.price && (
              <span className="font-mono text-xs text-slate-400 line-through tabular-nums">
                ${product.compare_at_price.toFixed(2)}
              </span>
            )}
          </div>

          <button
            type="button"
            disabled={product.stock <= 0 || adding}
            onClick={handleAdd}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 bg-[#0B1D39] text-white hover:bg-[#EA580C] disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>{product.stock <= 0 ? 'Sold Out' : adding ? 'Adding...' : 'Add to Cart'}</span>
          </button>
        </div>
      </div>
    </article>
  );
}
