import {useEffect, useState} from 'react';
import {CheckCircle2, MapPin, Package, Plus, Trash2, Truck, User as UserIcon} from 'lucide-react';
import {apiRequest} from '../lib/api';
import {useAuth} from '../context/AuthContext';
import type {Address, Order} from '../types';
import {ProductImage} from '../components/ProductImage';

interface CustomerDashboardProps {
  initialTab?: 'orders' | 'profile';
  onBrowseCatalog: () => void;
  onSelectProduct: (productId: number) => void;
}

const TRACKING_STEPS = ['confirmed', 'processing', 'shipped', 'delivered'] as const;

export function CustomerDashboard({
  initialTab = 'orders',
  onBrowseCatalog,
  onSelectProduct,
}: CustomerDashboardProps) {
  const {user, refreshUser, showToast} = useAuth();
  const [tab, setTab] = useState<'orders' | 'profile'>(initialTab);
  const [orders, setOrders] = useState<Order[]>([]);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [loading, setLoading] = useState(true);

  // Profile form
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [savingProfile, setSavingProfile] = useState(false);

  // Address form
  const [showAddrForm, setShowAddrForm] = useState(false);
  const [editingAddrId, setEditingAddrId] = useState<number | null>(null);
  const [addrForm, setAddrForm] = useState({
    label: 'Home',
    full_name: user?.name || '',
    phone: user?.phone || '',
    line1: '',
    line2: '',
    city: '',
    state: '',
    postal_code: '',
    country: 'United States',
    is_default: false,
  });

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [ordRes, addrRes] = await Promise.all([
        apiRequest<{orders: Order[]}>('/api/orders'),
        apiRequest<{addresses: Address[]}>('/api/addresses'),
      ]);
      setOrders(ordRes.orders);
      setAddresses(addrRes.addresses);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to load account data', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      setName(user.name);
      setPhone(user.phone || '');
      loadData();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const handleCancelOrder = async (orderId: number) => {
    try {
      const res = await apiRequest<{order: Order}>(`/api/orders/${orderId}/cancel`, {
        method: 'POST',
      });
      setOrders((prev) => prev.map((o) => (o.id === orderId ? res.order : o)));
      showToast(`Order ${res.order.order_number} cancelled and refunded`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to cancel order', 'error');
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await apiRequest('/api/auth/profile', {
        method: 'PUT',
        body: JSON.stringify({name, phone}),
      });
      await refreshUser();
      showToast('Profile updated');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to update profile', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSaveAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingAddrId) {
        const res = await apiRequest<{address: Address}>(`/api/addresses/${editingAddrId}`, {
          method: 'PUT',
          body: JSON.stringify(addrForm),
        });
        setAddresses((prev) =>
          prev.map((a) => (a.id === editingAddrId ? res.address : a))
        );
        showToast('Address updated');
      } else {
        const res = await apiRequest<{address: Address}>('/api/addresses', {
          method: 'POST',
          body: JSON.stringify(addrForm),
        });
        setAddresses((prev) => [res.address, ...prev]);
        showToast('Address saved');
      }
      setShowAddrForm(false);
      setEditingAddrId(null);
      loadData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save address', 'error');
    }
  };

  const handleDeleteAddress = async (id: number) => {
    try {
      await apiRequest(`/api/addresses/${id}`, {method: 'DELETE'});
      setAddresses((prev) => prev.filter((a) => a.id !== id));
      showToast('Address deleted');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to delete address', 'error');
    }
  };

  if (!user) return null;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-20">
      <div className="flex flex-col lg:flex-row gap-8 items-start">
        {/* Sidebar */}
        <aside className="w-full lg:w-64 shrink-0 bg-white border border-slate-200 rounded-xl p-4 space-y-1">
          <div className="px-3 py-3 border-b border-slate-100 mb-2">
            <p className="font-display text-sm font-bold text-[#0B1D39] truncate">{user.name}</p>
            <p className="text-xs text-slate-500 truncate">{user.email}</p>
          </div>
          <button
            type="button"
            onClick={() => setTab('orders')}
            className={`w-full flex items-center gap-2.5 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors ${
              tab === 'orders'
                ? 'bg-[#0B1D39] text-white'
                : 'text-slate-600 hover:bg-slate-50 hover:text-[#0B1D39]'
            }`}
          >
            <Package className="w-4 h-4" />
            <span>Orders & Tracking</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('profile')}
            className={`w-full flex items-center gap-2.5 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors ${
              tab === 'profile'
                ? 'bg-[#0B1D39] text-white'
                : 'text-slate-600 hover:bg-slate-50 hover:text-[#0B1D39]'
            }`}
          >
            <UserIcon className="w-4 h-4" />
            <span>Profile & Addresses</span>
          </button>
        </aside>

        {/* Main Content */}
        <main className="flex-1 w-full space-y-6">
          {tab === 'orders' ? (
            <>
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h1 className="font-display text-2xl font-bold text-[#0B1D39]">
                    Order History & Tracking
                  </h1>
                  <p className="text-sm text-slate-600 mt-0.5">
                    Each seller fulfills their portion of multi-vendor checkouts independently.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onBrowseCatalog}
                  className="px-4 py-2 bg-[#EA580C] hover:bg-[#C2410C] text-white text-xs font-semibold rounded-lg whitespace-nowrap"
                >
                  Shop More
                </button>
              </div>

              {loading ? (
                <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-500">
                  Loading orders...
                </div>
              ) : orders.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-3">
                  <Truck className="w-10 h-10 text-slate-300 mx-auto" />
                  <p className="font-display text-base font-semibold text-[#0B1D39]">
                    No orders placed yet
                  </p>
                  <p className="text-sm text-slate-500">
                    When you complete checkout, each seller&apos;s shipment and tracking status will appear here.
                  </p>
                  <button
                    type="button"
                    onClick={onBrowseCatalog}
                    className="px-5 py-2.5 bg-[#0B1D39] text-white text-xs font-semibold rounded-lg"
                  >
                    Browse Catalog
                  </button>
                </div>
              ) : (
                <div className="space-y-5">
                  {orders.map((order) => {
                    const currentStepIdx = TRACKING_STEPS.indexOf(
                      order.status as (typeof TRACKING_STEPS)[number]
                    );

                    return (
                      <div
                        key={order.id}
                        className="bg-white border border-slate-200 rounded-xl overflow-hidden"
                      >
                        <div className="px-6 py-4 bg-[#F7F8FA] border-b border-slate-200 flex flex-wrap items-center justify-between gap-4 text-xs">
                          <div className="flex flex-wrap items-center gap-4">
                            <div>
                              <span className="text-slate-500 block">Order Number</span>
                              <span className="font-mono font-bold text-[#0B1D39]">
                                {order.order_number}
                              </span>
                            </div>
                            <div>
                              <span className="text-slate-500 block">Seller Storefront</span>
                              <span className="font-semibold text-[#0B1D39]">
                                {order.seller_name}
                              </span>
                            </div>
                            <div>
                              <span className="text-slate-500 block">Placed</span>
                              <span className="text-slate-700 tabular-nums">
                                {new Date(order.created_at).toLocaleDateString()}
                              </span>
                            </div>
                            {order.tracking_number && (
                              <div>
                                <span className="text-slate-500 block">Tracking #</span>
                                <span className="font-mono font-medium text-[#EA580C]">
                                  {order.tracking_number}
                                </span>
                              </div>
                            )}
                          </div>

                          <div className="flex items-center gap-4">
                            <div className="text-right">
                              <span className="text-slate-500 block">Total</span>
                              <span className="font-mono text-sm font-bold text-[#0B1D39] tabular-nums">
                                ${order.total_amount.toFixed(2)}
                              </span>
                            </div>
                            {(order.status === 'pending' || order.status === 'confirmed') && (
                              <button
                                type="button"
                                onClick={() => handleCancelOrder(order.id)}
                                className="px-3 py-1.5 border border-red-200 text-red-600 hover:bg-red-50 rounded-lg font-semibold"
                              >
                                Cancel Order
                              </button>
                            )}
                          </div>
                        </div>

                        <div className="p-6 space-y-5">
                          {/* Tracking Timeline */}
                          {order.status === 'cancelled' ? (
                            <div className="text-xs font-semibold text-red-600">
                              Order Cancelled · Payment Status: {order.payment?.status || 'refunded'}
                            </div>
                          ) : (
                            <div className="grid grid-cols-4 gap-2">
                              {TRACKING_STEPS.map((step, idx) => {
                                const done = currentStepIdx >= idx;
                                return (
                                  <div key={step} className="space-y-1.5">
                                    <div
                                      className={`h-1.5 rounded-full ${
                                        done ? 'bg-[#EA580C]' : 'bg-slate-200'
                                      }`}
                                    />
                                    <div className="flex items-center gap-1 text-xs">
                                      {done && (
                                        <CheckCircle2 className="w-3.5 h-3.5 text-[#EA580C] shrink-0" />
                                      )}
                                      <span
                                        className={`capitalize ${
                                          done
                                            ? 'font-semibold text-[#0B1D39]'
                                            : 'text-slate-400'
                                        }`}
                                      >
                                        {step}
                                      </span>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}

                          <div className="divide-y divide-slate-100">
                            {order.items.map((item) => (
                              <div
                                key={item.id}
                                className="py-3 flex items-center justify-between gap-4"
                              >
                                <div className="flex items-center gap-3 min-w-0">
                                  <div className="w-14 h-12 rounded-lg overflow-hidden bg-slate-100 border border-slate-200 shrink-0">
                                    <ProductImage
                                      src={item.product_image}
                                      alt={item.product_title}
                                      className="w-full h-full object-cover"
                                    />
                                  </div>
                                  <div className="min-w-0">
                                    <button
                                      type="button"
                                      onClick={() => onSelectProduct(item.product_id)}
                                      className="text-sm font-semibold text-[#0B1D39] hover:text-[#EA580C] truncate block text-left"
                                    >
                                      {item.product_title}
                                    </button>
                                    <p className="font-mono text-xs text-slate-500 tabular-nums">
                                      Qty {item.quantity} × ${item.unit_price.toFixed(2)}
                                    </p>
                                  </div>
                                </div>
                                <span className="font-mono text-sm font-semibold text-[#0B1D39] tabular-nums shrink-0">
                                  ${item.line_total.toFixed(2)}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          ) : (
            <div className="space-y-8">
              {/* Profile Details */}
              <form
                onSubmit={handleSaveProfile}
                className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
              >
                <h1 className="font-display text-xl font-bold text-[#0B1D39]">
                  Profile Information
                </h1>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Full Name
                    </label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Phone Number
                    </label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="px-5 py-2.5 bg-[#0B1D39] hover:bg-[#163056] text-white text-xs font-semibold rounded-lg"
                >
                  {savingProfile ? 'Saving...' : 'Save Profile'}
                </button>
              </form>

              {/* Saved Shipping Addresses */}
              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-xl font-bold text-[#0B1D39]">
                    Saved Shipping Addresses
                  </h2>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingAddrId(null);
                      setAddrForm({
                        label: 'Home',
                        full_name: user.name,
                        phone: user.phone || '',
                        line1: '',
                        line2: '',
                        city: '',
                        state: '',
                        postal_code: '',
                        country: 'United States',
                        is_default: addresses.length === 0,
                      });
                      setShowAddrForm((s) => !s);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#EA580C] text-white text-xs font-semibold rounded-lg"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Address</span>
                  </button>
                </div>

                {showAddrForm && (
                  <form
                    onSubmit={handleSaveAddress}
                    className="p-4 bg-[#F7F8FA] border border-slate-200 rounded-xl grid grid-cols-1 sm:grid-cols-2 gap-3"
                  >
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Label</label>
                      <input
                        type="text"
                        required
                        value={addrForm.label}
                        onChange={(e) => setAddrForm({...addrForm, label: e.target.value})}
                        className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Recipient Name
                      </label>
                      <input
                        type="text"
                        required
                        value={addrForm.full_name}
                        onChange={(e) => setAddrForm({...addrForm, full_name: e.target.value})}
                        className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Phone</label>
                      <input
                        type="tel"
                        required
                        value={addrForm.phone}
                        onChange={(e) => setAddrForm({...addrForm, phone: e.target.value})}
                        className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Street Address
                      </label>
                      <input
                        type="text"
                        required
                        value={addrForm.line1}
                        onChange={(e) => setAddrForm({...addrForm, line1: e.target.value})}
                        className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">City</label>
                      <input
                        type="text"
                        required
                        value={addrForm.city}
                        onChange={(e) => setAddrForm({...addrForm, city: e.target.value})}
                        className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          State
                        </label>
                        <input
                          type="text"
                          required
                          value={addrForm.state}
                          onChange={(e) => setAddrForm({...addrForm, state: e.target.value})}
                          className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Postal Code
                        </label>
                        <input
                          type="text"
                          required
                          value={addrForm.postal_code}
                          onChange={(e) =>
                            setAddrForm({...addrForm, postal_code: e.target.value})
                          }
                          className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                        />
                      </div>
                    </div>
                    <label className="sm:col-span-2 inline-flex items-center gap-2 text-xs text-slate-700">
                      <input
                        type="checkbox"
                        checked={addrForm.is_default}
                        onChange={(e) => setAddrForm({...addrForm, is_default: e.target.checked})}
                        className="accent-[#EA580C]"
                      />
                      <span>Set as default shipping address</span>
                    </label>
                    <div className="sm:col-span-2 flex gap-2">
                      <button
                        type="submit"
                        className="px-4 py-2 bg-[#0B1D39] text-white text-xs font-semibold rounded-lg"
                      >
                        {editingAddrId ? 'Update Address' : 'Save Address'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowAddrForm(false)}
                        className="px-4 py-2 bg-white border border-slate-300 text-xs font-semibold rounded-lg"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                )}

                {addresses.length === 0 ? (
                  <p className="text-sm text-slate-500">No saved addresses yet.</p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {addresses.map((addr) => (
                      <div
                        key={addr.id}
                        className="p-4 border border-slate-200 rounded-xl flex justify-between items-start gap-3"
                      >
                        <div className="space-y-1 text-xs">
                          <div className="flex items-center gap-1.5 font-semibold text-[#0B1D39]">
                            <MapPin className="w-3.5 h-3.5 text-[#EA580C]" />
                            <span>{addr.label}</span>
                            {addr.is_default && (
                              <span className="text-[#EA580C]">(Default)</span>
                            )}
                          </div>
                          <p className="font-medium text-slate-800">{addr.full_name}</p>
                          <p className="text-slate-600">
                            {addr.line1}, {addr.city}, {addr.state} {addr.postal_code}
                          </p>
                          <p className="text-slate-500">{addr.phone}</p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingAddrId(addr.id);
                              setAddrForm({...addr});
                              setShowAddrForm(true);
                            }}
                            className="text-xs font-semibold text-[#0B1D39] hover:text-[#EA580C]"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteAddress(addr.id)}
                            aria-label="Delete address"
                            className="text-slate-400 hover:text-red-600"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
