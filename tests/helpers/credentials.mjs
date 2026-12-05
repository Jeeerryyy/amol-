export const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'owner@amolvegresto.in';
export const ADMIN_PASSWORD = process.env.ADMIN_INITIAL_PASSWORD || 'Admin@nirvanaa26';

if (!process.env.ADMIN_INITIAL_PASSWORD) {
  console.warn(
    '[Tests] ADMIN_INITIAL_PASSWORD not set; using local test fixture password. Never use in production.'
  );
}
