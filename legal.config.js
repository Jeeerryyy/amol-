/**
 * Centralized Legal, Compliance, FSSAI, Menu Disclaimer & Analytics Configuration.
 * Single source of truth shared across frontend pages, footer, digital menu, and backend seeds/fallbacks.
 */
export const RESTAURANT_PRIMARY_PHONE = '+91 72496 64983';
export const RESTAURANT_PRIMARY_PHONE_TEL = `tel:${RESTAURANT_PRIMARY_PHONE.replace(/\s+/g, '')}`;
export const RESTAURANT_SECONDARY_PHONE = '+91 81491 73027';
export const RESTAURANT_SECONDARY_PHONE_TEL = `tel:${RESTAURANT_SECONDARY_PHONE.replace(/\s+/g, '')}`;
export const RESTAURANT_PRIMARY_WHATSAPP = `https://wa.me/${RESTAURANT_PRIMARY_PHONE.replace(/\D/g, '')}`;

export const LEGAL_CONFIG = {
  BUSINESS: {
    legalName: 'Amol Veg Resto',
    address:
      'Gala No 2, Plot 16/1, Karnik Nagar Road, Near Ashok Chowk, Solapur, Maharashtra - 413006',
    contactEmail: 'owner@amolvegresto.in',
    phone: RESTAURANT_PRIMARY_PHONE,
    phoneTel: RESTAURANT_PRIMARY_PHONE_TEL,
    secondaryPhone: RESTAURANT_SECONDARY_PHONE,
    secondaryPhoneTel: RESTAURANT_SECONDARY_PHONE_TEL,
    whatsappUrl: RESTAURANT_PRIMARY_WHATSAPP,
    jurisdiction: 'Solapur, Maharashtra, India',
  },

  FSSAI: {
    labelPrefix: 'FSSAI Lic. No.',
    placeholder: '100% Pure Vegetarian • FSSAI Lic. No.: Registration Pending',
  },

  ROUTES: {
    privacy: '/privacy-policy',
    terms: '/terms-and-conditions',
  },

  MENU_DISCLAIMER:
    'A/C 10% extra charge. All items made in refined oil. All prices are in INR; applicable taxes extra as per government norms. Menu items, portions, and rates are subject to daily kitchen availability. Please inform our staff in advance regarding Jain preparation or food allergen requirements.',

  ANALYTICS: {
    enabled: true,
    provider: 'vercel-speed-insights',
    consentStorageKey: 'amol_cookie_consent_v1',
    banner: {
      heading: 'Cookie Notice',
      description:
        'We use optional performance telemetry to keep pages fast. Essential cookies only operate the admin portal.',
      acceptLabel: 'Accept',
      declineLabel: 'Essential Only',
      privacyLabel: 'Privacy Policy',
    },
  },

  PAGES: {
    'privacy-policy': {
      title: 'Privacy Policy',
      lastUpdated: 'December 2026',
      contentHtml: `
        <h2>Privacy Policy</h2>
        <p><strong>Last updated:</strong> December 2026</p>
        <p>Amol Veg Resto respects your privacy. This short policy explains what limited information is processed when you browse our website or view our digital menu.</p>
        <h3>1. Information &amp; Communication</h3>
        <p>Guests can reach us directly by telephone (${RESTAURANT_PRIMARY_PHONE}), WhatsApp, or in person at the restaurant for table bookings and takeaway orders.</p>
        <h3>2. Digital Menu &amp; QR Usage</h3>
        <p>Public browsing and QR menu scans do not store your name or payment details. Anonymous aggregate device categories and one-way hashed request metrics may be recorded internally to measure table QR reliability and kitchen demand.</p>
        <h3>3. Cookies &amp; External Links</h3>
        <p>We do not run third-party advertising cookies on visitor pages. Essential session cookies apply only to the private restaurant admin portal, and optional performance telemetry loads only if you click Accept in the cookie notice. When you choose to submit a Google Review, you leave our site and are governed by Google's privacy policy.</p>
        <h3>4. Contact</h3>
        <p>Questions about this policy may be sent to owner@amolvegresto.in or by calling ${RESTAURANT_PRIMARY_PHONE}.</p>
      `.trim(),
    },
    'terms-and-conditions': {
      title: 'Terms & Conditions',
      lastUpdated: 'December 2026',
      contentHtml: `
        <h2>Terms &amp; Conditions</h2>
        <p><strong>Last updated:</strong> December 2026</p>
        <p>Welcome to Amol Veg Resto. By accessing this website or digital menu, you agree to the following terms.</p>
        <h3>1. Pure Vegetarian Kitchen</h3>
        <p>Amol Veg Resto operates an exclusively 100% pure vegetarian kitchen. Please inform our dining team before placing your order if you require strict Jain preparation or have specific allergen sensitivities.</p>
        <h3>2. Menu Pricing &amp; Availability</h3>
        <p>Listed dish descriptions, serving notes, and prices in Indian Rupees (INR) reflect current kitchen offerings and are subject to daily ingredient availability and applicable taxes. In-restaurant counter billing prevails in the event of a display discrepancy.</p>
        <h3>3. Website Content &amp; Jurisdiction</h3>
        <p>All content on this website is provided for guest convenience and may be updated without prior notice. These terms are governed by the laws applicable in Solapur, Maharashtra, India.</p>
      `.trim(),
    },
  },
};

/**
 * Formats the FSSAI display string consistently across footer & templates.
 */
export function getFssaiFooterText(fssaiLicense) {
  const cleaned = String(fssaiLicense || '').trim();
  if (cleaned) {
    return `${LEGAL_CONFIG.FSSAI.labelPrefix}: ${cleaned}`;
  }
  return LEGAL_CONFIG.FSSAI.placeholder;
}

export default LEGAL_CONFIG;
