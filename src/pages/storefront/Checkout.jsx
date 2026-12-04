
import { useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { cartStore } from '../../store/cartStore';
import { orderApi } from '../../api/orderApi';
import styles from './Checkout.module.css';

const initialForm = {
  customerName: '',
  customerPhone: '',
  deliveryAddress: '',
  consentAccepted: false,
};

function normalizeKenyanPhone(value) {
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

function validatePhone(phone) {
  const normalized = normalizeKenyanPhone(phone);
  return /^254[71]\d{8}$/.test(normalized);
}

function getErrorMessage(error) {
  const data = error?.response?.data;

  if (typeof data === 'string') return data;

  return (
    data?.message ||
    data?.detail ||
    data?.body?.message ||
    error?.message ||
    'Something went wrong. Please try again.'
  );
}

export default function Checkout() {
  const navigate = useNavigate();

  // FIELD REFERENCES

  const customerNameRef = useRef(null);
  const customerPhoneRef = useRef(null);
  const deliveryAddressRef = useRef(null);
  const consentAcceptedRef = useRef(null);

  const [cartItems, setCartItems] = useState(() => cartStore.getItems());
  const [form, setForm] = useState(initialForm);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('CASH_ON_DELIVERY');

  const subtotal = useMemo(
    () =>
      cartItems.reduce(
        (total, item) =>
          total + Number(item.priceKes || 0) * Number(item.quantity || 0),
        0
      ),
    [cartItems]
  );

  // FOCUS FIRST INVALID FIELD

  const focusFirstInvalidField = (validationErrors) => {
    const fieldOrder = [
      {
        name: 'customerName',
        ref: customerNameRef,
      },
      {
        name: 'customerPhone',
        ref: customerPhoneRef,
      },
      {
        name: 'deliveryAddress',
        ref: deliveryAddressRef,
      },
      {
        name: 'consentAccepted',
        ref: consentAcceptedRef,
      },
    ];

    const firstInvalidField = fieldOrder.find(
      (field) => validationErrors[field.name]
    );

    if (!firstInvalidField) return;

    const element = firstInvalidField.ref.current;

    if (!element) return;

    element.scrollIntoView({
      behavior: 'smooth',
      block: 'center',
    });

    element.focus();
  };

  // FORM VALIDATION

  const validateForm = () => {
    const nextErrors = {};

    const name = form.customerName.trim();
    const phone = form.customerPhone.trim();
    const address = form.deliveryAddress.trim();

    if (!name) {
      nextErrors.customerName = 'Enter your full name.';
    } else if (name.length < 3 || name.length > 120) {
      nextErrors.customerName = 'Name must be between 3 and 120 characters.';
    }

    if (!phone) {
      nextErrors.customerPhone = 'Enter your phone number.';
    } else if (!validatePhone(phone)) {
      nextErrors.customerPhone =
        'Enter a valid Kenyan number, e.g. 0712345678.';
    }

    if (!address) {
      nextErrors.deliveryAddress = 'Enter your delivery address.';
    } else if (address.length < 5) {
      nextErrors.deliveryAddress =
        'Please provide a more detailed delivery address.';
    } else if (address.length > 500) {
      nextErrors.deliveryAddress =
        'Delivery address cannot exceed 500 characters.';
    }

    if (!form.consentAccepted) {
      nextErrors.consentAccepted =
        'You must accept the privacy consent to continue.';
    }

    if (!cartItems.length) {
      nextErrors.cart = 'Your cart is empty.';
    } else if (cartItems.length > 50) {
      nextErrors.cart = 'Your cart cannot contain more than 50 items.';
    }

    // CHECK QUANTITIES AND AVAILABLE STOCK

    const productQuantities = new Map();

    for (const item of cartItems) {
      const quantity = Number(item.quantity);

      if (
        !Number.isInteger(quantity) ||
        quantity <= 0 ||
        !item.productId
      ) {
        nextErrors.cart = 'Your cart contains an invalid item.';
        break;
      }

      const previous = productQuantities.get(item.productId) || 0;
      productQuantities.set(item.productId, previous + quantity);
    }

    for (const [productId, quantity] of productQuantities) {
      const matchingItems = cartItems.filter(
        (item) => item.productId === productId
      );

      const stock = matchingItems[0]?.stockQuantity;

      if (
        stock !== null &&
        stock !== undefined &&
        quantity > Number(stock)
      ) {
        nextErrors.cart =
          `The quantity requested for ${matchingItems[0]?.name || 'a product'} ` +
          'exceeds the available stock. Please update your cart.';
        break;
      }
    }

    setErrors(nextErrors);

    // AUTOMATICALLY FOCUS THE FIRST INVALID FIELD

    if (Object.keys(nextErrors).length > 0) {
      focusFirstInvalidField(nextErrors);
      return false;
    }

    return true;
  };

  // HANDLE FIELD CHANGES

  const handleChange = (event) => {
    const { name, value, checked, type } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: type === 'checkbox' ? checked : value,
    }));

    setErrors((previous) => ({
      ...previous,
      [name]: '',
    }));

    setServerError('');
  };

  // SUBMIT CHECKOUT

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (submitting) return;

    setServerError('');

    if (!validateForm()) return;

    setSubmitting(true);

    const checkoutData = {
      customerName: form.customerName.trim(),
      customerPhone: normalizeKenyanPhone(form.customerPhone),
      deliveryAddress: form.deliveryAddress.trim(),
      consentAccepted: true,
      paymentMethod,
      items: cartItems.map((item) => ({
        productId: Number(item.productId),
        quantity: Number(item.quantity),
        selectedSize: item.selectedSize || null,
      })),
    };

    try {
      const order = await orderApi.checkout(checkoutData);

      if (!order?.orderNumber) {
        throw new Error(
          'The order may have been placed, but the server returned an invalid confirmation. Please contact support before trying again.'
        );
      }

      setCartItems([]);

      navigate(
        `/orders/confirmation/${encodeURIComponent(order.orderNumber)}`,
        { state: { order, paymentMethod } }
      );
    } catch (error) {
      const status = error?.response?.status;

      if (status === 400) {
        setServerError(
          getErrorMessage(error) ||
            'Some checkout information is invalid. Please review your details.'
        );
      } else if (status === 404) {
        setServerError(
          'One or more products are no longer available. Please review your cart.'
        );
      } else if (status === 409) {
        setServerError(
          getErrorMessage(error) ||
            'Stock availability has changed. Please update your cart.'
        );
      } else if (!error?.response) {
        setServerError(
          'Unable to reach the server. Check your internet connection and try again.'
        );
      } else {
        setServerError(getErrorMessage(error));
      }
    } finally {
      setSubmitting(false);
    }
  };

  // EMPTY CART

  if (!cartItems.length) {
    return (
      <main className={styles.checkoutPage}>
        <div className={styles.emptyState}>
          <h1>Your cart is empty</h1>
          <p>Add some products before proceeding to checkout.</p>
          <Link to="/" className={styles.primaryButton}>
            Browse products
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className={styles.checkoutPage}>
      <div className={styles.checkoutContainer}>
        <header className={styles.header}>
          <Link to="/cart" className={styles.backLink}>
            ← Back to cart
          </Link>

          <h1>Checkout</h1>
          <p>Enter your delivery details to complete your order.</p>
        </header>

        {serverError && (
          <div className={styles.serverError} role="alert">
            <strong>Checkout unsuccessful</strong>
            <p>{serverError}</p>
          </div>
        )}

        {errors.cart && (
          <div className={styles.serverError} role="alert">
            {errors.cart}
            <Link to="/cart"> Review cart</Link>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          <div className={styles.checkoutGrid}>
            <section className={styles.formSection}>
              <div className={styles.sectionHeading}>
                <span>01</span>
                <div>
                  <h2>Customer information</h2>
                  <p>Who should we deliver this order to?</p>
                </div>
              </div>

              {/* CUSTOMER NAME */}

              <div className={styles.field}>
                <label htmlFor="customerName">Full name</label>

                <input
                  ref={customerNameRef}
                  id="customerName"
                  name="customerName"
                  type="text"
                  autoComplete="name"
                  placeholder="Enter your full name"
                  value={form.customerName}
                  onChange={handleChange}
                  maxLength={120}
                  aria-invalid={Boolean(errors.customerName)}
                  aria-describedby={
                    errors.customerName ? 'name-error' : undefined
                  }
                />

                {errors.customerName && (
                  <span id="name-error" className={styles.fieldError}>
                    {errors.customerName}
                  </span>
                )}
              </div>

              {/* CUSTOMER PHONE */}

              <div className={styles.field}>
                <label htmlFor="customerPhone">Phone number</label>

                <input
                  ref={customerPhoneRef}
                  id="customerPhone"
                  name="customerPhone"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  placeholder="0712 345 678"
                  value={form.customerPhone}
                  onChange={handleChange}
                  maxLength={20}
                  aria-invalid={Boolean(errors.customerPhone)}
                  aria-describedby={
                    errors.customerPhone ? 'phone-error' : undefined
                  }
                />

                {errors.customerPhone && (
                  <span id="phone-error" className={styles.fieldError}>
                    {errors.customerPhone}
                  </span>
                )}

                <small>Use a valid Kenyan mobile number.</small>
              </div>

              {/* DELIVERY ADDRESS */}

              <div className={styles.field}>
                <label htmlFor="deliveryAddress">Delivery address</label>

                <textarea
                  ref={deliveryAddressRef}
                  id="deliveryAddress"
                  name="deliveryAddress"
                  rows={4}
                  autoComplete="street-address"
                  placeholder="Enter your town, estate, building and other delivery directions"
                  value={form.deliveryAddress}
                  onChange={handleChange}
                  maxLength={500}
                  aria-invalid={Boolean(errors.deliveryAddress)}
                  aria-describedby={
                    errors.deliveryAddress ? 'address-error' : undefined
                  }
                />

                {errors.deliveryAddress && (
                  <span id="address-error" className={styles.fieldError}>
                    {errors.deliveryAddress}
                  </span>
                )}
              </div>

              {/* PAYMENT METHOD */}

              <div className={styles.sectionHeading}>
                <span>02</span>
                <div>
                  <h2>Payment method</h2>
                  <p>Choose how you will pay for your order.</p>
                </div>
              </div>

              <div
                className={styles.paymentMethods}
                role="radiogroup"
                aria-label="Choose a payment method"
              >
                <label
                  className={`${styles.paymentOption} ${
                    paymentMethod === 'MPESA_STK_PUSH'
                      ? styles.paymentOptionSelected
                      : ''
                  }`}
                >
                  <div className={styles.paymentOptionHead}>
                    <div className={styles.paymentOptionHeadLeft}>
                      <span className={`${styles.paymentIcon} ${styles.codIcon}`}>
                        M
                      </span>
                      <strong>MPESA</strong>
                    </div>
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="MPESA_STK_PUSH"
                      checked={paymentMethod === 'MPESA_STK_PUSH'}
                      onChange={() => {
                        setPaymentMethod('MPESA_STK_PUSH');
                        setServerError('');
                      }}
                    />
                  </div>
                  <span className={styles.paymentOptionContent}>
                    <span>You will be prompted to enter your MPESA pin and confirm payment.</span>
                  </span>

                </label>

                <label
                  className={`${styles.paymentOption} ${
                    paymentMethod === 'CASH_ON_DELIVERY'
                      ? styles.paymentOptionSelected
                      : ''
                  }`}
                >
                  <div className={styles.paymentOptionHead}>
                    <div className={styles.paymentOptionHeadLeft}>
                      <span className={`${styles.paymentIcon} ${styles.codIcon}`}>
                        COD
                      </span>
                      <strong>Cash on Delivery</strong>
                    </div>
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="CASH_ON_DELIVERY"
                      checked={paymentMethod === 'CASH_ON_DELIVERY'}
                      onChange={() => {
                        setPaymentMethod('CASH_ON_DELIVERY');
                        setServerError('');
                      }}
                    />
                  </div>
                  <span className={styles.paymentOptionContent}>
                    <span>Pay when your order is delivered.</span>
                  </span>

                </label>
              </div>

              {/* PRIVACY CONSENT */}

              <div className={styles.consent}>
                <label>
                  <input
                    ref={consentAcceptedRef}
                    type="checkbox"
                    name="consentAccepted"
                    checked={form.consentAccepted}
                    onChange={handleChange}
                    aria-invalid={Boolean(errors.consentAccepted)}
                  />

                  <span>
                    I consent to the collection and use of my information
                    for processing and delivering this order.
                  </span>
                </label>

                {errors.consentAccepted && (
                  <span className={styles.fieldError}>
                    {errors.consentAccepted}
                  </span>
                )}
              </div>
            </section>

            {/* ORDER SUMMARY */}

            <aside className={styles.summarySection}>
              <h2>Order summary</h2>

              <div className={styles.summaryItems}>
                {cartItems.map((item, index) => (
                  <div
                    className={styles.summaryItem}
                    key={`${item.productId}-${item.selectedSize || 'default'}-${index}`}
                  >
                    <div className={styles.itemImage}>
                      {item.imageUrl ? (
                        <img
                          src={item.imageUrl}
                          alt={item.name}
                        />
                      ) : (
                        <span>No image</span>
                      )}
                    </div>

                    <div className={styles.itemDetails}>
                      <strong>{item.name}</strong>

                      {item.selectedSize && (
                        <small>Size: {item.selectedSize}</small>
                      )}

                      <small>Qty: {item.quantity}</small>
                    </div>

                    <strong className={styles.itemPrice}>
                      KSh {(
                        Number(item.priceKes || 0) *
                        Number(item.quantity || 0)
                      ).toLocaleString('en-KE')}
                    </strong>
                  </div>
                ))}
              </div>

              <div className={styles.totalRow}>
                <span>Order total</span>
                <strong>
                  KSh {subtotal.toLocaleString('en-KE')}
                </strong>
              </div>

              <p className={styles.totalNote}>
                Delivery fees included.
              </p>

              <button
                type="submit"
                className={styles.submitButton}
                disabled={submitting}
              >
                {submitting
                  ? 'Processing your order...'
                  : paymentMethod === 'MPESA_STK_PUSH'
                    ? 'Place order & pay with M-Pesa'
                    : 'Place order'}
              </button>

              <p className={styles.secureNote}>
                {paymentMethod === 'MPESA_STK_PUSH'
                  ? 'An M-Pesa payment prompt will be sent to the phone number provided.'
                  : 'Your order details are securely submitted. Payment is collected on delivery.'}
              </p>
            </aside>
          </div>
        </form>
      </div>
    </main>
  );
}
