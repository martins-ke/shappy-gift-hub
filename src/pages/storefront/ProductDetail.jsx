import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';

import { productApi } from '../../api/productApi';
import { cartStore } from '../../store/cartStore';

import styles from './ProductDetail.module.css';

const priceFormatter = new Intl.NumberFormat('en-KE', {
  maximumFractionDigits: 0,
});

function formatPrice(price) {
  return `KSh ${priceFormatter.format(Number(price) || 0)}`;
}

// The backend stores sizes as a String.
// Supports comma, semicolon, pipe and newline separators.
function parseSizes(sizes) {
  if (!sizes?.trim()) return [];

  return [
    ...new Set(
      sizes
        .split(/[,;|\n]+/)
        .map((size) => size.trim())
        .filter(Boolean)
    ),
  ];
}

function ProductSkeleton() {
  return (
    <div className={styles.skeleton}>
      <div className={styles.skeletonImage} />

      <div className={styles.skeletonContent}>
        <div className={styles.skeletonLineShort} />
        <div className={styles.skeletonHeading} />
        <div className={styles.skeletonLine} />
        <div className={styles.skeletonLine} />
        <div className={styles.skeletonPrice} />
        <div className={styles.skeletonButton} />
      </div>
    </div>
  );
}

export default function ProductDetail() {
  const { id } = useParams();

  const productId = Number(id);
  const invalidId = !Number.isInteger(productId) || productId <= 0;

  const [quantity, setQuantity] = useState(1);
  const [selectedSize, setSelectedSize] = useState('');
  const [imageFailed, setImageFailed] = useState(false);
  const [cartFeedback, setCartFeedback] = useState(null);

  const {
    data: product,
    isPending,
    isError,
    refetch,
  } = useQuery({
    queryKey: ['product', productId],
    queryFn: () => productApi.getProduct(productId),
    enabled: !invalidId,
  });

  const sizes = parseSizes(product?.sizes);
  const stockQuantity = Number(product?.stockQuantity ?? 0);
  const available = stockQuantity > 0 && product?.active === true;

  useEffect(() => {
    setQuantity(1);
    setSelectedSize('');
    setImageFailed(false);
    setCartFeedback(null);
  }, [productId]);

  function decreaseQuantity() {
    setQuantity((current) => Math.max(1, current - 1));
  }

  function increaseQuantity() {
    setQuantity((current) => Math.min(stockQuantity, current + 1));
  }

  function addToCart() {
    if (!product || !available) return;

    if (sizes.length > 0 && !selectedSize) {
      setCartFeedback({
        type: 'error',
        message: 'Please select a size before adding this product.',
      });
      return;
    }

    const cartItems = cartStore.getItems();

    // Stock is shared across sizes, so check the total
    // quantity of this product already in the cart.
    const existingProductQuantity = cartItems
      .filter((item) => Number(item.productId) === product.id)
      .reduce((total, item) => total + Number(item.quantity || 0), 0);

    if (existingProductQuantity + quantity > stockQuantity) {
      const remaining = stockQuantity - existingProductQuantity;

      setCartFeedback({
        type: 'error',
        message: remaining > 0
          ? `Only ${remaining} more unit(s) are available.`
          : 'You have already added all available stock to your cart.',
      });
      return;
    }

    const existingIndex = cartItems.findIndex(
      (item) =>
        Number(item.productId) === product.id &&
        (item.selectedSize || '') === selectedSize
    );

    const updatedItems = [...cartItems];

    if (existingIndex >= 0) {
      const existingItem = updatedItems[existingIndex];

      updatedItems[existingIndex] = {
        ...existingItem,
        quantity: Number(existingItem.quantity || 0) + quantity,
      };
    } else {
      updatedItems.push({
        productId: product.id,
        name: product.name,
        priceKes: product.priceKes,
        imageUrl: product.imageUrl,
        quantity,
        selectedSize: selectedSize || null,
      });
    }

    cartStore.saveItems(updatedItems);

    setCartFeedback({
      type: 'success',
      message: `${product.name} added to your cart.`,
    });
  }

  if (invalidId) {
    return (
      <div className={styles.stateContainer}>
        <h2>Invalid product</h2>
        <p>The product address is not valid.</p>
        <Link to="/" className={styles.backButton}>
          Return to shopping
        </Link>
      </div>
    );
  }

  if (isPending) {
    return (
      <main className={styles.container}>
        <ProductSkeleton />
      </main>
    );
  }

  if (isError || !product) {
    return (
      <div className={styles.stateContainer}>
        <h2>Product unavailable</h2>
        <p>
          We couldn't retrieve this product. It may have been
          removed or there may be a connection problem.
        </p>

        <div className={styles.stateActions}>
          <button
            type="button"
            onClick={() => refetch()}
            className={styles.retryButton}
          >
            Try again
          </button>

          <Link to="/" className={styles.backButton}>
            Back to shopping
          </Link>
        </div>
      </div>
    );
  }

  return (
    <main className={styles.container}>
      {/* BREADCRUMB */}
      <nav className={styles.breadcrumb} aria-label="Breadcrumb">
        <Link to="/">Home</Link>

        <span aria-hidden="true">/</span>

        <Link to="/#catalogue">Products</Link>

        <span aria-hidden="true">/</span>

        <span>{product.name}</span>
      </nav>

      {/* PRODUCT DETAILS */}
      <section className={styles.productLayout}>
        {/* IMAGE */}
        <div className={styles.imagePanel}>
          <div className={styles.mainImage}>
            {product.imageUrl && !imageFailed ? (
              <img
                src={product.imageUrl}
                alt={product.name}
                onError={() => setImageFailed(true)}
              />
            ) : (
              <div className={styles.imageFallback}>
                <span aria-hidden="true">▧</span>
                <p>Product image unavailable</p>
              </div>
            )}

            {!available && (
              <span className={styles.unavailableBadge}>
                Unavailable
              </span>
            )}
          </div>
        </div>

        {/* INFORMATION */}
        <div className={styles.productInfo}>
          <Link
            to="/#catalogue"
            className={styles.categoryLink}
          >
            {product.category?.name || 'General'}
          </Link>

          <h1>{product.name}</h1>

          <div className={styles.price}>
            {formatPrice(product.priceKes)}
          </div>

          <div
            className={`${styles.stockStatus} ${
              available ? styles.inStock : styles.outOfStock
            }`}
          >
            <span className={styles.stockDot} />
            {available
              ? `${stockQuantity} available`
              : 'Currently unavailable'}
          </div>

          <div className={styles.descriptionSection}>
            <h2>Product description</h2>

            <p>
              {product.description?.trim() ||
                'No description is available for this product.'}
            </p>
          </div>

          {/* SIZE SELECTION */}
          {sizes.length > 0 && (
            <div className={styles.optionSection}>
              <div className={styles.optionHeading}>
                <h2>Select size</h2>

                {selectedSize && (
                  <span>Selected: {selectedSize}</span>
                )}
              </div>

              <div
                className={styles.sizeOptions}
                role="group"
                aria-label="Available sizes"
              >
                {sizes.map((size) => (
                  <button
                    key={size}
                    type="button"
                    disabled={!available}
                    aria-pressed={selectedSize === size}
                    className={
                      selectedSize === size
                        ? styles.sizeActive
                        : styles.sizeButton
                    }
                    onClick={() => {
                      setSelectedSize(size);
                      setCartFeedback(null);
                    }}
                  >
                    {size}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* QUANTITY */}
          <div className={styles.optionSection}>
            <h2>Quantity</h2>

            <div className={styles.quantityControl}>
              <button
                type="button"
                onClick={decreaseQuantity}
                disabled={!available || quantity <= 1}
                aria-label="Decrease quantity"
              >
                −
              </button>

              <span aria-live="polite">{quantity}</span>

              <button
                type="button"
                onClick={increaseQuantity}
                disabled={!available || quantity >= stockQuantity}
                aria-label="Increase quantity"
              >
                +
              </button>
            </div>
          </div>

          {/* TOTAL */}
          <div className={styles.subtotal}>
            <span>Subtotal</span>
            <strong>
              {formatPrice(product.priceKes * quantity)}
            </strong>
          </div>

          {/* FEEDBACK */}
          {cartFeedback && (
            <div
              className={
                cartFeedback.type === 'success'
                  ? styles.successMessage
                  : styles.errorMessage
              }
              role="status"
              aria-live="polite"
            >
              {cartFeedback.message}
              {cartFeedback.type === 'success' && (
                <Link to="/cart">View cart →</Link>
              )}
            </div>
          )}

          {/* ADD TO CART */}
          <button
            type="button"
            className={styles.addToCartButton}
            disabled={!available}
            onClick={addToCart}
          >
            <span aria-hidden="true">+</span>
            {available ? 'Add to cart' : 'Currently unavailable'}
          </button>

          <Link to="/cart" className={styles.viewCartLink}>
            View shopping cart →
          </Link>

          {/* TRUST INFORMATION */}
          <div className={styles.trustInfo}>
            <div>
              <span className={styles.trustIcon}>✓</span>
              <span>Secure checkout</span>
            </div>

            <div>
              <span className={styles.trustIcon}>✓</span>
              <span>Convenient payment options</span>
            </div>

            <div>
              <span className={styles.trustIcon}>✓</span>
              <span>Guest checkout available</span>
            </div>
          </div>
        </div>
      </section>

      <div className={styles.continueShopping}>
        <Link to="/">← Continue shopping</Link>
      </div>
    </main>
  );
}