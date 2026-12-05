import fs from 'fs';
import os from 'os';
import path from 'path';
import { AsyncLocalStorage } from 'node:async_hooks';
import { fileURLToPath } from 'url';
import { env } from '../config/env.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const hasPostgresUrl = Boolean(
  env.databaseUrl && (env.databaseUrl.startsWith('postgres://') || env.databaseUrl.startsWith('postgresql://'))
);

const allowEphemeralSqlite =
  process.env.ALLOW_EPHEMERAL_SQLITE === '1' || process.env.ALLOW_EPHEMERAL_SQLITE === 'true';
const requirePostgres = (env.isProd || env.isVercel) && !allowEphemeralSqlite;

export let isPostgres = hasPostgresUrl;

let pgPool = null;
let sqliteDb = null;
let connectionInitPromise = null;
let lastConnectionFailure = null;
const CONNECTION_FAILURE_COOLDOWN_MS = 2000;
const txStorage = new AsyncLocalStorage();
let sqliteTxChain = Promise.resolve();

const TRANSIENT_PG_CODES = new Set(['ENOTFOUND', 'ECONNREFUSED', 'ETIMEDOUT', 'ECONNRESET', '57P01']);

function resolveSqliteDbPath() {
  if (process.env.SQLITE_DB_PATH) {
    return path.resolve(process.env.SQLITE_DB_PATH);
  }
  if (env.isVercel) {
    return path.join(os.tmpdir(), 'amol-restaurant.db');
  }
  return path.resolve(__dirname, '../../data/restaurant.db');
}

async function getSqliteDb() {
  if (sqliteDb) return sqliteDb;

  let DatabaseSync;
  try {
    ({ DatabaseSync } = await import('node:sqlite'));
  } catch {
    const modErr = new Error(
      'Database runtime unavailable: configure PostgreSQL DATABASE_URL or use Node.js 22+ with node:sqlite.'
    );
    modErr.statusCode = 503;
    throw modErr;
  }

  const dbPath = resolveSqliteDbPath();
  const dbDir = path.dirname(dbPath);
  if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true });
  }

  sqliteDb = new DatabaseSync(dbPath);
  try {
    sqliteDb.exec('PRAGMA journal_mode = WAL;');
  } catch {
    try {
      sqliteDb.exec('PRAGMA journal_mode = DELETE;');
    } catch {
      // Ignore pragma fallback error on restricted filesystems
    }
  }
  sqliteDb.exec('PRAGMA busy_timeout = 5000;');
  sqliteDb.exec('PRAGMA foreign_keys = ON;');
  console.log('[DB] Connected to local SQLite database at:', dbPath);
  return sqliteDb;
}

async function initConnection() {
  if (hasPostgresUrl) {
    const connectTimeoutMs = env.isVercel ? 4500 : 10000;
    let probeTimer = null;
    try {
      const { default: pg } = await import('pg');
      pgPool = new pg.Pool({
        connectionString: env.databaseUrl,
        ssl: env.databaseSsl ? { rejectUnauthorized: false } : false,
        max: env.isVercel ? 5 : 15,
        idleTimeoutMillis: 30000,
        connectionTimeoutMillis: connectTimeoutMs,
        allowExitOnIdle: env.isVercel,
      });

      pgPool.on('error', (err) => {
        console.error('[DB Pool Error]', err.message);
      });

      const probePromise = pgPool.query('SELECT 1 as ping');
      // Prevent late rejection from probePromise if timeoutPromise wins the race
      probePromise.catch(() => {});
      const timeoutPromise = new Promise((_, reject) => {
        probeTimer = setTimeout(
          () => reject(new Error(`PostgreSQL connection timeout (${connectTimeoutMs}ms)`)),
          connectTimeoutMs
        );
      });
      await Promise.race([probePromise, timeoutPromise]);
      lastConnectionFailure = null;
      isPostgres = true;
      console.log('[DB] Connected to PostgreSQL managed database');
      return;
    } catch (err) {
      console.warn(`[DB Warning] Failed to connect to PostgreSQL (${err.message}).`);
      if (
        env.isVercel &&
        /db\.[^.]+\.supabase\.co/i.test(env.databaseUrl) &&
        (/ENETUNREACH|EHOSTUNREACH|ENOTFOUND|timeout/i.test(err.message) ||
          err.code === 'ENETUNREACH' ||
          err.code === 'EHOSTUNREACH')
      ) {
        console.error(
          '[DB Hint] Direct Supabase host (db.*.supabase.co) may be IPv6-only. Set DATABASE_URL in Vercel to the IPv4 Supabase Pooler URI (*.pooler.supabase.com:6543 or :5432).'
        );
      }
      if (pgPool) {
        try {
          await pgPool.end();
        } catch { }
        pgPool = null;
      }
      if (env.isVercel || requirePostgres) {
        const pgErr = new Error('Primary database connection unavailable. Please verify DATABASE_URL and database status.');
        pgErr.statusCode = 503;
        throw pgErr;
      }
      console.warn('[DB Warning] Automatically falling back to local SQLite database.');
      isPostgres = false;
    } finally {
      if (probeTimer) {
        clearTimeout(probeTimer);
        probeTimer = null;
      }
    }
  } else {
    if (requirePostgres) {
      const missingErr = new Error(
        'DATABASE_URL must be configured in production (managed PostgreSQL required for persistent storage).'
      );
      missingErr.statusCode = 503;
      throw missingErr;
    }
    isPostgres = false;
    if (env.isVercel) {
      console.warn('[DB Warning] ALLOW_EPHEMERAL_SQLITE enabled without DATABASE_URL; using ephemeral /tmp SQLite storage.');
    }
  }

  await getSqliteDb();
}

export async function ensureConnectionReady() {
  if (
    lastConnectionFailure &&
    Date.now() - lastConnectionFailure.at < CONNECTION_FAILURE_COOLDOWN_MS
  ) {
    throw lastConnectionFailure.err;
  }
  if (!connectionInitPromise) {
    connectionInitPromise = initConnection()
      .then(() => {
        lastConnectionFailure = null;
      })
      .catch((err) => {
        connectionInitPromise = null;
        lastConnectionFailure = { err, at: Date.now() };
        throw err;
      });
  }
  return connectionInitPromise;
}

/**
 * Translate PostgreSQL positional parameters ($1, $2, reused $1) to SQLite '?' placeholders
 * cleanly while ignoring single-quoted string literals.
 */
export function translateSqlToSqlite(sql, params = []) {
  let out = '';
  const expandedParams = [];
  let hasDollarParams = false;
  let inSingleQuote = false;

  for (let i = 0; i < sql.length; i++) {
    const ch = sql[i];
    if (ch === "'") {
      if (inSingleQuote && sql[i + 1] === "'") {
        out += "''";
        i++;
        continue;
      }
      inSingleQuote = !inSingleQuote;
      out += ch;
      continue;
    }

    if (!inSingleQuote && ch === '$' && i + 1 < sql.length && sql[i + 1] >= '1' && sql[i + 1] <= '9') {
      let j = i + 1;
      while (j < sql.length && sql[j] >= '0' && sql[j] <= '9') j++;
      const idx = Number(sql.slice(i + 1, j)) - 1;
      if (idx >= params.length) {
        throw new Error(`Missing SQL parameter $${idx + 1}`);
      }
      hasDollarParams = true;
      expandedParams.push(params[idx]);
      out += '?';
      i = j - 1;
      continue;
    }

    out += ch;
  }

  return {
    sqliteSql: out,
    sqliteParams: hasDollarParams ? expandedParams : params,
  };
}

function isTransientPgError(err) {
  return Boolean(
    err &&
    (TRANSIENT_PG_CODES.has(err.code) || /connection terminated|timeout expired/i.test(err.message || ''))
  );
}

/**
 * Universal query runner: translates placeholders safely between PostgreSQL ($1, $2) and SQLite (?)
 * Seamlessly retries transient PG blips and falls back locally when PostgreSQL is offline.
 */
export async function query(sql, params = []) {
  await ensureConnectionReady();

  if (isPostgres && pgPool) {
    let paramIndex = 1;
    const pgSql = sql.replace(/\?/g, () => `$${paramIndex++}`);
    const txClient = txStorage.getStore();
    if (txClient && txClient.mode === 'pg') {
      const res = await txClient.client.query(pgSql, params);
      return res.rows;
    }
    try {
      const res = await pgPool.query(pgSql, params);
      return res.rows;
    } catch (err) {
      if (isTransientPgError(err)) {
        const retryRes = await pgPool.query(pgSql, params);
        return retryRes.rows;
      }
      throw err;
    }
  } else {
    const db = await getSqliteDb();
    const { sqliteSql, sqliteParams } = translateSqlToSqlite(sql, params);
    const stmt = db.prepare(sqliteSql);
    if (/^\s*(SELECT|PRAGMA|WITH)/i.test(sqliteSql)) {
      return stmt.all(...sqliteParams);
    } else {
      const info = stmt.run(...sqliteParams);
      return [{ changes: info.changes, lastInsertRowid: info.lastInsertRowid }];
    }
  }
}

/**
 * Execute multiple DDL statements without parameterization
 */
export async function exec(sql) {
  await ensureConnectionReady();

  if (isPostgres && pgPool) {
    const txClient = txStorage.getStore();
    if (txClient && txClient.mode === 'pg') {
      await txClient.client.query(sql);
      return;
    }
    try {
      await pgPool.query(sql);
    } catch (err) {
      if (isTransientPgError(err)) {
        await pgPool.query(sql);
        return;
      }
      throw err;
    }
  } else {
    (await getSqliteDb()).exec(sql);
  }
}

/**
 * Run a callback inside a database transaction (ACID on PostgreSQL & serialized on SQLite).
 */
export async function withTransaction(fn) {
  await ensureConnectionReady();

  const existing = txStorage.getStore();
  if (existing) {
    return fn();
  }

  if (isPostgres && pgPool) {
    const client = await pgPool.connect();
    try {
      await client.query('BEGIN');
      const result = await txStorage.run({ mode: 'pg', client }, fn);
      await client.query('COMMIT');
      return result;
    } catch (err) {
      try {
        await client.query('ROLLBACK');
      } catch {
        // Ignore rollback failure after original error
      }
      throw err;
    } finally {
      client.release();
    }
  }

  const runSqliteTx = async () => {
    const sqlite = await getSqliteDb();
    sqlite.exec('BEGIN IMMEDIATE');
    try {
      const result = await txStorage.run({ mode: 'sqlite' }, fn);
      sqlite.exec('COMMIT');
      return result;
    } catch (err) {
      try {
        sqlite.exec('ROLLBACK');
      } catch {
        // Ignore rollback failure after original error
      }
      throw err;
    }
  };

  const next = sqliteTxChain.then(runSqliteTx, runSqliteTx);
  sqliteTxChain = next.catch(() => {});
  return next;
}

/**
 * Health check helper: verifies that the database responds to a simple ping query
 */
export async function checkDbHealth() {
  try {
    const res = await query('SELECT 1 as ping');
    return res && res.length > 0;
  } catch (err) {
    console.error('[DB Health Check Failed]', err.message);
    return false;
  }
}

/**
 * Close database connections cleanly during graceful shutdown
 */
export async function closeDb() {
  if (pgPool) {
    try {
      await pgPool.end();
      console.log('[DB] PostgreSQL pool closed cleanly.');
    } catch (e) {
      console.error('[DB] Error closing PG pool:', e);
    }
    pgPool = null;
  }
  if (sqliteDb) {
    try {
      sqliteDb.close();
      console.log('[DB] SQLite connection closed.');
    } catch (e) {
      console.error('[DB] Error closing SQLite:', e);
    }
    sqliteDb = null;
  }
  connectionInitPromise = null;
}

export const db = {
  query,
  exec,
  withTransaction,
  isPostgres: () => isPostgres,
  ensureConnectionReady,
  checkDbHealth,
  closeDb,
};

export default db;
