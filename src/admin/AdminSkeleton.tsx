import React from 'react';

const SkeletonBox: React.FC<{
  width?: string | number;
  height?: string | number;
  radius?: string | number;
  style?: React.CSSProperties;
}> = ({ width = '100%', height = 16, radius = 8, style }) => (
  <div
    aria-hidden="true"
    className="admin-skeleton"
    style={{
      width,
      height,
      borderRadius: radius,
      ...style,
    }}
  />
);

export const AdminShellSkeleton: React.FC = () => (
  <div className="admin-root" style={{ minHeight: '100vh' }} aria-busy="true" aria-label="Loading Admin Portal">
    <div className="admin-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <SkeletonBox width={36} height={36} radius={8} />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <SkeletonBox width={170} height={15} radius={6} />
          <SkeletonBox width={120} height={11} radius={6} />
        </div>
      </div>
      <div style={{ display: 'flex', gap: 8 }}>
        <SkeletonBox width={90} height={34} radius={8} />
        <SkeletonBox width={82} height={34} radius={8} />
      </div>
    </div>
    <div className="admin-body" style={{ display: 'flex' }}>
      <aside className="admin-sidebar" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {Array.from({ length: 8 }).map((_, i) => (
          <SkeletonBox key={i} height={38} radius={8} />
        ))}
      </aside>
      <main className="admin-main-viewport" style={{ flex: 1 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24, gap: 12, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <SkeletonBox width={220} height={28} />
            <SkeletonBox width={280} height={14} />
          </div>
          <SkeletonBox width={210} height={36} radius={8} />
        </div>
        <div className="admin-kpi-grid" style={{ marginBottom: 24 }}>
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="admin-card" style={{ marginBottom: 0 }}>
              <SkeletonBox width="50%" height={12} style={{ marginBottom: 12 }} />
              <SkeletonBox width="38%" height={28} style={{ marginBottom: 10 }} />
              <SkeletonBox width="70%" height={12} />
            </div>
          ))}
        </div>
        <div className="admin-card">
          <SkeletonBox width="30%" height={18} style={{ marginBottom: 18 }} />
          <SkeletonBox height={200} radius={10} />
        </div>
      </main>
    </div>
  </div>
);

export const AdminDashboardSkeleton: React.FC = () => (
  <div aria-busy="true" aria-label="Loading dashboard metrics">
    <div className="admin-page-header">
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <SkeletonBox width={220} height={28} />
        <SkeletonBox width={290} height={14} />
      </div>
      <SkeletonBox width={230} height={38} radius={8} />
    </div>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12, marginBottom: 24 }}>
      {[0, 1, 2, 3].map((i) => (
        <SkeletonBox key={i} height={42} radius={8} />
      ))}
    </div>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 16, marginBottom: 24 }}>
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="admin-card" style={{ padding: 20, marginBottom: 0 }}>
          <SkeletonBox width="55%" height={13} style={{ marginBottom: 12 }} />
          <SkeletonBox width="40%" height={30} style={{ marginBottom: 10 }} />
          <SkeletonBox width="75%" height={12} />
        </div>
      ))}
    </div>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16 }}>
      <div className="admin-card" style={{ marginBottom: 0 }}>
        <SkeletonBox width="45%" height={18} style={{ marginBottom: 16 }} />
        <SkeletonBox height={180} />
      </div>
      <div className="admin-card" style={{ marginBottom: 0 }}>
        <SkeletonBox width="45%" height={18} style={{ marginBottom: 16 }} />
        <SkeletonBox height={180} />
      </div>
    </div>
  </div>
);

export const AdminQRCodesSkeleton: React.FC = () => (
  <div aria-busy="true" aria-label="Loading QR codes">
    <div className="admin-page-header">
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <SkeletonBox width={210} height={28} />
        <SkeletonBox width={300} height={14} />
      </div>
      <SkeletonBox width={150} height={38} radius={8} />
    </div>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 20 }}>
      {[0, 1].map((i) => (
        <div key={i} className="admin-card" style={{ padding: 22 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
            <SkeletonBox width="48%" height={22} />
            <SkeletonBox width={70} height={22} radius={999} />
          </div>
          <SkeletonBox width="100%" height={240} radius={12} style={{ marginBottom: 16 }} />
          <div style={{ display: 'flex', gap: 10 }}>
            <SkeletonBox height={38} radius={8} />
            <SkeletonBox height={38} radius={8} />
          </div>
        </div>
      ))}
    </div>
  </div>
);

export const AdminMenusSkeleton: React.FC = () => (
  <div aria-busy="true" aria-label="Loading menus and dishes">
    <div className="admin-page-header">
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <SkeletonBox width={240} height={28} />
        <SkeletonBox width={310} height={14} />
      </div>
      <div style={{ display: 'flex', gap: 10 }}>
        <SkeletonBox width={120} height={38} radius={8} />
        <SkeletonBox width={130} height={38} radius={8} />
      </div>
    </div>
    <div style={{ display: 'flex', gap: 8, marginBottom: 18, flexWrap: 'wrap' }}>
      {[120, 130, 110, 115, 90].map((w, i) => (
        <SkeletonBox key={i} width={w} height={36} radius={8} />
      ))}
    </div>
    <div className="admin-card" style={{ padding: 16 }}>
      <div style={{ display: 'flex', gap: 12, marginBottom: 16, flexWrap: 'wrap' }}>
        <SkeletonBox width={240} height={38} radius={8} />
        <SkeletonBox width={170} height={38} radius={8} />
        <SkeletonBox width={140} height={38} radius={8} />
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {Array.from({ length: 8 }).map((_, i) => (
          <div
            key={i}
            style={{
              display: 'grid',
              gridTemplateColumns: '48px 1.6fr 1fr 90px 80px 140px',
              gap: 12,
              alignItems: 'center',
              padding: '8px 4px',
              borderBottom: '1px solid var(--admin-border-subtle)',
            }}
          >
            <SkeletonBox width={40} height={40} radius={6} />
            <SkeletonBox width="75%" height={15} />
            <SkeletonBox width="65%" height={14} />
            <SkeletonBox width="60%" height={15} />
            <SkeletonBox width={44} height={24} radius={999} />
            <SkeletonBox width="100%" height={28} radius={6} />
          </div>
        ))}
      </div>
    </div>
  </div>
);

export const AdminGallerySkeleton: React.FC = () => (
  <div aria-busy="true" aria-label="Loading gallery">
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 18 }}>
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="admin-card" style={{ padding: 0, overflow: 'hidden', marginBottom: 0 }}>
          <SkeletonBox height={190} radius={0} />
          <div style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <SkeletonBox width="72%" height={16} />
            <SkeletonBox width="90%" height={13} />
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4 }}>
              <SkeletonBox width={70} height={24} radius={999} />
              <SkeletonBox width={80} height={28} radius={6} />
            </div>
          </div>
        </div>
      ))}
    </div>
  </div>
);

export const AdminWebsiteSkeleton: React.FC = () => (
  <div aria-busy="true" aria-label="Loading website settings">
    <div className="admin-page-header">
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <SkeletonBox width={230} height={28} />
        <SkeletonBox width={300} height={14} />
      </div>
      <SkeletonBox width={135} height={38} radius={8} />
    </div>
    <div style={{ display: 'flex', gap: 8, marginBottom: 20, flexWrap: 'wrap' }}>
      {[120, 120, 110, 110, 95].map((w, i) => (
        <SkeletonBox key={i} width={w} height={36} radius={8} />
      ))}
    </div>
    <div className="admin-card" style={{ padding: 24 }}>
      <SkeletonBox width="35%" height={20} style={{ marginBottom: 18 }} />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 16 }}>
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <SkeletonBox width="40%" height={13} />
            <SkeletonBox height={40} radius={8} />
          </div>
        ))}
      </div>
    </div>
  </div>
);

export const AdminReviewsSkeleton: React.FC = () => (
  <div aria-busy="true" aria-label="Loading reviews configuration">
    <div className="admin-page-header">
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <SkeletonBox width={215} height={28} />
        <SkeletonBox width={285} height={14} />
      </div>
    </div>
    <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
      {[130, 125, 115].map((w, i) => (
        <SkeletonBox key={i} width={w} height={36} radius={8} />
      ))}
    </div>
    <div className="admin-card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
      {Array.from({ length: 5 }).map((_, i) => (
        <SkeletonBox key={i} height={64} radius={10} />
      ))}
    </div>
  </div>
);

export const AdminInquiriesSkeleton: React.FC = () => (
  <div aria-busy="true" aria-label="Loading inquiries">
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="admin-card" style={{ padding: 18, marginBottom: 0 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
            <SkeletonBox width="36%" height={18} />
            <SkeletonBox width={80} height={22} radius={999} />
          </div>
          <SkeletonBox width="62%" height={13} style={{ marginBottom: 10 }} />
          <SkeletonBox width="92%" height={14} />
        </div>
      ))}
    </div>
  </div>
);

export const AdminSettingsSkeleton: React.FC = () => (
  <div aria-busy="true" aria-label="Loading settings">
    <div className="admin-page-header">
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <SkeletonBox width={220} height={28} />
        <SkeletonBox width={290} height={14} />
      </div>
    </div>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 20 }}>
      {[0, 1].map((i) => (
        <div key={i} className="admin-card" style={{ padding: 22 }}>
          <SkeletonBox width="45%" height={20} style={{ marginBottom: 18 }} />
          <SkeletonBox height={40} radius={8} style={{ marginBottom: 14 }} />
          <SkeletonBox height={40} radius={8} style={{ marginBottom: 14 }} />
          <SkeletonBox width={150} height={38} radius={8} />
        </div>
      ))}
    </div>
  </div>
);
