import {useEffect, useState} from 'react';
import {
  BarChart3,
  Clock,
  Edit3,
  Package,
  Plus,
  ShoppingBag,
  Trash2,
  Upload,
} from 'lucide-react';
import {apiRequest} from '../lib/api';
import {useAuth} from '../context/AuthContext';
import type {Category, Order, Product, SellerProfile} from '../types';
import {ProductImage} from '../components/ProductImage';

interface SellerDashboardProps {
  initialTab?: 'overview' | 'products' | 'orders';
}

interface SellerOverviewData {
  seller: SellerProfile;
  metrics: {
    total_revenue: number;
    total_orders: number;
    pending_fulfillment: number;
    active_products: number;
    low_stock_count: number;
  };
  orders_by_status: Record<string, number>;
  revenue_series: {label: string; revenue: number}[];
  top_products: {title: string; units: number; revenue: number}[];
  recent_orders: Order[];
}

export function SellerDashboard({initialTab = 'overview'}: SellerDashboardProps) {
  const {user, showToast} = useAuth();
  const [tab, setTab] = useState<'overview' | 'products' | 'orders'>(initialTab);
  const [overview, setOverview] = useState<SellerOverviewData | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  // Add / Edit Product Modal state
  const [showProductForm, setShowProductForm] = useState(false);
  const [editingProductId, setEditingProductId] = useState<number | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [savingProduct, setSavingProduct] = useState(false);
  const [productForm, setProductForm] = useState({
    title: '',
    description: '',
    category_id: '',
    price: '',
    compare_at_price: '',
    stock: '10',
    sku: '',
    image_url: '',
    is_active: true,
  });

  // Order status draft tracking inputs
  const [trackingDrafts, setTrackingDrafts] = useState<Record<number, string>>({});

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [ovRes, prodRes, ordRes, catRes] = await Promise.all([
        apiRequest<SellerOverviewData>('/api/seller/overview'),
        apiRequest<{products: Product[]}>('/api/seller/products'),
        apiRequest<{orders: Order[]}>('/api/seller/orders'),
        apiRequest<{categories: Category[]}>('/api/categories'),
      ]);
      setOverview(ovRes);
      setProducts(prodRes.products);
      setOrders(ordRes.orders);
      setCategories(catRes.categories);
      if (!productForm.category_id && catRes.categories.length > 0) {
        setProductForm((f) => ({...f, category_id: String(catRes.categories[0].id)}));
      }
      const initialDrafts: Record<number, string> = {};
      for (const o of ordRes.orders) {
        initialDrafts[o.id] = o.tracking_number || '';
      }
      setTrackingDrafts(initialDrafts);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to load seller dashboard', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user?.role === 'seller') {
      loadAll();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await apiRequest<{image_url: string}>('/api/seller/upload', {
        method: 'POST',
        body: formData,
      });
      setProductForm((prev) => ({...prev, image_url: res.image_url}));
      showToast('Product image uploaded');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Image upload failed', 'error');
    } finally {
      setUploadingImage(false);
    }
  };

  const openAddProduct = () => {
    setEditingProductId(null);
    setProductForm({
      title: '',
      description: '',
      category_id: categories[0] ? String(categories[0].id) : '',
      price: '',
      compare_at_price: '',
      stock: '15',
      sku: '',
      image_url: '',
      is_active: true,
    });
    setShowProductForm(true);
  };

  const openEditProduct = (p: Product) => {
    setEditingProductId(p.id);
    setProductForm({
      title: p.title,
      description: p.description,
      category_id: String(p.category_id),
      price: String(p.price),
      compare_at_price: p.compare_at_price ? String(p.compare_at_price) : '',
      stock: String(p.stock),
      sku: p.sku,
      image_url: p.image_url,
      is_active: p.is_active,
    });
    setShowProductForm(true);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProduct(true);
    try {
      const payload = {
        title: productForm.title,
        description: productForm.description,
        category_id: Number(productForm.category_id),
        price: Number(productForm.price),
        compare_at_price: productForm.compare_at_price
          ? Number(productForm.compare_at_price)
          : null,
        stock: Number(productForm.stock),
        sku: productForm.sku,
        image_url: productForm.image_url,
        is_active: productForm.is_active,
      };

      if (editingProductId) {
        await apiRequest(`/api/seller/products/${editingProductId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        showToast('Product updated');
      } else {
        await apiRequest('/api/seller/products', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        showToast('Product created');
      }
      setShowProductForm(false);
      await loadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save product', 'error');
    } finally {
      setSavingProduct(false);
    }
  };

  const handleDeleteProduct = async (id: number) => {
    try {
      const res = await apiRequest<{archived?: boolean; message?: string}>(
        `/api/seller/products/${id}`,
        {method: 'DELETE'}
      );
      showToast(res.message || 'Product removed');
      await loadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to delete product', 'error');
    }
  };

  const handleUpdateOrderStatus = async (orderId: number, status: string) => {
    try {
      const res = await apiRequest<{order: Order}>(`/api/seller/orders/${orderId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({
          status,
          tracking_number: trackingDrafts[orderId] || '',
        }),
      });
      setOrders((prev) => prev.map((o) => (o.id === orderId ? res.order : o)));
      setTrackingDrafts((prev) => ({...prev, [orderId]: res.order.tracking_number || ''}));
      showToast(`Order ${res.order.order_number} updated to ${res.order.status}`);
      loadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to update order', 'error');
    }
  };

  if (!user || user.role !== 'seller') return null;

  const sellerStatus = overview?.seller.status || user.seller?.status || 'pending';
  const maxRevenue = Math.max(
    1,
    ...(overview?.revenue_series.map((r) => r.revenue) || [1])
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-20">
      {sellerStatus !== 'approved' && (
        <div
          className={`mb-6 p-5 rounded-xl border flex items-start gap-3 ${
            sellerStatus === 'pending'
              ? 'bg-amber-50 border-amber-200 text-amber-900'
              : 'bg-red-50 border-red-200 text-red-900'
          }`}
        >
          <Clock className="w-5 h-5 shrink-0 mt-0.5" />
          <div className="text-sm">
            <p className="font-bold">
              Storefront Status: <span className="capitalize">{sellerStatus}</span>
            </p>
            <p className="text-xs mt-1">
              {sellerStatus === 'pending'
                ? 'Your seller registration is awaiting approval by a MarketHub Platform Admin. Once approved, you can publish products and manage customer orders.'
                : overview?.seller.rejection_reason ||
                  'Your seller application was rejected by platform administration.'}
            </p>
          </div>
        </div>
      )}

      <div className="flex flex-col lg:flex-row gap-8 items-start">
        {/* Sidebar */}
        <aside className="w-full lg:w-64 shrink-0 bg-white border border-slate-200 rounded-xl p-4 space-y-1">
          <div className="px-3 py-3 border-b border-slate-100 mb-2">
            <p className="font-display text-sm font-bold text-[#0B1D39] truncate">
              {overview?.seller.store_name || user.seller?.store_name || 'Seller Storefront'}
            </p>
            <p className="text-xs text-slate-500 capitalize">
              Status: {sellerStatus}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setTab('overview')}
            className={`w-full flex items-center gap-2.5 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors ${
              tab === 'overview'
                ? 'bg-[#0B1D39] text-white'
                : 'text-slate-600 hover:bg-slate-50 hover:text-[#0B1D39]'
            }`}
          >
            <BarChart3 className="w-4 h-4" />
            <span>Sales Analytics</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('products')}
            className={`w-full flex items-center gap-2.5 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors ${
              tab === 'products'
                ? 'bg-[#0B1D39] text-white'
                : 'text-slate-600 hover:bg-slate-50 hover:text-[#0B1D39]'
            }`}
          >
            <ShoppingBag className="w-4 h-4" />
            <span>Products ({products.length})</span>
          </button>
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
            <span>Orders ({orders.length})</span>
          </button>
        </aside>

        {/* Main Workspace */}
        <main className="flex-1 w-full space-y-6">
          {loading ? (
            <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-500">
              Loading seller workspace...
            </div>
          ) : tab === 'overview' && overview ? (
            <div className="space-y-6">
              <h1 className="font-display text-2xl font-bold text-[#0B1D39]">
                Seller Revenue & Performance
              </h1>

              {/* 4 KPI Metrics */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <p className="text-xs text-slate-500">Gross Store Revenue</p>
                  <p className="font-mono text-2xl font-bold text-[#0B1D39] tabular-nums mt-1">
                    ${overview.metrics.total_revenue.toFixed(2)}
                  </p>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <p className="text-xs text-slate-500">Total Orders</p>
                  <p className="font-mono text-2xl font-bold text-[#0B1D39] tabular-nums mt-1">
                    {overview.metrics.total_orders}
                  </p>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <p className="text-xs text-slate-500">Pending Fulfillment</p>
                  <p className="font-mono text-2xl font-bold text-[#EA580C] tabular-nums mt-1">
                    {overview.metrics.pending_fulfillment}
                  </p>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <p className="text-xs text-slate-500">Active Products / Low Stock</p>
                  <p className="font-mono text-2xl font-bold text-[#0B1D39] tabular-nums mt-1">
                    {overview.metrics.active_products}
                    <span className="text-sm font-normal text-amber-700 ml-2">
                      ({overview.metrics.low_stock_count} low)
                    </span>
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Daily Revenue Breakdown */}
                <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                  <h2 className="font-display text-base font-bold text-[#0B1D39]">
                    Revenue by Date
                  </h2>
                  {overview.revenue_series.length === 0 ? (
                    <p className="text-sm text-slate-500">No completed sales yet.</p>
                  ) : (
                    <div className="space-y-3">
                      {overview.revenue_series.map((pt) => (
                        <div key={pt.label} className="space-y-1">
                          <div className="flex justify-between text-xs">
                            <span className="text-slate-600">{pt.label}</span>
                            <span className="font-mono font-semibold text-[#0B1D39] tabular-nums">
                              ${pt.revenue.toFixed(2)}
                            </span>
                          </div>
                          <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-[#EA580C] rounded-full"
                              style={{width: `${Math.max(6, (pt.revenue / maxRevenue) * 100)}%`}}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Top Products */}
                <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                  <h2 className="font-display text-base font-bold text-[#0B1D39]">
                    Top Selling Products
                  </h2>
                  {overview.top_products.length === 0 ? (
                    <p className="text-sm text-slate-500">No product sales recorded yet.</p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-slate-200 text-slate-500">
                            <th className="py-2 font-medium">Product</th>
                            <th className="py-2 font-medium text-right">Units</th>
                            <th className="py-2 font-medium text-right">Revenue</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {overview.top_products.map((tp) => (
                            <tr key={tp.title}>
                              <td className="py-2.5 font-medium text-[#0B1D39] pr-3">
                                {tp.title}
                              </td>
                              <td className="py-2.5 text-right font-mono tabular-nums">
                                {tp.units}
                              </td>
                              <td className="py-2.5 text-right font-mono font-semibold text-[#0B1D39] tabular-nums">
                                ${tp.revenue.toFixed(2)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : tab === 'products' ? (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h1 className="font-display text-2xl font-bold text-[#0B1D39]">
                    Storefront Inventory
                  </h1>
                  <p className="text-sm text-slate-600 mt-0.5">
                    Create listings, upload product photography, and adjust stock levels.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={sellerStatus !== 'approved'}
                  onClick={openAddProduct}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-[#EA580C] hover:bg-[#C2410C] text-white text-xs font-semibold rounded-lg disabled:bg-slate-200 disabled:text-slate-400"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Product</span>
                </button>
              </div>

              {showProductForm && (
                <form
                  onSubmit={handleSaveProduct}
                  className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
                >
                  <h2 className="font-display text-lg font-bold text-[#0B1D39]">
                    {editingProductId ? 'Edit Product' : 'New Product Listing'}
                  </h2>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Product Title
                      </label>
                      <input
                        type="text"
                        required
                        minLength={3}
                        value={productForm.title}
                        onChange={(e) => setProductForm({...productForm, title: e.target.value})}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Category
                      </label>
                      <select
                        value={productForm.category_id}
                        onChange={(e) =>
                          setProductForm({...productForm, category_id: e.target.value})
                        }
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                      >
                        {categories.map((c) => (
                          <option key={c.id} value={String(c.id)}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Price (USD)
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        min="0.50"
                        required
                        value={productForm.price}
                        onChange={(e) => setProductForm({...productForm, price: e.target.value})}
                        className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Compare-at Price (Optional)
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={productForm.compare_at_price}
                        onChange={(e) =>
                          setProductForm({...productForm, compare_at_price: e.target.value})
                        }
                        className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Stock Quantity
                      </label>
                      <input
                        type="number"
                        min="0"
                        required
                        value={productForm.stock}
                        onChange={(e) => setProductForm({...productForm, stock: e.target.value})}
                        className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        SKU (Auto-generated if blank)
                      </label>
                      <input
                        type="text"
                        value={productForm.sku}
                        onChange={(e) => setProductForm({...productForm, sku: e.target.value})}
                        className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Description
                      </label>
                      <textarea
                        rows={3}
                        required
                        minLength={10}
                        value={productForm.description}
                        onChange={(e) =>
                          setProductForm({...productForm, description: e.target.value})
                        }
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                      />
                    </div>

                    <div className="sm:col-span-2 space-y-2">
                      <label className="block text-xs font-semibold text-slate-700">
                        Product Image Upload (PNG, JPG, WEBP)
                      </label>
                      <div className="flex flex-wrap items-center gap-3">
                        <label className="inline-flex items-center gap-2 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-[#0B1D39] text-xs font-semibold rounded-lg cursor-pointer">
                          <Upload className="w-4 h-4" />
                          <span>{uploadingImage ? 'Uploading...' : 'Upload Image File'}</span>
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp,image/gif"
                            onChange={handleImageUpload}
                            className="hidden"
                          />
                        </label>
                        <input
                          type="text"
                          value={productForm.image_url}
                          onChange={(e) =>
                            setProductForm({...productForm, image_url: e.target.value})
                          }
                          placeholder="Or enter /images/products/... path"
                          className="flex-1 min-w-[220px] px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg"
                        />
                      </div>
                    </div>

                    <label className="sm:col-span-2 inline-flex items-center gap-2 text-xs font-medium text-slate-700">
                      <input
                        type="checkbox"
                        checked={productForm.is_active}
                        onChange={(e) =>
                          setProductForm({...productForm, is_active: e.target.checked})
                        }
                        className="accent-[#EA580C]"
                      />
                      <span>Listing is active and visible in public marketplace</span>
                    </label>
                  </div>

                  <div className="flex gap-3 pt-2">
                    <button
                      type="submit"
                      disabled={savingProduct}
                      className="px-5 py-2.5 bg-[#0B1D39] hover:bg-[#163056] text-white text-xs font-semibold rounded-lg"
                    >
                      {savingProduct
                        ? 'Saving...'
                        : editingProductId
                        ? 'Update Listing'
                        : 'Publish Product'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowProductForm(false)}
                      className="px-4 py-2.5 border border-slate-300 text-xs font-semibold rounded-lg"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}

              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="bg-[#F7F8FA] border-b border-slate-200 text-slate-500">
                        <th className="px-4 py-3 font-semibold">Product</th>
                        <th className="px-4 py-3 font-semibold">Category</th>
                        <th className="px-4 py-3 font-semibold text-right">Price</th>
                        <th className="px-4 py-3 font-semibold text-right">Stock</th>
                        <th className="px-4 py-3 font-semibold">Status</th>
                        <th className="px-4 py-3 font-semibold text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {products.map((p) => (
                        <tr key={p.id} className="hover:bg-slate-50/70">
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-3">
                              <div className="w-12 h-10 rounded-md overflow-hidden bg-slate-100 border border-slate-200 shrink-0">
                                <ProductImage
                                  src={p.image_url}
                                  alt={p.title}
                                  className="w-full h-full object-cover"
                                />
                              </div>
                              <div>
                                <p className="font-semibold text-[#0B1D39]">{p.title}</p>
                                <p className="font-mono text-[11px] text-slate-400">{p.sku}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-slate-600">{p.category_name}</td>
                          <td className="px-4 py-3 text-right font-mono font-semibold text-[#0B1D39] tabular-nums">
                            ${p.price.toFixed(2)}
                          </td>
                          <td className="px-4 py-3 text-right font-mono tabular-nums">
                            <span
                              className={
                                p.stock <= 0
                                  ? 'text-red-600 font-semibold'
                                  : p.stock <= 5
                                  ? 'text-amber-700 font-semibold'
                                  : 'text-slate-700'
                              }
                            >
                              {p.stock}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`font-medium ${
                                p.is_active ? 'text-emerald-700' : 'text-slate-400'
                              }`}
                            >
                              {p.is_active ? 'Active' : 'Hidden'}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                disabled={sellerStatus !== 'approved'}
                                onClick={() => openEditProduct(p)}
                                className="p-1.5 text-slate-600 hover:text-[#0B1D39] disabled:opacity-40"
                                aria-label="Edit product"
                              >
                                <Edit3 className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                disabled={sellerStatus !== 'approved'}
                                onClick={() => handleDeleteProduct(p.id)}
                                className="p-1.5 text-slate-400 hover:text-red-600 disabled:opacity-40"
                                aria-label="Delete product"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              <h1 className="font-display text-2xl font-bold text-[#0B1D39]">
                Customer Orders ({orders.length})
              </h1>

              {orders.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-xl p-12 text-center text-sm text-slate-500">
                  No orders received yet.
                </div>
              ) : (
                <div className="space-y-4">
                  {orders.map((order) => (
                    <div
                      key={order.id}
                      className="bg-white border border-slate-200 rounded-xl p-5 space-y-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-4 pb-3 border-b border-slate-100">
                        <div className="space-y-0.5 text-xs">
                          <p className="font-mono text-sm font-bold text-[#0B1D39]">
                            {order.order_number}
                          </p>
                          <p className="text-slate-600">
                            Buyer: <span className="font-semibold">{order.customer_name}</span> (
                            {order.customer_email}) ·{' '}
                            {new Date(order.created_at).toLocaleDateString()}
                          </p>
                          <p className="text-slate-500">
                            Ship to: {order.shipping_address.line1}, {order.shipping_address.city},{' '}
                            {order.shipping_address.state} {order.shipping_address.postal_code}
                          </p>
                        </div>

                        <div className="text-right">
                          <p className="font-mono text-base font-bold text-[#0B1D39] tabular-nums">
                            ${order.total_amount.toFixed(2)}
                          </p>
                          <p className="text-xs font-semibold capitalize text-[#EA580C]">
                            {order.status}
                          </p>
                        </div>
                      </div>

                      <div className="divide-y divide-slate-100 text-xs">
                        {order.items.map((item) => (
                          <div key={item.id} className="py-2 flex justify-between">
                            <span>
                              {item.product_title} × {item.quantity}
                            </span>
                            <span className="font-mono tabular-nums">
                              ${item.line_total.toFixed(2)}
                            </span>
                          </div>
                        ))}
                      </div>

                      {sellerStatus === 'approved' && order.status !== 'cancelled' && (
                        <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-100">
                          <input
                            type="text"
                            placeholder="Tracking number (optional)"
                            value={trackingDrafts[order.id] ?? ''}
                            onChange={(e) =>
                              setTrackingDrafts((prev) => ({
                                ...prev,
                                [order.id]: e.target.value,
                              }))
                            }
                            className="px-3 py-1.5 text-xs font-mono border border-slate-300 rounded-lg w-56"
                          />

                          <select
                            value={order.status}
                            onChange={(e) => handleUpdateOrderStatus(order.id, e.target.value)}
                            aria-label="Update order status"
                            className="px-3 py-1.5 text-xs font-semibold bg-white border border-slate-300 rounded-lg text-[#0B1D39]"
                          >
                            <option value="confirmed">Confirmed</option>
                            <option value="processing">Processing</option>
                            <option value="shipped">Shipped</option>
                            <option value="delivered">Delivered</option>
                            <option value="cancelled">Cancelled</option>
                          </select>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
