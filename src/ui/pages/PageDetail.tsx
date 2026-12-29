import { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useCurrentUser, userInitials } from '../hooks/useCurrentUser';

interface Page {
  id: string;
  slug: string;
  title: string;
  typeName?: string;
  status: string;
  currentVersionId: string | null;
  currentVersionHash: string | null;
  currentVersionAuthorId: string | null;
  createdAt: string;
  updatedAt: string;
}

interface Version {
  id: string;
  versionNumber: number;
  contentHash: string;
  checkStatus: string;
  authorKind: string;
  authorId: string;
  label: string | null;
  createdAt: string;
}

const DISPLAY = 'http://localhost:3001';

function Topbar() {
  const currentUser = useCurrentUser();
  return (
    <div className="topbar">
      <Link to="/pages" className="topbar-logo" style={{ textDecoration: 'none', color: 'inherit' }}>
        <div className="logo-sq">AI</div>
        <span className="logo-name">CMS</span>
      </Link>
      <div className="topbar-sep" />
      <nav className="topbar-nav">
        <a href="/pages">Pages</a>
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
  );
}

export default function PageDetail() {
  const { id } = useParams<{ id: string }>();
  const [page, setPage] = useState<Page | null>(null);
  const [versions, setVersions] = useState<Version[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [html, setHtml] = useState('');
  const [label, setLabel] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [showUpload, setShowUpload] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    Promise.all([
      fetch(`/api/pages/${id}`).then(r => r.ok ? r.json() : Promise.reject(r.statusText)),
      fetch(`/api/pages/${id}/versions`).then(r => r.ok ? r.json() : Promise.reject(r.statusText)),
    ])
      .then(([pageData, versionsData]) => {
        setPage(pageData.page);
        setVersions(versionsData.versions);
        setError(null);
      })
      .catch(e => setError(String(e)))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => { load(); }, [load]);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!html.trim()) return;
    setUploading(true);
    setUploadError(null);
    try {
      const res = await fetch(`/api/pages/${id}/versions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ html, label: label.trim() || undefined }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error ?? res.statusText);
      }
      setHtml('');
      setLabel('');
      setShowUpload(false);
      load();
    } catch (err) {
      setUploadError(String(err));
    } finally {
      setUploading(false);
    }
  };

  if (loading) {
    return (
      <div className="layout">
        <Topbar />
        <main className="main"><div className="empty">Loading…</div></main>
      </div>
    );
  }

  if (error || !page) {
    return (
      <div className="layout">
        <Topbar />
        <main className="main">
          <Link to="/pages" className="back-link">← Pages</Link>
          <div className="error-msg">{error ?? 'Page not found'}</div>
        </main>
      </div>
    );
  }

  return (
    <div className="layout">
      <Topbar />
      <main className="main">
        <div className="page-heading">
          <div>
            <Link to="/pages" className="back-link">← Pages</Link>
            <h2>{page.title}</h2>
            <div className="meta-row">
              <code style={{ fontSize: 12, background: '#f4f4f5', padding: '2px 6px', borderRadius: 3 }}>{page.slug}</code>
              <span className={`badge badge-${page.status}`}>{page.status}</span>
              {page.typeName && <span className="meta-label">{page.typeName}</span>}
            </div>
          </div>
          <button className="btn-primary" onClick={() => setShowUpload(v => !v)}>
            {showUpload ? 'Cancel' : 'New version'}
          </button>
        </div>

        {page.currentVersionHash && (
          <div className="preview-section">
            <div className="preview-frame-wrap">
              <iframe
                src={`${DISPLAY}/bundle/${page.currentVersionHash}`}
                title={page.title}
                sandbox="allow-scripts"
              />
            </div>
          </div>
        )}

        {showUpload && (
          <div className="card" style={{ marginBottom: 22 }}>
            <div className="card-header">New version</div>
            <form onSubmit={handleUpload} style={{ padding: '16px 20px' }}>
              <div className="form-row">
                <label className="form-label">Label (optional)</label>
                <input
                  className="form-input"
                  type="text"
                  placeholder="e.g. initial draft"
                  value={label}
                  onChange={e => setLabel(e.target.value)}
                />
              </div>
              <div className="form-row">
                <label className="form-label">HTML</label>
                <textarea
                  className="form-textarea"
                  placeholder="Paste self-contained HTML here…"
                  value={html}
                  onChange={e => setHtml(e.target.value)}
                  rows={12}
                />
              </div>
              {uploadError && <div className="error-msg" style={{ marginBottom: 10 }}>{uploadError}</div>}
              <div className="form-actions">
                <button className="btn-primary" type="submit" disabled={uploading || !html.trim()}>
                  {uploading ? 'Saving…' : 'Save version'}
                </button>
                <button type="button" className="btn-ghost" onClick={() => setShowUpload(false)}>Cancel</button>
              </div>
            </form>
          </div>
        )}

        <div className="card">
          <div className="card-header">
            Versions
            <span className="count-badge">{versions.length}</span>
          </div>
          {versions.length === 0 ? (
            <div className="empty">No versions yet. Use "New version" or the MCP <code>upload_version</code> tool.</div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Label</th>
                  <th>Author</th>
                  <th>Check</th>
                  <th>Created</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {versions.map(v => (
                  <tr key={v.id}>
                    <td><code>v{v.versionNumber}</code></td>
                    <td>{v.label ?? <span style={{ color: '#a1a1aa' }}>—</span>}</td>
                    <td style={{ color: '#71717a' }}>{v.authorId}<span style={{ fontSize: 10, color: '#a1a1aa', marginLeft: 4 }}>({v.authorKind})</span></td>
                    <td><span className={`badge badge-check-${v.checkStatus}`}>{v.checkStatus}</span></td>
                    <td style={{ color: '#71717a' }}>{new Date(v.createdAt + 'Z').toLocaleString()}</td>
                    <td>
                      <a
                        href={`${DISPLAY}/bundle/${v.contentHash}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="view-link"
                      >
                        View ↗
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </main>
    </div>
  );
}
