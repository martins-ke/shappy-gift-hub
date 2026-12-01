
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { orderApi } from '../../api/orderApi';
import styles from './OrderList.module.css';

const PAGE_SIZE = 10;

const formatKes = (amount) =>
  new Intl.NumberFormat('en-KE', {
    style: 'currency',
    currency: 'KES',
    maximumFractionDigits: 0,
  }).format(amount ?? 0);

const formatDate = (date) =>
  new Date(date).toLocaleString('en-KE', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

const statusClass = (status) =>
  status?.toLowerCase().replaceAll('_', '-');

export default function OrderList() {
  const [page, setPage] = useState(0);
  const [paymentStatus, setPaymentStatus] = useState('');
  const [orderStatus, setOrderStatus] = useState('');

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['admin-orders', page, paymentStatus, orderStatus],
    queryFn: () =>
      orderApi.getAdminOrders({
        page,
        size: PAGE_SIZE,
        sortBy: 'createdAt',
        sortDir: 'desc',
        ...(paymentStatus && { paymentStatus }),
        ...(orderStatus && { orderStatus }),
      }),
  });

  const orders = data?.content ?? [];

  const handleFilterChange = (setter) => (event) => {
    setter(event.target.value);
    setPage(0);
  };

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div>
          <p className={styles.eyebrow}>SALES MANAGEMENT</p>
          <h1>Orders</h1>
          <p className={styles.subtitle}>
            Manage customer orders and payments.
          </p>
        </div>
      </header>

      <section className={styles.filters}>
        <div className={styles.filterGroup}>
          <label htmlFor="paymentFilter">Payment status</label>
          <select
            id="paymentFilter"
            value={paymentStatus}
            onChange={handleFilterChange(setPaymentStatus)}
          >
            <option value="">All payments</option>
            <option value="UNPAID">Unpaid</option>
            <option value="PAID">Paid</option>
          </select>
        </div>

        <div className={styles.filterGroup}>
          <label htmlFor="orderFilter">Order status</label>
          <select
            id="orderFilter"
            value={orderStatus}
            onChange={handleFilterChange(setOrderStatus)}
          >
            <option value="">All orders</option>
            <option value="PENDING_PAYMENT">Pending payment</option>
            <option value="PAID">Paid</option>
            <option value="PROCESSING">Processing</option>
            <option value="OUT_FOR_DELIVERY">Out for delivery</option>
            <option value="DELIVERED">Delivered</option>
            <option value="CANCELLED">Cancelled</option>
          </select>
        </div>
      </section>

      {isLoading && (
        <div className={styles.message}>Loading orders...</div>
      )}

      {isError && (
        <div className={styles.error}>
          {error?.response?.data?.message ||
            'Unable to load orders. Please try again.'}
        </div>
      )}

      {!isLoading && !isError && (
        <>
          <div className={styles.tableWrapper}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Customer</th>
                  <th>Total</th>
                  <th>Payment</th>
                  <th>Order status</th>
                  <th>Date</th>
                  <th></th>
                </tr>
              </thead>

              <tbody>
                {orders.length === 0 ? (
                  <tr>
                    <td colSpan="7" className={styles.empty}>
                      No orders found.
                    </td>
                  </tr>
                ) : (
                  orders.map((order) => (
                    <tr key={order.id}>
                      <td className={styles.orderNumber}>
                        {order.orderNumber}
                      </td>
                      <td>{order.customerName}</td>
                      <td className={styles.amount}>
                        {formatKes(order.totalKes)}
                      </td>
                      <td>
                        <span
                          className={`${styles.status} ${
                            styles[statusClass(order.paymentStatus)]
                          }`}
                        >
                          {order.paymentStatus?.replaceAll('_', ' ')}
                        </span>
                      </td>
                      <td>
                        <span
                          className={`${styles.status} ${
                            styles[statusClass(order.orderStatus)]
                          }`}
                        >
                          {order.orderStatus?.replaceAll('_', ' ')}
                        </span>
                      </td>
                      <td>{formatDate(order.createdAt)}</td>
                      <td>
                        <Link
                          to={`/admin/orders/${order.id}`}
                          className={styles.viewLink}
                        >
                          View
                        </Link>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className={styles.pagination}>
            <span>
              Page {(data?.page ?? page) + 1} of {data?.totalPages ?? 1}
              {' · '}
              {data?.totalElements ?? 0} orders
            </span>

            <div>
              <button
                type="button"
                disabled={data?.first ?? true}
                onClick={() => setPage((current) => current - 1)}
              >
                Previous
              </button>
              <button
                type="button"
                disabled={data?.last ?? true}
                onClick={() => setPage((current) => current + 1)}
              >
                Next
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
