import {Minus, Plus, ShoppingBag, Trash2, X} from 'lucide-react';
import {useAuth} from '../context/AuthContext';
import {ProductImage} from './ProductImage';

interface CartDrawerProps {
  onCheckout: () => void;
}

export function CartDrawer({onCheckout}: CartDrawerProps) {
  const {
    cart,
    isCartOpen,
    setIsCartOpen,
    updateCartQuantity,
    removeCartItem,
    clearCart,
    showToast,
  } = useAuth();

  if (!isCartOpen) return null;

  const handleQty = async (itemId: number, nextQty: number) => {
    try {
      await updateCartQuantity(itemId, nextQty);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to update quantity', 'error');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-[#0B1D39]/40 backdrop-blur-[2px]"
        onClick={() => setIsCartOpen(false)}
      />

      <aside className="relative w-full max-w-md bg-white h-full shadow-2xl flex flex-col z-10 border-l border-slate-200">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="font-display text-lg font-bold text-[#0B1D39]">Shopping Cart</h2>
            <p className="text-xs text-slate-500 tabular-nums">
              {cart?.item_count ?? 0} item(s) across {cart?.seller_count ?? 0} seller(s)
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsCartOpen(false)}
            aria-label="Close cart drawer"
            className="p-2 text-slate-500 hover:text-[#0B1D39] hover:bg-slate-100 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {!cart || cart.items.length === 0 ? (
            <div className="py-16 text-center">
              <ShoppingBag className="w-10 h-10 text-slate-300 mx-auto mb-3" strokeWidth={1.5} />
              <p className="font-display text-base font-semibold text-[#0B1D39]">
                Your cart is empty
              </p>
              <p className="text-sm text-slate-500 mt-1">
                Explore independent sellers and add curated items to begin checkout.
              </p>
            </div>
          ) : (
            cart.seller_groups.map((group, idx) => (
              <div key={group.seller_id} className="space-y-3 pb-5 border-b border-slate-200 last:border-b-0">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#0B1D39]">
                    Shipment {idx + 1} · {group.seller_name}
                  </span>
                  <span className="text-slate-500 tabular-nums">
                    {group.shipping_fee === 0
                      ? 'Free shipping'
                      : `Shipping $${group.shipping_fee.toFixed(2)}`}
                  </span>
                </div>

                <div className="space-y-3">
                  {group.items.map((item) => {
                    if (!item.product) return null;
                    return (
                      <div key={item.id} className="flex gap-3 items-start">
                        <div className="w-20 h-16 rounded-lg overflow-hidden bg-slate-100 shrink-0 border border-slate-200">
                          <ProductImage
                            src={item.product.image_url}
                            alt={item.product.title}
                            className="w-full h-full object-cover"
                          />
                        </div>

                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-[#0B1D39] truncate">
                            {item.product.title}
                          </p>
                          <p className="font-mono text-xs text-slate-500 tabular-nums mt-0.5">
                            ${item.product.price.toFixed(2)} each
                          </p>

                          <div className="flex items-center justify-between mt-2">
                            <div className="inline-flex items-center border border-slate-200 rounded-lg">
                              <button
                                type="button"
                                onClick={() => handleQty(item.id, item.quantity - 1)}
                                aria-label="Decrease quantity"
                                className="px-2 py-1 text-slate-600 hover:text-[#0B1D39]"
                              >
                                <Minus className="w-3 h-3" />
                              </button>
                              <span className="px-2.5 text-xs font-mono font-medium tabular-nums">
                                {item.quantity}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleQty(item.id, item.quantity + 1)}
                                aria-label="Increase quantity"
                                className="px-2 py-1 text-slate-600 hover:text-[#0B1D39]"
                              >
                                <Plus className="w-3 h-3" />
                              </button>
                            </div>

                            <div className="flex items-center gap-3">
                              <span className="font-mono text-sm font-semibold text-[#0B1D39] tabular-nums">
                                ${item.line_total.toFixed(2)}
                              </span>
                              <button
                                type="button"
                                onClick={() => removeCartItem(item.id)}
                                aria-label="Remove item"
                                className="text-slate-400 hover:text-red-600 transition-colors"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>

        {cart && cart.items.length > 0 && (
          <div className="px-6 py-5 border-t border-slate-200 bg-[#F7F8FA] space-y-3">
            {cart.seller_count > 1 && (
              <p className="text-xs text-slate-600 bg-white border border-slate-200 rounded-lg px-3 py-2">
                Items from {cart.seller_count} sellers will automatically generate{' '}
                {cart.seller_count} independent seller orders at checkout.
              </p>
            )}

            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span className="font-mono tabular-nums">${cart.subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Estimated Shipping</span>
                <span className="font-mono tabular-nums">${cart.shipping_total.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Estimated Tax (8%)</span>
                <span className="font-mono tabular-nums">${cart.tax_total.toFixed(2)}</span>
              </div>
              <div className="flex justify-between font-display text-base font-bold text-[#0B1D39] pt-2 border-t border-slate-200">
                <span>Total</span>
                <span className="font-mono tabular-nums">${cart.grand_total.toFixed(2)}</span>
              </div>
            </div>

            <div className="flex gap-3 pt-1">
              <button
                type="button"
                onClick={() => clearCart()}
                className="px-4 py-2.5 text-xs font-semibold text-slate-600 hover:text-[#0B1D39] border border-slate-300 bg-white rounded-lg transition-colors"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsCartOpen(false);
                  onCheckout();
                }}
                className="flex-1 py-2.5 px-4 bg-[#EA580C] hover:bg-[#C2410C] text-white text-sm font-semibold rounded-lg transition-colors"
              >
                Proceed to Checkout
              </button>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
