import { useState, useEffect, useRef } from 'react';
import { useCurrentUser, userInitials } from '../hooks/useCurrentUser';

export default function UserMenu() {
  const currentUser = useCurrentUser();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  if (!currentUser) return null;

  return (
    <div className="user-menu-wrap" ref={ref}>
      <button className="user-card" onClick={() => setOpen(v => !v)}>
        <div className="user-avatar user-avatar-initials" title={currentUser.email}>
          {userInitials(currentUser.name)}
        </div>
        <span className="user-name">{currentUser.name}</span>
        <svg className="user-chevron" width="10" height="10" viewBox="0 0 10 10" fill="none">
          <path d="M2 3.5l3 3 3-3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      </button>

      {open && (
        <div className="user-dropdown">
          <div className="user-dropdown-info">
            <span className="user-dropdown-name">{currentUser.name}</span>
            <span className="user-dropdown-email">{currentUser.email}</span>
          </div>
          <div className="user-dropdown-divider" />
          <a
            className="user-dropdown-item"
            href="/.auth/logout?post_logout_redirect_uri=/"
          >
            Sign out
          </a>
        </div>
      )}
    </div>
  );
}
