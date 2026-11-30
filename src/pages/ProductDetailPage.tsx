import {useEffect, useState} from 'react';
import {ArrowLeft, Check, Minus, Plus, ShoppingBag, Star, Store} from 'lucide-react';
import {apiRequest} from '../lib/api';
import {useAuth} from '../context/AuthContext';
import type {Product, Review, SellerProfile} from '../types';
import {ProductImage} from '../components/ProductImage';
import {ProductCard} from '../components/ProductCard';

interface ProductDetailPageProps {
  productId: number;
  onBack: () => void;
  onSelectProduct: (id: number) => void;
  onSelectSeller: (id: number) => void;
}

export function ProductDetailPage({
  productId,
  onBack,
  onSelectProduct,
  onSelectSeller,
}: ProductDetailPageProps) {
  const {user, addToCart, openAuthModal, showToast} = useAuth();
  const [product, setProduct] = useState<Product | null>(null);
  const [seller, setSeller] = useState<SellerProfile | null>(null);
  const [related, setRelated] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [adding, setAdding] = useState(false);

  // Review form
  const [rating, setRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  const loadProduct = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest<{
        product: Product;
        seller: SellerProfile;
        related_products: Product[];
      }>(`/api/products/${productId}`);
      setProduct(res.product);
      setSeller(res.seller);
      setRelated(res.related_products);
      setQuantity(1);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load product');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProduct();
    window.scrollTo({top: 0, behavior: 'smooth'});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productId]);

  const handleAdd = async () => {
    if (!product || product.stock <= 0 || adding) return;
    setAdding(true);
    try {
      await addToCart(product.id, quantity);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to add to cart', 'error');
    } finally {
      setAdding(false);
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      openAuthModal('login');
      return;
    }
    setSubmittingReview(true);
    try {
      const res = await apiRequest<{
        review: Review;
        rating_avg: number;
        review_count: number;
      }>(`/api/products/${productId}/reviews`, {
        method: 'POST',
        body: JSON.stringify({
          rating,
          title: reviewTitle,
          comment: reviewComment,
        }),
      });

      setProduct((prev) => {
        if (!prev) return prev;
        const existingIdx = (prev.reviews || []).findIndex((r) => r.user_id === res.review.user_id);
        const updatedReviews = [...(prev.reviews || [])];
        if (existingIdx >= 0) {
          updatedReviews[existingIdx] = res.review;
        } else {
          updatedReviews.unshift(res.review);
        }
        return {
          ...prev,
          rating_avg: res.rating_avg,
          review_count: res.review_count,
          reviews: updatedReviews,
        };
      });
      setReviewTitle('');
      setReviewComment('');
      showToast('Review published');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to submit review', 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 animate-pulse">
          <div className="lg:col-span-7 aspect-[4/3] bg-slate-200 rounded-2xl" />
          <div className="lg:col-span-5 space-y-4">
            <div className="h-4 w-1/3 bg-slate-200 rounded" />
            <div className="h-8 w-3/4 bg-slate-200 rounded" />
            <div className="h-24 w-full bg-slate-200 rounded" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <p className="font-display text-lg font-semibold text-[#0B1D39]">
          {error || 'Product not found'}
        </p>
        <button
          type="button"
          onClick={onBack}
          className="mt-4 px-5 py-2.5 bg-[#0B1D39] text-white text-sm font-semibold rounded-lg"
        >
          Back to Catalog
        </button>
      </div>
    );
  }

  const specsEntries = Object.entries(product.specs || {});
  const reviews = product.reviews || [];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-20 space-y-16">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-[#0B1D39]"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Marketplace</span>
      </button>

      {/* Main Contiguous Purchase Module */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Sticky Gallery Left */}
        <div className="lg:col-span-7 lg:sticky lg:top-24">
          <div className="aspect-[4/3] rounded-2xl overflow-hidden bg-[#F2F0EB] border border-slate-200">
            <ProductImage
              src={product.image_url}
              alt={product.title}
              className="w-full h-full object-cover"
            />
          </div>
        </div>

        {/* Sticky Purchase Module Right */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <span>{product.category_name}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono">SKU {product.sku}</span>
            </div>

            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0B1D39] leading-tight">
              {product.title}
            </h1>

            <div className="flex flex-wrap items-center gap-4 pt-1 text-sm">
              <div className="flex items-center gap-1.5">
                <Star className="w-4 h-4 fill-[#EA580C] text-[#EA580C]" />
                <span className="font-semibold text-[#0B1D39] tabular-nums">
                  {product.rating_avg > 0 ? product.rating_avg.toFixed(1) : 'No ratings yet'}
                </span>
                <span className="text-slate-500 tabular-nums">
                  ({product.review_count} review{product.review_count === 1 ? '' : 's'})
                </span>
              </div>

              {seller && (
                <button
                  type="button"
                  onClick={() => onSelectSeller(seller.id)}
                  className="inline-flex items-center gap-1.5 text-slate-600 hover:text-[#EA580C] font-medium"
                >
                  <Store className="w-4 h-4" />
                  <span>{seller.store_name}</span>
                </button>
              )}
            </div>
          </div>

          <div className="flex items-baseline gap-3 py-4 border-y border-slate-100">
            <span className="font-mono text-3xl font-bold text-[#0B1D39] tabular-nums">
              ${product.price.toFixed(2)}
            </span>
            {product.compare_at_price && product.compare_at_price > product.price && (
              <span className="font-mono text-base text-slate-400 line-through tabular-nums">
                ${product.compare_at_price.toFixed(2)}
              </span>
            )}
            <span
              className={`ml-auto text-xs font-semibold tabular-nums ${
                product.stock <= 0
                  ? 'text-red-600'
                  : product.stock <= 5
                  ? 'text-amber-700'
                  : 'text-emerald-700'
              }`}
            >
              {product.stock <= 0
                ? 'Out of Stock'
                : `${product.stock} available in stock`}
            </span>
          </div>

          <p className="text-sm text-slate-600 leading-relaxed">{product.description}</p>

          {/* Quantity & Buy CTA */}
          <div className="flex items-center gap-3 pt-2">
            <div className="inline-flex items-center border border-slate-300 rounded-lg bg-white">
              <button
                type="button"
                disabled={quantity <= 1}
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                aria-label="Decrease quantity"
                className="px-3 py-2.5 text-slate-600 hover:text-[#0B1D39] disabled:opacity-40"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="px-4 font-mono text-sm font-semibold tabular-nums">
                {quantity}
              </span>
              <button
                type="button"
                disabled={product.stock <= quantity}
                onClick={() => setQuantity((q) => Math.min(product.stock, q + 1))}
                aria-label="Increase quantity"
                className="px-3 py-2.5 text-slate-600 hover:text-[#0B1D39] disabled:opacity-40"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              disabled={product.stock <= 0 || adding}
              onClick={handleAdd}
              className="flex-1 inline-flex items-center justify-center gap-2 py-3 px-6 bg-[#EA580C] hover:bg-[#C2410C] text-white text-sm font-semibold rounded-lg transition-colors disabled:bg-slate-200 disabled:text-slate-400"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>
                {product.stock <= 0 ? 'Currently Sold Out' : adding ? 'Adding...' : 'Add to Cart'}
              </span>
            </button>
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-500">
            <Check className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>Ships directly from {product.seller_name} · Free seller shipping over $150</span>
          </div>

          {specsEntries.length > 0 && (
            <div className="pt-4 border-t border-slate-100">
              <h2 className="font-display text-sm font-bold text-[#0B1D39] mb-3">
                Specifications
              </h2>
              <dl className="divide-y divide-slate-100 text-xs">
                {specsEntries.map(([key, val]) => (
                  <div key={key} className="py-2 flex justify-between gap-4">
                    <dt className="text-slate-500">{key}</dt>
                    <dd className="font-medium text-[#0B1D39] text-right">{String(val)}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
        </div>
      </div>

      {/* Reviews & Ratings Section */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 pt-8 border-t border-slate-200">
        <div className="lg:col-span-5 space-y-6">
          <div>
            <h2 className="font-display text-xl font-bold text-[#0B1D39]">Customer Reviews</h2>
            <p className="text-sm text-slate-600 mt-1">
              {product.review_count > 0
                ? `Rated ${product.rating_avg.toFixed(1)} out of 5 across ${product.review_count} verified reviews.`
                : 'Be the first customer to review this item.'}
            </p>
          </div>

          <form
            onSubmit={handleReviewSubmit}
            className="bg-white border border-slate-200 rounded-xl p-5 space-y-4"
          >
            <h3 className="font-display text-base font-semibold text-[#0B1D39]">
              Write a Product Review
            </h3>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Rating
              </label>
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((starVal) => (
                  <button
                    key={starVal}
                    type="button"
                    onClick={() => setRating(starVal)}
                    aria-label={`Rate ${starVal} stars`}
                    className="p-1"
                  >
                    <Star
                      className={`w-5 h-5 ${
                        starVal <= rating
                          ? 'fill-[#EA580C] text-[#EA580C]'
                          : 'text-slate-300'
                      }`}
                    />
                  </button>
                ))}
                <span className="ml-2 font-mono text-xs text-slate-600 tabular-nums">
                  {rating}/5
                </span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Headline
              </label>
              <input
                type="text"
                required
                minLength={2}
                value={reviewTitle}
                onChange={(e) => setReviewTitle(e.target.value)}
                placeholder="Summarize your experience"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#EA580C]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Review Details
              </label>
              <textarea
                rows={3}
                required
                minLength={5}
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder="Share build quality, performance, or fit notes..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#EA580C]"
              />
            </div>

            <button
              type="submit"
              disabled={submittingReview}
              className="w-full py-2.5 px-4 bg-[#0B1D39] hover:bg-[#163056] text-white text-xs font-semibold rounded-lg transition-colors disabled:opacity-60"
            >
              {user
                ? submittingReview
                  ? 'Publishing...'
                  : 'Submit Review'
                : 'Sign In to Write a Review'}
            </button>
          </form>
        </div>

        <div className="lg:col-span-7 space-y-4">
          {reviews.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-500">
              No reviews yet for this product.
            </div>
          ) : (
            reviews.map((rev) => (
              <div
                key={rev.id}
                className="bg-white border border-slate-200 rounded-xl p-5 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1">
                    {Array.from({length: 5}).map((_, i) => (
                      <Star
                        key={i}
                        className={`w-3.5 h-3.5 ${
                          i < rev.rating ? 'fill-[#EA580C] text-[#EA580C]' : 'text-slate-200'
                        }`}
                      />
                    ))}
                  </div>
                  <span className="text-xs text-slate-400 tabular-nums">
                    {new Date(rev.created_at).toLocaleDateString()}
                  </span>
                </div>
                <h4 className="font-display text-sm font-bold text-[#0B1D39]">{rev.title}</h4>
                <p className="text-sm text-slate-600 leading-relaxed">{rev.comment}</p>
                <p className="text-xs text-slate-500 pt-1">By {rev.author_name}</p>
              </div>
            ))
          )}
        </div>
      </section>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="pt-8 border-t border-slate-200">
          <h2 className="font-display text-xl font-bold text-[#0B1D39] mb-6">
            More in {product.category_name}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {related.map((item) => (
              <ProductCard
                key={item.id}
                product={item}
                onSelectProduct={onSelectProduct}
                onSelectSeller={onSelectSeller}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
