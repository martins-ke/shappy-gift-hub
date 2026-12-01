
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { apiClient } from '../../api/apiClient';
import Register from '../../pages/auth/Register';
import styles from './OwnerRegistrationGate.module.css';

export default function OwnerRegistrationGate() {
  const {
    data: ownerExists,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ['owner-registration-status'],
    queryFn: async () => {
      const response = await apiClient.get(
        '/api/auth/registration-status'
      );

      return response.data.body;
    },
    staleTime: 0,
    refetchOnMount: 'always',
  });

  if (isLoading) {
    return (
      <div className={styles.state}>
        Checking registration availability...
      </div>
    );
  }

  if (isError) {
    return (
      <div className={styles.state}>
        <h2>Unable to check registration</h2>
        <p>
          We couldn't check whether store registration is available.
          Please check your connection and try again.
        </p>

        <button
          type="button"
          onClick={() => refetch()}
        >
          Try again
        </button>
      </div>
    );
  }

  if (ownerExists) {
    return (
      <div className={styles.page}>
        <section className={styles.card}>
          <div className={styles.icon}>🛍️</div>

          <h1>You're welcome to shop with us!</h1>

          <p>
            Customer accounts aren't available just yet, but you
            can still enjoy everything our store has to offer.
          </p>

          <p>
            Browse products, add your favourites to your cart
            and place your order as a guest. No account needed!
          </p>

          <Link to="/" className={styles.button}>
            Start shopping
          </Link>

          <span className={styles.note}>
            Happy shopping!
          </span>
        </section>
      </div>
    );
  }

  return <Register />;
}
