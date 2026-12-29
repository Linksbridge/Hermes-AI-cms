import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCurrentUser, userInitials, redirectToLogin } from '../hooks/useCurrentUser';

interface Page {
  id: string;
  slug: string;
  title: string;
  typeName?: string;
  status: string;
  currentVersionHash: string | null;
  currentVersionAuthorId: string | null;
  updatedAt: string;
}

const AUTHORS: Record<string, { name: string; avatar: string }> = {
  'dev-user-1':    { name: 'jeselvis',  avatar: 'https://github.com/jeselvis.png' },
  'user-sarah-k':  { name: 'Sarah K.',  avatar: 'https://i.pravatar.cc/150?u=sarah-k-aicms' },
  'user-marcus-t': { name: 'Marcus T.', avatar: 'https://i.pravatar.cc/150?u=marcus-t-aicms' },
};

function authorFor(id: string | null) {
  if (!id) return null;
  return AUTHORS[id] ?? { name: id, avatar: `https://i.pravatar.cc/150?u=${id}` };
}

interface PageType {
  id: string;
  name: string;
}

function slugify(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

const DISPLAY = 'http://localhost:3001';

export default function PagesList() {
  const navigate = useNavigate();
  const currentUser = useCurrentUser();
  const [pages, setPages] = useState<Page[]>([]);
  const [pageTypes, setPageTypes] = useState<PageType[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [showNew, setShowNew] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newSlug, setNewSlug] = useState('');
  const [newTypeId, setNewTypeId] = useState('');
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  const load = () => {
    setLoading(true);
    Promise.all([
      fetch('/api/pages').then(r => { if (r.status === 401) { redirectToLogin(); return Promise.reject('unauthenticated'); } return r.ok ? r.json() : Promise.reject(r.statusText); }),
      fetch('/api/pages/types').then(r => r.ok ? r.json() : Promise.reject(r.statusText)),
    ])
      .then(([pagesData, typesData]) => {
        setPages(pagesData.pages);
        setPageTypes(typesData.types);
        if (!newTypeId && typesData.types.length > 0) setNewTypeId(typesData.types[0].id);
      })
      .catch(e => setError(String(e)))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newSlug.trim() || !newTypeId) return;
    setCreating(true);
    setCreateError(null);
    try {
      const res = await fetch('/api/pages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: newTitle.trim(), slug: newSlug.trim(), typeId: newTypeId }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error ?? res.statusText);
      }
      const { page } = await res.json();
      navigate(`/pages/${page.id}`);
    } catch (err) {
      setCreateError(String(err));
      setCreating(false);
    }
  };

  return (
    <div className="layout">
      <div className="topbar">
        <div className="topbar-logo">
          <div className="logo-sq">AI</div>
          <span className="logo-name">CMS</span>
        </div>
        <div className="topbar-sep" />
        <nav className="topbar-nav">
          <a href="/pages" className="active">Pages</a>
        </nav>
        <div className="topbar-right">
          {currentUser && (
            <div className="user-card">
              <div className="user-avatar user-avatar-initials" title={currentUser.email}>
                {userInitials(currentUser.name)}
              </div>
              <span className="user-name">{currentUser.name}</span>
            </div>
          )}
        </div>
      </div>

      <main className="main">
        <div className="page-heading">
          <h2>Pages</h2>
          <button className="btn-primary" onClick={() => setShowNew(v => !v)}>
            {showNew ? 'Cancel' : '+ New page'}
          </button>
        </div>

        {showNew && (
          <div className="card" style={{ marginBottom: 22 }}>
            <div className="card-header">New page</div>
            <form onSubmit={handleCreate} style={{ padding: '16px 20px' }}>
              <div className="form-row">
                <label className="form-label">Title</label>
                <input
                  className="form-input"
                  type="text"
                  placeholder="e.g. Q4 Revenue Dashboard"
                  value={newTitle}
                  onChange={e => { setNewTitle(e.target.value); setNewSlug(slugify(e.target.value)); }}
                  autoFocus
                />
              </div>
              <div className="form-row">
                <label className="form-label">Slug</label>
                <input
                  className="form-input"
                  type="text"
                  value={newSlug}
                  onChange={e => setNewSlug(e.target.value)}
                />
              </div>
              <div className="form-row">
                <label className="form-label">Type</label>
                <select className="form-input" value={newTypeId} onChange={e => setNewTypeId(e.target.value)}>
                  {pageTypes.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                </select>
              </div>
              {createError && <div className="error-msg" style={{ marginBottom: 10 }}>{createError}</div>}
              <div className="form-actions">
                <button className="btn-primary" type="submit" disabled={creating || !newTitle.trim() || !newSlug.trim() || !newTypeId}>
                  {creating ? 'Creating…' : 'Create page'}
                </button>
                <button type="button" className="btn-ghost" onClick={() => setShowNew(false)}>Cancel</button>
              </div>
            </form>
          </div>
        )}

        {loading && <div className="empty">Loading…</div>}
        {error && <div className="error-msg">Could not load pages: {error}</div>}
        {!loading && !error && pages.length === 0 && (
          <div className="empty">No pages yet. Create one to get started.</div>
        )}
        {!loading && !error && pages.length > 0 && (
          <div className="pages-grid">
            {pages.map(p => (
              <Link key={p.id} to={`/pages/${p.id}`} className="page-card">
                <div className="page-thumb">
                  {p.currentVersionHash ? (
                    <iframe
                      src={`${DISPLAY}/bundle/${p.currentVersionHash}`}
                      title={p.title}
                      sandbox="allow-scripts"
                    />
                  ) : (
                    <div className="page-thumb-empty">
                      <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                        <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
                        <polyline points="14 2 14 8 20 8" />
                        <line x1="8" y1="13" x2="16" y2="13" />
                        <line x1="8" y1="17" x2="12" y2="17" />
                      </svg>
                      <span>No bundle</span>
                    </div>
                  )}
                  <div className={`thumb-bar ${p.status}`} />
                </div>
                <div className="page-card-info">
                  <div className="page-card-title">{p.title}</div>
                  <div className="page-card-meta">
                    <span className={`badge badge-${p.status}`}>{p.status}</span>
                    <span className="page-card-slug">{p.slug}</span>
                  </div>
                  {authorFor(p.currentVersionAuthorId) && (
                    <div className="page-card-author">
                      <img
                        src={authorFor(p.currentVersionAuthorId)!.avatar}
                        alt={authorFor(p.currentVersionAuthorId)!.name}
                        className="author-avatar"
                      />
                      <span className="author-name">{authorFor(p.currentVersionAuthorId)!.name}</span>
                    </div>
                  )}
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
