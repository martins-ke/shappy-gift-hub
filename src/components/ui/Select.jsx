import styles from './Select.module.css';

export default function Select({ children }) {
  return <div className={styles.root}>{children || 'Select'}</div>;
}