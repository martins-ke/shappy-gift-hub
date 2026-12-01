import styles from './SizeSelector.module.css';

export default function SizeSelector({ children }) {
  return <div className={styles.root}>{children || 'SizeSelector'}</div>;
}