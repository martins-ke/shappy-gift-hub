
import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { authApi } from '../../api/authApi';
import { authStore } from '../../store/authStore';
import { useAuth } from '../../store/useAuth';
import styles from './Register.module.css';

export default function Register() {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    password: '',
    confirmPassword: '',
    setupKey: '',
  });

  const [validationError, setValidationError] = useState('');

  const mutation = useMutation({
    mutationFn: ({ fullName, email, password, setupKey }) =>
      authApi.register(
        { fullName, email, password },
        setupKey.trim() || undefined
      ),
    onSuccess: (data) => {
      authStore.setAuth(data.token, data.user);
      navigate('/admin', { replace: true });
    },
  });

  if (isAuthenticated) {
    return <Navigate to="/admin" replace />;
  }

  const handleChange = (e) => {
    setForm((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setValidationError('');

    if (form.password !== form.confirmPassword) {
      setValidationError('Passwords do not match.');
      return;
    }

    if (form.password.length < 8) {
      setValidationError('Password must contain at least 8 characters.');
      return;
    }

    mutation.mutate(form);
  };

  const errorMessage =
    mutation.error?.response?.data?.message ||
    mutation.error?.response?.data?.body?.message ||
    mutation.error?.message;

  return (
    <main className={styles.page}>
      <section className={styles.card}>
        <Link to="/" className={styles.brand}>
          Nex<span>Cart</span>
        </Link>

        <div className={styles.heading}>
          <h1>Create owner account</h1>
          <p>Set up your account to start managing your store.</p>
        </div>

        <form onSubmit={handleSubmit} className={styles.form}>
          <div className={styles.field}>
            <label htmlFor="fullName">Full name</label>
            <input
              id="fullName"
              name="fullName"
              type="text"
              value={form.fullName}
              onChange={handleChange}
              placeholder="Your full name"
              maxLength={120}
              autoComplete="name"
              required
            />
          </div>

          <div className={styles.field}>
            <label htmlFor="email">Email address</label>
            <input
              id="email"
              name="email"
              type="email"
              value={form.email}
              onChange={handleChange}
              placeholder="you@example.com"
              maxLength={160}
              autoComplete="email"
              required
            />
          </div>

          <div className={styles.field}>
            <label htmlFor="password">Password</label>
            <input
              id="password"
              name="password"
              type="password"
              value={form.password}
              onChange={handleChange}
              placeholder="At least 8 characters"
              minLength={8}
              maxLength={72}
              autoComplete="new-password"
              required
            />
          </div>

          <div className={styles.field}>
            <label htmlFor="confirmPassword">Confirm password</label>
            <input
              id="confirmPassword"
              name="confirmPassword"
              type="password"
              value={form.confirmPassword}
              onChange={handleChange}
              placeholder="Enter password again"
              autoComplete="new-password"
              required
            />
          </div>

          <div className={styles.field}>
            <label htmlFor="setupKey">Owner setup key</label>
            <input
              id="setupKey"
              name="setupKey"
              type="password"
              value={form.setupKey}
              onChange={handleChange}
              placeholder="Enter setup key"
              autoComplete="off"
            />
            <small>Enter the setup key provided by the system administrator, if required.</small>
          </div>

          {(validationError || mutation.isError) && (
            <p className={styles.error}>
              {validationError ||
                errorMessage ||
                'Registration failed. Please try again.'}
            </p>
          )}

          <button
            type="submit"
            className={styles.submit}
            disabled={mutation.isPending}
          >
            {mutation.isPending ? 'Creating account...' : 'Create account'}
          </button>
        </form>

        <p className={styles.footer}>
          Already have an account? <Link to="/admin/login">Sign in</Link>
        </p>
      </section>
    </main>
  );
}
