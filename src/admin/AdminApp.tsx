import React, { useState, useEffect } from 'react';
import { adminApi } from './adminApi';
import { AdminLogin } from './AdminLogin';
import { AdminLayout, AdminSection } from './AdminLayout';
import { AdminDashboard } from './AdminDashboard';
import { AdminQRCodes } from './AdminQRCodes';
import { AdminMenus } from './AdminMenus';
import { AdminGallery } from './AdminGallery';
import { AdminWebsite } from './AdminWebsite';
import { AdminReviews } from './AdminReviews';
import { AdminInquiries } from './AdminInquiries';
import { AdminSettings } from './AdminSettings';
import { AdminShellSkeleton } from './AdminSkeleton';
import './Admin.css';

export const AdminApp: React.FC = () => {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const [userEmail, setUserEmail] = useState<string>('owner@amolvegresto.in');
  const [activeSection, setActiveSection] = useState<AdminSection>('dashboard');
  const [activeSubTab, setActiveSubTab] = useState<string | undefined>(undefined);

  // Enforce mobile-responsive viewport for admin panel
  useEffect(() => {
    let meta = document.querySelector('meta[name="viewport"]') as HTMLMetaElement;
    const originalContent = meta ? meta.getAttribute('content') : '';

    if (!meta) {
      meta = document.createElement('meta');
      meta.name = 'viewport';
      document.head.appendChild(meta);
    }
    meta.setAttribute('content', 'width=device-width, initial-scale=1.0, maximum-scale=5.0');

    // Add robots noindex tag for admin
    let robotsMeta = document.querySelector('meta[name="robots"]') as HTMLMetaElement;
    if (!robotsMeta) {
      robotsMeta = document.createElement('meta');
      robotsMeta.name = 'robots';
      document.head.appendChild(robotsMeta);
    }
    robotsMeta.setAttribute('content', 'noindex, nofollow');

    return () => {
      if (originalContent) {
        meta.setAttribute('content', originalContent);
      }
    };
  }, []);

  // Listen to hash and pathname changes for section & sub-tab navigation
  useEffect(() => {
    const handleNav = () => {
      const pathPart = window.location.pathname.replace(/^\/admin\/?/, '');
      const hashPart = window.location.hash.replace(/^#\/?admin\/?/, '');
      const raw = hashPart || pathPart;
      const parts = raw.split('/').filter(Boolean);
      const section = parts[0] as AdminSection;
      const subTab = parts[1];
      const validSections: AdminSection[] = [
        'dashboard',
        'qrcodes',
        'menus',
        'gallery',
        'website',
        'reviews',
        'inquiries',
        'settings',
      ];
      if (validSections.includes(section)) {
        setActiveSection(section);
        setActiveSubTab(subTab || undefined);
      }
    };

    handleNav();
    window.addEventListener('hashchange', handleNav);
    window.addEventListener('popstate', handleNav);
    return () => {
      window.removeEventListener('hashchange', handleNav);
      window.removeEventListener('popstate', handleNav);
    };
  }, []);

  // Check auth status on load
  const checkAuth = async () => {
    try {
      const res = await adminApi.get<{
        authenticated: boolean;
        email?: string;
        user?: { email: string };
        csrfToken?: string;
      }>('/auth/me');
      if (res && res.authenticated) {
        setIsAuthenticated(true);
        if (res.email) setUserEmail(res.email);
        else if (res.user?.email) setUserEmail(res.user.email);
        if (res.csrfToken) {
          adminApi.setToken(res.csrfToken);
        }
      } else {
        setIsAuthenticated(false);
      }
    } catch {
      setIsAuthenticated(false);
    }
  };

  useEffect(() => {
    checkAuth();
    const handleUnauthorized = () => {
      adminApi.clearToken();
      setIsAuthenticated(false);
    };
    window.addEventListener('admin_unauthorized', handleUnauthorized);
    return () => window.removeEventListener('admin_unauthorized', handleUnauthorized);
  }, []);

  const handleSelectSection = (section: AdminSection, subTab?: string) => {
    setActiveSection(section);
    setActiveSubTab(subTab);
    window.location.hash = subTab ? `#/admin/${section}/${subTab}` : `#/admin/${section}`;
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleLogout = async () => {
    try {
      await adminApi.post('/auth/logout', {});
    } catch {
      // Ignore
    }
    adminApi.clearToken();
    adminApi.clearCache();
    setIsAuthenticated(false);
  };

  if (isAuthenticated === null) {
    return <AdminShellSkeleton />;
  }

  if (!isAuthenticated) {
    return (
      <AdminLogin
        onLoginSuccess={(email) => {
          setIsAuthenticated(true);
          setUserEmail(email);
          checkAuth();
        }}
      />
    );
  }

  return (
    <AdminLayout
      activeSection={activeSection}
      onSelectSection={handleSelectSection}
      onLogout={handleLogout}
      userEmail={userEmail}
    >
      {activeSection === 'dashboard' && (
        <AdminDashboard onNavigate={(sec, subTab) => handleSelectSection(sec as AdminSection, subTab)} />
      )}
      {activeSection === 'qrcodes' && <AdminQRCodes />}
      {activeSection === 'menus' && <AdminMenus requestedTab={activeSubTab} />}
      {activeSection === 'gallery' && <AdminGallery />}
      {activeSection === 'website' && <AdminWebsite requestedTab={activeSubTab} />}
      {activeSection === 'reviews' && <AdminReviews requestedTab={activeSubTab} />}
      {activeSection === 'inquiries' && <AdminInquiries requestedTab={activeSubTab} />}
      {activeSection === 'settings' && <AdminSettings requestedTab={activeSubTab} />}
    </AdminLayout>
  );
};
