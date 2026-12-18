export interface NetworkProfile {
  effectiveType: string;
  saveData: boolean;
  isSlow: boolean;
  isUltraSlow: boolean;
}

export function getNetworkProfile(): NetworkProfile {
  if (typeof navigator === 'undefined') {
    return { effectiveType: '4g', saveData: false, isSlow: false, isUltraSlow: false };
  }
  const conn = (navigator as unknown as {
    connection?: { effectiveType?: string; saveData?: boolean };
  }).connection;
  const effectiveType = String(conn?.effectiveType || '4g').toLowerCase();
  const saveData = Boolean(conn?.saveData);
  const isUltraSlow = saveData || effectiveType === 'slow-2g' || effectiveType === '2g';
  const isSlow = isUltraSlow || effectiveType === '3g';
  return { effectiveType, saveData, isSlow, isUltraSlow };
}

/**
 * Automatically apply Cloudinary responsive auto-format/auto-quality delivery transforms
 * when rendering raw res.cloudinary.com upload URLs on low-network or mobile screens.
 * Passing `width = null` preserves the original uploaded resolution (only adding `f_auto`
 * if a raw `.heic`/`.heif` image needs cross-browser format negotiation).
 */
export function optimizeImageUrl(rawUrl: string | undefined | null, width: number | null = 640): string {
  const url = String(rawUrl || '').trim();
  if (!url) return '';
  if (!/^https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\//i.test(url)) {
    return url;
  }
  // Skip URLs that already declare explicit transforms (e.g., w_, q_, f_, c_)
  const marker = '/image/upload/';
  const idx = url.indexOf(marker);
  if (idx === -1) return url;
  const after = url.slice(idx + marker.length);
  const firstSeg = after.split('/')[0] || '';
  if (/^(?:[a-z]{1,3}_[^,/]+,?)+$/i.test(firstSeg) && !/^v\d+$/i.test(firstSeg)) {
    return url;
  }
  if (!width || width <= 0) {
    if (/\.(heic|heif)(\?.*)?$/i.test(url)) {
      return `${url.slice(0, idx + marker.length)}f_auto,q_auto:best/${after}`;
    }
    return url;
  }
  const quality = getNetworkProfile().isSlow ? 'q_auto:eco' : 'q_auto:good';
  return `${url.slice(0, idx + marker.length)}f_auto,${quality},c_limit,w_${width}/${after}`;
}

export async function fetchWithTimeout(
  url: string,
  options: RequestInit & { timeoutMs?: number } = {}
): Promise<Response> {
  const { timeoutMs = getNetworkProfile().isSlow ? 12000 : 8000, signal, ...rest } = options;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  let cleanupExternalSignal: (() => void) | undefined;
  if (signal) {
    if (signal.aborted) {
      clearTimeout(timer);
      controller.abort();
    } else {
      const onAbort = () => controller.abort();
      signal.addEventListener('abort', onAbort, { once: true });
      cleanupExternalSignal = () => signal.removeEventListener('abort', onAbort);
    }
  }

  try {
    return await fetch(url, { ...rest, signal: controller.signal });
  } finally {
    clearTimeout(timer);
    cleanupExternalSignal?.();
  }
}
