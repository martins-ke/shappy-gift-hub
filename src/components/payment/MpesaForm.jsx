import styles from './MpesaForm.module.css';

export default function MpesaForm({ children }) {
  return <div className={styles.root}>{children || 'MpesaForm'}</div>;
}