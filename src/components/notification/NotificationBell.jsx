import styles from './NotificationBell.module.css';

export default function NotificationBell({ children }) {
  return <div className={styles.root}>{children || 'NotificationBell'}</div>;
}