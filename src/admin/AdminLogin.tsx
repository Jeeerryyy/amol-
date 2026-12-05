import React, { useState } from 'react';
import { adminFetch, setCsrfToken } from './adminApi';
import { Lock, Mail, Eye, EyeOff, AlertCircle } from 'lucide-react';

interface AdminLoginProps {
  onLoginSuccess: (email: string) => void;
}

const REMEMBER_EMAIL_STORAGE_KEY = 'amol_admin_remember_email';

export const AdminLogin: React.FC<AdminLoginProps> = ({ onLoginSuccess }) => {
  const [email, setEmail] = useState(() => {
    try {
      return window.localStorage.getItem(REMEMBER_EMAIL_STORAGE_KEY) || '';
    } catch {
      return '';
    }
  });
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(() => {
    try {
      return Boolean(window.localStorage.getItem(REMEMBER_EMAIL_STORAGE_KEY));
    } catch {
      return false;
    }
  });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const data = await adminFetch('/api/admin/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password, rememberMe }),
      });

      if (data.success && data.csrfToken) {
        try {
          if (rememberMe) {
            window.localStorage.setItem(REMEMBER_EMAIL_STORAGE_KEY, data.email || email);
          } else {
            window.localStorage.removeItem(REMEMBER_EMAIL_STORAGE_KEY);
          }
        } catch {
          // Ignore storage restrictions
        }
        setCsrfToken(data.csrfToken);
        onLoginSuccess(data.email);
      }
    } catch (err: any) {
      setError(err.message || 'Login failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'var(--admin-bg)',
        padding: '20px',
      }}
    >
      <div
        className="admin-card"
        style={{
          maxWidth: '420px',
          width: '100%',
          padding: '36px 30px',
          boxShadow: 'var(--admin-shadow-lg)',
        }}
      >
        <div style={{ textAlign: 'center', marginBottom: '28px' }}>
          <img
            src="/logo-96.webp"
            alt="Amol Veg Resto"
            width={56}
            height={56}
            decoding="async"
            style={{ width: '56px', height: '56px', borderRadius: '10px', marginBottom: '14px', objectFit: 'contain' }}
          />
          <h1 className="admin-heading" style={{ fontSize: '22px', fontWeight: 500, margin: '0 0 6px 0', letterSpacing: '-0.02em', color: 'var(--admin-text-heading)' }}>
            Owner Portal
          </h1>
          <p style={{ fontSize: '13px', color: 'var(--admin-text-secondary)', margin: 0 }}>
            Sign in to manage menus, content and reviews
          </p>
        </div>

        {error && (
          <div
            style={{
              padding: '12px 14px',
              backgroundColor: 'var(--admin-danger-soft)',
              color: 'var(--admin-danger)',
              borderRadius: 'var(--admin-radius-md)',
              fontSize: '13.5px',
              display: 'flex',
              alignItems: 'flex-start',
              gap: '10px',
              marginBottom: '20px',
              lineHeight: 1.4,
            }}
          >
            <AlertCircle size={18} style={{ flexShrink: 0, marginTop: '2px' }} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="admin-form-group">
            <label htmlFor="admin-login-email" className="admin-label">Owner Email</label>
            <div style={{ position: 'relative' }}>
              <input
                id="admin-login-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email address"
                className="admin-input"
                style={{ paddingLeft: '40px' }}
                autoComplete="email"
              />
              <Mail
                size={18}
                style={{
                  position: 'absolute',
                  left: '13px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'var(--admin-text-dim)',
                }}
              />
            </div>
          </div>

          <div className="admin-form-group">
            <label htmlFor="admin-login-password" className="admin-label">Password</label>
            <div style={{ position: 'relative' }}>
              <input
                id="admin-login-password"
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="admin-input"
                style={{ paddingLeft: '40px', paddingRight: '40px' }}
                autoComplete="current-password"
              />
              <Lock
                size={18}
                style={{
                  position: 'absolute',
                  left: '13px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'var(--admin-text-dim)',
                }}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                style={{
                  position: 'absolute',
                  right: '12px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  color: 'var(--admin-text-dim)',
                }}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginTop: '-4px',
              marginBottom: '16px',
            }}
          >
            <label
              htmlFor="admin-remember-me"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                fontSize: '13px',
                color: 'var(--admin-text-secondary)',
                cursor: 'pointer',
                userSelect: 'none',
                fontWeight: 500,
              }}
            >
              <input
                id="admin-remember-me"
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                style={{
                  width: '16px',
                  height: '16px',
                  accentColor: 'var(--admin-accent)',
                  cursor: 'pointer',
                }}
              />
              <span>Remember me for 30 days</span>
            </label>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="admin-btn admin-btn-primary"
            style={{ width: '100%', marginTop: '10px' }}
          >
            {loading ? 'Verifying Credentials...' : 'Sign In to Admin'}
          </button>
        </form>

        <div style={{ marginTop: '24px', textAlign: 'center' }}>
          <a
            href="/"
            style={{
              fontSize: '13px',
              color: 'var(--admin-text-muted)',
              textDecoration: 'none',
              fontWeight: 500,
            }}
          >
            ← Back to Public Website
          </a>
        </div>
      </div>
    </div>
  );
};

