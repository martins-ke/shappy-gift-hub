
import { useCallback, useState } from 'react';
import { Outlet, Link } from 'react-router-dom';

import { useAuth } from '../store/useAuth';
import { useCart } from '../store/useCart';

import CartDrawer from '../components/cart/CartDrawer';

import styles from './StorefrontLayout.module.css';

export default function StorefrontLayout() {
  const { isAuthenticated } = useAuth();
  const { itemCount } = useCart();

  const [cartOpen, setCartOpen] = useState(false);

  const openCart = useCallback(() => {
    setCartOpen(true);
  }, []);

  const closeCart = useCallback(() => {
    setCartOpen(false);
  }, []);

  return (
    <div className={styles.shell}>
      <header className={styles.header}>
        <Link to="/" className={styles.logo}>
          Nex<span>Cart</span>
        </Link>

        <nav className={styles.navigation}>
          <Link to="/track-order" className={styles.navLink}>
            Track Order
          </Link>

          {itemCount > 0 && (
            <button
              type="button"
              className={styles.cartButton}
              onClick={openCart}
              aria-label={`Open cart with ${itemCount} items`}
              aria-haspopup="dialog"
              aria-expanded={cartOpen}
            >
              <span className={styles.cartIconWrap}>
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M3 3h2l2.5 12h11l2-8H6"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <circle
                    cx="10"
                    cy="19"
                    r="1.5"
                    fill="currentColor"
                  />
                  <circle
                    cx="17"
                    cy="19"
                    r="1.5"
                    fill="currentColor"
                  />
                </svg>

                <span className={styles.cartCountBadge}>
                  {itemCount > 99 ? '99+' : itemCount}
                </span>
              </span>

              <span className={styles.cartLabel}>Cart</span>
            </button>
          )}
        </nav>

        <div className={styles.authActions}>
          {isAuthenticated ? (
            <Link to="/admin" className={styles.ownerLink}>
              Dashboard
            </Link>
          ) : (
            <>
              <Link to="/admin/login" className={styles.ownerLink}>
                Login
              </Link>

              <Link to="/admin/register" className={styles.ownerLink}>
                Sign Up
              </Link>
            </>
          )}
        </div>
      </header>

      <CartDrawer
        isOpen={cartOpen}
        onClose={closeCart}
      />

      <main className={styles.main}>
        <Outlet />
      </main>

      <footer className={styles.footer}>
        NexCart Storefront
      </footer>
    </div>
  );
}
