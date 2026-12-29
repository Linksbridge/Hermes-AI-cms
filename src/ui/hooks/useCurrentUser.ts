import { useEffect, useState } from 'react';

export interface CurrentUser {
  id: string;
  name: string;
  email: string;
  role: string;
}

export function redirectToLogin() {
  window.location.href = `/.auth/login/aad?post_login_redirect_url=${encodeURIComponent(window.location.pathname)}`;
}

export function useCurrentUser() {
  const [user, setUser] = useState<CurrentUser | null>(null);

  useEffect(() => {
    fetch('/api/me')
      .then(r => {
        if (r.status === 401) { redirectToLogin(); return null; }
        return r.ok ? r.json() : null;
      })
      .then(data => { if (data?.user) setUser(data.user); })
      .catch(() => {});
  }, []);

  return user;
}

export function userInitials(name: string): string {
  return name.split(' ').filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join('');
}
