import { useEffect, useState } from 'react';
import { apiUrl } from '../utils/api';
import { fetchWithTimeout } from '../utils/network';
import { readPublicCache, writePublicCache } from './swrCache';
import { siteConfig } from '../siteConfig';

import type {
  AboutHeroContent,
  AboutStoryContent,
  HomeShowcaseContent,
  NavExploreContent,
  PureVegBannerContent,
} from '../../websiteContent.config.js';

export interface PublicSeoRecord {
  id: string;
  title?: string;
  meta_description?: string;
  og_image_url?: string | null;
  noindex?: number | boolean;
}

export interface PublicSitePayload {
  content: {
    contact?: Record<string, string>;
    footer?: Record<string, string>;
    popular_header?: { prefix?: string; highlight?: string; subtitle?: string };
    home_showcase?: HomeShowcaseContent;
    pure_veg_banner?: PureVegBannerContent;
    about_hero?: AboutHeroContent;
    about_story?: AboutStoryContent;
    nav_explore?: NavExploreContent;
  };
  seo: Record<string, PublicSeoRecord>;
}

let inFlightPromise: Promise<PublicSitePayload | null> | null = null;

export async function fetchPublicSite(forceFresh = false): Promise<PublicSitePayload | null> {
  if (!forceFresh && inFlightPromise) {
    return inFlightPromise;
  }

  const req = fetchWithTimeout(apiUrl('/api/public/site'), { cache: 'no-cache' })
    .then(async (res) => {
      if (!res.ok) return null;
      const json = (await res.json()) as PublicSitePayload;
      if (json && typeof json === 'object') {
        writePublicCache('site', json);
        window.dispatchEvent(new CustomEvent('amol_public_site_updated', { detail: json }));
      }
      return json;
    })
    .catch(() => null)
    .finally(() => {
      inFlightPromise = null;
    });

  inFlightPromise = req;
  return req;
}

export function usePublicSiteData(): PublicSitePayload | null {
  const [sitePayload, setSitePayload] = useState<PublicSitePayload | null>(() =>
    readPublicCache<PublicSitePayload>('site')
  );

  useEffect(() => {
    let active = true;
    const onSiteUpdate = (e: Event) => {
      const detail = (e as CustomEvent<PublicSitePayload>).detail;
      if (active && detail) setSitePayload(detail);
    };
    window.addEventListener('amol_public_site_updated', onSiteUpdate);
    fetchPublicSite(false).then((payload) => {
      if (active && payload) setSitePayload(payload);
    });
    return () => {
      active = false;
      window.removeEventListener('amol_public_site_updated', onSiteUpdate);
    };
  }, []);

  return sitePayload;
}

function upsertMeta(attr: 'name' | 'property', key: string, content: string) {
  let el = document.querySelector(`meta[${attr}="${key}"]`) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertCanonical(href: string) {
  let el = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', 'canonical');
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

function resolveCanonicalBase(): string {
  return (siteConfig.seo.canonicalBase || window.location.origin).replace(/\/+$/, '');
}

function resolveRouteUrl(): string {
  const rawPath = window.location.pathname || '/';
  const normalizedPath = rawPath === '/' ? '/' : rawPath.replace(/\/+$/, '') || '/';
  return `${resolveCanonicalBase()}${normalizedPath}`;
}

function applySeoPayload(
  payload: PublicSitePayload,
  pageId: string,
  fallbackTitle?: string,
  fallbackDescription?: string,
  defaultNoindex = false
) {
  const pageSeo = payload.seo?.[pageId];
  const nextTitle = pageSeo?.title?.trim() || fallbackTitle;
  const nextDesc = pageSeo?.meta_description?.trim() || fallbackDescription;

  if (nextTitle) {
    document.title = nextTitle;
    upsertMeta('property', 'og:title', nextTitle);
    upsertMeta('name', 'twitter:title', nextTitle);
  }
  if (nextDesc) {
    upsertMeta('name', 'description', nextDesc);
    upsertMeta('property', 'og:description', nextDesc);
    upsertMeta('name', 'twitter:description', nextDesc);
  }
  if (pageSeo?.og_image_url) {
    const resolvedOg = pageSeo.og_image_url.startsWith('/')
      ? `${resolveCanonicalBase()}${pageSeo.og_image_url}`
      : pageSeo.og_image_url;
    upsertMeta('property', 'og:image', resolvedOg);
    upsertMeta('name', 'twitter:image', resolvedOg);
  }

  const routeUrl = resolveRouteUrl();
  upsertCanonical(routeUrl);
  upsertMeta('property', 'og:url', routeUrl);

  const shouldNoindex =
    pageSeo && pageSeo.noindex !== undefined
      ? Boolean(Number(pageSeo.noindex))
      : defaultNoindex;
  upsertMeta(
    'name',
    'robots',
    shouldNoindex
      ? 'noindex, nofollow'
      : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1'
  );
}

/**
 * Loads live site content & applies SEO metadata from /api/public/site with SWR caching.
 */
export function usePublicSite(
  pageId: string,
  fallbackTitle?: string,
  fallbackDescription?: string,
  defaultNoindex = false
) {
  const [sitePayload, setSitePayload] = useState<PublicSitePayload | null>(() =>
    readPublicCache<PublicSitePayload>('site')
  );

  useEffect(() => {
    let active = true;
    const prevTitle = document.title;
    const prevCanonical =
      (document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null)?.getAttribute('href') || '';
    const prevOgUrl =
      (document.querySelector('meta[property="og:url"]') as HTMLMetaElement | null)?.getAttribute('content') || '';

    const routeUrl = resolveRouteUrl();
    upsertCanonical(routeUrl);
    upsertMeta('property', 'og:url', routeUrl);

    if (fallbackTitle) {
      document.title = fallbackTitle.includes('Amol Veg Resto')
        ? fallbackTitle
        : `${fallbackTitle} | Amol Veg Resto Solapur`;
    }

    const cached = readPublicCache<PublicSitePayload>('site');
    if (cached) {
      applySeoPayload(cached, pageId, fallbackTitle, fallbackDescription, defaultNoindex);
    }

    fetchPublicSite(true).then((payload) => {
      if (!active || !payload) return;
      setSitePayload(payload);
      applySeoPayload(payload, pageId, fallbackTitle, fallbackDescription, defaultNoindex);
    });

    return () => {
      active = false;
      if (fallbackTitle) document.title = prevTitle;
      if (prevCanonical) upsertCanonical(prevCanonical);
      if (prevOgUrl) upsertMeta('property', 'og:url', prevOgUrl);
    };
  }, [pageId, fallbackTitle, fallbackDescription, defaultNoindex]);

  return sitePayload;
}
