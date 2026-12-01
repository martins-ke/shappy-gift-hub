
import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { profileApi } from '../../api/profileApi';
import { authStore } from '../../store/authStore';
import styles from './ProfilePage.module.css';

// --------------------------------------------------
// ERROR MESSAGE
// --------------------------------------------------

const getErrorMessage = (error) =>
  error?.response?.data?.message ||
  error?.response?.data?.detail ||
  error?.response?.data?.body?.message ||
  error?.message ||
  'Something went wrong. Please try again.';

// --------------------------------------------------
// DATE FORMATTER
// --------------------------------------------------

const formatDate = (date) => {
  if (!date) return 'Unavailable';

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return 'Unavailable';
  }

  return parsedDate.toLocaleDateString('en-KE', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
};

// --------------------------------------------------
// PROFILE PAGE
// --------------------------------------------------

export default function ProfilePage() {
  const queryClient = useQueryClient();

  const [profileForm, setProfileForm] = useState({
    fullName: '',
    email: '',
  });

  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  const [showPasswordSection, setShowPasswordSection] = useState(false);
  const [showPasswords, setShowPasswords] = useState(false);

  const [profileNotice, setProfileNotice] = useState('');
  const [passwordNotice, setPasswordNotice] = useState('');
  const [passwordValidationError, setPasswordValidationError] = useState('');

  // ------------------------------------------------
  // PROFILE QUERY
  // ------------------------------------------------

  const {
    data: profile,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['admin-profile'],
    queryFn: profileApi.getProfile,
    staleTime: 30000,
    refetchOnWindowFocus: true,
  });

  useEffect(() => {
    if (profile) {
      setProfileForm({
        fullName: profile.fullName || '',
        email: profile.email || '',
      });
    }
  }, [profile]);

  // ------------------------------------------------
  // UPDATE PROFILE MUTATION
  // ------------------------------------------------

  const updateProfileMutation = useMutation({
    mutationFn: profileApi.updateProfile,

    onSuccess: async (authData) => {
      authStore.setAuth(authData.token, authData.user);

      setProfileNotice('Your profile has been updated successfully.');

      await queryClient.invalidateQueries({
        queryKey: ['admin-profile'],
      });
    },
  });

  // ------------------------------------------------
  // CHANGE PASSWORD MUTATION
  // ------------------------------------------------

  const changePasswordMutation = useMutation({
    mutationFn: profileApi.changePassword,

    onSuccess: (authData) => {
      authStore.setAuth(authData.token, authData.user);

      setPasswordForm({
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
      });

      setShowPasswords(false);
      setShowPasswordSection(false);
      setPasswordValidationError('');
      setPasswordNotice('Your password has been changed successfully.');
    },
  });

  // ------------------------------------------------
  // PROFILE FORM HANDLERS
  // ------------------------------------------------

  const handleProfileChange = (event) => {
    const { name, value } = event.target;

    setProfileForm((previous) => ({
      ...previous,
      [name]: value,
    }));

    setProfileNotice('');
    updateProfileMutation.reset();
  };

  const handleProfileSubmit = (event) => {
    event.preventDefault();

    setProfileNotice('');
    updateProfileMutation.reset();

    updateProfileMutation.mutate({
      fullName: profileForm.fullName.trim(),
      email: profileForm.email.trim(),
    });
  };

  // ------------------------------------------------
  // PASSWORD FORM HANDLERS
  // ------------------------------------------------

  const handlePasswordChange = (event) => {
    const { name, value } = event.target;

    setPasswordForm((previous) => ({
      ...previous,
      [name]: value,
    }));

    setPasswordValidationError('');
    setPasswordNotice('');
    changePasswordMutation.reset();
  };

  const handlePasswordSubmit = (event) => {
    event.preventDefault();

    setPasswordNotice('');
    setPasswordValidationError('');
    changePasswordMutation.reset();

    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setPasswordValidationError('The new passwords do not match.');
      return;
    }

    if (passwordForm.newPassword.length < 8) {
      setPasswordValidationError(
        'Your new password must contain at least 8 characters.'
      );
      return;
    }

    if (passwordForm.newPassword.length > 72) {
      setPasswordValidationError(
        'Your new password cannot exceed 72 characters.'
      );
      return;
    }

    changePasswordMutation.mutate({
      currentPassword: passwordForm.currentPassword,
      newPassword: passwordForm.newPassword,
    });
  };

  const togglePasswordSection = () => {
    setShowPasswordSection((previous) => !previous);
    setPasswordValidationError('');
    changePasswordMutation.reset();
  };

  // ------------------------------------------------
  // LOADING STATE
  // ------------------------------------------------

  if (isLoading) {
    return (
      <main className={styles.page}>
        <header className={styles.pageHeader}>
          <div>
            <h1>Account Settings</h1>
            <p>Manage your profile and account security.</p>
          </div>
        </header>

        <div className={styles.loadingCard}>
          <span />
          <span />
          <span />
        </div>
      </main>
    );
  }

  // ------------------------------------------------
  // ERROR STATE
  // ------------------------------------------------

  if (isError) {
    return (
      <main className={styles.page}>
        <header className={styles.pageHeader}>
          <div>
            <h1>Account Settings</h1>
            <p>Manage your profile and account security.</p>
          </div>
        </header>

        <div className={styles.errorState} role="alert">
          <strong>Unable to load your profile</strong>
          <p>{getErrorMessage(error)}</p>

          <button type="button" onClick={() => refetch()}>
            Try again
          </button>
        </div>
      </main>
    );
  }

  // ------------------------------------------------
  // MAIN CONTENT
  // ------------------------------------------------

  return (
    <main className={styles.page}>

      {/* PAGE HEADER */}

      <header className={styles.pageHeader}>
        <div>
          <h1>Account Settings</h1>
          <p>Manage your profile and account security.</p>
        </div>
      </header>

      {/* PROFILE INFORMATION */}

      <section className={styles.profileCard}>
        <div className={styles.sectionHeader}>
          <div>
            <h2>Profile Information</h2>
            <p>Update your personal and login information.</p>
          </div>

          <span className={styles.sectionIcon}>01</span>
        </div>

        {/* ACCOUNT IDENTITY */}

        <div className={styles.accountInfo}>
          <div className={styles.avatar}>
            {(profile.fullName || 'U').trim().charAt(0).toUpperCase()}
          </div>

          <div className={styles.accountIdentity}>
            <strong>{profile.fullName}</strong>
            <span>{profile.email}</span>
          </div>

          <span className={styles.roleBadge}>
            {profile.role || 'OWNER'}
          </span>
        </div>

        {/* PROFILE FORM */}

        <form onSubmit={handleProfileSubmit} className={styles.form}>

          <div className={styles.field}>
            <label htmlFor="fullName">Full name</label>

            <input
              id="fullName"
              name="fullName"
              type="text"
              placeholder="Enter your full name"
              value={profileForm.fullName}
              onChange={handleProfileChange}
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
              placeholder="Enter your email address"
              value={profileForm.email}
              onChange={handleProfileChange}
              maxLength={160}
              autoComplete="email"
              required
            />
          </div>

          <div className={styles.field}>
            <label htmlFor="role">Account role</label>

            <input
              id="role"
              type="text"
              value={profile.role || 'OWNER'}
              readOnly
            />
          </div>

          <div className={styles.field}>
            <label htmlFor="createdAt">Account created</label>

            <input
              id="createdAt"
              type="text"
              value={formatDate(profile.createdAt)}
              readOnly
            />
          </div>

          {updateProfileMutation.isError && (
            <p className={styles.errorMessage} role="alert">
              {getErrorMessage(updateProfileMutation.error)}
            </p>
          )}

          {profileNotice && (
            <p className={styles.successMessage} role="status">
              {profileNotice}
            </p>
          )}

          <div className={styles.formActions}>
            <button
              type="submit"
              className={styles.primaryButton}
              disabled={updateProfileMutation.isPending}
            >
              {updateProfileMutation.isPending
                ? 'Saving changes...'
                : 'Save profile'}
            </button>
          </div>
        </form>
      </section>

      {/* PASSWORD SETTINGS */}

      <section className={styles.profileCard}>
        <div className={styles.passwordSectionHeader}>
          <div className={styles.sectionHeaderText}>
            <h2>Password & Security</h2>
            <p>Keep your account secure by updating your password.</p>
          </div>

          <button
            type="button"
            className={styles.passwordToggleButton}
            onClick={togglePasswordSection}
            aria-expanded={showPasswordSection}
            aria-controls="password-change-form"
          >
            {showPasswordSection ? 'Close' : 'Change password'}
            <span aria-hidden="true">
              {showPasswordSection ? '−' : '+'}
            </span>
          </button>
        </div>

        {passwordNotice && (
          <p className={styles.successMessage} role="status">
            {passwordNotice}
          </p>
        )}

        {/* COLLAPSIBLE PASSWORD FORM */}

        {showPasswordSection && (
          <form
            id="password-change-form"
            onSubmit={handlePasswordSubmit}
            className={styles.passwordForm}
          >

            {/* CURRENT PASSWORD */}

            <div className={styles.field}>
              <label htmlFor="currentPassword">Current password</label>

              <input
                id="currentPassword"
                name="currentPassword"
                type={showPasswords ? 'text' : 'password'}
                placeholder="Enter your current password"
                value={passwordForm.currentPassword}
                onChange={handlePasswordChange}
                autoComplete="current-password"
                required
              />
            </div>

            {/* NEW PASSWORD */}

            <div className={styles.field}>
              <label htmlFor="newPassword">New password</label>

              <input
                id="newPassword"
                name="newPassword"
                type={showPasswords ? 'text' : 'password'}
                placeholder="Enter your new password"
                value={passwordForm.newPassword}
                onChange={handlePasswordChange}
                autoComplete="new-password"
                minLength={8}
                maxLength={72}
                required
              />

              <small>Use at least 8 characters.</small>
            </div>

            {/* CONFIRM PASSWORD */}

            <div className={styles.field}>
              <label htmlFor="confirmPassword">Confirm new password</label>

              <input
                id="confirmPassword"
                name="confirmPassword"
                type={showPasswords ? 'text' : 'password'}
                placeholder="Re-enter your new password"
                value={passwordForm.confirmPassword}
                onChange={handlePasswordChange}
                autoComplete="new-password"
                minLength={8}
                maxLength={72}
                required
              />
            </div>

            {/* SHOW ALL PASSWORDS */}

            <label className={styles.showPasswords}>
              <input
                type="checkbox"
                checked={showPasswords}
                onChange={(event) => setShowPasswords(event.target.checked)}
              />

              <span>Show all passwords</span>
            </label>

            {/* VALIDATION ERROR */}

            {passwordValidationError && (
              <p className={styles.errorMessage} role="alert">
                {passwordValidationError}
              </p>
            )}

            {/* SERVER ERROR */}

            {changePasswordMutation.isError && (
              <p className={styles.errorMessage} role="alert">
                {getErrorMessage(changePasswordMutation.error)}
              </p>
            )}

            {/* SUBMIT */}

            <div className={styles.formActions}>
              <button
                type="submit"
                className={styles.primaryButton}
                disabled={changePasswordMutation.isPending}
              >
                {changePasswordMutation.isPending
                  ? 'Updating password...'
                  : 'Update password'}
              </button>
            </div>
          </form>
        )}
      </section>
    </main>
  );
}
