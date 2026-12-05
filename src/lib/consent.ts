import { useSyncExternalStore } from 'react';
import { LEGAL_CONFIG } from '../../legal.config.js';

export type ConsentChoice = 'accepted' | 'essential_only';

const CONSENT_STORAGE_KEY = LEGAL_CONFIG.ANALYTICS.consentStorageKey || 'amol_cookie_consent_v1';
const CONSENT_EVENT = 'amol-consent-changed';

export function getConsent(): ConsentChoice | null {
  if (typeof window === 'undefined') return null;
  try {
    const val = window.localStorage.getItem(CONSENT_STORAGE_KEY);
    return val === 'accepted' || val === 'essential_only' ? val : null;
  } catch {
    return null;
  }
}

export function setConsent(choice: ConsentChoice): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CONSENT_STORAGE_KEY, choice);
  } catch {
    // Ignore storage access restrictions cleanly
  }
  window.dispatchEvent(new CustomEvent(CONSENT_EVENT));
}

export function hasAnalyticsConsent(): boolean {
  return getConsent() === 'accepted';
}

export function useConsent(): ConsentChoice | null {
  return useSyncExternalStore(
    (onStoreChange) => {
      if (typeof window === 'undefined') return () => {};
      const onStorage = (e: StorageEvent) => {
        if (e.key === CONSENT_STORAGE_KEY) onStoreChange();
      };
      window.addEventListener('storage', onStorage);
      window.addEventListener(CONSENT_EVENT, onStoreChange);
      return () => {
        window.removeEventListener('storage', onStorage);
        window.removeEventListener(CONSENT_EVENT, onStoreChange);
      };
    },
    () => getConsent(),
    () => null
  );
}
