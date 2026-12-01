import styles from './CategoryFilter.module.css';

export default function CategoryFilter({ children }) {
  return <div className={styles.root}>{children || 'CategoryFilter'}</div>;
}