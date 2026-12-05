import React, { useState, useEffect } from 'react';
import { adminApi, adminFetch } from './adminApi';
import { AdminDashboardSkeleton } from './AdminSkeleton';
import {
  QrCode,
  TrendingUp,
  Star,
  UtensilsCrossed,
  Smartphone,
  Plus,
  Download,
  EyeOff,
  Calendar,
} from 'lucide-react';

interface DashboardProps {
  onNavigate: (section: string, subTab?: string) => void;
}

export const AdminDashboard: React.FC<DashboardProps> = ({ onNavigate }) => {
  const [range, setRange] = useState<string>('7D');
  const [peakFilter, setPeakFilter] = useState<'all' | 'main' | 'special'>('all');
  const [data, setData] = useState<any>(() => adminApi.getCached(`/dashboard?range=7D`));
  const [loading, setLoading] = useState<boolean>(() => !adminApi.getCached(`/dashboard?range=7D`));
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const fetchDashboard = (targetRange = range) => {
    const endpoint = `/dashboard?range=${targetRange}`;
    const cached = adminApi.getCached(endpoint);
    if (cached) {
      setData(cached);
      setLoading(false);
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError(null);
    adminFetch(`/api/admin${endpoint}`)
      .then((res) => {
        setData(res);
        setLoading(false);
        setRefreshing(false);
      })
      .catch((err) => {
        console.error('[Dashboard] Error:', err);
        setError(err.message || 'Failed to load dashboard metrics');
        setLoading(false);
        setRefreshing(false);
      });
  };

  useEffect(() => {
    fetchDashboard(range);
  }, [range]);

  if (loading && !data) {
    return <AdminDashboardSkeleton />;
  }

  if (error && !data) {
    return (
      <div style={{ textAlign: 'center', padding: '60px 20px' }}>
        <p style={{ color: 'var(--admin-danger)', marginBottom: '16px', fontSize: '15px' }}>{error}</p>
        <button
          type="button"
          onClick={() => fetchDashboard(range)}
          className="admin-btn admin-btn-primary"
          style={{ display: 'inline-flex', padding: '10px 24px' }}
        >
          Retry
        </button>
      </div>
    );
  }

  const kpis = data?.kpis || {};
  const menuHealth = data?.menuHealth || {};
  const reviews = data?.reviews || {};
  const peakHours = data?.peakHours || [];
  const daysOfWeek = data?.daysOfWeek || [];
  const devices = data?.devices || { Android: 0, iOS: 0, Desktop: 0, Other: 0 };
  const totalDeviceScans = Object.values(devices).reduce((a: any, b: any) => a + b, 0) as number;

  const maxHourCount = Math.max(1, ...peakHours.map((h: any) => (peakFilter === 'main' ? h.main : peakFilter === 'special' ? h.special : h.total)));
  const maxDayCount = Math.max(1, ...daysOfWeek.map((d: any) => (peakFilter === 'main' ? d.main : peakFilter === 'special' ? d.special : d.total)));

  return (
    <div>
      {/* Top Controls & Title */}
      <div className="admin-page-header">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <h1 className="admin-page-title">Dashboard Overview</h1>
            {refreshing && (
              <span className="admin-sync-badge">
                <span className="admin-sync-dot" aria-hidden="true" />
                Updating...
              </span>
            )}
          </div>
          <p className="admin-page-subtitle">Real-time scan metrics, menu status & guest engagement</p>
        </div>

        {/* Date Range Selector */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '4px', background: 'var(--admin-surface-card)', padding: '4px', borderRadius: 'var(--admin-radius-sm)', border: '1px solid var(--admin-border)', boxShadow: 'var(--admin-shadow-sm)' }}>
          {['Today', '7D', '30D', '90D', 'All'].map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRange(r)}
              style={{
                padding: '6px 12px',
                fontSize: '12px',
                fontWeight: 500,
                border: 'none',
                borderRadius: '6px',
                cursor: 'pointer',
                background: range === r ? 'var(--admin-primary-action)' : 'transparent',
                color: range === r ? '#FFFFFF' : 'var(--admin-text-secondary)',
              }}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      {/* QUICK ACTIONS ROW */}
      <div className="admin-quick-actions">
        <button
          type="button"
          onClick={() => onNavigate('menus', 'dishes')}
          className="admin-quick-action-tile"
        >
          <span className="admin-quick-action-icon">
            <Plus size={16} />
          </span>
          <span>Add New Dish</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('gallery')}
          className="admin-quick-action-tile"
        >
          <span className="admin-quick-action-icon">
            <Plus size={16} />
          </span>
          <span>Add Gallery Photo</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('menus', 'dishes')}
          className="admin-quick-action-tile"
        >
          <span className="admin-quick-action-icon" style={{ background: 'var(--admin-surface-subtle)', color: 'var(--admin-text-main)' }}>
            <EyeOff size={16} />
          </span>
          <span>Dish Availability</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('qrcodes')}
          className="admin-quick-action-tile"
        >
          <span className="admin-quick-action-icon">
            <Download size={16} />
          </span>
          <span>Download QRs</span>
        </button>
      </div>

      {/* 4 SCAN KPIS CARDS (Balanced 4-Up Desktop / 2x2 Mobile & Tablet) */}
      <div className="admin-kpi-grid-4">
        {/* Today */}
        <div className="admin-card" style={{ padding: '20px', marginBottom: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
            <span style={{ fontSize: '13px', fontWeight: 500, color: 'var(--admin-text-muted)' }}>Today's Scans</span>
            <QrCode size={18} color="var(--admin-accent)" />
          </div>
          <div style={{ fontSize: '28px', fontWeight: 500, color: 'var(--admin-text-main)' }}>
            {kpis.today?.total || 0}
          </div>
          <div style={{ fontSize: '12.5px', color: 'var(--admin-text-dim)', marginTop: '6px', display: 'flex', gap: '10px' }}>
            <span>Main: <strong>{kpis.today?.main || 0}</strong></span>
            <span>·</span>
            <span>Special: <strong>{kpis.today?.special || 0}</strong></span>
          </div>
        </div>

        {/* 7 Days */}
        <div className="admin-card" style={{ padding: '20px', marginBottom: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
            <span style={{ fontSize: '13px', fontWeight: 500, color: 'var(--admin-text-muted)' }}>Last 7 Days</span>
            <TrendingUp size={18} color="var(--admin-success)" />
          </div>
          <div style={{ fontSize: '28px', fontWeight: 500, color: 'var(--admin-text-main)' }}>
            {kpis.last7Days?.total || 0}
          </div>
          <div style={{ fontSize: '12.5px', color: 'var(--admin-text-dim)', marginTop: '6px', display: 'flex', gap: '10px' }}>
            <span>Main: <strong>{kpis.last7Days?.main || 0}</strong></span>
            <span>·</span>
            <span>Special: <strong>{kpis.last7Days?.special || 0}</strong></span>
          </div>
        </div>

        {/* 30 Days */}
        <div className="admin-card" style={{ padding: '20px', marginBottom: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
            <span style={{ fontSize: '13px', fontWeight: 500, color: 'var(--admin-text-muted)' }}>Last 30 Days</span>
            <Calendar size={18} color="var(--admin-text-dim)" />
          </div>
          <div style={{ fontSize: '28px', fontWeight: 500, color: 'var(--admin-text-main)' }}>
            {kpis.last30Days?.total || 0}
          </div>
          <div style={{ fontSize: '12.5px', color: 'var(--admin-text-dim)', marginTop: '6px', display: 'flex', gap: '10px' }}>
            <span>Main: <strong>{kpis.last30Days?.main || 0}</strong></span>
            <span>·</span>
            <span>Special: <strong>{kpis.last30Days?.special || 0}</strong></span>
          </div>
        </div>

        {/* All-Time */}
        <div className="admin-card" style={{ padding: '20px', marginBottom: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
            <span style={{ fontSize: '13px', fontWeight: 500, color: 'var(--admin-text-muted)' }}>All-Time Scans</span>
            <QrCode size={18} color="var(--admin-text-main)" />
          </div>
          <div style={{ fontSize: '28px', fontWeight: 500, color: 'var(--admin-text-main)' }}>
            {kpis.allTime?.total || 0}
          </div>
          <div style={{ fontSize: '12.5px', color: 'var(--admin-text-dim)', marginTop: '6px', display: 'flex', gap: '10px' }}>
            <span>Main: <strong>{kpis.allTime?.main || 0}</strong></span>
            <span>·</span>
            <span>Special: <strong>{kpis.allTime?.special || 0}</strong></span>
          </div>
        </div>
      </div>

      {/* PEAK HOURS & DAYS OF WEEK CHARTS (0-23 in IST) */}
      <div className="admin-charts-row">
        {/* Hourly Distribution */}
        <div className="admin-card" style={{ marginBottom: 0 }}>
          <div className="admin-card-header">
            <div>
              <h3 className="admin-card-title">Peak Dining Hours (IST)</h3>
              <p style={{ margin: '2px 0 0 0', fontSize: '12px', color: 'var(--admin-text-dim)' }}>
                Hour 00 to 23 Indian Standard Time
              </p>
            </div>
            {/* Filter toggle */}
            <div style={{ display: 'flex', gap: '4px' }}>
              {(['all', 'main', 'special'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setPeakFilter(f)}
                  style={{
                    padding: '3px 8px',
                    fontSize: '11px',
                    fontWeight: 500,
                    textTransform: 'uppercase',
                    borderRadius: '4px',
                    border: '1px solid var(--admin-border)',
                    background: peakFilter === f ? 'var(--admin-primary-action)' : 'var(--admin-surface-card)',
                    color: peakFilter === f ? '#FFFFFF' : 'var(--admin-text-secondary)',
                    cursor: 'pointer',
                  }}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          {/* Bar Chart by Hour */}
          <div style={{ height: '180px', display: 'flex', alignItems: 'flex-end', gap: '3px', paddingBottom: '24px', position: 'relative' }}>
            <div style={{ position: 'absolute', left: 0, right: 0, bottom: '24px', top: '8px', pointerEvents: 'none', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div style={{ borderTop: '1px dashed var(--admin-border-subtle)' }} />
              <div style={{ borderTop: '1px dashed var(--admin-border-subtle)' }} />
              <div style={{ borderTop: '1px solid var(--admin-border)' }} />
            </div>
            {peakHours.every((h: any) => (peakFilter === 'main' ? h.main : peakFilter === 'special' ? h.special : h.total) === 0) && (
              <div style={{ position: 'absolute', inset: '0 0 24px 0', display: 'flex', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none' }}>
                <span style={{ fontSize: '12px', color: 'var(--admin-text-tertiary)', background: 'var(--admin-surface-subtle)', padding: '4px 12px', borderRadius: '999px' }}>
                  No scans recorded in this window
                </span>
              </div>
            )}
            {peakHours.map((h: any) => {
              const count = peakFilter === 'main' ? h.main : peakFilter === 'special' ? h.special : h.total;
              const barHeight = Math.round((count / maxHourCount) * 140);
              return (
                <div
                  key={h.hour}
                  style={{
                    flex: 1,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    height: '100%',
                    justifyContent: 'flex-end',
                    position: 'relative',
                  }}
                  title={`${h.hour}:00 IST: ${count} scan(s)`}
                >
                  <div
                    style={{
                      width: '100%',
                      height: `${Math.max(barHeight, count > 0 ? 4 : 1)}px`,
                      backgroundColor: count > 0 ? 'var(--admin-primary-action)' : 'var(--admin-surface-subtle)',
                      borderRadius: '3px 3px 0 0',
                      transition: 'height 0.2s ease',
                    }}
                  />
                  {h.hour % 3 === 0 && (
                    <span style={{ position: 'absolute', bottom: '-20px', fontSize: '10px', color: 'var(--admin-text-dim)' }}>
                      {h.hour}h
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Day of Week */}
        <div className="admin-card" style={{ marginBottom: 0 }}>
          <div className="admin-card-header">
            <div>
              <h3 className="admin-card-title">Busiest Days of Week</h3>
              <p style={{ margin: '2px 0 0 0', fontSize: '12px', color: 'var(--admin-text-dim)' }}>
                Weekly guest traffic patterns
              </p>
            </div>
          </div>

          <div style={{ height: '180px', display: 'flex', alignItems: 'flex-end', gap: '10px', paddingBottom: '24px', position: 'relative' }}>
            <div style={{ position: 'absolute', left: 0, right: 0, bottom: '24px', top: '8px', pointerEvents: 'none', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div style={{ borderTop: '1px dashed var(--admin-border-subtle)' }} />
              <div style={{ borderTop: '1px dashed var(--admin-border-subtle)' }} />
              <div style={{ borderTop: '1px solid var(--admin-border)' }} />
            </div>
            {daysOfWeek.every((d: any) => (peakFilter === 'main' ? d.main : peakFilter === 'special' ? d.special : d.total) === 0) && (
              <div style={{ position: 'absolute', inset: '0 0 24px 0', display: 'flex', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none' }}>
                <span style={{ fontSize: '12px', color: 'var(--admin-text-tertiary)', background: 'var(--admin-surface-subtle)', padding: '4px 12px', borderRadius: '999px' }}>
                  No weekly scan data yet
                </span>
              </div>
            )}
            {daysOfWeek.map((d: any) => {
              const count = peakFilter === 'main' ? d.main : peakFilter === 'special' ? d.special : d.total;
              const barHeight = Math.round((count / maxDayCount) * 140);
              return (
                <div
                  key={d.day}
                  style={{
                    flex: 1,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    height: '100%',
                    justifyContent: 'flex-end',
                    position: 'relative',
                  }}
                  title={`${d.day}: ${count} scan(s)`}
                >
                  <div
                    style={{
                      width: '100%',
                      maxWidth: '36px',
                      height: `${Math.max(barHeight, count > 0 ? 6 : 2)}px`,
                      backgroundColor: count > 0 ? 'var(--admin-brand-black)' : 'var(--admin-surface-subtle)',
                      borderRadius: '4px 4px 0 0',
                    }}
                  />
                  <span style={{ position: 'absolute', bottom: '-22px', fontSize: '11px', fontWeight: 500, color: 'var(--admin-text-main)' }}>
                    {d.day}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* LOWER ROW: DEVICES BREAKDOWN + MENU HEALTH + REVIEWS CARD */}
      <div className="admin-metrics-row">
        {/* Device Breakdown */}
        <div className="admin-card" style={{ marginBottom: 0 }}>
          <div className="admin-card-header">
            <h3 className="admin-card-title">Customer Devices</h3>
            <Smartphone size={18} color="var(--admin-accent)" />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '20px' }}>
            {/* Visual Bar Distribution */}
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {(['Android', 'iOS', 'Desktop', 'Other'] as const).map((dev) => {
                const count = (devices as any)[dev] || 0;
                const pct = totalDeviceScans > 0 ? Math.round((count / totalDeviceScans) * 100) : 0;
                const colors: any = { Android: 'var(--admin-success)', iOS: 'var(--admin-primary-action)', Desktop: 'var(--admin-brand-black)', Other: 'var(--admin-text-secondary)' };
                return (
                  <div key={dev}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12.5px', marginBottom: '3px' }}>
                      <span style={{ fontWeight: 500 }}>{dev}</span>
                      <span style={{ color: 'var(--admin-text-dim)' }}>{count} ({pct}%)</span>
                    </div>
                    <div style={{ height: '7px', background: 'var(--admin-surface-subtle)', borderRadius: '4px', overflow: 'hidden' }}>
                      <div style={{ width: `${pct}%`, height: '100%', backgroundColor: colors[dev] }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Menu Health */}
        <div className="admin-card" style={{ marginBottom: 0 }}>
          <div className="admin-card-header">
            <h3 className="admin-card-title">Menu Health</h3>
            <UtensilsCrossed size={18} color="var(--admin-accent)" />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 14px', background: 'var(--admin-surface-subtle)', borderRadius: '8px' }}>
              <span style={{ fontSize: '13.5px', fontWeight: 500 }}>Total Active Dishes</span>
              <span style={{ fontSize: '16px', fontWeight: 500, color: 'var(--admin-text-main)' }}>{menuHealth.totalDishes || 0}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 14px', background: menuHealth.soldOut > 0 ? 'var(--admin-danger-soft)' : 'var(--admin-surface-subtle)', borderRadius: '8px' }}>
              <span style={{ fontSize: '13.5px', fontWeight: 500, color: menuHealth.soldOut > 0 ? 'var(--admin-danger)' : 'var(--admin-text-main)' }}>Sold Out Dishes</span>
              <span style={{ fontSize: '16px', fontWeight: 500, color: menuHealth.soldOut > 0 ? 'var(--admin-danger)' : 'var(--admin-text-main)' }}>{menuHealth.soldOut || 0}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 14px', background: 'var(--admin-surface-subtle)', borderRadius: '8px' }}>
              <span style={{ fontSize: '13.5px', fontWeight: 500 }}>Hidden Dishes</span>
              <span style={{ fontSize: '16px', fontWeight: 500 }}>{menuHealth.hidden || 0}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12.5px', color: 'var(--admin-text-dim)', paddingTop: '4px' }}>
              <span>Main Menu: <strong>{menuHealth.mainMenuCount || 0}</strong></span>
              <span>Special Menu: <strong>{menuHealth.specialMenuCount || 0}</strong></span>
            </div>
          </div>
        </div>

        {/* Review Engagement */}
        <div className="admin-card" style={{ marginBottom: 0 }}>
          <div className="admin-card-header">
            <h3 className="admin-card-title">Reviews Analytics</h3>
            <Star size={18} color="var(--admin-warning)" />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div style={{ fontSize: '32px', fontWeight: 500, color: 'var(--admin-text-main)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span>{reviews.averageStars || '0.0'}</span>
                <Star size={24} fill="#f59e0b" color="#f59e0b" />
              </div>
              <div>
                <div style={{ fontSize: '12px', fontWeight: 500, color: 'var(--admin-accent)', textTransform: 'uppercase' }}>Average Rating</div>
                <div style={{ fontSize: '12px', color: 'var(--admin-text-dim)' }}>Across all submissions</div>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              <div style={{ padding: '8px 10px', background: 'var(--admin-surface-subtle)', borderRadius: '8px' }}>
                <div style={{ fontSize: '11px', color: 'var(--admin-text-dim)' }}>Started Reviews</div>
                <div style={{ fontSize: '16px', fontWeight: 500 }}>{reviews.started || 0}</div>
              </div>
              <div style={{ padding: '8px 10px', background: 'var(--admin-surface-subtle)', borderRadius: '8px' }}>
                <div style={{ fontSize: '11px', color: 'var(--admin-text-dim)' }}>Submitted to Google</div>
                <div style={{ fontSize: '16px', fontWeight: 500, color: 'var(--admin-success)' }}>{reviews.submitted || 0}</div>
              </div>
            </div>

            <div style={{ fontSize: '12.5px', color: 'var(--admin-text-muted)' }}>
              Conversion Rate: <strong>{reviews.conversionPercent || 0}%</strong>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('reviews')}
              className="admin-btn admin-btn-secondary admin-btn-sm"
              style={{ width: '100%', marginTop: '4px' }}
            >
              View Full Review Stats →
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
