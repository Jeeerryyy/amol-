import crypto from 'crypto';

// In-memory cache for public endpoints (~60s TTL)
const cache = new Map();

export function getCached(key) {
  const item = cache.get(key);
  if (item && item.expiresAt > Date.now()) return item.data;
  return null;
}

export function setCached(key, data, ttlSeconds = 60) {
  cache.set(key, { data, expiresAt: Date.now() + ttlSeconds * 1000 });
}

export function clearPublicCache(key) {
  if (key) {
    for (const k of cache.keys()) {
      if (k.includes(key)) cache.delete(k);
    }
  } else {
    cache.clear();
  }
}

export function invalidatePublicCache() {
  cache.clear();
}

export function sendCachedJson(res, data, optionsOrMaxAge = 30) {
  const opts =
    typeof optionsOrMaxAge === 'object' && optionsOrMaxAge !== null
      ? optionsOrMaxAge
      : { maxAgeSeconds: optionsOrMaxAge };
  const maxAgeSeconds = Number.isFinite(opts.maxAgeSeconds) ? opts.maxAgeSeconds : 30;
  const sMaxAgeSeconds = Number.isFinite(opts.sMaxAgeSeconds)
    ? opts.sMaxAgeSeconds
    : Math.max(120, maxAgeSeconds);
  const swrSeconds = Number.isFinite(opts.swrSeconds)
    ? opts.swrSeconds
    : Math.max(86400, sMaxAgeSeconds * 10);

  const jsonStr = JSON.stringify(data);
  const etag = `"${crypto.createHash('md5').update(jsonStr).digest('hex')}"`;
  res.setHeader(
    'Cache-Control',
    `public, max-age=${maxAgeSeconds}, s-maxage=${sMaxAgeSeconds}, stale-while-revalidate=${swrSeconds}`
  );
  res.setHeader('ETag', etag);
  if (res.req?.headers['if-none-match'] === etag) {
    return res.status(304).end();
  }
  res.type('application/json');
  return res.send(jsonStr);
}

export default {
  getCached,
  setCached,
  clearPublicCache,
  invalidatePublicCache,
  sendCachedJson,
};
