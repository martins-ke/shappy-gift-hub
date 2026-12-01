import styles from './PaymentStatusBadge.module.css';

export default function PaymentStatusBadge({ children }) {
  return <div className={styles.root}>{children || 'PaymentStatusBadge'}</div>;
}