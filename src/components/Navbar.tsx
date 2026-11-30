import {useState} from 'react';
import {Menu, ShoppingBag, User as UserIcon, X} from 'lucide-react';
import {useAuth} from '../context/AuthContext';
import type {AppView} from '../types';

interface NavbarProps {
  currentView: AppView;
  onNavigate: (view: AppView, anchorId?: string) => void;
}

export function Navbar({currentView, onNavigate}: NavbarProps) {
  const {user, cart, setIsCartOpen, openAuthModal, logout} = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);

  const cartCount = cart?.item_count ?? 0;

  const goToDashboard = () => {
    setAccountMenuOpen(false);
    setMobileMenuOpen(false);
    if (!user) {
      openAuthModal('login');
      return;
    }
    if (user.role === 'admin') {
      onNavigate({name: 'adminDashboard', tab: 'analytics'});
    } else if (user.role === 'seller') {
      onNavigate({name: 'sellerDashboard', tab: 'overview'});
    } else {
      onNavigate({name: 'customerDashboard', tab: 'orders'});
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-element Brand Wordmark */}
        <button
          type="button"
          onClick={() => onNavigate({name: 'home'})}
          className="font-display text-xl font-bold tracking-tight text-[#0B1D39] whitespace-nowrap shrink-0 hover:opacity-85 transition-opacity focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#EA580C]"
        >
          MarketHub
        </button>

        {/* Zone 2: 4–5 concise single-line text navigation links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
          <button
            type="button"
            onClick={() => onNavigate({name: 'home'}, 'catalog-section')}
            className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
              currentView.name === 'home'
                ? 'text-[#0B1D39] border-[#EA580C]'
                : 'border-transparent hover:text-[#0B1D39] hover:border-slate-300'
            }`}
          >
            Catalog
          </button>
          <button
            type="button"
            onClick={() => onNavigate({name: 'home'}, 'categories-section')}
            className="whitespace-nowrap shrink-0 py-1 border-b-2 border-transparent hover:text-[#0B1D39] hover:border-slate-300 transition-colors"
          >
            Categories
          </button>
          <button
            type="button"
            onClick={() => onNavigate({name: 'home'}, 'sellers-section')}
            className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
              currentView.name === 'sellerStorefront'
                ? 'text-[#0B1D39] border-[#EA580C]'
                : 'border-transparent hover:text-[#0B1D39] hover:border-slate-300'
            }`}
          >
            Sellers
          </button>
          <button
            type="button"
            onClick={goToDashboard}
            className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
              currentView.name === 'customerDashboard' ||
              currentView.name === 'sellerDashboard' ||
              currentView.name === 'adminDashboard'
                ? 'text-[#0B1D39] border-[#EA580C]'
                : 'border-transparent hover:text-[#0B1D39] hover:border-slate-300'
            }`}
          >
            {user?.role === 'admin'
              ? 'Admin Console'
              : user?.role === 'seller'
              ? 'Seller Hub'
              : 'Orders'}
          </button>
        </nav>

        {/* Zone 3: Primary Action Area */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => {
              if (!user) {
                openAuthModal('login');
              } else {
                setIsCartOpen(true);
              }
            }}
            aria-label="Open shopping cart"
            className="relative inline-flex items-center gap-2 px-3 py-2 text-sm font-medium text-[#0B1D39] hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <ShoppingBag className="w-4 h-4" />
            <span className="hidden sm:inline">Cart</span>
            <span className="font-mono text-xs tabular-nums font-semibold text-[#EA580C]">
              ({cartCount})
            </span>
          </button>

          {user ? (
            <div className="relative">
              <button
                type="button"
                onClick={() => setAccountMenuOpen((o) => !o)}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium bg-[#0B1D39] text-white rounded-lg hover:bg-[#163056] transition-colors whitespace-nowrap shrink-0"
              >
                <UserIcon className="w-4 h-4" />
                <span className="max-w-[120px] truncate">{user.name.split(' ')[0]}</span>
              </button>

              {accountMenuOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-white border border-slate-200 rounded-xl shadow-lg py-2 z-50">
                  <div className="px-4 py-2 border-b border-slate-100">
                    <p className="text-sm font-semibold text-[#0B1D39] truncate">{user.name}</p>
                    <p className="text-xs text-slate-500 truncate">{user.email}</p>
                    <p className="text-xs text-[#EA580C] font-medium mt-0.5 capitalize">{user.role}</p>
                  </div>
                  <button
                    type="button"
                    onClick={goToDashboard}
                    className="w-full text-left px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 transition-colors"
                  >
                    {user.role === 'admin'
                      ? 'Admin Console'
                      : user.role === 'seller'
                      ? 'Seller Dashboard'
                      : 'My Orders & Profile'}
                  </button>
                  {user.role === 'customer' && (
                    <button
                      type="button"
                      onClick={() => {
                        setAccountMenuOpen(false);
                        onNavigate({name: 'customerDashboard', tab: 'profile'});
                      }}
                      className="w-full text-left px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 transition-colors"
                    >
                      Saved Addresses
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setAccountMenuOpen(false);
                      logout();
                      onNavigate({name: 'home'});
                    }}
                    className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors border-t border-slate-100 mt-1"
                  >
                    Sign Out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => openAuthModal('login')}
              className="px-4 py-2 text-sm font-semibold bg-[#EA580C] text-white rounded-lg hover:bg-[#C2410C] transition-colors whitespace-nowrap shrink-0"
            >
              Sign In
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileMenuOpen((o) => !o)}
            aria-label="Toggle navigation menu"
            className="md:hidden p-2 text-[#0B1D39] hover:bg-slate-100 rounded-lg"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-1">
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              onNavigate({name: 'home'}, 'catalog-section');
            }}
            className="block w-full text-left px-3 py-2 text-sm font-medium text-[#0B1D39] hover:bg-slate-50 rounded-lg"
          >
            Catalog
          </button>
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              onNavigate({name: 'home'}, 'categories-section');
            }}
            className="block w-full text-left px-3 py-2 text-sm font-medium text-[#0B1D39] hover:bg-slate-50 rounded-lg"
          >
            Categories
          </button>
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              onNavigate({name: 'home'}, 'sellers-section');
            }}
            className="block w-full text-left px-3 py-2 text-sm font-medium text-[#0B1D39] hover:bg-slate-50 rounded-lg"
          >
            Sellers
          </button>
          <button
            type="button"
            onClick={goToDashboard}
            className="block w-full text-left px-3 py-2 text-sm font-medium text-[#0B1D39] hover:bg-slate-50 rounded-lg"
          >
            {user?.role === 'admin'
              ? 'Admin Console'
              : user?.role === 'seller'
              ? 'Seller Hub'
              : 'Orders & Account'}
          </button>
        </div>
      )}
    </header>
  );
}
