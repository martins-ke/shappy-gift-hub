import { useState } from 'react';
import { Link } from 'react-router-dom';
import { orderApi } from '../../api/orderApi';
import styles from './TrackOrder.module.css';

const normalizePhone = (phone) => {
  let value = phone.replace(/[\s-]/g, '');

  if (value.startsWith('+')) value = value.substring(1);
  if (value.startsWith('0')) value = `254${value.substring(1)}`;
  else if (value.startsWith('7') || value.startsWith('1')) {
    value = `254${value}`;
  }

  return value;
};

const formatCurrency = (amount) =>
  new Intl.NumberFormat('en-KE', {
    style: 'currency',
    currency: 'KES',
    maximumFractionDigits: 2,
  }).format(amount || 0);

const formatDate = (date) => {
  if (!date) return 'Not available';

  return new Date(date).toLocaleString('en-KE', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
};

const getStatusClass = (status) => {
  const value = status?.toLowerCase() || '';

  if (['delivered', 'paid', 'completed'].some((s) => value.includes(s))) {
    return styles.success;
  }

  if (['cancelled', 'failed', 'rejected'].some((s) => value.includes(s))) {
    return styles.danger;
  }

  if (['pending', 'processing', 'unpaid'].some((s) => value.includes(s))) {
    return styles.warning;
  }

  return styles.neutral;
};

const formatStatus = (status) =>
  status?.replaceAll('_', ' ') || 'Unknown';

function TrackOrder() {
  const [form, setForm] = useState({
    orderNumber: '',
    phone: '',
  });

  const [errors, setErrors] = useState({});
  const [order, setOrder] = useState(null);
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));

    setErrors((prev) => ({
      ...prev,
      [name]: '',
    }));

    setServerError('');
  };

  const validate = () => {
    const newErrors = {};

    if (!form.orderNumber.trim()) {
      newErrors.orderNumber = 'Enter your order number.';
    }

    const phone = normalizePhone(form.phone.trim());

    if (!form.phone.trim()) {
      newErrors.phone = 'Enter the phone number used during checkout.';
    } else if (!/^254[71]\d{8}$/.test(phone)) {
      newErrors.phone = 'Enter a valid Kenyan phone number.';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validate()) return;

    setLoading(true);
    setServerError('');
    setOrder(null);

    try {
      const result = await orderApi.trackOrder(
        form.orderNumber.trim().toUpperCase(),
        normalizePhone(form.phone.trim())
      );

      if (!result) {
        setServerError('No order information was returned.');
        return;
      }

      setOrder(result);
    } catch (error) {
      const status = error.response?.status;

      if (status === 404) {
        setServerError(
          'We could not find an order matching those details. Check your order number and phone number.'
        );
      } else if (!error.response) {
        setServerError(
          'Unable to connect to the server. Check your internet connection and try again.'
        );
      } else {
        setServerError(
          error.response?.data?.message ||
          error.response?.data?.detail ||
          'Something went wrong while tracking your order. Please try again.'
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const handleTrackAnother = () => {
    setOrder(null);
    setForm({ orderNumber: '', phone: '' });
    setServerError('');
    setErrors({});
  };

  return (
    <main className={styles.page}>
      <div className={styles.container}>
        <Link to="/" className={styles.backLink}>
          <span aria-hidden="true">←</span>
          Back
        </Link>

        <header className={styles.header}>
          <h1>Track your order</h1>
          <p>
            Enter your order number and the phone number you used
            during checkout to check your order status.
          </p>
        </header>

        {!order && (
          <section className={styles.searchCard}>
            <form onSubmit={handleSubmit} noValidate>
              <div className={styles.field}>
                <label htmlFor="orderNumber">Order number</label>
                <input
                  id="orderNumber"
                  name="orderNumber"
                  type="text"
                  placeholder="e.g. NXC-261129-K7M2P9"
                  value={form.orderNumber}
                  onChange={handleChange}
                  className={errors.orderNumber ? styles.inputError : ''}
                  autoComplete="off"
                />
                {errors.orderNumber && (
                  <span className={styles.fieldError}>
                    {errors.orderNumber}
                  </span>
                )}
              </div>

              <div className={styles.field}>
                <label htmlFor="phone">Phone number</label>
                <input
                  id="phone"
                  name="phone"
                  type="tel"
                  placeholder="07XXXXXXXX"
                  value={form.phone}
                  onChange={handleChange}
                  className={errors.phone ? styles.inputError : ''}
                  autoComplete="tel"
                />
                {errors.phone && (
                  <span className={styles.fieldError}>
                    {errors.phone}
                  </span>
                )}
                <span className={styles.hint}>
                  Use the same phone number you entered during checkout.
                </span>
              </div>

              {serverError && (
                <div className={styles.errorMessage} role="alert">
                  {serverError}
                </div>
              )}

              <button
                type="submit"
                className={styles.submitButton}
                disabled={loading}
              >
                {loading ? 'Searching...' : 'Track order'}
              </button>
            </form>
          </section>
        )}

        {order && (
          <section className={styles.resultCard} aria-live="polite">
            <div className={styles.resultHeader}>
              <div>
                <span className={styles.eyebrow}>Order found</span>
                <h2>{order.orderNumber}</h2>
              </div>
              <span
                className={`${styles.status} ${getStatusClass(order.orderStatus)}`}
              >
                {formatStatus(order.orderStatus)}
              </span>
            </div>

            <div className={styles.orderMeta}>
              <div>
                <span>Order date</span>
                <strong>{formatDate(order.createdAt)}</strong>
              </div>
              <div>
                <span>Payment method</span>
                <strong>{formatStatus(order.paymentMethod)}</strong>
              </div>
              <div>
                <span>Payment status</span>
                <strong
                  className={`${styles.statusText} ${getStatusClass(order.paymentStatus)}`}
                >
                  {formatStatus(order.paymentStatus)}
                </strong>
              </div>
            </div>

            <div className={styles.divider} />

            <h3>Order items</h3>

            <div className={styles.items}>
              {order.items?.map((item, index) => (
                <div
                  className={styles.item}
                  key={`${item.productId}-${item.selectedSize || 'default'}-${index}`}
                >
                  <div className={styles.itemInfo}>
                    <strong>{item.productName}</strong>
                    <span>
                      Qty: {item.quantity}
                      {item.selectedSize && ` · Size: ${item.selectedSize}`}
                    </span>
                    <span>{formatCurrency(item.unitPriceKes)} each</span>
                  </div>

                  <strong className={styles.itemTotal}>
                    {formatCurrency(item.lineTotalKes)}
                  </strong>
                </div>
              ))}
            </div>

            <div className={styles.total}>
              <span>Total amount</span>
              <strong>{formatCurrency(order.totalKes)}</strong>
            </div>

            {order.paymentMethod === 'CASH_ON_DELIVERY' && (
              <div className={styles.paymentNotice}>
                <strong>Cash on Delivery</strong>
                <p>
                  Your payment is expected when your order is delivered.
                </p>
              </div>
            )}

            <button
              type="button"
              className={styles.anotherButton}
              onClick={handleTrackAnother}
            >
              Track another order
            </button>
          </section>
        )}

        <p className={styles.helpText}>
          Need help with your order? Please contact our support team.
        </p>
      </div>
    </main>
  );
}

export default TrackOrder;