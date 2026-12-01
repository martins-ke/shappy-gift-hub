import styles from './PaymentMethodPicker.module.css';

export default function PaymentMethodPicker({ children }) {
  return <div className={styles.root}>{children || 'PaymentMethodPicker'}</div>;
}