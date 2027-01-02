import type { FontChoice, FontSetting, FontSizeChoice, FontTarget, PandaPart, PandaSoundChoice, SoundChoice, SoundKey, SwipeSoundChoice, UserPreferences } from '../types';
import { isUserSection } from '../utils/sectionAccess';

/** Persisted user site preferences (Preferences section).
 *  Stored in localStorage so theme/language/sounds/etc. survive refresh
 *  and re-login on this browser. Sound helpers read the same store. */

export const PREFERENCES_STORAGE_KEY = 'outlet_user_preferences';

const defaultSound = () => ({ enabled: true, choice: 'default' as SoundChoice });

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
  sessionTimeoutMinutes: 0,
  sidebarDefault: 'expanded',
  autoRefreshMinutes: 0,
  hideMobileMiddle: false,
  workReminder: true,
  prayerNotification: true,
  pandaIntervalSeconds: 30,
  welcomeMessage: true,
  toastDurationSeconds: 4,
  officeEndTime: '17:00',
  sundayCourierReminder: true,
  sounds: {
    login: defaultSound(),
    toast: defaultSound(),
    notification: defaultSound(),
    cardSwipe: defaultSound(),
    panda: defaultSound(),
  },
  pandaPartSounds: {
    head: 'default', ears: 'default', cheek: 'default', belly: 'default',
    armL: 'default', armR: 'default', footL: 'default', footR: 'default',
  },
  cardSwipeSound: 'default',
  courierPendingWarningDays: 6,
  fontSettings: {
    dashboard: { choice: 'default', size: 'medium' },
    cheque_cards: { choice: 'default', size: 'medium' },
    courier_section: { choice: 'default', size: 'medium' },
    note_rule: { choice: 'default', size: 'medium' },
    profile: { choice: 'default', size: 'medium' },
    settings: { choice: 'default', size: 'medium' },
    sidebar: { choice: 'default', size: 'medium' },
    profileName: { choice: 'default', size: 'medium' },
  },
};

export const PANDA_PARTS: PandaPart[] = ['head', 'ears', 'cheek', 'belly', 'armL', 'armR', 'footL', 'footR'];
export const PANDA_SOUND_CHOICES: PandaSoundChoice[] = ['default', 'squeak', 'eep', 'giggle', 'boing', 'bubble', 'purr', 'chirp', 'mew', 'hiccup', 'snore', 'yawn', 'nom', 'trill', 'surprise', 'tickle', 'bounce', 'sneeze', 'kiss', 'pawtap'];

export const SWIPE_SOUND_CHOICES: SwipeSoundChoice[] = ['default', 'silk', 'velvet', 'paper', 'plastic', 'breeze', 'wind', 'swift', 'slow', 'double', 'reverse', 'feather', 'glass', 'satin', 'deep', 'flick', 'flip', 'shuffle', 'premium', 'magic'];
export const FONT_TARGETS: FontTarget[] = ['dashboard', 'cheque_cards', 'courier_section', 'note_rule', 'profile', 'settings', 'sidebar', 'profileName'];
export const FONT_CHOICES: FontChoice[] = ['default', 'jakarta', 'manrope', 'sora', 'poppins', 'inter', 'dmSans', 'workSans', 'nunito', 'lora', 'hindSiliguri', 'notoBengali', 'balooDa'];
const FONT_FAMILIES: Record<FontChoice, string> = {
  default: '',
  jakarta: "'Plus Jakarta Sans', 'Hind Siliguri', sans-serif",
  manrope: "'Manrope', 'Hind Siliguri', sans-serif",
  sora: "'Sora', 'Hind Siliguri', sans-serif",
  poppins: "'Poppins', 'Hind Siliguri', sans-serif",
  inter: "'Inter', 'Hind Siliguri', sans-serif",
  dmSans: "'DM Sans', 'Hind Siliguri', sans-serif",
  workSans: "'Work Sans', 'Hind Siliguri', sans-serif",
  nunito: "'Nunito Sans', 'Hind Siliguri', sans-serif",
  lora: "'Lora', 'Hind Siliguri', serif",
  hindSiliguri: "'Hind Siliguri', sans-serif",
  notoBengali: "'Noto Sans Bengali', sans-serif",
  balooDa: "'Baloo Da 2', 'Hind Siliguri', sans-serif",
};
/** CSS font-family for a choice ('' = site default). */
export const fontFamilyFor = (choice?: FontChoice): string => FONT_FAMILIES[choice || 'default'] || '';
/** Gentle scale for a font-size choice (applied as zoom on the scoped area). */
export const fontZoomFor = (size?: FontSizeChoice): number => (size === 'small' ? 0.94 : size === 'large' ? 1.07 : 1);
export const defaultFontSetting = (): FontSetting => ({ choice: 'default', size: 'medium' });
/** Props to scope a chosen font/size to one area only. */
export function fontScope(setting?: FontSetting): { className: string; style: Record<string, string | number> } {
  const family = fontFamilyFor(setting?.choice);
  const zoom = fontZoomFor(setting?.size);
  return {
    className: family ? 'pref-font-scope' : '',
    style: {
      ...(family ? { '--pref-font-family': family } : {}),
      ...(zoom !== 1 ? { zoom } : {}),
    },
  };
}

const SOUND_KEYS: SoundKey[] = ['login', 'toast', 'notification', 'cardSwipe', 'panda'];
const SOUND_CHOICES: SoundChoice[] = ['default', 'chime', 'bell', 'pop', 'soft', 'whoosh', 'sunrise', 'crystal', 'harp', 'piano', 'marimba', 'sparkle', 'ocean', 'forest', 'royal', 'dream', 'morning', 'golden', 'silver', 'welcome'];
const oneOf = (value: unknown, allowed: number[], fallback: number) =>
  typeof value === 'number' && allowed.includes(value) ? value : fallback;

export function loadUserPreferences(): UserPreferences {
  try {
    const raw = localStorage.getItem(PREFERENCES_STORAGE_KEY);
    if (!raw) return { ...defaultUserPreferences, sounds: { ...defaultUserPreferences.sounds }, pandaPartSounds: { ...defaultUserPreferences.pandaPartSounds }, fontSettings: { ...defaultUserPreferences.fontSettings } };
    const parsed = JSON.parse(raw) as Partial<UserPreferences>;
    const sounds = { ...defaultUserPreferences.sounds };
    for (const key of SOUND_KEYS) {
      const saved = (parsed.sounds as any)?.[key];
      if (saved && typeof saved === 'object') {
        sounds[key] = {
          enabled: saved.enabled !== false,
          choice: SOUND_CHOICES.includes(saved.choice) ? saved.choice : 'default',
        };
      }
    }
    return {
      ...defaultUserPreferences,
      ...parsed,
      theme: parsed.theme === 'dark' ? 'dark' : 'light',
      language: parsed.language === 'bn' ? 'bn' : 'en',
      defaultSection: typeof parsed.defaultSection === 'string' && isUserSection(parsed.defaultSection) ? parsed.defaultSection : 'dashboard',
      sessionTimeoutMinutes: oneOf(parsed.sessionTimeoutMinutes, [0, 15, 30, 60, 120], 0),
      sidebarDefault: parsed.sidebarDefault === 'collapsed' ? 'collapsed' : 'expanded',
      autoRefreshMinutes: oneOf(parsed.autoRefreshMinutes, [0, 1, 5, 10, 15], 0),
      pandaIntervalSeconds: oneOf(parsed.pandaIntervalSeconds, [30, 60, 120], 30),
      toastDurationSeconds: oneOf(parsed.toastDurationSeconds, [2, 4, 6, 8], 4),
      officeEndTime: typeof parsed.officeEndTime === 'string' && /^\d{2}:\d{2}$/.test(parsed.officeEndTime) ? parsed.officeEndTime : '17:00',
      courierPendingWarningDays: oneOf(parsed.courierPendingWarningDays, [3, 5, 6, 7], 6),
      fontSettings: Object.fromEntries(FONT_TARGETS.map((target) => {
        const saved = (parsed.fontSettings as any)?.[target];
        return [target, {
          choice: FONT_CHOICES.includes(saved?.choice) ? saved.choice : 'default',
          size: ['small', 'medium', 'large'].includes(saved?.size) ? saved.size : 'medium',
        }];
      })) as Record<FontTarget, FontSetting>,
      sounds,
      cardSwipeSound: SWIPE_SOUND_CHOICES.includes((parsed as any).cardSwipeSound) ? (parsed as any).cardSwipeSound : 'default',
      pandaPartSounds: Object.fromEntries(PANDA_PARTS.map((part) => {
        const saved = (parsed.pandaPartSounds as any)?.[part];
        return [part, PANDA_SOUND_CHOICES.includes(saved) ? saved : 'default'];
      })) as Record<PandaPart, PandaSoundChoice>,
    };
  } catch {
    return { ...defaultUserPreferences, sounds: { ...defaultUserPreferences.sounds }, pandaPartSounds: { ...defaultUserPreferences.pandaPartSounds }, fontSettings: { ...defaultUserPreferences.fontSettings } };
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

/** Office end as minutes from midnight (default 5:00 PM). */
export function officeEndMinutes(prefs: Pick<UserPreferences, 'officeEndTime'>): number {
  const match = /^(\d{2}):(\d{2})$/.exec(prefs.officeEndTime || '');
  if (!match) return 17 * 60;
  return Number(match[1]) * 60 + Number(match[2]);
}

/** Hide the middle of a mobile number in lists: 01712•••678. */
export function maskMobileMiddle(mobile: string, hide: boolean): string {
  if (!hide || !mobile) return mobile;
  const digits = mobile.replace(/\D/g, '');
  if (digits.length < 7) return mobile;
  return `${digits.slice(0, 5)}•••${digits.slice(-3)}`;
}
