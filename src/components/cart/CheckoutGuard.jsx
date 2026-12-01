import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useCart } from '../../store/useCart';

export default function CheckoutGuard() {
  const location = useLocation();
  const { items, canCheckout } = useCart();

  if (items.length === 0 || !canCheckout) {
    return (
      <Navigate
        to="/cart"
        replace
        state={{
          checkoutBlocked: true,
          attemptedPath: location.pathname,
        }}
      />
    );
  }

  return <Outlet />;
}