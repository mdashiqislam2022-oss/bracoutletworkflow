import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import confetti from 'canvas-confetti';
import { useApp } from '../../context/AppContext';
import { playLoginSuccessSound } from '../../lib/loginSound';
import { playPandaSound } from '../../lib/pandaSound';
import {
  ShieldCheck,
  Building2,
  Mail,
  Lock,
  ArrowRight,
  Loader2,
  UserCheck,
  AlertCircle,
  Phone,
  User,
  Eye,
  EyeOff,
  AtSign,
  CheckCircle2,
  ChevronLeft,
  RotateCcw,
  Send,
  Hash,
  FileText,
  Clock,
  PartyPopper,
  MapPin,
  ChevronDown,
  Search,
  Check,
  UserPlus,
  LogIn
} from 'lucide-react';

type AuthViewMode = 'USER_LOGIN' | 'USER_SIGNUP' | 'USER_FORGOT' | 'USER_FORGOT_SUCCESS';

// Auth-page-only typography: modern banking look, Bangla-safe fallback
const AUTH_FONT = "'Manrope', 'Hind Siliguri', 'Noto Sans Bengali', 'Plus Jakarta Sans', sans-serif";
const AUTH_TITLE_FONT = "'Sora', 'Hind Siliguri', 'Noto Sans Bengali', 'Manrope', sans-serif";

// Banking logo mark (auth page only, Design No. 3): teal gradient tile, white bank columns under a roofline
const BankLogo: React.FC<{ className?: string; iconClassName?: string }> = ({ className = 'w-9 h-9 rounded-xl', iconClassName = 'w-5 h-5' }) => (
  <div className={`relative overflow-hidden bg-gradient-to-br from-[#14B8A6] via-[#0F766E] to-[#0B3B39] text-white flex items-center justify-center shrink-0 shadow-[0_6px_16px_rgba(11,59,57,0.40)] ring-1 ring-white/30 ${className}`}>
    <span className="absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/25 to-transparent pointer-events-none" />
    <svg className={`relative ${iconClassName}`} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 2.6 21.4 8.2c.5.3.3 1.1-.3 1.1H2.9c-.6 0-.8-.8-.3-1.1L12 2.6Z" />
      <rect x="4.6" y="11" width="2.3" height="6.4" rx="0.7" />
      <rect x="10.85" y="11" width="2.3" height="6.4" rx="0.7" />
      <rect x="17.1" y="11" width="2.3" height="6.4" rx="0.7" />
      <rect x="3.2" y="18.6" width="17.6" height="1.9" rx="0.95" />
    </svg>
  </div>
);

const BANGLADESH_DISTRICTS = [
  'Bagerhat', 'Bandarban', 'Barguna', 'Barishal', 'Bhola', 'Bogura', 'Brahmanbaria',
  'Chandpur', 'Chapainawabganj', 'Chattogram', 'Chuadanga', "Cox's Bazar", 'Cumilla',
  'Dhaka', 'Dinajpur', 'Faridpur', 'Feni', 'Gaibandha', 'Gazipur', 'Gopalganj',
  'Habiganj', 'Jamalpur', 'Jashore', 'Jhalokati', 'Jhenaidah', 'Joypurhat',
  'Khagrachhari', 'Khulna', 'Kishoreganj', 'Kurigram', 'Kushtia',
  'Lakshmipur', 'Lalmonirhat', 'Madaripur', 'Magura', 'Manikganj', 'Meherpur',
  'Moulvibazar', 'Munshiganj', 'Mymensingh', 'Naogaon', 'Narail', 'Narayanganj',
  'Narsingdi', 'Natore', 'Netrokona', 'Nilphamari', 'Noakhali', 'Pabna',
  'Panchagarh', 'Patuakhali', 'Pirojpur', 'Rajbari', 'Rajshahi', 'Rangamati',
  'Rangpur', 'Satkhira', 'Shariatpur', 'Sherpur', 'Sirajganj', 'Sunamganj',
  'Sylhet', 'Tangail', 'Thakurgaon'
];

const DISTRICT_NAMES_BN: Record<string, string> = {
  'Bagerhat': 'বাগেরহাট', 'Bandarban': 'বান্দরবান', 'Barguna': 'বরগুনা', 'Barishal': 'বরিশাল',
  'Bhola': 'ভোলা', 'Bogura': 'বগুড়া', 'Brahmanbaria': 'ব্রাহ্মণবাড়িয়া', 'Chandpur': 'চাঁদপুর',
  'Chapainawabganj': 'চাঁপাইনবাবগঞ্জ', 'Chattogram': 'চট্টগ্রাম', 'Chuadanga': 'চুয়াডাঙ্গা',
  "Cox's Bazar": 'কক্সবাজার', 'Cumilla': 'কুমিল্লা', 'Dhaka': 'ঢাকা', 'Dinajpur': 'দিনাজপুর',
  'Faridpur': 'ফরিদপুর', 'Feni': 'ফেনী', 'Gaibandha': 'গাইবান্ধা', 'Gazipur': 'গাজীপুর',
  'Gopalganj': 'গোপালগঞ্জ', 'Habiganj': 'হবিগঞ্জ', 'Jamalpur': 'জামালপুর', 'Jashore': 'যশোর',
  'Jhalokati': 'ঝালকাঠি', 'Jhenaidah': 'ঝিনাইদহ', 'Joypurhat': 'জয়পুরহাট',
  'Khagrachhari': 'খাগড়াছড়ি', 'Khulna': 'খুলনা', 'Kishoreganj': 'কিশোরগঞ্জ', 'Kurigram': 'কুড়িগ্রাম',
  'Kushtia': 'কুষ্টিয়া', 'Lakshmipur': 'লক্ষ্মীপুর', 'Lalmonirhat': 'লালমনিরহাট', 'Madaripur': 'মাদারীপুর',
  'Magura': 'মাগুরা', 'Manikganj': 'মানিকগঞ্জ', 'Meherpur': 'মেহেরপুর', 'Moulvibazar': 'মৌলভীবাজার',
  'Munshiganj': 'মুন্সীগঞ্জ', 'Mymensingh': 'ময়মনসিংহ', 'Naogaon': 'নওগাঁ', 'Narail': 'নড়াইল',
  'Narayanganj': 'নারায়ণগঞ্জ', 'Narsingdi': 'নরসিংদী', 'Natore': 'নাটোর', 'Netrokona': 'নেত্রকোণা',
  'Nilphamari': 'নীলফামারী', 'Noakhali': 'নোয়াখালী', 'Pabna': 'পাবনা', 'Panchagarh': 'পঞ্চগড়',
  'Patuakhali': 'পটুয়াখালী', 'Pirojpur': 'পিরোজপুর', 'Rajbari': 'রাজবাড়ী', 'Rajshahi': 'রাজশাহী',
  'Rangamati': 'রাঙ্গামাটি', 'Rangpur': 'রংপুর', 'Satkhira': 'সাতক্ষীরা', 'Shariatpur': 'শরীয়তপুর',
  'Sherpur': 'শেরপুর', 'Sirajganj': 'সিরাজগঞ্জ', 'Sunamganj': 'সুনামগঞ্জ', 'Sylhet': 'সিলেট',
  'Tangail': 'টাঙ্গাইল', 'Thakurgaon': 'ঠাকুরগাঁও'
};



const DistrictDropdown: React.FC<{
  value: string;
  onChange: (v: string) => void;
  isDark: boolean;
  isBn: boolean;
}> = ({ value, onChange, isDark, isBn }) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [highlight, setHighlight] = useState(0);
  const rootRef = React.useRef<HTMLDivElement>(null);
  const searchRef = React.useRef<HTMLInputElement>(null);
  const listRef = React.useRef<HTMLDivElement>(null);

  const label = (d: string) => (isBn ? (DISTRICT_NAMES_BN[d] || d) : d);
  const filtered = BANGLADESH_DISTRICTS.filter((d) => {
    const q = query.trim().toLowerCase();
    return !q || d.toLowerCase().includes(q) || (DISTRICT_NAMES_BN[d] || '').includes(query.trim());
  });

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setHighlight(Math.max(0, filtered.indexOf(value)));
    const t = window.setTimeout(() => searchRef.current?.focus(), 30);
    const onDoc = (e: MouseEvent | TouchEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('touchstart', onDoc);
    return () => {
      window.clearTimeout(t);
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('touchstart', onDoc);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => { setHighlight(0); }, [query]);

  const choose = (d: string) => { onChange(d); setOpen(false); };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') { setOpen(false); return; }
    if (!open && (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown')) {
      e.preventDefault(); setOpen(true); return;
    }
    if (!open) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlight((h) => Math.min(h + 1, filtered.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlight((h) => Math.max(h - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (filtered[highlight]) choose(filtered[highlight]);
    }
  };

  useEffect(() => {
    listRef.current?.querySelector(`[data-idx="${highlight}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [highlight, open]);

  return (
    <div ref={rootRef} className="relative" onKeyDown={onKeyDown}>
      <button
        id="signup-district-input"
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className={`group w-full flex items-center gap-2.5 pl-3.5 pr-3 py-2 rounded-2xl border text-[13px] leading-5 font-semibold text-left cursor-pointer transition-all focus:outline-none focus:ring-2 focus:ring-teal-500/25 ${
          open
            ? 'border-teal-500 ring-2 ring-teal-500/25 ' + (isDark ? 'bg-slate-900/70' : 'bg-white')
            : isDark
              ? 'bg-slate-900/70 border-slate-700 hover:border-teal-500/50 hover:border-teal-500/60'
              : 'bg-[#F4FAF8] border-slate-200 hover:border-teal-400'
        } ${value ? (isDark ? 'text-white' : 'text-slate-900') : (isDark ? 'text-slate-500' : 'text-slate-400')}`}
      >
        <span className={`flex items-center justify-center w-6 h-6 rounded-lg shrink-0 ${value ? 'bg-teal-700 text-white' : isDark ? 'bg-teal-500/15 text-teal-400' : 'bg-teal-50 text-teal-700'}`}>
          <MapPin className="w-3.5 h-3.5" />
        </span>
        <span className="flex-1 truncate">{value ? label(value) : (isBn ? 'আপনার জেলা নির্বাচন করুন' : 'Select your district')}</span>
        <ChevronDown className={`w-4 h-4 shrink-0 transition-transform duration-300 ${open ? 'rotate-180 text-teal-700' : 'text-slate-400'}`} />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.99 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            className={`absolute left-0 right-0 top-[calc(100%+6px)] z-30 rounded-2xl border shadow-xl shadow-teal-950/10 overflow-hidden ${
              isDark ? 'bg-[#0C2E2C] border-slate-700' : 'bg-white border-teal-100'
            }`}
          >
            <div className={`flex items-center gap-2 px-3 py-2.5 border-b ${isDark ? 'border-slate-800' : 'border-teal-50'}`}>
              <Search className="w-3.5 h-3.5 text-teal-700 shrink-0" />
              <input
                ref={searchRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={isBn ? 'জেলা খুঁজুন…' : 'Search district…'}
                className={`flex-1 bg-transparent text-[13px] leading-5 font-medium placeholder:font-normal focus:outline-none ${isDark ? 'text-white placeholder-slate-500' : 'text-slate-900 placeholder-slate-400'}`}
              />
              <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${isDark ? 'bg-teal-500/15 text-teal-400' : 'bg-teal-50 text-teal-800'}`}>{filtered.length}</span>
            </div>
            <div ref={listRef} role="listbox" className="max-h-52 overflow-y-auto py-1.5 px-1.5">
              {filtered.length === 0 ? (
                <p className={`px-3 py-4 text-center text-xs font-medium ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                  {isBn ? 'কোনো জেলা পাওয়া যায়নি' : 'No district found'}
                </p>
              ) : filtered.map((d, i) => {
                const selected = d === value;
                return (
                  <button
                    key={d}
                    type="button"
                    role="option"
                    aria-selected={selected}
                    data-idx={i}
                    onMouseEnter={() => setHighlight(i)}
                    onClick={() => choose(d)}
                    className={`w-full flex items-center gap-2 px-3 py-2 rounded-xl text-[13px] leading-5 font-semibold text-left cursor-pointer transition-colors ${
                      selected
                        ? 'bg-teal-700 text-white'
                        : i === highlight
                          ? isDark ? 'bg-teal-500/15 text-teal-200' : 'bg-teal-50 text-teal-900'
                          : isDark ? 'text-slate-200' : 'text-slate-700'
                    }`}
                  >
                    <MapPin className={`w-3.5 h-3.5 shrink-0 ${selected ? 'text-white' : 'text-teal-500'}`} />
                    <span className="flex-1 truncate">{label(d)}</span>
                    {selected && <Check className="w-3.5 h-3.5 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

const PinBoxes: React.FC<{
  value: string;
  onChange: (v: string) => void;
  show: boolean;
  isDark: boolean;
  isBn: boolean;
  idPrefix: string;
  onFocus?: () => void;
  onBlur?: (e: React.FocusEvent<HTMLInputElement>) => void;
}> = ({ value, onChange, show, isDark, isBn, idPrefix, onFocus, onBlur }) => {
  const refs = React.useRef<(HTMLInputElement | null)[]>([]);
  const digits = [0, 1, 2, 3].map((i) => value[i] || '');

  const setDigit = (idx: number, raw: string) => {
    const clean = raw.replace(/[^0-9]/g, '');
    if (!clean) {
      const next = digits.slice();
      next[idx] = '';
      onChange(next.join('').slice(0, 4));
      return;
    }
    // Typing or pasting: fill from this box onwards
    const next = digits.slice();
    clean.slice(0, 4 - idx).split('').forEach((d, k) => { next[idx + k] = d; });
    onChange(next.join('').slice(0, 4));
    const focusIdx = Math.min(idx + clean.length, 3);
    refs.current[focusIdx]?.focus();
    refs.current[focusIdx]?.select();
  };

  const handleKeyDown = (idx: number) => (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !digits[idx] && idx > 0) {
      e.preventDefault();
      const next = digits.slice();
      next[idx - 1] = '';
      onChange(next.join('').slice(0, 4));
      refs.current[idx - 1]?.focus();
    } else if (e.key === 'ArrowLeft' && idx > 0) {
      e.preventDefault();
      refs.current[idx - 1]?.focus();
      refs.current[idx - 1]?.select();
    } else if (e.key === 'ArrowRight' && idx < 3) {
      e.preventDefault();
      refs.current[idx + 1]?.focus();
      refs.current[idx + 1]?.select();
    }
  };

  return (
    <div className="flex items-center gap-2.5" role="group" aria-label={isBn ? '৪-সংখ্যার পাসওয়ার্ড' : '4-digit password'}>
      {digits.map((d, i) => (
        <input
          key={i}
          ref={(el) => { refs.current[i] = el; }}
          id={`${idPrefix}-${i}`}
          type={show ? 'text' : 'password'}
          inputMode="numeric"
          autoComplete="off"
          maxLength={1}
          value={d}
          onChange={(e) => setDigit(i, e.target.value)}
          onKeyDown={handleKeyDown(i)}
          onPaste={(e) => {
            e.preventDefault();
            setDigit(i, e.clipboardData.getData('text'));
          }}
          onFocus={(e) => { e.target.select(); onFocus?.(); }}
          onBlur={onBlur}
          aria-label={`${isBn ? 'সংখ্যা' : 'Digit'} ${i + 1}`}
          className={`w-12 h-12 sm:w-14 sm:h-14 text-center text-lg font-extrabold rounded-2xl border-2 focus:outline-none focus:ring-2 focus:ring-offset-0 transition-all ${
            d
              ? 'border-teal-500 focus:border-teal-500 focus:ring-teal-500/25'
              : isDark
                ? 'border-slate-700 focus:border-teal-500 focus:ring-teal-500/25'
                : 'border-slate-200 focus:border-teal-500 focus:ring-teal-500/25'
          } ${isDark ? 'bg-slate-900/70 text-white' : 'bg-[#F8FAFC] text-slate-900'}`}
        />
      ))}
    </div>
  );
};

// Animated panda mascot (login only): replaces the eye icon beside the PIN boxes.
// Covers its eyes while the PIN is typed, peeks with a mischievous smile when shown.
type PandaMode = 'idle' | 'username' | 'covering' | 'shown';

const PandaPasswordToggle: React.FC<{
  mode: PandaMode;
  show?: boolean;
  isBn: boolean;
  reduceMotion: boolean;
  grin?: boolean;
  // Registration view: panda hangs from the branding bar by BOTH paws;
  // during a reaction one paw keeps gripping, the other moves.
  // Clicks only trigger reactions (no password to toggle there).
  hanging?: boolean;
  onToggle?: () => void;
}> = ({ mode, show = false, isBn, reduceMotion, grin = false, hanging = false, onToggle }) => {
  const rootRef = React.useRef<HTMLButtonElement | null>(null);
  const [look, setLook] = useState({ x: 0, y: 0 });
  // Playful reaction to where the panda was clicked (still toggles show/hide).
  type PandaZone = 'footL' | 'footR' | 'head' | 'belly' | 'armL' | 'armR';
  const [reaction, setReaction] = useState<{ zone: PandaZone; n: number } | null>(null);
  const reactionTimer = React.useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(reactionTimer.current), []);

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const fx = (e.clientX - rect.left) / rect.width;
    const fy = (e.clientY - rect.top) / rect.height;
    const zone: PandaZone =
      fy > 0.8 ? (fx < 0.5 ? 'footL' : 'footR')
      : fy < 0.55 ? 'head'
      : fx < 0.24 ? 'armL'
      : fx > 0.76 ? 'armR'
      : 'belly';
    // Sound part is finer than the visual reaction zone: ears (top
    // corners) and cheeks/nose (centre of the face) have their own
    // sounds, set per part in Preferences → Panda Touch Sound.
    const soundPart =
      zone === 'head' && fy < 0.22 && (fx < 0.3 || fx > 0.7) ? 'ears' as const
      : zone === 'head' && fy > 0.34 && fx > 0.34 && fx < 0.66 ? 'cheek' as const
      : zone;
    // Cute squeak per body part (both login + hanging panda; click covers touch).
    playPandaSound(soundPart);
    if (!reduceMotion) {
      setReaction((prev) => ({ zone, n: (prev?.n ?? 0) + 1 }));
      window.clearTimeout(reactionTimer.current);
      reactionTimer.current = window.setTimeout(() => setReaction(null), zone === 'belly' ? 1800 : 700);
    }
    onToggle?.();
  };
  const zoneIs = (...zones: PandaZone[]) => reaction !== null && zones.includes(reaction.zone);
  const angry = zoneIs('belly'); // center-belly click: cute-angry for ~1.8s
  // Tiny parity factor so repeat clicks on the same spot retrigger the keyframes.
  const amp = 1 + ((reaction?.n ?? 0) % 2) * 0.03;

  // Pupils/head follow the cursor (fine pointers only, rAF-throttled).
  useEffect(() => {
    if (reduceMotion || typeof window === 'undefined') return;
    if (!window.matchMedia('(pointer: fine)').matches) return;
    let raf = 0;
    let pending: { x: number; y: number } | null = null;
    const onMove = (e: MouseEvent) => {
      const rect = rootRef.current?.getBoundingClientRect();
      if (!rect) return;
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      pending = {
        x: Math.max(-1, Math.min(1, (e.clientX - cx) / 320)),
        y: Math.max(-1, Math.min(1, (e.clientY - cy) / 320)),
      };
      if (!raf) {
        raf = window.requestAnimationFrame(() => {
          raf = 0;
          if (pending) setLook(pending);
        });
      }
    };
    window.addEventListener('mousemove', onMove, { passive: true });
    return () => {
      window.removeEventListener('mousemove', onMove);
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, [reduceMotion]);

  const covering = mode === 'covering';
  const shown = mode === 'shown';
  // Autofill grin briefly overrides covering; once it ends, covering resumes
  // if the PIN is still focused.
  const coveringEyes = covering && !grin;
  // Hanging: both paws grip the bar; during belly/arm reactions the free
  // paw moves while the other keeps gripping, then both return to grip.
  const leftGripping = hanging && !angry && !zoneIs('armL');
  const rightGripping = hanging && !zoneIs('armR');

  // Head pose per mode; idle follows the cursor.
  const head = grin
    ? { x: 0, y: -1.5, r: -2 }
    : mode === 'username'
      ? { x: -2.5, y: -2.5, r: -4 }
      : covering
        ? { x: 0, y: 2, r: 0 }
        : shown
          ? { x: -2, y: 0.5, r: 3.5 }
          : { x: look.x * 2.5, y: look.y * 1.6, r: look.x * 4 };

  const pupil = angry
    ? { x: look.x * 3.4, y: look.y * 2 - 0.5 }
    : grin
      ? { x: 0, y: -0.5 }
    : mode === 'username'
      ? { x: -3, y: -2.2 }
      : shown
        ? { x: -3.6, y: 1 }
        : covering
          ? { x: 0, y: 1.5 }
          : { x: look.x * 3, y: look.y * 2.2 };

  const armTransition = { duration: reduceMotion ? 0.01 : 0.55, ease: [0.22, 1, 0.36, 1] as const };
  const softTransition = 'transform 0.45s cubic-bezier(0.22, 1, 0.36, 1)';

  return (
    <button
      ref={rootRef}
      type="button"
      data-panda-toggle="true"
      aria-pressed={hanging ? undefined : show}
      aria-label={hanging ? (isBn ? 'ঝুলন্ত পান্ডা' : 'Hanging panda') : show ? (isBn ? 'পাসওয়ার্ড লুকান' : 'Hide password') : (isBn ? 'পাসওয়ার্ড দেখান' : 'Show password')}
      title={hanging ? (isBn ? 'ঝুলন্ত পান্ডা' : 'Hanging panda') : show ? (isBn ? 'পাসওয়ার্ড লুকান' : 'Hide password') : (isBn ? 'পাসওয়ার্ড দেখান' : 'Show password')}
      onMouseDown={(e) => e.preventDefault()}
      onClick={handleClick}
      className={`relative shrink-0 cursor-pointer rounded-3xl focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-500/50 ${hanging ? 'block w-[60px] h-[88px]' : 'w-[68px] h-[76px] -my-2'}`}
    >
      <motion.span
        className="block w-full h-full"
        animate={shown && !reduceMotion ? { rotate: [0, -4, 4, 0] } : { rotate: 0 }}
        transition={{ duration: 0.6, ease: 'easeInOut' }}
      >
        <motion.span
          className="block w-full h-full"
          style={hanging ? { transformOrigin: '50% 11%' } : undefined}
          animate={
            reduceMotion
              ? undefined
              : hanging
                ? { rotate: [-4.5, 4.5, -4.5] }
                : { y: [0, -2, 0], rotate: [-1, 1, -1] }
          }
          transition={{ duration: hanging ? 3.6 : 3.4, repeat: Infinity, ease: 'easeInOut' }}
        >
          <svg viewBox="0 0 120 132" className="w-full h-full drop-shadow-[0_6px_10px_rgba(11,59,57,0.25)]" aria-hidden="true">
            {/* ground shadow */}
            {!hanging && <ellipse cx="60" cy="126" rx="30" ry="5" fill="#0B3B39" opacity="0.14" />}

            {/* feet (slightly bigger, kick when clicked) */}
            <motion.g
              animate={zoneIs('footL') ? { rotate: [0, -30 * amp, 14, -8, 0], y: [0, -11, -3, 0, 0] } : hanging && !reduceMotion ? { rotate: [0, -14, 4, -10, 0], y: [0, -4, 0, -3, 0] } : { rotate: 0, y: 0 }}
              transition={hanging && !zoneIs('footL') && !reduceMotion ? { duration: 2.2, repeat: Infinity, ease: 'easeInOut' } : { duration: 0.65, ease: 'easeInOut' }}
              style={{ transformOrigin: '47px 116px' }}
            >
              <ellipse cx="40" cy="117" rx="18" ry="12" fill="#262626" />
              <ellipse cx="40" cy="119.5" rx="8" ry="5.5" fill="#4B4B4B" />
              <circle cx="31" cy="111" r="3" fill="#4B4B4B" />
              <circle cx="40" cy="109" r="3" fill="#4B4B4B" />
              <circle cx="49" cy="111" r="3" fill="#4B4B4B" />
            </motion.g>
            <motion.g
              animate={zoneIs('footR') ? { rotate: [0, 30 * amp, -14, 8, 0], y: [0, -11, -3, 0, 0] } : hanging && !reduceMotion ? { rotate: [0, 10, -4, 14, 0], y: [0, -3, 0, -4, 0] } : { rotate: 0, y: 0 }}
              transition={hanging && !zoneIs('footR') && !reduceMotion ? { duration: 2.2, repeat: Infinity, delay: 0.55, ease: 'easeInOut' } : { duration: 0.65, ease: 'easeInOut' }}
              style={{ transformOrigin: '73px 116px' }}
            >
              <ellipse cx="80" cy="117" rx="18" ry="12" fill="#262626" />
              <ellipse cx="80" cy="119.5" rx="8" ry="5.5" fill="#4B4B4B" />
              <circle cx="71" cy="111" r="3" fill="#4B4B4B" />
              <circle cx="80" cy="109" r="3" fill="#4B4B4B" />
              <circle cx="89" cy="111" r="3" fill="#4B4B4B" />
            </motion.g>

            {/* body (squash/bounce when belly clicked, wobble on foot kick) */}
            <motion.g
              animate={
                zoneIs('belly')
                  ? { scaleX: [1, 1.05, 1.04, 1], scaleY: [1, 1.03, 1.02, 1], rotate: [0, -2, 2, -1.5, 1, 0] }
                  : zoneIs('footL', 'footR')
                    ? { rotate: [0, reaction?.zone === 'footL' ? 3 : -3, -2, 0] }
                    : { scaleX: 1, scaleY: 1, rotate: 0 }
              }
              transition={{ duration: angry ? 1.8 : 0.65, ease: 'easeInOut' }}
              style={{ transformOrigin: '60px 122px' }}
            >
              <ellipse cx="60" cy="97" rx="35" ry="30" fill="#2E2E2E" />
              <ellipse cx="60" cy="101" rx="24" ry="22" fill="#FFFFFF" />
            </motion.g>

            {/* head (wiggles when clicked) */}
            <motion.g
              animate={angry ? { rotate: [0, -4, 4, -3, 3, -1.5, 0], y: [0, 1, 0.5, 1, 0] } : zoneIs('head') ? { rotate: [0, -9 * amp, 8, -5, 0], y: [0, -3, 0, -1.5, 0] } : { rotate: 0, y: 0 }}
              transition={{ duration: angry ? 1.8 : 0.65, ease: 'easeInOut' }}
              style={{ transformOrigin: '60px 66px' }}
            >
            <g
              style={{
                transform: `translate(${head.x}px, ${head.y}px) rotate(${head.r}deg)`,
                transformOrigin: '60px 64px',
                transition: reduceMotion ? 'none' : softTransition,
              }}
            >
              {/* ears (flop when head clicked) */}
              <motion.g
                animate={zoneIs('head') ? { rotate: [0, -22 * amp, 14, -8, 0] } : { rotate: 0 }}
                transition={{ duration: 0.65, ease: 'easeInOut' }}
                style={{ transformOrigin: '34px 34px' }}
              >
                <circle cx="27" cy="25" r="13.5" fill="#262626" />
                <circle cx="29" cy="27" r="6" fill="#F9A8B8" />
              </motion.g>
              <motion.g
                animate={zoneIs('head') ? { rotate: [0, 22 * amp, -14, 8, 0] } : { rotate: 0 }}
                transition={{ duration: 0.65, ease: 'easeInOut' }}
                style={{ transformOrigin: '86px 34px' }}
              >
                <circle cx="93" cy="25" r="13.5" fill="#262626" />
                <circle cx="91" cy="27" r="6" fill="#F9A8B8" />
              </motion.g>
              {/* face */}
              <ellipse cx="60" cy="49" rx="39" ry="35" fill="#FFFFFF" stroke="#E7E5E0" strokeWidth="1.5" />
              <path d="M54 15 Q58 8 63 12 Q60 10 66 13" fill="none" stroke="#D8D5CF" strokeWidth="2.4" strokeLinecap="round" />
              {/* eye patches */}
              <ellipse cx="43" cy="50" rx="11.5" ry="14.5" fill="#262626" transform="rotate(-16 43 50)" />
              <ellipse cx="77" cy="50" rx="11.5" ry="14.5" fill="#262626" transform="rotate(16 77 50)" />
              {/* eyes + pupils (happy blink/squint when head clicked) */}
              <motion.g
                animate={
                  angry
                    ? { scaleY: 0.5 }
                    : zoneIs('head')
                      ? { scaleY: [1, 0.12, 1, 0.12, 1] }
                    : grin
                      ? { scaleY: 0.32 }
                      : { scaleY: 1 }
                }
                transition={{ duration: angry ? 0.3 : grin && !zoneIs('head') ? 0.35 : 0.65, ease: 'easeInOut' }}
                style={{ transformOrigin: '60px 50px' }}
              >
              <g
                style={{
                  transform: `translate(${pupil.x}px, ${pupil.y}px)`,
                  transition: reduceMotion ? 'none' : softTransition,
                }}
              >
                <circle cx="43" cy="50" r="6.8" fill="#FFFFFF" />
                <circle cx="77" cy="50" r="6.8" fill="#FFFFFF" />
                <circle cx="43" cy="50.5" r="4.4" fill="#1F130E" />
                <circle cx="77" cy="50.5" r="4.4" fill="#1F130E" />
                <circle cx="44.6" cy="48.6" r="1.6" fill="#FFFFFF" />
                <circle cx="78.6" cy="48.6" r="1.6" fill="#FFFFFF" />
                <circle cx="41.6" cy="52.4" r="0.9" fill="#FFFFFF" opacity="0.85" />
                <circle cx="75.6" cy="52.4" r="0.9" fill="#FFFFFF" opacity="0.85" />
              </g>
              </motion.g>
              {/* furrowed angry eyebrows */}
              <motion.g
                stroke="#262626" strokeWidth="4" strokeLinecap="round" fill="none"
                animate={{ opacity: angry ? 1 : 0, y: angry ? [0, 1.5, 0.5, 1.5, 0] : 0 }}
                transition={{ duration: angry ? 1.8 : 0.25, ease: 'easeInOut' }}
              >
                <path d="M33 37 L51 45" />
                <path d="M87 37 L69 45" />
              </motion.g>
              {/* anger vein mark popping by the head */}
              <motion.g
                stroke="#EF4444" strokeWidth="3.4" strokeLinecap="round"
                animate={angry ? { opacity: [0, 1, 1, 1, 0], scale: [0.4, 1.25, 1, 1.15, 0.8], rotate: [0, -8, 6, -4, 0] } : { opacity: 0, scale: 0.4 }}
                transition={{ duration: angry ? 1.8 : 0.25, ease: 'easeInOut' }}
                style={{ transformOrigin: '96px 30px' }}
              >
                <path d="M96 20 Q98 26 96 31" fill="none" />
                <path d="M96 40 Q94 34 96 29" fill="none" />
                <path d="M86 30 Q92 28 97 30" fill="none" />
                <path d="M106 30 Q100 32 95 30" fill="none" />
              </motion.g>
              {/* cheeks */}
              <motion.ellipse cx="33" cy="64" animate={{ rx: angry ? 10 : 8, ry: angry ? 6.5 : 5, fill: angry ? "#F87171" : "#FDA4AF", opacity: grin || angry ? 1 : shown || zoneIs('head') ? 0.9 : 0.55 }} transition={{ duration: 0.35 }} />
              <motion.ellipse cx="87" cy="64" animate={{ rx: angry ? 10 : 8, ry: angry ? 6.5 : 5, fill: angry ? "#F87171" : "#FDA4AF", opacity: grin || angry ? 1 : shown || zoneIs('head') ? 0.9 : 0.55 }} transition={{ duration: 0.35 }} />
              {/* nose + mouth */}
              <ellipse cx="60" cy="61" rx="5" ry="3.6" fill="#262626" />
              <motion.path
                fill="none"
                stroke="#4A3728"
                strokeWidth="2.2"
                strokeLinecap="round"
                animate={{
                  opacity: grin ? 0 : 1,
                  d: angry
                    ? 'M52 72.5 Q60 65.5 68 72.5'
                    : shown
                      ? 'M51 66 Q59 74 70 65'
                      : mode === 'username'
                        ? 'M54 66 Q60 71 66 66'
                        : 'M54 66.5 Q60 70.5 66 66.5',
                }}
                transition={armTransition}
              />
              {/* tongue peeking out on the mischievous grin */}
              <motion.ellipse
                cx="63"
                cy="70.5"
                rx="4"
                ry="2.6"
                fill="#FB7185"
                animate={{ opacity: !grin && !angry && shown ? 1 : 0, scale: shown && !angry ? 1 : 0.4 }}
                transition={armTransition}
                style={{ transformOrigin: '63px 68px' }}
              />
              {/* big toothy grin when saved credentials autofill */}
              <motion.g
                animate={{ opacity: grin ? 1 : 0, scale: grin ? 1 : 0.6 }}
                transition={armTransition}
                style={{ transformOrigin: '60px 67px' }}
              >
                <path d="M46 63.5 Q60 86 74 63.5 Q60 69.5 46 63.5 Z" fill="#7C2D12" stroke="#4A3728" strokeWidth="1.6" strokeLinejoin="round" />
                <path d="M48.5 64.8 Q60 70.5 71.5 64.8 L70 71.5 Q60 76 50 71.5 Z" fill="#FFFFFF" />
                <path d="M54.5 67.2 L54.8 73 M60 68.2 L60 74.2 M65.5 67.2 L65.2 73" stroke="#D8D5CF" strokeWidth="1.3" strokeLinecap="round" fill="none" />
              </motion.g>
            </g>
            </motion.g>

            {/* arms: raise to cover the eyes while the PIN is typed;
                wave when clicked, flap when belly clicked */}
            <motion.g
              animate={
                zoneIs('armL')
                  ? { rotate: [0, -34 * amp, 16, -24, 0] }
                  : zoneIs('belly')
                    ? { rotate: [0, -3, 3, 0] }
                    : { rotate: 0 }
              }
              transition={{ duration: 0.65, ease: 'easeInOut' }}
              style={{ transformOrigin: '35px 82px' }}
            >
              <motion.path
                fill="none"
                stroke="#262626"
                strokeWidth="15"
                strokeLinecap="round"
                animate={{ d: leftGripping ? 'M35 82 Q16 46 39 16' : hanging && zoneIs('armL') ? 'M35 82 Q14 68 20 50' : coveringEyes ? 'M35 84 Q28 63 43 51' : angry ? 'M35 82 Q46 97 63 93' : 'M35 82 Q20 93 24 108' }}
                transition={armTransition}
              />
              <motion.circle
                r="10.5"
                fill="#262626"
                animate={{ cx: leftGripping ? 40 : hanging && zoneIs('armL') ? 20 : coveringEyes ? 43 : angry ? 64 : 24, cy: leftGripping ? 14 : hanging && zoneIs('armL') ? 49 : coveringEyes ? 50 : angry ? 93 : 109 }}
                transition={armTransition}
              />
            </motion.g>
            <motion.g
              animate={
                zoneIs('armR') && hanging
                  ? { rotate: [0, 30 * amp, -14, 20, 0] }
                  : zoneIs('armR')
                  ? { rotate: [0, 34 * amp, -16, 24, 0] }
                  : zoneIs('belly') && !hanging
                    ? { rotate: [0, 3, -3, 0] }
                    : { rotate: 0 }
              }
              transition={{ duration: 0.65, ease: 'easeInOut' }}
              style={{ transformOrigin: '85px 82px' }}
            >
              <motion.path
                fill="none"
                stroke="#262626"
                strokeWidth="15"
                strokeLinecap="round"
                animate={{ d: rightGripping ? 'M85 82 Q104 46 81 16' : hanging && zoneIs('armR') ? 'M85 82 Q106 68 100 50' : coveringEyes ? 'M85 84 Q92 63 77 51' : angry ? 'M85 82 Q74 100 57 97' : 'M85 82 Q100 93 96 108' }}
                transition={armTransition}
              />
              <motion.circle
                r="10.5"
                fill="#262626"
                animate={{ cx: rightGripping ? 80 : hanging && zoneIs('armR') ? 100 : coveringEyes ? 77 : angry ? 56 : 96, cy: rightGripping ? 14 : hanging && zoneIs('armR') ? 49 : coveringEyes ? 50 : angry ? 97 : 109 }}
                transition={armTransition}
              />
            </motion.g>
            {/* finger lines on the paw gripping the bar (hanging) */}
            {hanging && (
              <>
                <motion.g stroke="#4B4B4B" strokeWidth="1.8" strokeLinecap="round" fill="none" animate={{ opacity: leftGripping ? 1 : 0 }} transition={armTransition}>
                  <path d="M33 7 Q35 13 33 19" />
                  <path d="M40 5 Q42 12 40 19" />
                  <path d="M47 7 Q49 13 47 19" />
                </motion.g>
                <motion.g stroke="#4B4B4B" strokeWidth="1.8" strokeLinecap="round" fill="none" animate={{ opacity: rightGripping ? 1 : 0 }} transition={armTransition}>
                  <path d="M73 7 Q75 13 73 19" />
                  <path d="M80 5 Q82 12 80 19" />
                  <path d="M87 7 Q89 13 87 19" />
                </motion.g>
              </>
            )}
            {/* paw toe lines, visible when covering */}
            <motion.g
              stroke="#4B4B4B"
              strokeWidth="1.8"
              strokeLinecap="round"
              animate={{ opacity: coveringEyes ? 1 : 0 }}
              transition={armTransition}
            >
              <path d="M38 44 Q40 50 38 56" fill="none" />
              <path d="M44 43 Q46 50 44 57" fill="none" />
              <path d="M72 44 Q74 50 72 56" fill="none" />
              <path d="M78 43 Q80 50 78 57" fill="none" />
            </motion.g>
          </svg>
        </motion.span>
      </motion.span>
    </button>
  );
};

// Design No. 3: floating glass outlet-card mockup for the guidance panel
const GlassOutletCard: React.FC<{ isBn: boolean }> = ({ isBn }) => (
  <div aria-hidden="true" className="relative -rotate-2 rounded-3xl border border-white/30 bg-white/[0.12] backdrop-blur-md shadow-[0_18px_36px_rgba(3,32,30,0.35)] px-5 py-4 overflow-hidden">
    <div className="absolute -right-10 -top-14 w-36 h-36 rounded-full bg-[#2DD4BF]/25 blur-xl" />
    <div className="absolute inset-y-0 -left-8 w-16 rotate-12 bg-gradient-to-r from-transparent via-white/20 to-transparent" />
    <div className="relative flex items-center justify-between">
      <div className="flex items-center gap-2">
        <BankLogo className="w-7 h-7 rounded-lg" iconClassName="w-4 h-4" />
        <span style={{ fontFamily: AUTH_TITLE_FONT }} className="text-[13px] font-bold tracking-tight text-white">BRAC Bank</span>
      </div>
      <svg className="w-5 h-5 text-teal-100/80" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
        <path d="M6 8.5a5 5 0 0 1 0 7" /><path d="M9.5 6a8.5 8.5 0 0 1 0 12" /><path d="M13 3.5a12 12 0 0 1 0 17" />
      </svg>
    </div>
    <div className="relative mt-3.5 flex items-center gap-3">
      <span className="relative block w-10 h-7 rounded-md bg-gradient-to-br from-[#99F6E4] to-[#2DD4BF] shadow-inner overflow-hidden">
        <span className="absolute inset-x-0 top-1/2 h-px bg-[#0B3B39]/30" />
        <span className="absolute inset-y-0 left-1/2 w-px bg-[#0B3B39]/30" />
        <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-4 h-3.5 rounded-[3px] border border-[#0B3B39]/30" />
      </span>
      <span className="text-[13px] font-bold tracking-[0.18em] text-white/95">••••&nbsp;&nbsp;••••&nbsp;&nbsp;••••&nbsp;&nbsp;2027</span>
    </div>
    <div className="relative mt-3 flex items-end justify-between text-teal-50/90">
      <span className="text-[10px] font-bold uppercase tracking-[0.14em]">{isBn ? 'আউটলেট কার্ড' : 'Outlet Card'}</span>
      <span className="text-[10px] font-semibold">{isBn ? 'AFO • এজেন্ট ব্যাংকিং' : 'AFO • Agent Banking'}</span>
    </div>
  </div>
);

export const AuthPage: React.FC = () => {
  const {
    loginUserWithCredentials,
    signUpUser,
    loginAdminByPin,
        requestPasswordResetFromAdmin,
    resolveLoginIdentifier,
    outlets,
    userPreferences,
    isCloudDataLoaded
  } = useApp();

  const isDark = userPreferences.theme === 'dark';
  const isBn = userPreferences.language === 'bn';

  // Auth View Modes (No Admin Forgot mode)
  const [authView, setAuthView] = useState<AuthViewMode>('USER_LOGIN');
  const shouldReduceMotion = useReducedMotion();
  const viewTransition = { duration: shouldReduceMotion ? 0 : 0.55, delay: shouldReduceMotion ? 0 : 0.1, ease: [0.22, 1, 0.36, 1] as const };
  const guideVariants = { hidden: {}, show: { transition: { staggerChildren: shouldReduceMotion ? 0 : 0.07, delayChildren: shouldReduceMotion ? 0 : 0.18 } } };
  const guideItem = { hidden: { opacity: 0, y: shouldReduceMotion ? 0 : 14 }, show: { opacity: 1, y: 0, transition: { duration: shouldReduceMotion ? 0 : 0.5, ease: [0.22, 1, 0.36, 1] as const } } };

  // User Login State
  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [loginFocus, setLoginFocus] = useState<'username' | 'pin' | null>(null);
  const [rememberMe, setRememberMe] = useState(false);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const loginUsernameRef = React.useRef<HTMLInputElement | null>(null);
  const loginPasswordRef = React.useRef<HTMLInputElement | null>(null);
  // Panda toothy grin when saved credentials autofill/prefill (not manual typing).
  const [pandaGrin, setPandaGrin] = useState(false);
  const pandaGrinTimer = React.useRef<number | undefined>(undefined);
  const lastManualPinEditAt = React.useRef(0);
  const triggerPandaGrin = () => {
    if (Date.now() - lastManualPinEditAt.current < 800) return;
    setPandaGrin(true);
    window.clearTimeout(pandaGrinTimer.current);
    pandaGrinTimer.current = window.setTimeout(() => setPandaGrin(false), 2500);
  };
  useEffect(() => () => window.clearTimeout(pandaGrinTimer.current), []);

  // Remembered credentials (localStorage): prefill on page load.
  useEffect(() => {
    try {
      const raw = localStorage.getItem('outlet_saved_login_credentials');
      if (!raw) return;
      const saved = JSON.parse(raw);
      if (saved && typeof saved.username === 'string' && saved.username) {
        setLoginIdentifier(saved.username);
        if (typeof saved.password === 'string') {
          const digits = saved.password.replace(/[^0-9]/g, '').slice(0, 4);
          setLoginPassword(digits);
          if (digits) triggerPandaGrin();
        }
        setRememberMe(true);
      }
    } catch { /* ignore */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Browser password managers may autofill the hidden password field
  // without firing React change events; poll briefly to sync into PIN boxes.
  useEffect(() => {
    if (authView !== 'USER_LOGIN') return;
    const sync = () => {
      const u = loginUsernameRef.current?.value;
      if (u && u !== loginIdentifier) setLoginIdentifier(u);
      const pw = loginPasswordRef.current?.value;
      if (pw) {
        const digits = pw.replace(/[^0-9]/g, '').slice(0, 4);
        if (digits && digits !== loginPassword) {
          setLoginPassword(digits);
          triggerPandaGrin();
        }
      }
    };
    const iv = setInterval(sync, 400);
    const stop = setTimeout(() => clearInterval(iv), 10000);
    return () => { clearInterval(iv); clearTimeout(stop); };
  }, [authView, loginIdentifier, loginPassword]);

  const persistRemembered = (username: string, password: string, remember: boolean) => {
    try {
      if (remember) {
        localStorage.setItem('outlet_saved_login_credentials', JSON.stringify({ username, password }));
      } else {
        localStorage.removeItem('outlet_saved_login_credentials');
      }
    } catch { /* ignore */ }
  };

  // User Signup State (Strict Validations & No Default Values)
  const [signupOutletName, setSignupOutletName] = useState('');
    const [signupOutletCode, setSignupOutletCode] = useState('');
  const [signupDistrict, setSignupDistrict] = useState('');
  const [signupFullName, setSignupFullName] = useState('');
  const [signupPhone, setSignupPhone] = useState('');
  const [signupEmail, setSignupEmail] = useState('');
  const [signupUsername, setSignupUsername] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [showSignupPassword, setShowSignupPassword] = useState(false);
  const [signupConfirmPassword, setSignupConfirmPassword] = useState('');
  const [showSignupConfirmPassword, setShowSignupConfirmPassword] = useState(false);
  const [saveOnSignup, setSaveOnSignup] = useState(false);
  const [isSigningUp, setIsSigningUp] = useState(false);
  const [signupSuccess, setSignupSuccess] = useState(false);
    const [googleEmailVerified, setGoogleEmailVerified] = useState(false);

    // Initialize Google Sign-In button (retries until Google script + button element are both ready)
  useEffect(() => {
    const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
    if (!clientId) return;

    let cancelled = false;
    let attempts = 0;

    const renderGoogleButton = () => {
      const google = (window as any).google;
      const btnContainer = document.getElementById('google-signin-button');
      if (!google || !google.accounts || !google.accounts.id || !btnContainer) {
        return false;
      }

      google.accounts.id.initialize({
        client_id: clientId,
        callback: (response: any) => {
          try {
            const payload = JSON.parse(atob(response.credential.split('.')[1]));
            if (payload.email && payload.email.toLowerCase().endsWith('@gmail.com')) {
              setSignupEmail(payload.email);
              setGoogleEmailVerified(true);
                            google.accounts.id.cancel();
            } else {
              setGoogleEmailVerified(false);
              alert(isBn ? 'অনুগ্রহ করে একটি সঠিক Gmail (@gmail.com) অ্যাকাউন্ট নির্বাচন করুন।' : 'Please select a valid Gmail (@gmail.com) account.');
            }
          } catch {
            setGoogleEmailVerified(false);
          }
        }
      });

      btnContainer.innerHTML = '';
      google.accounts.id.renderButton(btnContainer, {
        theme: 'outline',
        size: 'large',
        width: 272,
        text: 'continue_with',
        ...(isBn ? { locale: 'bn' } : {})
      });

      return btnContainer.innerHTML.trim().length > 0;
    };

    const tryRender = () => {
      if (cancelled) return;
      attempts += 1;
      const success = renderGoogleButton();
      if (!success && attempts < 20) {
        setTimeout(tryRender, 300);
      }
    };

    tryRender();

    return () => {
      cancelled = true;
    };
    }, [authView, googleEmailVerified, isBn]);
  // Simplified User Request Reset from Admin State (Single large note box)
  const [resetReqUserNote, setResetReqUserNote] = useState('');
  const [resetSuccessDetails, setResetSuccessDetails] = useState<{
    ticketId: string;
    note: string;
  } | null>(null);


  // Error & Feedback state
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [shakeError, setShakeError] = useState(false);

  // Localize auth result messages returned from the app context when in Bangla mode
  const localizeAuthMessage = (msg?: string): string | undefined => {
    if (!msg || !isBn) return msg;
    const exact: Record<string, string> = {
      'Please enter your username or Gmail address.': 'অনুগ্রহ করে আপনার ইউজারনেম বা Gmail ঠিকানা লিখুন।',
      'No registered AFO account found with these credentials. Please check or sign up.': 'এই তথ্য দিয়ে কোনো নিবন্ধিত AFO অ্যাকাউন্ট পাওয়া যায়নি। অনুগ্রহ করে যাচাই করুন বা সাইন আপ করুন।',
      'Your account has been temporarily suspended by BRAC Bank Operations.': 'BRAC ব্যাংক অপারেশনস দ্বারা আপনার অ্যাকাউন্ট সাময়িকভাবে স্থগিত করা হয়েছে।',
      'Incorrect password. Please verify your 4-digit password and try again.': 'ভুল পাসওয়ার্ড। অনুগ্রহ করে আপনার ৪-সংখ্যার পাসওয়ার্ড যাচাই করে আবার চেষ্টা করুন।',
      'Please choose a 4-digit PIN for your account.': 'অনুগ্রহ করে আপনার অ্যাকাউন্টের জন্য ৪-সংখ্যার একটি PIN বেছে নিন।',
      'Please enter a valid Gmail / Email address.': 'অনুগ্রহ করে একটি সঠিক Gmail / ইমেইল ঠিকানা লিখুন।',
      'Please enter your full name.': 'অনুগ্রহ করে আপনার পুরো নাম লিখুন।',
      'Please enter your mobile phone number.': 'অনুগ্রহ করে আপনার মোবাইল নম্বর লিখুন।',
      'An account with this email address already exists. Please login.': 'এই ইমেইল ঠিকানা দিয়ে ইতিমধ্যে একটি অ্যাকাউন্ট আছে। অনুগ্রহ করে লগইন করুন।',
      'This username is already taken. Please choose another username.': 'এই ইউজারনেমটি ইতিমধ্যে ব্যবহৃত হচ্ছে। অনুগ্রহ করে অন্য একটি ইউজারনেম বেছে নিন।',
      'Invalid admin credentials. Access denied.': 'ভুল অ্যাডমিন তথ্য। প্রবেশাধিকার অস্বীকার করা হয়েছে।',
      'This Admin access has been revoked or suspended.': 'এই অ্যাডমিন প্রবেশাধিকার বাতিল বা স্থগিত করা হয়েছে।'
    };
    if (exact[msg]) return exact[msg];
    const accountLocked = msg.match(/^Account locked due to too many failed attempts\. Please try again after (.+)\.$/);
    if (accountLocked) {
      return `অনেকবার ভুল চেষ্টার কারণে অ্যাকাউন্টটি লক হয়ে গেছে। অনুগ্রহ করে ${accountLocked[1]}-এর পরে আবার চেষ্টা করুন।`;
    }
    const alreadyLoggedIn = msg.match(/^Already logged in: (.+), this (?:AFO|Admin) account is currently active on another browser\/tab\. Please log out there first\.$/);
    if (alreadyLoggedIn) {
      return `ইতিমধ্যে লগইন করা আছে: ${alreadyLoggedIn[1]}, এই অ্যাকাউন্টটি বর্তমানে অন্য ব্রাউজার/ট্যাবে সক্রিয় আছে। অনুগ্রহ করে প্রথমে সেখান থেকে লগআউট করুন।`;
    }
    const stationRestricted = msg.match(/^Station Access Restricted: You have been transferred from "(.+)"\. You cannot register for your former outlet\. Please select your assigned station: "(.+)"\.$/);
    if (stationRestricted) {
      return `স্টেশনে প্রবেশ সীমাবদ্ধ: আপনাকে "${stationRestricted[1]}" থেকে বদলি করা হয়েছে। আপনি আপনার পূর্ববর্তী আউটলেটের জন্য নিবন্ধন করতে পারবেন না। অনুগ্রহ করে আপনার নির্ধারিত স্টেশন নির্বাচন করুন: "${stationRestricted[2]}"।`;
    }
    return msg;
  };

  // Trigger shake animation on error
  const triggerError = (msg: string) => {
    setErrorMessage(msg);
    setSuccessMessage(null);
    setShakeError(true);
    setTimeout(() => setShakeError(false), 600);
  };

  // Unified login: admin credentials entered in this same form open the
  // Admin panel; normal credentials open the user panel. Nothing on the
  // page reveals that an admin panel exists.
    const handleUserLogin = (e: React.FormEvent) => {
      e.preventDefault();
      setErrorMessage(null);
      setSuccessMessage(null);

    if (!isCloudDataLoaded) {
      triggerError(isBn ? 'সিস্টেম এখনো আপনার অ্যাকাউন্টের তথ্য লোড করছে। অনুগ্রহ করে কিছুক্ষণ অপেক্ষা করে আবার চেষ্টা করুন।' : 'System is still loading your account data. Please wait a moment and try again.');
      return;
    }

      // Read DOM values too: browser autofill may set them without React state.
      const cleanId = (loginUsernameRef.current?.value || loginIdentifier).trim();
      const domPass = (loginPasswordRef.current?.value || '').replace(/[^0-9]/g, '').slice(0, 4);
      const cleanPass = (loginPassword.trim() || domPass).trim();
      if (cleanId !== loginIdentifier) setLoginIdentifier(cleanId);
      if (cleanPass !== loginPassword) setLoginPassword(cleanPass);

      if (!cleanId) {
        triggerError(isBn ? 'অনুগ্রহ করে আপনার ইউজারনেম বা নিবন্ধিত Gmail ঠিকানা লিখুন।' : 'Please enter your username or registered Gmail address.');
        return;
      }

    if (!cleanPass) {
      triggerError(isBn ? 'অনুগ্রহ করে আপনার ৪-সংখ্যার পাসওয়ার্ড লিখুন।' : 'Please enter your 4-digit password.');
      return;
    }

    setIsLoggingIn(true);

        void (async () => {
      // Only attempt admin verification when the identifier resolves
      // to an admin account (incl. delegated admins) — normal users
      // never trigger an admin attempt or audit entry. Resolution is
      // server-side via the resolve_login RPC; no admins list is
      // loaded before login.
      const resolved = await resolveLoginIdentifier(cleanId);
      if (resolved?.kind === 'admin') {
        const adminRes = await loginAdminByPin(cleanId, cleanPass);
        if (adminRes.success) {
          playLoginSuccessSound();
          persistRemembered(cleanId, cleanPass, rememberMe);
          setIsLoggingIn(false);
          return;
        }
        // Fall through to normal user login (same username may also be a
        // user account); error shown below stays generic.
      }
      const res = await loginUserWithCredentials(cleanId, cleanPass);
      setIsLoggingIn(false);

      if (res.success) {
        playLoginSuccessSound();
        persistRemembered(cleanId, cleanPass, rememberMe);
        return;
      }
      if (!res.success) {
        triggerError(localizeAuthMessage(res.message) || (isBn ? 'ভুল লগইন তথ্য। অনুগ্রহ করে আপনার ইউজারনেম ও ৪-সংখ্যার পাসওয়ার্ড যাচাই করুন।' : 'Invalid login credentials. Please check your username and 4-digit password.'));
        return;
      }
    })();
  };

  // Handle User Registration
  const handleUserSignup = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

        if (!signupOutletName.trim()) {
      triggerError(isBn ? 'অনুগ্রহ করে আপনার নির্ধারিত BRAC ব্যাংক আউটলেটের নাম লিখুন।' : 'Please enter your assigned BRAC Bank outlet name.');
      return;
    }

        if (!signupOutletCode.trim()) {
      triggerError(isBn ? 'অনুগ্রহ করে আপনার নির্ধারিত BRAC ব্যাংক আউটলেট কোড লিখুন। এই ঘরটি আবশ্যক।' : 'Please enter your assigned BRAC Bank outlet code. This field is required.');
      return;
    }

    if (!signupDistrict.trim()) {
      triggerError(isBn ? 'অনুগ্রহ করে আপনার নির্ধারিত জেলা নির্বাচন করুন।' : 'Please select your assigned district.');
      return;
    }

    if (!signupFullName.trim()) {
      triggerError(isBn ? 'অনুগ্রহ করে আপনার পুরো নাম লিখুন।' : 'Please enter your full name.');
      return;
    }

    if (!signupPhone.trim()) {
      triggerError(isBn ? 'অনুগ্রহ করে আপনার মোবাইল নম্বর লিখুন।' : 'Please enter your mobile phone number.');
      return;
    }

    if (signupPhone.trim().length < 10) {
      triggerError(isBn ? 'অনুগ্রহ করে কমপক্ষে ১০ সংখ্যার একটি সঠিক মোবাইল নম্বর লিখুন।' : 'Please enter a valid mobile number with at least 10 digits.');
      return;
    }

        if (!signupEmail.trim() || !googleEmailVerified) {
      triggerError(isBn ? 'অনুগ্রহ করে Google সাইন-ইন বোতাম ব্যবহার করে আপনার Gmail ঠিকানা যাচাই করুন।' : 'Please verify your Gmail address using the Google Sign-In button.');
      return;
    }

    const cleanUser = signupUsername.trim().toLowerCase();
    if (!cleanUser) {
      triggerError(isBn ? 'অনুগ্রহ করে লগইনের জন্য একটি ইউজারনেম বেছে নিন।' : 'Please choose a username for login.');
      return;
    }

    const cleanPass = signupPassword.trim();
    if (!cleanPass || cleanPass.length !== 4) {
      triggerError(isBn ? 'পাসওয়ার্ড অবশ্যই ঠিক ৪ সংখ্যার হতে হবে।' : 'Password must be exactly 4 digits.');
      return;
    }

    if (signupConfirmPassword.trim() !== cleanPass) {
      triggerError(isBn ? 'দুইবার দেওয়া পাসওয়ার্ড মিলছে না। অনুগ্রহ করে আবার লিখুন।' : 'Passwords do not match. Please re-enter your password.');
      document.getElementById('signup-confirm-password-input')?.focus();
      return;
    }

    setIsSigningUp(true);

    setTimeout(async () => {
            const res = await signUpUser({
        outletName: signupOutletName.trim(),
        outletCode: signupOutletCode.trim(),
        district: signupDistrict,
        fullName: signupFullName.trim(),
        phone: signupPhone.trim(),
        email: signupEmail.trim(),
        username: cleanUser,
        password: cleanPass,
        autoLogin: false
      });

      if (!res.success) {
        setIsSigningUp(false);
        triggerError(localizeAuthMessage(res.message) || (isBn ? 'সাইন আপ ব্যর্থ হয়েছে। অনুগ্রহ করে লেখা তথ্যগুলো যাচাই করুন।' : 'Signup failed. Please check the details entered.'));
        return;
      }

      setSignupSuccess(true);
      setIsSigningUp(false);
      if (saveOnSignup) {
        persistRemembered(cleanUser, cleanPass, true);
        setRememberMe(true);
      }

      // Pre-fill login credentials so user can log in seamlessly
      setLoginIdentifier(cleanUser);
      setLoginPassword(cleanPass);

      try {
        confetti({ particleCount: 90, spread: 70, origin: { y: 0.6 } });
      } catch {
        // safe fallback
      }

      // Smooth standard animated transition to login screen after celebration
      setTimeout(() => {
        setSignupSuccess(false);
        setAuthView('USER_LOGIN');
        setSuccessMessage(isBn ? `${signupFullName.trim()}-এর জন্য অ্যাকাউন্ট তৈরি হয়েছে! অনুগ্রহ করে লগইন করতে আপনার তথ্য লিখুন।` : `Account created for ${signupFullName.trim()}! Please enter your credentials to log in.`);
      }, 950);
    }, 500);
  };

  // Handle Simplified Password Reset Request to Admin (Single Note Submission)
  const handleSubmitResetRequestToAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    const cleanNote = resetReqUserNote.trim();
    if (!cleanNote) {
      triggerError(isBn ? 'অনুগ্রহ করে কেন্দ্রীয় অ্যাডমিনের জন্য আপনার রিসেট অনুরোধের নোট বা বার্তা লিখুন।' : 'Please write your reset request note or message for the Central Admin.');
      return;
    }

    const res = await requestPasswordResetFromAdmin({
      fullName: 'Field Officer (AFO)',
      emailOrPhone: loginIdentifier.trim() || 'Outlet User',
      userNote: cleanNote
    });

    if (!res.success) {
      triggerError(localizeAuthMessage(res.message) || (isBn ? 'রিসেট অনুরোধ জমা দেওয়া যায়নি।' : 'Could not submit reset request.'));
      return;
    }

    const generatedTicket = res.requestId || 'REQ-' + Date.now().toString().slice(-6);

    try {
      confetti({ particleCount: 90, spread: 70, origin: { y: 0.6 } });
    } catch {
      // safe fallback
    }

    setResetSuccessDetails({
      ticketId: generatedTicket,
      note: cleanNote
    });
    setAuthView('USER_FORGOT_SUCCESS');
  };

  // On clicking OK / Back to login -> Direct transition to login section
  const handleResetSuccessOk = () => {
    setResetReqUserNote('');
    setResetSuccessDetails(null);
    setErrorMessage(null);
    setSuccessMessage(null);
    setAuthView('USER_LOGIN');
  };

  // Helper for text-only input sanitization (letters and spaces only)
  const handleTextOnlyChange = (setter: (val: string) => void) => (e: React.ChangeEvent<HTMLInputElement>) => {
    const sanitized = e.target.value.replace(/[^a-zA-Z\s.-]/g, '');
    setter(sanitized);
  };

  // Helper for numeric-only input sanitization (numbers only)
  const handleNumericOnlyChange = (setter: (val: string) => void, maxLength?: number) => (e: React.ChangeEvent<HTMLInputElement>) => {
    let sanitized = e.target.value.replace(/[^0-9]/g, '');
    if (maxLength && sanitized.length > maxLength) {
      sanitized = sanitized.slice(0, maxLength);
    }
    setter(sanitized);
  };

  // Brand header rendered inside each view so it crossfades with the form (no layout jump)
  const brandHeader = (
        <div className={authView === 'USER_SIGNUP' ? 'flex items-center gap-3' : 'text-center space-y-2'}>
          {authView === 'USER_SIGNUP'
            ? <BankLogo className="w-9 h-9 rounded-xl" iconClassName="w-5 h-5" />
            : <div className="flex justify-center"><BankLogo className="w-12 h-12 rounded-2xl" iconClassName="w-7 h-7" /></div>}

          <div className={authView === 'USER_SIGNUP' ? 'min-w-0 flex-1 text-left' : 'space-y-2'}>
            <h2 style={{ fontFamily: AUTH_TITLE_FONT }} className={`${authView === 'USER_SIGNUP' ? 'text-base sm:text-lg leading-tight truncate' : 'text-xl sm:text-2xl'} font-bold tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>
              {isBn ? 'আউটলেটের কাজের তথ্য' : 'Outlet Work Data'}
            </h2>
            <p className={`${authView === 'USER_SIGNUP' ? 'text-[11px] truncate' : 'text-xs'} font-medium ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              {isBn ? 'BRAC ব্যাংক ফিল্ড অফিসার (AFO) ওয়ার্ক স্টেশন' : 'BRAC Bank Field Officer (AFO) Work Station'}
            </p>
          </div>

          {authView === 'USER_SIGNUP' && (
            <span className={`shrink-0 px-2.5 py-1 rounded-full text-[10px] sm:text-[11px] font-bold whitespace-nowrap ${isDark ? 'bg-teal-500/15 text-teal-200 border border-teal-500/40' : 'bg-teal-50 text-teal-800 border border-teal-200'}`}>
              {isBn ? 'নিবন্ধন (সাইন আপ)' : 'Register (Sign Up)'}
            </span>
          )}
        </div>
  );

  return (
    <div className="relative w-full max-w-5xl mx-auto my-auto p-3" style={{ fontFamily: AUTH_FONT }}>
      {/* Design No. 3 page backdrop: calm teal trust gradient with mint glow */}
      <div aria-hidden="true" className={`fixed inset-0 -z-10 ${isDark ? 'bg-[radial-gradient(1100px_600px_at_15%_-10%,rgba(18,128,145,0.55),transparent_60%),radial-gradient(900px_500px_at_90%_110%,rgba(45,212,191,0.16),transparent_55%),linear-gradient(160deg,#03201E,#0B3B39_55%,#062B29)]' : 'bg-[radial-gradient(1100px_600px_at_15%_-10%,rgba(15,118,110,0.20),transparent_60%),radial-gradient(900px_500px_at_90%_110%,rgba(45,212,191,0.22),transparent_55%),linear-gradient(160deg,#E8F4F1,#DCEFEA_55%,#EEF7F2)]'}`} />
      <div className={`relative rounded-[32px] overflow-hidden shadow-[0_30px_70px_-18px_rgba(11,59,57,0.40),0_12px_28px_-12px_rgba(15,118,110,0.25)] ring-1 ${isDark ? 'ring-teal-300/20' : 'ring-teal-200/70'} border ${isDark ? 'border-[#134E4A]' : 'border-[#BFE0D8]'}`}>
        {/* Dark green branding bar */}
        <div className="bg-gradient-to-r from-[#062B29] via-[#0B3B39] to-[#0F766E] text-white px-5 sm:px-8 py-3.5 border-b-2 border-[#2DD4BF]/60 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <BankLogo className="w-9 h-9 rounded-xl" iconClassName="w-5 h-5" />
            <div className="leading-tight min-w-0">
              <p style={{ fontFamily: AUTH_TITLE_FONT }} className="text-sm sm:text-base font-bold tracking-tight truncate">BRAC Bank</p>
              <p className="text-[10px] sm:text-[11px] text-teal-100/85 font-medium truncate">{isBn ? 'আউটলেট ওয়ার্ক পোর্টাল' : 'Outlet Work Portal'}</p>
            </div>
          </div>
          <p className="hidden sm:block text-[11px] font-bold tracking-wide text-teal-50/90 whitespace-nowrap">
            {isBn ? 'এজেন্ট ব্যাংকিং • আউটলেট পোর্টাল' : 'Agent Banking • Outlet Portal'}
          </p>
        </div>

        <div className="relative flex lg:h-[632px]">
          {/* Intro panel (desktop only) — Design No. 3 glass panel, slides right on Register */}
          <div
            style={{ transform: authView === 'USER_SIGNUP' ? 'translateX(138.1%)' : 'translateX(0)' }}
            className="hidden lg:flex absolute left-0 top-0 bottom-0 w-[42%] z-10 flex-col justify-between gap-5 bg-gradient-to-br from-[#0B3B39] via-[#0E4A45] to-[#0F766E] text-white p-8 overflow-hidden transition-transform duration-[800ms] will-change-transform transform-gpu ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none"
          >
            {/* Layered waves + mint glow */}
            <div aria-hidden="true" style={{ transform: authView === 'USER_SIGNUP' ? 'translateX(-36px)' : 'translateX(0)' }} className="absolute -right-20 -top-24 w-64 h-64 rounded-full bg-[#2DD4BF]/20 blur-2xl transition-transform duration-[800ms] ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none" />
            <div aria-hidden="true" style={{ transform: authView === 'USER_SIGNUP' ? 'translateX(24px)' : 'translateX(0)' }} className="absolute -left-24 top-1/3 w-56 h-56 rounded-full bg-white/[0.07] blur-xl transition-transform duration-[800ms] ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none" />
            <svg aria-hidden="true" className="absolute inset-x-0 bottom-0 w-full pointer-events-none" viewBox="0 0 420 190" preserveAspectRatio="none">
              <path d="M0,90 C90,40 170,140 260,105 C330,78 380,95 420,70 L420,190 L0,190 Z" fill="rgba(45,212,191,0.16)" />
              <path d="M0,130 C80,90 180,175 270,140 C340,112 385,128 420,108 L420,190 L0,190 Z" fill="rgba(255,255,255,0.10)" />
              <path d="M0,162 C90,128 190,195 285,168 C350,150 390,160 420,146 L420,190 L0,190 Z" fill="rgba(4,47,46,0.35)" />
            </svg>
            <AnimatePresence mode="popLayout" initial={false}>
            {authView === 'USER_SIGNUP' ? (
            <motion.div key="register-guide" variants={guideVariants} initial="hidden" animate="show" exit={{ opacity: 0, x: -32, filter: 'blur(6px)', transition: { duration: shouldReduceMotion ? 0 : 0.3, ease: 'easeIn' } }} className="relative space-y-4">
              <motion.div variants={guideItem} className="space-y-2">
                <h1 style={{ fontFamily: AUTH_TITLE_FONT }} className="text-[28px] font-bold leading-snug tracking-tight">
                  {isBn ? 'আউটলেট অ্যাকাউন্ট তৈরি করুন' : 'Create Your Outlet Account'}
                </h1>
                <p className="text-[13px] leading-relaxed text-teal-50/85">
                  {isBn
                    ? 'সঠিক তথ্য দিয়ে নিবন্ধন সম্পন্ন করুন — আপনার আউটলেটের কাজ এক জায়গা থেকেই পরিচালনা করুন।'
                    : 'Register with correct information to manage your outlet work from one secure place.'}
                </p>
              </motion.div>
              <motion.div variants={guideItem}><motion.div animate={shouldReduceMotion ? undefined : { y: [0, -4, 0] }} transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}><GlassOutletCard isBn={isBn} /></motion.div></motion.div>
              <ul className="space-y-2 text-[13px] font-medium text-teal-50/95">
                <motion.li variants={guideItem} className="flex items-center gap-2.5 rounded-2xl border border-white/15 bg-white/[0.08] backdrop-blur px-3 py-2.5"><Building2 className="w-6 h-6 p-1 rounded-lg bg-[#2DD4BF]/20 ring-1 ring-[#2DD4BF]/40 text-teal-100 shrink-0" />{isBn ? 'নির্ধারিত আউটলেটের নাম ও কোড সঠিকভাবে দিন' : 'Use your assigned outlet name and code correctly'}</motion.li>
                <motion.li variants={guideItem} className="flex items-center gap-2.5 rounded-2xl border border-white/15 bg-white/[0.08] backdrop-blur px-3 py-2.5"><Mail className="w-6 h-6 p-1 rounded-lg bg-[#2DD4BF]/20 ring-1 ring-[#2DD4BF]/40 text-teal-100 shrink-0" />{isBn ? 'Gmail দিয়ে যাচাই সম্পন্ন করুন' : 'Verify your identity with Gmail'}</motion.li>
                <motion.li variants={guideItem} className="flex items-center gap-2.5 rounded-2xl border border-white/15 bg-white/[0.08] backdrop-blur px-3 py-2.5"><Lock className="w-6 h-6 p-1 rounded-lg bg-[#2DD4BF]/20 ring-1 ring-[#2DD4BF]/40 text-teal-100 shrink-0" />{isBn ? '৪-সংখ্যার PIN বেছে নিন ও গোপন রাখুন' : 'Choose a 4-digit PIN and keep it secret'}</motion.li>
              </ul>
            </motion.div>
            ) : (
            <motion.div key="login-guide" variants={guideVariants} initial="hidden" animate="show" exit={{ opacity: 0, x: 32, filter: 'blur(6px)', transition: { duration: shouldReduceMotion ? 0 : 0.3, ease: 'easeIn' } }} className="relative space-y-4">
              <motion.div variants={guideItem} className="space-y-2">
                <h1 style={{ fontFamily: AUTH_TITLE_FONT }} className="text-[28px] font-bold leading-snug tracking-tight">
                  {isBn ? 'আউটলেট ওয়ার্ক পোর্টাল' : 'Outlet Work Portal'}
                </h1>
                <p className="text-[13px] leading-relaxed text-teal-50/85">
                  {isBn
                    ? 'এজেন্ট ব্যাংকিং আউটলেটের দৈনন্দিন কাজ, হিসাব ও রিপোর্ট — সব এক জায়গায়, নিরাপদে।'
                    : 'Daily outlet operations, accounts and reports for Agent Banking — all in one secure place.'}
                </p>
              </motion.div>
              <motion.div variants={guideItem}><motion.div animate={shouldReduceMotion ? undefined : { y: [0, -4, 0] }} transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}><GlassOutletCard isBn={isBn} /></motion.div></motion.div>
              <ul className="space-y-2 text-[13px] font-medium text-teal-50/95">
                <motion.li variants={guideItem} className="flex items-center gap-2.5 rounded-2xl border border-white/15 bg-white/[0.08] backdrop-blur px-3 py-2.5"><ShieldCheck className="w-6 h-6 p-1 rounded-lg bg-[#2DD4BF]/20 ring-1 ring-[#2DD4BF]/40 text-teal-100 shrink-0" />{isBn ? 'সুরক্ষিত লগইন ও সেশন' : 'Secure login & session'}</motion.li>
                <motion.li variants={guideItem} className="flex items-center gap-2.5 rounded-2xl border border-white/15 bg-white/[0.08] backdrop-blur px-3 py-2.5"><Building2 className="w-6 h-6 p-1 rounded-lg bg-[#2DD4BF]/20 ring-1 ring-[#2DD4BF]/40 text-teal-100 shrink-0" />{isBn ? 'আউটলেটভিত্তিক প্রবেশাধিকার' : 'Outlet-based access control'}</motion.li>
                <motion.li variants={guideItem} className="flex items-center gap-2.5 rounded-2xl border border-white/15 bg-white/[0.08] backdrop-blur px-3 py-2.5"><Lock className="w-6 h-6 p-1 rounded-lg bg-[#2DD4BF]/20 ring-1 ring-[#2DD4BF]/40 text-teal-100 shrink-0" />{isBn ? 'আপনার তথ্য সম্পূর্ণ সুরক্ষিত' : 'Your information stays protected'}</motion.li>
              </ul>
            </motion.div>
            )}
            </AnimatePresence>
            <div className="relative space-y-2.5">
              <div className="flex flex-wrap gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 backdrop-blur px-3 py-1.5 text-[11px] font-bold text-teal-50"><ShieldCheck className="w-3.5 h-3.5 text-[#5EEAD4]" />{isBn ? 'নিরাপদ' : 'Secure'}</span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 backdrop-blur px-3 py-1.5 text-[11px] font-bold text-teal-50"><Lock className="w-3.5 h-3.5 text-[#5EEAD4]" />{isBn ? 'সুরক্ষিত' : 'Protected'}</span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 backdrop-blur px-3 py-1.5 text-[11px] font-bold text-teal-50"><CheckCircle2 className="w-3.5 h-3.5 text-[#5EEAD4]" />{isBn ? 'যাচাইকৃত' : 'Verified'}</span>
              </div>
              <p className="flex items-center gap-2 text-[11px] font-semibold text-teal-50/80">
                <Lock className="w-3.5 h-3.5 shrink-0" />
                {isBn ? 'নিরাপত্তার জন্য আপনার PIN কারো সঙ্গে শেয়ার করবেন না।' : 'For your security, never share your PIN with anyone.'}
              </p>
            </div>
          </div>

      {/* Form Card Container */}
      <div
        id="auth-card-container"
        className={`relative w-full lg:w-[58%] lg:ml-[42%] min-w-0 lg:h-full flex flex-col justify-center p-5 sm:p-6 lg:transition-transform lg:duration-[800ms] lg:ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none will-change-transform transform-gpu ${authView === 'USER_SIGNUP' ? 'lg:-translate-x-[72.414%]' : 'lg:translate-x-0'} ${
          isDark
            ? 'bg-[#0B2422] text-white'
            : 'bg-[#FFFEFA] text-slate-900'
        }`}
      >
        {/* Notifications & Shaking Error Feedback */}
        {errorMessage && (
          <div
            id="auth-error-banner"
            className={`p-3.5 rounded-2xl bg-rose-500/15 border-2 border-rose-500/30 text-rose-600 dark:text-rose-400 text-xs flex items-start gap-2.5 shadow-sm lg:absolute lg:top-4 lg:left-6 lg:right-6 lg:z-40 lg:shadow-lg lg:backdrop-blur ${
              shakeError ? 'animate-shake' : 'animate-fadeIn'
            }`}
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600 dark:text-rose-400" />
            <span className="leading-relaxed font-semibold">{errorMessage}</span>
          </div>
        )}

        {successMessage && (
          <div
            id="auth-success-banner"
            className="p-3.5 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-700 dark:text-emerald-400 text-xs flex items-start gap-2.5 animate-fadeIn font-semibold lg:absolute lg:top-4 lg:left-6 lg:right-6 lg:z-40 lg:shadow-lg lg:backdrop-blur"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <span className="leading-relaxed">{successMessage}</span>
          </div>
        )}

        {/* Registration: panda drops in and hangs from the branding bar */}
        <AnimatePresence>
          {authView === 'USER_SIGNUP' && (
            <motion.div
              key="hanging-panda"
              className="absolute z-30 -top-3.5 left-[58%] lg:left-[60%] hidden sm:block"
              initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -76 }}
              animate={{ opacity: 1, y: 0 }}
              exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -76, transition: { duration: 0.3, ease: 'easeIn' } }}
              transition={shouldReduceMotion ? { duration: 0.15 } : { delay: 0.3, type: 'spring', stiffness: 260, damping: 17 }}
            >
              <PandaPasswordToggle
                mode="idle"
                hanging
                isBn={isBn}
                reduceMotion={!!shouldReduceMotion}
              />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Animated Views Container */}
        <AnimatePresence mode="popLayout" initial={false}>
          {/* ======================================================== */}
          {/* VIEW 1: USER (AFO) LOGIN                                 */}
          {/* ======================================================== */}
          {authView === 'USER_LOGIN' && (
            <motion.div
              key="USER_LOGIN"
              initial={{ opacity: 0, x: shouldReduceMotion ? 0 : -32, scale: shouldReduceMotion ? 1 : 0.985, filter: shouldReduceMotion ? 'blur(0px)' : 'blur(6px)' }}
              animate={{ opacity: 1, x: 0, scale: 1, filter: 'blur(0px)' }}
              exit={{ opacity: 0, x: shouldReduceMotion ? 0 : 32, scale: shouldReduceMotion ? 1 : 0.985, filter: shouldReduceMotion ? 'blur(0px)' : 'blur(6px)', transition: { duration: shouldReduceMotion ? 0 : 0.3, ease: 'easeIn' } }}
              transition={viewTransition}
              className="space-y-6"
            >
              {brandHeader}
              <form id="user-login-form" onSubmit={handleUserLogin} className="space-y-4">
                <div className="pb-0.5">
                  <span className={`text-sm font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
                    {isBn ? 'ব্যবহারকারী লগইন' : 'User Login'}
                  </span>
                </div>

                {/* Username / Gmail Field */}
                <div>
                  <label className={`block text-[11px] font-semibold mb-1.5 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                    {isBn ? 'ইউজারনেম বা Gmail *' : 'Username or Gmail *'}
                  </label>
                  <div className="relative group">
                    <User className="w-4 h-4 text-slate-400 group-focus-within:text-teal-700 transition-colors absolute left-3.5 top-3" />
                    <input
                      ref={loginUsernameRef}
                      id="user-login-identifier-input"
                      name="username"
                      type="text"
                      required
                      autoComplete="username"
                      value={loginIdentifier}
                      onChange={(e) => setLoginIdentifier(e.target.value)}
                      onFocus={() => setLoginFocus('username')}
                      onBlur={(e) => {
                        if (!(e.relatedTarget as HTMLElement | null)?.closest('[data-panda-toggle]')) setLoginFocus(null);
                      }}
                      placeholder={isBn ? 'আপনার ইউজারনেম বা নিবন্ধিত ইমেইল লিখুন' : 'Type your username or registered email'}
                      className={`w-full pl-10 pr-3 py-2.5 rounded-2xl border text-[13px] leading-5 font-medium placeholder:font-normal placeholder:tracking-normal focus:outline-none focus:ring-2 focus:ring-offset-0 ${
                        isDark
                          ? 'bg-slate-900/70 border-slate-700 hover:border-teal-500/50 text-white placeholder-slate-500 focus:border-teal-500 focus:ring-teal-500/25'
                          : 'bg-[#F4FAF8] border-slate-200 hover:border-teal-300 text-slate-900 placeholder-slate-400 focus:border-teal-700 focus:ring-teal-700/15'
                      }`}
                    />
                  </div>
                </div>

                {/* Password Field (4-Digit) */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className={`block text-[11px] font-semibold ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                      {isBn ? '৪-সংখ্যার পাসওয়ার্ড *' : '4-Digit Password *'}
                    </label>
                    <button
                      id="user-forgot-password-link"
                      type="button"
                      onClick={() => {
                        setAuthView('USER_FORGOT');
                        setResetReqUserNote('');
                        setErrorMessage(null);
                        setSuccessMessage(null);
                      }}
                      className="text-[11px] font-semibold text-teal-700 dark:text-teal-400 hover:underline cursor-pointer"
                    >
                      {isBn ? 'পাসওয়ার্ড ভুলে গেছেন?' : 'Forgot Password?'}
                    </button>
                  </div>
                  <div className="relative flex items-center gap-3">
                    {/* Real password field for browser password managers:
                        autofill lands here and syncs into the PIN boxes. */}
                    <input
                      ref={loginPasswordRef}
                      id="user-login-password-input"
                      name="password"
                      type="password"
                      autoComplete="current-password"
                      tabIndex={-1}
                      aria-hidden="true"
                      value={loginPassword}
                      onChange={(e) => {
                        const digits = e.target.value.replace(/[^0-9]/g, '').slice(0, 4);
                        if (digits && digits !== loginPassword) triggerPandaGrin();
                        setLoginPassword(digits);
                      }}
                      className="absolute left-0 top-0 w-px h-px opacity-0 pointer-events-none"
                    />
                    <PinBoxes
                      value={loginPassword}
                      onChange={(v) => { lastManualPinEditAt.current = Date.now(); setLoginPassword(v); }}
                      show={showLoginPassword}
                      isDark={isDark}
                      isBn={isBn}
                      idPrefix="user-login-pin"
                      onFocus={() => setLoginFocus('pin')}
                      onBlur={(e) => {
                        const next = e.relatedTarget as HTMLElement | null;
                        if (!next?.id?.startsWith('user-login-pin') && !next?.closest('[data-panda-toggle]')) {
                          setLoginFocus(null);
                        }
                      }}
                    />
                    <PandaPasswordToggle
                      mode={showLoginPassword ? 'shown' : loginFocus === 'pin' ? 'covering' : loginFocus === 'username' ? 'username' : 'idle'}
                      show={showLoginPassword}
                      isBn={isBn}
                      grin={pandaGrin}
                      reduceMotion={!!shouldReduceMotion}
                      onToggle={() => setShowLoginPassword(!showLoginPassword)}
                    />
                  </div>
                </div>

                {/* Remember Me Option */}
                <div className="flex items-center justify-between pt-1">
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      id="remember-credentials-checkbox"
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="w-4 h-4 rounded border-slate-300 text-teal-700 focus:ring-teal-500 dark:border-slate-700 dark:bg-slate-900 cursor-pointer"
                    />
                    <span className={`text-[11px] font-medium ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                      {isBn ? 'লগইন তথ্য মনে রাখুন' : 'Remember credentials'}
                    </span>
                  </label>
                </div>

                {/* Login Submit Button with animated sliding arrow */}
                <button
                  id="user-login-submit-btn"
                  type="submit"
                  disabled={isLoggingIn || !isCloudDataLoaded}
                  className="group w-full py-3 rounded-full text-xs font-bold transition-all active:scale-98 shadow-lg shadow-teal-950/30 ring-1 ring-teal-200/40 flex items-center justify-center gap-2 cursor-pointer mt-2 overflow-hidden bg-gradient-to-r from-[#0B3B39] via-[#0F766E] to-[#14B8A6] hover:from-[#0E4A45] hover:via-[#128091] hover:to-[#0D9488] text-white disabled:opacity-60"
                >
                    {isLoggingIn && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>{!isCloudDataLoaded ? (isBn ? 'লোড হচ্ছে...' : 'Loading...') : isLoggingIn ? (isBn ? 'যাচাই করা হচ্ছে...' : 'Verifying...') : (isBn ? 'লগইন' : 'Login')}</span>
                  <motion.span
                    animate={{ x: isLoggingIn ? 14 : 0 }}
                    transition={{ type: 'spring', stiffness: 400, damping: 20 }}
                    className="inline-flex items-center group-hover:translate-x-1 transition-transform"
                  >
                    <ArrowRight className="w-4 h-4" />
                  </motion.span>
                </button>

                {/* New user? Register section */}
                <div className="pt-3">
                  <div className="flex items-center gap-3" aria-hidden="true">
                    <span className={`h-px flex-1 ${isDark ? 'bg-slate-700' : 'bg-slate-200'}`} />
                    <span className={`text-[11px] font-semibold ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                      {isBn ? 'নতুন ব্যবহারকারী?' : 'New here?'}
                    </span>
                    <span className={`h-px flex-1 ${isDark ? 'bg-slate-700' : 'bg-slate-200'}`} />
                  </div>
                  <button
                    id="goto-register-link-btn"
                    type="button"
                    onClick={() => {
                      setAuthView('USER_SIGNUP');
                      setErrorMessage(null);
                      setSuccessMessage(null);
                    }}
                    className={`group mt-3 w-full py-3 rounded-full border-2 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-98 ${
                      isDark
                        ? 'border-teal-400/50 bg-teal-400/10 text-teal-200 hover:bg-teal-400/20 hover:border-teal-300'
                        : 'border-teal-300 bg-teal-50 text-teal-900 hover:bg-teal-100 hover:border-teal-400'
                    }`}
                  >
                    <UserPlus className="w-4 h-4" />
                    <span>{isBn ? 'নতুন অ্যাকাউন্ট তৈরি করুন (নিবন্ধন)' : 'Create New Account (Register)'}</span>
                    <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                  </button>
                </div>
              </form>
            </motion.div>
          )}

          {/* ======================================================== */}
          {/* VIEW 2: USER (AFO) SIGN UP (Hover Zoom Animation on Boxes)*/}
          {/* ======================================================== */}
          {authView === 'USER_SIGNUP' && (
            <motion.div
              key="USER_SIGNUP"
              initial={{ opacity: 0, x: shouldReduceMotion ? 0 : 32, scale: shouldReduceMotion ? 1 : 0.985, filter: shouldReduceMotion ? 'blur(0px)' : 'blur(6px)' }}
              animate={{ opacity: 1, x: 0, scale: 1, filter: 'blur(0px)' }}
              exit={{ opacity: 0, x: shouldReduceMotion ? 0 : -32, scale: shouldReduceMotion ? 1 : 0.985, filter: shouldReduceMotion ? 'blur(0px)' : 'blur(6px)', transition: { duration: shouldReduceMotion ? 0 : 0.3, ease: 'easeIn' } }}
              transition={viewTransition}
              className="space-y-3"
            >
              {brandHeader}
              <form id="user-signup-form" onSubmit={handleUserSignup} className="space-y-2.5">
                {/* 1. Assigned Outlet Name & Code (Hover Zoom) */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div className="sm:col-span-2 transition-all duration-200 ease-out hover:scale-[1.015] focus-within:scale-[1.015]">
                    <label className={`block text-[11px] font-semibold mb-1 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                      {isBn ? '১. নির্ধারিত আউটলেটের নাম *' : '1. Assigned Outlet Name *'}
                    </label>
                    <div className="relative group">
                      <Building2 className="w-4 h-4 text-slate-400 group-focus-within:text-teal-700 transition-colors absolute left-3.5 top-2.5" />
                      <input
                        id="signup-outlet-input"
                        type="text"
                        required
                        value={signupOutletName}
                        onChange={handleTextOnlyChange(setSignupOutletName)}
                        placeholder={isBn ? 'আপনার নির্ধারিত আউটলেটের নাম লিখুন' : 'Type your assigned outlet name'}
                        className={`w-full pl-10 pr-3 py-2 rounded-2xl border text-[13px] leading-5 font-medium placeholder:font-normal placeholder:tracking-normal focus:outline-none focus:ring-2 focus:ring-offset-0 transition-shadow ${
                          isDark
                            ? 'bg-slate-900/70 border-slate-700 hover:border-teal-500/50 text-white placeholder-slate-500 focus:border-teal-500 focus:ring-teal-500/25'
                            : 'bg-[#F4FAF8] border-slate-200 hover:border-teal-300 text-slate-900 placeholder-slate-400 focus:border-teal-700 focus:ring-teal-700/15'
                        }`}
                      />
                    </div>
                  </div>

                  <div className="transition-all duration-200 ease-out hover:scale-[1.015] focus-within:scale-[1.015]">
                                        <label className={`block text-[11px] font-semibold mb-1 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                      {isBn ? 'আউটলেট কোড *' : 'Outlet Code *'}
                    </label>
                    <div className="relative group">
                      <Hash className="w-3.5 h-3.5 text-slate-400 group-focus-within:text-teal-700 transition-colors absolute left-3 top-2.5" />
                      <input
                        id="signup-outlet-code-input"
                        type="text"
                        required
                        inputMode="numeric"
                        value={signupOutletCode}
                        onChange={handleNumericOnlyChange(setSignupOutletCode, 10)}
                        placeholder={isBn ? 'আউটলেট কোড লিখুন (শুধুমাত্র সংখ্যা)' : 'Type outlet code (numbers only)'}
                        className={`w-full pl-8 pr-2.5 py-2 rounded-2xl border text-[13px] leading-5 font-semibold placeholder:font-normal placeholder:tracking-normal focus:outline-none focus:ring-2 focus:ring-offset-0 transition-shadow ${
                          isDark
                            ? 'bg-slate-900/70 border-slate-700 hover:border-teal-500/50 text-white placeholder-slate-500 focus:border-teal-500 focus:ring-teal-500/25'
                            : 'bg-[#F4FAF8] border-slate-200 hover:border-teal-300 text-slate-900 placeholder-slate-400 focus:border-teal-700 focus:ring-teal-700/15'
                        }`}
                      />
                    </div>
                  </div>
                </div>
                
                {/* Assigned District & 2. Full Name */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {/* Assigned District Dropdown */}
                  <div className="relative z-20">
                    <label className={`block text-[11px] font-semibold mb-1 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                      {isBn ? 'নির্ধারিত জেলা *' : 'Assigned District *'}
                    </label>
                    <DistrictDropdown value={signupDistrict} onChange={setSignupDistrict} isDark={isDark} isBn={isBn} />
                  </div>
                  {/* 2. Full Name (Hover Zoom) */}
                  <div className="transition-all duration-200 ease-out hover:scale-[1.015] focus-within:scale-[1.015]">
                    <label className={`block text-[11px] font-semibold mb-1 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                      {isBn ? '২. পুরো নাম *' : '2. Full Name *'}
                    </label>
                    <div className="relative group">
                      <User className="w-4 h-4 text-slate-400 group-focus-within:text-teal-700 transition-colors absolute left-3.5 top-2.5" />
                      <input
                        id="signup-fullname-input"
                        type="text"
                        required
                        value={signupFullName}
                        onChange={handleTextOnlyChange(setSignupFullName)}
                        placeholder={isBn ? 'আপনার পুরো নাম লিখুন' : 'Type your full name'}
                        className={`w-full pl-10 pr-3 py-2 rounded-2xl border text-[13px] leading-5 font-medium placeholder:font-normal placeholder:tracking-normal focus:outline-none focus:ring-2 focus:ring-offset-0 transition-shadow ${
                          isDark
                            ? 'bg-slate-900/70 border-slate-700 hover:border-teal-500/50 text-white placeholder-slate-500 focus:border-teal-500 focus:ring-teal-500/25'
                            : 'bg-[#F4FAF8] border-slate-200 hover:border-teal-300 text-slate-900 placeholder-slate-400 focus:border-teal-700 focus:ring-teal-700/15'
                        }`}
                      />
                    </div>
                  </div>
                </div>

                                {/* 3. Gmail Address (Verified via Google Sign-In) */}
                <div>
                  <label className={`block text-[11px] font-semibold mb-1 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                    {isBn ? '৩. Gmail ঠিকানা (Google দিয়ে যাচাই করুন) *' : '3. Gmail Address (Verify with Google) *'}
                  </label>
                  <div className={`rounded-2xl border p-2 transition-all ${
                    googleEmailVerified && signupEmail
                      ? isDark ? 'border-teal-500/50 bg-teal-500/10' : 'border-teal-200 bg-gradient-to-br from-teal-50 to-emerald-50/60'
                      : isDark ? 'border-slate-700 bg-slate-900/50 hover:border-teal-500/50' : 'border-slate-200 bg-[#F4FAF8] hover:border-teal-300'
                  }`}>
                    {googleEmailVerified && signupEmail ? (
                      <div key="google-email-verified" className="flex items-center gap-3">
                        <span className="relative flex items-center justify-center w-9 h-9 rounded-full bg-white shadow-sm border border-teal-100 shrink-0">
                          <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true"><path fill="#4285F4" d="M23.5 12.3c0-.9-.1-1.5-.3-2.2H12v4.3h6.5c-.1 1.1-.8 2.7-2.4 3.8l3.7 2.9c2.3-2.1 3.7-5.1 3.7-8.8z"/><path fill="#34A853" d="M12 24c3.2 0 5.9-1.1 7.9-2.9l-3.7-2.9c-1 .7-2.4 1.2-4.2 1.2-3.2 0-5.9-2.1-6.8-5l-3.9 3C3.2 21.3 7.3 24 12 24z"/><path fill="#FBBC05" d="M5.2 14.4c-.2-.7-.4-1.5-.4-2.4s.1-1.7.4-2.4l-3.9-3C.5 8.2 0 10 0 12s.5 3.8 1.3 5.4l3.9-3z"/><path fill="#EA4335" d="M12 4.7c1.8 0 3 .8 3.7 1.4l3.3-3.2C17.9 1.1 15.2 0 12 0 7.3 0 3.2 2.7 1.3 6.6l3.9 3c.9-2.8 3.6-4.9 6.8-4.9z"/></svg>
                          <span className="absolute -bottom-0.5 -right-0.5 flex items-center justify-center w-4 h-4 rounded-full bg-teal-500 text-white ring-2 ring-white">
                            <Check className="w-2.5 h-2.5" strokeWidth={3.5} />
                          </span>
                        </span>
                        <span className="flex-1 min-w-0">
                          <span className={`flex items-center gap-1.5 text-xs font-extrabold ${isDark ? 'text-teal-200' : 'text-teal-900'}`}>
                            {isBn ? 'Gmail যাচাই সম্পন্ন' : 'Gmail verified'}
                            <CheckCircle2 className="w-3.5 h-3.5 text-teal-700" />
                          </span>
                          <span className={`block truncate text-xs font-semibold ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>{signupEmail}</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setSignupEmail('');
                            setGoogleEmailVerified(false);
                          }}
                          className={`shrink-0 px-3 py-1.5 rounded-full text-[11px] font-bold border cursor-pointer transition-all active:scale-95 ${
                            isDark
                              ? 'border-teal-500/40 text-teal-200 hover:bg-teal-500/15'
                              : 'border-teal-300 bg-white text-teal-800 hover:bg-teal-50'
                          }`}
                        >
                          {isBn ? 'পরিবর্তন করুন' : 'Change'}
                        </button>
                      </div>
                    ) : (
                      <div key="google-signin-button-wrapper" className="flex flex-col sm:flex-row sm:items-center gap-2.5">
                        <div className="flex items-center gap-2.5 flex-1 min-w-0">
                          <span className="flex items-center justify-center w-8 h-8 rounded-full bg-white shadow-sm border border-slate-200 shrink-0">
                            <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true"><path fill="#4285F4" d="M23.5 12.3c0-.9-.1-1.5-.3-2.2H12v4.3h6.5c-.1 1.1-.8 2.7-2.4 3.8l3.7 2.9c2.3-2.1 3.7-5.1 3.7-8.8z"/><path fill="#34A853" d="M12 24c3.2 0 5.9-1.1 7.9-2.9l-3.7-2.9c-1 .7-2.4 1.2-4.2 1.2-3.2 0-5.9-2.1-6.8-5l-3.9 3C3.2 21.3 7.3 24 12 24z"/><path fill="#FBBC05" d="M5.2 14.4c-.2-.7-.4-1.5-.4-2.4s.1-1.7.4-2.4l-3.9-3C.5 8.2 0 10 0 12s.5 3.8 1.3 5.4l3.9-3z"/><path fill="#EA4335" d="M12 4.7c1.8 0 3 .8 3.7 1.4l3.3-3.2C17.9 1.1 15.2 0 12 0 7.3 0 3.2 2.7 1.3 6.6l3.9 3c.9-2.8 3.6-4.9 6.8-4.9z"/></svg>
                          </span>
                          <span className="min-w-0">
                            <span className={`block text-xs font-extrabold ${isDark ? 'text-white' : 'text-slate-800'}`}>
                              {isBn ? 'Google দিয়ে Gmail যাচাই করুন' : 'Verify your Gmail with Google'}
                            </span>
                            <span className={`block text-[11px] font-medium truncate ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                              {isBn ? 'নিরাপদ যাচাইয়ের জন্য আপনার Gmail অ্যাকাউন্ট বেছে নিন' : 'Choose your Gmail account for secure verification'}
                            </span>
                          </span>
                        </div>
                        <div id="google-signin-button" className="flex justify-center sm:justify-end shrink-0 sm:w-[272px] min-h-[44px] [&>div]:!w-full" />
                      </div>
                    )}
                  </div>
                </div>

                {/* 4. Mobile Number & 5. Login Username */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {/* 4. Mobile Number (Hover Zoom) */}
                  <div className="transition-all duration-200 ease-out hover:scale-[1.015] focus-within:scale-[1.015]">
                    <label className={`block text-[11px] font-semibold mb-1 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                      {isBn ? '৪. মোবাইল নম্বর *' : '4. Mobile Number *'}
                    </label>
                    <div className="relative group">
                      <Phone className="w-4 h-4 text-slate-400 group-focus-within:text-teal-700 transition-colors absolute left-3.5 top-2.5" />
                      <input
                        id="signup-phone-input"
                        type="tel"
                        required
                        inputMode="numeric"
                        maxLength={14}
                        value={signupPhone}
                        onChange={handleNumericOnlyChange(setSignupPhone, 14)}
                        placeholder={isBn ? 'আপনার মোবাইল নম্বর লিখুন' : 'Type your mobile number'}
                        className={`w-full pl-10 pr-3 py-2 rounded-2xl border text-[13px] leading-5 font-medium placeholder:font-normal placeholder:tracking-normal focus:outline-none focus:ring-2 focus:ring-offset-0 transition-shadow ${
                          isDark
                            ? 'bg-slate-900/70 border-slate-700 hover:border-teal-500/50 text-white placeholder-slate-500 focus:border-teal-500 focus:ring-teal-500/25'
                            : 'bg-[#F4FAF8] border-slate-200 hover:border-teal-300 text-slate-900 placeholder-slate-400 focus:border-teal-700 focus:ring-teal-700/15'
                        }`}
                      />
                    </div>
                  </div>
                    <div className="transition-all duration-200 ease-out hover:scale-[1.015] focus-within:scale-[1.015]">
                      <label className={`block text-[11px] font-semibold mb-1 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                        {isBn ? '৫. লগইন ইউজারনেম *' : '5. Login Username *'}
                      </label>
                      <div className="relative group">
                        <AtSign className="w-4 h-4 text-slate-400 group-focus-within:text-teal-700 transition-colors absolute left-3.5 top-2.5" />
                        <input
                          id="signup-username-input"
                          name="username"
                          type="text"
                          required
                          autoComplete="username"
                          value={signupUsername}
                          onChange={(e) => setSignupUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_.-]/g, ''))}
                          placeholder={isBn ? 'আপনার ইউজারনেম লিখুন' : 'Type your username'}
                          className={`w-full pl-10 pr-3 py-2 rounded-2xl border text-[13px] leading-5 font-medium placeholder:font-normal placeholder:tracking-normal focus:outline-none focus:ring-2 focus:ring-offset-0 transition-shadow ${
                            isDark
                              ? 'bg-slate-900/70 border-slate-700 hover:border-teal-500/50 text-white placeholder-slate-500 focus:border-teal-500 focus:ring-teal-500/25'
                              : 'bg-[#F4FAF8] border-slate-200 hover:border-teal-300 text-slate-900 placeholder-slate-400 focus:border-teal-700 focus:ring-teal-700/15'
                          }`}
                        />
                      </div>
                    </div>
                </div>

                {/* 6. Password & 7. Confirm Password */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="transition-all duration-200 ease-out hover:scale-[1.015] focus-within:scale-[1.015]">
                    <label className={`block text-[11px] font-semibold mb-1 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                      {isBn ? '৬. ৪-সংখ্যার পাসওয়ার্ড *' : '6. 4-Digit Password *'}
                    </label>
                    <div className="relative group">
                      <Lock className="w-4 h-4 text-slate-400 group-focus-within:text-teal-700 transition-colors absolute left-3.5 top-2.5" />
                      <input
                        id="signup-password-input"
                        name="password"
                        type={showSignupPassword ? 'text' : 'password'}
                        required
                        autoComplete="new-password"
                        inputMode="numeric"
                        maxLength={4}
                        value={signupPassword}
                        onChange={handleNumericOnlyChange(setSignupPassword, 4)}
                        placeholder={isBn ? '৪-সংখ্যার পাসওয়ার্ড লিখুন' : 'Enter 4-digit password'}
                        className={`w-full pl-10 pr-9 py-2 rounded-2xl border text-[13px] leading-5 font-semibold placeholder:font-normal placeholder:tracking-normal focus:outline-none focus:ring-2 focus:ring-offset-0 transition-shadow ${
                          isDark
                            ? 'bg-slate-900/70 border-slate-700 hover:border-teal-500/50 text-white placeholder-slate-500 focus:border-teal-500 focus:ring-teal-500/25'
                            : 'bg-[#F4FAF8] border-slate-200 hover:border-teal-300 text-slate-900 placeholder-slate-400 focus:border-teal-700 focus:ring-teal-700/15'
                        }`}
                      />
                      <button
                        type="button"
                        aria-label={showSignupPassword ? (isBn ? 'পাসওয়ার্ড লুকান' : 'Hide password') : (isBn ? 'পাসওয়ার্ড দেখান' : 'Show password')}
                        onClick={() => setShowSignupPassword(!showSignupPassword)}
                        className="absolute right-2.5 top-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                      >
                        {showSignupPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>

                  <div className="transition-all duration-200 ease-out hover:scale-[1.015] focus-within:scale-[1.015]">
                    <label className={`block text-[11px] font-semibold mb-1 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                      {isBn ? '৭. পাসওয়ার্ড আবার লিখুন (নিশ্চিত করুন) *' : '7. Confirm Password *'}
                    </label>
                    <div className="relative group">
                      <Lock className="w-4 h-4 text-slate-400 group-focus-within:text-teal-700 transition-colors absolute left-3.5 top-2.5" />
                      <input
                        id="signup-confirm-password-input"
                        type={showSignupConfirmPassword ? 'text' : 'password'}
                        required
                        inputMode="numeric"
                        maxLength={4}
                        autoComplete="new-password"
                        value={signupConfirmPassword}
                        onChange={handleNumericOnlyChange(setSignupConfirmPassword, 4)}
                        placeholder={isBn ? 'পাসওয়ার্ডটি আবার লিখুন' : 'Re-enter your password'}
                        aria-invalid={signupConfirmPassword.length === 4 && signupConfirmPassword !== signupPassword}
                        className={`w-full pl-10 pr-9 py-2 rounded-2xl border text-[13px] leading-5 font-semibold placeholder:font-normal placeholder:tracking-normal focus:outline-none focus:ring-2 focus:ring-offset-0 transition-shadow ${
                          signupConfirmPassword.length === 4 && signupConfirmPassword !== signupPassword
                            ? 'border-red-400 focus:border-red-500 focus:ring-red-500/20 ' + (isDark ? 'bg-slate-900/70 text-white placeholder-slate-500' : 'bg-red-50/50 text-slate-900 placeholder-slate-400')
                            : signupConfirmPassword.length === 4 && signupConfirmPassword === signupPassword
                              ? 'border-teal-500 focus:border-teal-700 focus:ring-teal-700/15 ' + (isDark ? 'bg-slate-900/70 text-white placeholder-slate-500' : 'bg-teal-50/60 text-slate-900 placeholder-slate-400')
                              : isDark
                                ? 'bg-slate-900/70 border-slate-700 hover:border-teal-500/50 text-white placeholder-slate-500 focus:border-teal-500 focus:ring-teal-500/25'
                                : 'bg-[#F4FAF8] border-slate-200 hover:border-teal-300 text-slate-900 placeholder-slate-400 focus:border-teal-700 focus:ring-teal-700/15'
                        }`}
                      />
                      <button
                        type="button"
                        aria-label={showSignupConfirmPassword ? (isBn ? 'পাসওয়ার্ড লুকান' : 'Hide password') : (isBn ? 'পাসওয়ার্ড দেখান' : 'Show password')}
                        onClick={() => setShowSignupConfirmPassword(!showSignupConfirmPassword)}
                        className="absolute right-2.5 top-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                      >
                        {showSignupConfirmPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                    {signupConfirmPassword.length === 4 && signupConfirmPassword === signupPassword && (
                      <p className="mt-1 flex items-center gap-1 text-[11px] font-semibold text-teal-700 dark:text-teal-400">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>{isBn ? 'পাসওয়ার্ড মিলেছে' : 'Passwords match'}</span>
                      </p>
                    )}
                    {signupConfirmPassword.length === 4 && signupConfirmPassword !== signupPassword && (
                      <p className="mt-1 flex items-center gap-1 text-[11px] font-semibold text-red-500">
                        <AlertCircle className="w-3.5 h-3.5" />
                        <span>{isBn ? 'দুইবার দেওয়া পাসওয়ার্ড মিলছে না' : 'Passwords do not match'}</span>
                      </p>
                    )}
                  </div>
                </div>

                {/* Save Credentials Checkbox on Signup */}
                <div>
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      id="signup-save-credentials-checkbox"
                      type="checkbox"
                      checked={saveOnSignup}
                      onChange={(e) => setSaveOnSignup(e.target.checked)}
                      className="w-4 h-4 rounded border-slate-300 text-teal-700 focus:ring-teal-500 dark:border-slate-700 dark:bg-slate-900 cursor-pointer"
                    />
                    <span className={`text-[11px] font-medium ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                      {isBn ? 'দ্রুত ভবিষ্যৎ লগইনের জন্য তথ্য সংরক্ষণ করুন' : 'Save credentials for fast future login'}
                    </span>
                  </label>
                </div>

                {/* Signup Submit Button with Standard Animation */}
                <motion.button
                  id="user-signup-submit-btn"
                  type="submit"
                  disabled={isSigningUp || signupSuccess}
                  whileHover={!(isSigningUp || signupSuccess) ? { scale: 1.015 } : {}}
                  whileTap={!(isSigningUp || signupSuccess) ? { scale: 0.985 } : {}}
                  className={`w-full py-3 rounded-full text-xs font-bold transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer relative overflow-hidden ${
                    signupSuccess
                      ? 'bg-teal-700 text-white shadow-teal-700/30'
                      : isDark 
                        ? 'bg-white hover:bg-slate-100 text-slate-900' 
                        : 'bg-gradient-to-r from-[#0B3B39] via-[#0F766E] to-[#14B8A6] hover:from-[#0E4A45] hover:to-[#0D9488] text-white shadow-teal-950/30 ring-1 ring-teal-200/40'
                  } ${isSigningUp ? 'opacity-90 cursor-wait' : ''}`}
                >
                  {isSigningUp ? (
                    <div className="flex items-center gap-2">
                      <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                      <span>{isBn ? 'অ্যাকাউন্ট তৈরি করা হচ্ছে...' : 'Creating Account...'}</span>
                    </div>
                  ) : signupSuccess ? (
                    <motion.div
                      initial={{ scale: 0.85, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      className="flex items-center gap-2"
                    >
                      <CheckCircle2 className="w-4 h-4 text-teal-200 animate-bounce" />
                      <span>{isBn ? 'সফলভাবে নিবন্ধিত হয়েছে! লগইনে নিয়ে যাওয়া হচ্ছে...' : 'Registered Successfully! Directing to Login...'}</span>
                    </motion.div>
                  ) : (
                    <>
                      <UserCheck className="w-4 h-4" />
                      <span>{isBn ? 'সাইন আপ সম্পন্ন করুন' : 'Complete Sign Up'}</span>
                    </>
                  )}
                </motion.button>

                {/* Already have an account? Back to Login section */}
                <div className="pt-1">
                  <div className="flex items-center gap-3" aria-hidden="true">
                    <span className={`h-px flex-1 ${isDark ? 'bg-slate-700' : 'bg-slate-200'}`} />
                    <span className={`text-[11px] font-semibold ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                      {isBn ? 'আগেই অ্যাকাউন্ট আছে?' : 'Already have an account?'}
                    </span>
                    <span className={`h-px flex-1 ${isDark ? 'bg-slate-700' : 'bg-slate-200'}`} />
                  </div>
                  <button
                    id="back-to-login-link"
                    type="button"
                    onClick={() => {
                      setAuthView('USER_LOGIN');
                      setErrorMessage(null);
                      setSuccessMessage(null);
                    }}
                    className={`group mt-2 w-full py-2.5 rounded-full border-2 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-98 ${
                      isDark
                        ? 'border-teal-400/50 bg-teal-400/10 text-teal-200 hover:bg-teal-400/20 hover:border-teal-300'
                        : 'border-teal-300 bg-teal-50 text-teal-900 hover:bg-teal-100 hover:border-teal-400'
                    }`}
                  >
                    <LogIn className="w-4 h-4" />
                    <span>{isBn ? 'লগইনে ফিরে যান' : 'Back to Login'}</span>
                    <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                  </button>
                </div>
              </form>
            </motion.div>
          )}

          {/* ======================================================== */}
          {/* VIEW 3: USER FORGOT PASSWORD -> SINGLE NOTE REQUEST TO ADMIN */}
          {/* ======================================================== */}
          {authView === 'USER_FORGOT' && (
            <motion.div
              key="USER_FORGOT"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              transition={viewTransition}
              className="space-y-4"
            >
              {brandHeader}
              <div className="flex items-center justify-between pb-1">
                <div className="flex items-center gap-1.5 text-xs font-bold text-teal-700 dark:text-teal-400">
                  <RotateCcw className="w-4 h-4" />
                  <span>{isBn ? 'কেন্দ্রীয় অ্যাডমিনের কাছে রিসেটের অনুরোধ' : 'Request Reset from Central Admin'}</span>
                </div>
                <button
                  id="back-to-user-login-from-forgot-btn"
                  type="button"
                  onClick={() => {
                    setAuthView('USER_LOGIN');
                    setErrorMessage(null);
                    setSuccessMessage(null);
                  }}
                  className="text-xs font-semibold text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 flex items-center gap-1 cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>{isBn ? 'লগইনে ফিরে যান' : 'Back to Login'}</span>
                </button>
              </div>

              <div className="space-y-3.5">
                <div className={`p-3.5 rounded-2xl border text-xs leading-relaxed ${
                  isDark ? 'bg-slate-900/80 border-slate-700 text-slate-300' : 'bg-slate-50 border-slate-200 text-slate-600'
                }`}>
                  <p className="font-semibold text-slate-900 dark:text-white mb-1 flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-teal-500" />
                    {isBn ? 'অ্যাডমিনের জন্য একটি নোট লিখুন' : 'Write a Note for Admin'}
                  </p>
                  {isBn ? 'নিচে আপনার পাসওয়ার্ড রিসেটের অনুরোধ, কারণ বা অ্যাকাউন্টের তথ্য লিখুন। এটি পর্যালোচনার জন্য সরাসরি অ্যাডমিন নোটিফিকেশন সেন্টারে পাঠানো হবে।' : 'Type your password reset request, reason, or account information below. It will be sent directly to the Admin notification center for review.'}
                </div>

                <form id="user-reset-request-to-admin-form" onSubmit={handleSubmitResetRequestToAdmin} className="space-y-3.5">
                  {/* Single Big Note Box */}
                  <div>
                    <label className={`block text-[11px] font-semibold mb-1.5 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                      {isBn ? 'কেন্দ্রীয় অ্যাডমিনের জন্য নোট *' : 'Note for Central Admin *'}
                    </label>
                    <div className="relative group">
                      <textarea
                        id="reset-req-note-input"
                        rows={5}
                        required
                        value={resetReqUserNote}
                        onChange={(e) => setResetReqUserNote(e.target.value)}
                        placeholder={isBn ? 'অ্যাডমিনের পর্যালোচনার জন্য এখানে আপনার রিসেট অনুরোধের নোট, কারণ, ইউজারনেম বা মোবাইল নম্বর লিখুন...' : 'Type your reset request note, reason, username or mobile number here for Admin review...'}
                        className={`w-full p-3.5 rounded-2xl border text-[13px] leading-5 font-medium placeholder:font-normal placeholder:tracking-normal focus:outline-none focus:ring-2 focus:ring-offset-0 resize-none transition-shadow ${
                          isDark
                            ? 'bg-slate-900/70 border-slate-700 hover:border-teal-500/50 text-white placeholder-slate-500 focus:border-teal-500 focus:ring-teal-500/25'
                            : 'bg-[#F4FAF8] border-slate-200 hover:border-teal-300 text-slate-900 placeholder-slate-400 focus:border-teal-700 focus:ring-teal-700/15'
                        }`}
                      />
                    </div>
                  </div>

                  {/* Send Request Button */}
                  <button
                    id="submit-reset-request-to-admin-btn"
                    type="submit"
                    className={`w-full py-3.5 rounded-full text-xs font-bold transition-transform active:scale-98 shadow-sm flex items-center justify-center gap-2 cursor-pointer mt-2 ${
                      isDark 
                        ? 'bg-teal-500 hover:bg-teal-400 text-slate-950 font-black' 
                        : 'bg-teal-700 hover:bg-teal-800 text-white'
                    }`}
                  >
                    <Send className="w-4 h-4" />
                    <span>{isBn ? 'অ্যাডমিন ডেস্কে অনুরোধ পাঠান' : 'Send Request to Admin Desk'}</span>
                  </button>
                </form>
              </div>
            </motion.div>
          )}

          {/* ======================================================== */}
          {/* VIEW 4: USER FORGOT SUCCESS -> IN-PAGE REQUEST SENT SWIPE */}
          {/* ======================================================== */}
          {authView === 'USER_FORGOT_SUCCESS' && (
            <motion.div
              key="USER_FORGOT_SUCCESS"
              initial={{ opacity: 0, x: 25 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -25 }}
              transition={viewTransition}
              className="space-y-4 text-center py-1"
            >
              {brandHeader}
              {/* Request Sent Icon Badge */}
              <div className="relative mx-auto w-14 h-14 rounded-2xl bg-gradient-to-tr from-teal-600 to-[#2DD4BF] flex items-center justify-center text-white shadow-md shadow-teal-500/25">
                <CheckCircle2 className="w-7 h-7 text-white" />
              </div>

              {/* Status Header */}
              <div className="space-y-1.5">
                <h3 className={`text-xl font-black tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>
                  {isBn ? 'অনুরোধ পাঠানো হয়েছে' : 'Submit Request Sent'}
                </h3>

                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-extrabold bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30">
                  <Clock className="w-3.5 h-3.5 animate-pulse" />
                  <span>{isBn ? 'অ্যাডমিনের উত্তরের জন্য অপেক্ষা করুন' : 'Wait for admin reply'}</span>
                </div>
              </div>

              {/* Message Explanation */}
              <p className={`text-xs leading-relaxed ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                {isBn ? 'আপনার পাসওয়ার্ড রিসেট অনুরোধের নোটটি সফলভাবে কেন্দ্রীয় অ্যাডমিন ডেস্কে পাঠানো হয়েছে। অনুগ্রহ করে অ্যাডমিনের পর্যালোচনা ও আপনার তথ্য হালনাগাদের জন্য অপেক্ষা করুন।' : 'Your password reset request note has been successfully sent to the Central Admin Desk. Please wait for the admin to review and update your credentials.'}
              </p>

              {/* Submitted Note Card (Clean - Ticket REF removed) */}
              {resetSuccessDetails?.note && (
                <div className={`p-3 rounded-2xl border text-left text-[11px] space-y-1 ${
                  isDark ? 'bg-slate-900/80 border-slate-800 text-slate-300' : 'bg-slate-50 border-slate-200 text-slate-700'
                }`}>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">{isBn ? 'জমা দেওয়া নোট:' : 'Submitted Note:'}</span>
                  <p className="line-clamp-3 text-slate-600 dark:text-slate-300 italic">"{resetSuccessDetails.note}"</p>
                </div>
              )}

              {/* OK Back to Login Button */}
              <button
                id="reset-success-back-to-login-btn"
                type="button"
                onClick={handleResetSuccessOk}
                className={`w-full py-3.5 rounded-full text-xs sm:text-sm font-bold transition-all active:scale-98 shadow-sm flex items-center justify-center gap-2 cursor-pointer mt-1 ${
                  isDark
                    ? 'bg-white hover:bg-slate-100 text-slate-900'
                    : 'bg-gradient-to-r from-[#0B3B39] via-[#0F766E] to-[#14B8A6] hover:from-[#0E4A45] hover:to-[#0D9488] text-white shadow-teal-950/30 ring-1 ring-teal-200/40'
                }`}
              >
                <span>{isBn ? 'ঠিক আছে (লগইনে ফিরে যান)' : 'OK (Back to Login)'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </motion.div>
          )}

        </AnimatePresence>

      </div>
        </div>
      </div>

      {/* Footer */}
      <div className={`pt-4 pb-1 text-center space-y-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
        <p className="text-[11px] font-semibold">
          © {new Date().getFullYear()} BRAC Bank • {isBn ? 'এজেন্ট ব্যাংকিং ডিভিশন' : 'Agent Banking Division'}
        </p>
        <p className="text-[11px] flex items-center justify-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400 shrink-0" />
          {isBn ? 'আপনার PIN কারো সঙ্গে শেয়ার করবেন না। ব্যাংক কখনো আপনার PIN জানতে চাইবে না।' : 'Never share your PIN with anyone. The bank will never ask for your PIN.'}
        </p>
      </div>
    </div>
  );
};
