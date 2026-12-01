import styles from './SearchBar.module.css';

export default function SearchBar({ children }) {
  return <div className={styles.root}>{children || 'SearchBar'}</div>;
}