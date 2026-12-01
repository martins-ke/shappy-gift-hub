import styles from './QuantityStepper.module.css';

export default function QuantityStepper({ children }) {
  return <div className={styles.root}>{children || 'QuantityStepper'}</div>;
}