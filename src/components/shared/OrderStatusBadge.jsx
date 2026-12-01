import styles from './OrderStatusBadge.module.css';

export default function OrderStatusBadge({ children }) {
  return <div className={styles.root}>{children || 'OrderStatusBadge'}</div>;
}