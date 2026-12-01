import styles from './PaymentStatus.module.css';

export default function PaymentStatus({ children }) {
  return <div className={styles.root}>{children || 'PaymentStatus'}</div>;
}