import { Link } from 'react-router-dom';

import { useCart } from '../../store/useCart';
import CartItem from '../../components/cart/CartItem';

import styles from './CartPage.module.css';

function formatPrice(value) {
  return `KES ${Number(value || 0).toLocaleString('en-KE')}`;
}

export default function CartPage() {
  const {
    items,
    itemCount,
    subtotal,
    updateQuantity,
    updateSize,
    removeItem,
    canCheckout,
    hasMissingSizes,
    clearCart,
  } = useCart();

  if (items.length === 0) {
    return (
      <main className={styles.page}>
        <div className={styles.emptyState}>
          <span className={styles.emptyIcon} aria-hidden="true">
            🛒
          </span>

          <h1>Your cart is empty</h1>
          <p>
            You haven't added any products yet. Explore the store
            and find something you love.
          </p>

          <Link to="/" className={styles.continueButton}>
            Continue shopping
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className={styles.page}>
      <div className={styles.pageHeader}>
        <div>
          <p className={styles.eyebrow}>YOUR SHOPPING</p>
          <h1>Shopping cart</h1>
          <p className={styles.itemCount}>
            {itemCount} {itemCount === 1 ? 'item' : 'items'} in your cart
          </p>
        </div>

        <button
          type="button"
          className={styles.clearButton}
          onClick={clearCart}
        >
          Clear cart
        </button>
      </div>

      <div className={styles.content}>
        <section className={styles.itemsSection}>
          <div className={styles.sectionHeader}>
            <h2>Cart items</h2>
            <Link to="/" className={styles.keepShopping}>
              Continue shopping
            </Link>
          </div>

          <div className={styles.itemsList}>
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
        </section>

        <aside className={styles.summary}>
          <h2>Order summary</h2>

          <div className={styles.summaryRow}>
            <span>Items</span>
            <span>{itemCount}</span>
          </div>

          <div className={styles.summaryRow}>
            <span>Subtotal</span>
            <span>{formatPrice(subtotal)}</span>
          </div>

          <div className={styles.summaryDivider} />

          <div className={styles.totalRow}>
            <span>Total</span>
            <strong>{formatPrice(subtotal)}</strong>
          </div>

          <p className={styles.summaryNote}>
            Product prices are displayed in Kenyan Shillings.
            Delivery details and payment method are confirmed at checkout.
          </p>

          {hasMissingSizes && (
            <div className={styles.validationMessage}>
              Select a size for every product that has size options
              before proceeding.
            </div>
          )}

          {canCheckout ? (
            <Link to="/checkout" className={styles.checkoutButton}>
              Proceed to checkout
            </Link>
          ) : (
            <button
              type="button"
              className={styles.checkoutButton}
              disabled
            >
              Proceed to checkout
            </button>
          )}

          <Link to="/" className={styles.mobileContinue}>
            Continue shopping
          </Link>
        </aside>
      </div>
    </main>
  );
}