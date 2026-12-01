import styles from './CodNotice.module.css';

export default function CodNotice({ children }) {
  return <div className={styles.root}>{children || 'CodNotice'}</div>;
}