export interface AmolHapticsFeedbackResult {
  haptics: boolean;
  sound: boolean;
  kind?: 'select' | 'toggle' | 'success';
  soundKey?: 'select' | 'toggle' | 'star' | 'success';
  skipped?: 'reduced-motion' | 'cooldown';
}

export interface AmolHapticsApi {
  select: (options?: { ignoreCooldown?: boolean; haptics?: boolean; sound?: boolean }) => AmolHapticsFeedbackResult;
  toggle: (options?: { ignoreCooldown?: boolean; haptics?: boolean; sound?: boolean }) => AmolHapticsFeedbackResult;
  star: (rating: number, options?: { ignoreCooldown?: boolean; haptics?: boolean; sound?: boolean }) => AmolHapticsFeedbackResult;
  success: (options?: { ignoreCooldown?: boolean; haptics?: boolean; sound?: boolean }) => AmolHapticsFeedbackResult;
  isSoundEnabled: () => boolean;
  setSoundEnabled: (enabled: boolean) => boolean;
  toggleSound: () => boolean;
  syncToggleButtons: () => void;
  preloadSounds: () => Promise<unknown>;
  isReducedMotion: () => boolean;
  isHapticsSupported: () => boolean;
}

declare global {
  interface Window {
    AmolHaptics?: AmolHapticsApi;
  }
}

export {};
