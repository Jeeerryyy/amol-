import React, { useEffect, useState } from 'react';
import { Inbox, CheckCircle2, RotateCcw, Trash2, Phone, Mail, RefreshCw } from 'lucide-react';
import { adminApi } from './adminApi';
import { AdminInquiriesSkeleton } from './AdminSkeleton';

interface ContactInquiry {
  id: string;
  name: string;
  phone: string;
  email?: string | null;
  message: string;
  status: 'new' | 'resolved' | string;
  created_at: string;
}

export const AdminInquiries: React.FC<{ requestedTab?: string }> = ({ requestedTab }) => {
  const cachedInquiries = adminApi.getCached<ContactInquiry[]>('/inquiries');
  const [inquiries, setInquiries] = useState<ContactInquiry[]>(cachedInquiries || []);
  const [loading, setLoading] = useState(!cachedInquiries);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<'all' | 'new' | 'resolved'>('all');

  useEffect(() => {
    if (requestedTab === 'all' || requestedTab === 'new' || requestedTab === 'resolved') {
      setFilter(requestedTab);
    }
  }, [requestedTab]);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadInquiries = async () => {
    if (inquiries.length === 0) setLoading(true);
    else setRefreshing(true);
    setError(null);
    try {
      const data = await adminApi.get<ContactInquiry[]>('/inquiries');
      setInquiries(Array.isArray(data) ? data : []);
    } catch (err: any) {
      setError(err.message || 'Failed to load inquiries');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadInquiries();
  }, []);

  const handleToggleStatus = async (item: ContactInquiry) => {
    const nextStatus = item.status === 'resolved' ? 'new' : 'resolved';
    setBusyId(item.id);
    try {
      await adminApi.put(`/inquiries/${item.id}`, { status: nextStatus });
      setInquiries((prev) =>
        prev.map((row) => (row.id === item.id ? { ...row, status: nextStatus } : row))
      );
    } catch (err: any) {
      setError(err.message || 'Failed to update inquiry status');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this inquiry permanently?')) return;
    setBusyId(id);
    try {
      await adminApi.delete(`/inquiries/${id}`);
      setInquiries((prev) => prev.filter((row) => row.id !== id));
    } catch (err: any) {
      setError(err.message || 'Failed to delete inquiry');
    } finally {
      setBusyId(null);
    }
  };

  const filtered = inquiries.filter((item) => {
    if (filter === 'all') return true;
    return filter === 'resolved' ? item.status === 'resolved' : item.status !== 'resolved';
  });

  const newCount = inquiries.filter((i) => i.status !== 'resolved').length;

  return (
    <div className="admin-page-container">
      <div className="admin-header-row">
        <div>
          <h1 className="admin-page-title">Customer Inquiries</h1>
          <p className="admin-page-subtitle">
            Review table reservation, parcel inquiry, and feedback messages submitted from your website.
          </p>
        </div>

        <button
          type="button"
          className="admin-btn admin-btn-secondary"
          onClick={loadInquiries}
          disabled={loading || refreshing}
        >
          <RefreshCw size={15} />
          <span>{refreshing ? 'Refreshing...' : 'Refresh'}</span>
        </button>
      </div>

      <div className="admin-tabs">
        <button
          type="button"
          className={`admin-tab ${filter === 'all' ? 'active' : ''}`}
          onClick={() => setFilter('all')}
        >
          All ({inquiries.length})
        </button>
        <button
          type="button"
          className={`admin-tab ${filter === 'new' ? 'active' : ''}`}
          onClick={() => setFilter('new')}
        >
          Open ({newCount})
        </button>
        <button
          type="button"
          className={`admin-tab ${filter === 'resolved' ? 'active' : ''}`}
          onClick={() => setFilter('resolved')}
        >
          Resolved ({inquiries.length - newCount})
        </button>
      </div>

      {error && (
        <div
          className="admin-card"
          style={{
            borderColor: 'var(--admin-danger)',
            color: 'var(--admin-danger)',
            padding: '12px 16px',
          }}
        >
          {error}
        </div>
      )}

      {loading && inquiries.length === 0 ? (
        <AdminInquiriesSkeleton />
      ) : filtered.length === 0 ? (
        <div className="admin-empty-state">
          <Inbox size={32} color="var(--admin-text-tertiary)" />
          <p style={{ margin: 0 }}>
            {filter === 'all'
              ? 'No customer inquiries received yet.'
              : `No ${filter} inquiries at the moment.`}
          </p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {filtered.map((item) => {
            const isResolved = item.status === 'resolved';
            const isBusy = busyId === item.id;
            return (
              <div
                key={item.id}
                className="admin-card"
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px',
                  opacity: isResolved ? 0.82 : 1,
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    flexWrap: 'wrap',
                    gap: '12px',
                  }}
                >
                  <div>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '10px',
                        flexWrap: 'wrap',
                      }}
                    >
                      <span
                        style={{
                          fontSize: '16px',
                          fontWeight: 500,
                          color: 'var(--admin-text-heading)',
                        }}
                      >
                        {item.name}
                      </span>
                      <span
                        className={`admin-badge ${
                          isResolved ? 'admin-badge-success' : 'admin-badge-neutral'
                        }`}
                      >
                        {isResolved ? 'Resolved' : 'Open'}
                      </span>
                    </div>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '14px',
                        flexWrap: 'wrap',
                        marginTop: '6px',
                        fontSize: '13px',
                        color: 'var(--admin-text-secondary)',
                      }}
                    >
                      <a
                        href={`tel:${item.phone.replace(/\s+/g, '')}`}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '5px',
                          color: 'inherit',
                          textDecoration: 'none',
                        }}
                      >
                        <Phone size={13} />
                        <span>{item.phone}</span>
                      </a>
                      {item.email && (
                        <a
                          href={`mailto:${item.email}`}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '5px',
                            color: 'inherit',
                            textDecoration: 'none',
                          }}
                        >
                          <Mail size={13} />
                          <span>{item.email}</span>
                        </a>
                      )}
                      <span>
                        {item.created_at
                          ? new Date(item.created_at).toLocaleString('en-IN', {
                              dateStyle: 'medium',
                              timeStyle: 'short',
                            })
                          : ''}
                      </span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <button
                      type="button"
                      className="admin-btn admin-btn-secondary admin-btn-sm"
                      onClick={() => handleToggleStatus(item)}
                      disabled={isBusy}
                    >
                      {isResolved ? <RotateCcw size={14} /> : <CheckCircle2 size={14} />}
                      <span>{isResolved ? 'Reopen' : 'Mark Resolved'}</span>
                    </button>
                    <button
                      type="button"
                      className="admin-btn-icon"
                      aria-label={`Delete inquiry from ${item.name}`}
                      onClick={() => handleDelete(item.id)}
                      disabled={isBusy}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>

                <p
                  style={{
                    margin: 0,
                    fontSize: '14px',
                    lineHeight: 1.55,
                    color: 'var(--admin-text-main)',
                    whiteSpace: 'pre-wrap',
                  }}
                >
                  {item.message}
                </p>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
