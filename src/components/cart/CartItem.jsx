import { useMemo, useState } from 'react';
import { normalizeSizeOptions } from '../../store/cartStore';
import styles from './CartItem.module.css';

function formatPrice(value) {
  return `KES ${Number(value || 0).toLocaleString('en-KE')}`;
}

export default function CartItem({
  item,
  onQuantityChange,
  onSizeChange,
  onRemove,
}) {
  const [error, setError] = useState('');

  const sizes = useMemo(
    () => normalizeSizeOptions(item.sizeOptions ?? item.sizes),
    [item.sizeOptions, item.sizes]
  );

  const quantity = Number(item.quantity || 1);
  const price = Number(item.priceKes || 0);
  const lineTotal = price * quantity;

  const handleQuantityChange = (nextQuantity) => {
    const result = onQuantityChange(item, nextQuantity);
    setError(typeof result === 'string' ? result : '');
  };

  const handleSizeChange = (event) => {
    const result = onSizeChange(item, event.target.value || null);
    setError(typeof result === 'string' ? result : '');
  };

  return (
    <article className={styles.cartItem}>
      <div className={styles.imageContainer}>
        {item.imageUrl ? (
          <img
            src={item.imageUrl}
            alt={item.name}
            className={styles.image}
            loading="lazy"
          />
        ) : (
          <div className={styles.imagePlaceholder}>
            <span aria-hidden="true">▧</span>
          </div>
        )}
      </div>

      <div className={styles.details}>
        <div className={styles.heading}>
          <div className={styles.productIdentity}>
            <h3>{item.name}</h3>

            {item.category?.name && (
              <span className={styles.category}>
                {item.category.name}
              </span>
            )}
          </div>

          <button
            type="button"
            className={styles.removeButton}
            onClick={() => onRemove(item)}
            aria-label={`Remove ${item.name} from cart`}
            title="Remove item"
          >
            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M4 7h16M10 11v7m4-7v7M6 7l1 14h10l1-14M9 7V4h6v3"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </div>

        <p className={styles.unitPrice}>
          {formatPrice(price)} <span>each</span>
        </p>

        {sizes.length > 0 && (
          <div className={styles.sizeField}>
            <label htmlFor={`cart-size-${item.productId}`}>
              Select size
            </label>

            <select
              id={`cart-size-${item.productId}`}
              value={item.selectedSize || ''}
              onChange={handleSizeChange}
              aria-required="true"
            >
              <option value="">Size</option>

              {sizes.map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>

            {!item.selectedSize && (
              <span className={styles.sizeHint}>
                Please select a size before checkout.
              </span>
            )}
          </div>
        )}

        <div className={styles.bottomRow}>
          <div className={styles.quantityControl}>
            <button
              type="button"
              onClick={() => handleQuantityChange(quantity - 1)}
              disabled={quantity <= 1}
              aria-label={`Decrease ${item.name} quantity`}
            >
              −
            </button>

            <span aria-label={`Quantity ${quantity}`}>
              {quantity}
            </span>

            <button
              type="button"
              onClick={() => handleQuantityChange(quantity + 1)}
              disabled={
                item.stockQuantity != null &&
                quantity >= Number(item.stockQuantity)
              }
              aria-label={`Increase ${item.name} quantity`}
            >
              +
            </button>
          </div>

          <strong className={styles.lineTotal}>
            {formatPrice(lineTotal)}
          </strong>
        </div>

        {error && (
          <p className={styles.errorMessage} role="alert">
            {error}
          </p>
        )}
      </div>
    </article>
  );
}