import styles from './Pagination.module.css';

export default function Pagination({ page = 0, totalPages = 1, onPageChange }) {
  return (
    <div className={styles.root}>
      <button type="button" disabled={page <= 0} onClick={() => onPageChange?.(page - 1)}>
        Previous
      </button>
      <span>
        Page {page + 1} of {Math.max(1, totalPages)}
      </span>
      <button type="button" disabled={page + 1 >= totalPages} onClick={() => onPageChange?.(page + 1)}>
        Next
      </button>
    </div>
  );
}
