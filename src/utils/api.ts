/**
 * Central API URL helper ensuring both same-origin deployments (Vercel/Render)
 * and decoupled frontends respecting VITE_API_URL work consistently.
 */
const API_BASE = ((import.meta as any).env?.VITE_API_URL || '').replace(/\/$/, '');

export function apiUrl(endpoint: string): string {
  const normalized = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  return API_BASE ? `${API_BASE}${normalized}` : normalized;
}
