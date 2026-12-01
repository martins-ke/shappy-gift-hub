import styles from './ConfirmDialog.module.css';

export default function ConfirmDialog({ children }) {
  return <div className={styles.root}>{children || 'ConfirmDialog'}</div>;
}