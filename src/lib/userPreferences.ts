import type { UserPreferences } from '../types';
import { isUserSection } from '../utils/sectionAccess';

/** Persisted user site preferences (Preferences section).
 *  Stored in localStorage so theme/language/sounds/etc. survive refresh
 *  and re-login on this browser. Sound helpers read the same store. */

export const PREFERENCES_STORAGE_KEY = 'outlet_user_preferences';

export const defaultUserPreferences: UserPreferences = {
  theme: 'light',
  language: 'en',
  emailNotifications: true,
  smsAlerts: true,
  soundEffects: true,
  compactView: false,
  notificationSound: true,
  toastPopups: true,
  pandaEnabled: true,
  pandaSpeech: true,
  cardAutoRotate: true,
  animationsEnabled: true,
  defaultSection: 'dashboard',
  dailyReminder: true,
};

export function loadUserPreferences(): UserPreferences {
  try {
    const raw = localStorage.getItem(PREFERENCES_STORAGE_KEY);
    if (!raw) return { ...defaultUserPreferences };
    const parsed = JSON.parse(raw) as Partial<UserPreferences>;
    return {
      ...defaultUserPreferences,
      ...parsed,
      theme: parsed.theme === 'dark' ? 'dark' : 'light',
      language: parsed.language === 'bn' ? 'bn' : 'en',
      defaultSection: typeof parsed.defaultSection === 'string' && isUserSection(parsed.defaultSection) ? parsed.defaultSection : 'dashboard',
    };
  } catch {
    return { ...defaultUserPreferences };
  }
}

export function saveUserPreferences(prefs: UserPreferences): void {
  try {
    localStorage.setItem(PREFERENCES_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // storage unavailable (private mode) — preferences still apply this session
  }
}

/** Read one boolean preference straight from storage (for sound helpers). */
export function isPreferenceEnabled(key: 'soundEffects' | 'notificationSound'): boolean {
  try {
    const raw = localStorage.getItem(PREFERENCES_STORAGE_KEY);
    if (!raw) return true;
    const parsed = JSON.parse(raw) as Partial<UserPreferences>;
    return parsed[key] !== false;
  } catch {
    return true;
  }
}
