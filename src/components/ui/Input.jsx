import styles from './Input.module.css';

export default function Input({ children }) {
  return <div className={styles.root}>{children || 'Input'}</div>;
}