import { env } from '../config/env.js';
import { SECURITY_HEADERS } from '../config/constants.js';

/**
 * Standard OWASP Top 10 Security Headers Middleware (A5 Security Misconfiguration)
 */
export function securityHeadersMiddleware(req, res, next) {
  // Prevent clickjacking
  res.setHeader('X-Frame-Options', 'DENY');

  // Prevent MIME-sniffing
  res.setHeader('X-Content-Type-Options', 'nosniff');

  // Referrer Policy
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');

  // Cross-Origin-Opener-Policy (COOP)
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');

  // Permissions Policy
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');

  // HSTS in production
  if (env.isProd) {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
  }

  // Route-scoped enforced Content-Security-Policy (strict 'self' on Public & Admin; inline allowed only on legacy static Menu template)
  if (req.path.startsWith('/admin') || req.path.startsWith('/api/admin')) {
    res.setHeader('Content-Security-Policy', SECURITY_HEADERS.CSP_ADMIN);
  } else if (req.path.startsWith('/menu') || req.path.startsWith('/special-menu')) {
    res.setHeader('Content-Security-Policy', SECURITY_HEADERS.CSP_MENU);
  } else {
    res.setHeader('Content-Security-Policy', SECURITY_HEADERS.CSP_PUBLIC);
  }

  // Trusted Types audit only on non-API HTML responses
  if (!req.path.startsWith('/api/') && !req.path.startsWith('/q/') && !req.path.startsWith('/qr/')) {
    res.setHeader('Content-Security-Policy-Report-Only', SECURITY_HEADERS.CSP_TRUSTED_TYPES_REPORT);
  }

  next();
}

export { securityHeadersMiddleware as securityHeaders };
export default securityHeadersMiddleware;
