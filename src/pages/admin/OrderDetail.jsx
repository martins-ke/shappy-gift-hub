
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { orderApi } from '../../api/orderApi';
import styles from './OrderDetail.module.css';

const formatKes = (amount) =>
  new Intl.NumberFormat('en-KE', {
    style: 'currency',
    currency: 'KES',
    maximumFractionDigits: 0,
  }).format(amount ?? 0);

const formatDate = (date) =>
  date
    ? new Date(date).toLocaleString('en-KE', {
        dateStyle: 'medium',
        timeStyle: 'short',
      })
    : '—';

const formatStatus = (status) =>
  status?.replaceAll('_', ' ') ?? '—';

const statusClass = (status) =>
  status?.toLowerCase().replaceAll('_', '-');

export default function OrderDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [selectedStatus, setSelectedStatus] = useState('');
  const [actionError, setActionError] = useState('');

  const {
    data: order,
    isLoading,
    isError,
    error,
  } = useQuery({
    queryKey: ['admin-order', id],
    queryFn: () => orderApi.getAdminOrder(id),
  });

  const refreshOrders = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['admin-order', id] }),
      queryClient.invalidateQueries({ queryKey: ['admin-orders'] }),
    ]);
    setActionError('');
  };

  const handleMutation = (mutationFn) =>
    useMutation({
      mutationFn,
      onSuccess: refreshOrders,
      onError: (error) => {
        setActionError(
          error?.response?.data?.message ||
            'The operation failed. Please try again.',
        );
      },
    });

  const statusMutation = handleMutation(({ orderStatus }) =>
    orderApi.updateOrderStatus(id, orderStatus),
  );

  const paidMutation = handleMutation(() =>
    orderApi.markOrderPaid(id),
  );

  const rollbackMutation = handleMutation(() =>
    orderApi.rollbackOrder(id),
  );

  const busy =
    statusMutation.isPending ||
    paidMutation.isPending ||
    rollbackMutation.isPending;

  const handleStatusUpdate = () => {
    if (!selectedStatus) return;

    setActionError('');
    statusMutation.mutate({ orderStatus: selectedStatus });
  };

  const handleMarkPaid = () => {
    if (!window.confirm('Confirm that you have received this payment?')) {
      return;
    }

    setActionError('');
    paidMutation.mutate();
  };

  const handleRollback = () => {
    if (
      !window.confirm(
        'Rollback this order? Reserved product stock will be restored.',
      )
    ) {
      return;
    }

    setActionError('');
    rollbackMutation.mutate();
  };

  if (isLoading) {
    return <div className={styles.message}>Loading order details...</div>;
  }

  if (isError || !order) {
    return (
      <div className={styles.page}>
        <p className={styles.error}>
          {error?.response?.data?.message ||
            'Unable to load this order.'}
        </p>
        <Link to="/admin/orders" className={styles.backLink}>
          Back to orders
        </Link>
      </div>
    );
  }

  const isCod = order.paymentMethod === 'CASH_ON_DELIVERY';
  const canMarkPaid =
    isCod &&
    order.paymentStatus !== 'PAID' &&
    order.orderStatus !== 'CANCELLED' &&
    !order.rolledBackAt;

  const canRollback =
    !order.rolledBackAt &&
    (order.orderStatus === 'CANCELLED' ||
      (order.orderStatus === 'PENDING_PAYMENT' &&
        order.paymentStatus === 'UNPAID'));

  const availableStatuses = {
    PENDING_PAYMENT: ['PROCESSING', 'CANCELLED'],
    PAID: ['PROCESSING', 'CANCELLED'],
    PROCESSING: ['OUT_FOR_DELIVERY', 'CANCELLED'],
    OUT_FOR_DELIVERY: ['DELIVERED'],
    DELIVERED: [],
    CANCELLED: [],
  };

  const allowedStatuses =
    availableStatuses[order.orderStatus] ?? [];

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div>
          <Link to="/admin/orders" className={styles.backLink}>
            ← Back to orders
          </Link>
          <p className={styles.eyebrow}>ORDER MANAGEMENT</p>
          <h1>{order.orderNumber}</h1>
          <p className={styles.subtitle}>
            Placed {formatDate(order.createdAt)}
          </p>
        </div>

        <span
          className={`${styles.status} ${
            styles[statusClass(order.orderStatus)]
          }`}
        >
          {formatStatus(order.orderStatus)}
        </span>
      </header>

      {actionError && (
        <div className={styles.error}>{actionError}</div>
      )}

      <div className={styles.layout}>
        <main className={styles.main}>
          <section className={styles.card}>
            <h2>Order items</h2>

            <div className={styles.items}>
              {order.items?.map((item, index) => (
                <div
                  className={styles.item}
                  key={`${item.productId}-${index}`}
                >
                  <div className={styles.itemInfo}>
                    <strong>{item.productName}</strong>
                    <span>
                      {formatKes(item.unitPriceKes)} × {item.quantity}
                      {item.selectedSize && ` · Size ${item.selectedSize}`}
                    </span>
                  </div>

                  <strong>{formatKes(item.lineTotalKes)}</strong>
                </div>
              ))}
            </div>

            <div className={styles.total}>
              <span>Order total</span>
              <strong>{formatKes(order.totalKes)}</strong>
            </div>
          </section>

          <section className={styles.card}>
            <h2>Customer information</h2>

            <div className={styles.infoGrid}>
              <div>
                <span>Customer name</span>
                <strong>{order.customerName}</strong>
              </div>

              <div>
                <span>Phone number</span>
                <strong>{order.customerPhone}</strong>
              </div>

              <div className={styles.address}>
                <span>Delivery address</span>
                <strong>{order.deliveryAddress}</strong>
              </div>
            </div>
          </section>

          <section className={styles.card}>
            <h2>Payment information</h2>

            <div className={styles.infoGrid}>
              <div>
                <span>Payment method</span>
                <strong>
                  {formatStatus(order.paymentMethod)}
                </strong>
              </div>

              <div>
                <span>Payment status</span>
                <strong
                  className={`${styles.status} ${
                    styles[statusClass(order.paymentStatus)]
                  }`}
                >
                  {formatStatus(order.paymentStatus)}
                </strong>
              </div>

              <div>
                <span>Marked paid at</span>
                <strong>{formatDate(order.markedPaidAt)}</strong>
              </div>

              {order.markedPaidBy && (
                <div>
                  <span>Marked paid by owner ID</span>
                  <strong>{order.markedPaidBy}</strong>
                </div>
              )}
            </div>
          </section>
        </main>

        <aside className={styles.sidebar}>
          <section className={styles.card}>
            <h2>Manage order</h2>

            <div className={styles.actionGroup}>
              <label htmlFor="orderStatus">Update order status</label>

              <select
                id="orderStatus"
                value={selectedStatus}
                onChange={(event) =>
                  setSelectedStatus(event.target.value)
                }
                disabled={busy || allowedStatuses.length === 0}
              >
                <option value="">Select new status</option>
                {allowedStatuses.map((status) => (
                  <option key={status} value={status}>
                    {formatStatus(status)}
                  </option>
                ))}
              </select>

              <button
                type="button"
                className={styles.primaryButton}
                disabled={busy || !selectedStatus}
                onClick={handleStatusUpdate}
              >
                {statusMutation.isPending
                  ? 'Updating...'
                  : 'Update status'}
              </button>
            </div>

            {canMarkPaid && (
              <div className={styles.actionGroup}>
                <p className={styles.actionDescription}>
                  Confirm payment received for this cash-on-delivery order.
                </p>

                <button
                  type="button"
                  className={styles.successButton}
                  disabled={busy}
                  onClick={handleMarkPaid}
                >
                  {paidMutation.isPending
                    ? 'Processing...'
                    : 'Mark as paid'}
                </button>
              </div>
            )}

            {canRollback && (
              <div className={styles.actionGroup}>
                <p className={styles.actionDescription}>
                  Restore the reserved stock and permanently cancel this order.
                </p>

                <button
                  type="button"
                  className={styles.dangerButton}
                  disabled={busy}
                  onClick={handleRollback}
                >
                  {rollbackMutation.isPending
                    ? 'Rolling back...'
                    : 'Rollback order'}
                </button>
              </div>
            )}

            {order.rolledBackAt && (
              <p className={styles.rollbackNotice}>
                This order was rolled back on {formatDate(order.rolledBackAt)}.
              </p>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}
