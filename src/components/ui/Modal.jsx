import styles from './Modal.module.css';

export default function Modal({ children }) {
  return <div className={styles.root}>{children || 'Modal'}</div>;
}