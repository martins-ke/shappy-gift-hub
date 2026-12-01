import { useState, useEffect } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { MdContentCopy, MdCheck } from 'react-icons/md';
import { orderApi } from '../../api/orderApi';
import styles from './OrderConfirmation.module.css';
import { cartStore } from '../../store/cartStore';

function normalizePhone(value) {
  let digits = value.replace(/\D/g, '');

  if (digits.startsWith('0') && digits.length === 10) {
    digits = `254${digits.slice(1)}`;
  } else if (
    (digits.startsWith('7') || digits.startsWith('1')) &&
    digits.length === 9
  ) {
    digits = `254${digits}`;
  }

  return digits;
}

function formatCurrency(value) {
  return `KSh ${Number(value || 0).toLocaleString('en-KE')}`;
}

function getErrorMessage(error) {
  return (
    error?.response?.data?.message ||
    error?.response?.data?.detail ||
    error?.message ||
    'Unable to retrieve your order. Please try again.'
  );
}

export default function OrderConfirmation() {
  const { orderNumber } = useParams();
  const location = useLocation();

  const initialOrder = location.state?.order;

  const [order, setOrder] = useState(
    initialOrder?.orderNumber === orderNumber ? initialOrder : null
  );

  const [phone, setPhone] = useState('');
  const [phoneError, setPhoneError] = useState('');
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showInfo, setShowInfo] = useState(false);

  const retrieveOrder = async (event) => {
    event.preventDefault();

    setPhoneError('');
    setServerError('');

    if (!phone.trim()) {
      setPhoneError('Enter the phone number used during checkout.');
      return;
    }

    const normalizedPhone = normalizePhone(phone);

    if (!/^254[71]\d{8}$/.test(normalizedPhone)) {
      setPhoneError('Enter a valid Kenyan phone number.');
      return;
    }

    setLoading(true);

    try {
      const result = await orderApi.trackOrder(orderNumber, normalizedPhone);

      if (!result?.orderNumber) {
        throw new Error('The server returned an invalid order response.');
      }

      setOrder(result);
    } catch (error) {
      setServerError(
        error?.response?.status === 404
          ? 'We could not find this order using the supplied details. Check your order number and phone number.'
          : getErrorMessage(error)
      );
    } finally {
      setLoading(false);
    }
  };

  const copyOrderNumber = async () => {
    try {
      await navigator.clipboard.writeText(orderNumber);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
      setServerError(
        'Unable to copy the order number. Please copy it manually.'
      );
    }
  };

  useEffect(() => {
    cartStore.clear();
  }, []);

  if (!order) {
    return (
      <main className={styles.page}>
        <section className={styles.lookupCard}>
          <div className={styles.lookupIcon}>?</div>

          <h1>Retrieve your order</h1>

          <p>
            Enter the phone number used during checkout to retrieve
            your order details.
          </p>

          <div className={styles.orderNumberBox}>
            <span>Order number</span>
            <strong>{orderNumber}</strong>
          </div>

          {serverError && (
            <div className={styles.errorMessage} role="alert">
              {serverError}
            </div>
          )}

          <form onSubmit={retrieveOrder} noValidate>
            <div className={styles.field}>
              <label htmlFor="phone">Customer phone number</label>
              <input
                id="phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                placeholder="0712 345 678"
                value={phone}
                onChange={(event) => {
                  setPhone(event.target.value);
                  setPhoneError('');
                  setServerError('');
                }}
                maxLength={20}
                aria-invalid={Boolean(phoneError)}
              />

              {phoneError && (
                <span className={styles.fieldError}>{phoneError}</span>
              )}
            </div>

            <button
              type="submit"
              className={styles.primaryButton}
              disabled={loading}
            >
              {loading ? 'Retrieving order...' : 'Retrieve order'}
            </button>
          </form>

          <Link to="/" className={styles.backLink}>
            Back to shopping
          </Link>
        </section>
      </main>
    );
  }

  return (
    <main className={styles.page}>
      <div className={styles.container}>
        <section className={styles.successHeader}>
          <div className={styles.successIcon}>✓</div>

          <span className={styles.successLabel}>Order received</span>

          <h1>Thanks for shopping with us 😊 🤝</h1>

          <p>
            Your order has been successfully placed. Keep your order number
            to track its progress.
          </p>
        </section>

        <div className={styles.copyRow}>
          <button
            type="button"
            className={styles.copyOrderButton}
            onClick={copyOrderNumber}
            aria-label="Copy order number"
          >
            {copied ? <MdCheck size={16} /> : <MdContentCopy size={16} />}
            <span>{copied ? 'Copied' : 'Copy number'}</span>
          </button>

          <code className={styles.orderNumberText}>{order.orderNumber}</code>
        </div>

        <div className={styles.actions}>
          <button
            type="button"
            className={styles.secondaryButton}
            onClick={() => setShowInfo((v) => !v)}
            aria-expanded={showInfo}
            aria-controls="order-info"
          >
            Order information
            <span
              className={`${styles.chevron} ${
                showInfo ? styles.chevronOpen : ''
              }`}
              aria-hidden="true"
            >
              ▾
            </span>
          </button>

          <Link to="/" className={styles.primaryButton}>
            Continue shopping
          </Link>
        </div>

        {serverError && (
          <div className={styles.errorMessage} role="alert">
            {serverError}
          </div>
        )}

        {showInfo && (
          <section id="order-info" className={styles.orderCard}>
            <div className={styles.orderNumberHeader}>
              <div>
                <span>ORDER NUMBER</span>
                <strong>{order.orderNumber}</strong>
              </div>
            </div>

            <div className={styles.statusGrid}>
              <div className={styles.statusItem}>
                <span>Order status</span>
                <strong>
                  {order.orderStatus?.replaceAll('_', ' ') || 'Pending'}
                </strong>
              </div>

              <div className={styles.statusItem}>
                <span>Payment status</span>
                <strong>{order.paymentStatus || 'UNPAID'}</strong>
              </div>

              <div className={styles.statusItem}>
                <span>Payment method</span>
                <strong>
                  {order.paymentMethod?.replaceAll('_', ' ') ||
                    'CASH ON DELIVERY'}
                </strong>
              </div>

              <div className={styles.statusItem}>
                <span>Order date</span>
                <strong>
                  {order.createdAt
                    ? new Date(order.createdAt).toLocaleString('en-KE', {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      })
                    : 'Just now'}
                </strong>
              </div>
            </div>

            <div className={styles.itemsSection}>
              <h2>Order items</h2>

              {order.items?.length ? (
                order.items.map((item, index) => (
                  <div
                    className={styles.orderItem}
                    key={`${item.productId}-${
                      item.selectedSize || 'default'
                    }-${index}`}
                  >
                    <div className={styles.itemInfo}>
                      <strong>{item.productName}</strong>

                      {item.selectedSize && (
                        <span>Size: {item.selectedSize}</span>
                      )}

                      <span>
                        {item.quantity} × {formatCurrency(item.unitPriceKes)}
                      </span>
                    </div>

                    <strong>{formatCurrency(item.lineTotalKes)}</strong>
                  </div>
                ))
              ) : (
                <p className={styles.mutedText}>
                  No item details were returned.
                </p>
              )}
            </div>

            <div className={styles.totalRow}>
              <span>Total amount</span>
              <strong>{formatCurrency(order.totalKes)}</strong>
            </div>

            <div className={styles.paymentNotice}>
              <strong>Cash on Delivery</strong>
              <p>
                Please prepare the payment when your order is delivered.
                Your order is currently marked as unpaid.
              </p>
            </div>
          </section>
        )}
      </div>
    </main>
  );
}