import {useEffect, useState} from 'react';
import {X} from 'lucide-react';
import {useAuth} from '../context/AuthContext';
import type {AppView} from '../types';

interface AuthModalProps {
  onSuccessNavigate?: (view: AppView) => void;
}

export function AuthModal({onSuccessNavigate}: AuthModalProps) {
  const {authModalOpen, authModalMode, closeAuthModal, login, register} = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>(authModalMode);

  useEffect(() => {
    if (authModalOpen) {
      setMode(authModalMode);
      setError('');
    }
  }, [authModalOpen, authModalMode]);
  const [role, setRole] = useState<'customer' | 'seller'>('customer');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [storeName, setStoreName] = useState('');
  const [storeLocation, setStoreLocation] = useState('');
  const [storeDescription, setStoreDescription] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (!authModalOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const signedInUser =
        mode === 'login'
          ? await login(email, password)
          : await register({
              name,
              email,
              password,
              role,
              phone,
              store_name: role === 'seller' ? storeName : undefined,
              store_location: role === 'seller' ? storeLocation : undefined,
              store_description: role === 'seller' ? storeDescription : undefined,
            });

      if (onSuccessNavigate) {
        if (signedInUser.role === 'admin') {
          onSuccessNavigate({name: 'adminDashboard', tab: 'analytics'});
        } else if (signedInUser.role === 'seller') {
          onSuccessNavigate({name: 'sellerDashboard', tab: 'overview'});
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  const quickDemoLogin = async (demoEmail: string, demoPassword: string) => {
    setError('');
    setLoading(true);
    try {
      const signedInUser = await login(demoEmail, demoPassword);
      if (onSuccessNavigate) {
        if (signedInUser.role === 'admin') {
          onSuccessNavigate({name: 'adminDashboard', tab: 'analytics'});
        } else if (signedInUser.role === 'seller') {
          onSuccessNavigate({name: 'sellerDashboard', tab: 'overview'});
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Demo sign-in failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-[#0B1D39]/50 backdrop-blur-[2px]"
        onClick={closeAuthModal}
      />
      <div className="relative w-full max-w-lg bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden z-10 max-h-[92vh] overflow-y-auto">
        <div className="px-6 py-5 bg-[#0B1D39] text-white flex items-center justify-between">
          <div>
            <h2 className="font-display text-lg font-bold">
              {mode === 'login' ? 'Sign in to MarketHub' : 'Create your MarketHub account'}
            </h2>
            <p className="text-xs text-slate-300 mt-0.5">
              {mode === 'login'
                ? 'Access your orders, seller storefront, or admin workspace.'
                : 'Register as a buyer or apply to open a verified seller storefront.'}
            </p>
          </div>
          <button
            type="button"
            onClick={closeAuthModal}
            aria-label="Close authentication modal"
            className="p-1.5 text-slate-300 hover:text-white rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Segmented Mode Switcher */}
          <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
              }}
              className={`py-2 text-xs font-semibold rounded-md transition-colors ${
                mode === 'login'
                  ? 'bg-white text-[#0B1D39] shadow-sm'
                  : 'text-slate-600 hover:text-[#0B1D39]'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError('');
              }}
              className={`py-2 text-xs font-semibold rounded-md transition-colors ${
                mode === 'register'
                  ? 'bg-white text-[#0B1D39] shadow-sm'
                  : 'text-slate-600 hover:text-[#0B1D39]'
              }`}
            >
              Create Account
            </button>
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <>
                <div>
                  <label className="block text-xs font-semibold text-[#0B1D39] mb-1.5">
                    Account Type
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setRole('customer')}
                      className={`px-3 py-2.5 rounded-lg border text-xs font-semibold transition-colors ${
                        role === 'customer'
                          ? 'border-[#EA580C] bg-[#EA580C]/5 text-[#EA580C]'
                          : 'border-slate-200 text-slate-600 hover:border-slate-300'
                      }`}
                    >
                      Customer (Buyer)
                    </button>
                    <button
                      type="button"
                      onClick={() => setRole('seller')}
                      className={`px-3 py-2.5 rounded-lg border text-xs font-semibold transition-colors ${
                        role === 'seller'
                          ? 'border-[#EA580C] bg-[#EA580C]/5 text-[#EA580C]'
                          : 'border-slate-200 text-slate-600 hover:border-slate-300'
                      }`}
                    >
                      Seller (Merchant)
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#0B1D39] mb-1">
                      Full Name
                    </label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Jordan Blake"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#EA580C]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#0B1D39] mb-1">
                      Phone Number
                    </label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+1 (555) 234-5678"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#EA580C]"
                    />
                  </div>
                </div>

                {role === 'seller' && (
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                    <p className="text-xs font-semibold text-[#0B1D39]">
                      Storefront Application Details
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Store Name
                        </label>
                        <input
                          type="text"
                          required
                          value={storeName}
                          onChange={(e) => setStoreName(e.target.value)}
                          placeholder="Harbor Craft Studio"
                          className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#EA580C]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Location
                        </label>
                        <input
                          type="text"
                          value={storeLocation}
                          onChange={(e) => setStoreLocation(e.target.value)}
                          placeholder="Seattle, WA"
                          className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#EA580C]"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Store Description
                      </label>
                      <textarea
                        rows={2}
                        value={storeDescription}
                        onChange={(e) => setStoreDescription(e.target.value)}
                        placeholder="Describe your products and craft standards..."
                        className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#EA580C]"
                      />
                    </div>
                    <p className="text-xs text-slate-500">
                      New seller accounts require platform admin approval before publishing listings.
                    </p>
                  </div>
                )}
              </>
            )}

            <div>
              <label className="block text-xs font-semibold text-[#0B1D39] mb-1">
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#EA580C]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0B1D39] mb-1">
                Password
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#EA580C]"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 bg-[#EA580C] hover:bg-[#C2410C] text-white text-sm font-semibold rounded-lg transition-colors disabled:opacity-60"
            >
              {loading
                ? 'Please wait...'
                : mode === 'login'
                ? 'Sign In'
                : role === 'seller'
                ? 'Submit Seller Application'
                : 'Create Customer Account'}
            </button>
          </form>

          {/* Demo Role Switcher */}
          <div className="pt-4 border-t border-slate-200">
            <p className="text-xs font-semibold text-slate-600 mb-2">
              Demo Accounts (Instant Sign-In)
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={loading}
                onClick={() => quickDemoLogin('alice@example.com', 'Customer@MarketHub2026')}
                className="px-3 py-2 text-left rounded-lg border border-slate-200 hover:border-[#0B1D39] hover:bg-slate-50 transition-colors"
              >
                <span className="block text-xs font-semibold text-[#0B1D39]">Customer Demo</span>
                <span className="block text-[11px] text-slate-500 truncate">alice@example.com</span>
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={() => quickDemoLogin('seller1@markethub.com', 'Seller@MarketHub2026')}
                className="px-3 py-2 text-left rounded-lg border border-slate-200 hover:border-[#0B1D39] hover:bg-slate-50 transition-colors"
              >
                <span className="block text-xs font-semibold text-[#0B1D39]">Approved Seller</span>
                <span className="block text-[11px] text-slate-500 truncate">Nordic Acoustic Lab</span>
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={() => quickDemoLogin('seller2@markethub.com', 'Seller@MarketHub2026')}
                className="px-3 py-2 text-left rounded-lg border border-slate-200 hover:border-[#0B1D39] hover:bg-slate-50 transition-colors"
              >
                <span className="block text-xs font-semibold text-[#0B1D39]">Seller #2</span>
                <span className="block text-[11px] text-slate-500 truncate">Vespera Home Atelier</span>
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={() => quickDemoLogin('admin@markethub.com', 'Admin@MarketHub2026')}
                className="px-3 py-2 text-left rounded-lg border border-slate-200 hover:border-[#EA580C] hover:bg-orange-50/40 transition-colors"
              >
                <span className="block text-xs font-semibold text-[#0B1D39]">Platform Admin</span>
                <span className="block text-[11px] text-slate-500 truncate">admin@markethub.com</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
