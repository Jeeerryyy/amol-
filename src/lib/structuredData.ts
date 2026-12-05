import { useEffect } from 'react';

export interface FaqJsonLdInput {
  question: string;
  answer: string;
}

/**
 * Builds valid Schema.org FAQPage structured data from visible FAQ entries.
 */
export function buildFaqJsonLd(
  items: ReadonlyArray<FaqJsonLdInput>,
  canonicalUrl = 'https://amolvegresto.in/faq'
): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    '@id': `${canonicalUrl}#faq`,
    url: canonicalUrl,
    mainEntity: items.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer,
      },
    })),
  };
}

/**
 * Mounts route-scoped JSON-LD metadata inside <head> and removes it cleanly on unmount.
 */
export function useJsonLd(scriptId: string, schema: Record<string, unknown> | null) {
  const serialized = schema ? JSON.stringify(schema) : null;

  useEffect(() => {
    if (!serialized || typeof document === 'undefined') return;
    let el = document.getElementById(scriptId) as HTMLScriptElement | null;
    if (!el) {
      el = document.createElement('script');
      el.id = scriptId;
      el.type = 'application/ld+json';
      document.head.appendChild(el);
    }
    el.textContent = serialized;

    return () => {
      document.getElementById(scriptId)?.remove();
    };
  }, [scriptId, serialized]);
}
