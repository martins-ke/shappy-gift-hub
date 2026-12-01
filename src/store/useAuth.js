
import { useEffect, useState } from 'react';
import { authStore } from './authStore';

export function useAuth() {
  const [token, setToken] = useState(() => authStore.getToken());
  const [user, setUser] = useState(() => authStore.getUser());

  useEffect(() => {
    const syncAuth = () => {
      setToken(authStore.getToken());
      setUser(authStore.getUser());
    };

    window.addEventListener('auth-change', syncAuth);

    return () => {
      window.removeEventListener('auth-change', syncAuth);
    };
  }, []);

  return {
    token,
    user,
    isAuthenticated: Boolean(token),
    logout: authStore.clear,
  };
}
