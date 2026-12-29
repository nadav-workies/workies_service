import { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { hasDevice, loadCustomer, rememberPath } from '@/lib/customerSession';
import { useAuth } from '@/lib/AuthContext';
import UserNotRegisteredError from '@/components/UserNotRegisteredError';

const DefaultFallback = () => (
  <div className="fixed inset-0 flex items-center justify-center">
    <div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin"></div>
  </div>
);

export default function ProtectedRoute({ fallback = <DefaultFallback />, unauthenticatedElement }) {
  const { user, isAuthenticated, isLoadingAuth, authChecked, authError, checkUserAuth } = useAuth();

  useEffect(() => {
    if (!authChecked && !isLoadingAuth) {
      checkUserAuth();
    }
  }, [authChecked, isLoadingAuth, checkUserAuth]);

  // Two ways in: the team with a Base44 account, and customers identified by an AIO code.
  // An old customer account no longer opens the app. A new employee's onboarding track and an occasional customer's bookings still do.
  const { pathname, search } = useLocation();
  const [customer, setCustomer] = useState(undefined);
  const account = isAuthenticated && !hasDevice() && (user?.role !== 'user' || ['/my-onboarding', '/my-bookings'].some((p) => pathname.startsWith(p)));
  const ready = !isLoadingAuth && authChecked;
  useEffect(() => {
    if (ready && !account) loadCustomer().then((c) => setCustomer(c || null)).catch(() => setCustomer(null));
  }, [ready, account]);
  useEffect(() => {
    if (ready && !account && customer === null && pathname !== '/') rememberPath(pathname === '/room-booking' ? '/' : pathname + search);
  }, [ready, account, customer, pathname, search]);

  if (ready && !account) {
    if (customer) return <Outlet />;
    if (customer === undefined) return fallback;
    if (authError?.type !== 'user_not_registered') return unauthenticatedElement;
  }

  if (isLoadingAuth || !authChecked) {
    return fallback;
  }

  if (authError) {
    if (authError.type === 'user_not_registered') {
      return <UserNotRegisteredError />;
    }
    return unauthenticatedElement;
  }

  if (!isAuthenticated) {
    return unauthenticatedElement;
  }

  return <Outlet />;
}
