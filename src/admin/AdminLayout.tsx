import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  LayoutDashboard,
  QrCode,
  UtensilsCrossed,
  Image as ImageIcon,
  Globe,
  Star,
  Inbox,
  Settings,
  ExternalLink,
  LogOut,
  Search,
  Menu,
  X,
  Grid,
  ArrowRight,
  Check,
  type LucideIcon,
} from 'lucide-react';

export type AdminSection =
  | 'dashboard'
  | 'qrcodes'
  | 'menus'
  | 'gallery'
  | 'website'
  | 'reviews'
  | 'inquiries'
  | 'settings';

interface NavGroupItem {
  id: AdminSection;
  label: string;
  description: string;
  icon: LucideIcon;
  group: 'Operations' | 'Web & Content' | 'System';
}

interface QuickJumpTarget {
  id: string;
  label: string;
  sectionLabel: string;
  section: AdminSection;
  subTab?: string;
}

const NAV_ITEMS: NavGroupItem[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    description: 'Scan metrics & overview',
    icon: LayoutDashboard,
    group: 'Operations',
  },
  {
    id: 'qrcodes',
    label: 'QR Codes',
    description: 'Dynamic stands & PDFs',
    icon: QrCode,
    group: 'Operations',
  },
  {
    id: 'menus',
    label: 'Menus',
    description: 'Dishes, categories & video',
    icon: UtensilsCrossed,
    group: 'Operations',
  },
  {
    id: 'reviews',
    label: 'Reviews',
    description: 'Google link & 5-star options',
    icon: Star,
    group: 'Operations',
  },
  {
    id: 'gallery',
    label: 'Gallery',
    description: 'Photos & categories',
    icon: ImageIcon,
    group: 'Web & Content',
  },
  {
    id: 'website',
    label: 'Website',
    description: 'Hero, contact, footer & SEO',
    icon: Globe,
    group: 'Web & Content',
  },
  {
    id: 'inquiries',
    label: 'Inquiries',
    description: 'Reservations & messages',
    icon: Inbox,
    group: 'System',
  },
  {
    id: 'settings',
    label: 'Settings',
    description: 'Password, markup & backups',
    icon: Settings,
    group: 'System',
  },
];

const QUICK_JUMP_TARGETS: QuickJumpTarget[] = [
  ...NAV_ITEMS.map((item) => ({
    id: `sec-${item.id}`,
    label: item.label,
    sectionLabel: item.description,
    section: item.id,
  })),
  { id: 'sub-menus-dishes', label: 'Dishes List', sectionLabel: 'Menus', section: 'menus', subTab: 'dishes' },
  { id: 'sub-menus-cats', label: 'Shared Categories', sectionLabel: 'Menus', section: 'menus', subTab: 'categories' },
  { id: 'sub-menus-tabs', label: 'Menu Category Tabs', sectionLabel: 'Menus', section: 'menus', subTab: 'tabs' },
  { id: 'sub-menus-video', label: 'Menu Video & Headers', sectionLabel: 'Menus', section: 'menus', subTab: 'video' },
  { id: 'sub-menus-btns', label: 'Menu Action Buttons', sectionLabel: 'Menus', section: 'menus', subTab: 'buttons' },
  { id: 'sub-menus-trash', label: 'Deleted Dishes (Trash)', sectionLabel: 'Menus', section: 'menus', subTab: 'trash' },
  { id: 'sub-web-popular', label: 'Popular Dishes Showcase', sectionLabel: 'Website', section: 'website', subTab: 'popular' },
  { id: 'sub-web-showcase', label: 'Homepage Dine-In & Gallery', sectionLabel: 'Website', section: 'website', subTab: 'showcase' },
  { id: 'sub-web-banner', label: 'Homepage Hero Banner', sectionLabel: 'Website', section: 'website', subTab: 'banner' },
  { id: 'sub-web-about', label: 'About Hero Slider & Story', sectionLabel: 'Website', section: 'website', subTab: 'about' },
  { id: 'sub-web-nav-explore', label: 'Navigation Explore Card', sectionLabel: 'Website', section: 'website', subTab: 'nav_explore' },
  { id: 'sub-web-contact', label: 'Contact & Google Maps', sectionLabel: 'Website', section: 'website', subTab: 'contact' },
  { id: 'sub-web-footer', label: 'Footer, FSSAI & Hours', sectionLabel: 'Website', section: 'website', subTab: 'footer' },
  { id: 'sub-web-legal', label: 'Legal Policies HTML', sectionLabel: 'Website', section: 'website', subTab: 'legal' },
  { id: 'sub-web-seo', label: 'SEO Titles & OG Metadata', sectionLabel: 'Website', section: 'website', subTab: 'seo' },
  { id: 'sub-rev-options', label: 'Review Quick Options', sectionLabel: 'Reviews', section: 'reviews', subTab: 'options' },
  { id: 'sub-rev-link', label: 'Google Review Link', sectionLabel: 'Reviews', section: 'reviews', subTab: 'link' },
  { id: 'sub-rev-stats', label: 'Review Funnel Stats', sectionLabel: 'Reviews', section: 'reviews', subTab: 'stats' },
  { id: 'sub-set-account', label: 'Owner Email & Password', sectionLabel: 'Settings', section: 'settings', subTab: 'account' },
  { id: 'sub-set-pricing', label: 'Special Menu Markup Rules', sectionLabel: 'Settings', section: 'settings', subTab: 'pricing' },
  { id: 'sub-set-export', label: 'Data Export & JSON Backup', sectionLabel: 'Settings', section: 'settings', subTab: 'export' },
];

interface AdminLayoutProps {
  activeSection: AdminSection;
  onSelectSection: (section: AdminSection, subTab?: string) => void;
  onLogout: () => void;
  userEmail: string;
  children: React.ReactNode;
}

export const AdminLayout: React.FC<AdminLayoutProps> = ({
  activeSection,
  onSelectSection,
  onLogout,
  userEmail,
  children,
}) => {
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState('');
  const [cmdIndex, setCmdIndex] = useState(0);
  const cmdInputRef = useRef<HTMLInputElement>(null);

  const currentItem = NAV_ITEMS.find((i) => i.id === activeSection) || NAV_ITEMS[0];
  const isMoreActive = ['gallery', 'website', 'inquiries', 'settings'].includes(activeSection);

  const primaryDockItems: Array<{ id: AdminSection; label: string; icon: NavGroupItem['icon'] }> = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'qrcodes', label: 'QR Codes', icon: QrCode },
    { id: 'menus', label: 'Menus', icon: UtensilsCrossed },
    { id: 'reviews', label: 'Reviews', icon: Star },
  ];

  const groups: Array<NavGroupItem['group']> = ['Operations', 'Web & Content', 'System'];

  const filteredTargets = useMemo(() => {
    const q = cmdQuery.trim().toLowerCase();
    if (!q) return QUICK_JUMP_TARGETS;
    return QUICK_JUMP_TARGETS.filter(
      (t) =>
        t.label.toLowerCase().includes(q) ||
        t.sectionLabel.toLowerCase().includes(q) ||
        t.section.toLowerCase().includes(q)
    );
  }, [cmdQuery]);

  useEffect(() => {
    setCmdIndex(0);
  }, [cmdQuery, cmdOpen]);

  useEffect(() => {
    if (cmdOpen) {
      setTimeout(() => cmdInputRef.current?.focus(), 20);
    }
  }, [cmdOpen]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setMobileSheetOpen(false);
        setCmdOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setCmdOpen(false);
        setMobileSheetOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleNavigate = (section: AdminSection, subTab?: string) => {
    onSelectSection(section, subTab);
    setMobileSheetOpen(false);
    setCmdOpen(false);
    setCmdQuery('');
  };

  const handleCmdKeyDown = (e: React.KeyboardEvent) => {
    if (filteredTargets.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setCmdIndex((prev) => (prev + 1) % filteredTargets.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setCmdIndex((prev) => (prev - 1 + filteredTargets.length) % filteredTargets.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const target = filteredTargets[cmdIndex];
      if (target) handleNavigate(target.section, target.subTab);
    }
  };

  return (
    <div className="admin-root">
      {/* Top Header */}
      <header className="admin-header">
        <div className="admin-header-brand">
          <button
            type="button"
            className="admin-mobile-menu-btn"
            aria-label="Open navigation menu"
            onClick={() => setMobileSheetOpen(true)}
          >
            <Menu size={18} />
          </button>
          <img
            src="/logo-96.webp"
            alt="Amol Veg Resto"
            width={36}
            height={36}
            decoding="async"
            className="admin-header-logo"
          />
          <div style={{ minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
              <span className="admin-header-title">Amol Veg Restaurant</span>
              <span className="admin-header-badge">Admin</span>
              <span className="admin-header-quick-pill">{currentItem.label}</span>
            </div>
            <div className="admin-header-user-email">
              {userEmail}
            </div>
          </div>
        </div>

        <div className="admin-header-actions">
          <button
            type="button"
            className="admin-btn admin-btn-outline admin-header-search-mobile"
            onClick={() => setCmdOpen(true)}
            aria-label="Quick jump search"
            title="Quick jump to any Admin section or option (Ctrl+K)"
            style={{
              fontSize: '13px',
              gap: '6px',
              height: '36px',
            }}
          >
            <Search size={14} />
          </button>

          <a
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="admin-btn admin-btn-outline"
            aria-label="View Public Site"
            title="View Public Site"
            style={{
              fontSize: '13px',
              gap: '6px',
              textDecoration: 'none',
              height: '36px',
            }}
          >
            <span className="admin-header-btn-text">View Public Site</span>
            <ExternalLink size={14} />
          </a>

          <button
            type="button"
            onClick={onLogout}
            aria-label="Logout"
            title="Logout"
            className="admin-btn admin-btn-outline"
            style={{
              fontSize: '13px',
              color: 'var(--admin-text-secondary)',
              gap: '6px',
              height: '36px',
            }}
          >
            <LogOut size={14} />
            <span className="admin-header-btn-text">Logout</span>
          </button>
        </div>
      </header>

      {/* Body Layout: Sticky Grouped Desktop Sidebar + Viewport */}
      <div className="admin-body-layout">
        <aside className="admin-sidebar" aria-label="Admin sections">
          <button
            type="button"
            className="admin-sidebar-cmd"
            aria-label="Quick navigation"
            onClick={() => setCmdOpen(true)}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
              <Search size={14} />
              <span>Quick jump...</span>
            </span>
            <span className="admin-kbd">Ctrl+K</span>
          </button>

          <nav style={{ flex: 1 }}>
            {groups.map((group) => (
              <div key={group} className="admin-nav-group">
                <div className="admin-nav-group-label">{group}</div>
                <ul className="admin-nav-list">
                  {NAV_ITEMS.filter((item) => item.group === group).map((item) => {
                    const IconComponent = item.icon;
                    const isActive = activeSection === item.id;
                    return (
                      <li key={item.id}>
                        <button
                          type="button"
                          aria-current={isActive ? 'page' : undefined}
                          className={`admin-nav-item ${isActive ? 'active' : ''}`}
                          onClick={() => handleNavigate(item.id)}
                        >
                          <IconComponent size={17} strokeWidth={isActive ? 2.2 : 1.8} />
                          <span>{item.label}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </nav>

          <div className="admin-sidebar-footer">
            <div className="admin-sidebar-footer-brand">Amol Veg Resto</div>
            <div className="admin-sidebar-footer-meta">
              <div className="admin-sidebar-footer-row">
                <span>Timezone</span>
                <strong>Asia/Kolkata (IST)</strong>
              </div>
              <div className="admin-sidebar-footer-row">
                <span>Currency</span>
                <strong>INR (₹)</strong>
              </div>
            </div>
          </div>
        </aside>

        {/* Main Content Area */}
        <main className="admin-main-viewport">{children}</main>
      </div>

      {/* Mobile Bottom 5-Slot App Dock (<= 860px, Zero Wrapping / Zero Clipping) */}
      <nav className="admin-mobile-nav" aria-label="Mobile Navigation">
        {primaryDockItems.map((item) => {
          const IconComponent = item.icon;
          const isActive = activeSection === item.id && !mobileSheetOpen;
          return (
            <button
              key={item.id}
              type="button"
              aria-current={isActive ? 'page' : undefined}
              className={`admin-mobile-nav-btn ${isActive ? 'active' : ''}`}
              onClick={() => handleNavigate(item.id)}
            >
              <IconComponent size={19} strokeWidth={isActive ? 2.2 : 1.8} />
              <span>{item.label}</span>
            </button>
          );
        })}

        <button
          type="button"
          aria-expanded={mobileSheetOpen}
          className={`admin-mobile-nav-btn ${mobileSheetOpen || isMoreActive ? 'active' : ''}`}
          onClick={() => setMobileSheetOpen((prev) => !prev)}
        >
          <Grid size={19} strokeWidth={mobileSheetOpen || isMoreActive ? 2.2 : 1.8} />
          <span>More</span>
        </button>
      </nav>

      {/* Mobile "All Admin Options" Slide-Up Sheet */}
      {mobileSheetOpen && (
        <div
          className="admin-sheet-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="All Admin Navigation Options"
          onClick={() => setMobileSheetOpen(false)}
        >
          <div className="admin-mobile-sheet" onClick={(e) => e.stopPropagation()}>
            <div
              style={{
                padding: '14px 18px',
                borderBottom: '1px solid var(--admin-border)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '12px',
              }}
            >
              <div>
                <div style={{ fontSize: '15px', fontWeight: 600, color: 'var(--admin-text-heading)' }}>
                  All Admin Options
                </div>
                <div style={{ fontSize: '12px', color: 'var(--admin-text-secondary)' }}>
                  {userEmail}
                </div>
              </div>
              <button
                type="button"
                className="admin-close-btn"
                aria-label="Close navigation sheet"
                onClick={() => setMobileSheetOpen(false)}
              >
                <X size={18} />
              </button>
            </div>

            <div style={{ padding: '16px 16px 18px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {groups.map((group) => (
                <div key={group}>
                  <div className="admin-nav-group-label" style={{ paddingLeft: '2px', marginBottom: '4px' }}>
                    {group}
                  </div>
                  <div className="admin-mobile-sheet-grid">
                    {NAV_ITEMS.filter((item) => item.group === group).map((item) => {
                      const IconComponent = item.icon;
                      const isActive = activeSection === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          className={`admin-mobile-sheet-item ${isActive ? 'active' : ''}`}
                          onClick={() => handleNavigate(item.id)}
                        >
                          <span className="admin-mobile-sheet-icon">
                            <IconComponent size={16} strokeWidth={isActive ? 2.2 : 1.8} />
                          </span>
                          <div style={{ minWidth: 0, flex: 1 }}>
                            <div
                              style={{
                                fontSize: '13px',
                                fontWeight: 600,
                                color: isActive ? 'var(--admin-accent)' : 'var(--admin-text-heading)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                gap: '4px',
                              }}
                            >
                              <span>{item.label}</span>
                              {isActive && <Check size={13} />}
                            </div>
                            <div
                              style={{
                                fontSize: '11px',
                                color: 'var(--admin-text-secondary)',
                                marginTop: '2px',
                                lineHeight: 1.3,
                              }}
                            >
                              {item.description}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}

              {/* Direct Sub-Tool Shortcuts */}
              <div>
                <div className="admin-nav-group-label" style={{ paddingLeft: '2px', marginBottom: '8px' }}>
                  Direct Sub-Tools
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                  {[
                    { label: 'Shared Categories', section: 'menus' as const, subTab: 'categories' },
                    { label: 'Menu Video', section: 'menus' as const, subTab: 'video' },
                    { label: 'Popular Dishes', section: 'website' as const, subTab: 'popular' },
                    { label: 'Contact & Maps', section: 'website' as const, subTab: 'contact' },
                    { label: 'Footer & Hours', section: 'website' as const, subTab: 'footer' },
                    { label: 'Markup Rules', section: 'settings' as const, subTab: 'pricing' },
                    { label: 'Export / Backups', section: 'settings' as const, subTab: 'export' },
                  ].map((shortcut) => (
                    <button
                      key={`${shortcut.section}-${shortcut.subTab}`}
                      type="button"
                      className="admin-btn admin-btn-secondary admin-btn-sm"
                      style={{ fontSize: '12px' }}
                      onClick={() => handleNavigate(shortcut.section, shortcut.subTab)}
                    >
                      {shortcut.label}
                    </button>
                  ))}
                </div>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: '10px',
                  paddingTop: '12px',
                  borderTop: '1px solid var(--admin-border)',
                }}
              >
                <a
                  href="/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="admin-btn admin-btn-outline"
                  style={{ fontSize: '13px', textDecoration: 'none' }}
                >
                  <ExternalLink size={14} />
                  <span>Public Site</span>
                </a>
                <button
                  type="button"
                  onClick={() => {
                    setMobileSheetOpen(false);
                    onLogout();
                  }}
                  className="admin-btn admin-btn-outline"
                  style={{ fontSize: '13px', color: 'var(--admin-danger)', borderColor: 'var(--admin-danger-soft)' }}
                >
                  <LogOut size={14} />
                  <span>Logout</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Command Palette / Quick Jump Modal */}
      {cmdOpen && (
        <div
          className="admin-cmd-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Quick Navigation"
          onClick={() => setCmdOpen(false)}
        >
          <div className="admin-cmd-dialog" onClick={(e) => e.stopPropagation()}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                padding: '12px 16px',
                borderBottom: '1px solid var(--admin-border)',
              }}
            >
              <Search size={17} color="var(--admin-text-secondary)" />
              <input
                ref={cmdInputRef}
                type="text"
                value={cmdQuery}
                onChange={(e) => setCmdQuery(e.target.value)}
                onKeyDown={handleCmdKeyDown}
                placeholder="Jump to Menus, Shared Categories, Pricing, SEO, QR Codes..."
                aria-label="Search Admin sections and tools"
                style={{
                  flex: 1,
                  border: 'none',
                  outline: 'none',
                  fontSize: '14.5px',
                  fontFamily: 'var(--admin-font)',
                  color: 'var(--admin-text-main)',
                  background: 'transparent',
                }}
              />
              <button
                type="button"
                className="admin-close-btn"
                aria-label="Close quick jump"
                onClick={() => setCmdOpen(false)}
              >
                <X size={16} />
              </button>
            </div>

            <div className="admin-cmd-list">
              {filteredTargets.length === 0 ? (
                <div style={{ padding: '24px 16px', textAlign: 'center', fontSize: '13px', color: 'var(--admin-text-secondary)' }}>
                  No matching Admin tool found.
                </div>
              ) : (
                filteredTargets.map((target, idx) => (
                  <button
                    key={target.id}
                    type="button"
                    className={`admin-cmd-row ${idx === cmdIndex ? 'highlighted' : ''}`}
                    onMouseEnter={() => setCmdIndex(idx)}
                    onClick={() => handleNavigate(target.section, target.subTab)}
                  >
                    <div>
                      <div style={{ fontSize: '13.5px', fontWeight: 600, color: 'var(--admin-text-heading)' }}>
                        {target.label}
                      </div>
                      <div style={{ fontSize: '12px', color: 'var(--admin-text-secondary)' }}>
                        {target.sectionLabel}
                      </div>
                    </div>
                    <ArrowRight size={14} color="var(--admin-text-tertiary)" />
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminLayout;
