
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';

import { dashboardApi } from '../../api/dashboardApi';
import styles from './Dashboard.module.css';

// --------------------------------------------------
// FORMATTERS
// --------------------------------------------------

const formatKes = (amount) =>
  new Intl.NumberFormat('en-KE', {
    style: 'currency',
    currency: 'KES',
    maximumFractionDigits: 0,
  }).format(Number(amount) || 0);

const formatDate = (date) => {
  if (!date) return 'Date unavailable';

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return 'Date unavailable';
  }

  return parsedDate.toLocaleString('en-KE', {
    timeZone: 'Africa/Nairobi',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const formatStatus = (status) => {
  if (!status) return 'Unknown';

  return status
    .replaceAll('_', ' ')
    .toLowerCase()
    .replace(/\b\w/g, (character) => character.toUpperCase());
};

const getPaymentTone = (status) => {
  if (status === 'PAID') return 'success';
  if (status === 'UNPAID') return 'warning';

  return 'neutral';
};

const getOrderTone = (status) => {
  switch (status) {
    case 'PAID':
      return 'info';

    case 'PROCESSING':
      return 'purple';

    case 'OUT_FOR_DELIVERY':
      return 'blue';

    case 'PENDING_PAYMENT':
      return 'warning';

    default:
      return 'neutral';
  }
};

// --------------------------------------------------
// SUMMARY CARD
// --------------------------------------------------

function SummaryCard({
  title,
  icon,
  tone,
  value,
  description,
  loading,
  children,
  valueIsMoney = false,
}) {
  return (
    <article className={styles.summaryCard} aria-busy={loading}>
      <div className={styles.cardHeader}>
        <span className={styles.cardTitle}>{title}</span>

        <span className={`${styles.cardIcon} ${styles[tone]}`}>
          {icon}
        </span>
      </div>

      <div className={styles.cardValueArea}>
        {loading ? (
          <div className={styles.valueSkeleton} />
        ) : (
          <strong
            className={`${styles.cardValue} ${
              valueIsMoney ? styles.moneyValue : ''
            }`}
          >
            {value}
          </strong>
        )}
      </div>

      {loading ? (
        <div className={styles.cardExtraSkeleton} aria-hidden="true">
          <span className={styles.extraSkeletonLine} />
          <span className={styles.extraSkeletonLineShort} />
        </div>
      ) : (
        children
      )}

      <p className={styles.cardDescription}>{description}</p>
    </article>
  );
}

// --------------------------------------------------
// TABLE LOADING SKELETON
// --------------------------------------------------

function TableSkeleton() {
  return (
    <div
      className={styles.tableSkeleton}
      role="status"
      aria-label="Loading pending orders"
    >
      {Array.from({ length: 5 }).map((_, index) => (
        <div className={styles.skeletonRow} key={index}>
          {Array.from({ length: 7 }).map((__, columnIndex) => (
            <span key={columnIndex} />
          ))}
        </div>
      ))}
    </div>
  );
}

// --------------------------------------------------
// EMPTY STATE
// --------------------------------------------------

function EmptyState() {
  return (
    <div className={styles.emptyState}>
      <span className={styles.emptyIcon}>✓</span>
      <strong>No pending orders</strong>
      <p>All orders have been delivered or cancelled.</p>
    </div>
  );
}

// --------------------------------------------------
// DASHBOARD PAGE
// --------------------------------------------------

function Dashboard() {
  const {
    data,
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: ['admin-dashboard'],
    queryFn: dashboardApi.getSummary,
    staleTime: 15000,
    refetchOnWindowFocus: true,
  });

  const pendingOrders = data?.pendingOrders ?? [];

  const errorMessage =
    error?.response?.data?.message ||
    error?.response?.data?.detail ||
    error?.message ||
    'Unable to load dashboard information.';

  return (
    <main className={styles.dashboard}>

      {/* PAGE HEADER */}

      <header className={styles.pageHeader}>
        <div>
          <h1>Dashboard</h1>
          <p>An overview of orders and payments.</p>
        </div>

        <button
          type="button"
          className={styles.refreshButton}
          onClick={() => refetch()}
          disabled={isFetching}
          aria-label="Refresh dashboard"
          title="Refresh dashboard"
        >
          <span className={isFetching ? styles.spinning : ''}>
            ↻
          </span>
        </button>
      </header>

      {/* ERROR MESSAGE */}

      {isError && (
        <div className={styles.errorMessage} role="alert">
          <div>
            <strong>Dashboard could not be loaded</strong>
            <p>{errorMessage}</p>
          </div>

          <button
            type="button"
            onClick={() => refetch()}
            disabled={isFetching}
          >
            Try again
          </button>
        </div>
      )}

      {/* SUMMARY CARDS */}

      <section
        className={styles.summaryGrid}
        aria-label="Dashboard overview"
      >
        {/* TODAY'S ORDERS */}

        <SummaryCard
          title="Today's Orders"
          icon="▤"
          tone="purple"
          value={data?.todayOrdersCount ?? 0}
          description="All orders placed today"
          loading={isLoading}
        >
          <div className={styles.cardExtra}>
            {data?.cancelledOrdersCount > 0 && <span className={styles.cancelledIndicator}>
              <span className={styles.cancelledDot} />
              {data?.cancelledOrdersCount ?? 0} cancelled
            </span>
            }
            <div className={styles.cardAmount}>
              <span>Total order value</span>
              <strong>
                {formatKes(data?.todayOrdersTotalKes)}
              </strong>
            </div>
          </div>
        </SummaryCard>

        {/* PENDING ORDERS */}

        <SummaryCard
          title="Pending Orders"
          icon="◷"
          tone="orange"
          value={data?.pendingOrdersCount ?? 0}
          description="Orders not yet delivered or cancelled"
          loading={isLoading}
        >
          <div className={styles.cardExtra}>
            <div className={styles.cardAmount}>
              <span>Outstanding amount</span>
              <strong>
                {formatKes(data?.outstandingAmountKes)}
              </strong>
            </div>
          </div>
        </SummaryCard>

        {/* REVENUE TODAY */}

        <SummaryCard
          title="Revenue Today"
          icon="KSh"
          tone="green"
          value={formatKes(data?.revenueTodayKes)}
          description="Confirmed payments received today"
          loading={isLoading}
          valueIsMoney
        >
          <div className={styles.cardExtra}>
            <span className={styles.revenueNote}>
              Based on payment confirmation date
            </span>
          </div>
        </SummaryCard>
      </section>

      {/* PENDING ORDERS TABLE */}

      <section className={styles.ordersSection}>
        <div className={styles.sectionHeader}>
          <div>
            <h2>Pending Orders</h2>
            <p>Orders that still need attention and fulfilment.</p>
          </div>

          <Link to="/admin/orders" className={styles.viewAllLink}>
            All orders
            <span aria-hidden="true">→</span>
          </Link>
        </div>

        {/* LOADING */}

        {isLoading ? (
          <TableSkeleton />

        /* ERROR */

        ) : isError ? (
          <div className={styles.tableMessage}>
            Pending orders could not be retrieved.
          </div>

        /* EMPTY STATE */

        ) : pendingOrders.length === 0 ? (
          <EmptyState />

        /* ORDERS TABLE */

        ) : (
          <div className={styles.tableWrapper}>
            <table className={styles.ordersTable}>
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Customer</th>
                  <th>Date</th>
                  <th>Order amount</th>
                  <th>Payment</th>
                  <th>Order status</th>
                  <th />
                </tr>
              </thead>

              <tbody>
                {pendingOrders.map((order) => (
                  <tr key={order.id}>
                    <td>
                      <span className={styles.orderNumber}>
                        {order.orderNumber}
                      </span>
                    </td>

                    <td>
                      <span className={styles.customerName}>
                        {order.customerName}
                      </span>
                    </td>

                    <td>
                      <span className={styles.orderDate}>
                        {formatDate(order.createdAt)}
                      </span>
                    </td>

                    <td>
                      <strong className={styles.orderAmount}>
                        {formatKes(order.totalKes)}
                      </strong>
                    </td>

                    <td>
                      <span
                        className={`${styles.statusBadge} ${
                          styles[getPaymentTone(order.paymentStatus)]
                        }`}
                      >
                        {formatStatus(order.paymentStatus)}
                      </span>
                    </td>

                    <td>
                      <span
                        className={`${styles.statusBadge} ${
                          styles[getOrderTone(order.orderStatus)]
                        }`}
                      >
                        {formatStatus(order.orderStatus)}
                      </span>
                    </td>

                    <td>
                      <Link
                        to={`/admin/orders/${order.id}`}
                        className={styles.viewOrderLink}
                        aria-label={`View order ${order.orderNumber}`}
                      >
                        View
                        <span aria-hidden="true">→</span>
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* TABLE FOOTER */}

        {!isLoading && !isError && pendingOrders.length > 0 && (
          <div className={styles.tableFooter}>
            Showing the latest {pendingOrders.length} pending orders
          </div>
        )}
      </section>
    </main>
  );
}

export default Dashboard;
