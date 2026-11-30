import {useState} from 'react';
import {AuthProvider, useAuth} from './context/AuthContext';
import {Navbar} from './components/Navbar';
import {CartDrawer} from './components/CartDrawer';
import {AuthModal} from './components/AuthModal';
import {HomePage} from './pages/HomePage';
import {ProductDetailPage} from './pages/ProductDetailPage';
import {SellerStorefrontPage} from './pages/SellerStorefrontPage';
import {CheckoutPage} from './pages/CheckoutPage';
import {CustomerDashboard} from './pages/CustomerDashboard';
import {SellerDashboard} from './pages/SellerDashboard';
import {AdminDashboard} from './pages/AdminDashboard';
import type {AppView} from './types';

function MarketHubShell() {
  const {user, toast, openAuthModal} = useAuth();
  const [view, setView] = useState<AppView>({name: 'home'});

  const navigate = (nextView: AppView, anchorId?: string) => {
    setView(nextView);
    if (anchorId) {
      window.setTimeout(() => {
        document.getElementById(anchorId)?.scrollIntoView({behavior: 'smooth'});
      }, 60);
    } else {
      window.scrollTo({top: 0, behavior: 'smooth'});
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F8FA] text-[#0B1D39]">
      <Navbar currentView={view} onNavigate={navigate} />

      <div className="flex-1">
        {view.name === 'home' && (
          <HomePage
            onSelectProduct={(productId) => navigate({name: 'product', productId})}
            onSelectSeller={(sellerId) => navigate({name: 'sellerStorefront', sellerId})}
          />
        )}

        {view.name === 'product' && (
          <ProductDetailPage
            productId={view.productId}
            onBack={() => navigate({name: 'home'}, 'catalog-section')}
            onSelectProduct={(productId) => navigate({name: 'product', productId})}
            onSelectSeller={(sellerId) => navigate({name: 'sellerStorefront', sellerId})}
          />
        )}

        {view.name === 'sellerStorefront' && (
          <SellerStorefrontPage
            sellerId={view.sellerId}
            onBack={() => navigate({name: 'home'}, 'sellers-section')}
            onSelectProduct={(productId) => navigate({name: 'product', productId})}
            onSelectSeller={(sellerId) => navigate({name: 'sellerStorefront', sellerId})}
          />
        )}

        {view.name === 'checkout' && (
          <CheckoutPage
            onBackToCatalog={() => navigate({name: 'home'}, 'catalog-section')}
            onViewOrders={() => navigate({name: 'customerDashboard', tab: 'orders'})}
          />
        )}

        {view.name === 'customerDashboard' && (
          <CustomerDashboard
            initialTab={view.tab}
            onBrowseCatalog={() => navigate({name: 'home'}, 'catalog-section')}
            onSelectProduct={(productId) => navigate({name: 'product', productId})}
          />
        )}

        {view.name === 'sellerDashboard' && (
          <SellerDashboard initialTab={view.tab} />
        )}

        {view.name === 'adminDashboard' && (
          <AdminDashboard initialTab={view.tab} />
        )}
      </div>

      <footer className="bg-[#0B1D39] text-slate-300 border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 text-xs">
          <div>
            <p className="font-display text-base font-bold text-white">MarketHub</p>
            <p className="text-slate-400 mt-1">
              Multi-Vendor E-Commerce Marketplace · © 2026 MarketHub
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6">
            <button
              type="button"
              onClick={() => navigate({name: 'home'}, 'catalog-section')}
              className="hover:text-white transition-colors"
            >
              Browse Catalog
            </button>
            <button
              type="button"
              onClick={() => navigate({name: 'home'}, 'sellers-section')}
              className="hover:text-white transition-colors"
            >
              Independent Sellers
            </button>
            <button
              type="button"
              onClick={() => {
                if (!user) {
                  openAuthModal('register');
                } else if (user.role === 'seller') {
                  navigate({name: 'sellerDashboard', tab: 'overview'});
                } else if (user.role === 'admin') {
                  navigate({name: 'adminDashboard', tab: 'analytics'});
                } else {
                  navigate({name: 'customerDashboard', tab: 'orders'});
                }
              }}
              className="hover:text-white transition-colors"
            >
              {user ? 'My Workspace' : 'Sell on MarketHub'}
            </button>
          </div>
        </div>
      </footer>

      <CartDrawer onCheckout={() => navigate({name: 'checkout'})} />
      <AuthModal onSuccessNavigate={(targetView) => navigate(targetView)} />

      {toast && (
        <div
          role="status"
          className={`fixed bottom-5 right-5 z-50 px-4 py-3 rounded-xl shadow-lg text-xs font-semibold text-white border ${
            toast.type === 'error'
              ? 'bg-red-700 border-red-800'
              : 'bg-[#0B1D39] border-white/15'
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <MarketHubShell />
    </AuthProvider>
  );
}
