import {useEffect, useState} from 'react';
import {AlertCircle, ArrowLeft, CheckCircle2, CreditCard, Lock, PackageCheck} from 'lucide-react';
import {apiRequest} from '../lib/api';
import {useAuth} from '../context/AuthContext';
import type {Address, Order} from '../types';

interface CheckoutPageProps {
  onBackToCatalog: () => void;
  onViewOrders: () => void;
}

export function CheckoutPage({onBackToCatalog, onViewOrders}: CheckoutPageProps) {
  const {user, cart, refreshCart, openAuthModal, showToast} = useAuth();

  const [addresses, setAddresses] = useState<Address[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<number | 'new'>('new');
  const [newAddress, setNewAddress] = useState({
    label: 'Home',
    full_name: user?.name || '',
    phone: user?.phone || '',
    line1: '',
    line2: '',
    city: '',
    state: '',
    postal_code: '',
    country: 'United States',
  });
  const [saveAddress, setSaveAddress] = useState(true);

  // Simulated Payment State
  const [paymentMethod, setPaymentMethod] = useState<'card' | 'wallet' | 'bank_transfer'>('card');
  const [cardNumber, setCardNumber] = useState('4242 4242 4242 4242');
  const [cardExpiry, setCardExpiry] = useState('09/29');
  const [cardCvc, setCardCvc] = useState('424');
  const [simulateOutcome, setSimulateOutcome] = useState<'success' | 'failure'>('success');
  const [notes, setNotes] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [checkoutError, setCheckoutError] = useState('');
  const [receipt, setReceipt] = useState<{
    checkout_group_id: string;
    total_charged: number;
    seller_order_count: number;
    orders: Order[];
  } | null>(null);

  useEffect(() => {
    if (!user) return;
    apiRequest<{addresses: Address[]}>('/api/addresses')
      .then((res) => {
        setAddresses(res.addresses);
        if (res.addresses.length > 0) {
          const def = res.addresses.find((a) => a.is_default) || res.addresses[0];
          setSelectedAddressId(def.id);
        }
      })
      .catch(() => {});
  }, [user]);

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold text-[#0B1D39]">Sign in to Checkout</h1>
        <p className="text-sm text-slate-600">
          Sign in to review your multi-seller shipments and complete simulated checkout.
        </p>
        <button
          type="button"
          onClick={() => openAuthModal('login')}
          className="px-6 py-3 bg-[#EA580C] text-white text-sm font-semibold rounded-lg"
        >
          Sign In
        </button>
      </div>
    );
  }

  // Receipt Confirmation View
  if (receipt) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
        <div className="bg-white border border-slate-200 rounded-2xl p-8 space-y-6">
          <div className="flex items-start gap-4">
            <CheckCircle2 className="w-10 h-10 text-emerald-600 shrink-0" />
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
                Payment Confirmed · Group {receipt.checkout_group_id}
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0B1D39] mt-1">
                Thank you! {receipt.seller_order_count} seller order
                {receipt.seller_order_count === 1 ? '' : 's'} placed.
              </h1>
              <p className="text-sm text-slate-600 mt-1">
                Total charged via simulated gateway:{' '}
                <span className="font-mono font-semibold text-[#0B1D39] tabular-nums">
                  ${receipt.total_charged.toFixed(2)}
                </span>
                . Each seller fulfills and tracks their order independently.
              </p>
            </div>
          </div>

          <div className="space-y-4 pt-4 border-t border-slate-200">
            {receipt.orders.map((order) => (
              <div
                key={order.id}
                className="border border-slate-200 rounded-xl p-5 bg-[#F7F8FA] space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-mono text-sm font-bold text-[#0B1D39]">
                      {order.order_number}
                    </p>
                    <p className="text-xs text-slate-600">
                      Seller: <span className="font-semibold">{order.seller_name}</span>
                      {order.payment?.transaction_ref && (
                        <> · Ref {order.payment.transaction_ref}</>
                      )}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="text-xs font-semibold text-emerald-700 capitalize">
                      {order.status}
                    </span>
                    <p className="font-mono text-sm font-bold text-[#0B1D39] tabular-nums">
                      ${order.total_amount.toFixed(2)}
                    </p>
                  </div>
                </div>

                <ul className="divide-y divide-slate-200 text-xs">
                  {order.items.map((item) => (
                    <li key={item.id} className="py-2 flex justify-between gap-4">
                      <span className="text-slate-700">
                        {item.product_title} × {item.quantity}
                      </span>
                      <span className="font-mono text-[#0B1D39] tabular-nums">
                        ${item.line_total.toFixed(2)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <button
              type="button"
              onClick={onViewOrders}
              className="px-6 py-3 bg-[#EA580C] hover:bg-[#C2410C] text-white text-sm font-semibold rounded-lg transition-colors"
            >
              Track Orders in Dashboard
            </button>
            <button
              type="button"
              onClick={onBackToCatalog}
              className="px-5 py-3 bg-white border border-slate-300 hover:border-[#0B1D39] text-[#0B1D39] text-sm font-semibold rounded-lg transition-colors"
            >
              Continue Shopping
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!cart || cart.items.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <PackageCheck className="w-10 h-10 text-slate-400 mx-auto" />
        <h1 className="font-display text-2xl font-bold text-[#0B1D39]">Your cart is empty</h1>
        <p className="text-sm text-slate-600">
          Add products from one or more sellers before checking out.
        </p>
        <button
          type="button"
          onClick={onBackToCatalog}
          className="px-6 py-3 bg-[#0B1D39] text-white text-sm font-semibold rounded-lg"
        >
          Explore Catalog
        </button>
      </div>
    );
  }

  const handleCheckoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCheckoutError('');
    setSubmitting(true);

    try {
      const payload: Record<string, unknown> = {
        payment_method: paymentMethod,
        card_number: cardNumber,
        simulate_outcome: simulateOutcome,
        notes,
      };

      if (selectedAddressId !== 'new') {
        payload.address_id = selectedAddressId;
      } else {
        payload.shipping_address = newAddress;
        payload.save_address = saveAddress;
      }

      const res = await apiRequest<{
        checkout_group_id: string;
        total_charged: number;
        seller_order_count: number;
        orders: Order[];
      }>('/api/checkout', {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      setReceipt(res);
      await refreshCart();
      showToast('Checkout complete! Orders created.');
    } catch (err) {
      setCheckoutError(err instanceof Error ? err.message : 'Checkout failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-20 space-y-8">
      <button
        type="button"
        onClick={onBackToCatalog}
        className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-[#0B1D39]"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Shopping</span>
      </button>

      <div>
        <h1 className="font-display text-3xl font-bold text-[#0B1D39]">Multi-Seller Checkout</h1>
        <p className="text-sm text-slate-600 mt-1">
          Your cart contains items from {cart.seller_count} seller
          {cart.seller_count === 1 ? '' : 's'}. One payment will generate{' '}
          {cart.seller_count} independent seller order{cart.seller_count === 1 ? '' : 's'}.
        </p>
      </div>

      {checkoutError && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 flex items-start gap-3 text-sm text-red-800">
          <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">Payment Simulation Declined / Error</p>
            <p className="text-xs mt-0.5">{checkoutError}</p>
          </div>
        </div>
      )}

      <form onSubmit={handleCheckoutSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-6">
          {/* 1. Shipping Address */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-[#0B1D39]">1. Shipping Address</h2>

            {addresses.length > 0 && (
              <div className="space-y-2.5">
                {addresses.map((addr) => (
                  <label
                    key={addr.id}
                    className={`flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer transition-colors ${
                      selectedAddressId === addr.id
                        ? 'border-[#EA580C] bg-orange-50/30'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <input
                      type="radio"
                      name="shippingAddress"
                      checked={selectedAddressId === addr.id}
                      onChange={() => setSelectedAddressId(addr.id)}
                      className="mt-1 accent-[#EA580C]"
                    />
                    <div className="text-xs space-y-0.5">
                      <p className="font-semibold text-[#0B1D39]">
                        {addr.label} · {addr.full_name}
                        {addr.is_default && (
                          <span className="ml-2 text-[#EA580C]">(Default)</span>
                        )}
                      </p>
                      <p className="text-slate-600">
                        {addr.line1}
                        {addr.line2 ? `, ${addr.line2}` : ''}, {addr.city}, {addr.state}{' '}
                        {addr.postal_code}
                      </p>
                      <p className="text-slate-500">{addr.phone}</p>
                    </div>
                  </label>
                ))}

                <label
                  className={`flex items-center gap-3 p-3.5 rounded-xl border cursor-pointer transition-colors ${
                    selectedAddressId === 'new'
                      ? 'border-[#EA580C] bg-orange-50/30'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <input
                    type="radio"
                    name="shippingAddress"
                    checked={selectedAddressId === 'new'}
                    onChange={() => setSelectedAddressId('new')}
                    className="accent-[#EA580C]"
                  />
                  <span className="text-xs font-semibold text-[#0B1D39]">
                    Use a new shipping address
                  </span>
                </label>
              </div>
            )}

            {selectedAddressId === 'new' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={newAddress.full_name}
                    onChange={(e) => setNewAddress({...newAddress, full_name: e.target.value})}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    required
                    value={newAddress.phone}
                    onChange={(e) => setNewAddress({...newAddress, phone: e.target.value})}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Street Address
                  </label>
                  <input
                    type="text"
                    required
                    value={newAddress.line1}
                    onChange={(e) => setNewAddress({...newAddress, line1: e.target.value})}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">City</label>
                  <input
                    type="text"
                    required
                    value={newAddress.city}
                    onChange={(e) => setNewAddress({...newAddress, city: e.target.value})}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">State</label>
                    <input
                      type="text"
                      required
                      value={newAddress.state}
                      onChange={(e) => setNewAddress({...newAddress, state: e.target.value})}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Postal Code
                    </label>
                    <input
                      type="text"
                      required
                      value={newAddress.postal_code}
                      onChange={(e) => setNewAddress({...newAddress, postal_code: e.target.value})}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                </div>
                <label className="sm:col-span-2 inline-flex items-center gap-2 text-xs text-slate-600 pt-1">
                  <input
                    type="checkbox"
                    checked={saveAddress}
                    onChange={(e) => setSaveAddress(e.target.checked)}
                    className="accent-[#EA580C]"
                  />
                  <span>Save this address to my account</span>
                </label>
              </div>
            )}
          </div>

          {/* 2. Simulated Payment System */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[#0B1D39]">
                2. Simulated Payment Gateway
              </h2>
              <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                <Lock className="w-3.5 h-3.5" />
                Sandbox Mode (No real charges)
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  {id: 'card', label: 'Credit / Debit Card'},
                  {id: 'wallet', label: 'Digital Wallet'},
                  {id: 'bank_transfer', label: 'Bank Transfer'},
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setPaymentMethod(m.id)}
                  className={`py-2.5 px-3 text-xs font-semibold rounded-lg border transition-colors ${
                    paymentMethod === m.id
                      ? 'border-[#0B1D39] bg-[#0B1D39] text-white'
                      : 'border-slate-200 text-slate-600 hover:border-slate-300'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            {paymentMethod === 'card' && (
              <div className="space-y-3">
                <div className="flex flex-wrap gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setCardNumber('4242 4242 4242 4242');
                      setSimulateOutcome('success');
                    }}
                    className="px-2.5 py-1 rounded border border-emerald-200 bg-emerald-50 text-emerald-800 font-medium"
                  >
                    Use Test Success Card (•••• 4242)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCardNumber('4000 0000 0000 0002');
                      setSimulateOutcome('failure');
                    }}
                    className="px-2.5 py-1 rounded border border-red-200 bg-red-50 text-red-800 font-medium"
                  >
                    Use Test Declined Card (•••• 0002)
                  </button>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Test Card Number
                  </label>
                  <div className="relative">
                    <CreditCard className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      value={cardNumber}
                      onChange={(e) => setCardNumber(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Expiry
                    </label>
                    <input
                      type="text"
                      required
                      value={cardExpiry}
                      onChange={(e) => setCardExpiry(e.target.value)}
                      className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Security Code
                    </label>
                    <input
                      type="text"
                      required
                      value={cardCvc}
                      onChange={(e) => setCardCvc(e.target.value)}
                      className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Explicit Payment Simulation Outcome Selector */}
            <div className="p-3.5 rounded-xl bg-[#F7F8FA] border border-slate-200 space-y-2">
              <p className="text-xs font-semibold text-[#0B1D39]">
                Simulated Gateway Response
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                  <input
                    type="radio"
                    name="simOutcome"
                    checked={simulateOutcome === 'success'}
                    onChange={() => setSimulateOutcome('success')}
                    className="accent-emerald-600"
                  />
                  <span>Simulate Payment Success</span>
                </label>
                <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                  <input
                    type="radio"
                    name="simOutcome"
                    checked={simulateOutcome === 'failure'}
                    onChange={() => setSimulateOutcome('failure')}
                    className="accent-red-600"
                  />
                  <span>Simulate Payment Failure (Decline)</span>
                </label>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Delivery Instructions (Optional)
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Gate code, leave at front desk, etc."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>
        </div>

        {/* Right Column: Seller-wise Order Split Summary */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 space-y-5 lg:sticky lg:top-24">
          <h2 className="font-display text-lg font-bold text-[#0B1D39]">
            Seller-Wise Order Breakdown
          </h2>

          <div className="space-y-4">
            {cart.seller_groups.map((grp, idx) => (
              <div
                key={grp.seller_id}
                className="p-4 rounded-xl bg-[#F7F8FA] border border-slate-200 space-y-2"
              >
                <div className="flex items-center justify-between text-xs font-semibold text-[#0B1D39]">
                  <span>
                    Order #{idx + 1} · {grp.seller_name}
                  </span>
                  <span className="font-mono tabular-nums">
                    ${(grp.subtotal + grp.shipping_fee + grp.subtotal * 0.08).toFixed(2)}
                  </span>
                </div>
                <ul className="space-y-1 text-xs text-slate-600">
                  {grp.items.map((item) => (
                    <li key={item.id} className="flex justify-between gap-2">
                      <span className="truncate">
                        {item.product?.title} × {item.quantity}
                      </span>
                      <span className="font-mono tabular-nums shrink-0">
                        ${item.line_total.toFixed(2)}
                      </span>
                    </li>
                  ))}
                </ul>
                <div className="flex justify-between text-[11px] text-slate-500 pt-1 border-t border-slate-200">
                  <span>Shipping</span>
                  <span className="font-mono tabular-nums">
                    {grp.shipping_fee === 0 ? 'Free' : `$${grp.shipping_fee.toFixed(2)}`}
                  </span>
                </div>
              </div>
            ))}
          </div>

          <div className="space-y-2 text-sm pt-2 border-t border-slate-200">
            <div className="flex justify-between text-slate-600">
              <span>Items Subtotal</span>
              <span className="font-mono tabular-nums">${cart.subtotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Combined Seller Shipping</span>
              <span className="font-mono tabular-nums">${cart.shipping_total.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Estimated Tax (8%)</span>
              <span className="font-mono tabular-nums">${cart.tax_total.toFixed(2)}</span>
            </div>
            <div className="flex justify-between font-display text-lg font-bold text-[#0B1D39] pt-2 border-t border-slate-200">
              <span>Total to Pay</span>
              <span className="font-mono tabular-nums">${cart.grand_total.toFixed(2)}</span>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 px-6 bg-[#EA580C] hover:bg-[#C2410C] text-white text-sm font-semibold rounded-lg transition-colors disabled:opacity-60"
          >
            {submitting
              ? 'Processing Simulated Payment...'
              : `Pay $${cart.grand_total.toFixed(2)} & Place ${cart.seller_count} Order${
                  cart.seller_count === 1 ? '' : 's'
                }`}
          </button>
        </div>
      </form>
    </div>
  );
}
