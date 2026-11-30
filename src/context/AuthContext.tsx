import React, {createContext, useCallback, useContext, useState} from 'react';
import {apiRequest, setAuthToken} from '../lib/api';
import type {Cart, User} from '../types';

interface AuthContextValue {
  user: User | null;
  token: string | null;
  cart: Cart | null;
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  authModalOpen: boolean;
  authModalMode: 'login' | 'register';
  openAuthModal: (mode?: 'login' | 'register') => void;
  closeAuthModal: () => void;
  login: (email: string, password: string) => Promise<User>;
  register: (payload: {
    name: string;
    email: string;
    password: string;
    role: 'customer' | 'seller';
    phone?: string;
    store_name?: string;
    store_description?: string;
    store_location?: string;
  }) => Promise<User>;
  logout: () => void;
  refreshUser: () => Promise<void>;
  refreshCart: () => Promise<void>;
  addToCart: (productId: number, quantity?: number) => Promise<void>;
  updateCartQuantity: (itemId: number, quantity: number) => Promise<void>;
  removeCartItem: (itemId: number) => Promise<void>;
  clearCart: () => Promise<void>;
  toast: {message: string; type: 'success' | 'error'} | null;
  showToast: (message: string, type?: 'success' | 'error') => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({children}: {children: React.ReactNode}) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [cart, setCart] = useState<Cart | null>(null);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'login' | 'register'>('login');
  const [toast, setToast] = useState<{message: string; type: 'success' | 'error'} | null>(null);

  const showToast = useCallback((message: string, type: 'success' | 'error' = 'success') => {
    setToast({message, type});
    window.setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 3600);
  }, []);

  const refreshCart = useCallback(async () => {
    try {
      const res = await apiRequest<{cart: Cart}>('/api/cart');
      setCart(res.cart);
    } catch {
      setCart(null);
    }
  }, []);

  const login = useCallback(
    async (email: string, password: string) => {
      const res = await apiRequest<{token: string; user: User}>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({email, password}),
      });
      setAuthToken(res.token);
      setToken(res.token);
      setUser(res.user);
      await refreshCart();
      setAuthModalOpen(false);
      showToast(`Signed in as ${res.user.name}`);
      return res.user;
    },
    [refreshCart, showToast]
  );

  const register = useCallback(
    async (payload: {
      name: string;
      email: string;
      password: string;
      role: 'customer' | 'seller';
      phone?: string;
      store_name?: string;
      store_description?: string;
      store_location?: string;
    }) => {
      const res = await apiRequest<{token: string; user: User}>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setAuthToken(res.token);
      setToken(res.token);
      setUser(res.user);
      await refreshCart();
      setAuthModalOpen(false);
      showToast(
        res.user.role === 'seller'
          ? 'Seller application submitted for admin review'
          : `Welcome to MarketHub, ${res.user.name}`
      );
      return res.user;
    },
    [refreshCart, showToast]
  );

  const logout = useCallback(() => {
    setAuthToken(null);
    setToken(null);
    setUser(null);
    setCart(null);
    setIsCartOpen(false);
    showToast('Signed out of MarketHub');
  }, [showToast]);

  const refreshUser = useCallback(async () => {
    const res = await apiRequest<{user: User}>('/api/auth/me');
    setUser(res.user);
  }, []);

  const openAuthModal = useCallback((mode: 'login' | 'register' = 'login') => {
    setAuthModalMode(mode);
    setAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    setAuthModalOpen(false);
  }, []);

  const addToCart = useCallback(
    async (productId: number, quantity = 1) => {
      if (!user) {
        openAuthModal('login');
        showToast('Please sign in to add items to your cart', 'error');
        return;
      }
      const res = await apiRequest<{cart: Cart}>('/api/cart/items', {
        method: 'POST',
        body: JSON.stringify({product_id: productId, quantity}),
      });
      setCart(res.cart);
      setIsCartOpen(true);
      showToast('Added item to your cart');
    },
    [user, openAuthModal, showToast]
  );

  const updateCartQuantity = useCallback(async (itemId: number, quantity: number) => {
    const res = await apiRequest<{cart: Cart}>(`/api/cart/items/${itemId}`, {
      method: 'PUT',
      body: JSON.stringify({quantity}),
    });
    setCart(res.cart);
  }, []);

  const removeCartItem = useCallback(async (itemId: number) => {
    const res = await apiRequest<{cart: Cart}>(`/api/cart/items/${itemId}`, {
      method: 'DELETE',
    });
    setCart(res.cart);
  }, []);

  const clearCart = useCallback(async () => {
    const res = await apiRequest<{cart: Cart}>('/api/cart', {
      method: 'DELETE',
    });
    setCart(res.cart);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        cart,
        isCartOpen,
        setIsCartOpen,
        authModalOpen,
        authModalMode,
        openAuthModal,
        closeAuthModal,
        login,
        register,
        logout,
        refreshUser,
        refreshCart,
        addToCart,
        updateCartQuantity,
        removeCartItem,
        clearCart,
        toast,
        showToast,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
