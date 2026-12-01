import styles from './Spinner.module.css';

export default function Spinner({ children }) {
  return <div className={styles.root}>{children || 'Spinner'}</div>;
}