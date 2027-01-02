import React, { useEffect, useRef, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { defaultUserPreferences, ensureFontLoaded, fontCategoryOf, fontFamilyFor, fontNameFor, fontStyleFor, FONT_CATEGORIES, type FontCategoryId } from '../../lib/userPreferences';
import type { FontChoice, FontSizeChoice, FontTarget, PandaPart, PandaSoundChoice, SoundChoice, SoundKey, SwipeSoundChoice } from '../../types';
import { playSoundPreset } from '../../lib/soundEngine';
import { playLoginSuccessSound } from '../../lib/loginSound';
import { playToastSound } from '../../lib/toastSound';
import { playNotificationSound } from '../../lib/courierAlerts';
import { previewCardSwipeSound } from '../../lib/cardSwipeSound';
import { playPandaSound, previewPandaSound } from '../../lib/pandaSound';
import {
  Settings, ShieldAlert, Globe, Bell, Volume2, Smartphone, Sun, Moon,
  Palette, Sparkles, LayoutDashboard, RotateCcw, Check, MessageSquare,
  AlarmClock, Mail, Layers, PawPrint, Home, ChevronDown, Lock,
  CreditCard, Landmark, Calculator, ArrowRightLeft, HandCoins, Truck,
  StickyNote, UserCircle, ShieldCheck, KeyRound, Timer, PanelLeft,
  EyeOff, RefreshCw, Trees, Briefcase, Play, Music, Clock3, Type, PanelLeftClose, MousePointerClick, MapPin, Search, X, CornerDownLeft,
} from 'lucide-react';

const Toggle: React.FC<{ checked: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }> = ({ checked, onChange, label, disabled }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label}
    disabled={disabled}
    onClick={() => onChange(!checked)}
    className={`relative h-7 w-12 shrink-0 rounded-full transition-colors duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-400 ${disabled ? 'cursor-not-allowed opacity-40' : 'cursor-pointer'} ${checked ? 'bg-gradient-to-r from-[#0B5E52] to-[#0F766E] shadow-md shadow-teal-900/20' : 'bg-slate-300 dark:bg-slate-600'}`}
  >
    <span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all duration-300 ${checked ? 'left-6' : 'left-1'}`} />
  </button>
);


// Row/Section MUST live at module level: defining them inside the view
// created a new component type on every render, so each preference change
// remounted the whole settings list, collapsed its height for a frame and
// the browser clamped the scroll position back to the top of the page.
const Row: React.FC<{
  icon: React.ReactNode; tint: string; title: string; desc: string;
  isDark: boolean; children: React.ReactNode; className?: string; anchor?: string;
}> = ({ icon, tint, title, desc, isDark, children, className, anchor }) => (
  <div id={anchor ? `pref-${anchor}` : undefined} data-pref-anchor={anchor} className={`flex scroll-mt-[196px] items-center justify-between gap-4 rounded-2xl px-3 py-3 transition-all duration-500 ${className || ''} ${isDark ? 'hover:bg-white/[0.03]' : 'hover:bg-[#F4FAF8]'}`}>
    <div className="flex min-w-0 items-center gap-3">
      <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white shadow-md ${tint}`}>{icon}</div>
      <div className="min-w-0">
        <h4 className="text-[13px] font-bold leading-tight">{title}</h4>
        <p className={`mt-0.5 text-[11px] leading-snug ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{desc}</p>
      </div>
    </div>
    {children}
  </div>
);

const Section: React.FC<{ icon: React.ReactNode; title: string; desc: string; isDark: boolean; children: React.ReactNode; anchor?: string }> = ({ icon, title, desc, isDark, children, anchor }) => (
  <section id={anchor ? `pref-${anchor}` : undefined} data-pref-anchor={anchor} data-font-area="settings-cards" className={`scroll-mt-[196px] rounded-[24px] border p-4 shadow-sm transition-all duration-500 sm:p-5 ${isDark ? 'bg-[#14261F] border-[#1E3A37] text-white' : 'bg-white border-[#E3EFEA] text-slate-900'}`}>
    <div className="mb-2 flex items-center gap-3 px-1">
      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#0E4A45] to-[#0F766E] text-white shadow-md shadow-teal-900/20">{icon}</div>
      <div>
        <h3 className="text-sm font-extrabold leading-tight">{title}</h3>
        <p className={`text-[11px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{desc}</p>
      </div>
    </div>
    <div className={`divide-y ${isDark ? 'divide-white/5' : 'divide-[#EEF4F1]'}`}>{children}</div>
  </section>
);


const ChoicePills: React.FC<{
  options: Array<{ value: string; label: string }>;
  value: string;
  onChange: (v: string) => void;
  isDark: boolean;
  label: string;
  disabled?: boolean;
}> = ({ options, value, onChange, isDark, label, disabled }) => (
  <div role="group" aria-label={label} className={`flex shrink-0 flex-wrap justify-end gap-1 rounded-full border p-1 ${isDark ? 'border-white/10 bg-white/5' : 'border-[#DDE7E2] bg-[#F4FAF8]'}`}>
    {options.map((opt) => (
      <button
        key={opt.value}
        type="button"
        aria-pressed={value === opt.value}
        disabled={disabled}
        onClick={() => onChange(opt.value)}
        className={`whitespace-nowrap rounded-full px-3 py-1.5 text-[11px] font-extrabold transition-all ${disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'} ${value === opt.value ? 'bg-gradient-to-r from-[#0B5E52] to-[#0F766E] text-white shadow' : isDark ? 'text-slate-400 hover:text-white' : 'text-slate-500 hover:text-slate-900'}`}
      >
        {opt.label}
      </button>
    ))}
  </div>
);

const SOUND_CHOICE_LABELS: Array<{ value: SoundChoice; en: string; bn: string }> = [
  { value: 'default', en: 'Default', bn: 'ডিফল্ট' },
  { value: 'chime', en: 'Chime', bn: 'চাইম' },
  { value: 'bell', en: 'Bell', bn: 'ঘণ্টা' },
  { value: 'pop', en: 'Pop', bn: 'পপ' },
  { value: 'soft', en: 'Soft', bn: 'নরম' },
  { value: 'whoosh', en: 'Whoosh', bn: 'হুশ' },
  { value: 'sunrise', en: 'Sunrise Welcome', bn: 'সূর্যোদয় স্বাগতম' },
  { value: 'crystal', en: 'Crystal', bn: 'ক্রিস্টাল' },
  { value: 'harp', en: 'Harp', bn: 'হার্প' },
  { value: 'piano', en: 'Piano Welcome', bn: 'পিয়ানো স্বাগতম' },
  { value: 'marimba', en: 'Marimba', bn: 'মারিম্বা' },
  { value: 'sparkle', en: 'Sparkle', bn: 'ঝিলমিল' },
  { value: 'ocean', en: 'Ocean Wave', bn: 'সমুদ্রের ঢেউ' },
  { value: 'forest', en: 'Forest Morning', bn: 'বনের সকাল' },
  { value: 'royal', en: 'Royal Welcome', bn: 'রাজকীয় স্বাগতম' },
  { value: 'dream', en: 'Dream', bn: 'স্বপ্ন' },
  { value: 'morning', en: 'Good Morning', bn: 'শুভ সকাল' },
  { value: 'golden', en: 'Golden Chime', bn: 'সোনালি চাইম' },
  { value: 'silver', en: 'Silver Bell', bn: 'রুপালি ঘণ্টা' },
  { value: 'welcome', en: 'Welcome Home', bn: 'স্বাগতম হোম' },
];

const PANDA_SOUND_LABELS: Array<{ value: PandaSoundChoice; en: string; bn: string }> = [
  { value: 'default', en: 'Default (per part)', bn: 'ডিফল্ট (অংশ অনুযায়ী)' },
  { value: 'squeak', en: 'Toy Squeak', bn: 'খেলনা স্কুইক' },
  { value: 'eep', en: 'Tiny Eep', bn: 'ছোট্ট ইপ' },
  { value: 'giggle', en: 'Giggle', bn: 'খিলখিল হাসি' },
  { value: 'boing', en: 'Boing', bn: 'বোইং' },
  { value: 'bubble', en: 'Bubble Pop', bn: 'বাবল পপ' },
  { value: 'purr', en: 'Happy Purr', bn: 'খুশির গরগর' },
  { value: 'chirp', en: 'Happy Chirp', bn: 'খুশির চিরপ' },
  { value: 'mew', en: 'Baby Mew', bn: 'বেবি মিউ' },
  { value: 'hiccup', en: 'Cute Hiccup', bn: 'মিষ্টি হেঁচকি' },
  { value: 'snore', en: 'Sleepy Snore', bn: 'ঘুমের নাক ডাকা' },
  { value: 'yawn', en: 'Big Yawn', bn: 'বড় হাই' },
  { value: 'nom', en: 'Nom Nom', bn: 'নম নম খাওয়া' },
  { value: 'trill', en: 'Joyful Trill', bn: 'আনন্দের ট্রিল' },
  { value: 'surprise', en: 'Surprise', bn: 'অবাক' },
  { value: 'tickle', en: 'Tickle', bn: 'সুড়সুড়ি' },
  { value: 'bounce', en: 'Bounce', bn: 'লাফ' },
  { value: 'sneeze', en: 'Tiny Sneeze', bn: 'ছোট্ট হাঁচি' },
  { value: 'kiss', en: 'Kiss Mwah', bn: 'চুমু মুয়াহ' },
  { value: 'pawtap', en: 'Paw Tap', bn: 'থাবার টোকা' },
];

const SWIPE_SOUND_LABELS: Array<{ value: SwipeSoundChoice; en: string; bn: string }> = [
  { value: 'default', en: 'Classic Whoosh', bn: 'ক্লাসিক হুশ' },
  { value: 'silk', en: 'Silk Slide', bn: 'সিল্ক স্লাইড' },
  { value: 'velvet', en: 'Velvet Glide', bn: 'ভেলভেট গ্লাইড' },
  { value: 'paper', en: 'Paper Card', bn: 'কাগজের কার্ড' },
  { value: 'plastic', en: 'Plastic Card', bn: 'প্লাস্টিক কার্ড' },
  { value: 'breeze', en: 'Soft Breeze', bn: 'নরম বাতাস' },
  { value: 'wind', en: 'Wind Rush', bn: 'বাতাসের ঝাপটা' },
  { value: 'swift', en: 'Swift Swipe', bn: 'দ্রুত সোয়াইপ' },
  { value: 'slow', en: 'Slow Glide', bn: 'ধীর গ্লাইড' },
  { value: 'double', en: 'Double Swipe', bn: 'ডাবল সোয়াইপ' },
  { value: 'reverse', en: 'Reverse Swipe', bn: 'উল্টো সোয়াইপ' },
  { value: 'feather', en: 'Feather Slide', bn: 'পালকের স্লাইড' },
  { value: 'glass', en: 'Glass Glide', bn: 'কাচের গ্লাইড' },
  { value: 'satin', en: 'Satin Sweep', bn: 'স্যাটিন সুইপ' },
  { value: 'deep', en: 'Deep Whoosh', bn: 'গভীর হুশ' },
  { value: 'flick', en: 'Light Flick', bn: 'হালকা ফ্লিক' },
  { value: 'flip', en: 'Card Flip', bn: 'কার্ড উল্টানো' },
  { value: 'shuffle', en: 'Card Shuffle', bn: 'কার্ড শাফল' },
  { value: 'premium', en: 'Premium Glide', bn: 'প্রিমিয়াম গ্লাইড' },
  { value: 'magic', en: 'Magic Sweep', bn: 'ম্যাজিক সুইপ' },
];


const PANDA_PART_LABELS: Array<{ part: PandaPart; en: string; bn: string; den: string; dbn: string; tint: string }> = [
  { part: 'head', en: 'Head', bn: 'মাথা', den: 'Touching the top of the head', dbn: 'মাথার উপরে ছুঁলে', tint: 'bg-gradient-to-br from-slate-700 to-slate-900' },
  { part: 'ears', en: 'Ears', bn: 'কান', den: 'Touching either ear', dbn: 'কানে ছুঁলে', tint: 'bg-gradient-to-br from-violet-500 to-purple-700' },
  { part: 'cheek', en: 'Cheeks & Nose', bn: 'গাল ও নাক', den: 'Touching the middle of the face', dbn: 'মুখের মাঝখানে ছুঁলে', tint: 'bg-gradient-to-br from-rose-400 to-pink-600' },
  { part: 'belly', en: 'Belly', bn: 'পেট', den: 'Touching the belly (grumpy panda)', dbn: 'পেটে ছুঁলে (রাগী পান্ডা)', tint: 'bg-gradient-to-br from-amber-500 to-orange-600' },
  { part: 'armL', en: 'Left Arm', bn: 'বাম হাত', den: 'Touching the left arm/paw', dbn: 'বাম হাতে ছুঁলে', tint: 'bg-gradient-to-br from-cyan-500 to-sky-600' },
  { part: 'armR', en: 'Right Arm', bn: 'ডান হাত', den: 'Touching the right arm/paw', dbn: 'ডান হাতে ছুঁলে', tint: 'bg-gradient-to-br from-teal-500 to-emerald-600' },
  { part: 'footL', en: 'Left Foot', bn: 'বাম পা', den: 'Touching the left foot', dbn: 'বাম পায়ে ছুঁলে', tint: 'bg-gradient-to-br from-indigo-500 to-violet-600' },
  { part: 'footR', en: 'Right Foot', bn: 'ডান পা', den: 'Touching the right foot', dbn: 'ডান পায়ে ছুঁলে', tint: 'bg-gradient-to-br from-fuchsia-500 to-purple-600' },
];

const SoundChoiceMenu: React.FC<{
  options: Array<{ value: string; en: string; bn: string }>;
  value: string;
  displayLabel?: string;
  onChange: (v: string) => void;
  onPreview: (v: string) => void;
  isDark: boolean;
  isBn: boolean;
  disabled?: boolean;
  label: string;
}> = ({ options, value, displayLabel, onChange, onPreview, isDark, isBn, disabled, label }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey); };
  }, [open]);
  const current = options.find((c) => c.value === value) || options[0];
  return (
    <div ref={ref} className="relative shrink-0">
      <button
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={label}
        onClick={() => setOpen((v) => !v)}
        className={`flex items-center gap-1.5 rounded-full border py-1.5 pl-3 pr-2 text-[11px] font-extrabold shadow-sm transition-all ${disabled ? 'cursor-not-allowed opacity-40' : 'cursor-pointer hover:-translate-y-px hover:shadow'} ${isDark ? 'border-white/10 bg-[#1C3A37] text-white' : 'border-[#CFE6DE] bg-gradient-to-r from-[#F0FAF7] to-white text-slate-800'}`}
      >
        <Music className="h-3.5 w-3.5 text-teal-600" />
        {displayLabel || (isBn ? current.bn : current.en)}
        <ChevronDown className={`h-3.5 w-3.5 text-teal-600 transition-transform duration-300 ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div role="listbox" aria-label={label} className={`animate-tab-fade absolute right-0 top-[calc(100%+6px)] z-50 max-h-[340px] w-[232px] overflow-y-auto rounded-2xl border p-1.5 shadow-2xl ${isDark ? 'border-white/10 bg-[#162B28] shadow-black/50' : 'border-[#DDE7E2] bg-white shadow-teal-950/15'}`}>
          {options.map((choice) => {
            const active = choice.value === value;
            const name = isBn ? choice.bn : choice.en;
            return (
              <div
                key={choice.value}
                className={`flex w-full items-center gap-1 rounded-xl pr-1.5 transition-all ${active ? 'bg-gradient-to-r from-[#0B5E52] to-[#0F766E] text-white shadow' : isDark ? 'text-slate-200 hover:bg-white/5' : 'text-slate-700 hover:bg-[#F0FAF7]'}`}
              >
                <button
                  type="button"
                  role="option"
                  aria-selected={active}
                  onClick={() => { onChange(choice.value); setOpen(false); }}
                  className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 px-2.5 py-2 text-left text-xs font-bold"
                >
                  <Music className="h-3.5 w-3.5 shrink-0" />
                  <span className="flex-1 truncate">{name}</span>
                  {active && <Check className="h-3.5 w-3.5 shrink-0" />}
                </button>
                <button
                  type="button"
                  onClick={() => onPreview(choice.value)}
                  aria-label={isBn ? `${name} বাজিয়ে শুনুন` : `Play ${name}`}
                  title={isBn ? 'বাজিয়ে শুনুন' : 'Play'}
                  className={`flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full border transition-all hover:scale-110 ${active ? 'border-white/40 bg-white/15 text-white hover:bg-white/25' : isDark ? 'border-white/10 bg-white/5 text-teal-300 hover:bg-white/10' : 'border-[#CFE6DE] bg-[#F0FAF7] text-[#0B5E52] hover:bg-[#DFF3EC]'}`}
                >
                  <Play className="h-3 w-3" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};


type SectionOption = { id: string; en: string; bn: string; icon: React.ElementType; tint: string };

// Module-level dropdown (same reason as Row/Section: no remount/scroll jump).
const SectionSelectMenu: React.FC<{
  options: SectionOption[];
  value: string;
  onChange: (id: string) => void;
  isDark: boolean;
  isBn: boolean;
  label: string;
  isEnabled?: (id: string) => boolean;
}> = ({ options, value, onChange, isDark, isBn, label, isEnabled }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey); };
  }, [open]);
  const current = options.find((o) => o.id === value) || options[0];
  const CurrentIcon = current.icon;
  return (
    <div ref={ref} className="relative shrink-0">
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={label}
        onClick={() => setOpen((v) => !v)}
        className={`flex cursor-pointer items-center gap-2.5 rounded-2xl border py-2 pl-2 pr-3 text-xs font-extrabold shadow-sm transition-all duration-300 hover:-translate-y-px hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-400 ${isDark ? 'border-white/10 bg-[#1C3A37] text-white' : 'border-[#CFE6DE] bg-gradient-to-r from-[#F0FAF7] to-white text-slate-800'}`}
      >
        <span className={`flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br text-white shadow ${current.tint}`}>
          <CurrentIcon className="h-4 w-4" />
        </span>
        <span className="whitespace-nowrap">{isBn ? current.bn : current.en}</span>
        <ChevronDown className={`h-4 w-4 text-teal-600 transition-transform duration-300 ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div
          role="listbox"
          aria-label={label}
          className={`animate-tab-fade absolute right-0 top-[calc(100%+8px)] z-50 max-h-[320px] w-[272px] overflow-y-auto rounded-2xl border p-1.5 shadow-2xl ${isDark ? 'border-white/10 bg-[#162B28] shadow-black/50' : 'border-[#DDE7E2] bg-white shadow-teal-950/15'}`}
        >
          {options.map((opt) => {
            const OptIcon = opt.icon;
            const active = opt.id === current.id;
            const enabled = isEnabled ? isEnabled(opt.id) : true;
            return (
              <button
                key={opt.id}
                type="button"
                role="option"
                aria-selected={active}
                disabled={!enabled}
                onClick={() => { onChange(opt.id); setOpen(false); }}
                className={`flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs font-bold transition-all duration-200 ${!enabled ? 'cursor-not-allowed opacity-45' : 'cursor-pointer'} ${active ? 'bg-gradient-to-r from-[#0B5E52] to-[#0F766E] text-white shadow-md shadow-teal-900/25' : isDark ? 'text-slate-200 hover:bg-white/5' : 'text-slate-700 hover:bg-[#F0FAF7]'}`}
              >
                <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br text-white shadow ${opt.tint}`}>
                  <OptIcon className="h-4 w-4" />
                </span>
                <span className="min-w-0 flex-1 truncate">{isBn ? opt.bn : opt.en}</span>
                {!enabled ? (
                  <span className="flex shrink-0 items-center gap-1 text-[10px] font-extrabold uppercase tracking-wide">
                    <Lock className="h-3.5 w-3.5" />
                    {isBn ? 'বন্ধ' : 'Off'}
                  </span>
                ) : active ? (
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white text-[#0B5E52] shadow">
                    <Check className="h-3 w-3" />
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};


// Font Settings step 1: pick a section / special area (grouped, with the
// number of specific parts and how many are already customized).
// Module-level so preference changes never remount/scroll-jump the page.
type FontSectionOption = { id: FontTarget; en: string; bn: string; icon: React.ElementType; tint: string; group: 'section' | 'special'; partsCount: number; customCount: number };
const FontSectionMenu: React.FC<{
  options: FontSectionOption[];
  value: FontTarget | null;
  onChange: (id: FontTarget) => void;
  isDark: boolean;
  isBn: boolean;
  label: string;
}> = ({ options, value, onChange, isDark, isBn, label }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey); };
  }, [open]);
  const current = options.find((o) => o.id === value) || null;
  const CurrentIcon = current ? current.icon : MousePointerClick;
  const renderGroup = (group: 'section' | 'special', heading: string) => (
    <div key={group}>
      <p className={`px-2.5 pb-1 pt-2 text-[10px] font-extrabold uppercase tracking-wider ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>{heading}</p>
      {options.filter((o) => o.group === group).map((opt) => {
        const OptIcon = opt.icon;
        const active = opt.id === value;
        return (
          <button
            key={opt.id} type="button" role="option" aria-selected={active}
            onClick={() => { onChange(opt.id); setOpen(false); }}
            className={`flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition-all duration-200 ${active ? 'bg-gradient-to-r from-[#0B5E52] to-[#0F766E] text-white shadow-md shadow-teal-900/25' : isDark ? 'text-slate-200 hover:bg-white/5' : 'text-slate-700 hover:bg-[#F0FAF7]'}`}
          >
            <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br text-white shadow ${opt.tint}`}>
              <OptIcon className="h-4 w-4" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-xs font-extrabold">{isBn ? opt.bn : opt.en}</span>
              <span className={`block text-[10px] font-semibold ${active ? 'text-teal-100' : isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                {isBn ? `${opt.partsCount}টি নির্দিষ্ট অংশ` : `${opt.partsCount} specific parts`}
                {opt.customCount > 0 ? (isBn ? ` • ${opt.customCount}টি কাস্টমাইজ করা` : ` • ${opt.customCount} customized`) : ''}
              </span>
            </span>
            {active && (
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white text-[#0B5E52] shadow">
                <Check className="h-3 w-3" />
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
  return (
    <div ref={ref} className="relative shrink-0">
      <button
        type="button" aria-haspopup="listbox" aria-expanded={open} aria-label={label}
        onClick={() => setOpen((v) => !v)}
        className={`flex min-w-[228px] cursor-pointer items-center gap-2.5 rounded-2xl border py-2 pl-2 pr-3 text-left shadow-sm transition-all duration-300 hover:-translate-y-px hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-400 ${current
          ? isDark ? 'border-white/10 bg-[#1C3A37] text-white' : 'border-[#CFE6DE] bg-gradient-to-r from-[#F0FAF7] to-white text-slate-800'
          : isDark ? 'border-dashed border-teal-400/40 bg-teal-400/5 text-teal-200' : 'border-dashed border-[#0F766E]/40 bg-[#F0FAF7] text-[#0B5E52]'}`}
      >
        <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br text-white shadow ${current ? current.tint : 'from-[#0F766E] to-[#0B5E52]'}`}>
          <CurrentIcon className="h-4 w-4" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-xs font-extrabold">{current ? (isBn ? current.bn : current.en) : (isBn ? 'সেকশন / জায়গা বেছে নিন' : 'Select section / area')}</span>
          <span className={`block text-[10px] font-semibold ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
            {current
              ? (isBn ? 'বদলাতে ক্লিক করুন' : 'Click to change')
              : (isBn ? 'প্রথমে এখান থেকে বেছে নিন' : 'Start by choosing here')}
          </span>
        </span>
        <ChevronDown className={`h-4 w-4 shrink-0 text-teal-600 transition-transform duration-300 ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div role="listbox" aria-label={label} className={`animate-tab-fade absolute right-0 top-[calc(100%+8px)] z-50 max-h-[380px] w-[322px] max-w-[88vw] overflow-y-auto rounded-2xl border p-1.5 shadow-2xl ${isDark ? 'border-white/10 bg-[#162B28] shadow-black/50' : 'border-[#DDE7E2] bg-white shadow-teal-950/15'}`}>
          {renderGroup('section', isBn ? 'সেকশনসমূহ' : 'Sections')}
          {renderGroup('special', isBn ? 'বিশেষ জায়গা' : 'Special areas')}
        </div>
      )}
    </div>
  );
};

// Font style dropdown: categories (30 styles each) + list. Selecting only
// updates the draft — the preview below shows it before Save applies it.
// Module-level so preference changes never remount/scroll-jump the page.
const FontStyleMenu: React.FC<{
  value: FontChoice;
  onChange: (v: FontChoice) => void;
  isDark: boolean;
  isBn: boolean;
  label: string;
  disabled?: boolean;
}> = ({ value, onChange, isDark, isBn, label, disabled }) => {
  const [open, setOpen] = useState(false);
  const [category, setCategory] = useState<FontCategoryId>(() => fontCategoryOf(value));
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    setCategory(fontCategoryOf(value));
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  const activeCategory = FONT_CATEGORIES.find((c) => c.id === category) || FONT_CATEGORIES[0];
  const pick = (choice: FontChoice) => { ensureFontLoaded(choice); onChange(choice); setOpen(false); };
  return (
    <div ref={ref} className="relative shrink-0">
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={label}
        disabled={disabled}
        onClick={() => setOpen((v) => !v)}
        className={`flex items-center gap-2 rounded-2xl border py-2 pl-3 pr-2.5 text-xs font-extrabold shadow-sm transition-all duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-400 ${disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer hover:-translate-y-px hover:shadow-md'} ${isDark ? 'border-white/10 bg-[#1C3A37] text-white' : 'border-[#CFE6DE] bg-gradient-to-r from-[#F0FAF7] to-white text-slate-800'}`}
      >
        <Type className="h-4 w-4 text-teal-600" />
        <span data-font-preview className="max-w-[170px] truncate" style={{ fontFamily: fontFamilyFor(value) || undefined, fontStyle: fontStyleFor(value), ['--font-preview-family' as string]: fontFamilyFor(value) || "'Plus Jakarta Sans', 'Hind Siliguri', sans-serif" } as React.CSSProperties}>{fontNameFor(value)}</span>
        <ChevronDown className={`h-4 w-4 text-teal-600 transition-transform duration-300 ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div role="listbox" aria-label={label} className={`animate-tab-fade absolute right-0 top-[calc(100%+8px)] z-50 w-[330px] max-w-[88vw] rounded-2xl border p-2 shadow-2xl ${isDark ? 'border-white/10 bg-[#162B28] shadow-black/50' : 'border-[#DDE7E2] bg-white shadow-teal-950/15'}`}>
          <button
            type="button" role="option" aria-selected={value === 'default'}
            onClick={() => pick('default')}
            className={`mb-2 flex w-full cursor-pointer items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-bold transition-all ${value === 'default' ? 'bg-gradient-to-r from-[#0B5E52] to-[#0F766E] text-white shadow' : isDark ? 'text-slate-200 hover:bg-white/5' : 'text-slate-700 hover:bg-[#F0FAF7]'}`}
          >
            <Type className="h-3.5 w-3.5 shrink-0" />
            <span className="flex-1">{isBn ? 'ডিফল্ট (সাইটের ফন্ট)' : 'Default (site font)'}</span>
            {value === 'default' && <Check className="h-3.5 w-3.5 shrink-0" />}
          </button>
          <div className={`mb-2 grid grid-cols-4 gap-1 rounded-xl p-1 ${isDark ? 'bg-white/5' : 'bg-[#F4FAF8]'}`} role="tablist" aria-label={isBn ? 'ফন্টের ধরন' : 'Font category'}>
            {FONT_CATEGORIES.map((cat) => (
              <button
                key={cat.id} type="button" role="tab" aria-selected={category === cat.id}
                onClick={() => setCategory(cat.id)}
                className={`cursor-pointer rounded-lg px-1 py-1.5 text-[10px] font-extrabold leading-tight transition-all ${category === cat.id ? 'bg-gradient-to-r from-[#0B5E52] to-[#0F766E] text-white shadow' : isDark ? 'text-slate-400 hover:text-white' : 'text-slate-500 hover:text-slate-900'}`}
              >
                {isBn ? cat.bn : cat.en}
                <span className="block text-[9px] font-bold opacity-75">{cat.fonts.length} {isBn ? 'টি' : 'styles'}</span>
              </button>
            ))}
          </div>
          <div className="max-h-[300px] overflow-y-auto pr-0.5">
            {activeCategory.fonts.map((font) => {
              const active = font.id === value;
              return (
                <button
                  key={font.id} type="button" role="option" aria-selected={active}
                  onClick={() => pick(font.id)}
                  className={`flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-left transition-all ${active ? 'bg-gradient-to-r from-[#0B5E52] to-[#0F766E] text-white shadow' : isDark ? 'text-slate-200 hover:bg-white/5' : 'text-slate-700 hover:bg-[#F0FAF7]'}`}
                >
                  <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[11px] font-extrabold ${active ? 'bg-white/20 text-white' : isDark ? 'bg-white/10 text-teal-300' : 'bg-[#E6F2EE] text-[#0B5E52]'}`}>Aa</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-xs font-bold">{font.name}</span>
                    <span className={`block text-[10px] font-semibold ${active ? 'text-teal-100' : isDark ? 'text-slate-500' : 'text-slate-400'}`}>{isBn ? activeCategory.bn : activeCategory.en}</span>
                  </span>
                  {active && <Check className="h-4 w-4 shrink-0" />}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export const UserSettingsView: React.FC = () => {
  const { userPreferences, updateUserPreferences, isSectionEnabledForMe, changeCurrentUserPin } = useApp();
  const isDark = userPreferences.theme === 'dark';
  const isBn = userPreferences.language === 'bn';
  const [confirmReset, setConfirmReset] = useState(false);
  const [pinOpen, setPinOpen] = useState(false);
  const [pandaPartsOpen, setPandaPartsOpen] = useState(false);
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);
  const [pinSaving, setPinSaving] = useState(false);
  const [notifSection, setNotifSection] = useState('all');
  const [fontSection, setFontSection] = useState<FontTarget | null>(null);
  const [fontArea, setFontArea] = useState<FontTarget | null>(null);
  const [fontDraft, setFontDraft] = useState<{ target: FontTarget; choice: FontChoice; size: FontSizeChoice } | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [searchIndex, setSearchIndex] = useState(0);
  const L = (en: string, bn: string) => (isBn ? bn : en);

  const card = isDark ? 'bg-[#14261F] border-[#1E3A37] text-white' : 'bg-white border-[#E3EFEA] text-slate-900';
  const sub = isDark ? 'text-slate-400' : 'text-slate-500';

  // Every user-portal section (sidebar order) can be the landing
  // section after login; icons match the sidebar.
  const sections = [
    { id: 'dashboard', en: 'Dashboard', bn: 'ড্যাশবোর্ড', icon: LayoutDashboard, tint: 'from-[#0F766E] to-[#0B5E52]' },
    { id: 'cheque_cards', en: 'Cheque & Debit Cards', bn: 'চেক ও ডেবিট কার্ড', icon: CreditCard, tint: 'from-[#0E7490] to-cyan-700' },
    { id: 'loan_accounts', en: 'All Accounts', bn: 'সব অ্যাকাউন্ট', icon: Landmark, tint: 'from-teal-500 to-emerald-600' },
    { id: 'denomination_segregation', en: 'Cash Counting', bn: 'ক্যাশ কাউন্টিং', icon: Calculator, tint: 'from-[#0D9488] to-teal-700' },
    { id: 'cash_transfer', en: 'Transfer & Analysis', bn: 'ট্রান্সফার ও অ্যানালাইসিস', icon: ArrowRightLeft, tint: 'from-[#2A9D8F] to-emerald-700' },
    { id: 'supporting', en: 'Supporting', bn: 'সাপোর্টিং', icon: HandCoins, tint: 'from-emerald-500 to-green-700' },
    { id: 'courier_section', en: 'Courier Section', bn: 'কুরিয়ার সেকশন', icon: Truck, tint: 'from-[#0CA6A0] to-teal-600' },
    { id: 'note_rule', en: 'Note & Rule', bn: 'নোট ও রুল', icon: StickyNote, tint: 'from-[#6B9E78] to-green-700' },
    { id: 'profile', en: 'Profile', bn: 'প্রোফাইল', icon: UserCircle, tint: 'from-[#147D8F] to-cyan-700' },
    { id: 'settings', en: 'Preferences', bn: 'প্রেফারেন্স', icon: Settings, tint: 'from-slate-500 to-slate-700' },
  ];
  const startSection = sections.find((sec) => sec.id === userPreferences.defaultSection) || sections[0];

  // Search index: every Preferences setting, both languages + keywords.
  const searchItems: Array<{ en: string; bn: string; catEn: string; catBn: string; anchor: string; keywords: string }> = [
    { en: "Appearance", bn: "চেহারা ও থিম", catEn: "Category", catBn: "ক্যাটাগরি", anchor: "appearance", keywords: "look theme colour color" },
    { en: "Display Theme (Light / Dark / Glass / Wooden)", bn: "ডিসপ্লে থিম (লাইট / ডার্ক / গ্লাস / কাঠের)", catEn: "Appearance", catBn: "চেহারা ও থিম", anchor: "theme", keywords: "dark light glass liquid wooden wood mode night theme কাঠ" },
    { en: "Language / ভাষা", bn: "ভাষা / Language", catEn: "Appearance", catBn: "চেহারা ও থিম", anchor: "language", keywords: "english bangla bengali" },
    { en: "Sidebar After Login", bn: "লগইনের পর সাইডবার", catEn: "Appearance", catBn: "চেহারা ও থিম", anchor: "sidebar-default", keywords: "expanded collapsed menu toggle bar" },
    { en: "Hide Mobile Number Middle", bn: "মোবাইল নম্বরের মাঝখান লুকানো", catEn: "Appearance", catBn: "চেহারা ও থিম", anchor: "hide-mobile", keywords: "phone privacy mask number" },
    { en: "Font Settings", bn: "ফন্ট সেটিংস", catEn: "Category", catBn: "ক্যাটাগরি", anchor: "font", keywords: "font style size typeface letter" },
    { en: "Security & Session", bn: "নিরাপত্তা ও সেশন", catEn: "Category", catBn: "ক্যাটাগরি", anchor: "security", keywords: "pin logout safety" },
    { en: "Session Timeout", bn: "সেশন টাইমআউট", catEn: "Security & Session", catBn: "নিরাপত্তা ও সেশন", anchor: "session-timeout", keywords: "auto logout inactive" },
    { en: "Change PIN", bn: "PIN বদলানো", catEn: "Security & Session", catBn: "নিরাপত্তা ও সেশন", anchor: "change-pin", keywords: "password pin change" },
    { en: "Sound Settings", bn: "সাউন্ড সেটিংস", catEn: "Category", catBn: "ক্যাটাগরি", anchor: "sound", keywords: "sound audio volume chime" },
    { en: "All Sounds", bn: "সব সাউন্ড", catEn: "Sound Settings", catBn: "সাউন্ড সেটিংস", anchor: "all-sounds", keywords: "master sound on off" },
    { en: "Login Sound", bn: "লগইন সাউন্ড", catEn: "Sound Settings", catBn: "সাউন্ড সেটিংস", anchor: "sound-login", keywords: "login chime welcome sound" },
    { en: "Toast Popup Sound", bn: "টোস্ট পপআপ সাউন্ড", catEn: "Sound Settings", catBn: "সাউন্ড সেটিংস", anchor: "sound-toast", keywords: "toast popup pop sound" },
    { en: "Notification Sound", bn: "নোটিফিকেশন সাউন্ড", catEn: "Sound Settings", catBn: "সাউন্ড সেটিংস", anchor: "sound-notification", keywords: "bell courier prayer reminder sound" },
    { en: "Bank Card Swipe Sound", bn: "ব্যাংক কার্ড সোয়াইপ সাউন্ড", catEn: "Sound Settings", catBn: "সাউন্ড সেটিংস", anchor: "sound-swipe", keywords: "swipe whoosh card sound" },
    { en: "Panda Touch Sound", bn: "পান্ডা ছোঁয়ার সাউন্ড", catEn: "Sound Settings", catBn: "সাউন্ড সেটিংস", anchor: "sound-panda", keywords: "panda touch squeak sound" },
    { en: "Sound per Body Part", bn: "শরীরের অংশ অনুযায়ী সাউন্ড", catEn: "Sound Settings", catBn: "সাউন্ড সেটিংস", anchor: "sound-panda-parts", keywords: "panda head ears belly arm foot part sound" },
    { en: "Notifications & Reminders", bn: "নোটিফিকেশন ও রিমাইন্ডার", catEn: "Category", catBn: "ক্যাটাগরি", anchor: "notifications", keywords: "notification reminder alert" },
    { en: "Notification Section", bn: "নোটিফিকেশনের সেকশন", catEn: "Notifications & Reminders", catBn: "নোটিফিকেশন ও রিমাইন্ডার", anchor: "notif-section", keywords: "notification section filter" },
    { en: "Toast Popups", bn: "টোস্ট পপআপ", catEn: "Notifications & Reminders", catBn: "নোটিফিকেশন ও রিমাইন্ডার", anchor: "toast-popups", keywords: "toast popup message" },
    { en: "Toast Duration", bn: "টোস্ট কতক্ষণ থাকবে", catEn: "Notifications & Reminders", catBn: "নোটিফিকেশন ও রিমাইন্ডার", anchor: "toast-duration", keywords: "toast seconds duration time" },
    { en: "Welcome Message", bn: "স্বাগতম মেসেজ", catEn: "Notifications & Reminders", catBn: "নোটিফিকেশন ও রিমাইন্ডার", anchor: "welcome", keywords: "welcome login popup" },
    { en: "Prayer Time Notification", bn: "নামাজের সময় নোটিফিকেশন", catEn: "Notifications & Reminders", catBn: "নোটিফিকেশন ও রিমাইন্ডার", anchor: "prayer", keywords: "prayer namaz fajar johor asar magrib esha jumma waqt" },
    { en: "Work Reminder", bn: "কাজের সময় রিমাইন্ডার", catEn: "Notifications & Reminders", catBn: "নোটিফিকেশন ও রিমাইন্ডার", anchor: "work-reminder", keywords: "work pending office reminder" },
    { en: "Daily Cutoff Reminder", bn: "দৈনিক কাটঅফ রিমাইন্ডার", catEn: "Notifications & Reminders", catBn: "নোটিফিকেশন ও রিমাইন্ডার", anchor: "daily-cutoff", keywords: "daily cutoff batch reminder" },
    { en: "Sunday Courier Reminder", bn: "রবিবার কুরিয়ার রিমাইন্ডার", catEn: "Notifications & Reminders", catBn: "নোটিফিকেশন ও রিমাইন্ডার", anchor: "sunday-courier", keywords: "sunday saturday courier file reminder" },
    { en: "Courier Pending Warning", bn: "কুরিয়ার পেন্ডিং সতর্কতা", catEn: "Notifications & Reminders", catBn: "নোটিফিকেশন ও রিমাইন্ডার", anchor: "courier-warning", keywords: "courier pending days warning alert" },
    { en: "SMS Handover Alerts", bn: "গ্রাহক এসএমএস নোটিফিকেশন", catEn: "Notifications & Reminders", catBn: "নোটিফিকেশন ও রিমাইন্ডার", anchor: "sms", keywords: "sms customer cheque card delivery" },
    { en: "Email Notifications", bn: "ইমেইল নোটিফিকেশন", catEn: "Notifications & Reminders", catBn: "নোটিফিকেশন ও রিমাইন্ডার", anchor: "email", keywords: "email mail notice" },
    { en: "Dashboard, Panda & Work Time", bn: "ড্যাশবোর্ড, পান্ডা ও কাজের সময়", catEn: "Category", catBn: "ক্যাটাগরি", anchor: "dashboard", keywords: "dashboard panda office" },
    { en: "Calendar Panda", bn: "ক্যালেন্ডার পান্ডা", catEn: "Dashboard, Panda & Work Time", catBn: "ড্যাশবোর্ড, পান্ডা ও কাজের সময়", anchor: "calendar-panda", keywords: "panda calendar visit" },
    { en: "Panda Speech Bubble", bn: "পান্ডার কথা বাবল", catEn: "Dashboard, Panda & Work Time", catBn: "ড্যাশবোর্ড, পান্ডা ও কাজের সময়", anchor: "panda-speech", keywords: "panda speech bubble talk message" },
    { en: "Panda Visit Interval", bn: "পান্ডা কতক্ষণ পরপর আসবে", catEn: "Dashboard, Panda & Work Time", catBn: "ড্যাশবোর্ড, পান্ডা ও কাজের সময়", anchor: "panda-interval", keywords: "panda interval seconds often" },
    { en: "Bank Card Auto-Rotate", bn: "ব্যাংক কার্ড অটো ঘূর্ণন", catEn: "Dashboard, Panda & Work Time", catBn: "ড্যাশবোর্ড, পান্ডা ও কাজের সময়", anchor: "card-rotate", keywords: "bank card rotate auto dashboard" },
    { en: "Office End Time", bn: "অফিস শেষের সময়", catEn: "Dashboard, Panda & Work Time", catBn: "ড্যাশবোর্ড, পান্ডা ও কাজের সময়", anchor: "office-end", keywords: "office end time close" },
    { en: "Section After Login", bn: "লগইনের পরের সেকশন", catEn: "Dashboard, Panda & Work Time", catBn: "ড্যাশবোর্ড, পান্ডা ও কাজের সময়", anchor: "section-after-login", keywords: "start section login open first" },
    { en: "Data & Refresh", bn: "ডাটা ও রিফ্রেশ", catEn: "Category", catBn: "ক্যাটাগরি", anchor: "data", keywords: "data refresh reload" },
    { en: "Auto Refresh", bn: "অটো রিফ্রেশ", catEn: "Data & Refresh", catBn: "ডাটা ও রিফ্রেশ", anchor: "auto-refresh", keywords: "auto refresh minutes data" },
    { en: "Reset All Preferences", bn: "সব পছন্দ রিসেট করুন", catEn: "Restricted User Scope", catBn: "ইউজার অপারেশনাল স্কোপ", anchor: "reset", keywords: "reset default clear preferences" },
  ];
  const query = searchQuery.trim().toLowerCase();
  const suggestions = query
    ? searchItems.filter((item) => `${item.en} ${item.bn} ${item.catEn} ${item.catBn} ${item.keywords}`.toLowerCase().includes(query)).slice(0, 8)
    : [];
  const jumpToSetting = (anchor: string) => {
    setNotifSection('all');
    if (anchor === 'sound-panda-parts') setPandaPartsOpen(true);
    setSearchQuery('');
    setSearchFocused(false);
    window.setTimeout(() => {
      const el = document.getElementById(`pref-${anchor}`);
      if (!el) return;
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      el.classList.add('ring-2', 'ring-[#0F766E]', 'shadow-lg', 'shadow-teal-900/15');
      window.setTimeout(() => el.classList.remove('ring-2', 'ring-[#0F766E]', 'shadow-lg', 'shadow-teal-900/15'), 2200);
    }, 80);
  };


  return (
    <div className="mx-auto w-full max-w-[1440px] space-y-5 pb-28">
      {/* Hero */}
      <div data-font-area="settings-hero" className="relative overflow-hidden rounded-[26px] bg-gradient-to-br from-[#0E4A45] via-[#0B5E52] to-[#0F766E] p-6 text-white shadow-xl shadow-teal-950/20 sm:p-7">
        <div aria-hidden="true" className="pointer-events-none absolute -right-10 -top-14 h-44 w-44 rounded-full bg-[#2DD4BF]/20 blur-2xl" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-16 left-1/3 h-40 w-40 rounded-full bg-white/10 blur-2xl" />
        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/15 shadow-inner ring-1 ring-white/30 backdrop-blur">
              <Settings className="h-7 w-7" />
            </div>
            <div>
              <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ring-1 ring-white/25">
                {L('User Preferences', 'ইউজার পছন্দসমূহ')}
              </span>
              <h2 className="mt-1.5 text-xl font-extrabold leading-tight sm:text-2xl">
                {L('Preferences & Settings', 'প্রেফারেন্স ও সেটিংস')}
              </h2>
              <p className="mt-0.5 text-xs text-teal-100/85">
                {L('Theme, language, sounds, notifications and dashboard — all in one place.', 'থিম, ভাষা, সাউন্ড, নোটিফিকেশন আর ড্যাশবোর্ড — সব এক জায়গায়।')}
              </p>
            </div>
          </div>
          <span className="flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-[11px] font-extrabold text-[#0B3B39] shadow">
            <Check className="h-3.5 w-3.5" />
            {L('Saved automatically', 'অটো সেভ হয়')}
          </span>
        </div>
      </div>

      {/* Floating settings search: sits at the lower-middle of the screen
          while scrolling (not at the top), with a blurred transparent
          background so the content behind it stays partly readable while
          the bar itself remains clearly visible. */}
      <div className={`fixed bottom-6 left-1/2 z-40 -translate-x-1/2 transition-all duration-300 ease-out ${searchFocused ? 'w-[min(420px,calc(100vw-2rem))]' : 'w-[min(230px,calc(100vw-3rem))]'}`}>
        <div
          className={`relative border backdrop-blur-[2px] backdrop-saturate-[190%] backdrop-brightness-[1.04] transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${searchFocused ? 'rounded-[26px] p-1.5' : 'rounded-full p-1'} ${isDark ? 'border-white/50' : 'border-white/90'}`}
          style={{
            // True liquid glass: near-zero fill so content behind reads
            // through; the glass reads from the frosted edge + highlights
            // only, not from a milky white layer.
            background: isDark
              ? searchFocused
                ? 'linear-gradient(135deg, rgba(255,255,255,0.05) 0%, rgba(255,255,255,0.01) 45%, rgba(255,255,255,0.03) 100%)'
                : 'linear-gradient(135deg, rgba(255,255,255,0.025) 0%, rgba(255,255,255,0.004) 45%, rgba(255,255,255,0.015) 100%)'
              : searchFocused
                ? 'linear-gradient(135deg, rgba(255,255,255,0.14) 0%, rgba(255,255,255,0.04) 45%, rgba(255,255,255,0.08) 100%)'
                : 'linear-gradient(135deg, rgba(255,255,255,0.05) 0%, rgba(255,255,255,0.008) 45%, rgba(255,255,255,0.025) 100%)',
            boxShadow: isDark
              ? 'inset 0 1px 0 rgba(255,255,255,0.65), inset 0 -1px 0 rgba(255,255,255,0.18), inset 1px 0 0 rgba(255,255,255,0.22), inset -1px 0 0 rgba(255,255,255,0.22), 0 10px 28px rgba(0,0,0,0.30)'
              : 'inset 0 1px 0 rgba(255,255,255,1), inset 0 -1px 0 rgba(255,255,255,0.65), inset 1px 0 0 rgba(255,255,255,0.75), inset -1px 0 0 rgba(255,255,255,0.75), 0 10px 28px rgba(11,59,57,0.14)',
          }}
        >
          {/* iOS 26 liquid-glass edge light only — no milky fill layer */}
          <span aria-hidden className="pointer-events-none absolute inset-x-5 top-[2px] z-0 h-[3px] rounded-full bg-gradient-to-r from-transparent via-white/70 to-transparent blur-[1px]" />
          <span aria-hidden className="pointer-events-none absolute inset-x-8 bottom-[2px] z-0 h-[2px] rounded-full bg-gradient-to-r from-transparent via-white/40 to-transparent blur-[1px]" />
          <div className={`relative z-10 flex items-center gap-2.5 bg-transparent transition-all duration-300 ${searchFocused ? 'rounded-[20px] px-3.5 py-2.5' : 'rounded-full px-3 py-1.5'}`}>
            <Search className="h-4.5 w-4.5 shrink-0 text-[#0F766E]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => { setSearchQuery(e.target.value); setSearchIndex(0); }}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => window.setTimeout(() => setSearchFocused(false), 150)}
              onKeyDown={(e) => {
                if (e.key === 'ArrowDown' && suggestions.length) { e.preventDefault(); setSearchIndex((i) => Math.min(i + 1, suggestions.length - 1)); }
                else if (e.key === 'ArrowUp' && suggestions.length) { e.preventDefault(); setSearchIndex((i) => Math.max(i - 1, 0)); }
                else if (e.key === 'Enter' && suggestions[searchIndex]) { e.preventDefault(); jumpToSetting(suggestions[searchIndex].anchor); }
                else if (e.key === 'Escape') { setSearchQuery(''); (e.target as HTMLInputElement).blur(); }
              }}
              placeholder={L('Search settings', 'সেটিংস খুঁজুন')}
              aria-label={L('Search settings', 'সেটিংস খুঁজুন')}
              className={`w-full min-w-0 bg-transparent text-[13px] font-bold outline-none ${isDark ? 'text-white placeholder:text-slate-300' : 'text-slate-900 placeholder:text-slate-600'}`}
            />
            {searchQuery && (
              <button type="button" aria-label={L('Clear search', 'সার্চ মুছুন')} onMouseDown={(e) => e.preventDefault()} onClick={() => setSearchQuery('')} className={`flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-full transition-all hover:scale-105 ${isDark ? 'bg-white/10 text-slate-300' : 'bg-[#E6F2EE] text-[#0B5E52]'}`}>
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
          {searchFocused && query && (
            <div className={`animate-tab-fade absolute inset-x-0 bottom-[calc(100%+8px)] max-h-[min(420px,60vh)] overflow-y-auto rounded-[20px] border shadow-2xl ${isDark ? 'border-teal-300/25 bg-[#162B28] shadow-black/50' : 'border-[#DDE7E2] bg-white shadow-teal-950/20 ring-1 ring-[#0F766E]/20'}`}>
              {suggestions.length === 0 ? (
                <p className={`px-4 py-3.5 text-xs font-bold ${sub}`}>{L('No setting found — try another word.', 'কোনো সেটিংস পাওয়া যায়নি — অন্য শব্দ দিয়ে চেষ্টা করুন।')}</p>
              ) : suggestions.map((item, i) => (
                <button
                  key={item.anchor}
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onMouseEnter={() => setSearchIndex(i)}
                  onClick={() => jumpToSetting(item.anchor)}
                  className={`flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3 text-left transition-colors ${i === searchIndex ? isDark ? 'bg-teal-400/10' : 'bg-[#F0FAF7]' : ''}`}
                >
                  <span className="min-w-0">
                    <span className={`block truncate text-[13px] font-extrabold ${isDark ? 'text-white' : 'text-slate-900'}`}>{isBn ? item.bn : item.en}</span>
                    <span className={`block truncate text-[11px] ${sub}`}>{isBn ? item.catBn : item.catEn}</span>
                  </span>
                  <CornerDownLeft className={`h-4 w-4 shrink-0 ${i === searchIndex ? 'text-[#0F766E]' : isDark ? 'text-slate-600' : 'text-slate-300'}`} />
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Appearance */}
      <Section anchor="appearance" isDark={isDark} icon={<Palette className="h-4.5 w-4.5" />} title={L('Appearance', 'চেহারা ও থিম')} desc={L('How the site looks for you', 'সাইট আপনার কাছে কেমন দেখাবে')}>
        <div id="pref-theme" data-pref-anchor="theme" className="scroll-mt-[196px] rounded-2xl px-3 py-3 transition-all duration-500">
          <div className="mb-3 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 text-white shadow-md">
              {userPreferences.theme === 'glass' ? <Sparkles className="h-5 w-5" /> : userPreferences.theme === 'wooden' ? <Trees className="h-5 w-5" /> : isDark ? <Moon className="h-5 w-5" /> : <Sun className="h-5 w-5" />}
            </div>
            <div>
              <h4 className="text-[13px] font-bold leading-tight">{L('Display Theme', 'ডিসপ্লে থিম')}</h4>
              <p className={`mt-0.5 text-[11px] ${sub}`}>{L('Light, dark, glass or wooden — applies everywhere instantly', 'লাইট, ডার্ক, গ্লাস বা কাঠের — সঙ্গে সঙ্গে সব জায়গায় চালু হবে')}</p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            {([
              { value: 'light' as const, label: L('Light', 'লাইট'), icon: <Sun className="h-4 w-4" />, preview: 'bg-gradient-to-br from-white to-[#E6F2EE] text-slate-800 ring-[#DDE7E2]' },
              { value: 'dark' as const, label: L('Dark', 'ডার্ক'), icon: <Moon className="h-4 w-4" />, preview: 'bg-gradient-to-br from-[#173B37] to-[#0B2422] text-white ring-[#1E3A37]' },
              { value: 'glass' as const, label: L('Glass Liquid', 'গ্লাস লিকুইড'), icon: <Sparkles className="h-4 w-4" />, preview: 'bg-gradient-to-br from-white/70 via-cyan-100/50 to-violet-200/60 text-[#0B3B39] ring-white/80 backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.9)]' },
              { value: 'wooden' as const, label: L('Wooden', 'কাঠের (Wooden)'), icon: <Trees className="h-4 w-4" />, preview: 'bg-[repeating-linear-gradient(93deg,#B07D4F_0px,#C68F5C_7px,#A06A3E_13px,#BE8757_21px)] text-[#FFF7E8] ring-[#8A5A33]/50 shadow-[inset_0_1px_0_rgba(255,240,214,0.65)]' },
            ]).map((opt) => {
              const active = userPreferences.theme === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => updateUserPreferences({ theme: opt.value })}
                  aria-pressed={active}
                  className={`theme-preview-card relative cursor-pointer rounded-2xl p-4 text-left ring-2 transition-all duration-300 hover:-translate-y-0.5 ${opt.preview} ${active ? 'ring-[#0F766E] shadow-lg shadow-teal-900/15' : 'ring-1'}`}
                >
                  <span className="flex items-center gap-2 text-sm font-extrabold">{opt.icon}{opt.label}</span>
                  <span className="mt-3 block space-y-1.5" aria-hidden="true">
                    <span className={`block h-2 w-3/4 rounded-full ${opt.value === 'dark' || opt.value === 'wooden' ? 'bg-white/35' : 'bg-slate-900/15'}`} />
                    <span className={`block h-2 w-1/2 rounded-full ${opt.value === 'wooden' ? 'bg-[#FFE3B3]/80' : opt.value === 'dark' ? 'bg-[#2DD4BF]/60' : 'bg-[#0F766E]/40'}`} />
                  </span>
                  {active && (
                    <span className="absolute right-3 top-3 flex h-5 w-5 items-center justify-center rounded-full bg-[#0F766E] text-white shadow">
                      <Check className="h-3 w-3" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <Row anchor="language" isDark={isDark} icon={<Globe className="h-5 w-5" />} tint="bg-gradient-to-br from-sky-500 to-blue-600" title={L('Language / ভাষা', 'ভাষা / Language')} desc={L('Whole site in English or Bangla', 'পুরো সাইট ইংরেজি বা বাংলায়')}>
          <div className={`flex shrink-0 items-center rounded-full border p-1 ${isDark ? 'border-white/10 bg-white/5' : 'border-[#DDE7E2] bg-[#F4FAF8]'}`}>
            {([['en', 'English'], ['bn', 'বাংলা']] as const).map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => updateUserPreferences({ language: value })}
                aria-pressed={userPreferences.language === value}
                className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-bold transition-all ${userPreferences.language === value ? 'bg-gradient-to-r from-[#0B5E52] to-[#0F766E] text-white shadow' : isDark ? 'text-slate-400 hover:text-white' : 'text-slate-500 hover:text-slate-900'}`}
              >
                {label}
              </button>
            ))}
          </div>
        </Row>
        <Row anchor="sidebar-default" isDark={isDark} icon={<PanelLeft className="h-5 w-5" />} tint="bg-gradient-to-br from-teal-600 to-emerald-700" title={L('Sidebar After Login', 'লগইনের পর সাইডবার')} desc={L('Sidebar starts expanded or collapsed when you log in', 'লগইনের পর সাইডবার খোলা নাকি গুটানো থাকবে')}>
          <ChoicePills isDark={isDark} label={L('Sidebar After Login', 'লগইনের পর সাইডবার')} value={userPreferences.sidebarDefault || 'expanded'} onChange={(v) => updateUserPreferences({ sidebarDefault: v as 'expanded' | 'collapsed' })} options={[{ value: 'expanded', label: L('Expanded', 'খোলা') }, { value: 'collapsed', label: L('Collapsed', 'গুটানো') }]} />
        </Row>
        <Row anchor="hide-mobile" isDark={isDark} icon={<EyeOff className="h-5 w-5" />} tint="bg-gradient-to-br from-slate-600 to-slate-800" title={L('Hide Mobile Number Middle', 'মোবাইল নম্বরের মাঝখান লুকানো')} desc={L('Lists show 01712•••678 instead of the full number', 'তালিকায় পুরো নম্বরের বদলে 01712•••678 দেখাবে')}>
          <Toggle label={L('Hide Mobile Number Middle', 'মোবাইল নম্বরের মাঝখান লুকানো')} checked={userPreferences.hideMobileMiddle === true} onChange={(v) => updateUserPreferences({ hideMobileMiddle: v })} />
        </Row>
      </Section>


      {/* Font settings: per-section / sidebar / profile-name, never whole site */}
      <Section anchor="font" isDark={isDark} icon={<Type className="h-4.5 w-4.5" />} title={L('Font Settings', 'ফন্ট সেটিংস')} desc={L('Pick a section, then a specific part inside it — only that part changes', 'সেকশন বেছে তার ভিতরের নির্দিষ্ট অংশ ঠিক করুন — শুধু ঐ অংশটাই বদলাবে')}>
        {(() => {
          type FontPart = { id: FontTarget; en: string; bn: string };
          const whole = (id: FontTarget, en: string, bn: string): FontPart => ({ id, en, bn });
          const fontGroups: Array<{ id: FontTarget; en: string; bn: string; icon: React.ElementType; tint: string; group: 'section' | 'special'; parts: FontPart[] }> = [
            { id: 'dashboard', en: 'Dashboard', bn: 'ড্যাশবোর্ড', icon: LayoutDashboard, tint: 'from-[#0F766E] to-[#0B5E52]', group: 'section', parts: [
              whole('dashboard', 'Whole Dashboard', 'পুরো ড্যাশবোর্ড'),
              { id: 'dashboard.hero', en: 'Hero Banner', bn: 'হিরো ব্যানার' },
              { id: 'dashboard.heroKpi', en: 'Hero KPI Boxes', bn: 'হিরোর KPI বক্স' },
              { id: 'dashboard.calendar', en: 'Calendar & Panda', bn: 'ক্যালেন্ডার ও পান্ডা' },
              { id: 'dashboard.bankCards', en: 'Bank Cards', bn: 'ব্যাংক কার্ডসমূহ' },
              { id: 'dashboard.charts', en: 'Charts', bn: 'চার্টসমূহ' },
              { id: 'dashboard.loan', en: 'Loan Portfolio', bn: 'লোন পোর্টফোলিও' },
              { id: 'dashboard.kpiCards', en: 'KPI Cards', bn: 'KPI কার্ডসমূহ' },
              { id: 'dashboard.previews', en: 'Section Previews', bn: 'সেকশন প্রিভিউ' },
            ] },
            { id: 'cheque_cards', en: 'Cheque & Debit Cards', bn: 'চেক ও ডেবিট কার্ড', icon: CreditCard, tint: 'from-[#0E7490] to-cyan-700', group: 'section', parts: [
              whole('cheque_cards', 'Whole Section', 'পুরো সেকশন'),
              { id: 'cheque_cards.header', en: 'Header & Stats', bn: 'হেডার ও স্ট্যাটস' },
              { id: 'cheque_cards.list', en: 'Records List', bn: 'রেকর্ড তালিকা' },
            ] },
            { id: 'courier_section', en: 'Courier Section', bn: 'কুরিয়ার সেকশন', icon: Truck, tint: 'from-[#0CA6A0] to-teal-600', group: 'section', parts: [
              whole('courier_section', 'Whole Section', 'পুরো সেকশন'),
              { id: 'courier_section.header', en: 'Header', bn: 'হেডার' },
              { id: 'courier_section.stats', en: 'Stat Boxes', bn: 'স্ট্যাট বক্সসমূহ' },
              { id: 'courier_section.list', en: 'File List', bn: 'ফাইলের তালিকা' },
            ] },
            { id: 'note_rule', en: 'Note & Rule', bn: 'নোট ও রুল', icon: StickyNote, tint: 'from-[#6B9E78] to-green-700', group: 'section', parts: [
              whole('note_rule', 'Whole Section', 'পুরো সেকশন'),
              { id: 'note_rule.hero', en: 'Hero & Stats', bn: 'হিরো ও স্ট্যাটস' },
              { id: 'note_rule.toolbar', en: 'Toolbar (Search)', bn: 'টুলবার (সার্চ)' },
              { id: 'note_rule.notes', en: 'Note Cards', bn: 'নোট কার্ডসমূহ' },
            ] },
            { id: 'profile', en: 'Profile', bn: 'প্রোফাইল', icon: UserCircle, tint: 'from-[#147D8F] to-cyan-700', group: 'section', parts: [
              whole('profile', 'Whole Section', 'পুরো সেকশন'),
              { id: 'profile.hero', en: 'Profile Hero', bn: 'প্রোফাইল হিরো' },
              { id: 'profile.quick', en: 'Quick Info Cards', bn: 'কুইক তথ্য কার্ড' },
              { id: 'profile.form', en: 'Details Form', bn: 'তথ্যের ফর্ম' },
              { id: 'profile.social', en: 'Social Channels', bn: 'সোশ্যাল মাধ্যম' },
              { id: 'profile.leave', en: 'Leave Information', bn: 'ছুটির তথ্য' },
            ] },
            { id: 'settings', en: 'Preferences', bn: 'প্রেফারেন্স', icon: Settings, tint: 'from-slate-500 to-slate-700', group: 'section', parts: [
              whole('settings', 'Whole Section', 'পুরো সেকশন'),
              { id: 'settings.hero', en: 'Hero Banner', bn: 'হিরো ব্যানার' },
              { id: 'settings.cards', en: 'Settings Cards', bn: 'সেটিংস কার্ডসমূহ' },
            ] },
            { id: 'sidebar', en: 'Sidebar / Toggle Bar', bn: 'সাইডবার / টগল বার', icon: PanelLeftClose, tint: 'from-[#0E4A45] to-[#0F766E]', group: 'special', parts: [
              whole('sidebar', 'Whole Sidebar', 'পুরো সাইডবার'),
              { id: 'sidebar.menu', en: 'Menu Items', bn: 'মেনু আইটেমসমূহ' },
              { id: 'sidebar.bottom', en: 'Support & Profile Card', bn: 'সাপোর্ট ও প্রোফাইল কার্ড' },
            ] },
            { id: 'profileName', en: 'Profile Name (Top Right)', bn: 'প্রোফাইল নাম (উপরে ডানদিকে)', icon: UserCircle, tint: 'from-violet-500 to-purple-700', group: 'special', parts: [
              whole('profileName', 'Profile Name', 'প্রোফাইল নাম'),
              { id: 'profileName.subtitle', en: 'Designation & Outlet Line', bn: 'পদবি ও আউটলেট লাইন' },
            ] },
          ];
          const isCustom = (id: FontTarget) => {
            const fs = userPreferences.fontSettings?.[id];
            return !!fs && (fs.choice !== 'default' || fs.size !== 'medium');
          };
          const group = fontGroups.find((g) => g.id === fontSection) || null;
          const part = group && fontArea ? group.parts.find((pt) => pt.id === fontArea) || null : null;
          const target: FontTarget | null = part ? part.id : null;
          const setting = target
            ? userPreferences.fontSettings?.[target] || { choice: 'default' as FontChoice, size: 'medium' as FontSizeChoice }
            : { choice: 'default' as FontChoice, size: 'medium' as FontSizeChoice };
          const setFont = (patch: Partial<{ choice: FontChoice; size: FontSizeChoice }>) => {
            if (!target) return;
            updateUserPreferences({
              fontSettings: { ...defaultUserPreferences.fontSettings, ...userPreferences.fontSettings, [target]: { ...setting, ...patch } },
            });
          };
          const customized: Array<{ group: typeof fontGroups[number]; part: FontPart }> = fontGroups.flatMap((g) =>
            g.parts.filter((pt) => isCustom(pt.id)).map((pt) => ({ group: g, part: pt })));
          const draft = target && fontDraft && fontDraft.target === target
            ? fontDraft
            : { target: (target || 'dashboard') as FontTarget, choice: setting.choice, size: setting.size };
          const dirty = !!target && (draft.choice !== setting.choice || draft.size !== setting.size);
          const setDraft = (patch: Partial<{ choice: FontChoice; size: FontSizeChoice }>) => {
            if (!target) return;
            setFontDraft({ target, choice: draft.choice, size: draft.size, ...patch });
          };
          const draftStyle: React.CSSProperties = {
            fontFamily: fontFamilyFor(draft.choice) || undefined,
            fontStyle: fontStyleFor(draft.choice),
            fontSize: draft.size === 'small' ? '13px' : draft.size === 'large' ? '17px' : '15px',
            ['--font-preview-family' as string]: fontFamilyFor(draft.choice) || "'Plus Jakarta Sans', 'Hind Siliguri', sans-serif",
          } as React.CSSProperties;
          const steps = [
            { n: 1, label: L('Section', 'সেকশন'), done: !!group, active: !group },
            { n: 2, label: L('Specific Part', 'নির্দিষ্ট অংশ'), done: !!part, active: !!group && !part },
            { n: 3, label: L('Font Style', 'ফন্ট স্টাইল'), done: false, active: !!part },
          ];
          return (
            <>
              {/* Step indicator */}
              <div className="flex flex-wrap items-center gap-1.5 px-3 pt-3" aria-hidden="true">
                {steps.map((st, i) => (
                  <React.Fragment key={st.n}>
                    {i > 0 && <span className={`h-px w-5 ${isDark ? 'bg-white/15' : 'bg-[#CFE6DE]'}`} />}
                    <span className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-extrabold transition-all ${st.active
                      ? 'bg-gradient-to-r from-[#0B5E52] to-[#0F766E] text-white shadow'
                      : st.done
                        ? isDark ? 'bg-teal-400/15 text-teal-300' : 'bg-[#E6F2EE] text-[#0B5E52]'
                        : isDark ? 'bg-white/5 text-slate-500' : 'bg-[#F4FAF8] text-slate-400'}`}>
                      <span className={`flex h-4 w-4 items-center justify-center rounded-full text-[9px] ${st.active ? 'bg-white/25 text-white' : st.done ? 'bg-[#0F766E] text-white' : isDark ? 'bg-white/10' : 'bg-slate-200'}`}>
                        {st.done ? <Check className="h-2.5 w-2.5" /> : st.n}
                      </span>
                      {st.label}
                    </span>
                  </React.Fragment>
                ))}
              </div>

              {/* Step 1: section / area */}
              <Row isDark={isDark} icon={<LayoutDashboard className="h-5 w-5" />} tint="bg-gradient-to-br from-[#0F766E] to-[#0B5E52]"
                title={L('1. Choose Section / Area', '১. সেকশন / জায়গা বেছে নিন')}
                desc={group
                  ? L(`Selected: ${group.en} — now pick a specific part below`, `বাছাই করা: ${group.bn} — এখন নিচে নির্দিষ্ট অংশ বেছে নিন`)
                  : L('Which section do you want to change the font of?', 'কোন সেকশনের ফন্ট বদলাতে চান?')}>
                <FontSectionMenu
                  options={fontGroups.map((g) => ({ ...g, partsCount: g.parts.length, customCount: g.parts.filter((pt) => isCustom(pt.id)).length }))}
                  value={fontSection}
                  onChange={(id) => { setFontSection(id); setFontArea(null); setFontDraft(null); }}
                  isDark={isDark} isBn={isBn}
                  label={L('Choose section for font settings', 'ফন্ট সেটিংসের সেকশন বেছে নিন')}
                />
              </Row>

              {/* Step 2: specific part inside the section */}
              <div className="px-3 py-3">
                <div className="mb-2.5 flex items-center gap-3">
                  <div className={`flex h-10 w-10 items-center justify-center rounded-xl text-white shadow-md transition-all ${group ? 'bg-gradient-to-br from-[#0E7490] to-cyan-700' : 'bg-slate-300 dark:bg-slate-600'}`}>
                    <MapPin className="h-5 w-5" />
                  </div>
                  <div>
                    <h4 className="text-[13px] font-bold leading-tight">{L('2. Specific Part', '২. নির্দিষ্ট অংশ')}</h4>
                    <p className={`mt-0.5 text-[11px] leading-snug ${sub}`}>
                      {group
                        ? L(`Only the part you pick inside ${group.en} will change`, `${group.bn}-এর ভিতরে শুধু বাছাই করা অংশটাই বদলাবে`)
                        : L('Select a section above first — its parts will appear here', 'আগে উপরে সেকশন বেছে নিন — তার অংশগুলো এখানে আসবে')}
                    </p>
                  </div>
                </div>
                {group ? (
                  <div key={group.id} className="animate-tab-fade grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3" role="listbox" aria-label={L('Specific part', 'নির্দিষ্ট অংশ')}>
                    {group.parts.map((pt) => {
                      const active = pt.id === fontArea;
                      const custom = isCustom(pt.id);
                      const isWhole = pt.id === group.id;
                      return (
                        <button
                          key={pt.id} type="button" role="option" aria-selected={active}
                          onClick={() => { setFontArea(pt.id); setFontDraft(null); }}
                          className={`flex cursor-pointer items-center gap-2.5 rounded-2xl border px-3 py-2.5 text-left transition-all duration-200 hover:-translate-y-px hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-400 ${active
                            ? 'border-transparent bg-gradient-to-r from-[#0B5E52] to-[#0F766E] text-white shadow-md shadow-teal-900/25'
                            : isDark ? 'border-white/10 bg-white/[0.03] text-slate-200 hover:bg-white/5' : 'border-[#DDE7E2] bg-[#FBFDFC] text-slate-700 hover:bg-[#F0FAF7]'}`}
                        >
                          <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${active ? 'bg-white/20 text-white' : isDark ? 'bg-white/10 text-teal-300' : 'bg-[#E6F2EE] text-[#0B5E52]'}`}>
                            {isWhole ? <Layers className="h-4 w-4" /> : <MapPin className="h-4 w-4" />}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-xs font-extrabold">{isBn ? pt.bn : pt.en}</span>
                            <span className={`block truncate text-[10px] font-semibold ${active ? 'text-teal-100' : isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                              {custom
                                ? `${fontNameFor(userPreferences.fontSettings?.[pt.id]?.choice)}${userPreferences.fontSettings?.[pt.id]?.size !== 'medium' ? ` • ${userPreferences.fontSettings?.[pt.id]?.size}` : ''}`
                                : isWhole ? L('Entire section', 'পুরো সেকশন') : L('Only this part', 'শুধু এই অংশটা')}
                            </span>
                          </span>
                          {custom && !active && <span className="h-2 w-2 shrink-0 rounded-full bg-[#0F766E] shadow" aria-hidden="true" />}
                          {active && <Check className="h-4 w-4 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className={`flex items-center gap-2.5 rounded-2xl border border-dashed px-4 py-4 text-xs font-semibold ${isDark ? 'border-white/15 text-slate-500' : 'border-[#CFE6DE] text-slate-400'}`}>
                    <Lock className="h-4 w-4 shrink-0" />
                    {L('No section selected yet — pick one above to see its specific parts.', 'এখনো কোনো সেকশন বাছাই হয়নি — উপরে বেছে নিলে নির্দিষ্ট অংশগুলো দেখাবে।')}
                  </div>
                )}
              </div>

              {/* Step 3: font style + preview (disabled until a part is selected) */}
              <div aria-disabled={!target} className={`transition-all duration-300 ${target ? '' : 'pointer-events-none select-none opacity-45 saturate-50'}`}>
                <Row isDark={isDark} icon={<Type className="h-5 w-5" />} tint="bg-gradient-to-br from-violet-500 to-purple-700"
                  title={L('3. Font Style', '৩. ফন্ট স্টাইল')}
                  desc={target && group && part
                    ? L(`For: ${group.en} › ${part.en} — preview first, then save`, `যার জন্য: ${group.bn} › ${part.bn} — আগে প্রিভিউ, তারপর সেভ`)
                    : L('Select a section and a specific part first', 'আগে সেকশন ও নির্দিষ্ট অংশ বেছে নিন')}>
                  <FontStyleMenu value={draft.choice} onChange={(choice) => setDraft({ choice })} isDark={isDark} isBn={isBn} disabled={!target} label={L('Choose font style', 'ফন্ট স্টাইল বেছে নিন')} />
                </Row>
                <div className="px-3 pb-3">
                  <div data-font-preview style={draftStyle} className={`rounded-2xl border px-4 py-4 ${isDark ? 'border-white/10 bg-white/[0.03]' : 'border-[#E3EFEA] bg-[#FBFDFC]'}`}>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className={`text-[11px] font-extrabold uppercase tracking-wider ${sub}`}>
                        {target && group && part
                          ? L(`Preview — ${group.en} › ${part.en}`, `প্রিভিউ — ${group.bn} › ${part.bn}`)
                          : L('Preview', 'প্রিভিউ')}
                        <span className="ml-2 normal-case tracking-normal text-[#0B5E52] dark:text-teal-300">{fontNameFor(draft.choice)}</span>
                      </p>
                      <span className={`rounded-full px-2.5 py-1 text-[10px] font-extrabold ${!target
                        ? isDark ? 'bg-white/10 text-slate-400' : 'bg-slate-100 text-slate-500'
                        : dirty ? 'bg-amber-100 text-amber-700' : isDark ? 'bg-white/10 text-teal-300' : 'bg-[#E6F2EE] text-[#0B5E52]'}`}>
                        {!target ? L('Locked — select a part first', 'লক করা — আগে অংশ বেছে নিন') : dirty ? L('Not saved yet', 'এখনো সেভ হয়নি') : L('Saved', 'সেভ করা আছে')}
                      </span>
                    </div>
                    <p className="mt-2 font-bold leading-snug" style={draftStyle}>Aa Outlet Workflow — The quick brown fox 123</p>
                    <p lang="bn" className="mt-1 leading-relaxed" style={draftStyle}>আউটলেট ওয়ার্কফ্লো — বাংলা লেখার নমুনা ১২৩৪৫</p>
                    <p className={`mt-2 text-[11px] ${sub}`}>
                      {target
                        ? L(`Currently saved: ${fontNameFor(setting.choice)}`, `বর্তমানে সেভ করা: ${fontNameFor(setting.choice)}`)
                        : L('This preview unlocks after you select a specific part above.', 'উপরে নির্দিষ্ট অংশ বেছে নিলে এই প্রিভিউ চালু হবে।')}
                    </p>
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                      <ChoicePills isDark={isDark} label={L('Font Size', 'ফন্ট সাইজ')} value={draft.size} disabled={!target} onChange={(v) => setDraft({ size: v as FontSizeChoice })} options={[{ value: 'small', label: L('Small', 'ছোট') }, { value: 'medium', label: L('Medium', 'মাঝারি') }, { value: 'large', label: L('Large', 'বড়') }]} />
                      <div className="flex flex-wrap items-center gap-2">
                        <button type="button" disabled={!target} onClick={() => setDraft({ choice: 'default', size: 'medium' })} className={`flex items-center gap-1 rounded-full border px-3 py-2 text-[11px] font-extrabold transition-all ${target ? 'cursor-pointer hover:-translate-y-px' : 'cursor-not-allowed'} ${isDark ? 'border-white/15 text-slate-200' : 'border-[#DDE7E2] text-slate-600'}`}>
                          <RotateCcw className="h-3 w-3" />
                          {L('Reset', 'রিসেট')}
                        </button>
                        {dirty && (
                          <button type="button" onClick={() => setFontDraft(null)} className={`cursor-pointer rounded-full border px-3.5 py-2 text-[11px] font-extrabold transition-all hover:-translate-y-px ${isDark ? 'border-white/15 text-slate-200' : 'border-[#DDE7E2] text-slate-600'}`}>
                            {L('Cancel', 'বাতিল')}
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={!dirty}
                          onClick={() => { setFont({ choice: draft.choice, size: draft.size }); setFontDraft(null); }}
                          className={`flex items-center gap-1.5 rounded-full px-4 py-2 text-[11px] font-extrabold text-white shadow transition-all ${dirty ? 'cursor-pointer bg-gradient-to-r from-[#0B5E52] to-[#0F766E] hover:-translate-y-px hover:shadow-md' : 'cursor-not-allowed bg-slate-300 opacity-60 dark:bg-slate-600'}`}
                        >
                          <Check className="h-3.5 w-3.5" />
                          {L('Save Font', 'ফন্ট সেভ করুন')}
                        </button>
                      </div>
                    </div>
                  </div>
                  {customized.length > 0 && (
                    <div className="mt-3 flex flex-wrap items-center gap-1.5">
                      <span className={`text-[11px] font-extrabold ${sub}`}>{L('Customized:', 'কাস্টমাইজ করা:')}</span>
                      {customized.map(({ group: g, part: pt }) => (
                        <button key={pt.id} type="button" onClick={() => { setFontSection(g.id); setFontArea(pt.id); setFontDraft(null); }} className={`cursor-pointer rounded-full px-2.5 py-1 text-[10px] font-extrabold transition-all hover:-translate-y-px ${pt.id === target ? 'bg-gradient-to-r from-[#0B5E52] to-[#0F766E] text-white shadow' : isDark ? 'bg-white/10 text-slate-200' : 'bg-[#E6F2EE] text-[#0B5E52]'}`}>
                          {isBn ? `${g.bn} › ${pt.bn}` : `${g.en} › ${pt.en}`}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </>
          );
        })()}
      </Section>

      {/* Security & session */}
      <Section anchor="security" isDark={isDark} icon={<ShieldCheck className="h-4.5 w-4.5" />} title={L('Security & Session', 'নিরাপত্তা ও সেশন')} desc={L('Your PIN and automatic logout', 'আপনার PIN ও অটো লগআউট')}>
        <Row anchor="session-timeout" isDark={isDark} icon={<Timer className="h-5 w-5" />} tint="bg-gradient-to-br from-rose-500 to-red-600" title={L('Session Timeout', 'সেশন টাইমআউট')} desc={L('Auto logout after this much inactivity', 'এতক্ষণ নিষ্ক্রিয় থাকলে অটো লগআউট হবে')}>
          <ChoicePills isDark={isDark} label={L('Session Timeout', 'সেশন টাইমআউট')} value={String(userPreferences.sessionTimeoutMinutes || 0)} onChange={(v) => updateUserPreferences({ sessionTimeoutMinutes: Number(v) })} options={[{ value: '0', label: L('Never', 'কখনো না') }, { value: '15', label: L('15 min', '১৫ মিনিট') }, { value: '30', label: L('30 min', '৩০ মিনিট') }, { value: '60', label: L('1 hour', '১ ঘণ্টা') }, { value: '120', label: L('2 hours', '২ ঘণ্টা') }]} />
        </Row>
        <Row anchor="change-pin" isDark={isDark} icon={<KeyRound className="h-5 w-5" />} tint="bg-gradient-to-br from-[#0E7490] to-cyan-700" title={L('Change PIN', 'PIN বদলানো')} desc={L('Set a new 4-digit login PIN', 'নতুন ৪-সংখ্যার লগইন PIN সেট করুন')}>
          <button type="button" onClick={() => { setPinOpen((v) => !v); setPinError(null); }} aria-expanded={pinOpen} className={`shrink-0 cursor-pointer rounded-full border px-3.5 py-2 text-xs font-extrabold transition-all hover:-translate-y-px hover:shadow-md ${isDark ? 'border-white/15 text-slate-100 hover:bg-white/5' : 'border-[#CFE6DE] bg-[#F0FAF7] text-[#0B5E52]'}`}>
            {pinOpen ? L('Close', 'বন্ধ করুন') : L('Change PIN', 'PIN বদলান')}
          </button>
        </Row>
        {pinOpen && (
          <form
            className="animate-tab-fade px-3 py-3"
            onSubmit={async (e) => {
              e.preventDefault();
              setPinError(null);
              if (!/^\d{4}$/.test(newPin)) { setPinError(L('PIN must be exactly 4 digits.', 'PIN ঠিক ৪ সংখ্যার হতে হবে।')); return; }
              if (newPin !== confirmPin) { setPinError(L('PINs do not match. Please re-enter.', 'দুইবার দেওয়া PIN মিলছে না। আবার লিখুন।')); return; }
              setPinSaving(true);
              const res = await changeCurrentUserPin(newPin);
              setPinSaving(false);
              if (res.success) { setNewPin(''); setConfirmPin(''); setPinOpen(false); }
              else setPinError(res.message || L('Could not save the PIN. Please try again.', 'PIN সংরক্ষণ করা যায়নি। আবার চেষ্টা করুন।'));
            }}
          >
            <div className="grid gap-3 sm:grid-cols-2">
              {([
                { label: L('New 4-Digit PIN', 'নতুন ৪-সংখ্যার PIN'), value: newPin, set: setNewPin },
                { label: L('Re-enter PIN', 'PINটি আবার লিখুন'), value: confirmPin, set: setConfirmPin },
              ]).map((field) => (
                <label key={field.label} className="block">
                  <span className={`mb-1 block text-[11px] font-bold ${sub}`}>{field.label}</span>
                  <input
                    type="password"
                    inputMode="numeric"
                    autoComplete="new-password"
                    maxLength={4}
                    placeholder="••••"
                    value={field.value}
                    onChange={(e) => field.set(e.target.value.replace(/[^0-9]/g, '').slice(0, 4))}
                    className={`w-full rounded-xl border px-3.5 py-2.5 text-center font-mono text-sm font-bold tracking-[0.5em] focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-400 ${isDark ? 'border-white/10 bg-white/5 text-white placeholder-slate-500' : 'border-[#DDE7E2] bg-[#F4FAF8] text-slate-900 placeholder-slate-400'}`}
                  />
                </label>
              ))}
            </div>
            {pinError && <p className="mt-2 text-xs font-bold text-rose-600">{pinError}</p>}
            <button type="submit" disabled={pinSaving} className="mt-3 cursor-pointer rounded-full bg-gradient-to-r from-[#0B5E52] to-[#0F766E] px-4 py-2 text-xs font-extrabold text-white shadow transition-all hover:-translate-y-px disabled:opacity-60">
              {pinSaving ? L('Saving…', 'সংরক্ষণ হচ্ছে…') : L('Save New PIN', 'নতুন PIN সংরক্ষণ করুন')}
            </button>
          </form>
        )}
      </Section>

      {/* Sound: master + every site sound individually */}
      <Section anchor="sound" isDark={isDark} icon={<Volume2 className="h-4.5 w-4.5" />} title={L('Sound Settings', 'সাউন্ড সেটিংস')} desc={L('Turn each sound on/off and choose a different sound for each place', 'প্রতিটা সাউন্ড আলাদা অন/অফ করুন ও প্রতিটা জায়গার জন্য আলাদা সাউন্ড বেছে নিন')}>
        <Row anchor="all-sounds" isDark={isDark} icon={<Volume2 className="h-5 w-5" />} tint="bg-gradient-to-br from-emerald-500 to-teal-600" title={L('All Sounds', 'সব সাউন্ড')} desc={L('Master switch for every sound on the site', 'সাইটের সব সাউন্ডের মূল সুইচ')}>
          <Toggle label={L('All Sounds', 'সব সাউন্ড')} checked={userPreferences.soundEffects} onChange={(v) => updateUserPreferences({ soundEffects: v })} />
        </Row>
        {([
          { key: 'login' as SoundKey, en: 'Login Sound', bn: 'লগইন সাউন্ড', den: 'Chime after a successful login', dbn: 'সফল লগইনের পরের চাইম', tint: 'bg-gradient-to-br from-[#0F766E] to-[#0B5E52]', icon: <KeyRound className="h-5 w-5" /> },
          { key: 'toast' as SoundKey, en: 'Toast Popup Sound', bn: 'টোস্ট পপআপ সাউন্ড', den: 'Pop sound with success/info/error messages', dbn: 'সফল/তথ্য/এরর মেসেজের পপ সাউন্ড', tint: 'bg-gradient-to-br from-cyan-500 to-sky-600', icon: <MessageSquare className="h-5 w-5" /> },
          { key: 'notification' as SoundKey, en: 'Notification Sound', bn: 'নোটিফিকেশন সাউন্ড', den: 'Bell chime for courier, prayer and reminders', dbn: 'কুরিয়ার, নামাজ ও রিমাইন্ডারের ঘণ্টার শব্দ', tint: 'bg-gradient-to-br from-amber-500 to-orange-600', icon: <Bell className="h-5 w-5" /> },
        ]).map((row) => {
          const setting = userPreferences.sounds?.[row.key] || { enabled: true, choice: 'default' as SoundChoice };
          const setSound = (patch: Partial<{ enabled: boolean; choice: SoundChoice }>) => {
            updateUserPreferences({
              sounds: { ...defaultUserPreferences.sounds, ...userPreferences.sounds, [row.key]: { ...setting, ...patch } },
              ...(row.key === 'notification' && patch.enabled !== undefined ? { notificationSound: patch.enabled } : {}),
            });
          };
          const previewChoice = (choice: SoundChoice) => {
            if (choice !== 'default') { playSoundPreset(choice); return; }
            if (row.key === 'login') playLoginSuccessSound(true);
            else if (row.key === 'toast') playToastSound('success', 'preview', true);
            else if (row.key === 'notification') void playNotificationSound(true);
            else playPandaSound('head', true);
          };
          const preview = () => previewChoice(setting.choice);
          return (
            <Row key={row.key} anchor={`sound-${row.key}`} isDark={isDark} icon={row.icon} tint={row.tint} title={L(row.en, row.bn)} desc={L(row.den, row.dbn)}>
              <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
                <SoundChoiceMenu options={SOUND_CHOICE_LABELS} isDark={isDark} isBn={isBn} disabled={!userPreferences.soundEffects || !setting.enabled} label={L(`Choose sound for ${row.en}`, `${row.bn}-এর সাউন্ড বেছে নিন`)} value={setting.choice} onChange={(choice) => setSound({ choice: choice as SoundChoice })} onPreview={(choice) => previewChoice(choice as SoundChoice)} />
                <button type="button" onClick={preview} aria-label={L(`Play ${row.en}`, `${row.bn} বাজিয়ে শুনুন`)} title={L('Play', 'বাজিয়ে শুনুন')} className={`flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border transition-all hover:-translate-y-px hover:shadow ${isDark ? 'border-white/10 bg-white/5 text-teal-300' : 'border-[#CFE6DE] bg-[#F0FAF7] text-[#0B5E52]'}`}>
                  <Play className="h-3.5 w-3.5" />
                </button>
                <Toggle label={L(row.en, row.bn)} disabled={!userPreferences.soundEffects} checked={setting.enabled} onChange={(v) => setSound({ enabled: v })} />
              </div>
            </Row>
          );
        })}
        {/* Bank card swipe: swipe-only sound list */}
        {(() => {
          const setting = userPreferences.sounds?.cardSwipe || { enabled: true, choice: 'default' as SoundChoice };
          const choice: SwipeSoundChoice = userPreferences.cardSwipeSound || 'default';
          return (
            <Row anchor="sound-swipe" isDark={isDark} icon={<Layers className="h-5 w-5" />} tint="bg-gradient-to-br from-fuchsia-500 to-purple-600" title={L('Bank Card Swipe Sound', 'ব্যাংক কার্ড সোয়াইপ সাউন্ড')} desc={L('Swipe sounds when swiping dashboard bank cards — listen with the play button, then pick one', 'ড্যাশবোর্ডের ব্যাংক কার্ড সোয়াইপের শব্দ — প্লে বাটনে শুনে পছন্দেরটা বেছে নিন')}>
              <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
                <SoundChoiceMenu options={SWIPE_SOUND_LABELS} isDark={isDark} isBn={isBn} disabled={!userPreferences.soundEffects || !setting.enabled} label={L('Choose bank card swipe sound', 'ব্যাংক কার্ড সোয়াইপ সাউন্ড বেছে নিন')} value={choice} onChange={(v) => updateUserPreferences({ cardSwipeSound: v as SwipeSoundChoice })} onPreview={(v) => previewCardSwipeSound(v as SwipeSoundChoice)} />
                <button type="button" onClick={() => previewCardSwipeSound(choice)} aria-label={L('Play Bank Card Swipe Sound', 'ব্যাংক কার্ড সোয়াইপ সাউন্ড বাজিয়ে শুনুন')} title={L('Play', 'বাজিয়ে শুনুন')} className={`flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border transition-all hover:-translate-y-px hover:shadow ${isDark ? 'border-white/10 bg-white/5 text-teal-300' : 'border-[#CFE6DE] bg-[#F0FAF7] text-[#0B5E52]'}`}>
                  <Play className="h-3.5 w-3.5" />
                </button>
                <Toggle label={L('Bank Card Swipe Sound', 'ব্যাংক কার্ড সোয়াইপ সাউন্ড')} disabled={!userPreferences.soundEffects} checked={setting.enabled} onChange={(v) => updateUserPreferences({ sounds: { ...defaultUserPreferences.sounds, ...userPreferences.sounds, cardSwipe: { ...setting, enabled: v } } })} />
              </div>
            </Row>
          );
        })()}
        {/* Panda touch: panda sound list + a separate sound per body part */}
        {(() => {
          const setting = userPreferences.sounds?.panda || { enabled: true, choice: 'default' as SoundChoice };
          const partSounds: Record<PandaPart, PandaSoundChoice> = { ...defaultUserPreferences.pandaPartSounds, ...userPreferences.pandaPartSounds };
          const values = PANDA_PART_LABELS.map(({ part }) => partSounds[part]);
          const common = values.every((v) => v === values[0]) ? values[0] : null;
          const setAllParts = (choice: PandaSoundChoice) => updateUserPreferences({
            pandaPartSounds: Object.fromEntries(PANDA_PART_LABELS.map(({ part }) => [part, choice])) as Record<PandaPart, PandaSoundChoice>,
          });
          const setPart = (part: PandaPart, choice: PandaSoundChoice) => updateUserPreferences({
            pandaPartSounds: { ...partSounds, [part]: choice },
          });
          const playBtn = (onClick: () => void, label: string) => (
            <button type="button" onClick={onClick} aria-label={label} title={L('Play', 'বাজিয়ে শুনুন')} className={`flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full border transition-all hover:-translate-y-px hover:shadow ${isDark ? 'border-white/10 bg-white/5 text-teal-300' : 'border-[#CFE6DE] bg-[#F0FAF7] text-[#0B5E52]'}`}>
              <Play className="h-3.5 w-3.5" />
            </button>
          );
          return (
            <>
              <Row anchor="sound-panda" isDark={isDark} icon={<PawPrint className="h-5 w-5" />} tint="bg-gradient-to-br from-slate-700 to-slate-900" title={L('Panda Touch Sound', 'পান্ডা ছোঁয়ার সাউন্ড')} desc={L('Cute panda sounds when touching the login panda — pick one for all parts, or set each body part below', 'লগইন পান্ডাকে ছুঁলে মিষ্টি পান্ডা সাউন্ড — সব অংশের জন্য একটা বেছে নিন, অথবা নিচে প্রতিটা অংশের আলাদা সাউন্ড দিন')}>
                <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
                  <SoundChoiceMenu options={PANDA_SOUND_LABELS} isDark={isDark} isBn={isBn} disabled={!userPreferences.soundEffects || !setting.enabled} label={L('Choose panda sound for all parts', 'সব অংশের জন্য পান্ডা সাউন্ড বেছে নিন')} value={common || 'default'} displayLabel={common ? undefined : L('Mixed (per part)', 'মিশ্র (অংশ অনুযায়ী)')} onChange={(choice) => setAllParts(choice as PandaSoundChoice)} onPreview={(choice) => previewPandaSound(choice as PandaSoundChoice, 'head')} />
                  {playBtn(() => previewPandaSound(common || partSounds.head, 'head'), L('Play Panda Touch Sound', 'পান্ডা ছোঁয়ার সাউন্ড বাজিয়ে শুনুন'))}
                  <Toggle label={L('Panda Touch Sound', 'পান্ডা ছোঁয়ার সাউন্ড')} disabled={!userPreferences.soundEffects} checked={setting.enabled} onChange={(v) => updateUserPreferences({ sounds: { ...defaultUserPreferences.sounds, ...userPreferences.sounds, panda: { ...setting, enabled: v } } })} />
                </div>
              </Row>
              <div id="pref-sound-panda-parts" data-pref-anchor="sound-panda-parts" className="scroll-mt-[196px] rounded-2xl px-3 pb-3 transition-all duration-500">
                <button type="button" aria-expanded={pandaPartsOpen} onClick={() => setPandaPartsOpen((v) => !v)} className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-left transition-all hover:-translate-y-px hover:shadow ${isDark ? 'border-white/10 bg-white/5 text-white' : 'border-[#CFE6DE] bg-gradient-to-r from-[#F0FAF7] to-white text-slate-800'}`}>
                  <span className="flex items-center gap-2.5">
                    <PawPrint className="h-4 w-4 text-teal-600" />
                    <span>
                      <span className="block text-xs font-extrabold">{L('Sound per body part', 'শরীরের অংশ অনুযায়ী সাউন্ড')}</span>
                      <span className={`block text-[11px] ${sub}`}>{L('Head, ears, cheeks, belly, arms and feet — each part its own sound', 'মাথা, কান, গাল, পেট, হাত ও পা — প্রতিটা অংশের আলাদা সাউন্ড')}</span>
                    </span>
                  </span>
                  <ChevronDown className={`h-4 w-4 shrink-0 text-teal-600 transition-transform duration-300 ${pandaPartsOpen ? 'rotate-180' : ''}`} />
                </button>
                {pandaPartsOpen && (
                  <div className="animate-tab-fade mt-3 grid gap-2 sm:grid-cols-2">
                    {PANDA_PART_LABELS.map((item) => (
                      <div key={item.part} className={`flex items-center justify-between gap-3 rounded-2xl border p-3 ${isDark ? 'border-white/10 bg-white/[0.03]' : 'border-[#E3EFEA] bg-[#FBFDFC]'}`}>
                        <div className="flex min-w-0 items-center gap-2.5">
                          <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white shadow-md ${item.tint}`}><PawPrint className="h-4 w-4" /></div>
                          <div className="min-w-0">
                            <h4 className="text-xs font-extrabold leading-tight">{L(item.en, item.bn)}</h4>
                            <p className={`mt-0.5 text-[11px] leading-snug ${sub}`}>{L(item.den, item.dbn)}</p>
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-1.5">
                          <SoundChoiceMenu options={PANDA_SOUND_LABELS} isDark={isDark} isBn={isBn} disabled={!userPreferences.soundEffects || !setting.enabled} label={L(`Choose sound for panda ${item.en}`, `পান্ডার ${item.bn}-এর সাউন্ড বেছে নিন`)} value={partSounds[item.part]} onChange={(choice) => setPart(item.part, choice as PandaSoundChoice)} onPreview={(choice) => previewPandaSound(choice as PandaSoundChoice, item.part)} />
                          {playBtn(() => previewPandaSound(partSounds[item.part], item.part), L(`Play panda ${item.en} sound`, `পান্ডার ${item.bn}-এর সাউন্ড বাজিয়ে শুনুন`))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          );
        })()}
      </Section>

      {/* Notifications & reminders: every notification setting lives
          here once; the section dropdown only filters which of them
          are shown, so nothing is ever duplicated. */}
      <Section anchor="notifications" isDark={isDark} icon={<Bell className="h-4.5 w-4.5" />} title={L('Notifications & Reminders', 'নোটিফিকেশন ও রিমাইন্ডার')} desc={L('Pick a section to see only its notification options, or All Sections for everything', 'সেকশন বেছে শুধু ঐ সেকশনের নোটিফিকেশন অপশন দেখুন, অথবা সব দেখতে সব সেকশন বেছে নিন')}>
        <Row anchor="notif-section" isDark={isDark} icon={<LayoutDashboard className="h-5 w-5" />} tint="bg-gradient-to-br from-[#0F766E] to-[#0B5E52]" title={L('Notification Section', 'নোটিফিকেশনের সেকশন')} desc={notifSection === 'all' ? L('Showing notification options for all sections', 'সব সেকশনের নোটিফিকেশন অপশন দেখাচ্ছে') : L(`Showing notification options for: ${sections.find((sec) => sec.id === notifSection)?.en || ''}`, `নোটিফিকেশন অপশন দেখাচ্ছে: ${sections.find((sec) => sec.id === notifSection)?.bn || ''}`)}>
          <SectionSelectMenu
            options={[{ id: 'all', en: 'All Sections', bn: 'সব সেকশন', icon: Bell, tint: 'from-[#0F766E] to-[#0B5E52]' }, ...sections]}
            value={notifSection}
            onChange={setNotifSection}
            isDark={isDark}
            isBn={isBn}
            label={L('Choose section for notification settings', 'নোটিফিকেশন সেটিংসের সেকশন বেছে নিন')}
          />
        </Row>
        {([
            { id: 'toast', sections: ['dashboard','cheque_cards','note_rule','settings'], node: (
        <Row anchor="toast-popups" className="animate-tab-fade" isDark={isDark} icon={<MessageSquare className="h-5 w-5" />} tint="bg-gradient-to-br from-cyan-500 to-sky-600" title={L('Toast Popups', 'টোস্ট পপআপ')} desc={L('Small success/info messages at the bottom-right (errors always show)', 'নিচে ডানদিকে ছোট সফল/তথ্য মেসেজ (এরর সবসময় দেখাবে)')}>
          <Toggle label={L('Toast Popups', 'টোস্ট পপআপ')} checked={userPreferences.toastPopups !== false} onChange={(v) => updateUserPreferences({ toastPopups: v })} />
        </Row>
            ) },
            { id: 'duration', sections: ['dashboard','cheque_cards','note_rule','settings'], node: (
        <Row anchor="toast-duration" className="animate-tab-fade" isDark={isDark} icon={<Clock3 className="h-5 w-5" />} tint="bg-gradient-to-br from-sky-500 to-blue-600" title={L('Toast Duration', 'টোস্ট কতক্ষণ থাকবে')} desc={L('How long popup messages stay on screen', 'পপআপ মেসেজ কত সেকেন্ড স্ক্রিনে থাকবে')}>
          <ChoicePills isDark={isDark} label={L('Toast Duration', 'টোস্ট কতক্ষণ থাকবে')} value={String(userPreferences.toastDurationSeconds || 4)} onChange={(v) => updateUserPreferences({ toastDurationSeconds: Number(v) })} options={[{ value: '2', label: L('2 sec', '২ সেকেন্ড') }, { value: '4', label: L('4 sec', '৪ সেকেন্ড') }, { value: '6', label: L('6 sec', '৬ সেকেন্ড') }, { value: '8', label: L('8 sec', '৮ সেকেন্ড') }]} />
        </Row>
            ) },
            { id: 'welcome', sections: ['dashboard','profile','settings'], node: (
        <Row anchor="welcome" className="animate-tab-fade" isDark={isDark} icon={<Sparkles className="h-5 w-5" />} tint="bg-gradient-to-br from-violet-500 to-purple-600" title={L('Welcome Message', 'স্বাগতম মেসেজ')} desc={L('Welcome popup after login', 'লগইনের পর স্বাগতম পপআপ')}>
          <Toggle label={L('Welcome Message', 'স্বাগতম মেসেজ')} checked={userPreferences.welcomeMessage !== false} onChange={(v) => updateUserPreferences({ welcomeMessage: v })} />
        </Row>
            ) },
            { id: 'prayer', sections: ['dashboard','profile'], node: (
        <Row anchor="prayer" className="animate-tab-fade" isDark={isDark} icon={<Moon className="h-5 w-5" />} tint="bg-gradient-to-br from-indigo-600 to-violet-700" title={L('Prayer Time Notification', 'নামাজের সময় নোটিফিকেশন')} desc={L('10 minutes before each prayer: popup + sound in any section, bell notification, and the dashboard panda says it too (Jumma on Friday)', 'প্রতিটা নামাজের ১০ মিনিট আগে: যেকোনো সেকশনে পপআপ + সাউন্ড, বেল নোটিফিকেশন, ড্যাশবোর্ডে পান্ডাও বলবে (শুক্রবার জুমা)')}>
          <Toggle label={L('Prayer Time Notification', 'নামাজের সময় নোটিফিকেশন')} checked={userPreferences.prayerNotification !== false} onChange={(v) => updateUserPreferences({ prayerNotification: v })} />
        </Row>
            ) },
            { id: 'work', sections: ['dashboard','loan_accounts','denomination_segregation','cash_transfer','supporting','courier_section'], node: (
        <Row anchor="work-reminder" className="animate-tab-fade" isDark={isDark} icon={<Briefcase className="h-5 w-5" />} tint="bg-gradient-to-br from-rose-500 to-pink-600" title={L('Work Reminder', 'কাজের সময় রিমাইন্ডার')} desc={L('30 minutes before office end, reminds about pending work', 'অফিস শেষের ৩০ মিনিট আগে পেন্ডিং কাজের কথা মনে করিয়ে দেবে')}>
          <Toggle label={L('Work Reminder', 'কাজের সময় রিমাইন্ডার')} checked={userPreferences.workReminder !== false} onChange={(v) => updateUserPreferences({ workReminder: v })} />
        </Row>
            ) },
            { id: 'daily', sections: ['dashboard','loan_accounts','denomination_segregation','cash_transfer','supporting','courier_section'], node: (
        <Row anchor="daily-cutoff" className="animate-tab-fade" isDark={isDark} icon={<AlarmClock className="h-5 w-5" />} tint="bg-gradient-to-br from-orange-500 to-amber-600" title={L('Daily Cutoff Reminder', 'দৈনিক কাটঅফ রিমাইন্ডার')} desc={L('At office end time, reminder to complete the daily outlet batch', 'অফিস শেষের সময়ে দৈনিক আউটলেট ব্যাচ শেষ করার রিমাইন্ডার')}>
          <Toggle label={L('Daily Cutoff Reminder', 'দৈনিক কাটঅফ রিমাইন্ডার')} checked={userPreferences.dailyReminder !== false} onChange={(v) => updateUserPreferences({ dailyReminder: v })} />
        </Row>
            ) },
            { id: 'sunday', sections: ['courier_section'], node: (
        <Row anchor="sunday-courier" className="animate-tab-fade" isDark={isDark} icon={<Truck className="h-5 w-5" />} tint="bg-gradient-to-br from-[#0CA6A0] to-teal-600" title={L('Sunday Courier Reminder', 'রবিবার কুরিয়ার রিমাইন্ডার')} desc={L('Saturday 6:00 PM reminder to arrange files for Sunday courier', 'শনিবার সন্ধ্যা ৬টায় রবিবারের কুরিয়ারের ফাইল গুছিয়ে রাখার রিমাইন্ডার')}>
          <Toggle label={L('Sunday Courier Reminder', 'রবিবার কুরিয়ার রিমাইন্ডার')} checked={userPreferences.sundayCourierReminder !== false} onChange={(v) => updateUserPreferences({ sundayCourierReminder: v })} />
        </Row>
            ) },
            { id: 'courierPending', sections: ['courier_section'], node: (
        <Row anchor="courier-warning" className="animate-tab-fade" isDark={isDark} icon={<AlarmClock className="h-5 w-5" />} tint="bg-gradient-to-br from-red-500 to-rose-600" title={L('Courier Pending Warning', 'কুরিয়ার পেন্ডিং সতর্কতা')} desc={L(`Notify when a courier file stays pending this long (now: ${userPreferences.courierPendingWarningDays || 6} days)`, `কুরিয়ার ফাইল এতদিন পেন্ডিং থাকলে নোটিফিকেশন আসবে (এখন: ${userPreferences.courierPendingWarningDays || 6} দিন)`)}>
          <ChoicePills isDark={isDark} label={L('Courier Pending Warning', 'কুরিয়ার পেন্ডিং সতর্কতা')} value={String(userPreferences.courierPendingWarningDays || 6)} onChange={(v) => updateUserPreferences({ courierPendingWarningDays: Number(v) })} options={[{ value: '3', label: L('3 days', '৩ দিন') }, { value: '5', label: L('5 days', '৫ দিন') }, { value: '6', label: L('6 days', '৬ দিন') }, { value: '7', label: L('7 days', '৭ দিন') }]} />
        </Row>
            ) },
            { id: 'sms', sections: ['cheque_cards'], node: (
        <Row anchor="sms" className="animate-tab-fade" isDark={isDark} icon={<Smartphone className="h-5 w-5" />} tint="bg-gradient-to-br from-green-500 to-emerald-600" title={L('SMS Handover Alerts', 'গ্রাহক এসএমএস নোটিফিকেশন')} desc={L('Customer SMS confirmation on cheque/card delivery', 'চেক/কার্ড ডেলিভারিতে গ্রাহককে এসএমএস নিশ্চিতকরণ')}>
          <Toggle label={L('SMS Handover Alerts', 'গ্রাহক এসএমএস নোটিফিকেশন')} checked={userPreferences.smsAlerts} onChange={(v) => updateUserPreferences({ smsAlerts: v })} />
        </Row>
            ) },
            { id: 'email', sections: ['cheque_cards','loan_accounts','cash_transfer','supporting','courier_section','profile'], node: (
        <Row anchor="email" className="animate-tab-fade" isDark={isDark} icon={<Mail className="h-5 w-5" />} tint="bg-gradient-to-br from-indigo-500 to-violet-600" title={L('Email Notifications', 'ইমেইল নোটিফিকেশন')} desc={L('Important outlet notices by email', 'গুরুত্বপূর্ণ আউটলেট নোটিস ইমেইলে')}>
          <Toggle label={L('Email Notifications', 'ইমেইল নোটিফিকেশন')} checked={userPreferences.emailNotifications} onChange={(v) => updateUserPreferences({ emailNotifications: v })} />
        </Row>
            ) },
        ] as Array<{ id: string; sections: string[]; node: React.ReactElement }>)
          .filter((r) => notifSection === 'all' || r.sections.includes(notifSection))
          .map((r) => React.cloneElement(r.node, { key: `${notifSection}-${r.id}` }))}
      </Section>

      {/* Dashboard, panda & work time */}
      <Section anchor="dashboard" isDark={isDark} icon={<LayoutDashboard className="h-4.5 w-4.5" />} title={L('Dashboard, Panda & Work Time', 'ড্যাশবোর্ড, পান্ডা ও কাজের সময়')} desc={L('Panda visits and your office end time', 'পান্ডার আসা ও অফিস শেষের সময়')}>
        <Row anchor="calendar-panda" isDark={isDark} icon={<PawPrint className="h-5 w-5" />} tint="bg-gradient-to-br from-slate-700 to-slate-900" title={L('Calendar Panda', 'ক্যালেন্ডার পান্ডা')} desc={L('Panda visits beside the dashboard calendar', 'ড্যাশবোর্ড ক্যালেন্ডারের পাশে পান্ডার আসা')}>
          <Toggle label={L('Calendar Panda', 'ক্যালেন্ডার পান্ডা')} checked={userPreferences.pandaEnabled !== false} onChange={(v) => updateUserPreferences({ pandaEnabled: v })} />
        </Row>
        <Row anchor="panda-speech" isDark={isDark} icon={<MessageSquare className="h-5 w-5" />} tint="bg-gradient-to-br from-teal-500 to-cyan-600" title={L('Panda Speech Bubble', 'পান্ডার কথা বাবল')} desc={L('Short messages the panda says while leaning', 'হেলান দিয়ে পান্ডার ছোট ছোট কথা')}>
          <Toggle label={L('Panda Speech Bubble', 'পান্ডার কথা বাবল')} disabled={userPreferences.pandaEnabled === false} checked={userPreferences.pandaSpeech !== false} onChange={(v) => updateUserPreferences({ pandaSpeech: v })} />
        </Row>
        <Row anchor="panda-interval" isDark={isDark} icon={<Timer className="h-5 w-5" />} tint="bg-gradient-to-br from-emerald-500 to-green-600" title={L('Panda Visit Interval', 'পান্ডা কতক্ষণ পরপর আসবে')} desc={L('How often the panda visits the dashboard calendar', 'ড্যাশবোর্ড ক্যালেন্ডারে পান্ডা কতক্ষণ পরপর আসবে')}>
          <ChoicePills isDark={isDark} label={L('Panda Visit Interval', 'পান্ডা কতক্ষণ পরপর আসবে')} value={String(userPreferences.pandaIntervalSeconds || 30)} onChange={(v) => updateUserPreferences({ pandaIntervalSeconds: Number(v) })} options={[{ value: '30', label: L('30 sec', '৩০ সেকেন্ড') }, { value: '60', label: L('1 min', '১ মিনিট') }, { value: '120', label: L('2 min', '২ মিনিট') }]} />
        </Row>
        <Row anchor="card-rotate" isDark={isDark} icon={<Layers className="h-5 w-5" />} tint="bg-gradient-to-br from-fuchsia-500 to-purple-600" title={L('Bank Card Auto-Rotate', 'ব্যাংক কার্ড অটো ঘূর্ণন')} desc={L('Stacked dashboard cards rotate every 5 seconds', 'ড্যাশবোর্ডের কার্ড প্রতি ৫ সেকেন্ডে ঘুরবে')}>
          <Toggle label={L('Bank Card Auto-Rotate', 'ব্যাংক কার্ড অটো ঘূর্ণন')} checked={userPreferences.cardAutoRotate !== false} onChange={(v) => updateUserPreferences({ cardAutoRotate: v })} />
        </Row>
        <Row anchor="office-end" isDark={isDark} icon={<Clock3 className="h-5 w-5" />} tint="bg-gradient-to-br from-[#0E7490] to-cyan-700" title={L('Office End Time', 'অফিস শেষের সময়')} desc={L('Panda lines and work reminders follow this time', 'পান্ডার কথা ও কাজের রিমাইন্ডার এই সময় অনুযায়ী হবে')}>
          <ChoicePills isDark={isDark} label={L('Office End Time', 'অফিস শেষের সময়')} value={userPreferences.officeEndTime || '17:00'} onChange={(v) => updateUserPreferences({ officeEndTime: v })} options={[{ value: '16:30', label: L('4:30 PM', 'বিকাল ৪:৩০') }, { value: '17:00', label: L('5:00 PM', 'বিকাল ৫:০০') }, { value: '17:30', label: L('5:30 PM', 'বিকাল ৫:৩০') }, { value: '18:00', label: L('6:00 PM', 'সন্ধ্যা ৬:০০') }]} />
        </Row>
        <Row anchor="section-after-login" isDark={isDark} icon={<Home className="h-5 w-5" />} tint="bg-gradient-to-br from-[#0E7490] to-cyan-700" title={L('Section After Login', 'লগইনের পরের সেকশন')} desc={L(`Next login opens: ${startSection.en}`, `পরের লগইনে খুলবে: ${startSection.bn}`)}>
          <SectionSelectMenu
            options={sections}
            value={startSection.id}
            onChange={(id) => updateUserPreferences({ defaultSection: id })}
            isDark={isDark}
            isBn={isBn}
            label={L('Choose section after login', 'লগইনের পরের সেকশন বেছে নিন')}
            isEnabled={(id) => isSectionEnabledForMe(id)}
          />
        </Row>
      </Section>

      {/* Data & refresh */}
      <Section anchor="data" isDark={isDark} icon={<RefreshCw className="h-4.5 w-4.5" />} title={L('Data & Refresh', 'ডাটা ও রিফ্রেশ')} desc={L('Keep your data fresh automatically', 'ডাটা নিজে নিজে হালনাগাদ থাকবে')}>
        <Row anchor="auto-refresh" isDark={isDark} icon={<RefreshCw className="h-5 w-5" />} tint="bg-gradient-to-br from-teal-500 to-emerald-600" title={L('Auto Refresh', 'অটো রিফ্রেশ')} desc={L('Data refreshes by itself after this interval', 'এই সময় পরপর ডাটা নিজে রিফ্রেশ হবে')}>
          <ChoicePills isDark={isDark} label={L('Auto Refresh', 'অটো রিফ্রেশ')} value={String(userPreferences.autoRefreshMinutes || 0)} onChange={(v) => updateUserPreferences({ autoRefreshMinutes: Number(v) })} options={[{ value: '0', label: L('Off', 'বন্ধ') }, { value: '1', label: L('1 min', '১ মিনিট') }, { value: '5', label: L('5 min', '৫ মিনিট') }, { value: '10', label: L('10 min', '১০ মিনিট') }, { value: '15', label: L('15 min', '১৫ মিনিট') }]} />
        </Row>
      </Section>

      {/* Scope + reset */}
      <div id="pref-reset" data-pref-anchor="reset" className={`flex scroll-mt-[196px] items-start gap-3 rounded-[24px] border p-5 transition-all duration-500 ${card}`}>
        <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-teal-600" />
        <div className="min-w-0 flex-1">
          <strong className="block text-[13px] font-bold">{L('Restricted User Scope', 'ইউজার অপারেশনাল স্কোপ')}</strong>
          <p className={`mt-0.5 text-[11px] leading-relaxed ${sub}`}>
            {L('Database architecture, user authorization, and admin delegations are strictly locked to Central Operations. Your preferences above are saved on this browser and stay after refresh and re-login.',
              'ডাটাবেজ, ইউজার এক্সেস ও অ্যাডমিন ডেলিগেশন শুধুমাত্র সেন্ট্রাল অপারেশন্স থেকে নিয়ন্ত্রিত হয়। উপরের পছন্দগুলো এই ব্রাউজারে সেভ থাকে — রিফ্রেশ ও আবার লগইনের পরও থাকবে।')}
          </p>
          <div className="mt-3">
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className={`flex cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-bold transition-all hover:-translate-y-px ${isDark ? 'border-white/15 text-slate-200 hover:bg-white/5' : 'border-[#DDE7E2] text-slate-700 hover:bg-[#F4FAF8]'}`}
              >
                <RotateCcw className="h-3.5 w-3.5" />
                {L('Reset all preferences', 'সব পছন্দ রিসেট করুন')}
              </button>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold text-rose-600">{L('Reset everything to default?', 'সবকিছু ডিফল্টে ফিরিয়ে নেবেন?')}</span>
                <button
                  type="button"
                  onClick={() => { updateUserPreferences({ ...defaultUserPreferences }); setConfirmReset(false); }}
                  className="cursor-pointer rounded-full bg-gradient-to-r from-rose-500 to-red-600 px-3.5 py-2 text-xs font-bold text-white shadow transition-all hover:-translate-y-px"
                >
                  {L('Yes, reset', 'হ্যাঁ, রিসেট করুন')}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className={`cursor-pointer rounded-full border px-3.5 py-2 text-xs font-bold ${isDark ? 'border-white/15 text-slate-200' : 'border-[#DDE7E2] text-slate-700'}`}
                >
                  {L('Cancel', 'বাতিল')}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
