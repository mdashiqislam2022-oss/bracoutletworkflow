import type { FontChoice, FontSetting, FontSizeChoice, FontTarget, PandaPart, PandaSoundChoice, SoundChoice, SoundKey, SwipeSoundChoice, UserPreferences } from '../types';
import { isUserSection } from '../utils/sectionAccess';

/** Persisted user site preferences (Preferences section).
 *  Stored in localStorage so theme/language/sounds/etc. survive refresh
 *  and re-login on this browser. Sound helpers read the same store. */

export const PREFERENCES_STORAGE_KEY = 'outlet_user_preferences';

const defaultSound = () => ({ enabled: true, choice: 'default' as SoundChoice });

/** Whole sections/special areas plus the specific parts inside them
 *  (dotted ids) whose font can be customized separately. */
export const FONT_TARGETS: FontTarget[] = [
  'dashboard', 'cheque_cards', 'courier_section', 'note_rule', 'profile', 'settings', 'sidebar', 'profileName',
  'dashboard.hero', 'dashboard.heroKpi', 'dashboard.calendar', 'dashboard.bankCards',
  'dashboard.charts', 'dashboard.loan', 'dashboard.kpiCards', 'dashboard.previews',
  'cheque_cards.header', 'cheque_cards.list', 'courier_section.header', 'courier_section.stats',
  'courier_section.list', 'note_rule.hero', 'note_rule.toolbar', 'note_rule.notes',
  'profile.hero', 'profile.quick', 'profile.form', 'profile.social',
  'profile.leave', 'settings.hero', 'settings.cards', 'sidebar.menu',
  'sidebar.bottom', 'profileName.subtitle',
];
/** Dotted ids = one specific part inside a section. */
export const FONT_SUB_TARGETS: FontTarget[] = FONT_TARGETS.filter((t) => t.includes('.'));
export const fontAreaSlug = (target: FontTarget): string => target.replace(/[._]/g, '-');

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
  fontSettings: Object.fromEntries(FONT_TARGETS.map((t) => [t, { choice: 'default', size: 'medium' }])) as Record<FontTarget, FontSetting>,
};

export const PANDA_PARTS: PandaPart[] = ['head', 'ears', 'cheek', 'belly', 'armL', 'armR', 'footL', 'footR'];
export const PANDA_SOUND_CHOICES: PandaSoundChoice[] = ['default', 'squeak', 'eep', 'giggle', 'boing', 'bubble', 'purr', 'chirp', 'mew', 'hiccup', 'snore', 'yawn', 'nom', 'trill', 'surprise', 'tickle', 'bounce', 'sneeze', 'kiss', 'pawtap'];

export const SWIPE_SOUND_CHOICES: SwipeSoundChoice[] = ['default', 'silk', 'velvet', 'paper', 'plastic', 'breeze', 'wind', 'swift', 'slow', 'double', 'reverse', 'feather', 'glass', 'satin', 'deep', 'flick', 'flip', 'shuffle', 'premium', 'magic'];
const LEGACY_FONT_FAMILIES: Record<string, string> = {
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
const LEGACY_FONT_NAMES: Record<string, string> = {
  jakarta: 'Plus Jakarta Sans', manrope: 'Manrope', sora: 'Sora', poppins: 'Poppins',
  inter: 'Inter', dmSans: 'DM Sans', workSans: 'Work Sans', nunito: 'Nunito Sans',
  lora: 'Lora', hindSiliguri: 'Hind Siliguri', notoBengali: 'Noto Sans Bengali', balooDa: 'Baloo Da 2',
};
export type FontCategoryId = 'sans' | 'serif' | 'italic' | 'display';
export interface FontCatalogEntry { id: string; name: string; family: string; italic?: boolean; weights?: string; }
export interface FontCategory { id: FontCategoryId; en: string; bn: string; fonts: FontCatalogEntry[]; }
/** Popular font styles, 30 per category (Preferences → Font Settings).
 *  Fonts are lazy-loaded from Google Fonts only when previewed/applied,
 *  so the catalog costs nothing until a style is actually chosen. */
export const FONT_CATEGORIES: FontCategory[] = [
  { id: 'sans', en: 'Sans-Serif', bn: 'স্যান্স-সেরিফ', fonts: [
    { id: 'sans-plus-jakarta-sans', name: 'Plus Jakarta Sans', family: 'Plus Jakarta Sans' },
    { id: 'sans-manrope', name: 'Manrope', family: 'Manrope' },
    { id: 'sans-sora', name: 'Sora', family: 'Sora' },
    { id: 'sans-poppins', name: 'Poppins', family: 'Poppins' },
    { id: 'sans-inter', name: 'Inter', family: 'Inter' },
    { id: 'sans-dm-sans', name: 'DM Sans', family: 'DM Sans' },
    { id: 'sans-work-sans', name: 'Work Sans', family: 'Work Sans' },
    { id: 'sans-nunito-sans', name: 'Nunito Sans', family: 'Nunito Sans' },
    { id: 'sans-roboto', name: 'Roboto', family: 'Roboto' },
    { id: 'sans-open-sans', name: 'Open Sans', family: 'Open Sans' },
    { id: 'sans-lato', name: 'Lato', family: 'Lato' },
    { id: 'sans-montserrat', name: 'Montserrat', family: 'Montserrat' },
    { id: 'sans-raleway', name: 'Raleway', family: 'Raleway' },
    { id: 'sans-oswald', name: 'Oswald', family: 'Oswald' },
    { id: 'sans-source-sans-3', name: 'Source Sans 3', family: 'Source Sans 3' },
    { id: 'sans-noto-sans', name: 'Noto Sans', family: 'Noto Sans' },
    { id: 'sans-ubuntu', name: 'Ubuntu', family: 'Ubuntu' },
    { id: 'sans-rubik', name: 'Rubik', family: 'Rubik' },
    { id: 'sans-barlow', name: 'Barlow', family: 'Barlow' },
    { id: 'sans-mulish', name: 'Mulish', family: 'Mulish' },
    { id: 'sans-karla', name: 'Karla', family: 'Karla' },
    { id: 'sans-heebo', name: 'Heebo', family: 'Heebo' },
    { id: 'sans-public-sans', name: 'Public Sans', family: 'Public Sans' },
    { id: 'sans-figtree', name: 'Figtree', family: 'Figtree' },
    { id: 'sans-outfit', name: 'Outfit', family: 'Outfit' },
    { id: 'sans-lexend', name: 'Lexend', family: 'Lexend' },
    { id: 'sans-cabin', name: 'Cabin', family: 'Cabin' },
    { id: 'sans-hind', name: 'Hind', family: 'Hind' },
    { id: 'sans-hind-siliguri', name: 'Hind Siliguri', family: 'Hind Siliguri' },
    { id: 'sans-noto-sans-bengali', name: 'Noto Sans Bengali', family: 'Noto Sans Bengali' },
  ] },
  { id: 'serif', en: 'Serif', bn: 'সেরিফ', fonts: [
    { id: 'serif-lora', name: 'Lora', family: 'Lora' },
    { id: 'serif-playfair-display', name: 'Playfair Display', family: 'Playfair Display' },
    { id: 'serif-merriweather', name: 'Merriweather', family: 'Merriweather' },
    { id: 'serif-pt-serif', name: 'PT Serif', family: 'PT Serif' },
    { id: 'serif-noto-serif', name: 'Noto Serif', family: 'Noto Serif' },
    { id: 'serif-source-serif-4', name: 'Source Serif 4', family: 'Source Serif 4' },
    { id: 'serif-crimson-pro', name: 'Crimson Pro', family: 'Crimson Pro' },
    { id: 'serif-eb-garamond', name: 'EB Garamond', family: 'EB Garamond' },
    { id: 'serif-libre-baskerville', name: 'Libre Baskerville', family: 'Libre Baskerville' },
    { id: 'serif-bitter', name: 'Bitter', family: 'Bitter' },
    { id: 'serif-arvo', name: 'Arvo', family: 'Arvo' },
    { id: 'serif-zilla-slab', name: 'Zilla Slab', family: 'Zilla Slab' },
    { id: 'serif-roboto-slab', name: 'Roboto Slab', family: 'Roboto Slab' },
    { id: 'serif-josefin-slab', name: 'Josefin Slab', family: 'Josefin Slab' },
    { id: 'serif-cormorant-garamond', name: 'Cormorant Garamond', family: 'Cormorant Garamond' },
    { id: 'serif-spectral', name: 'Spectral', family: 'Spectral' },
    { id: 'serif-newsreader', name: 'Newsreader', family: 'Newsreader' },
    { id: 'serif-fraunces', name: 'Fraunces', family: 'Fraunces' },
    { id: 'serif-dm-serif-display', name: 'DM Serif Display', family: 'DM Serif Display', weights: '400' },
    { id: 'serif-dm-serif-text', name: 'DM Serif Text', family: 'DM Serif Text', weights: '400' },
    { id: 'serif-tiro-bangla', name: 'Tiro Bangla', family: 'Tiro Bangla', weights: '400' },
    { id: 'serif-noto-serif-bengali', name: 'Noto Serif Bengali', family: 'Noto Serif Bengali' },
    { id: 'serif-gelasio', name: 'Gelasio', family: 'Gelasio' },
    { id: 'serif-domine', name: 'Domine', family: 'Domine' },
    { id: 'serif-vollkorn', name: 'Vollkorn', family: 'Vollkorn' },
    { id: 'serif-cardo', name: 'Cardo', family: 'Cardo' },
    { id: 'serif-alice', name: 'Alice', family: 'Alice', weights: '400' },
    { id: 'serif-cinzel', name: 'Cinzel', family: 'Cinzel' },
    { id: 'serif-marcellus', name: 'Marcellus', family: 'Marcellus', weights: '400' },
    { id: 'serif-prata', name: 'Prata', family: 'Prata', weights: '400' },
  ] },
  { id: 'italic', en: 'Italic', bn: 'ইটালিক', fonts: [
    { id: 'italic-lora', name: 'Lora Italic', family: 'Lora', italic: true },
    { id: 'italic-playfair-display', name: 'Playfair Display Italic', family: 'Playfair Display', italic: true },
    { id: 'italic-merriweather', name: 'Merriweather Italic', family: 'Merriweather', italic: true },
    { id: 'italic-pt-serif', name: 'PT Serif Italic', family: 'PT Serif', italic: true },
    { id: 'italic-crimson-pro', name: 'Crimson Pro Italic', family: 'Crimson Pro', italic: true },
    { id: 'italic-eb-garamond', name: 'EB Garamond Italic', family: 'EB Garamond', italic: true },
    { id: 'italic-libre-baskerville', name: 'Libre Baskerville Italic', family: 'Libre Baskerville', italic: true },
    { id: 'italic-bitter', name: 'Bitter Italic', family: 'Bitter', italic: true },
    { id: 'italic-spectral', name: 'Spectral Italic', family: 'Spectral', italic: true },
    { id: 'italic-newsreader', name: 'Newsreader Italic', family: 'Newsreader', italic: true },
    { id: 'italic-fraunces', name: 'Fraunces Italic', family: 'Fraunces', italic: true },
    { id: 'italic-cormorant-garamond', name: 'Cormorant Garamond Italic', family: 'Cormorant Garamond', italic: true },
    { id: 'italic-roboto', name: 'Roboto Italic', family: 'Roboto', italic: true },
    { id: 'italic-open-sans', name: 'Open Sans Italic', family: 'Open Sans', italic: true },
    { id: 'italic-lato', name: 'Lato Italic', family: 'Lato', italic: true },
    { id: 'italic-montserrat', name: 'Montserrat Italic', family: 'Montserrat', italic: true },
    { id: 'italic-raleway', name: 'Raleway Italic', family: 'Raleway', italic: true },
    { id: 'italic-inter', name: 'Inter Italic', family: 'Inter', italic: true },
    { id: 'italic-poppins', name: 'Poppins Italic', family: 'Poppins', italic: true },
    { id: 'italic-work-sans', name: 'Work Sans Italic', family: 'Work Sans', italic: true },
    { id: 'italic-dm-sans', name: 'DM Sans Italic', family: 'DM Sans', italic: true },
    { id: 'italic-nunito-sans', name: 'Nunito Sans Italic', family: 'Nunito Sans', italic: true },
    { id: 'italic-source-sans-3', name: 'Source Sans 3 Italic', family: 'Source Sans 3', italic: true },
    { id: 'italic-noto-sans', name: 'Noto Sans Italic', family: 'Noto Sans', italic: true },
    { id: 'italic-ubuntu', name: 'Ubuntu Italic', family: 'Ubuntu', italic: true },
    { id: 'italic-rubik', name: 'Rubik Italic', family: 'Rubik', italic: true },
    { id: 'italic-barlow', name: 'Barlow Italic', family: 'Barlow', italic: true },
    { id: 'italic-mulish', name: 'Mulish Italic', family: 'Mulish', italic: true },
    { id: 'italic-karla', name: 'Karla Italic', family: 'Karla', italic: true },
    { id: 'italic-heebo', name: 'Heebo Italic', family: 'Heebo', italic: true },
  ] },
  { id: 'display', en: 'Display & Handwriting', bn: 'ডিসপ্লে ও হাতের লেখা', fonts: [
    { id: 'display-baloo-da-2', name: 'Baloo Da 2', family: 'Baloo Da 2' },
    { id: 'display-pacifico', name: 'Pacifico', family: 'Pacifico', weights: '400' },
    { id: 'display-dancing-script', name: 'Dancing Script', family: 'Dancing Script' },
    { id: 'display-great-vibes', name: 'Great Vibes', family: 'Great Vibes', weights: '400' },
    { id: 'display-satisfy', name: 'Satisfy', family: 'Satisfy', weights: '400' },
    { id: 'display-caveat', name: 'Caveat', family: 'Caveat' },
    { id: 'display-shadows-into-light', name: 'Shadows Into Light', family: 'Shadows Into Light', weights: '400' },
    { id: 'display-amatic-sc', name: 'Amatic SC', family: 'Amatic SC' },
    { id: 'display-bebas-neue', name: 'Bebas Neue', family: 'Bebas Neue', weights: '400' },
    { id: 'display-anton', name: 'Anton', family: 'Anton', weights: '400' },
    { id: 'display-archivo-black', name: 'Archivo Black', family: 'Archivo Black', weights: '400' },
    { id: 'display-alfa-slab-one', name: 'Alfa Slab One', family: 'Alfa Slab One', weights: '400' },
    { id: 'display-righteous', name: 'Righteous', family: 'Righteous' },
    { id: 'display-fredoka', name: 'Fredoka', family: 'Fredoka' },
    { id: 'display-comfortaa', name: 'Comfortaa', family: 'Comfortaa' },
    { id: 'display-quicksand', name: 'Quicksand', family: 'Quicksand' },
    { id: 'display-josefin-sans', name: 'Josefin Sans', family: 'Josefin Sans' },
    { id: 'display-exo-2', name: 'Exo 2', family: 'Exo 2' },
    { id: 'display-orbitron', name: 'Orbitron', family: 'Orbitron' },
    { id: 'display-audiowide', name: 'Audiowide', family: 'Audiowide', weights: '400' },
    { id: 'display-lobster', name: 'Lobster', family: 'Lobster', weights: '400' },
    { id: 'display-permanent-marker', name: 'Permanent Marker', family: 'Permanent Marker', weights: '400' },
    { id: 'display-indie-flower', name: 'Indie Flower', family: 'Indie Flower', weights: '400' },
    { id: 'display-kalam', name: 'Kalam', family: 'Kalam' },
    { id: 'display-patrick-hand', name: 'Patrick Hand', family: 'Patrick Hand', weights: '400' },
    { id: 'display-courgette', name: 'Courgette', family: 'Courgette', weights: '400' },
    { id: 'display-cookie', name: 'Cookie', family: 'Cookie', weights: '400' },
    { id: 'display-sacramento', name: 'Sacramento', family: 'Sacramento', weights: '400' },
    { id: 'display-parisienne', name: 'Parisienne', family: 'Parisienne', weights: '400' },
    { id: 'display-pinyon-script', name: 'Pinyon Script', family: 'Pinyon Script', weights: '400' },
  ] },
];
export const FONT_CATALOG: FontCatalogEntry[] = FONT_CATEGORIES.flatMap((c) => c.fonts);
export const fontCatalogEntry = (choice?: FontChoice): FontCatalogEntry | undefined =>
  FONT_CATALOG.find((f) => f.id === choice);
export const fontCategoryOf = (choice?: FontChoice): FontCategoryId =>
  FONT_CATEGORIES.find((c) => c.fonts.some((f) => f.id === choice))?.id || 'sans';
export const fontNameFor = (choice?: FontChoice): string =>
  !choice || choice === 'default' ? 'Default' : fontCatalogEntry(choice)?.name || LEGACY_FONT_NAMES[choice] || 'Default';

const loadedFontIds = new Set<string>();
/** Lazy-load one catalog font from Google Fonts (preview/apply only). */
export function ensureFontLoaded(choice?: FontChoice): void {
  const entry = fontCatalogEntry(choice);
  if (!entry || typeof document === 'undefined' || loadedFontIds.has(entry.id)) return;
  loadedFontIds.add(entry.id);
  const family = entry.family.replace(/ /g, '+');
  const spec = entry.italic
    ? `family=${family}:ital,wght@1,400`
    : `family=${family}:wght@${entry.weights || '400;600;700'}`;
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = `https://fonts.googleapis.com/css2?${spec}&display=swap`;
  document.head.appendChild(link);
}
/** True when the chosen style is an italic face. */
export const fontStyleFor = (choice?: FontChoice): 'italic' | undefined =>
  fontCatalogEntry(choice)?.italic ? 'italic' : undefined;
export const FONT_CHOICES: FontChoice[] = ['default', ...Object.keys(LEGACY_FONT_FAMILIES), ...FONT_CATALOG.map((f) => f.id)];
/** CSS font-family for a choice ('' = site default). Bangla always falls
 *  back to Hind Siliguri so Bangla text renders cleanly in every style. */
export const fontFamilyFor = (choice?: FontChoice): string => {
  if (!choice || choice === 'default') return '';
  if (LEGACY_FONT_FAMILIES[choice]) return LEGACY_FONT_FAMILIES[choice];
  const entry = fontCatalogEntry(choice);
  if (!entry) return '';
  ensureFontLoaded(choice);
  const generic = fontCategoryOf(choice) === 'serif' ? 'serif' : 'sans-serif';
  return `'${entry.family}', 'Hind Siliguri', ${generic}`;
};
/** Gentle scale for a font-size choice (applied as zoom on the scoped area). */
export const fontZoomFor = (size?: FontSizeChoice): number => (size === 'small' ? 0.94 : size === 'large' ? 1.07 : 1);
export const defaultFontSetting = (): FontSetting => ({ choice: 'default', size: 'medium' });
/** Props to scope a chosen font/size to one area only. */
export function fontScope(setting?: FontSetting): { className: string; style: Record<string, string | number> } {
  const family = fontFamilyFor(setting?.choice);
  const zoom = fontZoomFor(setting?.size);
  const fontStyle = fontStyleFor(setting?.choice);
  return {
    className: family ? 'pref-font-scope' : '',
    style: {
      ...(family ? { '--pref-font-family': family } : {}),
      ...(fontStyle ? { fontStyle } : {}),
      ...(zoom !== 1 ? { zoom } : {}),
    },
  };
}

/** Classes + CSS vars that scope each customized sub-area font to its
 *  [data-font-area] block only (applied on the app canvas in App.tsx).
 *  A sub-area choice overrides the whole-section font for that part;
 *  size-only changes keep the section font and just scale the part. */
export function fontAreaScope(settings?: Partial<Record<FontTarget, FontSetting>>): { className: string; style: Record<string, string | number> } {
  const classes: string[] = [];
  const style: Record<string, string | number> = {};
  for (const target of FONT_SUB_TARGETS) {
    const setting = settings?.[target];
    if (!setting) continue;
    const slug = fontAreaSlug(target);
    const family = fontFamilyFor(setting.choice);
    if (family) {
      classes.push(`ffa-${slug}`);
      style[`--ffa-${slug}`] = family;
      style[`--ffs-${slug}`] = fontStyleFor(setting.choice) || 'normal';
    }
    const zoom = fontZoomFor(setting.size);
    if (zoom !== 1) {
      classes.push(`ffz-${slug}`);
      style[`--ffz-${slug}`] = zoom;
    }
  }
  return { className: classes.join(' '), style };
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
      theme: (parsed.theme as any) === 'sapphire' ? 'wooden' : (['dark', 'glass', 'wooden'] as const).includes(parsed.theme as any) ? parsed.theme as UserPreferences['theme'] : 'light',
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
