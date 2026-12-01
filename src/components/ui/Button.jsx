import styles from './Button.module.css';

export default function Button({ children }) {
  return <div className={styles.root}>{children || 'Button'}</div>;
}