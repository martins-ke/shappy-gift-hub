import styles from './ProductCard.module.css';

export default function ProductCard({ children }) {
  return <div className={styles.root}>{children || 'ProductCard'}</div>;
}