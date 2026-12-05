const ALLOWED_TAGS = new Set([
  'H1',
  'H2',
  'H3',
  'H4',
  'P',
  'B',
  'I',
  'STRONG',
  'EM',
  'UL',
  'OL',
  'LI',
  'A',
  'BR',
  'HR',
  'BLOCKQUOTE',
]);

function isSafeHref(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.startsWith('//')) return false;
  if (/^(javascript|data|vbscript):/i.test(trimmed)) return false;
  return /^(https?:\/\/|mailto:|tel:|\/|#)/i.test(trimmed);
}

/**
 * Client-side HTML sanitizer mirroring server sanitize-html policy for safe preview & rendering.
 */
export function sanitizeLegalHtml(rawHtml: string): string {
  if (!rawHtml || typeof rawHtml !== 'string') return '';
  if (typeof DOMParser === 'undefined') {
    return rawHtml.replace(/<[^>]*>/g, '');
  }

  const doc = new DOMParser().parseFromString(rawHtml, 'text/html');

  const scrubNode = (node: Node) => {
    const children = Array.from(node.childNodes);
    for (const child of children) {
      if (child.nodeType === Node.ELEMENT_NODE) {
        const el = child as HTMLElement;
        const tag = el.tagName.toUpperCase();
        if (!ALLOWED_TAGS.has(tag)) {
          if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'IFRAME' || tag === 'OBJECT' || tag === 'EMBED') {
            el.remove();
            continue;
          }
          scrubNode(el);
          const frag = doc.createDocumentFragment();
          while (el.firstChild) frag.appendChild(el.firstChild);
          el.replaceWith(frag);
          continue;
        }

        for (const attr of Array.from(el.attributes)) {
          const name = attr.name.toLowerCase();
          if (tag === 'A' && name === 'href') {
            if (!isSafeHref(attr.value)) el.removeAttribute('href');
          } else if (tag === 'A' && name === 'target') {
            if (attr.value !== '_blank' && attr.value !== '_self') el.removeAttribute('target');
          } else if (tag === 'A' && name === 'rel') {
            el.setAttribute('rel', 'noopener noreferrer');
          } else {
            el.removeAttribute(attr.name);
          }
        }
        if (tag === 'A' && el.getAttribute('target') === '_blank') {
          el.setAttribute('rel', 'noopener noreferrer');
        }
        scrubNode(el);
      } else if (child.nodeType === Node.COMMENT_NODE) {
        child.remove();
      }
    }
  };

  scrubNode(doc.body);
  return doc.body.innerHTML;
}
