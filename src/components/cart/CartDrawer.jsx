import { useEffect } from 'react';
import { Link } from 'react-router-dom';

import { useCart } from '../../store/useCart';
import CartItem from './CartItem';

import styles from './CartDrawer.module.css';

function formatPrice(value) {
  return `KES ${Number(value || 0).toLocaleString('en-KE')}`;
}

export default function CartDrawer({ isOpen, onClose }) {
  const {
    items,
    itemCount,
    subtotal,
    updateQuantity,
    updateSize,
    removeItem,
    canCheckout,
    hasMissingSizes,
  } = useCart();

  useEffect(() => {
    if (!isOpen) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    document.body.style.overflow = 'hidden';

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = '';
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className={styles.overlay} onMouseDown={onClose}>
      <aside
        className={styles.drawer}
        role="dialog"
        aria-modal="true"
        aria-labelledby="cart-drawer-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <header className={styles.header}>
          <div>
            <h2 id="cart-drawer-title">Your cart</h2>
            <p>
              {itemCount} {itemCount === 1 ? 'item' : 'items'}
            </p>
          </div>

          <button
            type="button"
            className={styles.closeButton}
            onClick={onClose}
            aria-label="Close cart"
          >
            ×
          </button>
        </header>

        {items.length === 0 ? (
          <div className={styles.emptyState}>
            <span className={styles.emptyIcon} aria-hidden="true">
              🛒
            </span>
            <h3>Your cart is empty</h3>
            <p>Add products to your cart to see them here.</p>
            <button type="button" onClick={onClose}>
              Continue shopping
            </button>
          </div>
        ) : (
          <>
            <div className={styles.items}>
              {items.map((item) => (
                <CartItem
                  key={item.productId}
                  item={item}
                  onQuantityChange={updateQuantity}
                  onSizeChange={updateSize}
                  onRemove={removeItem}
                />
              ))}
            </div>

            <footer className={styles.footer}>
              {hasMissingSizes && (
                <p className={styles.validationMessage}>
                  Select a size for each product that requires one
                  before checkout.
                </p>
              )}

              <div className={styles.subtotal}>
                <span>Subtotal</span>
                <strong>{formatPrice(subtotal)}</strong>
              </div>

              <p className={styles.note}>
                Delivery details and payment will be confirmed at checkout.
              </p>

              <Link
                to="/cart"
                className={styles.secondaryAction}
                onClick={onClose}
              >
                View full cart
              </Link>

              {canCheckout ? (
                <Link
                  to="/checkout"
                  className={styles.checkoutButton}
                  onClick={onClose}
                >
                  Proceed to checkout
                </Link>
              ) : (
                <button
                  type="button"
                  className={styles.checkoutButton}
                  disabled
                  title="Add an item and select any required sizes first"
                >
                  Proceed to checkout
                </button>
              )}
            </footer>
          </>
        )}
      </aside>
    </div>
  );
}