declare module '*/legal.config.js' {
  export interface LegalPageDefault {
    title: string;
    lastUpdated: string;
    contentHtml: string;
  }

  export const LEGAL_CONFIG: {
    BUSINESS: {
      legalName: string;
      address: string;
      contactEmail: string;
      phone: string;
      jurisdiction: string;
    };
    FSSAI: {
      labelPrefix: string;
      placeholder: string;
    };
    ROUTES: {
      privacy: string;
      terms: string;
    };
    MENU_DISCLAIMER: string;
    ANALYTICS: {
      enabled: boolean;
      provider: string | null;
      consentStorageKey: string;
      banner: {
        heading: string;
        description: string;
        acceptLabel: string;
        declineLabel: string;
        privacyLabel: string;
      };
    };
    PAGES: {
      'privacy-policy': LegalPageDefault;
      'terms-and-conditions': LegalPageDefault;
    };
  };

  export function getFssaiFooterText(fssaiLicense?: string | null): string;
  export default LEGAL_CONFIG;
}
