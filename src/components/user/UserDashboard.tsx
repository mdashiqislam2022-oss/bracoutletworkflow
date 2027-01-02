import React, { useState, useMemo, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useApp } from '../../context/AppContext';
import {
  Search,
  SlidersHorizontal,
  Calendar,
  Plus,
  FileText,
  TrendingUp,
  MoreVertical,
  ArrowUpRight,
  BookOpen,
  CreditCard,
  ShieldCheck,
  X,
  Layers,
  Banknote,
  FileSpreadsheet,
  ChevronDown,
  Check,
  RotateCcw,
  ArrowRight,
  Truck,
  Lock,
  Wallet,
  Landmark,
  Bell,
  ClipboardList,
  ScrollText,
  PackageCheck,
  HandCoins,
  CircleUserRound,
  Download,
  Copy,
  MessageCircle,
  Printer,
  FileDown
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';
import { playCardSwipeSound } from '../../lib/cardSwipeSound';
import { WorkSubmission, ChequeCardEntry, LoanAccountRecord, ChequeBookRecord, DebitCardRecord } from '../../types';
import { ReceiptModal } from './ReceiptModal';
import { CustomDatePicker } from '../common/CustomDatePicker';
import { t } from '../../utils/translations';

/* Small tear-off calendar page for the hero's empty corner.
   - Huge date, small month/year on top, weekday below; Fri/Sat (weekend
     holiday) dates are red.
   - Drag / click the page to tear it off and peek at the next date;
     after 3 seconds it returns to the real date.
   - At midnight the page tears itself off to the new real date. */
const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const addDays = (d: Date, n: number) => { const c = new Date(d); c.setDate(c.getDate() + n); return c; };
const sameDay = (a: Date, b: Date) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

const CalendarPage: React.FC<{ date: Date; isBn: boolean; curl?: number; torn?: boolean; peel?: number; showStrip?: boolean }> = ({ date, isBn, curl = 0, torn = false, peel = 0, showStrip = true }) => {
  const holiday = date.getDay() === 5 || date.getDay() === 6; // Fri / Sat
  const locale = isBn ? 'bn-BD' : 'en-GB';
  const monthYear = date.toLocaleDateString(locale, { month: 'long', year: 'numeric' });
  const weekday = date.toLocaleDateString(locale, { weekday: 'long' });
  const dayNum = new Intl.NumberFormat(isBn ? 'bn-BD' : 'en-US', { useGrouping: false }).format(date.getDate());
  const curlSize = 17 + curl * 23;
  return (
    <div
      className="absolute inset-0 overflow-hidden rounded-[11px] bg-gradient-to-b from-white via-[#FFFEFA] to-[#F1EFE6] text-[#0B3B39] shadow-[0_18px_30px_-14px_rgba(0,0,0,0.55)] ring-1 ring-black/10"
      style={torn ? { clipPath: 'polygon(0 16.5%,4% 14.5%,8% 17.5%,13% 15%,18% 18%,23% 14.5%,28% 17%,33% 15.5%,38% 18%,43% 14.5%,48% 16.5%,53% 15%,58% 17.5%,63% 14.5%,68% 17%,73% 15%,78% 18%,83% 14.5%,88% 16.5%,93% 15.5%,97% 17.5%,100% 15%,100% 100%,0 100%)' } : undefined}
    >
      {/* top binding strip with holes (hidden on pages inside the
          tear calendar, where a fixed strip stays on the calendar) */}
      {showStrip ? (
        <div className={`relative flex h-[15px] items-center justify-center gap-3.5 ${holiday ? 'bg-gradient-to-r from-[#991B1B] via-[#DC2626] to-[#991B1B]' : 'bg-gradient-to-r from-[#0B3B39] via-[#0F766E] to-[#0B3B39]'}`}>
          {[0, 1, 2].map((i) => (
            <span key={i} className="h-[5px] w-[5px] rounded-full bg-[#062B29] shadow-[inset_0_1px_2px_rgba(0,0,0,0.8),0_1px_0_rgba(255,255,255,0.35)]" />
          ))}
          <span aria-hidden="true" className="absolute inset-x-0 bottom-0 border-b border-dashed border-white/50" />
        </div>
      ) : (
        <div aria-hidden="true" className="h-[15px]" />
      )}
      {torn && (
        <span aria-hidden="true" className="absolute inset-x-0 top-[14px] z-10 h-[7px] bg-gradient-to-b from-[#FFFDF4] to-[#E8E2CF]"
          style={{ clipPath: 'polygon(0 0,4% 55%,8% 10%,13% 70%,18% 15%,23% 80%,28% 25%,33% 65%,38% 10%,43% 75%,48% 30%,53% 60%,58% 5%,63% 80%,68% 25%,73% 65%,78% 10%,83% 75%,88% 30%,93% 60%,97% 15%,100% 55%,100% 100%,0 100%)' }} />
      )}
      <div className="flex flex-col items-center px-1.5 pt-1 text-center">
        <span className={`text-[8px] font-extrabold uppercase tracking-[0.12em] ${holiday ? 'text-red-600' : 'text-[#0F766E]'}`}>{monthYear}</span>
        <span
          style={{ fontFamily: "'Sora', 'Hind Siliguri', sans-serif" }}
          className={`leading-none font-extrabold tabular-nums text-[40px] ${holiday ? 'text-red-600' : 'text-[#0B3B39]'}`}
        >
          {dayNum}
        </span>
        <span className={`text-[9px] font-bold leading-tight ${holiday ? 'text-red-500' : 'text-slate-500'}`}>
          {weekday}{holiday ? (isBn ? ' • ছুটির দিন' : ' • Holiday') : ''}
        </span>
      </div>
      {/* diagonal peel shading: light rolls across the paper as the
          bottom-right corner lifts and curls during drag / tear */}
      <span aria-hidden="true" className="pointer-events-none absolute inset-0 z-[6] transition-opacity duration-200"
        style={{ opacity: Math.max(peel, torn ? 0.85 : 0),
          background: `linear-gradient(${118 + peel * 40}deg, transparent ${58 - peel * 34}%, rgba(11,59,57,${0.10 + peel * 0.16}) ${72 - peel * 26}%, rgba(255,255,255,0.75) ${82 - peel * 20}%, rgba(214,205,182,0.9) 100%)` }} />
      {/* curled bottom-right corner, like a page about to be turned */}
      <span
        aria-hidden="true"
        className="absolute bottom-0 right-0 transition-all duration-300"
        style={{
          width: curlSize, height: curlSize,
          background: 'linear-gradient(315deg, transparent 49%, rgba(11,59,57,0.18) 50%, #E7E2D2 56%, #FFFFFF 100%)',
          borderTopLeftRadius: '100%',
          filter: 'drop-shadow(-3px -3px 4px rgba(11,59,57,0.25))',
        }}
      />
      <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-2 bg-gradient-to-t from-[#0B3B39]/[0.07] to-transparent" />
    </div>
  );
};

/* Login panda walking out from behind the calendar: emerges on
   visible stepping feet with a body bob, steps in front of the
   calendar's right corner and leans its body/shoulder against it
   (the corner tucked behind the panda, arms NOT on the calendar),
   folds both arms across its belly, smiles with a small speech
   bubble (time-of-day greeting), stays leaning a random
   5–10s, unfolds its
   arms, waves goodbye with its right hand, then walks back
   behind. Decorative only; the panda's shape never changes —
   only accessories/expressions vary per visit:
   - sometimes sleepy only late at night (after 10pm): closed
     eyes, a yawn and floating "Zzz" — never in the daytime,
     when the bubble instead talks about work, the weather /
     season, or other daytime topics;
   - festive hat + sparkles on Eid / New Year / Pohela Boishakh
     and other celebration dates;
   - sometimes holding a small flower or balloon in its left paw;
   - a scarf in winter (Dec–Jan), an umbrella in the rainy
     season (Jun–Aug);
   - one random variant per visit (never all at once): floating
     hearts, sunglasses on sunny days, music
     notes, a butterfly landing on its nose, a
     colourful cap, soap bubbles, a Bangladesh flag on Victory
     Day, a camera flash, ice cream in the heat, a kite in the
     afternoon, a flower garland, or a balloon that
     pops as a surprise. Bubble lines also cover food times
     (breakfast / lunch / tea / dinner) and approximate prayer
     times.
   Timing: instead of a fixed CSS loop, a JS timer mounts the
   one-shot 13s animation — first a welcome visit by the user's
   name shortly after the dashboard opens, then later visits at
   a fresh random 30s–1min after the previous one finishes.
   Bubble messages rotate by context: time-of-day greeting,
   holiday / festive / month-start wishes, courier pending or
   all-done congratulations, unread notices, Thursday weekly
   sent summary, a break reminder after a long session, rainy
   season umbrella advice, birthday (only if a birth date is
   present on the user record), and occasional fun lines. */
const PANDA_ANIMATION_MS = 13000;
type PandaVariant = 'none' | 'flower' | 'balloon' | 'hearts' | 'sunglasses'
  | 'music' | 'butterfly' | 'cap' | 'bubbles' | 'flag'
  | 'camera' | 'icecream' | 'kite' | 'garland' | 'balloonPop';
/* Every bubble line comes only from the user's noted speech list,
   picked by the real-time situation (weather, time, weekday,
   office hours, prayer/Ramadan/Eid calendar, and live outlet
   data) so a line is only said when it truly fits the moment. */
interface PandaData {
  chequePending: number; cardPending: number; busyToday: boolean;
  sentToday: number; sentMonth: number; urgent: number;
  overdue: number; oldestPendingDays: number; recordDay: boolean;
}
interface PandaWeather { temp: number; code: number; rainChance: number; at: number }
interface CalendarPandaProps {
  summonSignal: number;
  isBn: boolean;
  courierPending: number;
  courierLoaded: boolean;
  sentThisWeek: number;
  unreadNotices: number;
  userName: string;
  birthDate?: string;
  pandaData: PandaData;
  speechEnabled?: boolean;
  pandaIntervalSeconds?: number;
  officeEndMinutes?: number;
  prayerNotification?: boolean;
  onVisibilityChange?: (visible: boolean) => void;
}
const CalendarPandaPeek: React.FC<CalendarPandaProps> = (props) => {
  const { summonSignal, isBn } = props;
  const [visible, setVisible] = useState(false);
  const [leanPaused, setLeanPaused] = useState(false);
  const [runId, setRunId] = useState(0);
  const [sleepy, setSleepy] = useState(false);
  const [variant, setVariant] = useState<PandaVariant>('none');
  const [bubble, setBubble] = useState({ bn: 'স্বাগতম!', en: 'Welcome!' });
  const [birthdayVisit, setBirthdayVisit] = useState(false);
  const weatherRef = useRef<PandaWeather | null>(null);
  const propsRef = useRef(props);
  propsRef.current = props;
  const showTimerRef = useRef(0);
  const hideTimerRef = useRef(0);
  const pauseTimerRef = useRef(0);
  const resumeTimerRef = useRef(0);
  const activeRef = useRef(false);
  const lastVariantRef = useRef<PandaVariant | ''>('');
  const mountedAtRef = useRef(Date.now());
  const lastBreakAtRef = useRef(0);
  const lastLineRef = useRef('');

  const scheduleNext = () => {
    window.clearTimeout(showTimerRef.current);
    const base = (propsRef.current.pandaIntervalSeconds || 30) * 1000;
    const delay = base + Math.random() * 30000; // chosen interval + up to 30s
    showTimerRef.current = window.setTimeout(() => showPanda(), delay);
  };

  // Real weather (Open-Meteo, no key) for Dhaka, cached 1 hour.
  // If it cannot load, weather lines fall back to safe seasonal
  // advice only (never claiming rain/sun that may not be true).
  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const cached = JSON.parse(localStorage.getItem('panda-weather') || 'null');
        if (cached && Date.now() - cached.at < 3600000) { weatherRef.current = cached; return; }
        const res = await fetch('https://api.open-meteo.com/v1/forecast?latitude=23.81&longitude=90.41&current=temperature_2m,weather_code,precipitation&daily=precipitation_probability_max&timezone=Asia%2FDhaka&forecast_days=1');
        const j = await res.json();
        const w: PandaWeather = { temp: Math.round(j.current.temperature_2m), code: j.current.weather_code, rainChance: j.daily?.precipitation_probability_max?.[0] ?? 0, at: Date.now() };
        if (!cancelled) { weatherRef.current = w; localStorage.setItem('panda-weather', JSON.stringify(w)); }
      } catch { /* seasonal fallback */ }
    };
    load();
    const iv = window.setInterval(load, 1800000);
    return () => { cancelled = true; window.clearInterval(iv); };
  }, []);

  const isBirthdayToday = (now: Date) => {
    const raw = propsRef.current.birthDate;
    if (!raw) return false;
    const d = new Date(raw);
    return !isNaN(d.getTime()) && d.getMonth() === now.getMonth() && d.getDate() === now.getDate();
  };
  const isFestiveDay = (now: Date) => {
    const month = now.getMonth();
    const day = now.getDate();
    const eidDates = ['2027-3-19', '2027-3-20', '2027-3-21', '2027-5-26', '2027-5-27', '2027-5-28', '2028-3-8', '2028-3-9', '2028-3-10', '2028-5-15', '2028-5-16', '2028-5-17'];
    return eidDates.includes(`${now.getFullYear()}-${month + 1}-${day}`)
      || (month === 0 && day === 1) || (month === 3 && day === 14)
      || (month === 11 && (day === 16 || day === 25 || day === 31))
      || (month === 2 && day === 26) || (month === 1 && day === 21);
  };

  const showPanda = (reason: 'welcome' | 'visit' | 'prayer' = 'visit') => {
    // Ignore summon/auto calls while a visit is still active; the
    // panda must finish and hide behind the calendar first.
    if (activeRef.current) return;
    activeRef.current = true;
    window.clearTimeout(showTimerRef.current);
    window.clearTimeout(hideTimerRef.current);
    const now = new Date();
    const hour = now.getHours();
    const month = now.getMonth();
    const day = now.getDate();
    const weekday = now.getDay();
    const rainy = month >= 5 && month <= 7;
    const latest = propsRef.current;
    // Food-time windows (breakfast / lunch / tea / dinner) and
    // approximate prayer times (Fajar, Johor, Asar, Magrib, Esha),
    // reminded from 10 minutes before to 40 minutes after.
    const minutes = hour * 60 + now.getMinutes();
    const foodWindow = (minutes >= 450 && minutes < 540) ? 0
      : (minutes >= 780 && minutes < 870) ? 1
        : (minutes >= 960 && minutes < 1050) ? 2
          : (minutes >= 1230 && minutes < 1290) ? 3 : -1;
    const prayerTimes = [300, 795, 975, 1080, 1185];
    const prayerWindow = prayerTimes.findIndex((t) => minutes >= t - 10 && minutes <= t + 40);

    // Choose ONE short line, only from the noted list, fitting
    // the real-time situation. Candidates are added only when
    // their condition is true right now.
    const d = latest.pandaData;
    const firstName = latest.userName.split(/\s+/).filter(Boolean)[0] || '';
    const bnN = (n: number) => String(n).replace(/\d/g, (c) => '০১২৩৪৫৬৭৮৯'[Number(c)]);
    const w = weatherRef.current && Date.now() - weatherRef.current.at < 7200000 ? weatherRef.current : null;
    const raining = !!w && ((w.code >= 51 && w.code <= 67) || (w.code >= 80 && w.code <= 82) || w.code >= 95);
    const cloudy = !!w && (w.code === 2 || w.code === 3 || w.code === 45 || w.code === 48);
    const foggy = !!w && (w.code === 45 || w.code === 48);
    const sunnyNow = !!w && w.code <= 1 && hour >= 7 && hour < 18;
    const temp = w ? w.temp : null;
    const winter = month === 11 || month === 0 || month === 1;
    const summer = month >= 3 && month <= 5;
    const monsoon = month >= 5 && month <= 8;
    const spring = month === 1 || month === 2;
    const workday = weekday >= 0 && weekday <= 4; // Sun–Thu
    const officeEnd = latest.officeEndMinutes ?? 17 * 60;
    const officeMinsLeft = officeEnd - minutes;
    const ramadanRanges: Array<[string, string]> = [['2027-2-18', '2027-3-19'], ['2028-2-7', '2028-3-7']];
    const todayKey = `${now.getFullYear()}-${month + 1}-${day}`;
    const inRamadan = ramadanRanges.some(([a, b]) => {
      const t = new Date(todayKey).getTime();
      return t >= new Date(a).getTime() && t <= new Date(b).getTime();
    });
    const daysInMonth = new Date(now.getFullYear(), month + 1, 0).getDate();
    const dayOfYear = Math.floor((now.getTime() - new Date(now.getFullYear(), 0, 0).getTime()) / 86400000);
    const daysToFriday = (5 - weekday + 7) % 7;
    const monthBn = ['জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর'][month];
    const monthEn = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][month];
    const dayBn = ['রবিবার', 'সোমবার', 'মঙ্গলবার', 'বুধবার', 'বৃহস্পতিবার', 'শুক্রবার', 'শনিবার'][weekday];
    const dayEn = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][weekday];
    const hour12 = hour % 12 === 0 ? 12 : hour % 12;
    const dayPartBn = hour < 5 ? 'রাত' : hour < 12 ? 'সকাল' : hour < 16 ? 'দুপুর' : hour < 19 ? 'বিকেল' : 'রাত';
    const dayPartEn = hour < 12 ? 'AM' : 'PM';

    type Cand = [string, string, string, number]; // id, bn, en, weight
    const pool: Cand[] = [];
    const add = (id: string, bn: string, en: string, weight = 2) => pool.push([id, bn, en, weight]);

    if (reason === 'welcome') {
      add('welcome', `স্বাগতম, ${firstName}!`, `Welcome, ${firstName}!`, 1);
    } else {
      // --- celebration calendar (only on the day itself) ---
      if (isBirthdayToday(now)) add('birthday', `শুভ জন্মদিন, ${firstName}! 🎂`, `Happy birthday, ${firstName}! 🎂`, 12);
      if (isFestiveDay(now)) {
        const eid = ['2027-3-19', '2027-3-20', '2027-3-21', '2027-5-26', '2027-5-27', '2027-5-28', '2028-3-8', '2028-3-9', '2028-3-10', '2028-5-15', '2028-5-16', '2028-5-17'].includes(todayKey);
        if (eid) add('eid', 'ঈদ মোবারক! 🌙', 'Eid Mubarak! 🌙', 12);
        else if ((month === 0 && day === 1) || (month === 11 && day === 31)) add('newyear', 'শুভ নববর্ষ! 🎉', 'Happy New Year! 🎉', 12);
        else if (month === 3 && day === 14) add('boishakh', 'শুভ নববর্ষ! 🎉', 'Happy Pohela Boishakh! 🎉', 12);
        else add('festive', 'শুভেচ্ছা রইলো!', 'Best wishes!', 10);
      }
      // --- Ramadan / prayer (never before Ramadan) ---
      if (inRamadan) {
        if (minutes >= 240 && minutes < 330) add('sehri', 'সেহরি খেয়েছো?', 'Had sehri?', 8);
        if (minutes >= 1020 && minutes < 1140) add('iftar', 'ইফতারের সময় কাছে!', 'Iftar is near!', 8);
        add('ramadan', 'রোজা রেখেছো?', 'Fasting today?', 3);
      }
      if (prayerWindow >= 0 && latest.prayerNotification !== false) add('prayer', `${['ফজর', 'যোহর', 'আসর', 'মাগরিব', 'এশা'][prayerWindow]} নামাজের সময়`, `Time for ${['Fajar', 'Johor', 'Asar', 'Magrib', 'Esha'][prayerWindow]} prayer`, 6);
      if (weekday === 5 && hour >= 11 && hour < 15) add('jumuah', 'আজ জুমা! 🕌', "It's Jumma! 🕌", 6);
      add('dua', 'দোয়া রইলো তোমার জন্য', 'Prayers for you', 0.7);

      // --- weekday / courier rhythm ---
      if (weekday === 0 && minutes < officeEnd) add('sunday-courier', 'আজ রবিবার! ফাইল রেডি?', 'Sunday! Files ready?', 9);
      if (weekday === 6) add('saturday-prep', 'কাল রবিবার! ফাইল গুছিয়ে রাখো', 'Tomorrow is Sunday! Sort the files', 7);
      if (weekday === 5) add('friday', 'আজ শুক্রবার! ছুটি', "It's Friday! Holiday", 5);
      if (weekday === 6) add('saturday', 'আজ শনিবার! ছুটি', "It's Saturday! Holiday", 5);
      if (weekday === 0 && hour < 12) add('sunday-start', 'রবিবার! কাজ শুরু', 'Sunday! Work begins', 4);
      if (weekday === 0) add('new-week', 'নতুন সপ্তাহ, নতুন উদ্যম!', 'New week, new energy!', 3);
      if (weekday === 4 && hour >= 14) add('week-end', 'সপ্তাহ শেষ! ভালো কাজ করেছো', 'Week done! Great work', 4);
      if (weekday === 4) add('weekly', `এই সপ্তাহে ${bnN(latest.sentThisWeek)}টা ফাইল পাঠিয়েছো!`, `Sent ${latest.sentThisWeek} files this week!`, 4);
      if (weekday === 5 || weekday === 6) add('holiday-rest', 'আজ ছুটি! আরাম করো', 'Holiday today! Rest up', 4);
      if (daysToFriday >= 1 && daysToFriday <= 3 && workday) add('holiday-count', `ছুটির আর ${bnN(daysToFriday)} দিন!`, `${daysToFriday} day${daysToFriday === 1 ? '' : 's'} to holiday!`, 2);

      // --- live outlet data ---
      if (latest.courierLoaded && latest.courierPending > 0) add('pending', `${bnN(latest.courierPending)}টা ফাইল পেন্ডিং আছে!`, `${latest.courierPending} file${latest.courierPending === 1 ? '' : 's'} pending!`, 5);
      if (latest.courierLoaded && latest.courierPending === 0) add('congrats', 'সব কাজ শেষ, দারুণ!', 'All done, great job!', 3);
      if (d.urgent > 0) add('urgent', 'জরুরি ফাইল আছে, খেয়াল করো!', 'Urgent file waiting!', 7);
      if (d.overdue > 0 || d.oldestPendingDays > 7) add('old-pending', `একটা ফাইল ${bnN(d.oldestPendingDays)} দিন ধরে পেন্ডিং!`, `A file is pending ${d.oldestPendingDays} days!`, 6);
      if (d.sentToday > 0) add('file-sent', 'ফাইল পাঠানো হয়েছে! ✅', 'File sent! ✅', 4);
      if (d.sentToday > 0) add('day-summary', `আজ ${bnN(d.sentToday)}টা ফাইল পাঠানো হয়েছে!`, `Sent ${d.sentToday} files today!`, 3);
      if (d.recordDay) add('record', 'আজ সবচেয়ে বেশি ফাইল পাঠিয়েছো!', 'Most files sent in a day!', 8);
      if (d.sentMonth > 0) add('month-achieve', `এই মাসে ${bnN(d.sentMonth)}টা ফাইল পাঠিয়েছো!`, `Sent ${d.sentMonth} files this month!`, 2.5);
      if (d.sentMonth > 0) add('target', 'টার্গেটের দিকে এগিয়ে যাচ্ছো!', 'Moving toward the target!', 1.5);
      // cheque and card pending: always separately, never together
      if (d.chequePending > 0) add('cheque-pending', `${bnN(d.chequePending)}টা চেক বই পেন্ডিং আছে`, `${d.chequePending} cheque book${d.chequePending === 1 ? '' : 's'} pending`, 3.5);
      if (d.cardPending > 0) add('card-pending', `${bnN(d.cardPending)}টা কার্ড পেন্ডিং আছে`, `${d.cardPending} card${d.cardPending === 1 ? '' : 's'} pending`, 3.5);
      if (d.busyToday) add('work-pressure', 'কাজের চাপ বেশি নাকি?', 'Busy day today?', 6);
      if (latest.unreadNotices > 0) add('notice', `নতুন নোটিশ আছে! (${bnN(latest.unreadNotices)}টা)`, `New notice! (${latest.unreadNotices} unread)`, 4);
      if (workday && hour >= 10 && minutes < officeEnd) add('work-reminder', 'আজকের রিপোর্ট পাঠিয়েছো তো?', "Sent today's report?", 3);

      // --- office hours (ends 5pm) ---
      if (workday && officeMinsLeft > 0 && officeMinsLeft <= 180) {
        if (officeMinsLeft >= 55) add('office-count', `অফিস শেষ হতে ${bnN(Math.round(officeMinsLeft / 60))} ঘণ্টা বাকি!`, `${Math.round(officeMinsLeft / 60)} hour${Math.round(officeMinsLeft / 60) === 1 ? '' : 's'} to office end!`, 4);
        else add('office-count', `অফিস শেষ হতে ${bnN(officeMinsLeft)} মিনিট বাকি!`, `${officeMinsLeft} minutes to office end!`, 6);
      }
      if (workday && minutes >= officeEnd && hour < 20) add('office-end', 'অফিস শেষ! বাড়ি যাও', 'Office over! Head home', 6);
      if (workday && hour >= 18 && hour < 22) add('late', 'দেরি হচ্ছে নাকি?', 'Running late?', 4);
      if (minutes >= officeEnd && hour < 20) add('evening-bye', 'আজকের মতো বিদায়!', 'Goodbye for today!', 2.5);
      if (hour >= 18 && hour < 22) add('going-home', 'বাড়ি যাবে কখন?', 'When will you head home?', 2);

      // --- time of day ---
      if (hour >= 5 && hour < 10) { add('morning', 'সুপ্রভাত! ☀️', 'Good morning! ☀️', 4); add('morning-prep', 'অফিসের জন্য তৈরি?', 'Ready for office?', 2.5); add('day-start', 'দিন শুরু! শুভকামনা', 'Day begins! Best wishes', 2.5); }
      if (hour >= 11 && hour < 15) add('noon', 'শুভ দুপুর!', 'Good afternoon!', 3.5);
      if (hour >= 15 && hour < 18) add('afternoon', 'বিকেল হলো, কাজ কতদূর?', 'Afternoon! How far along?', 3);
      if (hour >= 20 || hour < 5) { add('night', 'শুভ রাত্রি! 🌙', 'Good night! 🌙', 4); add('sleep', 'ঘুমানোর সময় হলো!', 'Time to sleep!', 3); add('stay-late', 'রাত জেগো না!', "Don't stay up late!", 3); }
      if (foodWindow === 0) add('breakfast', 'নাস্তা করেছো তো?', 'Had breakfast?', 5);
      if (foodWindow === 1) add('lunch', 'দুপুর হলো! খেয়েছো?', 'Lunch time! Eaten yet?', 5);
      if (foodWindow === 2) add('tea', 'চা খাবে নাকি? ☕', 'Time for tea? ☕', 5);
      if (foodWindow === 3) add('dinner', 'রাতের খাবার খেয়েছো?', 'Had dinner?', 5);
      const elapsed = Date.now() - mountedAtRef.current;
      if (elapsed >= 30 * 60000 && Date.now() - lastBreakAtRef.current >= 30 * 60000) add('break', 'একটু বিশ্রাম নাও!', 'Take a little break!', 5);

      // --- real-time clock / calendar lines (sometimes) ---
      add('time-now', `এখন ${dayPartBn} ${bnN(hour12)}টা!`, `It's ${hour12} ${dayPartEn} now!`, 1.6);
      add('date-now', `আজ ${bnN(day)} ${monthBn}!`, `Today is ${day} ${monthEn}!`, 1.2);
      add('day-now', `আজ ${dayBn}!`, `Today is ${dayEn}!`, 1.2);
      if (day === 1) { add('month-first', 'মাসের ১ম দিন আজ!', 'First day of the month!', 5); add('month-start', 'নতুন মাস, শুভকামনা!', 'New month, best wishes!', 4); }
      if (day === daysInMonth) add('month-last', 'মাসের শেষ দিন আজ!', 'Last day of the month!', 5);
      if (daysInMonth - day >= 1 && daysInMonth - day <= 7) add('month-left', `মাস শেষ হতে ${bnN(daysInMonth - day)} দিন!`, `${daysInMonth - day} days left this month!`, 2);
      if (month === 11 && day >= 25) add('year-end', 'বছর শেষ হয়ে এলো!', 'The year is ending!', 4);
      if (month === 0 && day <= 7) add('year-day', `বছরের ${bnN(dayOfYear)}তম দিন আজ!`, `Day ${dayOfYear} of the year!`, 3);
      if (day <= 5) add('salary', 'বেতন পেয়েছো?', 'Got your salary?', 2.5);

      // --- real weather / season (never the wrong season) ---
      if (w && temp !== null) {
        add('temp', `আজ তাপমাত্রা ${bnN(temp)}°!`, `It's ${temp}° today!`, 3);
        if (raining) { add('rain-now', 'বৃষ্টি পড়ছে! ছাতা আছে?', "It's raining! Got an umbrella?", 7); add('rain-sound', 'বৃষ্টির শব্দ ভালো লাগে', 'Rain sounds lovely', 2); }
        if (!raining && w.rainChance >= 50) add('rain-chance', 'বৃষ্টি হতে পারে আজ, ছাতা রেডি রাখো!', 'Rain likely today, keep an umbrella!', 5);
        if (sunnyNow) { add('sunny', 'আজ রোদ উঠেছে, সুন্দর দিন!', 'Sunny today, lovely day!', 4); if (hour < 11) add('morning-sun', 'সকালের রোদ সুন্দর!', 'Morning sun is lovely!', 3); add('sky', 'আজ আকাশটা সুন্দর!', 'The sky looks lovely today!', 2.5); }
        if (cloudy && !foggy) add('cloudy', 'মেঘ জমেছে আকাশে', 'Clouds in the sky', 3);
        if (foggy) add('fog', 'কুয়াশা পড়েছে আজ', "It's foggy today", 5);
        if (temp <= 16) add('very-cold', 'খুব ঠান্ডা! গরম কাপড় পরো', "Very cold! Dress warm", 6);
        else if (temp <= 21 && winter) add('cold', 'ঠান্ডা পড়েছে, গরম কাপড় পরো!', "It's cold, dress warm!", 4);
        if (temp >= 34) add('very-hot', 'খুব গরম! পানি খাও', "Very hot! Drink water", 6);
        else if (temp >= 30) add('hot', 'গরম পড়েছে, পানি খাও!', "It's hot, drink water!", 4);
      } else {
        // no live weather: only safe seasonal advice
        if (winter && (hour < 11 || hour >= 17)) add('cold-season', 'শীত পড়েছে, গরম কাপড় পরো!', "It's winter, dress warm!", 3.5);
        if (winter && hour < 10) add('winter-morning', 'শীতের সকাল! কুয়াশা', 'Winter morning! Foggy', 2.5);
        if (summer && hour >= 11 && hour < 17) add('hot-season', 'গরম পড়েছে, পানি খাও!', "It's hot, drink water!", 3.5);
        if (monsoon) add('monsoon', 'বর্ষা এসেছে! ছাতা সাথে রাখো', 'Monsoon is here! Keep an umbrella', 3);
        if (spring) add('spring', 'বসন্ত এসেছে!', 'Spring is here!', 2.5);
      }
      if (spring && w) add('spring', 'বসন্ত এসেছে!', 'Spring is here!', 2);
      if (monsoon && w && !raining) add('monsoon', 'বর্ষাকাল, সাবধানে চলো!', 'Rainy season, take care!', 2);

      // --- caring / motivational / fun (fitting daytime lines) ---
      const dayTime = hour >= 7 && hour < 22;
      if (dayTime) {
        add('call-name', `${firstName}, কেমন আছো?`, `${firstName}, how are you?`, 2.5);
        add('ask-feeling', 'আজ কেমন লাগছে?', 'How are you feeling today?', 2);
        add('health', 'শরীর ভালো তো?', 'Feeling well?', 2);
        add('motivational', 'তুমি পারবে! 💪', 'You can do it! 💪', 2);
        add('quote', 'পরিশ্রমই সফলতার চাবি', 'Hard work is the key', 1.5);
        add('fun-fact', 'জানো কি? পান্ডা দিনে ১২ ঘণ্টা খায়!', 'Pandas eat 12 hours a day!', 1.5);
        add('health-tip', 'পানি খাও বেশি করে', 'Drink plenty of water', 2);
        add('banking-tip', 'গ্রাহককে হাসিমুখে সেবা দাও', 'Serve customers with a smile', 1.5);
        add('gratitude', 'তোমার সাথে কাজ করে ভালো লাগে!', 'Love working with you!', 1.8);
        add('thankyou', 'আজ ভালো কাজ করেছো, ধন্যবাদ!', 'Great work today, thank you!', 1.8);
        add('smile', 'হাসো, মন ভালো থাকবে', 'Smile, feel better', 1.8);
        add('patience', 'ধৈর্য ধরো, সফল হবে', 'Be patient, you will succeed', 1.5);
        add('honesty', 'সততাই সেরা পথ', 'Honesty is the best path', 1.5);
        add('learn-new', 'প্রতিদিন নতুন কিছু শেখো', 'Learn something new daily', 1.5);
        add('learn-mistake', 'ভুল থেকেই শেখা যায়', 'Mistakes teach us', 1.5);
        add('focus', 'লক্ষ্যে অটল থাকো', 'Stay focused on your goal', 1.5);
        add('never-give-up', 'হাল ছেড়ো না!', "Don't give up!", 1.8);
        add('looking-good', 'আজ সুন্দর লাগছে!', 'Looking good today!', 1.8);
        add('goodbye-line', 'আজকের মতো শেষ, কাল দেখা হবে!', 'Done for today, see you tomorrow!', 1.2);
        if (hour >= 10 && hour < 20) add('call-mother', 'মাকে ফোন করেছো?', 'Called your mother?', 1.6);
        if (hour >= 10 && hour < 20) add('ask-father', 'বাবা কেমন আছেন?', 'How is your father?', 1.6);
      }
      if (hour >= 5 && hour < 10) add('sleep-check', 'ঘুম ভালো হয়েছে?', 'Slept well?', 3);
      add('panda-waiting', 'তোমার অপেক্ষায় ছিলাম!', 'I was waiting for you!', 1.6);
      add('panda-goodbye', 'আবার আসবো!', "I'll come again!", 1.2);
      // sleepy only late at night, never in the daytime
      if (hour >= 22 || hour < 5) add('sleepy', 'ঘুম পাচ্ছে…', 'So sleepy…', 7);
    }

    const fresh = pool.filter(([id]) => id !== lastLineRef.current);
    const choices = fresh.length > 0 ? fresh : pool;
    let roll = Math.random() * choices.reduce((sum, c) => sum + c[3], 0);
    let chosen = choices[choices.length - 1];
    for (const c of choices) { roll -= c[3]; if (roll <= 0) { chosen = c; break; } }
    lastLineRef.current = chosen[0];
    if (chosen[0] === 'break') lastBreakAtRef.current = Date.now();
    if (reason === 'prayer' && prayerWindow >= 0) {
      const bnName = weekday === 5 && prayerWindow === 1 ? 'জুমা' : ['ফজর', 'যোহর', 'আসর', 'মাগরিব', 'এশা'][prayerWindow];
      const enName = weekday === 5 && prayerWindow === 1 ? 'Jumma' : ['Fajar', 'Johor', 'Asar', 'Magrib', 'Esha'][prayerWindow];
      setBubble({ bn: `${bnName} নামাজের সময়`, en: `Time for ${enName} prayer` });
    } else {
      setBubble({ bn: chosen[1], en: chosen[2] });
    }
    setBirthdayVisit(chosen[0] === 'birthday');
    const kind = chosen[0];
    setSleepy(kind === 'sleepy');
    // One random variant per visit (never all at once), chosen
    // from what fits the moment: sunglasses on sunny days, ice
    // cream in the heat, a kite in the afternoon, the Bangladesh
    // flag on Victory Day, gentle effects in the rain, and so on.
    // A birthday visit always brings a balloon.
    const victoryDay = month === 11 && day === 16;
    const sunny = !rainy && hour >= 9 && hour < 16 && month >= 1 && month <= 4;
    const hot = month >= 2 && month <= 4 && hour >= 11 && hour < 17;
    const afternoon = hour >= 15 && hour < 18;
    let nextVariant: PandaVariant;
    if (kind === 'birthday' && lastVariantRef.current !== 'balloon') {
      nextVariant = 'balloon';
    } else if (victoryDay && lastVariantRef.current !== 'flag') {
      nextVariant = 'flag';
    } else {
      const variants: Array<[PandaVariant, number]> = kind === 'sleepy'
        ? [['none', 2], ['hearts', 1]]
        : rainy
          ? [['none', 1.5], ['hearts', 1], ['music', 1], ['bubbles', 1]]
          : [
            ['none', 1.2], ['flower', 1], ['balloon', 0.9], ['hearts', 1],
            ['music', 1], ['butterfly', 1],
            ['cap', 0.9], ['bubbles', 1], ['camera', 0.9],
            ['garland', 0.9], ['balloonPop', 0.8],
            ...(sunny ? [['sunglasses', 1.2] as [PandaVariant, number]] : []),
            ...(hot ? [['icecream', 1.2] as [PandaVariant, number]] : []),
            ...(afternoon ? [['kite', 1.2] as [PandaVariant, number]] : []),
          ];
      const freshVariants = variants.filter(([v]) => v !== lastVariantRef.current);
      const choices = freshVariants.length > 0 ? freshVariants : variants;
      let roll = Math.random() * choices.reduce((sum, [, w]) => sum + w, 0);
      nextVariant = choices[choices.length - 1][0];
      for (const [v, w] of choices) { roll -= w; if (roll <= 0) { nextVariant = v; break; } }
    }
    lastVariantRef.current = nextVariant;
    setVariant(nextVariant);
    setRunId((id) => id + 1); // remount so the one-shot animation restarts
    setLeanPaused(false);
    setVisible(true);
    latest.onVisibilityChange?.(true);
    // The keyframes lean for ~3.9s (24%→54% of 13s). Pause every
    // panda animation mid-lean for the extra time so the total
    // leaning stay is a random 5–10s, without slowing the walk.
    const leanMs = 5000 + Math.random() * 5000;
    const extraMs = Math.max(0, leanMs - 3900);
    window.clearTimeout(pauseTimerRef.current);
    window.clearTimeout(resumeTimerRef.current);
    pauseTimerRef.current = window.setTimeout(() => {
      setLeanPaused(true);
      resumeTimerRef.current = window.setTimeout(() => setLeanPaused(false), extraMs);
    }, PANDA_ANIMATION_MS * 0.4);
    hideTimerRef.current = window.setTimeout(() => {
      activeRef.current = false;
      setLeanPaused(false);
      setVisible(false);
      propsRef.current.onVisibilityChange?.(false);
      scheduleNext();
    }, PANDA_ANIMATION_MS + extraMs);
  };

  useEffect(() => {
    // Welcome visit only on the first dashboard entry after login.
    // Returning to Dashboard from another section (this component
    // remounts) must not welcome again; the flag lives in
    // sessionStorage and is cleared on logout / fresh login, so
    // the next login welcomes again. Later returns just resume
    // the normal periodic visits.
    let welcomed = false;
    try {
      welcomed = sessionStorage.getItem('brac_panda_welcomed_this_login') === '1';
    } catch { /* storage blocked: welcome as before */ }
    if (welcomed) {
      scheduleNext();
    } else {
      showTimerRef.current = window.setTimeout(() => {
        try { sessionStorage.setItem('brac_panda_welcomed_this_login', '1'); } catch { /* ignore */ }
        showPanda('welcome');
      }, 900);
    }
    return () => {
      window.clearTimeout(showTimerRef.current);
      window.clearTimeout(hideTimerRef.current);
      window.clearTimeout(pauseTimerRef.current);
      window.clearTimeout(resumeTimerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Small panda button: summon immediately (ignored while the panda
  // is already out; only works once it has hidden again).
  useEffect(() => {
    if (summonSignal > 0) showPanda();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [summonSignal]);

  // Prayer reminder (Preferences): panda comes out with the prayer line.
  useEffect(() => {
    const onPrayer = () => showPanda('prayer');
    window.addEventListener('prayer-reminder', onPrayer);
    return () => window.removeEventListener('prayer-reminder', onPrayer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!visible) return null;

  const now = new Date();
  const month = now.getMonth();
  const day = now.getDate();
  const hour = now.getHours();
  const winterScarf = month === 11 || month === 0;
  const rainyUmbrella = month >= 5 && month <= 7;
  // Celebration dates: New Year, Pohela Boishakh, Victory /
  // Independence / Language days, Christmas, and Eid (approximate
  // Gregorian dates, ±1 day for the moon sighting).
  const eidDates = ['2027-3-19', '2027-3-20', '2027-3-21', '2027-5-26', '2027-5-27', '2027-5-28', '2028-3-8', '2028-3-9', '2028-3-10', '2028-5-15', '2028-5-16', '2028-5-17'];
  const isEid = eidDates.includes(`${now.getFullYear()}-${month + 1}-${day}`);
  const festive = isEid || (month === 0 && day === 1) || (month === 3 && day === 14)
    || (month === 11 && (day === 16 || day === 25 || day === 31))
    || (month === 2 && day === 26) || (month === 1 && day === 21);
  const bnNum = (n: number) => String(n).replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[Number(d)]);
  const firstName = props.userName.split(/\s+/).filter(Boolean)[0] || '';
  const timeGreeting = hour < 12
    ? (isBn ? 'শুভ সকাল' : 'Good morning')
    : hour < 17
      ? (isBn ? 'শুভ দুপুর' : 'Good afternoon')
      : hour < 20
        ? (isBn ? 'শুভ সন্ধ্যা' : 'Good evening')
        : (isBn ? 'শুভ রাত্রি' : 'Good night');
  const greeting = isBn ? bubble.bn : bubble.en;
  const holding = rainyUmbrella || ['flower', 'balloon', 'balloonPop', 'icecream', 'flag', 'kite', 'camera'].includes(variant);

  return (
    <svg key={runId} aria-hidden="true" viewBox="0 0 140 108" className={`${leanPaused ? 'calendar-panda-lean-paused ' : ''}animate-calendar-panda-body pointer-events-none absolute left-0 top-[-4px] h-[108px] w-[140px] overflow-visible drop-shadow-[0_4px_6px_rgba(0,0,0,0.16)]`}>
      <defs>
        <radialGradient id="calendar-panda-contact" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#062B29" stopOpacity="0.13" />
          <stop offset="62%" stopColor="#062B29" stopOpacity="0.05" />
          <stop offset="100%" stopColor="#062B29" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="calendar-panda-hat" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0%" stopColor="#0F766E" />
          <stop offset="55%" stopColor="#14B8A6" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>
        <linearGradient id="calendar-panda-umbrella" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#0B5E52" />
          <stop offset="50%" stopColor="#14B8A6" />
          <stop offset="100%" stopColor="#0B5E52" />
        </linearGradient>
      </defs>
      {/* soft contact shadow cast onto the calendar corner the
          panda leans against (only visible once it steps in front) */}
      <ellipse cx="81" cy="70" rx="10" ry="26" fill="url(#calendar-panda-contact)" transform="rotate(-8 81 70)" />
      {/* rainy-season umbrella, held in the left paw */}
      {rainyUmbrella && (
        <g className="animate-calendar-panda-umbrella">
          <path d="M86 90 L101 18" stroke="#475569" strokeWidth="3" strokeLinecap="round" />
          <path d="M58 26 Q101 -16 144 26 Q133 17 122 26 Q111 17 101 26 Q90 17 79 26 Q68 17 58 26 Z" fill="url(#calendar-panda-umbrella)" stroke="#0B3B39" strokeWidth="1" strokeLinejoin="round" />
          <circle cx="101" cy="-2" r="2.6" fill="#F59E0B" />
          <g stroke="#7DD3FC" strokeWidth="2" strokeLinecap="round" opacity="0.75">
            <path d="M64 36 l-3 8" /><path d="M138 36 l-3 8" /><path d="M52 52 l-3 8" /><path d="M150 52 l-3 8" />
          </g>
        </g>
      )}
      {/* legs + feet, stepping while walking */}
      <g className="animate-calendar-panda-leg-left">
        <path d="M96 84 L94 98" stroke="#262626" strokeWidth="11" strokeLinecap="round" />
        <ellipse cx="92" cy="101" rx="9" ry="5" fill="#1F1F1F" />
        <ellipse cx="90" cy="101" rx="4" ry="2.4" fill="#F9A8B8" opacity="0.85" />
      </g>
      <g className="animate-calendar-panda-leg-right">
        <path d="M114 84 L116 98" stroke="#262626" strokeWidth="11" strokeLinecap="round" />
        <ellipse cx="118" cy="101" rx="9" ry="5" fill="#1F1F1F" />
        <ellipse cx="120" cy="101" rx="4" ry="2.4" fill="#F9A8B8" opacity="0.85" />
      </g>
      {/* body */}
      <ellipse cx="105" cy="76" rx="23" ry="17" fill="#262626" />
      <ellipse cx="107" cy="79" rx="13" ry="11" fill="#FFFFFF" />
      {/* left arm: folds over the belly while leaning, unless it
          is holding a flower / balloon / umbrella up beside it */}
      <g className={holding ? 'animate-calendar-panda-arm-left-hold' : 'animate-calendar-panda-arm-left'}>
        <path d="M91 63 C86 71 84 79 86 87" fill="none" stroke="#262626" strokeWidth="11" strokeLinecap="round" />
        <path d="M90 66 C86.5 72 85.5 78 86.5 84" fill="none" stroke="#3D3D3D" strokeWidth="3.4" strokeLinecap="round" opacity="0.55" />
        {variant === 'flower' && (
          <g>
            <path d="M86 88 C82 76 78 68 72 60" fill="none" stroke="#15803D" strokeWidth="2.6" strokeLinecap="round" />
            <path d="M80 74 Q72 72 70 65 Q78 66 80 74 Z" fill="#22C55E" />
            <g fill="#F9A8D4">
              <circle cx="72" cy="52" r="5" /><circle cx="64.5" cy="57" r="5" /><circle cx="67" cy="65" r="5" />
              <circle cx="77" cy="65" r="5" /><circle cx="79.5" cy="57" r="5" />
            </g>
            <circle cx="72" cy="58.5" r="4.2" fill="#FBBF24" />
          </g>
        )}
        {variant === 'balloon' && (
          <g className="animate-calendar-panda-balloon">
            <path d="M86 88 C78 74 70 62 66 48" fill="none" stroke="#94A3B8" strokeWidth="1.6" strokeDasharray="3 2.4" strokeLinecap="round" />
            <ellipse cx="64" cy="32" rx="13" ry="16" fill="#F472B6" />
            <ellipse cx="59" cy="25" rx="4" ry="6.5" fill="#FFFFFF" opacity="0.45" transform="rotate(-18 59 25)" />
            <path d="M61 47 L67 47 L64 52 Z" fill="#DB2777" />
          </g>
        )}
        {/* balloon that pops as a surprise while leaning */}
        {variant === 'balloonPop' && (
          <>
            <g className="animate-calendar-panda-balloon-pop">
              <path d="M86 88 C78 74 70 62 66 48" fill="none" stroke="#94A3B8" strokeWidth="1.6" strokeDasharray="3 2.4" strokeLinecap="round" />
              <ellipse cx="64" cy="32" rx="13" ry="16" fill="#38BDF8" />
              <ellipse cx="59" cy="25" rx="4" ry="6.5" fill="#FFFFFF" opacity="0.5" transform="rotate(-18 59 25)" />
              <path d="M61 47 L67 47 L64 52 Z" fill="#0284C7" />
            </g>
            <g className="animate-calendar-panda-pop-burst" stroke="#38BDF8" strokeWidth="2.6" strokeLinecap="round">
              <path d="M64 14 L64 6" /><path d="M50 20 L44 14" /><path d="M78 20 L84 14" />
              <path d="M46 34 L38 34" /><path d="M82 34 L90 34" />
              <path d="M52 46 L46 52" /><path d="M76 46 L82 52" />
              <circle cx="64" cy="32" r="3" fill="#F472B6" stroke="none" />
            </g>
          </>
        )}
        {/* ice cream on a hot day */}
        {variant === 'icecream' && (
          <g>
            <path d="M76 66 L92 66 L84 90 Z" fill="#D97706" stroke="#92400E" strokeWidth="1" strokeLinejoin="round" />
            <path d="M79 72 L89 72 M81 79 L87 79" stroke="#92400E" strokeWidth="1.2" strokeLinecap="round" opacity="0.7" />
            <circle cx="84" cy="60" r="10" fill="#F9A8D4" />
            <circle cx="84" cy="51" r="7.5" fill="#FFFFFF" stroke="#FBCFE8" strokeWidth="1" />
            <circle cx="84" cy="43" r="3.2" fill="#E11D48" />
            <path d="M78 66 Q77 72 79 74 Q81 72 80 66 Z" fill="#F472B6" />
          </g>
        )}
        {/* Bangladesh flag waved on Victory Day */}
        {variant === 'flag' && (
          <g>
            <path d="M86 90 L72 26" stroke="#92400E" strokeWidth="3" strokeLinecap="round" />
            <g className="animate-calendar-panda-flag">
              <path d="M72 26 Q86 20 100 26 L100 44 Q86 38 72 44 Z" fill="#006A4E" />
              <circle cx="87" cy="34" r="6.4" fill="#F42A41" />
            </g>
          </g>
        )}
        {/* small kite flown in the afternoon */}
        {variant === 'kite' && (
          <g className="animate-calendar-panda-kite">
            <path d="M86 88 Q118 52 146 16" fill="none" stroke="#CBD5E1" strokeWidth="1.4" strokeDasharray="3 2.4" />
            <path d="M146 -8 L160 12 L146 34 L132 12 Z" fill="#F472B6" stroke="#DB2777" strokeWidth="1.2" strokeLinejoin="round" />
            <path d="M146 -8 L146 34 M132 12 L160 12" stroke="#FFFFFF" strokeWidth="1.6" opacity="0.8" />
            <path d="M146 34 Q142 42 148 48 Q152 54 146 60" fill="none" stroke="#F59E0B" strokeWidth="2" strokeLinecap="round" />
            <path d="M144 44 l-5 -2 2 5 Z M149 54 l-5 -2 2 5 Z" fill="#2DD4BF" />
          </g>
        )}
      </g>
      {/* ears */}
      <circle cx="86" cy="18" r="9.5" fill="#262626" />
      <circle cx="88" cy="20" r="4" fill="#F9A8B8" />
      <circle cx="124" cy="18" r="9.5" fill="#262626" />
      <circle cx="122" cy="20" r="4" fill="#F9A8B8" />
      {/* head */}
      <ellipse cx="105" cy="40" rx="27" ry="24" fill="#FFFFFF" stroke="#E7E5E0" strokeWidth="1.4" />
      <ellipse cx="94" cy="39" rx="8" ry="10.5" fill="#262626" transform="rotate(-15 94 39)" />
      <ellipse cx="116" cy="39" rx="8" ry="10.5" fill="#262626" transform="rotate(15 116 39)" />
      <circle cx="94" cy="39" r="4.8" fill="#FFFFFF" />
      <circle cx="116" cy="39" r="4.8" fill="#FFFFFF" />
      <circle cx="94" cy="39.5" r="3.1" fill="#1F130E" />
      <circle cx="116" cy="39.5" r="3.1" fill="#1F130E" />
      <circle cx="95.2" cy="38.2" r="1.1" fill="#FFFFFF" />
      <circle cx="117.2" cy="38.2" r="1.1" fill="#FFFFFF" />
      <ellipse cx="105" cy="48" rx="3.7" ry="2.6" fill="#262626" />
      {sleepy ? (
        <g className="animate-calendar-panda-sleepy">
          {/* closed eyelids over the eyes + a small yawn */}
          <ellipse cx="94" cy="39" rx="5.4" ry="5.4" fill="#FFFFFF" />
          <ellipse cx="116" cy="39" rx="5.4" ry="5.4" fill="#FFFFFF" />
          <path d="M89.5 39 Q94 42.5 98.5 39" fill="none" stroke="#262626" strokeWidth="2" strokeLinecap="round" />
          <path d="M111.5 39 Q116 42.5 120.5 39" fill="none" stroke="#262626" strokeWidth="2" strokeLinecap="round" />
          <ellipse cx="86" cy="51" rx="6" ry="4" fill="#FDA4AF" opacity="0.75" />
          <ellipse cx="124" cy="51" rx="6" ry="4" fill="#FDA4AF" opacity="0.75" />
          <ellipse cx="105" cy="55.5" rx="3.4" ry="4" fill="#7F1D2D" />
          <ellipse cx="105" cy="57" rx="2" ry="1.8" fill="#F9A8B8" />
        </g>
      ) : (
        <>
          <g className="animate-calendar-panda-neutral">
            <path d="M100 54 Q105 55.5 110 54" fill="none" stroke="#7F1D2D" strokeWidth="1.8" strokeLinecap="round" />
          </g>
          <g className="animate-calendar-panda-smile">
            <ellipse cx="86" cy="51" rx="6" ry="4" fill="#FDA4AF" opacity="0.9" />
            <ellipse cx="124" cy="51" rx="6" ry="4" fill="#FDA4AF" opacity="0.9" />
            <path d="M97 53 Q105 61.5 113 53 Q105 57 97 53 Z" fill="#7F1D2D" />
            <ellipse cx="105" cy="56.4" rx="4" ry="2.1" fill="#F9A8B8" />
          </g>
        </>
      )}
      {/* sunglasses on a sunny day */}
      {variant === 'sunglasses' && (
        <g>
          <path d="M80 36 L86 38 M130 36 L124 38" stroke="#1F2937" strokeWidth="3" strokeLinecap="round" />
          <rect x="84" y="32" width="19" height="14" rx="6" fill="#1F2937" />
          <rect x="107" y="32" width="19" height="14" rx="6" fill="#1F2937" />
          <path d="M103 37 Q105 35 107 37" fill="none" stroke="#1F2937" strokeWidth="3" strokeLinecap="round" />
          <path d="M88 42 L96 34 M111 42 L119 34" stroke="#7DD3FC" strokeWidth="2.6" strokeLinecap="round" opacity="0.85" />
        </g>
      )}
      {/* colourful cap, worn at a jaunty angle */}
      {variant === 'cap' && (
        <g transform="rotate(-8 105 22)">
          <path d="M82 26 Q84 6 105 5 Q126 6 128 26 Z" fill="#F59E0B" stroke="#B45309" strokeWidth="1" />
          <path d="M94 8 Q96 16 95 26 M116 8 Q114 16 115 26" fill="none" stroke="#DB2777" strokeWidth="3" opacity="0.75" />
          <ellipse cx="132" cy="27" rx="13" ry="4.4" fill="#0F766E" />
          <circle cx="105" cy="5" r="3.4" fill="#DB2777" />
        </g>
      )}
      {/* winter scarf around the neck, tail over the belly
          (the flower garland takes its place when worn) */}
      {winterScarf && variant !== 'garland' && (
        <g>
          <path d="M114 66 L120 66 L118 88 Q114.5 90 111 88 Z" fill="#0F766E" />
          <path d="M112.4 78 L119 78 M111.8 84 L118.4 84" stroke="#F59E0B" strokeWidth="2.4" strokeLinecap="round" />
          <ellipse cx="105" cy="63.5" rx="17" ry="6" fill="#0B5E52" />
          <path d="M90 61.5 Q105 67 120 61.5" fill="none" stroke="#2DD4BF" strokeWidth="2.2" strokeLinecap="round" opacity="0.8" />
        </g>
      )}
      {/* flower garland around the neck */}
      {variant === 'garland' && (
        <g>
          {[[88, 62], [94, 68], [101, 71], [109, 71], [116, 68], [122, 62]].map(([cx, cy], i) => (
            <g key={i}>
              <circle cx={cx} cy={cy} r="4.6" fill={i % 2 ? '#FBBF24' : '#F472B6'} />
              <circle cx={cx} cy={cy} r="1.8" fill="#FFFFFF" />
            </g>
          ))}
        </g>
      )}
      {/* right arm drawn last (in front of head/body): folds over
          the belly while leaning, then unfolds and waves goodbye
          with the hand in front before walking away */}
      <g className="animate-calendar-panda-arm-right">
        {/* upper arm (shoulder to elbow); the forearm below is the
            same original curve split at the elbow so the wrist can
            bend and flop naturally while waving, shape unchanged */}
        <path d="M119 63 C121.5 67 123.25 71 124.1 75" fill="none" stroke="#262626" strokeWidth="11" strokeLinecap="round" />
        <path d="M120 66 C122 69.5 123 72.5 123.4 75.5" fill="none" stroke="#3D3D3D" strokeWidth="3.4" strokeLinecap="round" opacity="0.55" />
        <g className="animate-calendar-panda-forearm-right">
          <path d="M124.1 75 C125 79 125 83 124 87" fill="none" stroke="#262626" strokeWidth="11" strokeLinecap="round" />
          <path d="M123.4 75.5 C123.9 78.5 123.8 81.5 123.5 84" fill="none" stroke="#3D3D3D" strokeWidth="3.4" strokeLinecap="round" opacity="0.55" />
          <ellipse cx="124" cy="88" rx="3.4" ry="2.6" fill="#F9A8B8" opacity="0.9" />
        </g>
      </g>
      {/* little camera with a flash burst */}
      {variant === 'camera' && (
        <g>
          <rect x="88" y="68" width="34" height="24" rx="6" fill="#334155" stroke="#0F172A" strokeWidth="1.2" />
          <rect x="98" y="63" width="14" height="7" rx="2.5" fill="#475569" />
          <circle cx="105" cy="80" r="8" fill="#0F172A" stroke="#94A3B8" strokeWidth="2" />
          <circle cx="105" cy="80" r="3.6" fill="#38BDF8" />
          <circle cx="116" cy="73" r="2.2" fill="#FBBF24" />
          <g className="animate-calendar-panda-camera-flash" fill="#FDE68A">
            <path d="M132 52 l2.6 7 7 2.6 -7 2.6 -2.6 7 -2.6 -7 -7 -2.6 7 -2.6 Z" />
            <circle cx="132" cy="61.6" r="3" fill="#FFFFFF" />
          </g>
        </g>
      )}
      {/* festive party hat + sparkles (shape unchanged) */}
      {(festive || birthdayVisit) && variant !== 'cap' && (
        <g>
          <g transform="rotate(14 105 16)">
            <path d="M93 20 L117 20 L105 -12 Z" fill="url(#calendar-panda-hat)" stroke="#0B3B39" strokeWidth="0.8" strokeLinejoin="round" />
            <path d="M98.5 8 Q105 12 111.5 8 M96 15 Q105 19.5 114 15" fill="none" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" opacity="0.85" />
            <circle cx="105" cy="-13" r="4.6" fill="#FBBF24" stroke="#F59E0B" strokeWidth="0.8" />
          </g>
          <g fill="#FBBF24" className="animate-calendar-panda-stars">
            <path d="M74 8 l1.8 4.2 4.2 1.8 -4.2 1.8 -1.8 4.2 -1.8 -4.2 -4.2 -1.8 4.2 -1.8 Z" />
            <path d="M136 20 l1.5 3.5 3.5 1.5 -3.5 1.5 -1.5 3.5 -1.5 -3.5 -3.5 -1.5 3.5 -1.5 Z" />
            <path d="M128 52 l1.3 3 3 1.3 -3 1.3 -1.3 3 -1.3 -3 -3 -1.3 3 -1.3 Z" />
            <circle cx="70" cy="34" r="2" fill="#2DD4BF" />
            <circle cx="142" cy="44" r="2" fill="#F472B6" />
          </g>
        </g>
      )}
      {/* floating Zzz while sleepy-leaning */}
      {sleepy && (
        <g fill="#99F6E4" fontFamily="'Sora', sans-serif" fontWeight="800" className="animate-calendar-panda-zzz">
          <text x="130" y="26" fontSize="11">z</text>
          <text x="139" y="15" fontSize="14">z</text>
          <text x="150" y="2" fontSize="17">Z</text>
        </g>
      )}
      {/* little hearts floating up while smiling */}
      {variant === 'hearts' && (
        <g fill="#F472B6">
          <path className="animate-calendar-panda-float-a" d="M76 34 c-3-5-11-3-11 3 c0 5 6 8 11 12 c5-4 11-7 11-12 c0-6-8-8-11-3 Z" />
          <path className="animate-calendar-panda-float-b" fill="#FB7185" d="M136 26 c-2.4-4-9-2.4-9 2.4 c0 4 5 6.4 9 9.6 c4-3.2 9-5.6 9-9.6 c0-4.8-6.6-6.4-9-2.4 Z" />
          <path className="animate-calendar-panda-float-c" fill="#F9A8D4" d="M124 52 c-2-3.4-7.4-2-7.4 2 c0 3.4 4.2 5.4 7.4 8 c3.2-2.6 7.4-4.6 7.4-8 c0-4-5.4-5.4-7.4-2 Z" />
        </g>
      )}
      {/* music notes while humming */}
      {variant === 'music' && (
        <g fill="#2DD4BF" fontFamily="'Sora', sans-serif" fontWeight="800">
          <text className="animate-calendar-panda-float-a" x="66" y="34" fontSize="17">♪</text>
          <text className="animate-calendar-panda-float-b" x="132" y="28" fontSize="20" fill="#FBBF24">♫</text>
          <text className="animate-calendar-panda-float-c" x="140" y="54" fontSize="14" fill="#F472B6">♪</text>
        </g>
      )}
      {/* soap bubbles blown while leaning */}
      {variant === 'bubbles' && (
        <g fill="rgba(186,230,253,0.35)" stroke="#7DD3FC" strokeWidth="1.4">
          <circle className="animate-calendar-panda-float-a" cx="72" cy="40" r="7" />
          <circle className="animate-calendar-panda-float-b" cx="138" cy="34" r="9" />
          <circle className="animate-calendar-panda-float-c" cx="128" cy="58" r="5.5" />
          <circle className="animate-calendar-panda-float-b" cx="82" cy="18" r="4.5" />
        </g>
      )}
      {/* butterfly that flutters in and lands on the nose */}
      {variant === 'butterfly' && (
        <g className="animate-calendar-panda-butterfly">
          <g className="animate-calendar-panda-butterfly-wing">
            <ellipse cx="98" cy="42" rx="7" ry="4.6" fill="#C084FC" transform="rotate(-28 98 42)" />
            <ellipse cx="99" cy="50" rx="5.6" ry="3.8" fill="#F0ABFC" transform="rotate(24 99 50)" />
          </g>
          <g className="animate-calendar-panda-butterfly-wing-r">
            <ellipse cx="112" cy="42" rx="7" ry="4.6" fill="#C084FC" transform="rotate(28 112 42)" />
            <ellipse cx="111" cy="50" rx="5.6" ry="3.8" fill="#F0ABFC" transform="rotate(-24 111 50)" />
          </g>
          <ellipse cx="105" cy="47" rx="2" ry="5" fill="#581C87" />
          <path d="M104 42 Q100 36 96 35 M106 42 Q110 36 114 35" fill="none" stroke="#581C87" strokeWidth="1.4" strokeLinecap="round" />
        </g>
      )}
      {/* speech bubble with the greeting, shown while leaning */}
      {props.speechEnabled !== false && (
      <g className="animate-calendar-panda-bubble">
        <path d="M112 -8 L122 -8 L116 2 Z" fill="#FFFFFF" />
        <rect x={124 - Math.min(228, Math.max(100, greeting.length * 7.6 + 20)) / 2} y="-38" width={Math.min(228, Math.max(100, greeting.length * 7.6 + 20))} height="31" rx="11" fill="#FFFFFF" stroke="#CCFBF1" strokeWidth="1.4" />
        <text x="124" y="-18" textAnchor="middle" fontSize={greeting.length > 26 ? 10.5 : 11.5} fontWeight="800" fill="#0B3B39" fontFamily="'Manrope', 'Hind Siliguri', sans-serif">{greeting}</text>
      </g>
      )}
    </svg>
  );
};

const TearCalendar: React.FC<{ isBn: boolean; reducedMotion: boolean; pandaEnabled?: boolean; pandaSpeech?: boolean; pandaIntervalSeconds?: number; officeEndMinutes?: number; prayerNotification?: boolean; courierPending: number; courierLoaded: boolean; sentThisWeek: number; unreadNotices: number; userName: string; birthDate?: string; pandaData: PandaData }> = ({ isBn, reducedMotion, pandaEnabled = true, pandaSpeech = true, pandaIntervalSeconds, officeEndMinutes, prayerNotification, courierPending, courierLoaded, sentThisWeek, unreadNotices, userName, birthDate, pandaData }) => {
  const [realToday, setRealToday] = useState<Date>(() => startOfDay(new Date()));
  const [baseDate, setBaseDate] = useState<Date>(() => startOfDay(new Date()));
  const [phase, setPhase] = useState<'idle' | 'dragging' | 'tearing' | 'returning'>('idle');
  const [drag, setDrag] = useState({ x: 0, y: 0 });
  const [hoverCurl, setHoverCurl] = useState(false);
  const [pandaSummon, setPandaSummon] = useState(0);
  const [pandaOut, setPandaOut] = useState(false);
  const dragRef = useRef<{ startX: number; startY: number; dx: number; dy: number; pointerId: number } | null>(null);
  const timersRef = useRef<number[]>([]);
  const baseRef = useRef(baseDate);
  baseRef.current = baseDate;
  const realRef = useRef(realToday);
  realRef.current = realToday;

  const later = (fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timersRef.current.push(id);
    return id;
  };
  useEffect(() => () => { timersRef.current.forEach((id) => window.clearTimeout(id)); }, []);

  const scheduleReturn = () => {
    later(() => {
      if (sameDay(baseRef.current, realRef.current)) return;
      if (reducedMotion) { setBaseDate(realRef.current); return; }
      setPhase('returning');
      later(() => { setBaseDate(realRef.current); setPhase('idle'); }, 720);
    }, 3000);
  };

  const tearOff = (auto = false) => {
    if (phase === 'tearing' || phase === 'returning') return;
    const next = addDays(baseRef.current, 1);
    if (reducedMotion) {
      setBaseDate(next);
      setDrag({ x: 0, y: 0 });
      if (!auto && !sameDay(next, realRef.current)) scheduleReturn();
      return;
    }
    setPhase('tearing');
    later(() => {
      setBaseDate(next);
      setDrag({ x: 0, y: 0 });
      setPhase('idle');
      if (!auto && !sameDay(next, realRef.current)) scheduleReturn();
    }, 1600);
  };

  // Real-time: watch for midnight, then auto tear to the new date.
  useEffect(() => {
    const check = () => {
      const now = startOfDay(new Date());
      if (!sameDay(now, realRef.current)) {
        const wasShowingReal = sameDay(baseRef.current, addDays(now, -1));
        setRealToday(now);
        realRef.current = now;
        if (wasShowingReal) tearOff(true);
        else { setBaseDate(now); setPhase('idle'); }
      }
    };
    const iv = window.setInterval(check, 15000);
    return () => window.clearInterval(iv);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, reducedMotion]);

  const progress = Math.min(1, Math.max(0, (Math.abs(drag.x) + Math.max(0, -drag.y)) / 95));
  const topTransform = phase === 'dragging'
    ? `translate(${drag.x * 0.7}px, ${drag.y * 0.5 - progress * 6}px) rotate(${drag.x * 0.05 - progress * 9}deg) rotateX(${progress * 26}deg) rotateY(${-progress * 22}deg) skewX(${-progress * 4}deg) scale(${1 + progress * 0.02})`
    : undefined;

  return (
    <div data-font-area="dashboard-calendar" className="mt-4 flex items-end gap-2.5">
      <div className="relative shrink-0">
      <div
        role="button"
        tabIndex={0}
        aria-label={isBn ? 'ক্যালেন্ডার — পাতা টেনে ছিঁড়ে পরের তারিখ দেখুন' : 'Calendar — drag to tear the page and see the next date'}
        title={isBn ? 'পাতা টেনে ছিঁড়ুন' : 'Drag to tear the page'}
        className="relative z-20 h-[97px] w-[84px] shrink-0 cursor-grab touch-none select-none active:cursor-grabbing focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2DD4BF] rounded-[11px]"
        onMouseEnter={() => setHoverCurl(true)}
        onMouseLeave={() => setHoverCurl(false)}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tearOff(); } }}
        onPointerDown={(e) => {
          if (phase === 'tearing' || phase === 'returning') return;
          (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
          dragRef.current = { startX: e.clientX, startY: e.clientY, dx: 0, dy: 0, pointerId: e.pointerId };
          setPhase('dragging');
        }}
        onPointerMove={(e) => {
          const d = dragRef.current;
          if (!d || d.pointerId !== e.pointerId) return;
          d.dx = e.clientX - d.startX;
          d.dy = e.clientY - d.startY;
          setDrag({ x: d.dx, y: d.dy });
        }}
        onPointerUp={(e) => {
          const d = dragRef.current;
          dragRef.current = null;
          if (!d) return;
          const dist = Math.hypot(d.dx, d.dy);
          if (dist < 6 || (Math.abs(d.dx) + Math.max(0, -d.dy)) > 42) tearOff();
          else { setDrag({ x: 0, y: 0 }); setPhase('idle'); }
        }}
        onPointerCancel={() => { dragRef.current = null; setDrag({ x: 0, y: 0 }); setPhase('idle'); }}
        style={{ perspective: '520px' }}
      >
        {!reducedMotion && pandaEnabled && <CalendarPandaPeek speechEnabled={pandaSpeech} pandaIntervalSeconds={pandaIntervalSeconds} officeEndMinutes={officeEndMinutes} prayerNotification={prayerNotification} summonSignal={pandaSummon} isBn={isBn} courierPending={courierPending} courierLoaded={courierLoaded} sentThisWeek={sentThisWeek} unreadNotices={unreadNotices} userName={userName} birthDate={birthDate} pandaData={pandaData} onVisibilityChange={setPandaOut} />}
        {/* stacked pages underneath */}
        <span aria-hidden="true" className="absolute inset-0 translate-x-[3px] translate-y-[4px] rotate-[1.6deg] rounded-[11px] bg-[#E9E5D8] shadow-md ring-1 ring-black/10" />
        <span aria-hidden="true" className="absolute inset-0 translate-x-[1.5px] translate-y-[2px] rotate-[0.7deg] rounded-[11px] bg-[#F5F2E8] ring-1 ring-black/10" />
        {/* next date underneath */}
        <CalendarPage date={addDays(baseDate, 1)} isBn={isBn} showStrip={false} />
        {/* torn perforation stub left on the binding while the page rips away */}
        {phase === 'tearing' && (
          <span aria-hidden="true" className="animate-calendar-stub absolute inset-x-[3px] top-[13px] z-[5] h-[9px] bg-gradient-to-b from-white to-[#EDE9DA]"
            style={{ clipPath: 'polygon(0 0,100% 0,100% 35%,96% 90%,92% 40%,87% 100%,82% 45%,77% 85%,72% 35%,67% 95%,62% 40%,57% 80%,52% 30%,47% 90%,42% 45%,37% 100%,32% 40%,27% 85%,22% 35%,17% 95%,12% 45%,7% 80%,3% 40%,0 85%)' }} />
        )}
        {/* current page (draggable / tearing) */}
        <div
          className={`absolute inset-0 [transform-style:preserve-3d] ${phase === 'tearing' ? 'animate-calendar-tear' : ''}`}
          style={{
            transform: topTransform,
            transformOrigin: phase === 'tearing' ? '50% 50%' : '88% 94%',
            transition: phase === 'idle' ? 'transform 0.35s cubic-bezier(0.22,1,0.36,1)' : undefined,
            filter: phase === 'dragging' && progress > 0 ? `drop-shadow(${-progress * 14}px ${progress * 16}px ${progress * 14}px rgba(0,0,0,0.35))` : undefined,
          }}
        >
          {/* two-sided page: as it peels up and folds back over the
              binding, the blank paper back faces us */}
          <div className="absolute inset-0 [backface-visibility:hidden]" style={{ transformStyle: 'preserve-3d' }}>
            <CalendarPage date={baseDate} isBn={isBn} torn={phase === 'tearing' || (phase === 'dragging' && progress > 0.12)} curl={hoverCurl || phase === 'dragging' ? Math.max(0.45, progress) : progress} peel={phase === 'dragging' ? progress : 0} showStrip={false} />
          </div>
          <div
            aria-hidden="true"
            className="absolute inset-0 overflow-hidden rounded-[11px] bg-gradient-to-b from-[#EFEAD9] via-[#F7F3E6] to-[#E3DCC6] ring-1 ring-black/10 [backface-visibility:hidden]"
            style={{ transform: 'rotateX(180deg)' }}
          >
            <span className="absolute inset-x-3 top-3 border-t border-dashed border-[#0B3B39]/15" />
            <span className="absolute inset-x-3 top-1/2 border-t border-[#0B3B39]/[0.06]" />
            <span className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/25 to-transparent" />
          </div>
        </div>
        {/* returning real-date page slides up from below with a soft
            settle (no flip) */}
        {phase === 'returning' && (
          <div className="animate-calendar-return absolute inset-0 z-10">
            <CalendarPage date={realToday} isBn={isBn} showStrip={false} />
          </div>
        )}
        {/* fixed binding strip: always stays on the calendar, never
            tears away with the page */}
        <div aria-hidden="true" className={`pointer-events-none absolute inset-x-0 top-0 z-[35] flex h-[15px] items-center justify-center gap-3.5 rounded-t-[11px] ${((phase === 'returning' ? realToday : baseDate).getDay() === 5 || (phase === 'returning' ? realToday : baseDate).getDay() === 6) ? 'bg-gradient-to-r from-[#991B1B] via-[#DC2626] to-[#991B1B]' : 'bg-gradient-to-r from-[#0B3B39] via-[#0F766E] to-[#0B3B39]'}`}>
          {[0, 1, 2].map((i) => (
            <span key={i} className="h-[5px] w-[5px] rounded-full bg-[#062B29] shadow-[inset_0_1px_2px_rgba(0,0,0,0.8),0_1px_0_rgba(255,255,255,0.35)]" />
          ))}
          <span className="absolute inset-x-0 bottom-0 border-b border-dashed border-white/50" />
        </div>
      </div>
      {!reducedMotion && pandaEnabled && (
        <button
          type="button"
          onClick={() => setPandaSummon((n) => n + 1)}
          aria-label={isBn ? 'পান্ডাকে ডাকুন' : 'Call the panda'}
          title={isBn ? 'পান্ডাকে ডাকুন' : 'Call the panda'}
          className={`group absolute left-[calc(100%+10px)] top-[6px] ${pandaOut ? 'z-10' : 'z-40'} flex h-[22px] w-[22px] items-center justify-center rounded-full bg-white/35 opacity-60 shadow-sm ring-1 ring-white/50 backdrop-blur-sm transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:-translate-y-px hover:scale-110 hover:bg-white/70 hover:opacity-100 hover:shadow-md hover:shadow-teal-950/20 focus:outline-none focus-visible:scale-110 focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-[#2DD4BF] active:scale-90 active:duration-100`}
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" className="h-[16px] w-[16px] transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-hover:-rotate-6 group-hover:scale-105 group-active:rotate-0 group-active:scale-95">
            <circle cx="6" cy="6" r="3.4" fill="#262626" />
            <circle cx="18" cy="6" r="3.4" fill="#262626" />
            <ellipse cx="12" cy="13" rx="8" ry="7.4" fill="#FFFFFF" />
            <ellipse cx="8.6" cy="12.2" rx="2.2" ry="2.9" fill="#262626" transform="rotate(-15 8.6 12.2)" />
            <ellipse cx="15.4" cy="12.2" rx="2.2" ry="2.9" fill="#262626" transform="rotate(15 15.4 12.2)" />
            <circle cx="8.6" cy="12.2" r="1" fill="#FFFFFF" />
            <circle cx="15.4" cy="12.2" r="1" fill="#FFFFFF" />
            <ellipse cx="12" cy="15.4" rx="1.5" ry="1.05" fill="#262626" />
            <ellipse cx="6.2" cy="15.8" rx="1.5" ry="1" fill="#FDA4AF" opacity="0.9" />
            <ellipse cx="17.8" cy="15.8" rx="1.5" ry="1" fill="#FDA4AF" opacity="0.9" />
          </svg>
        </button>
      )}
      </div>
      <p className="hidden pb-1 text-[11px] font-semibold leading-snug text-teal-100/70 sm:block">
        {isBn ? 'পাতা টেনে ছিঁড়ে' : 'Drag the page'}
        <br />
        {isBn ? 'পরের তারিখ দেখুন' : 'to peek tomorrow'}
      </p>
    </div>
  );
};

export const UserDashboard: React.FC = () => {
  const {
    currentUser,
    userSubmissions,
    setActiveNavTab,
    outlets,
    userPreferences,
    openAddEntryModal,
    chequeCardEntries,
    loanRecords,
    addToast,
    supportingRecords,
    cashTransfers,
    motherAmounts,
    outletVaults,
    notes,
    rules,
    unreadNotificationsCount,
    unreadMailCount,
    isSectionEnabledForMe
  } = useApp();

  const isDark = userPreferences.theme === 'dark';
  const currentLang = userPreferences.language || 'en';
  const isBn = currentLang === 'bn';
  const langText = t[currentLang] || t.en;
  const bnStatus = (raw?: string) => {
    if (!isBn || !raw) return raw;
    const map: Record<string, string> = {
      RECEIVED: 'গৃহীত', DELIVERED_TO_CUSTOMER: 'গ্রাহককে ডেলিভারি দেওয়া হয়েছে',
      RETURNED: 'ফেরত এসেছে', DESTROYED_EXPIRED: 'মেয়াদোত্তীর্ণ — ধ্বংস করা হয়েছে',
      ACTIVE: 'চালু', CLOSED: 'পরিশোধিত', OVERDUE: 'ওভারডিউ', DEFAULTED: 'খেলাপি',
      RECEIVED_AT_OUTLET: 'আউটলেটে গৃহীত', VERIFIED_AND_APPROVED: 'যাচাই ও অনুমোদিত',
      IN_TRANSIT_TO_HUB: 'হাবে পাঠানো হচ্ছে', REJECTED_ACTION_REQUIRED: 'বাতিল — ব্যবস্থা প্রয়োজন',
      PENDING: 'পেন্ডিং'
    };
    return map[raw] || raw.replace(/_/g, ' ');
  };
  const bnCategory = (raw?: string) => {
    if (!isBn || !raw) return raw;
    const map: Record<string, string> = {
      CHEQUE_BOOK_DISPATCH: 'চেক বই পাঠানো', DEBIT_CREDIT_CARD: 'ডেবিট/ক্রেডিট কার্ড',
      ACCOUNT_OPENING_DOCS: 'অ্যাকাউন্ট খোলার কাগজপত্র', LOAN_KYC_VERIFICATION: 'লোন KYC যাচাই',
      REMITTANCE_CLEARANCE: 'রেমিট্যান্স ছাড়করণ', MERCHANT_POS_SERVICES: 'মার্চেন্ট POS সেবা'
    };
    return map[raw] || raw.replace(/_/g, ' ');
  };
  const bnType = (raw: string) => isBn
    ? ({ CHEQUE: 'চেক', CARD: 'কার্ড', LOAN: 'লোন', SUBMISSION: 'সাবমিশন' } as Record<string, string>)[raw] || raw
    : raw;

  const [activeSlip, setActiveSlip] = useState<WorkSubmission | null>(null);
  const [dateRange, setDateRange] = useState<'ALL' | 'TODAY' | 'WEEK' | 'MONTH'>('ALL');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);
  const [isReportOpen, setIsReportOpen] = useState(false);
  const [isReportClosing, setIsReportClosing] = useState(false);
  const [reportCategory, setReportCategory] = useState('OVERVIEW');
  const [reportStatus, setReportStatus] = useState('ALL');
  const [reportPeriod, setReportPeriod] = useState('ALL');
  const [reportFrom, setReportFrom] = useState(() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-01`; });
  const [reportTo, setReportTo] = useState(() => new Date().toISOString().split('T')[0]);
  const [reportSearch, setReportSearch] = useState('');
  const [reportSort, setReportSort] = useState('NEW');
  const [reportCourierRows, setReportCourierRows] = useState<any[]>([]);
  const [reportCourierLoaded, setReportCourierLoaded] = useState(false);
  const [activeTableTab, setActiveTableTab] = useState<'ALL' | 'CHEQUE' | 'CARD' | 'LOAN' | 'SUBMISSION'>('ALL');
  const [selectedStatusFilter, setSelectedStatusFilter] = useState<'ALL' | 'ACTIVE' | 'DELIVERED' | 'OVERDUE'>('ALL');
  
  // Weekly flow interactive weekday filter (0 = Sun, 1 = Mon, ..., 6 = Sat, null = all days)
  const [selectedWeekday, setSelectedWeekday] = useState<number | null>(null);
  const [hoverGraphPoint, setHoverGraphPoint] = useState<number | null>(null);
  const [hoverWeekday, setHoverWeekday] = useState<number | null>(null);

  // Refresh animation key
  const [refreshKey, setRefreshKey] = useState(0);
  const [frontCard, setFrontCard] = useState(0);
  const [hoverCard, setHoverCard] = useState<number | null>(null);
  const [dragX, setDragX] = useState<number | null>(null);
  const [flyingCard, setFlyingCard] = useState<number | null>(null);
  const dragRef = useRef<{ startX: number; dx: number; pointerId: number } | null>(null);
  const suppressClickRef = useRef(0);
  const [stackHover, setStackHover] = useState(false);
  const [cardPointerDown, setCardPointerDown] = useState(false);
  const [autoRotateReset, setAutoRotateReset] = useState(0);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Auto-rotate stacked cards every 5s (same fly-away animation as drag swipe).
  // Paused while hovering / dragging / a card is flying; timer resets after
  // any manual drag or click (frontCard / autoRotateReset changes re-arm it).
  const autoFlyTimeoutRef = useRef<number | null>(null);
  useEffect(() => () => {
    if (autoFlyTimeoutRef.current !== null) window.clearTimeout(autoFlyTimeoutRef.current);
  }, []);
  useEffect(() => {
    if (userPreferences.cardAutoRotate === false || prefersReducedMotion || stackHover || cardPointerDown || dragX !== null || flyingCard !== null) return;
    const timer = window.setTimeout(() => {
      setDragX(120);
      setFlyingCard(frontCard);
      autoFlyTimeoutRef.current = window.setTimeout(() => {
        setFrontCard((frontCard + 1) % 4);
        setFlyingCard(null);
        setDragX(null);
        autoFlyTimeoutRef.current = null;
      }, 420);
    }, 5000);
    return () => window.clearTimeout(timer);
  }, [frontCard, stackHover, cardPointerDown, dragX, flyingCard, autoRotateReset, prefersReducedMotion, userPreferences.cardAutoRotate]);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const searchContainerRef = useRef<HTMLDivElement>(null);

  // Close search popover on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target as Node)) {
        // preserve typed query if any
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleManualRefresh = () => {
    setIsRefreshing(true);
    setRefreshKey((prev) => prev + 1);
    setTimeout(() => {
      setIsRefreshing(false);
      addToast(isBn ? 'ড্যাশবোর্ড তথ্য সফলভাবে রিফ্রেশ হয়েছে।' : 'Dashboard data refreshed successfully.', 'success');
    }, 450);
  };

  // Courier preview (courier_records lives outside AppContext; scoped to this outlet)
  const [courierStats, setCourierStats] = useState({ pending: 0, sent: 0, sentThisWeek: 0, overdue: 0, urgent: 0, loaded: false, sentToday: 0, sentMonth: 0, oldestPendingDays: 0, recordDay: false });
  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!isSupabaseConfigured || !supabase || !currentUser?.outletId) return;
      const { data, error } = await supabase
        .from('courier_records')
        .select('status, courier_date, sent_date, is_urgent')
        .eq('outlet_id', currentUser.outletId);
      if (cancelled || error || !data) return;
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      let pending = 0, sent = 0, sentThisWeek = 0, overdue = 0, urgent = 0;
      let sentToday = 0, sentMonth = 0, oldestPendingDays = 0;
      const sentByDay: Record<string, number> = {};
      const weekStart = new Date(today);
      weekStart.setDate(today.getDate() - today.getDay()); // Sunday start of week
      (data as any[]).forEach((r) => {
        if ((r.status || 'PENDING') === 'SENT') {
          sent++;
          const sd = new Date(`${r.sent_date || r.courier_date}T00:00:00`);
          if (!isNaN(sd.getTime()) && sd >= weekStart && sd <= today) sentThisWeek++;
          if (!isNaN(sd.getTime())) {
            if (sd.getTime() === today.getTime()) sentToday++;
            if (sd.getMonth() === today.getMonth() && sd.getFullYear() === today.getFullYear()) sentMonth++;
            const key = sd.toDateString();
            sentByDay[key] = (sentByDay[key] || 0) + 1;
          }
          return;
        }
        pending++;
        if (r.is_urgent) urgent++;
        const d = new Date(`${r.courier_date}T00:00:00`);
        if (!isNaN(d.getTime())) {
          const age = Math.floor((today.getTime() - d.getTime()) / 86400000);
          if (age > oldestPendingDays) oldestPendingDays = age;
          if (age > 7) overdue++;
        }
      });
      const prevBest = Math.max(0, ...Object.entries(sentByDay).filter(([k]) => k !== today.toDateString()).map(([, v]) => v));
      setCourierStats({ pending, sent, sentThisWeek, overdue, urgent, loaded: true, sentToday, sentMonth, oldestPendingDays, recordDay: sentToday >= 3 && sentToday > prevBest });
    })();
    return () => { cancelled = true; };
  }, [currentUser?.outletId, refreshKey]);

  // Full courier rows for the report popup (loaded on first open)
  useEffect(() => {
    if (!isReportOpen || reportCourierLoaded) return;
    let cancelled = false;
    (async () => {
      if (!isSupabaseConfigured || !supabase || !currentUser?.outletId) { setReportCourierLoaded(true); return; }
      const { data, error } = await supabase.from('courier_records').select('*').eq('outlet_id', currentUser.outletId).order('courier_date', { ascending: false });
      if (cancelled) return;
      if (!error && data) setReportCourierRows(data as any[]);
      setReportCourierLoaded(true);
    })();
    return () => { cancelled = true; };
  }, [isReportOpen, reportCourierLoaded, currentUser?.outletId]);

  if (!currentUser) return null;

  // Split Cheques & Cards (Supporting both .type and .entryType)
  const chequeBooks = useMemo(
    () => chequeCardEntries.filter((e): e is ChequeBookRecord => e.type === 'CHEQUE' || (e as any).entryType === 'CHEQUE'),
    [chequeCardEntries]
  );
  const debitCards = useMemo(
    () => chequeCardEntries.filter((e): e is DebitCardRecord => e.type === 'CARD' || (e as any).entryType === 'CARD'),
    [chequeCardEntries]
  );

  // Metrics Calculations
  const totalCheques = chequeBooks.length;
  const chequesInStock = chequeBooks.filter((c) => c.status === 'RECEIVED').length;
  const chequesDelivered = chequeBooks.filter((c) => c.status === 'DELIVERED_TO_CUSTOMER').length;
  const totalChequeLeaves = chequeBooks.reduce((sum, c) => sum + (c.leafCount || 20), 0);

  const totalCards = debitCards.length;
  const cardsInStock = debitCards.filter((c) => c.status === 'RECEIVED').length;
  const cardsDelivered = debitCards.filter((c) => c.status === 'DELIVERED_TO_CUSTOMER').length;
  const dualCurrencyCards = debitCards.filter((d) => d.cardType?.toLowerCase().includes('dual')).length;

  const totalLoans = loanRecords.length;
  const activeLoans = loanRecords.filter((l) => l.loanStatus === 'ACTIVE');
  const closedLoans = loanRecords.filter((l) => l.loanStatus === 'CLOSED');
  const overdueLoans = loanRecords.filter((l) => l.loanStatus === 'OVERDUE' || l.loanStatus === 'DEFAULTED');

  const totalLoanSanctioned = loanRecords.reduce((sum, l) => sum + (l.loanAmount || 0), 0);
  const activeLoanSanctioned = activeLoans.reduce((sum, l) => sum + (l.loanAmount || 0), 0);
  const totalMonthlyEmi = activeLoans.reduce((sum, l) => sum + (l.monthlyInstallment || 0), 0);
  const peakLoanAmount = loanRecords.length > 0 ? Math.max(...loanRecords.map((l) => l.loanAmount || 0)) : (totalLoanSanctioned > 0 ? totalLoanSanctioned : 250000);

  const totalSubmissions = userSubmissions.length;
  const grandTotal = totalCheques + totalCards + totalLoans + totalSubmissions;

  // Percentage Calculations for Radial Donut (Live Analysis)
  const registryItemSum = Math.max(1, totalCheques + totalCards + totalLoans);
  const chequePct = Math.round((totalCheques / registryItemSum) * 100);
  const cardPct = Math.round((totalCards / registryItemSum) * 100);
  const loanPct = Math.max(0, 100 - chequePct - cardPct);
  const largestCategoryPct = Math.max(chequePct, cardPct, loanPct);
  const largestCategoryLabel = largestCategoryPct === chequePct
    ? (isBn ? 'চেক বই' : 'Cheques')
    : largestCategoryPct === cardPct
      ? (isBn ? 'ডেবিট কার্ড' : 'Cards')
      : (isBn ? 'লোন ফাইল' : 'Loans');
  // End point of the green arc (starts at top, goes clockwise) — used so
  // the arc gradient fades out exactly at its rounded end, like the reference.
  const donutArcEndAngle = (largestCategoryPct / 100) * Math.PI * 2 - Math.PI / 2;
  const donutArcEndX = 100 + 78 * Math.cos(donutArcEndAngle);
  const donutArcEndY = 100 + 78 * Math.sin(donutArcEndAngle);

  // Delivered ratio
  const totalDelivered = chequesDelivered + cardsDelivered + closedLoans.length;
  const deliveredRatio = grandTotal > 0 ? Math.min(100, Math.round((totalDelivered / grandTotal) * 100)) : 70;
  const inStockRatio = 100 - deliveredRatio;

  // Dynamic 5-Month timeline and data curve for Card D
  const monthlyActivity = useMemo(() => {
    const now = new Date();
    const months: { label: string; count: number; monthKey: string; val: number }[] = [];
    for (let i = 4; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const label = d.toLocaleDateString(isBn ? 'bn-BD' : 'en-US', { month: 'short' });
      const monthKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      months.push({ label, count: 0, monthKey, val: 0 });
    }

    const checkDate = (dStr?: string) => {
      if (!dStr) return;
      const d = new Date(dStr);
      if (isNaN(d.getTime())) return;
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const m = months.find((item) => item.monthKey === key);
      if (m) m.count++;
    };

    chequeBooks.forEach((c) => checkDate(c.receivedDate || c.createdAt));
    debitCards.forEach((d) => checkDate(d.receivedDate || d.createdAt));
    loanRecords.forEach((l) => checkDate(l.disbursementDate || l.createdAt));
    userSubmissions.forEach((s) => checkDate(s.submittedAt));

    const totalLive = grandTotal;
    return months.map((m, idx) => {
      const dynamicWeight = m.count > 0 
        ? m.count 
        : [Math.max(2, Math.round(totalLive * 0.15)), Math.max(4, Math.round(totalLive * 0.35)), Math.max(3, Math.round(totalLive * 0.8)), Math.max(5, Math.round(totalLive * 0.95)), Math.max(2, Math.round(totalLive * 0.5))][idx] || 2;
      return { ...m, val: dynamicWeight };
    });
  }, [chequeBooks, debitCards, loanRecords, userSubmissions, grandTotal, isBn]);

  // Peak month + scale for the monthly column chart
  const maxMonthlyVal = Math.max(1, ...monthlyActivity.map((m) => m.val));
  const peakMonthIdx = monthlyActivity.findIndex((m) => m.val === maxMonthlyVal);

  // Weekday distribution calculation for Weekly Flow
  const weekdayStats = useMemo(() => {
    // 0 = Sun, 1 = Mon, 2 = Tue, 3 = Wed, 4 = Thu, 5 = Fri, 6 = Sat
    const counts = [0, 0, 0, 0, 0, 0, 0];
    const inStockCounts = [0, 0, 0, 0, 0, 0, 0];

    const parseDay = (dateStr?: string | Date): number => {
      if (!dateStr) return 4; // fallback Thursday
      const d = new Date(dateStr);
      return isNaN(d.getTime()) ? 4 : d.getDay();
    };

    chequeBooks.forEach((c) => {
      const day = parseDay(c.receivedDate || c.createdAt);
      counts[day]++;
      if (c.status === 'RECEIVED') inStockCounts[day]++;
    });

    debitCards.forEach((d) => {
      const day = parseDay(d.receivedDate || d.createdAt);
      counts[day]++;
      if (d.status === 'RECEIVED') inStockCounts[day]++;
    });

    loanRecords.forEach((l) => {
      const day = parseDay(l.disbursementDate || l.createdAt);
      counts[day]++;
      if (l.loanStatus === 'ACTIVE') inStockCounts[day]++;
    });

    userSubmissions.forEach((s) => {
      const day = parseDay(s.submittedAt);
      counts[day]++;
      if (s.status !== 'DELIVERED_TO_CUSTOMER') inStockCounts[day]++;
    });

    return { counts, inStockCounts };
  }, [chequeBooks, debitCards, loanRecords, userSubmissions]);

  const weekdaysList = [
    { idx: 0, name: 'Sun', bnName: 'রবি' },
    { idx: 1, name: 'Mon', bnName: 'সোম' },
    { idx: 2, name: 'Tue', bnName: 'মঙ্গল' },
    { idx: 3, name: 'Wed', bnName: 'বুধ' },
    { idx: 4, name: 'Thu', bnName: 'বৃহ' },
    { idx: 5, name: 'Fri', bnName: 'শুক্র' },
    { idx: 6, name: 'Sat', bnName: 'শনি' },
  ];

  // Active volume count based on weekday filter
  const displayedWeeklyCount = selectedWeekday !== null
    ? weekdayStats.counts[selectedWeekday]
    : totalCheques + totalCards + totalLoans;

  const displayedWeeklyInStock = selectedWeekday !== null
    ? weekdayStats.inStockCounts[selectedWeekday]
    : chequesInStock + cardsInStock;

  // Universal Search Filter across ALL Datasets
  const query = searchTerm.toLowerCase().trim();

  const searchResults = useMemo(() => {
    if (!query) return { cheques: [], cards: [], loans: [], submissions: [], total: 0 };

    const matchedCheques = chequeBooks.filter(
      (c) =>
        c.accountTitle.toLowerCase().includes(query) ||
        c.accountNumber.includes(query) ||
        c.mobileNumber.includes(query) ||
        c.startCchNumber.toLowerCase().includes(query) ||
        c.endCchNumber.toLowerCase().includes(query) ||
        (c.notes && c.notes.toLowerCase().includes(query))
    );

    const matchedCards = debitCards.filter(
      (d) =>
        d.cardName.toLowerCase().includes(query) ||
        d.accountNumber.includes(query) ||
        d.mobileNumber.includes(query) ||
        (d.cardType && d.cardType.toLowerCase().includes(query)) ||
        (d.notes && d.notes.toLowerCase().includes(query))
    );

    const matchedLoans = loanRecords.filter(
      (l) =>
        l.accountTitle.toLowerCase().includes(query) ||
        l.customerName.toLowerCase().includes(query) ||
        l.loanAccountNumber.includes(query) ||
        l.mobileNumber.includes(query) ||
        l.loanStatus.toLowerCase().includes(query) ||
        (l.notes && l.notes.toLowerCase().includes(query))
    );

    const matchedSubmissions = userSubmissions.filter(
      (s) =>
        s.customerName.toLowerCase().includes(query) ||
        s.trackingNo.toLowerCase().includes(query) ||
        s.accountOrCardNumber.includes(query) ||
        s.customerPhone.includes(query)
    );

    const total =
      matchedCheques.length + matchedCards.length + matchedLoans.length + matchedSubmissions.length;

    return {
      cheques: matchedCheques,
      cards: matchedCards,
      loans: matchedLoans,
      submissions: matchedSubmissions,
      total
    };
  }, [query, chequeBooks, debitCards, loanRecords, userSubmissions]);

  // Combined records for the table
  interface UnifiedRow {
    id: string;
    type: 'CHEQUE' | 'CARD' | 'LOAN' | 'SUBMISSION';
    title: string;
    subTitle: string;
    accountOrId: string;
    categoryText: string;
    statusText: string;
    statusType: 'ACTIVE' | 'DELIVERED' | 'OVERDUE' | 'PENDING';
    dateText: string;
    dateObj: Date;
    weekday: number;
    rawItem: any;
  }

  const unifiedRows = useMemo(() => {
    const rows: UnifiedRow[] = [];

    const getSafeDate = (dStr?: string | Date): { str: string; obj: Date; day: number } => {
      if (!dStr) {
        const now = new Date();
        return { str: now.toISOString().split('T')[0], obj: now, day: now.getDay() };
      }
      const parsed = new Date(dStr);
      if (isNaN(parsed.getTime())) {
        const now = new Date();
        return { str: String(dStr), obj: now, day: now.getDay() };
      }
      return { str: parsed.toISOString().split('T')[0], obj: parsed, day: parsed.getDay() };
    };

    // Add Cheques
    chequeBooks.forEach((c) => {
      const dt = getSafeDate(c.receivedDate || c.createdAt);
      rows.push({
        id: `cheque-${c.id}`,
        type: 'CHEQUE',
        title: c.accountTitle,
        subTitle: c.mobileNumber,
        accountOrId: c.accountNumber,
        categoryText: isBn ? `চেক (${c.leafCount} পাতা)` : `Cheque (${c.leafCount} Leaf)`,
        statusText: isBn ? (bnStatus(c.status) as string) : c.status.replace(/_/g, ' '),
        statusType: c.status === 'DELIVERED_TO_CUSTOMER' ? 'DELIVERED' : c.status === 'RECEIVED' ? 'ACTIVE' : 'OVERDUE',
        dateText: dt.str,
        dateObj: dt.obj,
        weekday: dt.day,
        rawItem: c
      });
    });

    // Add Debit Cards
    debitCards.forEach((d) => {
      const dt = getSafeDate(d.receivedDate || d.createdAt);
      rows.push({
        id: `card-${d.id}`,
        type: 'CARD',
        title: d.cardName,
        subTitle: d.mobileNumber,
        accountOrId: d.accountNumber,
        categoryText: isBn ? `ডেবিট কার্ড (${d.cardType || 'রেগুলার'})` : `Debit Card (${d.cardType || 'Regular'})`,
        statusText: isBn ? (bnStatus(d.status) as string) : d.status.replace(/_/g, ' '),
        statusType: d.status === 'DELIVERED_TO_CUSTOMER' ? 'DELIVERED' : d.status === 'RECEIVED' ? 'ACTIVE' : 'OVERDUE',
        dateText: dt.str,
        dateObj: dt.obj,
        weekday: dt.day,
        rawItem: d
      });
    });

    // Add Loans
    loanRecords.forEach((l) => {
      const dt = getSafeDate(l.disbursementDate || l.createdAt);
      rows.push({
        id: `loan-${l.id}`,
        type: 'LOAN',
        title: l.accountTitle,
        subTitle: `${l.customerName} • ৳${l.loanAmount.toLocaleString()}`,
        accountOrId: l.loanAccountNumber,
        categoryText: isBn ? `লোন (${l.loanTenureYears} বছর • EMI: ৳${l.monthlyInstallment})` : `Loan (${l.loanTenureYears}y • EMI: ৳${l.monthlyInstallment})`,
        statusText: isBn ? (bnStatus(l.loanStatus) as string) : l.loanStatus,
        statusType: l.loanStatus === 'ACTIVE' ? 'ACTIVE' : l.loanStatus === 'CLOSED' ? 'DELIVERED' : 'OVERDUE',
        dateText: dt.str,
        dateObj: dt.obj,
        weekday: dt.day,
        rawItem: l
      });
    });

    // Add Submissions
    userSubmissions.forEach((s) => {
      const dt = getSafeDate(s.submittedAt);
      rows.push({
        id: `sub-${s.id}`,
        type: 'SUBMISSION',
        title: s.customerName,
        subTitle: s.customerPhone,
        accountOrId: s.accountOrCardNumber,
        categoryText: isBn ? (bnCategory(s.serviceCategory) as string) : s.serviceCategory.replace(/_/g, ' '),
        statusText: isBn ? (bnStatus(s.status) as string) : s.status.replace(/_/g, ' '),
        statusType: s.status === 'DELIVERED_TO_CUSTOMER' ? 'DELIVERED' : 'PENDING',
        dateText: dt.str,
        dateObj: dt.obj,
        weekday: dt.day,
        rawItem: s
      });
    });

    // Sort newest date first
    return rows.sort((a, b) => b.dateObj.getTime() - a.dateObj.getTime());
  }, [chequeBooks, debitCards, loanRecords, userSubmissions, isBn]);

  // Filter table rows
  const filteredTableRows = useMemo(() => {
    return unifiedRows.filter((row) => {
      // Tab filter
      if (activeTableTab === 'CHEQUE' && row.type !== 'CHEQUE') return false;
      if (activeTableTab === 'CARD' && row.type !== 'CARD') return false;
      if (activeTableTab === 'LOAN' && row.type !== 'LOAN') return false;
      if (activeTableTab === 'SUBMISSION' && row.type !== 'SUBMISSION') return false;

      // Status Filter
      if (selectedStatusFilter === 'ACTIVE' && row.statusType !== 'ACTIVE' && row.statusType !== 'PENDING') return false;
      if (selectedStatusFilter === 'DELIVERED' && row.statusType !== 'DELIVERED') return false;
      if (selectedStatusFilter === 'OVERDUE' && row.statusType !== 'OVERDUE') return false;

      // Weekday filter (if user selected one in Weekly Flow)
      if (selectedWeekday !== null && row.weekday !== selectedWeekday) return false;

      // Date Range Filter
      if (dateRange !== 'ALL') {
        const rowTime = row.dateObj.getTime();
        const now = new Date();
        if (dateRange === 'TODAY') {
          const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
          if (rowTime < todayStart) return false;
        } else if (dateRange === 'WEEK') {
          const sevenDaysAgo = now.getTime() - 7 * 24 * 60 * 60 * 1000;
          if (rowTime < sevenDaysAgo) return false;
        } else if (dateRange === 'MONTH') {
          const thirtyDaysAgo = now.getTime() - 30 * 24 * 60 * 60 * 1000;
          if (rowTime < thirtyDaysAgo) return false;
        }
      }

      // Query filter
      if (query) {
        const matches =
          row.title.toLowerCase().includes(query) ||
          row.subTitle.toLowerCase().includes(query) ||
          row.accountOrId.includes(query) ||
          row.categoryText.toLowerCase().includes(query);
        if (!matches) return false;
      }

      return true;
    });
  }, [unifiedRows, activeTableTab, selectedStatusFilter, selectedWeekday, dateRange, query]);

  const hasActiveCustomFilters =
    selectedStatusFilter !== 'ALL' ||
    activeTableTab !== 'ALL' ||
    selectedWeekday !== null ||
    dateRange !== 'ALL' ||
    Boolean(searchTerm);

  // ---------- Banking dashboard derived previews (context data, outlet/user scoped) ----------
  const fontTitle = { fontFamily: "'Sora', 'Hind Siliguri', sans-serif" } as React.CSSProperties;
  const fontBody = { fontFamily: "'Manrope', 'Hind Siliguri', sans-serif" } as React.CSSProperties;
  const fmtMoney = (n: number) => `৳${Math.round(n).toLocaleString('en-US')}`;

  const mySupporting = supportingRecords.filter((r) => r.userId === currentUser.id);
  const supportingPending = mySupporting.filter((r) => r.status === 'PENDING');
  const supportingPendingAmt = supportingPending.reduce((s, r) => s + (r.amount || 0), 0);
  const supportingRecovered = mySupporting.filter((r) => r.status === 'RECOVERED').length;

  const myCashTransfers = cashTransfers.filter((t) => t.userId === currentUser.id);
  const cashTransferTotal = myCashTransfers.reduce((s, t) => s + (t.amount || 0), 0);
  const latestOf = <T extends { outletId: string; createdAt: string; amount: number }>(list: T[]) =>
    list.filter((x) => x.outletId === currentUser.outletId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0];
  const latestMother = latestOf(motherAmounts);
  const latestVault = latestOf(outletVaults);

  const outletNotes = notes.filter((n) => n.outletId === currentUser.outletId);
  const outletRules = rules.filter((r) => !r.outletIds?.length || r.outletIds.includes(currentUser.outletId));
  const unreadNotices = unreadNotificationsCount + unreadMailCount;

  const awaitingDelivery = chequesInStock + cardsInStock;
  const pendingTasksTotal =
    courierStats.pending + supportingPending.length + overdueLoans.length + awaitingDelivery;

  // Month-over-month trend from real record dates
  const nowDate = new Date();
  const inMonth = (d: Date, offset: number) =>
    d.getFullYear() === new Date(nowDate.getFullYear(), nowDate.getMonth() - offset, 1).getFullYear() &&
    d.getMonth() === new Date(nowDate.getFullYear(), nowDate.getMonth() - offset, 1).getMonth();
  const thisMonthCount = unifiedRows.filter((r) => inMonth(r.dateObj, 0)).length;
  const lastMonthCount = unifiedRows.filter((r) => inMonth(r.dateObj, 1)).length;
  const trendPct = lastMonthCount > 0
    ? Math.round(((thisMonthCount - lastMonthCount) / lastMonthCount) * 100)
    : thisMonthCount > 0 ? 100 : 0;

  const hour = nowDate.getHours();
  const greeting = isBn
    ? hour < 12 ? 'শুভ সকাল' : hour < 17 ? 'শুভ দুপুর' : 'শুভ সন্ধ্যা'
    : hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const todayLabel = nowDate.toLocaleDateString(isBn ? 'bn-BD' : 'en-GB', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
  });
  const cardNumber = (currentUser.employeeId || currentUser.outletCode || '0000')
    .replace(/\D/g, '').padStart(4, '0').slice(-4);

  const goSection = (sectionId: string) => {
    if (isSectionEnabledForMe(sectionId)) setActiveNavTab(sectionId);
  };

  const maxWeekdayCount = Math.max(1, ...weekdayStats.counts);

  // Weekly Flow mountain-area chart geometry (reference style: indigo gradient
  // area fading out at the bottom, dark blue outline, sparkle dots, guides).
  const weeklyPeakIdx = weekdayStats.counts.indexOf(Math.max(...weekdayStats.counts));
  const weeklyActiveIdx = hoverWeekday ?? selectedWeekday ?? weeklyPeakIdx;
  const weeklyPoints = weekdayStats.counts.map((count, i) => ({
    x: 22 + i * 45.3,
    y: 140 - (count / maxWeekdayCount) * 88,
    count,
  }));
  const weeklyLinePath = weeklyPoints.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  const weeklyAreaPath = `${weeklyLinePath} L ${weeklyPoints[6].x.toFixed(1)} 156 L ${weeklyPoints[0].x.toFixed(1)} 156 Z`;
  const weeklyActivePoint = weeklyPoints[weeklyActiveIdx];
  // Deterministic sparkle dots scattered inside the filled area.
  const weeklySparkles = weeklyPoints.flatMap((p, i) => {
    const depth = 156 - p.y;
    if (depth < 34) return [];
    return [0.3, 0.55, 0.78].map((f, j) => ({
      cx: p.x + [-13, 4, 15][j] + (i % 2 === 0 ? 2 : -2),
      cy: p.y + depth * f,
      r: [1.6, 2.1, 1.4][j],
      o: [0.85, 0.65, 0.95][j],
    }));
  });

  const cardBase = isDark
    ? 'bg-[#0C2F2D] border-teal-800/50 text-white shadow-[0_18px_40px_-24px_rgba(0,0,0,0.7)]'
    : 'bg-[#FFFEFA] border-[#0B3B39]/10 text-[#0B3B39] shadow-[0_18px_40px_-28px_rgba(11,59,57,0.35)]';

  const chartCardHover = 'relative transition-all duration-300 ease-out will-change-transform hover:z-10 hover:-translate-y-1.5 hover:scale-[1.02] hover:border-[#0F766E]/40 hover:shadow-[0_28px_55px_-24px_rgba(11,59,57,0.45)] motion-reduce:transition-none motion-reduce:hover:translate-y-0 motion-reduce:hover:scale-100';

  interface PreviewProps {
    icon: LucideIcon;
    title: string;
    sectionId: string;
    headline: string;
    headlineLabel: string;
    rows: { label: string; value: string; alert?: boolean }[];
    delay: number;
    featured?: boolean;
  }
  const PreviewCard: React.FC<PreviewProps> = ({ icon: Icon, title, sectionId, headline, headlineLabel, rows, delay, featured }) => {
    const enabled = isSectionEnabledForMe(sectionId);
    return (
      <button
        type="button"
        disabled={!enabled}
        onClick={() => goSection(sectionId)}
        aria-disabled={!enabled}
        aria-label={enabled ? title : `${title} — ${isBn ? 'অ্যাডমিন এই সেকশন বন্ধ রেখেছেন' : 'disabled by Admin'}`}
        title={enabled ? title : isBn ? 'এই সেকশনটি অ্যাডমিন বন্ধ রেখেছেন' : 'This section has been disabled by Admin'}
        style={{ animationDelay: `${delay}ms` }}
        className={`animate-dashboard-card text-left rounded-3xl border p-5 transition-all duration-300 ${cardBase} ${
          featured ? 'sm:col-span-2' : ''
        } ${enabled
          ? 'cursor-pointer hover:-translate-y-1 hover:shadow-[0_24px_48px_-24px_rgba(11,59,57,0.45)] hover:border-[#0F766E]/40'
          : 'opacity-55 saturate-50 cursor-not-allowed'}`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className={`w-11 h-11 shrink-0 rounded-2xl flex items-center justify-center ${
              isDark ? 'bg-teal-400/10 text-[#2DD4BF] border border-teal-400/20'
                     : 'bg-gradient-to-br from-[#0B3B39] to-[#0F766E] text-[#99F6E4] shadow-md shadow-teal-900/20'
            }`}>
              <Icon className="w-5 h-5" aria-hidden="true" />
            </span>
            <span className="min-w-0">
              <span className="block text-[11px] font-extrabold uppercase tracking-[0.14em] text-slate-400 truncate">{title}</span>
              <span className="flex items-baseline gap-1.5">
                <span style={fontTitle} className="text-[26px] leading-8 font-bold tabular-nums">{headline}</span>
                <span className="text-[11px] font-semibold text-slate-400">{headlineLabel}</span>
              </span>
            </span>
          </div>
          {enabled
            ? <ArrowUpRight className="w-4 h-4 shrink-0 text-[#0F766E] dark:text-[#2DD4BF]" aria-hidden="true" />
            : <Lock className="w-4 h-4 shrink-0 text-slate-400" aria-hidden="true" />}
        </div>
        <div className={`mt-4 grid ${featured ? 'grid-cols-3' : 'grid-cols-2'} gap-2`}>
          {rows.map((r) => (
            <span key={r.label} className={`rounded-2xl px-3 py-2 ${isDark ? 'bg-[#062B29]/80' : 'bg-[#F2F8F5]'}`}>
              <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">{r.label}</span>
              <span className={`block text-sm font-extrabold tabular-nums ${r.alert ? 'text-red-600 dark:text-red-300' : ''}`}>{r.value}</span>
            </span>
          ))}
        </div>
        {!enabled && (
          <span className="mt-3 flex items-center gap-1.5 text-[11px] font-bold text-slate-400">
            <Lock className="w-3 h-3" aria-hidden="true" />
            {isBn ? 'অ্যাডমিন বন্ধ রেখেছেন' : 'Disabled by Admin'}
          </span>
        )}
      </button>
    );
  };

  // ---------- Create a Report (professional report builder) ----------
  const closeReport = () => {
    setIsReportClosing(true);
    window.setTimeout(() => { setIsReportOpen(false); setIsReportClosing(false); }, prefersReducedMotion ? 10 : 210);
  };
  interface ReportRow { cat: string; catLabel: string; title: string; account: string; mobile: string; status: string; group: string; date: string; details: string; amount: number; }
  const ageDays = (d?: string) => { if (!d) return 0; const t = new Date(`${String(d).slice(0,10)}T00:00:00`).getTime(); return isNaN(t) ? 0 : Math.floor((Date.now() - t) / 86400000); };
  const allReportRows: ReportRow[] = [
    ...chequeBooks.map((c): ReportRow => ({ cat: ageDays(c.receivedDate) >= 90 && c.status === 'RECEIVED' ? 'VALIDITY90' : 'CHEQUE', catLabel: isBn ? 'চেক বই' : 'Cheque Book', title: c.accountTitle, account: c.accountNumber, mobile: c.mobileNumber, status: String(bnStatus(c.status) || c.status), group: c.status === 'RECEIVED' ? 'PENDING' : c.status === 'DELIVERED_TO_CUSTOMER' ? 'DONE' : 'OVERDUE', date: (c.receivedDate || c.createdAt || '').slice(0,10), details: `${c.leafCount} ${isBn ? 'পাতা' : 'leaves'} • CCH ${c.startCchNumber} → ${c.endCchNumber}${c.deliveredAt ? ` • ${isBn ? 'ডেলিভারি' : 'Delivered'} ${String(c.deliveredAt).slice(0,10)}` : ''}`, amount: 0 })),
    ...debitCards.map((d): ReportRow => ({ cat: ageDays(d.receivedDate) >= 90 && d.status === 'RECEIVED' ? 'VALIDITY90' : 'CARD', catLabel: isBn ? 'ডেবিট কার্ড' : 'Debit Card', title: d.cardName, account: d.accountNumber, mobile: d.mobileNumber, status: String(bnStatus(d.status) || d.status), group: d.status === 'RECEIVED' ? 'PENDING' : d.status === 'DELIVERED_TO_CUSTOMER' ? 'DONE' : 'OVERDUE', date: (d.receivedDate || d.createdAt || '').slice(0,10), details: `${d.cardType || (isBn ? 'রেগুলার ডেবিট' : 'Regular Debit')}${d.deliveredAt ? ` • ${isBn ? 'ডেলিভারি' : 'Delivered'} ${String(d.deliveredAt).slice(0,10)}` : ''}`, amount: 0 })),
    ...loanRecords.map((l): ReportRow => ({ cat: 'LOAN', catLabel: isBn ? 'লোন' : 'Loan', title: l.accountTitle, account: l.loanAccountNumber, mobile: l.mobileNumber, status: String(bnStatus(l.loanStatus) || l.loanStatus), group: l.loanStatus === 'ACTIVE' ? 'PENDING' : l.loanStatus === 'CLOSED' ? 'DONE' : 'OVERDUE', date: (l.disbursementDate || l.createdAt || '').slice(0,10), details: `${l.customerName} • EMI ${fmtMoney(l.monthlyInstallment)} • ${l.loanTenureYears} ${isBn ? 'বছর' : 'years'}`, amount: l.loanAmount || 0 })),
    ...reportCourierRows.map((r: any): ReportRow => ({ cat: 'COURIER', catLabel: isBn ? 'কুরিয়ার' : 'Courier', title: r.account_title || '', account: r.account_number || '', mobile: r.mobile_number || '', status: (r.status || 'PENDING') === 'SENT' ? (isBn ? 'পাঠানো হয়েছে' : 'Sent') : (isBn ? 'পেন্ডিং' : 'Pending'), group: (r.status || 'PENDING') === 'SENT' ? 'DONE' : ageDays(r.courier_date) > 7 ? 'OVERDUE' : 'PENDING', date: String(r.courier_date || '').slice(0,10), details: `${r.account_type || ''}${r.serial_number ? ` • CR-${String(r.serial_number).padStart(3,'0')}` : ''}${r.sent_date ? ` • ${isBn ? 'পাঠানো' : 'Sent'} ${r.sent_date}` : ''}${r.courier_company ? ` • ${r.courier_company}` : ''}${r.tracking_id ? ` • ${r.tracking_id}` : ''}${r.is_urgent ? ` • ${isBn ? 'জরুরি' : 'Urgent'}` : ''}`, amount: 0 })),
    ...mySupporting.map((r): ReportRow => ({ cat: 'SUPPORTING', catLabel: isBn ? 'সাপোর্টিং' : 'Supporting', title: r.recipientName, account: r.accountNumber || '', mobile: r.mobileNumber || '', status: r.status === 'PENDING' ? (isBn ? 'পেন্ডিং' : 'Pending') : (isBn ? 'আদায় হয়েছে' : 'Recovered'), group: r.status === 'PENDING' ? 'PENDING' : 'DONE', date: (r.supportingDate || r.createdAt || '').slice(0,10), details: `${r.purpose || ''}${r.accountTitle ? ` • ${r.accountTitle}` : ''}`, amount: r.amount || 0 })),
    ...myCashTransfers.map((r): ReportRow => ({ cat: 'CASH', catLabel: isBn ? 'ক্যাশ ট্রান্সফার' : 'Cash Transfer', title: r.destinationOutletName || r.outletName || '', account: '', mobile: '', status: String(r.transferType || '').replace(/_/g,' '), group: 'DONE', date: (r.createdAt || '').slice(0,10), details: r.note || '', amount: r.amount || 0 })),
    ...userSubmissions.map((x): ReportRow => ({ cat: 'SUBMISSION', catLabel: isBn ? 'সাবমিশন' : 'Submission', title: x.customerName, account: x.accountOrCardNumber, mobile: x.customerPhone, status: String(bnStatus(x.status) || x.status), group: x.status === 'DELIVERED_TO_CUSTOMER' ? 'DONE' : 'PENDING', date: (x.submittedAt || '').slice(0,10), details: `${String(bnCategory(x.serviceCategory) || x.serviceCategory)} • ${x.trackingNo}`, amount: 0 })),
  ];
  const reportCategories = [
    { id: 'OVERVIEW', icon: FileSpreadsheet, label: isBn ? 'সার্বিক সারাংশ' : 'Overview', desc: isBn ? 'সব গুরুত্বপূর্ণ ডাটা একসাথে' : 'All key data together', count: allReportRows.length, grad: 'linear-gradient(135deg,#0B3B39,#0F766E)' },
    { id: 'CHEQUE', icon: BookOpen, label: isBn ? 'চেক বই' : 'Cheque Books', desc: isBn ? 'সব চেক বই রেকর্ড' : 'All cheque book records', count: chequeBooks.length, grad: 'linear-gradient(135deg,#065F46,#10B981)' },
    { id: 'CARD', icon: CreditCard, label: isBn ? 'ডেবিট কার্ড' : 'Debit Cards', desc: isBn ? 'সব ডেবিট কার্ড রেকর্ড' : 'All debit card records', count: debitCards.length, grad: 'linear-gradient(135deg,#4C1D95,#7C3AED)' },
    { id: 'PENDING_DELIVERY', icon: ClipboardList, label: isBn ? 'ডেলিভারি বাকি' : 'Pending Delivery', desc: isBn ? 'ভল্টে থাকা চেক/কার্ড' : 'Cheques/cards in vault', count: awaitingDelivery, grad: 'linear-gradient(135deg,#92400E,#F59E0B)' },
    { id: 'VALIDITY90', icon: ShieldCheck, label: isBn ? '৯০+ দিন / ধ্বংস' : '90+ Days', desc: isBn ? 'মেয়াদ পার করা আইটেম' : 'Validity-crossed items', count: allReportRows.filter(r => r.cat === 'VALIDITY90').length, grad: 'linear-gradient(135deg,#881337,#E11D48)' },
    { id: 'LOAN', icon: HandCoins, label: isBn ? 'লোন' : 'Loans', desc: isBn ? 'লোন পোর্টফোলিও' : 'Loan portfolio', count: loanRecords.length, grad: 'linear-gradient(135deg,#7C2D12,#EA580C)' },
    { id: 'COURIER', icon: Truck, label: isBn ? 'কুরিয়ার' : 'Courier', desc: isBn ? 'ফাইল কুরিয়ার রেকর্ড' : 'File courier records', count: reportCourierLoaded ? reportCourierRows.length : courierStats.pending + courierStats.sent, grad: 'linear-gradient(135deg,#1E3A8A,#2563EB)' },
    { id: 'SUPPORTING', icon: Wallet, label: isBn ? 'সাপোর্টিং' : 'Supporting', desc: isBn ? 'সাপোর্টিং হিসাব' : 'Supporting records', count: mySupporting.length, grad: 'linear-gradient(135deg,#134E4A,#14B8A6)' },
    { id: 'CASH', icon: Banknote, label: isBn ? 'ক্যাশ ট্রান্সফার' : 'Cash Transfers', desc: isBn ? 'আমার ক্যাশ ট্রান্সফার' : 'My cash transfers', count: myCashTransfers.length, grad: 'linear-gradient(135deg,#365314,#65A30D)' },
    { id: 'SUBMISSION', icon: FileText, label: isBn ? 'সাবমিশন' : 'Submissions', desc: isBn ? 'কাজের সাবমিশন' : 'Work submissions', count: userSubmissions.length, grad: 'linear-gradient(135deg,#334155,#64748B)' },
  ];
  const reportRows = allReportRows.filter((r) => {
    if (reportCategory === 'CHEQUE' && r.catLabel !== (isBn ? 'চেক বই' : 'Cheque Book')) return false;
    if (reportCategory === 'CARD' && r.catLabel !== (isBn ? 'ডেবিট কার্ড' : 'Debit Card')) return false;
    if (reportCategory === 'PENDING_DELIVERY' && !((r.cat === 'CHEQUE' || r.cat === 'CARD' || r.cat === 'VALIDITY90') && r.group === 'PENDING')) return false;
    if (!['OVERVIEW','CHEQUE','CARD','PENDING_DELIVERY'].includes(reportCategory) && r.cat !== reportCategory) return false;
    if (reportStatus !== 'ALL' && r.group !== reportStatus) return false;
    if (reportPeriod !== 'ALL' && r.date) {
      const t = new Date(`${r.date}T00:00:00`).getTime(); const now = new Date(); now.setHours(0,0,0,0);
      if (reportPeriod === 'TODAY' && t !== now.getTime()) return false;
      if (reportPeriod === 'WEEK' && t < now.getTime() - 6 * 86400000) return false;
      if (reportPeriod === 'MONTH' && (new Date(t).getMonth() !== now.getMonth() || new Date(t).getFullYear() !== now.getFullYear())) return false;
      if (reportPeriod === 'CUSTOM' && (r.date < reportFrom || r.date > reportTo)) return false;
    }
    const q = reportSearch.trim().toLowerCase();
    if (q && !`${r.title} ${r.account} ${r.mobile} ${r.details} ${r.status}`.toLowerCase().includes(q)) return false;
    return true;
  }).sort((a, b) => reportSort === 'OLD' ? a.date.localeCompare(b.date) : reportSort === 'NAME' ? a.title.localeCompare(b.title) : reportSort === 'AMOUNT' ? b.amount - a.amount : b.date.localeCompare(a.date));
  const reportAmount = reportRows.reduce((sum, r) => sum + (r.amount || 0), 0);
  const reportCatLabel = reportCategories.find(c => c.id === reportCategory)?.label || '';
  const reportPeriodLabel = reportPeriod === 'ALL' ? (isBn ? 'সকল সময়' : 'All time') : reportPeriod === 'TODAY' ? (isBn ? 'আজ' : 'Today') : reportPeriod === 'WEEK' ? (isBn ? 'গত ৭ দিন' : 'Last 7 days') : reportPeriod === 'MONTH' ? (isBn ? 'চলতি মাস' : 'This month') : `${reportFrom} → ${reportTo}`;
  const reportSummaryText = () => {
    const lines = [
      `🏦 *BRAC Bank — Outlet Workflow*`,
      `${currentUser.outletName}${currentUser.outletCode ? ` (${currentUser.outletCode})` : ''}`,
      `📋 *${isBn ? 'রিপোর্ট' : 'Report'}: ${reportCatLabel}*`,
      `${isBn ? 'সময়কাল' : 'Period'}: ${reportPeriodLabel} • ${isBn ? 'তারিখ' : 'Date'}: ${new Date().toISOString().slice(0,10)}`,
      `📌 *${isBn ? 'মোট' : 'Total'}: ${reportRows.length}* • ${isBn ? 'পেন্ডিং' : 'Pending'}: ${reportRows.filter(r=>r.group==='PENDING').length} • ${isBn ? 'সম্পন্ন' : 'Done'}: ${reportRows.filter(r=>r.group==='DONE').length} • ${isBn ? 'ওভারডিউ' : 'Overdue'}: ${reportRows.filter(r=>r.group==='OVERDUE').length}`,
      ...(reportAmount > 0 ? [`💰 *${isBn ? 'মোট টাকা' : 'Total amount'}: ${fmtMoney(reportAmount)}*`] : []),
      '────────────────',
      ...reportRows.slice(0, 60).map((r, i) => `${i+1}. *${r.title || r.catLabel}* (${r.catLabel})\n${r.account ? `${isBn ? 'অ্যাকাউন্ট' : 'A/C'}: ${r.account}\n` : ''}${r.mobile ? `${isBn ? 'মোবাইল' : 'Mobile'}: ${r.mobile}\n` : ''}${isBn ? 'স্ট্যাটাস' : 'Status'}: ${r.status} • ${r.date}${r.amount ? `\n${isBn ? 'টাকা' : 'Amount'}: ${fmtMoney(r.amount)}` : ''}${r.details ? `\n${r.details}` : ''}`),
      ...(reportRows.length > 60 ? [`… ${isBn ? 'আরো' : 'and'} ${reportRows.length - 60} ${isBn ? 'টি (পুরো তালিকা ফাইলে)' : 'more (full list in file)'}`] : []),
    ];
    return lines.join('\n');
  };
  const downloadReport = (format: string) => {
    if (!reportRows.length) { addToast(isBn ? 'রিপোর্টে কোনো ডাটা নেই' : 'No data in this report', 'error'); return; }
    const esc = (v: string) => String(v ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
    const headers = [isBn?'ধরন':'Type', isBn?'নাম':'Name', isBn?'অ্যাকাউন্ট নম্বর':'Account Number', isBn?'মোবাইল':'Mobile', isBn?'স্ট্যাটাস':'Status', isBn?'তারিখ':'Date', isBn?'বিবরণ':'Details', isBn?'টাকা':'Amount'];
    const cells = reportRows.map(r => [r.catLabel, r.title, r.account, r.mobile, r.status, r.date, r.details, r.amount ? String(r.amount) : '']);
    const title = `${isBn ? 'রিপোর্ট' : 'Report'} — ${reportCatLabel} • ${currentUser.outletName} • ${reportPeriodLabel}`;
    const tableHtml = `<html><head><meta charset="utf-8"><title>${esc(title)}</title><style>body{font-family:Arial,sans-serif;color:#0B3B39}h2{margin:0 0 4px}p{margin:0 0 12px;color:#475569;font-size:12px}table{border-collapse:collapse;width:100%;font-size:12px}th{background:#0B5E52;color:#fff;text-align:left;padding:8px}td{border-bottom:1px solid #E2E8F0;padding:7px 8px}tr:nth-child(even) td{background:#F2F8F5}</style></head><body><h2>BRAC Bank — Outlet Workflow</h2><p>${esc(title)} • ${isBn?'মোট':'Total'}: ${reportRows.length}${reportAmount?` • ${fmtMoney(reportAmount)}`:''} • ${new Date().toISOString().slice(0,10)}</p><table><thead><tr>${headers.map(h=>`<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${cells.map(row=>`<tr>${row.map(c=>`<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></body></html>`;
    const base = `outlet-report-${reportCategory.toLowerCase()}-${new Date().toISOString().slice(0,10)}`;
    const save = (content: BlobPart, type: string, name: string) => { const url = URL.createObjectURL(new Blob([content], { type })); const a = document.createElement('a'); a.href = url; a.download = name; a.click(); URL.revokeObjectURL(url); };
    if (format === 'EXCEL') save('\ufeff' + tableHtml, 'application/vnd.ms-excel;charset=utf-8;', `${base}.xls`);
    else if (format === 'WORD') save('\ufeff' + tableHtml, 'application/msword;charset=utf-8;', `${base}.doc`);
    else if (format === 'CSV') save('\ufeff' + [headers, ...cells].map(row => row.map(c => `"${String(c).replace(/"/g,'""')}"`).join(',')).join('\n'), 'text/csv;charset=utf-8;', `${base}.csv`);
    else if (format === 'TEXT') save(reportSummaryText().replace(/\*/g,''), 'text/plain;charset=utf-8;', `${base}.txt`);
    else if (format === 'JSON') save(JSON.stringify({ outlet: currentUser.outletName, report: reportCatLabel, period: reportPeriodLabel, generatedAt: new Date().toISOString(), total: reportRows.length, totalAmount: reportAmount, rows: reportRows }, null, 2), 'application/json;charset=utf-8;', `${base}.json`);
    else if (format === 'PDF') { const win = window.open('', '_blank'); if (!win) { addToast(isBn ? 'পপআপ ব্লক হয়েছে' : 'Popup blocked', 'error'); return; } win.document.write(tableHtml); win.document.close(); win.focus(); window.setTimeout(() => win.print(), 350); }
    addToast(isBn ? 'রিপোর্ট তৈরি হয়েছে' : 'Report generated', 'success');
  };


  return (
    <div key={refreshKey} style={fontBody} className="space-y-5 pb-2 pt-3 sm:pt-4">
      {/* Elegant thin divider + breathing gap between header bar and hero */}
      <div aria-hidden="true" className="flex items-center gap-3 px-1 -mb-1">
        <span className={`h-px flex-1 bg-gradient-to-r from-transparent ${isDark ? 'via-[#2DD4BF]/35' : 'via-[#0F766E]/30'} to-transparent`} />
        <span className={`w-1.5 h-1.5 rotate-45 rounded-[2px] ${isDark ? 'bg-[#2DD4BF]/60' : 'bg-[#0F766E]/50'}`} />
        <span className={`h-px flex-1 bg-gradient-to-r from-transparent ${isDark ? 'via-[#2DD4BF]/35' : 'via-[#0F766E]/30'} to-transparent`} />
      </div>
      {/* ============ 1. PREMIUM BANKING HERO ============ */}
      <section data-font-area="dashboard-hero"
        aria-label={isBn ? 'আউটলেট ব্যাংকিং ড্যাশবোর্ড হিরো' : 'Outlet banking dashboard hero'}
        className="dashboard-hero-box animate-dashboard-card relative overflow-hidden rounded-[28px] text-white ring-1 ring-teal-200/25 shadow-[0_35px_70px_-28px_rgba(11,59,57,0.55)]"
         style={{ background: 'radial-gradient(980px 520px at 94% -14%, rgba(45,212,191,0.20), transparent 55%), radial-gradient(860px 520px at -10% 114%, rgba(45,212,191,0.14), transparent 58%), radial-gradient(620px 380px at 58% 116%, rgba(255,255,255,0.08), transparent 62%), linear-gradient(122deg,#0E4A45 0%,#0B5E52 38%,#0B6B5E 68%,#0F766E 100%)' }}
      >
        {/* Login Design No. 3 family (#0B3B39 → #0E4A45 → #0F766E), one step lighter: mint glow, fine grid, layered waves, top sheen */}
        <div aria-hidden="true" className="pointer-events-none absolute -top-36 -right-20 w-[26rem] h-[26rem] rounded-full bg-[#2DD4BF]/20 blur-3xl" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-44 left-1/4 w-96 h-96 rounded-full bg-[#2DD4BF]/[0.12] blur-3xl" />
        <div aria-hidden="true" className="pointer-events-none absolute top-1/3 left-[42%] w-56 h-56 rounded-full bg-white/[0.07] blur-3xl" />
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-[0.045]"
          style={{ backgroundImage: 'linear-gradient(#fff 1px,transparent 1px),linear-gradient(90deg,#fff 1px,transparent 1px)', backgroundSize: '44px 44px' }} />
        <svg aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 w-full h-44 opacity-70" viewBox="0 0 1200 180" preserveAspectRatio="none">
          <path d="M0,120 C220,60 420,170 650,115 C860,65 1020,140 1200,90 L1200,180 L0,180 Z" fill="rgba(45,212,191,0.16)" />
          <path d="M0,145 C260,95 480,180 720,135 C930,95 1060,160 1200,125 L1200,180 L0,180 Z" fill="rgba(255,255,255,0.10)" />
          <path d="M0,118 C220,58 420,168 650,113 C860,63 1020,138 1200,88" fill="none" stroke="rgba(94,234,212,0.35)" strokeWidth="1.4" />
        </svg>
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#2DD4BF]/60 to-transparent" />

        <div className="relative p-5 sm:p-7">
          <div className="flex flex-col xl:flex-row xl:items-start gap-6">
            {/* Left: greeting + identity */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em] text-[#99F6E4]">
                <Landmark className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{langText.homePage} → {langText.dashboard}</span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 border border-white/15 px-2.5 py-0.5 normal-case tracking-normal text-white">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#2DD4BF] animate-pulse" aria-hidden="true" />
                  {isBn ? 'লাইভ' : 'Live'}
                </span>
              </div>
              <h1 style={fontTitle} className="mt-3 text-2xl sm:text-[34px] leading-tight font-bold tracking-tight">
                {greeting}, {currentUser.fullName.split(/\s+/)[0]}
              </h1>
              <p className="mt-1 text-sm text-teal-50/80 font-medium">
                {langText.financeOverview} • {currentUser.outletName}
                {currentUser.outletLocation ? ` • ${currentUser.outletLocation}` : ''}
              </p>
              <p className="mt-0.5 text-xs text-teal-100/60 font-semibold">{todayLabel}</p>

              {/* Hero KPI strip */}
              <div data-font-area="dashboard-heroKpi" className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-2.5 max-w-2xl">
                {[
                  { label: isBn ? 'মোট রেকর্ড' : 'Total Records', value: String(grandTotal) },
                  { label: isBn ? 'ডেলিভারির অপেক্ষায়' : 'Awaiting Delivery', value: String(awaitingDelivery) },
                  { label: isBn ? 'কুরিয়ার পেন্ডিং' : 'Courier Pending', value: courierStats.loaded ? String(courierStats.pending) : '—' },
                  { label: isBn ? 'অপঠিত নোটিশ' : 'Unread Notices', value: String(unreadNotices) }
                ].map((k) => (
                  <div key={k.label} className="dashboard-hero-kpi rounded-2xl bg-gradient-to-br from-white/[0.14] to-white/[0.05] border border-white/15 shadow-[inset_0_1px_0_rgba(255,255,255,0.18)] backdrop-blur-md px-3.5 py-3">
                    <div style={fontTitle} className="text-xl font-bold tabular-nums leading-6">{k.value}</div>
                    <div className="text-[10px] font-bold uppercase tracking-wider text-teal-100/70">{k.label}</div>
                  </div>
                ))}
              </div>

              {/* Tear-off calendar in the empty area below the KPI boxes */}
              <TearCalendar isBn={isBn} reducedMotion={prefersReducedMotion} pandaEnabled={userPreferences.pandaEnabled !== false} pandaSpeech={userPreferences.pandaSpeech !== false} pandaIntervalSeconds={userPreferences.pandaIntervalSeconds || 30} officeEndMinutes={(() => { const [h, m] = (userPreferences.officeEndTime || '17:00').split(':').map(Number); return (h || 17) * 60 + (m || 0); })()} prayerNotification={userPreferences.prayerNotification !== false} courierPending={courierStats.loaded ? courierStats.pending : 0} courierLoaded={courierStats.loaded} sentThisWeek={courierStats.sentThisWeek} unreadNotices={unreadNotices} userName={currentUser.fullName} birthDate={(currentUser as any).birthday || (currentUser as any).dateOfBirth || (currentUser as any).birthDate || (currentUser as any).dob} pandaData={{ chequePending: chequesInStock, cardPending: cardsInStock, busyToday: (() => { const t = new Date(); t.setHours(0,0,0,0); const countOn = (offset: number) => { const dayStart = t.getTime() - offset * 86400000; return chequeCardEntries.filter((e: any) => { const raw = e.receivedDate || e.createdAt; const dt = raw ? new Date(String(raw).length <= 10 ? `${raw}T00:00:00` : raw) : null; return dt && !isNaN(dt.getTime()) && dt.getTime() >= dayStart && dt.getTime() < dayStart + 86400000; }).length; }; const todayCount = countOn(0); const prevAvg = [1,2,3,4,5,6,7].reduce((sum, o) => sum + countOn(o), 0) / 7; return todayCount >= 3 && todayCount > prevAvg; })(), sentToday: courierStats.sentToday, sentMonth: courierStats.sentMonth, urgent: courierStats.urgent, overdue: courierStats.overdue, oldestPendingDays: courierStats.oldestPendingDays, recordDay: courierStats.recordDay }} />
            </div>

            {/* Right: stacked bank cards fan (click back card to bring front, front card opens section) */}
            <div data-font-area="dashboard-bankCards"
              className="relative w-full sm:w-[400px] shrink-0"
              onMouseEnter={() => setStackHover(true)}
              onMouseLeave={() => setStackHover(false)}
            >
              <div className="relative h-[292px] sm:h-[306px]" role="group" aria-label={isBn ? 'গুরুত্বপূর্ণ সেকশনের কার্ড' : 'Important section cards'}>
                {[
                  {
                    id: 'profile', icon: CircleUserRound,
                    eyebrow: isBn ? 'আউটলেট ব্যাংকিং' : 'Outlet Banking',
                    title: currentUser.outletName,
                    number: cardNumber,
                    holderLabel: isBn ? 'এএফও' : 'AFO',
                    holder: currentUser.fullName,
                    sub: `${currentUser.employeeId || ''}${currentUser.designation ? ` • ${currentUser.designation}` : ''}`,
                    rightLabel: isBn ? 'মেয়াদ' : 'Valid Thru', rightValue: '12/27',
                    bg: 'linear-gradient(135deg,#082F49 0%,#075985 42%,#0891B2 76%,#22D3EE 118%)', glow: 'rgba(34,211,238,0.50)'
                  },
                  {
                    id: 'courier_section', icon: Truck,
                    eyebrow: isBn ? 'কুরিয়ার সেকশন' : 'Courier Section',
                    title: isBn ? 'ফাইল কুরিয়ার' : 'File Courier',
                    number: String(courierStats.pending).padStart(4, '0'),
                    holderLabel: isBn ? 'পেন্ডিং' : 'Pending',
                    holder: courierStats.loaded ? `${courierStats.pending} ${isBn ? 'টি ফাইল' : 'files'}` : '—',
                    sub: `${isBn ? 'পাঠানো' : 'Sent'} ${courierStats.sent}${courierStats.overdue ? ` • ${isBn ? 'ওভারডিউ' : 'Overdue'} ${courierStats.overdue}` : ''}`,
                    rightLabel: isBn ? 'জরুরি' : 'Urgent', rightValue: String(courierStats.urgent),
                    bg: 'linear-gradient(135deg,#1E3A8A 0%,#2563EB 55%,#38BDF8 100%)', glow: 'rgba(56,189,248,0.45)'
                  },
                  {
                    id: 'cheque_cards', icon: CreditCard,
                    eyebrow: isBn ? 'চেক ও ডেবিট কার্ড' : 'Cheque & Debit Cards',
                    title: isBn ? 'কার্ড রেজিস্ট্রি' : 'Card Registry',
                    number: String(totalCheques + totalCards).padStart(4, '0'),
                    holderLabel: isBn ? 'ইন-স্টক' : 'In Stock',
                    holder: `${chequesInStock + cardsInStock} ${isBn ? 'টি' : 'items'}`,
                    sub: `${isBn ? 'চেক বই' : 'Cheque books'} ${totalCheques} • ${isBn ? 'ডেবিট কার্ড' : 'Debit cards'} ${totalCards}`,
                    rightLabel: isBn ? 'ডেলিভারি' : 'Delivered', rightValue: String(chequesDelivered + cardsDelivered),
                    bg: 'linear-gradient(135deg,#4C1D95 0%,#7C3AED 55%,#C084FC 100%)', glow: 'rgba(192,132,252,0.45)'
                  },
                  {
                    id: 'loan_accounts', icon: HandCoins,
                    eyebrow: isBn ? 'সব অ্যাকাউন্ট / লোন' : 'All Accounts / Loan',
                    title: isBn ? 'লোন পোর্টফোলিও' : 'Loan Portfolio',
                    number: String(totalLoans).padStart(4, '0'),
                    holderLabel: isBn ? 'মোট লোন' : 'Total Loan',
                    holder: fmtMoney(totalLoanSanctioned),
                    sub: `${activeLoans.length} ${isBn ? 'টি চালু' : 'active'} • EMI ${fmtMoney(totalMonthlyEmi)}/${isBn ? 'মাস' : 'mo'}`,
                    rightLabel: isBn ? 'ওভারডিউ' : 'Overdue', rightValue: String(overdueLoans.length),
                    bg: 'linear-gradient(135deg,#881337 0%,#E11D48 55%,#FB923C 110%)', glow: 'rgba(251,146,60,0.45)'
                  }
                ].map((card, i) => {
                  const effectiveFront = flyingCard !== null ? (flyingCard + 1) % 4 : frontCard;
                  const depth = i === flyingCard ? 0 : (i - effectiveFront + 4) % 4;
                  const enabled = isSectionEnabledForMe(card.id);
                  const poses = [
                    'translate(0px,0px) rotate(-2deg) scale(1)',
                    'translate(24px,-18px) rotate(3deg) scale(0.975)',
                    'translate(44px,-34px) rotate(6.5deg) scale(0.95)',
                    'translate(60px,-48px) rotate(10deg) scale(0.925)'
                  ];
                  const isDragging = depth === 0 && dragX !== null && flyingCard === null;
                  const isFlying = i === flyingCard;
                  const dragTransform = isFlying
                    ? `translate(${(dragX ?? 1) > 0 ? 560 : -560}px,-30px) rotate(${(dragX ?? 1) > 0 ? 16 : -16}deg) scale(0.96)`
                    : isDragging
                      ? `translate(${dragX}px,${Math.abs(dragX ?? 0) * -0.04}px) rotate(${-2 + (dragX ?? 0) * 0.045}deg) scale(1.02)`
                      : null;
                  const lift = hoverCard === i && depth !== 0 ? ' translateY(-8px)' : '';
                  const Icon = card.icon;
                  return (
                    <button
                      key={card.id}
                      type="button"
                      onMouseEnter={() => setHoverCard(i)}
                      onMouseLeave={() => setHoverCard(null)}
                      onPointerDown={(e) => {
                        if (depth !== 0 || flyingCard !== null) return;
                        setCardPointerDown(true);
                        dragRef.current = { startX: e.clientX, dx: 0, pointerId: e.pointerId };
                        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
                      }}
                      onPointerMove={(e) => {
                        const d = dragRef.current;
                        if (!d || d.pointerId !== e.pointerId || depth !== 0) return;
                        d.dx = e.clientX - d.startX;
                        if (Math.abs(d.dx) > 4) setDragX(d.dx);
                      }}
                      onPointerUp={(e) => {
                        const d = dragRef.current;
                        if (!d || d.pointerId !== e.pointerId) return;
                        dragRef.current = null;
                        setCardPointerDown(false);
                        setAutoRotateReset((v) => v + 1);
                        if (Math.abs(d.dx) > 8) suppressClickRef.current = Date.now();
                        if (Math.abs(d.dx) > 90) {
                          playCardSwipeSound(d.dx > 0 ? 1 : -1, 1);
                          setDragX(d.dx);
                          setFlyingCard(i);
                          window.setTimeout(() => {
                            setFrontCard((i + 1) % 4);
                            setFlyingCard(null);
                            setDragX(null);
                          }, 420);
                        } else {
                          setDragX(null);
                        }
                      }}
                      onPointerCancel={() => { dragRef.current = null; setDragX(null); setCardPointerDown(false); setAutoRotateReset((v) => v + 1); }}
                      onClick={() => {
                        setAutoRotateReset((v) => v + 1);
                        if (Date.now() - suppressClickRef.current < 350) return;
                        if (depth !== 0) { playCardSwipeSound(1, 0.55); setFrontCard(i); return; }
                        if (!enabled) { addToast(isBn ? 'এই সেকশনটি অ্যাডমিন বন্ধ রেখেছেন' : 'This section has been disabled by Admin', 'error'); return; }
                        goSection(card.id);
                      }}
                      aria-label={depth === 0
                        ? (isBn ? `${card.eyebrow} সেকশনে যান` : `Open ${card.eyebrow}`)
                        : (isBn ? `${card.eyebrow} কার্ড সামনে আনুন` : `Bring ${card.eyebrow} card to front`)}
                      className={`absolute left-0 top-[52px] w-[min(330px,86%)] h-[214px] text-left rounded-[24px] p-5 overflow-hidden text-white select-none ${depth === 0 ? 'cursor-grab active:cursor-grabbing touch-none' : 'cursor-pointer'} ${enabled ? '' : 'saturate-50'} ${depth === 0 && !enabled ? 'opacity-80' : ''}`}
                      style={{
                        background: card.bg,
                        transform: dragTransform ?? (poses[depth] + lift),
                        zIndex: isFlying ? 50 : 40 - depth * 10,
                        opacity: isFlying ? 0 : depth === 3 ? 0.94 : 1,
                        transition: isDragging ? 'none' : 'transform 720ms cubic-bezier(0.22,1.25,0.36,1), opacity 420ms ease, box-shadow 500ms ease',
                        boxShadow: `0 ${26 - depth * 4}px ${44 - depth * 6}px -16px rgba(0,0,0,0.55), 0 10px 28px -10px ${card.glow}, inset 0 1px 0 rgba(255,255,255,0.35)`,
                        willChange: 'transform'
                      }}
                    >
                      <span aria-hidden="true" className="pointer-events-none absolute inset-0" style={{ background: 'linear-gradient(115deg, transparent 30%, rgba(255,255,255,0.20) 46%, rgba(255,255,255,0.05) 54%, transparent 70%)' }} />
                      <svg aria-hidden="true" className="pointer-events-none absolute -right-14 -bottom-20 w-64 h-64 opacity-[0.16]" viewBox="0 0 200 200" fill="none" stroke="#fff">
                        {[18,34,50,66,82,98].map((r) => <circle key={r} cx="100" cy="100" r={r} strokeWidth="1" />)}
                      </svg>
                      <span className="relative flex items-start justify-between">
                        <span>
                          <span className="block text-[10px] font-extrabold uppercase tracking-[0.22em] text-white/75">{card.eyebrow}</span>
                          <span style={fontTitle} className="mt-1 block text-base font-bold leading-5">{card.title}</span>
                        </span>
                        <span className="w-10 h-10 rounded-full bg-white/15 border border-white/35 flex items-center justify-center" aria-hidden="true">
                          {enabled ? <Icon className="w-5 h-5" /> : <Lock className="w-4 h-4" />}
                        </span>
                      </span>
                      <span className="relative mt-4 flex items-center justify-between">
                        <svg width="38" height="28" viewBox="0 0 38 28" aria-hidden="true">
                          <rect x="1" y="1" width="36" height="26" rx="5" fill="rgba(245,214,123,0.28)" stroke="#F5D67B" strokeWidth="1.6" />
                          <rect x="12" y="8" width="14" height="12" rx="3" fill="rgba(245,214,123,0.22)" stroke="#F5D67B" strokeWidth="1.1" />
                          <path d="M1 10h11M1 18h11M26 10h11M26 18h11" stroke="#F5D67B" strokeWidth="1.2" fill="none" />
                        </svg>
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.85)" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
                          <path d="M6 9a5 5 0 0 1 0 6M9.5 6.5a9 9 0 0 1 0 11M13 4a13 13 0 0 1 0 16" />
                        </svg>
                      </span>
                      <span className="relative mt-3 block font-mono text-[15px] font-semibold tracking-[0.18em] tabular-nums [text-shadow:0_1px_0_rgba(0,0,0,0.45)]">
                        ••••&nbsp;&nbsp;••••&nbsp;&nbsp;••••&nbsp;&nbsp;{card.number}
                      </span>
                      {card.id === 'profile' ? (
                        <span className="relative mt-3 flex items-center gap-2.5 rounded-2xl bg-white/12 border border-white/25 backdrop-blur-sm px-3 py-2">
                          <span className="w-10 h-10 rounded-full bg-white/15 border border-white/35 flex items-center justify-center shrink-0" aria-hidden="true">
                            <CircleUserRound className="w-6 h-6 text-[#F5D67B]" />
                          </span>
                          <span className="min-w-0 flex-1 text-[11px] leading-4">
                            <span className="flex items-center gap-1.5 font-bold text-[13px] truncate">
                              <span className="truncate">{currentUser.fullName}</span>
                              <span className="inline-flex items-center gap-1 rounded-full bg-cyan-300/20 border border-cyan-200/40 px-1.5 py-px text-[9px] font-extrabold uppercase tracking-wide shrink-0">
                                <span className="w-1.5 h-1.5 rounded-full bg-cyan-300" aria-hidden="true" />
                                {currentUser.status === 'ACTIVE' ? (isBn ? 'চালু' : 'Active') : currentUser.status}
                              </span>
                            </span>
                            <span className="block text-white/85 font-semibold truncate">{currentUser.outletName}{currentUser.outletCode ? ` • ${currentUser.outletCode}` : ''}{currentUser.employeeId ? ` • ${currentUser.employeeId}` : ''}</span>
                            <span className="block text-white/75 font-semibold truncate">{currentUser.designation || ''}{currentUser.phone ? ` • ${currentUser.phone}` : ''}</span>
                          </span>
                          <span className="text-right shrink-0 text-[10px]">
                            <span className="block uppercase tracking-widest text-white/65 font-bold">{card.rightLabel}</span>
                            <span className="block font-mono font-bold text-[13px] tabular-nums">{card.rightValue}</span>
                          </span>
                        </span>
                      ) : (
                      <span className="relative mt-3 flex items-end justify-between text-[11px]">
                        <span className="min-w-0">
                          <span className="block uppercase tracking-widest text-white/65 font-bold">{card.holderLabel}</span>
                          <span className="block font-bold text-sm truncate">{card.holder}</span>
                          <span className="block text-white/75 font-semibold truncate">{card.sub}</span>
                        </span>
                        <span className="text-right shrink-0 pl-3">
                          <span className="block uppercase tracking-widest text-white/65 font-bold">{card.rightLabel}</span>
                          <span className="block font-mono font-bold text-sm tabular-nums">{card.rightValue}</span>
                        </span>
                      </span>
                      )}
                    </button>
                  );
                })}
              </div>
              <div className="mt-1 flex items-center justify-center gap-2">
                {[0,1,2,3].map((i) => (
                  <button key={i} type="button" aria-label={`${i + 1}`} onClick={() => { if (i !== frontCard) playCardSwipeSound(1, 0.55); setFrontCard(i); setAutoRotateReset((v) => v + 1); }}
                    className={`rounded-full transition-all duration-500 cursor-pointer ${frontCard === i ? 'w-6 h-2 bg-[#2DD4BF]' : 'w-2 h-2 bg-white/35 hover:bg-white/60'}`} />
                ))}
                <span className="ml-2 text-[11px] font-semibold text-teal-100/75">{isBn ? 'কার্ড টেনে সরান' : 'Drag a card'}</span>
              </div>
            </div>
          </div>

          {/* Controls bar (search / filter / refresh / period / actions) */}
          <div className="mt-6 flex flex-wrap items-center gap-2 relative" ref={searchContainerRef}>
            <div className="relative">
              {isSearchOpen ? (
                <div className="flex items-center rounded-full pl-3.5 pr-2 py-2 bg-white text-[#0B3B39] shadow-lg transition-all">
                  <Search className="w-4 h-4 text-[#0F766E] mr-2 shrink-0" aria-hidden="true" />
                  <input
                    type="text"
                    autoFocus
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder={isBn ? 'নাম, একাউন্ট নং, মোবাইল, CCH খুঁজুন...' : 'Search Name, A/C, Phone, CCH...'}
                    className="text-xs bg-transparent focus:outline-none w-44 sm:w-60 font-semibold placeholder:text-slate-400"
                  />
                  <button onClick={() => { setIsSearchOpen(false); setSearchTerm(''); }} aria-label={isBn ? 'অনুসন্ধান বন্ধ করুন' : 'Close search'} className="text-slate-400 hover:text-slate-600 p-0.5 cursor-pointer">
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => setIsSearchOpen(true)}
                  className={`h-10 rounded-full border flex items-center gap-2 px-4 text-xs font-bold backdrop-blur-md cursor-pointer transition-all ${
                    searchTerm ? 'bg-[#2DD4BF] text-[#062B29] border-[#2DD4BF]' : 'bg-white/10 hover:bg-white/20 border-white/20 text-white'
                  }`}
                  title={isBn ? 'ইউজার ডাটা খুঁজুন (নাম, মোবাইল, একাউন্ট নং)' : 'Search all records'}
                >
                  <Search className="w-4 h-4" aria-hidden="true" />
                  <span className="hidden sm:inline">{isBn ? 'খুঁজুন' : 'Search'}</span>
                </button>
              )}

              {isSearchOpen && query && (
                <div className={`absolute left-0 top-12 z-50 w-80 sm:w-96 rounded-3xl border shadow-2xl overflow-hidden ${isDark ? 'bg-[#062B29] border-teal-800/60 text-white' : 'bg-[#FFFEFA] border-[#0B3B39]/10 text-[#0B3B39]'}`}>
                  <div className={`p-3 border-b flex items-center justify-between text-xs font-bold ${isDark ? 'border-teal-800/50 bg-[#0E3A37]/60' : 'border-[#0B3B39]/10 bg-[#F4FAF8]'}`}>
                    <span>{isBn ? 'অনুসন্ধান ফলাফল' : 'Search Results'} ({searchResults.total})</span>
                    <span className="text-[10px] text-slate-400 font-mono">&quot;{searchTerm}&quot;</span>
                  </div>
                  <div className="max-h-72 overflow-y-auto p-1.5 text-xs">
                    {searchResults.total === 0 ? (
                      <div className="p-6 text-center text-slate-400">{isBn ? 'কোন তথ্য পাওয়া যায়নি।' : 'No matching records found across user data.'}</div>
                    ) : (
                      <>
                        {searchResults.cheques.map((c) => (
                          <div key={`res-c-${c.id}`} onClick={() => { goSection('cheque_cards'); setIsSearchOpen(false); }} className="p-2.5 hover:bg-teal-500/10 rounded-2xl cursor-pointer flex items-center justify-between gap-2">
                            <div className="min-w-0">
                              <div className="font-bold truncate flex items-center gap-1.5"><BookOpen className="w-3.5 h-3.5 text-teal-500 shrink-0" aria-hidden="true" /><span className="truncate">{c.accountTitle}</span></div>
                              <div className="text-[10px] text-slate-400 font-mono tabular-nums">{isBn ? 'অ্যাকাউন্ট:' : 'A/C:'} {c.accountNumber} • {c.leafCount} {isBn ? 'পাতা' : 'Leaves'}</div>
                            </div>
                            <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-teal-500/15 text-teal-700 dark:text-teal-300 shrink-0">{bnStatus(c.status)}</span>
                          </div>
                        ))}
                        {searchResults.cards.map((d) => (
                          <div key={`res-d-${d.id}`} onClick={() => { goSection('cheque_cards'); setIsSearchOpen(false); }} className="p-2.5 hover:bg-teal-400/10 rounded-2xl cursor-pointer flex items-center justify-between gap-2">
                            <div className="min-w-0">
                              <div className="font-bold truncate flex items-center gap-1.5"><CreditCard className="w-3.5 h-3.5 text-teal-500 shrink-0" aria-hidden="true" /><span className="truncate">{d.cardName}</span></div>
                              <div className="text-[10px] text-slate-400 font-mono tabular-nums">{isBn ? 'অ্যাকাউন্ট:' : 'A/C:'} {d.accountNumber} • {d.cardType || (isBn ? 'রেগুলার ডেবিট' : 'Regular Debit')}</div>
                            </div>
                            <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-[#2DD4BF]/15 text-[#0D9488] dark:text-[#5EEAD4] shrink-0">{bnStatus(d.status)}</span>
                          </div>
                        ))}
                        {searchResults.loans.map((l) => (
                          <div key={`res-l-${l.id}`} onClick={() => { goSection('loan_accounts'); setIsSearchOpen(false); }} className="p-2.5 hover:bg-teal-700/10 rounded-2xl cursor-pointer flex items-center justify-between gap-2">
                            <div className="min-w-0">
                              <div className="font-bold truncate flex items-center gap-1.5"><Banknote className="w-3.5 h-3.5 text-teal-600 shrink-0" aria-hidden="true" /><span className="truncate">{l.accountTitle}</span></div>
                              <div className="text-[10px] text-slate-400 font-mono tabular-nums">{isBn ? 'লোন:' : 'Loan:'} {l.loanAccountNumber} • {fmtMoney(l.loanAmount)}</div>
                            </div>
                            <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-[#0B3B39]/10 dark:bg-teal-400/15 text-[#0E4A45] dark:text-teal-200 shrink-0">{bnStatus(l.loanStatus)}</span>
                          </div>
                        ))}
                        {searchResults.submissions.map((s) => (
                          <div key={`res-s-${s.id}`} onClick={() => { setActiveSlip(s); setIsSearchOpen(false); }} className="p-2.5 hover:bg-[#5E9C94]/10 rounded-2xl cursor-pointer flex items-center justify-between gap-2">
                            <div className="min-w-0">
                              <div className="font-bold truncate flex items-center gap-1.5"><FileText className="w-3.5 h-3.5 text-[#5E9C94] shrink-0" aria-hidden="true" /><span className="truncate">{s.customerName}</span></div>
                              <div className="text-[10px] text-slate-400 font-mono">{isBn ? 'ট্র্যাক:' : 'Track:'} {s.trackingNo} • {bnCategory(s.serviceCategory)}</div>
                            </div>
                            <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-[#5E9C94]/15 text-[#38665F] dark:text-[#99C9C2] shrink-0">{isBn ? 'স্লিপ দেখুন' : 'View Slip'}</span>
                          </div>
                        ))}
                      </>
                    )}
                  </div>
                </div>
              )}
            </div>

            <button
              id="dashboard-filter-scope-btn"
              onClick={() => setIsFilterModalOpen(true)}
              className={`relative h-10 w-10 rounded-full border flex items-center justify-center backdrop-blur-md cursor-pointer transition-all ${
                hasActiveCustomFilters ? 'bg-[#2DD4BF] text-[#062B29] border-[#2DD4BF]' : 'bg-white/10 hover:bg-white/20 border-white/20 text-white'
              }`}
              title={isBn ? 'আউটলেট ফিল্টার ও স্কোপ সেটিংস' : 'Filter records & station scope'}
              aria-label={isBn ? 'ফিল্টার খুলুন' : 'Open filters'}
            >
              <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
              {hasActiveCustomFilters && <span className="w-2 h-2 rounded-full bg-[#062B29] absolute top-1.5 right-1.5" aria-hidden="true" />}
            </button>

            <button
              id="dashboard-refresh-btn"
              onClick={handleManualRefresh}
              className="h-10 w-10 rounded-full border bg-white/10 hover:bg-white/20 border-white/20 text-white flex items-center justify-center backdrop-blur-md cursor-pointer transition-all"
              title={isBn ? 'ড্যাশবোর্ড রিফ্রেশ করুন' : 'Refresh Dashboard'}
              aria-label={isBn ? 'রিফ্রেশ করুন' : 'Refresh'}
            >
              <RotateCcw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} aria-hidden="true" />
            </button>

            <button
              onClick={() => {
                if (dateRange === 'ALL') setDateRange('TODAY');
                else if (dateRange === 'TODAY') setDateRange('WEEK');
                else if (dateRange === 'WEEK') setDateRange('MONTH');
                else setDateRange('ALL');
              }}
              className={`flex items-center gap-2 h-10 px-4 rounded-full border text-xs font-bold backdrop-blur-md cursor-pointer transition-all ${
                dateRange !== 'ALL' ? 'bg-[#2DD4BF] text-[#062B29] border-[#2DD4BF]' : 'bg-white/10 hover:bg-white/20 border-white/20 text-white'
              }`}
              title={isBn ? 'সময়কাল বদলাতে ক্লিক করুন' : 'Click to cycle timeframe'}
            >
              <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
              <span>
                {dateRange === 'ALL' ? (isBn ? 'সকল সময়' : 'All Time')
                  : dateRange === 'TODAY' ? (isBn ? 'আজকের ডাটা' : 'Today')
                  : dateRange === 'WEEK' ? (isBn ? 'গত ৭ দিন' : 'Last 7 Days')
                  : (isBn ? 'চলতি মাস' : 'This Month')}
              </span>
              <ChevronDown className="w-3 h-3 opacity-70" aria-hidden="true" />
            </button>

            <div className="flex-1" />

            <button
              onClick={() => { setIsReportClosing(false); setIsReportOpen(true); }}
              className="flex items-center gap-1.5 h-10 px-4 rounded-full border border-white/25 bg-white/10 hover:bg-white/20 backdrop-blur-md text-xs font-bold cursor-pointer transition-all"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{langText.createReport}</span>
            </button>
            <button
              id="dashboard-add-entry-btn"
              onClick={() => openAddEntryModal('CHOICE')}
              className="flex items-center gap-1.5 h-10 px-5 rounded-full bg-[#FFFEFA] hover:bg-[#CCFBF1] text-[#0B3B39] text-xs font-extrabold shadow-lg cursor-pointer transition-all"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>{langText.addEntry}</span>
            </button>
          </div>
        </div>
      </section>

      {/* ============ 2. CHARTS ROW ============ */}
      <section data-font-area="dashboard-charts" aria-label={isBn ? 'বিশ্লেষণ চার্ট' : 'Analytics charts'} className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Activity area chart */}
        <div style={{ animationDelay: '120ms' }} className={`animate-dashboard-card lg:col-span-5 flex h-full flex-col rounded-3xl border p-5 sm:p-6 ${cardBase} ${chartCardHover}`}>
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-slate-400">{isBn ? 'কার্যক্রম প্রবাহ' : 'Operational Activity Flow'}</div>
              <div className="mt-1 flex items-baseline gap-2">
                <span style={fontTitle} className="text-2xl font-bold tabular-nums">{grandTotal}</span>
                <span className="text-xs font-semibold text-slate-400">{isBn ? 'মোট ফাইল ও আইটেম' : 'total items'}</span>
                <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-extrabold tabular-nums ${trendPct >= 0 ? 'bg-teal-500/12 text-[#0F766E] dark:text-[#2DD4BF]' : 'bg-red-500/10 text-red-600 dark:text-red-300'}`}>
                  <TrendingUp className={`w-3 h-3 ${trendPct < 0 ? 'rotate-180' : ''}`} aria-hidden="true" />{trendPct >= 0 ? '+' : ''}{trendPct}%
                </span>
              </div>
            </div>
            <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold tabular-nums ${isDark ? 'bg-[#0E3A37] text-teal-50' : 'bg-[#EEF7F2] text-[#0E4A45]'}`}>
              {outlets.length} {langText.wallets}
            </span>
          </div>
          <div className="relative mt-2 flex flex-1 flex-col justify-center" onMouseLeave={() => setHoverGraphPoint(null)}>
            {/* Peak sanction label, anchored above the peak bar */}
            <div className="relative h-7" aria-hidden="true">
              <div style={{ left: `${((peakMonthIdx + 0.5) / Math.max(1, monthlyActivity.length)) * 100}%` }}
                className="animate-peak-badge absolute top-0 -translate-x-1/2 whitespace-nowrap px-2.5 py-0.5 rounded-full text-[10px] font-extrabold text-[#FEF3C7] shadow-md shadow-amber-900/25 tabular-nums pointer-events-none">
                <span className="absolute inset-0 rounded-full" style={{ background: 'linear-gradient(90deg,#92400E,#D97706)' }} aria-hidden="true" />
                <span className="relative">{isBn ? 'সর্বোচ্চ অনুমোদন:' : 'Peak Sanction:'} {fmtMoney(peakLoanAmount)}</span>
              </div>
            </div>
            {/* Modern rounded column chart */}
            <div role="img" className="relative"
              aria-label={isBn ? `মাসিক কার্যক্রম: ${monthlyActivity.map((m) => `${m.label} ${m.count}টি`).join(', ')}` : `Monthly activity: ${monthlyActivity.map((m) => `${m.label} ${m.count}`).join(', ')}`}>
              {/* subtle grid lines behind the bars */}
              <div aria-hidden="true" className="pointer-events-none absolute inset-x-1 bottom-[30px] h-[152px]">
                {[0, 33.333, 66.666, 100].map((pct) => (
                  <div key={pct} style={{ bottom: `${pct}%` }}
                    className={`absolute inset-x-0 border-t border-dashed ${pct === 0 ? (isDark ? 'border-teal-700/70' : 'border-[#0F766E]/30') : (isDark ? 'border-teal-800/50' : 'border-[#0B3B39]/10')}`} />
                ))}
              </div>
              <div className="relative flex items-end justify-between gap-2 sm:gap-4 px-1">
                {monthlyActivity.map((m, i) => {
                  const isPeak = i === peakMonthIdx;
                  const isHover = i === hoverGraphPoint;
                  const barPct = Math.max(7, Math.round((m.val / maxMonthlyVal) * 100));
                  return (
                    <div key={m.monthKey}
                      className="group relative flex flex-1 flex-col items-center justify-end cursor-pointer"
                      onMouseEnter={() => setHoverGraphPoint(i)} onClick={() => setHoverGraphPoint(i)}
                      title={`${m.label}: ${m.count}`}>
                      {/* value label / hover tooltip above the bar */}
                      <span style={{ animationDelay: `${0.35 + i * 0.12}s` }}
                        className={`animate-bar-value relative z-10 mb-1.5 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-extrabold tabular-nums transition-all duration-200 ${isPeak
                          ? 'bg-gradient-to-r from-amber-500 to-amber-600 text-white shadow-md shadow-amber-600/30'
                          : isHover
                            ? 'bg-[#0B3B39] text-[#99F6E4] shadow-md shadow-teal-900/25 dark:bg-[#0F766E] dark:text-white'
                            : isDark ? 'text-teal-100/80' : 'text-[#0E4A45]/80'}`}>
                        {isHover ? `${m.label} · ${m.count} ${isBn ? 'টি' : 'items'}` : m.count}
                      </span>
                      {/* bar track + gradient bar */}
                      <span className="relative flex h-[152px] w-full max-w-[52px] items-end justify-center">
                        <span aria-hidden="true" className={`absolute inset-0 rounded-t-2xl rounded-b-lg ${isDark ? 'bg-teal-400/[0.07]' : 'bg-[#0F766E]/[0.07]'}`} />
                        <span style={{
                            height: `${barPct}%`, minHeight: '10px', animationDelay: `${0.15 + i * 0.12}s`,
                            background: isPeak
                              ? 'linear-gradient(180deg,#FBBF24 0%,#F59E0B 55%,#D97706 100%)'
                              : isDark
                                ? 'linear-gradient(180deg,#2DD4BF 0%,#14B8A6 55%,#0F766E 100%)'
                                : 'linear-gradient(180deg,#2DD4BF 0%,#0F766E 60%,#0B5E52 100%)'
                          }}
                          className={`animate-bar-grow relative w-full overflow-hidden rounded-t-2xl rounded-b-lg transition-all duration-300 group-hover:brightness-110 ${isPeak
                            ? 'shadow-[0_12px_24px_-10px_rgba(217,119,6,0.65)] ring-1 ring-amber-300/70'
                            : 'shadow-[0_12px_24px_-12px_rgba(15,118,110,0.55)]'}`}>
                          <span aria-hidden="true" className="absolute inset-y-0 left-[14%] w-[26%] rounded-full bg-white/25 blur-[2px]" />
                          <span aria-hidden="true" className="absolute inset-x-0 top-0 h-3 bg-gradient-to-b from-white/35 to-transparent" />
                        </span>
                      </span>
                      {/* month label */}
                      <span className={`mt-2 rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums transition-colors ${isPeak
                        ? (isDark ? 'bg-amber-400/15 text-amber-200' : 'bg-amber-100 text-amber-800')
                        : isHover
                          ? (isDark ? 'text-[#2DD4BF]' : 'text-[#0F766E]')
                          : 'text-slate-400'}`}>
                        {m.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
          <div className={`mt-auto grid grid-cols-3 border-t pt-3 text-center ${isDark ? 'border-white/10' : 'border-[#0B3B39]/10'}`}>
            <div><span className="block text-sm font-extrabold tabular-nums">{thisMonthCount}</span><span className="text-[9px] font-extrabold uppercase tracking-wider text-slate-400">{isBn ? 'এই মাসে' : 'This Month'}</span></div>
            <div><span className="block text-sm font-extrabold tabular-nums">{lastMonthCount}</span><span className="text-[9px] font-extrabold uppercase tracking-wider text-slate-400">{isBn ? 'গত মাসে' : 'Last Month'}</span></div>
            <div><span className="block text-sm font-extrabold tabular-nums">{monthlyActivity[peakMonthIdx]?.count ?? 0}</span><span className="text-[9px] font-extrabold uppercase tracking-wider text-slate-400">{isBn ? 'সর্বোচ্চ মাস' : 'Peak Month'}</span></div>
          </div>
        </div>

        {/* Weekly flow bars (click to filter table) */}
        <div style={{ animationDelay: '180ms' }} className={`animate-dashboard-card lg:col-span-4 flex h-full flex-col overflow-hidden rounded-3xl border p-5 sm:p-6 ${cardBase} ${chartCardHover}`}>
          <div className="relative z-20 flex items-start justify-between">
            <div>
              <div className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-slate-400">{isBn ? 'সাপ্তাহিক প্রবাহ' : 'Weekly Flow'}</div>
              <div className="mt-1 flex items-baseline gap-2">
                <span style={fontTitle} className="text-2xl font-bold tabular-nums">{displayedWeeklyCount}</span>
                <span className="text-xs font-semibold text-slate-400">
                  {selectedWeekday !== null
                    ? (isBn ? `${weekdaysList[selectedWeekday].bnName}বার` : weekdaysList[selectedWeekday].name)
                    : (isBn ? 'সব দিন' : 'all days')} • {displayedWeeklyInStock} {isBn ? 'ইন-স্টক' : 'in-stock'}
                </span>
              </div>
            </div>
            {selectedWeekday !== null && (
              <button onClick={() => setSelectedWeekday(null)} className="text-[11px] font-extrabold text-[#0F766E] dark:text-[#2DD4BF] underline cursor-pointer">
                {isBn ? 'রিসেট' : 'Reset'}
              </button>
            )}
          </div>
          {/* Reference-style indigo mountain area chart */}
          <div className="relative mt-2 flex flex-1 flex-col" onMouseLeave={() => setHoverWeekday(null)}>
            <div className="relative min-h-[198px] flex-1" style={{ containerType: 'inline-size' }}>
              <svg viewBox="0 0 320 168" preserveAspectRatio="none" className="absolute inset-0 z-[2] block h-full w-full" role="img"
                aria-label={isBn ? 'সাপ্তাহিক প্রবাহ গ্রাফ' : 'Weekly flow graph'}>
                <defs>
                  <linearGradient id="weekly-area-grad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#4338CA" stopOpacity="0.95" />
                    <stop offset="38%" stopColor="#6366F1" stopOpacity="0.82" />
                    <stop offset="72%" stopColor="#A5B4FC" stopOpacity="0.38" />
                    <stop offset="100%" stopColor={isDark ? '#0C2F2D' : '#FFFFFF'} stopOpacity="0" />
                  </linearGradient>
                  <filter id="weekly-glow" x="-20%" y="-20%" width="140%" height="140%">
                    <feGaussianBlur stdDeviation="5" result="blur" />
                    <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
                  </filter>
                </defs>
                {/* faint vertical guide lines per day */}
                {weeklyPoints.map((pt, i) => (
                  <line key={`guide-${i}`} x1={pt.x} y1={pt.y + 4} x2={pt.x} y2={156}
                    stroke={isDark ? 'rgba(165,180,252,0.35)' : 'rgba(67,56,202,0.22)'} strokeWidth="1" />
                ))}
                {/* filled mountain area, fading to transparent at the bottom */}
                <path d={weeklyAreaPath} fill="url(#weekly-area-grad)" className="animate-weekly-area" />
                {/* white sparkle dots inside the area */}
                {weeklySparkles.map((d, i) => (
                  <circle key={`spark-${i}`} cx={d.cx} cy={d.cy} r={d.r} fill="#FFFFFF" opacity={d.o} className="animate-weekly-area" />
                ))}
                {/* dark blue outline with draw-in animation */}
                <path d={weeklyLinePath} fill="none" stroke="#1E1BCE" strokeWidth="2.6"
                  strokeLinecap="round" strokeLinejoin="round" pathLength={100}
                  className="animate-weekly-line" filter="url(#weekly-glow)" />
                {/* trend arrow head at the top-right end of the line */}
                <g stroke="#1E1BCE" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" fill="none" className="animate-weekly-area">
                  <path d={`M ${weeklyPoints[6].x} ${weeklyPoints[6].y} L ${weeklyPoints[6].x + 13} ${Math.max(18, weeklyPoints[6].y - 15)}`} />
                  <path d={`M ${weeklyPoints[6].x + 2} ${Math.max(18, weeklyPoints[6].y - 15)} L ${weeklyPoints[6].x + 13} ${Math.max(18, weeklyPoints[6].y - 15)} L ${weeklyPoints[6].x + 13} ${Math.max(18, weeklyPoints[6].y - 15) + 11}`} />
                </g>
                {/* circular marker on the active (peak / hovered / selected) day */}
                <circle cx={weeklyActivePoint.x} cy={weeklyActivePoint.y} r="11" fill="rgba(99,102,241,0.28)" className="animate-graph-halo" style={{ transformBox: 'fill-box', transformOrigin: 'center' }} />
                <circle cx={weeklyActivePoint.x} cy={weeklyActivePoint.y} r="6" fill="#FFFFFF" stroke="#1E1BCE" strokeWidth="3" />
              </svg>
              {/* blue speech-bubble value tooltip */}
              {/* Centered exactly above the point: the pop animation already
                  translates -50% on X, so no Tailwind -translate-x-1/2 here
                  (Tailwind v4's separate `translate` property would stack
                  with the animation transform and shift the bubble left).
                  Inline transform keeps it centered under reduced-motion.
                  At the extreme edges the bubble clamps minimally and the
                  tail offsets by the clamp amount so it still points
                  exactly at the graph point (cqw = chart container width). */}
              <div key={weeklyActiveIdx} aria-hidden="true"
                className="animate-weekly-bubble pointer-events-none absolute z-10"
                style={{
                  left: `clamp(46px, ${(weeklyActivePoint.x / 320) * 100}cqw, calc(100cqw - 46px))`,
                  top: `calc(${(weeklyActivePoint.y / 168) * 100}% - 46px)`,
                  transform: 'translateX(-50%)',
                  filter: 'drop-shadow(0 10px 18px rgba(67,56,202,0.45))',
                }}>
                <span className="relative block whitespace-nowrap rounded-full bg-gradient-to-b from-[#818CF8] to-[#4F46E5] px-3.5 py-1.5 text-[13px] font-extrabold tabular-nums text-white">
                  {weeklyActivePoint.count} {isBn ? 'টি' : 'items'}
                  <span className="absolute top-full h-2.5 w-2.5 -translate-x-1/2 -translate-y-[5px] rotate-45 bg-[#4F46E5]"
                    style={{ left: `calc(50% + ${(weeklyActivePoint.x / 320) * 100}cqw - clamp(46px, ${(weeklyActivePoint.x / 320) * 100}cqw, calc(100cqw - 46px)))` }} />
                </span>
              </div>
              {/* invisible day columns: hover shows bubble, click filters */}
              <div className="absolute inset-0 z-20 grid grid-cols-7" role="group" aria-label={isBn ? 'দিন ভিত্তিক ফিল্টার' : 'Day of week filter'}>
                {weekdaysList.map((day) => {
                  const count = weekdayStats.counts[day.idx];
                  const isSelected = selectedWeekday === day.idx;
                  return (
                    <button key={day.name} type="button"
                      onMouseEnter={() => setHoverWeekday(day.idx)}
                      onFocus={() => setHoverWeekday(day.idx)}
                      onBlur={() => setHoverWeekday(null)}
                      onClick={() => setSelectedWeekday(isSelected ? null : day.idx)}
                      aria-pressed={isSelected}
                      aria-label={isBn ? `${day.bnName}বার: ${count}টি রেকর্ড` : `${day.name}: ${count} records`}
                      title={isBn ? `${day.bnName}বার: ${count}টি (ফিল্টার করতে ক্লিক করুন)` : `${day.name}: ${count} records (click to filter)`}
                      className="h-full w-full cursor-pointer rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-indigo-400" />
                  );
                })}
              </div>
            </div>
            {/* day labels */}
            <div className="grid grid-cols-7">
              {weekdaysList.map((day) => (
                <span key={day.name}
                  className={`text-center text-[11px] font-bold transition-colors ${day.idx === weeklyActiveIdx
                    ? 'text-[#4338CA] dark:text-[#A5B4FC]'
                    : selectedWeekday === day.idx ? (isDark ? 'text-white' : 'text-[#0B3B39]') : 'text-slate-400'}`}>
                  {isBn ? day.bnName : day.name}
                </span>
              ))}
            </div>
          </div>
          <p className="mt-2 text-[11px] font-semibold text-slate-400">
            {isBn ? 'দিনে ক্লিক করলে সেই দিনের হিসাব দেখাবে।' : 'Click a day to see that day\'s figures.'}
          </p>
          <div className={`mt-auto grid grid-cols-3 border-t pt-3 text-center ${isDark ? 'border-white/10' : 'border-[#0B3B39]/10'}`}>
            <div><span className="block text-sm font-extrabold tabular-nums">{weekdayStats.counts[weeklyPeakIdx]}</span><span className="text-[9px] font-extrabold uppercase tracking-wider text-slate-400">{isBn ? 'সর্বোচ্চ দিন' : 'Peak Day'}</span></div>
            <div><span className="block text-sm font-extrabold tabular-nums">{Math.round(weekdayStats.counts.reduce((a, b) => a + b, 0) / 7)}</span><span className="text-[9px] font-extrabold uppercase tracking-wider text-slate-400">{isBn ? 'দৈনিক গড়' : 'Daily Avg'}</span></div>
            <div><span className="block text-sm font-extrabold tabular-nums">{displayedWeeklyInStock}</span><span className="text-[9px] font-extrabold uppercase tracking-wider text-slate-400">{isBn ? 'ইন-স্টক' : 'In-Stock'}</span></div>
          </div>
        </div>

        {/* Category donut — exact reference style: clean white card, one
            thick neumorphic ring, bright green arc from the top clockwise
            for the largest category, huge bold % in the centre. */}
        <div style={{
            animationDelay: '240ms',
            background: isDark ? '#101820' : '#FFFFFF',
            borderColor: isDark ? 'rgba(255,255,255,0.08)' : '#F1F1F1',
            boxShadow: isDark ? '0 20px 45px rgba(0,0,0,0.45)' : '0 20px 45px rgba(0,0,0,0.07)',
            fontFamily: "'Manrope', 'Hind Siliguri', -apple-system, 'Segoe UI', sans-serif",
          }}
          className={`dashboard-category-card animate-dashboard-card lg:col-span-3 flex h-full flex-col rounded-[28px] border p-5 sm:p-6 ${chartCardHover} ${isDark ? 'text-white' : 'text-[#111111]'}`}>
          <div className="flex items-center justify-between">
            <div className={`text-[17px] font-extrabold tracking-[-0.02em] ${isDark ? 'text-white' : 'text-[#111111]'}`}>{langText.contractType}</div>
            <button onClick={() => setIsFilterModalOpen(true)} aria-label={isBn ? 'ক্যাটাগরি ফিল্টার খুলুন' : 'Open category filter'} className="text-slate-300 hover:text-slate-500 cursor-pointer p-1">
              <MoreVertical className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
          <div className="mt-3 flex flex-1 flex-col items-center justify-center">
            <div className="relative h-[212px] w-[212px] shrink-0">
              <svg role="img" className="relative h-[212px] w-[212px]" viewBox="0 0 200 200"
                aria-label={isBn ? `চেক বই ${chequePct}%, ডেবিট কার্ড ${cardPct}%, লোন ${loanPct}%` : `Cheques ${chequePct}%, Cards ${cardPct}%, Loans ${loanPct}%`}>
                <defs>
                  {/* bright green arc gradient, fading at the arc's end */}
                  <linearGradient id="cat-arc" gradientUnits="userSpaceOnUse" x1="100" y1="22" x2={donutArcEndX} y2={donutArcEndY}>
                    <stop offset="0%" stopColor="#2BEA8B" />
                    <stop offset="45%" stopColor="#12DC76" />
                    <stop offset="82%" stopColor="#00C95C" />
                    <stop offset="100%" stopColor="#A9EFC4" />
                  </linearGradient>
                  <linearGradient id="cat-track" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor={isDark ? '#232B33' : '#EDEDED'} />
                    <stop offset="45%" stopColor={isDark ? '#1A2129' : '#F7F7F7'} />
                    <stop offset="100%" stopColor={isDark ? '#141A21' : '#FFFFFF'} />
                  </linearGradient>
                  {/* neumorphic inset shadow for the track (soft, like the image) */}
                  <filter id="cat-track-inset" x="-30%" y="-30%" width="160%" height="160%">
                    <feOffset dx="-3" dy="5" />
                    <feGaussianBlur stdDeviation="6" result="offset-blur" />
                    <feComposite operator="out" in="SourceGraphic" in2="offset-blur" result="inverse" />
                    <feFlood floodColor="#000000" floodOpacity={isDark ? '0.55' : '0.20'} result="color" />
                    <feComposite operator="in" in="color" in2="inverse" result="shadow" />
                    <feComposite operator="over" in="shadow" in2="SourceGraphic" />
                  </filter>
                  {/* clip the arc strictly to the ring band so no colour
                      can bleed/spread outside the circle */}
                  <clipPath id="cat-ring-clip">
                    <path clipRule="evenodd" d="M100,5 a95,95 0 1,0 0.001,0 M100,39 a61,61 0 1,1 -0.001,0" />
                  </clipPath>
                </defs>
                {/* light grey/white glass track with soft inner shadow */}
                <circle cx="100" cy="100" r="78" fill="none" stroke="url(#cat-track)" strokeWidth="34" filter="url(#cat-track-inset)" />
                {/* small grey dots around inside the track (under the arc) */}
                {Array.from({ length: 12 }).map((_, i) => {
                  const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
                  return <circle key={i} cx={100 + 78 * Math.cos(a)} cy={100 + 78 * Math.sin(a)} r="1.7"
                    fill={isDark ? 'rgba(255,255,255,0.28)' : 'rgba(0,0,0,0.20)'} aria-hidden="true" />;
                })}
                {/* bright green arc: top, clockwise, largest category share */}
                {largestCategoryPct > 0 && (
                  <circle cx="100" cy="100" r="78" pathLength={100} fill="none" stroke="url(#cat-arc)" strokeWidth="34"
                    strokeDasharray={`${largestCategoryPct}, 100`} strokeLinecap="round"
                    transform="rotate(-90 100 100)"
                    className="animate-donut-segment transition-all duration-700"
                    clipPath="url(#cat-ring-clip)" />
                )}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center" aria-hidden="true">
                <span className={`flex items-start leading-none tracking-[-0.045em] ${isDark ? 'text-white' : 'text-[#111111]'}`}>
                  <span className="text-[58px] font-extrabold tabular-nums leading-none">{largestCategoryPct}</span>
                  <span className="mt-[7px] text-[19px] font-extrabold leading-none">%</span>
                </span>
                <span className={`mt-[7px] text-[12px] font-bold tabular-nums tracking-[-0.01em] ${isDark ? 'text-slate-400' : 'text-[#8A8A8A]'}`}>
                  {totalCheques + totalCards + totalLoans} {isBn ? 'রেজিস্ট্রি' : 'Registry'}
                </span>
              </div>
            </div>
            {/* minimal legend */}
            <div className="mt-4 w-full space-y-1.5 text-[12px] font-bold">
              {[
                { dot: '#00C95C', label: isBn ? 'চেক বই' : 'Cheques', pct: chequePct, n: totalCheques },
                { dot: '#9ADBB8', label: isBn ? 'ডেবিট কার্ড' : 'Cards', pct: cardPct, n: totalCards },
                { dot: '#D8D8D8', label: isBn ? 'লোন ফাইল' : 'Loans', pct: loanPct, n: totalLoans }
              ].map((r) => (
                <div key={r.label} className="flex items-center gap-2">
                  <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: r.dot }} aria-hidden="true" />
                  <span className={isDark ? 'text-slate-200' : 'text-[#333333]'}>{r.label}</span>
                  {r.label === largestCategoryLabel && (
                    <span className={`rounded-full px-1.5 py-px text-[9px] font-extrabold uppercase tracking-wide ${isDark ? 'bg-emerald-400/15 text-emerald-300' : 'bg-[#E7FAEF] text-[#00A34E]'}`}>
                      {isBn ? 'সর্বোচ্চ' : 'Top'}
                    </span>
                  )}
                  <span className={`ml-auto tabular-nums ${isDark ? 'text-slate-400' : 'text-[#9A9A9A]'}`}>{r.n} · {r.pct}%</span>
                </div>
              ))}
            </div>
          </div>
          <div className={`mt-auto pt-3 border-t grid grid-cols-3 text-center ${isDark ? 'border-white/10' : 'border-[#F0F0F0]'}`}>
            <button type="button" onClick={() => goSection('cheque_cards')} className="cursor-pointer hover:opacity-75">
              <span className="block text-sm font-extrabold tabular-nums tracking-[-0.02em]">{totalChequeLeaves}</span>
              <span className="text-[9px] font-extrabold uppercase tracking-wider text-slate-400">{isBn ? 'চেকের পাতা' : 'Leaves'}</span>
            </button>
            <button type="button" onClick={() => goSection('cheque_cards')} className="cursor-pointer hover:opacity-75">
              <span className="block text-sm font-extrabold tabular-nums tracking-[-0.02em]">{dualCurrencyCards}</span>
              <span className="text-[9px] font-extrabold uppercase tracking-wider text-slate-400">{isBn ? 'ডুয়েল কারেন্সি' : 'Dual Curr.'}</span>
            </button>
            <button type="button" onClick={() => goSection('loan_accounts')} className="cursor-pointer hover:opacity-75">
              <span className="block text-sm font-extrabold tabular-nums tracking-[-0.02em]">{closedLoans.length}</span>
              <span className="text-[9px] font-extrabold uppercase tracking-wider text-slate-400">{isBn ? 'পরিশোধিত লোন' : 'Settled'}</span>
            </button>
          </div>
        </div>
      </section>

      {/* ============ 3. LOAN PORTFOLIO BAND ============ */}
      <section data-font-area="dashboard-loan" aria-label={isBn ? 'লোন পোর্টফোলিও সারাংশ' : 'Loan portfolio summary'}
        style={{ animationDelay: '180ms' }}
        className={`animate-dashboard-card rounded-3xl border p-5 sm:p-6 ${cardBase}`}>
        <div className="flex flex-col lg:flex-row lg:items-center gap-5">
          <div className="lg:w-64 shrink-0">
            <div className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-slate-400">{isBn ? 'মোট লোন স্যাংশন পোর্টফোলিও' : 'Total Loan Portfolio'}</div>
            <div style={fontTitle} className="mt-1 text-3xl font-bold tabular-nums tracking-tight">{fmtMoney(totalLoanSanctioned)}</div>
            <div className="text-xs font-semibold text-slate-400 tabular-nums">
              {isBn ? `চালু ${fmtMoney(activeLoanSanctioned)} • মাসিক EMI ${fmtMoney(totalMonthlyEmi)}` : `Active ${fmtMoney(activeLoanSanctioned)} • Monthly EMI ${fmtMoney(totalMonthlyEmi)}`}
            </div>
          </div>
          <div className="flex-1">
            <div className="flex justify-between text-[11px] font-extrabold uppercase tracking-wider text-slate-400 tabular-nums">
              <span>{isBn ? 'ডেলিভার্ড / পরিশোধিত' : 'Delivered / Settled'} {deliveredRatio}%</span>
              <span>{isBn ? 'ইন-স্টক / চালু' : 'In-Stock / Active'} {inStockRatio}%</span>
            </div>
            <div role="progressbar" aria-valuenow={deliveredRatio} aria-valuemin={0} aria-valuemax={100}
              aria-label={isBn ? `${deliveredRatio}% ডেলিভারি সম্পন্ন` : `${deliveredRatio}% delivered`}
              className={`mt-2 h-3 rounded-full overflow-hidden flex ${isDark ? 'bg-[#134E4A]' : 'bg-[#DCEFEA]'}`}>
              <div style={{ width: `${deliveredRatio}%`, background: 'linear-gradient(90deg,#0B3B39,#0F766E)' }} className="transition-all duration-700" />
              <div style={{ width: `${inStockRatio}%` }} className="bg-[#2DD4BF] transition-all duration-700" />
            </div>
            <div className="mt-3 flex flex-wrap gap-2 text-[11px] font-bold tabular-nums">
              <span className={`rounded-full px-2.5 py-1 ${isDark ? 'bg-[#0E3A37] text-teal-50' : 'bg-[#EEF7F2] text-[#0E4A45]'}`}>{activeLoans.length} {isBn ? 'চালু লোন' : 'Active loans'}</span>
              <span className={`rounded-full px-2.5 py-1 ${isDark ? 'bg-[#0E3A37] text-teal-50' : 'bg-[#EEF7F2] text-[#0E4A45]'}`}>{closedLoans.length} {isBn ? 'পরিশোধিত' : 'Settled'}</span>
              <span className={`rounded-full px-2.5 py-1 ${overdueLoans.length ? 'bg-red-500/10 text-red-700 dark:text-red-300' : isDark ? 'bg-[#0E3A37] text-teal-50' : 'bg-[#EEF7F2] text-[#0E4A45]'}`}>{overdueLoans.length} {isBn ? 'ওভারডিউ' : 'Overdue'}</span>
              <span className={`rounded-full px-2.5 py-1 ${isDark ? 'bg-[#0E3A37] text-teal-50' : 'bg-[#EEF7F2] text-[#0E4A45]'}`}>{totalSubmissions} {isBn ? 'সাবমিশন' : 'Submissions'}</span>
            </div>
          </div>
          <button type="button" onClick={() => goSection('loan_accounts')} disabled={!isSectionEnabledForMe('loan_accounts')}
            className="dashboard-loan-details-btn shrink-0 inline-flex items-center gap-2 h-11 px-5 rounded-full text-xs font-extrabold text-white shadow-lg enabled:cursor-pointer disabled:opacity-50 transition-all enabled:hover:-translate-y-0.5"
            style={{ background: 'linear-gradient(90deg,#0B3B39,#0F766E)' }}>
            {isSectionEnabledForMe('loan_accounts') ? <ArrowRight className="w-4 h-4" aria-hidden="true" /> : <Lock className="w-4 h-4" aria-hidden="true" />}
            {isBn ? 'লোন বিস্তারিত দেখুন' : 'View Loan Details'}
          </button>
        </div>
      </section>

      {/* ============ 4. KPI STAT CARDS ============ */}
      <section data-font-area="dashboard-kpiCards" aria-label={isBn ? 'মূল সূচক' : 'Key indicators'} className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {[
          {
            icon: Layers, delay: 60,
            label: isBn ? 'মোট কার্যক্রম' : 'Total Operations',
            value: String(grandTotal),
            sub: isBn ? `এই মাসে ${thisMonthCount}টি • গত মাসে ${lastMonthCount}টি` : `${thisMonthCount} this month • ${lastMonthCount} last month`,
            trend: trendPct
          },
          {
            icon: PackageCheck, delay: 120,
            label: isBn ? 'ডেলিভারি সম্পন্ন' : 'Delivered / Settled',
            value: `${deliveredRatio}%`,
            sub: isBn ? `${totalDelivered}টি সম্পন্ন • ${awaitingDelivery}টি অপেক্ষায়` : `${totalDelivered} completed • ${awaitingDelivery} awaiting`,
            trend: null as number | null
          },
          {
            icon: Banknote, delay: 180,
            label: isBn ? 'লোন পোর্টফোলিও' : 'Loan Portfolio',
            value: fmtMoney(totalLoanSanctioned),
            sub: isBn ? `${activeLoans.length}টি চালু • EMI ${fmtMoney(totalMonthlyEmi)}/মাস` : `${activeLoans.length} active • EMI ${fmtMoney(totalMonthlyEmi)}/mo`,
            trend: null as number | null
          },
          {
            icon: ClipboardList, delay: 240,
            label: isBn ? 'বাকি কাজ' : 'Pending Tasks',
            value: String(pendingTasksTotal),
            sub: isBn ? `কুরিয়ার ${courierStats.pending} • সাপোর্টিং ${supportingPending.length} • ওভারডিউ লোন ${overdueLoans.length}` : `Courier ${courierStats.pending} • Supporting ${supportingPending.length} • Overdue loans ${overdueLoans.length}`,
            trend: null as number | null
          }
        ].map((k) => (
          <div key={k.label} style={{ animationDelay: `${k.delay}ms` }}
            className={`animate-dashboard-card rounded-3xl border p-5 transition-all duration-300 hover:-translate-y-1 ${cardBase}`}>
            <div className="flex items-center justify-between">
              <span className={`w-10 h-10 rounded-2xl flex items-center justify-center ${isDark ? 'bg-teal-400/10 text-[#2DD4BF] border border-teal-400/20' : 'bg-[#E6F4F0] text-[#0F766E]'}`}>
                <k.icon className="w-5 h-5" aria-hidden="true" />
              </span>
              {k.trend !== null && (
                <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-extrabold tabular-nums ${
                  k.trend >= 0 ? 'bg-teal-500/12 text-[#0F766E] dark:text-[#2DD4BF]' : 'bg-red-500/10 text-red-600 dark:text-red-300'
                }`}>
                  <TrendingUp className={`w-3 h-3 ${k.trend < 0 ? 'rotate-180' : ''}`} aria-hidden="true" />
                  {k.trend >= 0 ? '+' : ''}{k.trend}%
                </span>
              )}
            </div>
            <div style={fontTitle} className="mt-3 text-[28px] leading-8 font-bold tabular-nums tracking-tight">{k.value}</div>
            <div className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-slate-400">{k.label}</div>
            <div className="mt-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums">{k.sub}</div>
          </div>
        ))}
      </section>

      {/* ============ 5. IMPORTANT PREVIEWS ============ */}
      <div className="flex items-end justify-between px-1 pt-1">
        <div>
          <h2 style={fontTitle} className={`text-lg font-bold tracking-tight ${isDark ? 'text-white' : 'text-[#0B3B39]'}`}>
            {isBn ? 'গুরুত্বপূর্ণ প্রিভিউ' : 'Important Previews'}
          </h2>
          <p className="text-xs font-semibold text-slate-400">
            {isBn ? 'কার্ডে ক্লিক করলে সরাসরি সেই সেকশনে যাবেন' : 'Tap a card to open that section'}
          </p>
        </div>
        <span className="hidden sm:inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-400">
          <ShieldCheck className="w-3.5 h-3.5 text-[#0F766E]" aria-hidden="true" />
          {currentUser.outletName}
        </span>
      </div>

      <section data-font-area="dashboard-previews" aria-label={isBn ? 'সেকশন প্রিভিউ' : 'Section previews'} className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <PreviewCard
          featured delay={60} icon={Truck} sectionId="courier_section"
          title={isBn ? 'কুরিয়ার সেকশন' : 'Courier Section'}
          headline={courierStats.loaded ? String(courierStats.pending) : '—'}
          headlineLabel={isBn ? 'পেন্ডিং ফাইল' : 'pending files'}
          rows={[
            { label: isBn ? 'পেন্ডিং' : 'Pending', value: String(courierStats.pending) },
            { label: isBn ? 'পাঠানো হয়েছে' : 'Sent', value: String(courierStats.sent) },
            { label: isBn ? 'ওভারডিউ (৭+ দিন)' : 'Overdue (7+ days)', value: String(courierStats.overdue), alert: courierStats.overdue > 0 }
          ]}
        />
        <PreviewCard
          delay={120} icon={BookOpen} sectionId="cheque_cards"
          title={isBn ? 'চেক বই' : 'Cheque Books'}
          headline={String(totalCheques)} headlineLabel={isBn ? 'টি বই' : 'books'}
          rows={[
            { label: isBn ? 'ইন-স্টক' : 'In Stock', value: String(chequesInStock) },
            { label: isBn ? 'ডেলিভার্ড' : 'Delivered', value: String(chequesDelivered) }
          ]}
        />
        <PreviewCard
          delay={180} icon={CreditCard} sectionId="cheque_cards"
          title={isBn ? 'ডেবিট কার্ড' : 'Debit Cards'}
          headline={String(totalCards)} headlineLabel={isBn ? 'টি কার্ড' : 'cards'}
          rows={[
            { label: isBn ? 'ইন-স্টক' : 'In Stock', value: String(cardsInStock) },
            { label: isBn ? 'ডেলিভার্ড' : 'Delivered', value: String(cardsDelivered) }
          ]}
        />
        <PreviewCard
          delay={240} icon={Banknote} sectionId="loan_accounts"
          title={isBn ? 'লোন ফাইল' : 'Loan Files'}
          headline={String(totalLoans)} headlineLabel={isBn ? 'টি ফাইল' : 'files'}
          rows={[
            { label: isBn ? 'চালু' : 'Active', value: String(activeLoans.length) },
            { label: isBn ? 'ওভারডিউ' : 'Overdue', value: String(overdueLoans.length), alert: overdueLoans.length > 0 }
          ]}
        />
        <PreviewCard
          delay={300} icon={HandCoins} sectionId="supporting"
          title={isBn ? 'সাপোর্টিং' : 'Supporting'}
          headline={String(supportingPending.length)} headlineLabel={isBn ? 'পেন্ডিং' : 'pending'}
          rows={[
            { label: isBn ? 'বাকি টাকা' : 'Outstanding', value: fmtMoney(supportingPendingAmt) },
            { label: isBn ? 'আদায় হয়েছে' : 'Recovered', value: String(supportingRecovered) }
          ]}
        />
        <PreviewCard
          delay={360} icon={Wallet} sectionId="cash_transfer"
          title={isBn ? 'ক্যাশ' : 'Cash'}
          headline={latestMother ? fmtMoney(latestMother.amount) : '—'}
          headlineLabel={isBn ? 'মাদার অ্যামাউন্ট' : 'mother amount'}
          rows={[
            { label: isBn ? 'ভল্ট' : 'Vault', value: latestVault ? fmtMoney(latestVault.amount) : '—' },
            { label: isBn ? 'আমার ট্রান্সফার' : 'My Transfers', value: `${myCashTransfers.length} • ${fmtMoney(cashTransferTotal)}` }
          ]}
        />
        <PreviewCard
          delay={420} icon={ScrollText} sectionId="note_rule"
          title={isBn ? 'নোটিশ ও নিয়ম' : 'Notices & Rules'}
          headline={String(unreadNotices)} headlineLabel={isBn ? 'অপঠিত' : 'unread'}
          rows={[
            { label: isBn ? 'নোট' : 'Notes', value: String(outletNotes.length) },
            { label: isBn ? 'নিয়ম/সার্কুলার' : 'Rules', value: String(outletRules.length) }
          ]}
        />
        {/* Pending tasks — attention list, opens Courier Section */}
        <button
          type="button"
          onClick={() => goSection('courier_section')}
          style={{ animationDelay: '480ms', background: 'linear-gradient(135deg,#0B3B39,#0F766E)' }}
          className="animate-dashboard-card text-left rounded-3xl border p-5 text-white cursor-pointer transition-all duration-300 hover:-translate-y-1 shadow-[0_24px_48px_-24px_rgba(11,59,57,0.55)] border-[#0F766E]/40"
          aria-label={isBn ? `বাকি কাজ ${pendingTasksTotal}টি — কুরিয়ার সেকশনে যান` : `${pendingTasksTotal} pending tasks — go to Courier Section`}
        >
            <span className="flex items-start justify-between">
              <span className="flex items-center gap-3">
                <span className="w-11 h-11 rounded-2xl bg-white/12 border border-white/20 flex items-center justify-center">
                  <Bell className="w-5 h-5 text-[#99F6E4]" aria-hidden="true" />
                </span>
                <span>
                  <span className="block text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#99F6E4]">{isBn ? 'বাকি কাজ' : 'Pending Tasks'}</span>
                  <span className="flex items-baseline gap-1.5">
                    <span style={fontTitle} className="text-[26px] leading-8 font-bold tabular-nums">{pendingTasksTotal}</span>
                    <span className="text-[11px] font-semibold text-teal-100/70">{isBn ? 'টি কাজ বাকি' : 'to attend'}</span>
                  </span>
                </span>
              </span>
              <ArrowUpRight className="w-4 h-4 text-[#99F6E4]" aria-hidden="true" />
            </span>
            <span className="mt-4 grid grid-cols-2 gap-2">
              {[
                { label: isBn ? 'কুরিয়ার পেন্ডিং' : 'Courier', value: courierStats.pending, alert: courierStats.overdue > 0 },
                { label: isBn ? 'ডেলিভারি বাকি' : 'Delivery Due', value: awaitingDelivery, alert: false },
                { label: isBn ? 'সাপোর্টিং বাকি' : 'Supporting', value: supportingPending.length, alert: false },
                { label: isBn ? 'ওভারডিউ লোন' : 'Overdue Loans', value: overdueLoans.length, alert: overdueLoans.length > 0 }
              ].map((r) => (
                <span key={r.label} className="rounded-2xl bg-white/[0.09] border border-white/10 px-3 py-2">
                  <span className="block text-[10px] font-bold uppercase tracking-wider text-teal-100/60">{r.label}</span>
                  <span className={`block text-sm font-extrabold tabular-nums ${r.alert ? 'text-red-200' : ''}`}>{r.value}</span>
                </span>
              ))}
            </span>
        </button>
      </section>

      {/* Filter & Station Scope Modal */}
      {isFilterModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#03201E]/70 backdrop-blur-xs animate-in fade-in duration-150">
          <div
            className={`w-full max-w-lg rounded-3xl border shadow-2xl overflow-hidden transition-all ${
              isDark ? 'bg-[#062B29] border-teal-800/60 text-white' : 'bg-[#FFFEFA] border-[#0B3B39]/10 text-[#0B3B39]'
            }`}
          >
            <div className="p-6 border-b border-[#0B3B39]/10 dark:border-teal-800/50 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-2xl bg-teal-500/15 border border-teal-500/30 flex items-center justify-center text-teal-500">
                  <SlidersHorizontal className="w-4 h-4" />
                </div>
                <div>
                  <h3 style={fontTitle} className="text-base font-bold">
                    {isBn ? 'ড্যাশবোর্ড ফিল্টার ও স্টেশন স্কোপ' : 'Dashboard Filters & Scope'}
                  </h3>
                  <p className="text-xs text-slate-400">
                    {currentUser.outletName} ({currentUser.employeeId})
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsFilterModalOpen(false)}
                aria-label={isBn ? 'বন্ধ করুন' : 'Close'}
                className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-[#EEF7F2] dark:hover:bg-[#134E4A] text-slate-400 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              {/* Category Filter */}
              <div>
                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-2">
                  {isBn ? 'ডাটা ক্যাটাগরি' : 'Data Category'}
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {[
                    { id: 'ALL', label: isBn ? 'সকল ডাটা' : 'All Data' },
                    { id: 'CHEQUE', label: isBn ? 'চেক বই' : 'Cheques' },
                    { id: 'CARD', label: isBn ? 'ডেবিট কার্ড' : 'Debit Cards' },
                    { id: 'LOAN', label: isBn ? 'লোন একাউন্ট' : 'Loan Accounts' },
                    { id: 'SUBMISSION', label: isBn ? 'সাবমিশন' : 'Submissions' }
                  ].map((cat) => (
                    <button
                      key={cat.id}
                      onClick={() => setActiveTableTab(cat.id as any)}
                      className={`px-3 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer flex items-center justify-between ${
                        activeTableTab === cat.id
                          ? 'bg-gradient-to-r from-[#0B3B39] to-[#0F766E] text-white border-[#0F766E] shadow-xs'
                          : isDark
                          ? 'bg-[#0E3A37] text-slate-300 border-teal-800/60 hover:bg-[#134E4A]'
                          : 'bg-[#F4FAF8] text-slate-700 border-[#0B3B39]/10 hover:bg-[#EEF7F2]'
                      }`}
                    >
                      <span>{cat.label}</span>
                      {activeTableTab === cat.id && <Check className="w-3.5 h-3.5" />}
                    </button>
                  ))}
                </div>
              </div>

              {/* Status Filter */}
              <div>
                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-2">
                  {isBn ? 'স্ট্যাটাস ফিল্টার' : 'Status Filter'}
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { id: 'ALL', label: isBn ? 'সকল স্ট্যাটাস' : 'All Statuses' },
                    { id: 'ACTIVE', label: isBn ? 'ইন-স্টক / এক্টিভ' : 'In-Stock / Active' },
                    { id: 'DELIVERED', label: isBn ? 'ডেলিভার্ড / ক্লোজড' : 'Delivered / Closed' },
                    { id: 'OVERDUE', label: isBn ? 'ওভারডিউ / বকেয়া' : 'Overdue / Return' }
                  ].map((st) => (
                    <button
                      key={st.id}
                      onClick={() => setSelectedStatusFilter(st.id as any)}
                      className={`px-3 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer flex items-center justify-between ${
                        selectedStatusFilter === st.id
                          ? 'bg-gradient-to-r from-[#0B3B39] to-[#0F766E] text-white border-[#0F766E] shadow-xs'
                          : isDark
                          ? 'bg-[#0E3A37] text-slate-300 border-teal-800/60 hover:bg-[#134E4A]'
                          : 'bg-[#F4FAF8] text-slate-700 border-[#0B3B39]/10 hover:bg-[#EEF7F2]'
                      }`}
                    >
                      <span>{st.label}</span>
                      {selectedStatusFilter === st.id && <Check className="w-3.5 h-3.5" />}
                    </button>
                  ))}
                </div>
              </div>

              {/* Date Filter */}
              <div>
                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-2">
                  {isBn ? 'সময়কাল' : 'Timeframe Range'}
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[
                    { id: 'ALL', label: isBn ? 'সকল সময়' : 'All Time' },
                    { id: 'TODAY', label: isBn ? 'আজকের' : 'Today' },
                    { id: 'WEEK', label: isBn ? 'গত ৭ দিন' : 'Last 7 Days' },
                    { id: 'MONTH', label: isBn ? 'চলতি মাস' : 'This Month' }
                  ].map((tf) => (
                    <button
                      key={tf.id}
                      onClick={() => setDateRange(tf.id as any)}
                      className={`px-2.5 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer flex items-center justify-between ${
                        dateRange === tf.id
                          ? 'bg-gradient-to-r from-[#0B3B39] to-[#0F766E] text-white border-[#0F766E] shadow-xs'
                          : isDark
                          ? 'bg-[#0E3A37] text-slate-300 border-teal-800/60 hover:bg-[#134E4A]'
                          : 'bg-[#F4FAF8] text-slate-700 border-[#0B3B39]/10 hover:bg-[#EEF7F2]'
                      }`}
                    >
                      <span>{tf.label}</span>
                      {dateRange === tf.id && <Check className="w-3 h-3" />}
                    </button>
                  ))}
                </div>
              </div>

              {/* Live matching count */}
              <div className={`p-3 rounded-xl border ${isDark ? 'bg-[#0E3A37]/60 border-teal-800/60' : 'bg-[#F4FAF8] border-[#0B3B39]/10'} flex items-center justify-between text-xs`}>
                <span className="text-slate-400">{isBn ? 'ফিল্টার মিলছে:' : 'Matching records:'}</span>
                <span className="font-bold text-teal-600 dark:text-teal-400">{isBn ? `${unifiedRows.length}টির মধ্যে ${filteredTableRows.length}টি` : `${filteredTableRows.length} of ${unifiedRows.length}`}</span>
              </div>

              {/* Actions */}
              <div className="flex items-center justify-between pt-2">
                <button
                  onClick={() => {
                    setActiveTableTab('ALL');
                    setSelectedStatusFilter('ALL');
                    setSelectedWeekday(null);
                    setDateRange('ALL');
                    setSearchTerm('');
                  }}
                  className="flex items-center gap-1.5 text-xs font-bold text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{isBn ? 'রিসেট' : 'Reset Filters'}</span>
                </button>
                <button
                  onClick={() => setIsFilterModalOpen(false)}
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#0B3B39] to-[#0F766E] hover:from-[#0E4A45] hover:to-[#0D9488] text-white font-bold text-xs shadow-sm cursor-pointer hover:opacity-90"
                >
                  {isBn ? 'প্রয়োগ করুন' : 'Apply Filter'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}


      {/* Create a Report popup */}
      {isReportOpen && createPortal(
        <div onClick={closeReport} className={`fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-5 bg-slate-950/55 backdrop-blur-sm ${isReportClosing ? 'report-backdrop-closing' : 'report-backdrop'}`}>
          <style>{`
            @keyframes report-backdrop-in { from { opacity: 0; } to { opacity: 1; } }
            @keyframes report-backdrop-out { from { opacity: 1; } to { opacity: 0; } }
            @keyframes report-panel-in { 0% { opacity: 0; transform: translateY(26px) scale(0.96); } 100% { opacity: 1; transform: translateY(0) scale(1); } }
            @keyframes report-panel-out { 0% { opacity: 1; transform: translateY(0) scale(1); } 100% { opacity: 0; transform: translateY(18px) scale(0.97); } }
            .report-backdrop { animation: report-backdrop-in 0.22s ease-out both; }
            .report-backdrop-closing { animation: report-backdrop-out 0.21s ease-in both; }
            .report-panel { animation: report-panel-in 0.32s cubic-bezier(0.22,1.2,0.36,1) both; }
            .report-panel-closing { animation: report-panel-out 0.21s ease-in both; }
            @media (prefers-reduced-motion: reduce) { .report-backdrop,.report-backdrop-closing,.report-panel,.report-panel-closing { animation-duration: 0.01s; } }
          `}</style>
          <div onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label={isBn ? 'রিপোর্ট তৈরি করুন' : 'Create a Report'}
            className={`w-full max-w-3xl max-h-[94vh] overflow-y-auto rounded-[26px] shadow-2xl ${isReportClosing ? 'report-panel-closing' : 'report-panel'} ${isDark ? 'bg-[#0C2F2D] text-white' : 'bg-[#FFFEFA] text-[#0B3B39]'}`}>
            <div className="wooden-hero-surface relative overflow-hidden px-5 sm:px-6 py-5 text-white" style={{ background: 'linear-gradient(122deg,#0E4A45,#0B6B5E 55%,#0F766E)' }}>
              <span aria-hidden="true" className="absolute -right-10 -top-14 w-44 h-44 rounded-full bg-white/10" />
              <span aria-hidden="true" className="absolute right-24 -bottom-20 w-36 h-36 rounded-full bg-[#2DD4BF]/20" />
              <div className="relative flex items-start gap-3.5">
                <span className="w-12 h-12 rounded-2xl bg-white/15 ring-1 ring-white/30 backdrop-blur flex items-center justify-center shrink-0"><FileSpreadsheet className="w-6 h-6" aria-hidden="true" /></span>
                <div className="min-w-0 flex-1">
                  <div className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#99F6E4]">{isBn ? 'রিপোর্ট তৈরি' : 'Report Builder'}</div>
                  <h3 style={fontTitle} className="text-lg sm:text-xl font-bold leading-tight">{isBn ? 'রিপোর্ট তৈরি করুন' : 'Create a Report'}</h3>
                  <p className="text-xs text-teal-50/80 font-semibold">{currentUser.outletName}{currentUser.outletCode ? ` • ${currentUser.outletCode}` : ''} • {reportPeriodLabel}</p>
                  <div className="mt-2.5 flex flex-wrap gap-1.5 text-[11px] font-extrabold">
                    <span className="rounded-full bg-white/15 ring-1 ring-white/25 px-2.5 py-1">📌 {isBn ? 'মোট' : 'Total'}: {reportRows.length}</span>
                    <span className="rounded-full bg-white/15 ring-1 ring-white/25 px-2.5 py-1">{isBn ? 'পেন্ডিং' : 'Pending'}: {reportRows.filter(r=>r.group==='PENDING').length}</span>
                    <span className="rounded-full bg-white/15 ring-1 ring-white/25 px-2.5 py-1">{isBn ? 'সম্পন্ন' : 'Done'}: {reportRows.filter(r=>r.group==='DONE').length}</span>
                    {reportAmount > 0 && <span className="rounded-full bg-white text-[#0B5E52] px-2.5 py-1">{fmtMoney(reportAmount)}</span>}
                  </div>
                </div>
                <button onClick={closeReport} aria-label={isBn ? 'বন্ধ করুন' : 'Close'} className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 ring-1 ring-white/25 flex items-center justify-center cursor-pointer shrink-0"><X className="w-4 h-4" aria-hidden="true" /></button>
              </div>
            </div>

            <div className="p-5 sm:p-6 space-y-5">
              <div>
                <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400 mb-2">{isBn ? '১. রিপোর্টের ধরন বেছে নিন' : '1. Choose report type'}</div>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
                  {reportCategories.map((c) => { const Icon = c.icon; const active = reportCategory === c.id; return (
                    <button key={c.id} onClick={() => setReportCategory(c.id)} aria-pressed={active}
                      className={`text-left rounded-2xl border p-3 cursor-pointer transition-all duration-200 hover:-translate-y-0.5 ${active ? 'border-[#0F766E] ring-2 ring-[#0F766E]/30 shadow-lg shadow-teal-900/10' : isDark ? 'border-teal-800/60 hover:border-teal-600/60' : 'border-[#0B3B39]/10 hover:border-[#0F766E]/40'} ${isDark ? 'bg-[#062B29]/70' : 'bg-white'}`}>
                      <span className="w-9 h-9 rounded-xl flex items-center justify-center text-white shadow-md" style={{ background: c.grad }}><Icon className="w-4.5 h-4.5" aria-hidden="true" /></span>
                      <span className="mt-2 block text-xs font-extrabold leading-tight">{c.label}</span>
                      <span className="block text-[10px] font-semibold text-slate-400 leading-tight mt-0.5">{c.desc}</span>
                      <span className="mt-1.5 inline-block rounded-full bg-[#0F766E]/10 text-[#0F766E] dark:text-[#2DD4BF] px-2 py-0.5 text-[10px] font-extrabold tabular-nums">{c.count}</span>
                    </button> ); })}
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400 mb-2">{isBn ? '২. স্ট্যাটাস' : '2. Status'}</div>
                  <div className="flex flex-wrap gap-1.5">
                    {[{id:'ALL',label:isBn?'সব':'All'},{id:'PENDING',label:isBn?'পেন্ডিং / চালু':'Pending / Active'},{id:'DONE',label:isBn?'সম্পন্ন':'Done'},{id:'OVERDUE',label:isBn?'ওভারডিউ':'Overdue'}].map(o => (
                      <button key={o.id} onClick={() => setReportStatus(o.id)} aria-pressed={reportStatus===o.id} className={`rounded-full px-3 py-1.5 text-xs font-extrabold cursor-pointer transition-all ${reportStatus===o.id ? 'bg-gradient-to-r from-[#0B3B39] to-[#0F766E] text-white shadow-md' : isDark ? 'bg-[#062B29] text-slate-300 ring-1 ring-teal-800/60' : 'bg-[#F2F8F5] text-slate-600 ring-1 ring-[#0B3B39]/10'}`}>{o.label}</button>
                    ))}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400 mb-2">{isBn ? '৩. সময়কাল' : '3. Period'}</div>
                  <div className="flex flex-wrap gap-1.5">
                    {[{id:'ALL',label:isBn?'সকল সময়':'All time'},{id:'TODAY',label:isBn?'আজ':'Today'},{id:'WEEK',label:isBn?'গত ৭ দিন':'Last 7 days'},{id:'MONTH',label:isBn?'চলতি মাস':'This month'},{id:'CUSTOM',label:isBn?'নিজের তারিখ':'Custom'}].map(o => (
                      <button key={o.id} onClick={() => setReportPeriod(o.id)} aria-pressed={reportPeriod===o.id} className={`rounded-full px-3 py-1.5 text-xs font-extrabold cursor-pointer transition-all ${reportPeriod===o.id ? 'bg-gradient-to-r from-[#0B3B39] to-[#0F766E] text-white shadow-md' : isDark ? 'bg-[#062B29] text-slate-300 ring-1 ring-teal-800/60' : 'bg-[#F2F8F5] text-slate-600 ring-1 ring-[#0B3B39]/10'}`}>{o.label}</button>
                    ))}
                  </div>
                  {reportPeriod === 'CUSTOM' && (
                    <div className="mt-2.5 grid grid-cols-2 gap-2">
                      <CustomDatePicker value={reportFrom} onChange={setReportFrom} label={isBn ? 'শুরুর তারিখ' : 'From date'} isDark={isDark} />
                      <CustomDatePicker value={reportTo} onChange={setReportTo} label={isBn ? 'শেষের তারিখ' : 'To date'} isDark={isDark} />
                    </div>
                  )}
                </div>
              </div>

              <div className="grid sm:grid-cols-[1fr_auto] gap-3 items-end">
                <label className="block">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">{isBn ? '৪. নির্দিষ্ট আইটেম খুঁজুন (নাম / অ্যাকাউন্ট / মোবাইল)' : '4. Find a specific item (name / account / mobile)'}</span>
                  <span className={`mt-1.5 flex items-center gap-2 rounded-2xl border px-3.5 py-2.5 ${isDark ? 'bg-[#062B29] border-teal-800/60' : 'bg-white border-[#0B3B39]/12'}`}>
                    <Search className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
                    <input value={reportSearch} onChange={(e) => setReportSearch(e.target.value)} placeholder={isBn ? 'নাম, অ্যাকাউন্ট বা মোবাইল লিখুন…' : 'Type name, account or mobile…'} className="w-full bg-transparent outline-none text-sm font-semibold placeholder:text-slate-400" />
                    {reportSearch && <button onClick={() => setReportSearch('')} aria-label={isBn ? 'মুছুন' : 'Clear'} className="cursor-pointer text-slate-400"><X className="w-4 h-4" /></button>}
                  </span>
                </label>
                <label className="block">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">{isBn ? 'সাজানো' : 'Sort by'}</span>
                  <select value={reportSort} onChange={(e) => setReportSort(e.target.value)} className={`mt-1.5 block rounded-2xl border px-3.5 py-2.5 text-sm font-bold cursor-pointer outline-none ${isDark ? 'bg-[#062B29] border-teal-800/60 text-white' : 'bg-white border-[#0B3B39]/12'}`}>
                    <option value="NEW">{isBn ? 'নতুন আগে' : 'Newest first'}</option>
                    <option value="OLD">{isBn ? 'পুরনো আগে' : 'Oldest first'}</option>
                    <option value="NAME">{isBn ? 'নাম অনুযায়ী' : 'Name A–Z'}</option>
                    <option value="AMOUNT">{isBn ? 'টাকার পরিমাণ' : 'Amount'}</option>
                  </select>
                </label>
              </div>

              <div className={`rounded-2xl border overflow-hidden ${isDark ? 'border-teal-800/60' : 'border-[#0B3B39]/10'}`}>
                <div className={`px-4 py-2.5 flex items-center justify-between text-xs font-extrabold ${isDark ? 'bg-[#062B29]' : 'bg-[#F2F8F5]'}`}>
                  <span>{isBn ? 'প্রিভিউ' : 'Preview'} — {reportCatLabel}</span>
                  <span className="tabular-nums text-[#0F766E] dark:text-[#2DD4BF]">{reportRows.length} {isBn ? 'টি রেকর্ড' : 'records'}{!reportCourierLoaded && reportCategory === 'COURIER' ? ` • ${isBn ? 'লোড হচ্ছে…' : 'loading…'}` : ''}</span>
                </div>
                {reportRows.length === 0 ? (
                  <div className="px-4 py-8 text-center text-sm font-semibold text-slate-400">{isBn ? 'এই ফিল্টারে কোনো ডাটা নেই — ফিল্টার বদলে দেখুন।' : 'No data for this filter — try changing the filters.'}</div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs min-w-[560px]">
                      <thead><tr className="text-left text-slate-400">{[isBn?'ধরন':'Type',isBn?'নাম':'Name',isBn?'অ্যাকাউন্ট':'Account',isBn?'স্ট্যাটাস':'Status',isBn?'তারিখ':'Date'].map(h=><th key={h} className="px-4 py-2 font-extrabold uppercase tracking-wider text-[10px]">{h}</th>)}</tr></thead>
                      <tbody>{reportRows.slice(0,7).map((r,i)=>(
                        <tr key={`${r.cat}-${r.account}-${i}`} className={isDark ? 'border-t border-teal-800/40' : 'border-t border-[#0B3B39]/8'}>
                          <td className="px-4 py-2 font-bold whitespace-nowrap">{r.catLabel}</td>
                          <td className="px-4 py-2 font-extrabold">{r.title || '—'}</td>
                          <td className="px-4 py-2 tabular-nums font-semibold">{r.account || '—'}</td>
                          <td className="px-4 py-2"><span className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${r.group==='PENDING'?'bg-amber-500/15 text-amber-700 dark:text-amber-300':r.group==='OVERDUE'?'bg-red-500/12 text-red-600 dark:text-red-300':'bg-teal-500/12 text-[#0F766E] dark:text-[#2DD4BF]'}`}>{r.status}</span></td>
                          <td className="px-4 py-2 tabular-nums font-semibold whitespace-nowrap">{r.date || '—'}</td>
                        </tr>))}
                      </tbody>
                    </table>
                    {reportRows.length > 7 && <div className="px-4 py-2 text-[11px] font-bold text-slate-400">+ {reportRows.length - 7} {isBn ? 'টি আরো — পুরো তালিকা ডাউনলোডে যাবে' : 'more — full list in the download'}</div>}
                  </div>
                )}
              </div>

              <div>
                <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400 mb-2">{isBn ? '৫. কোন ফরম্যাটে নেবেন?' : '5. Choose format'}</div>
                <div className="flex flex-wrap gap-2">
                  {[{id:'EXCEL',label:'Excel'},{id:'CSV',label:'CSV'},{id:'PDF',label:'PDF / Print'},{id:'WORD',label:'Word'},{id:'TEXT',label:isBn?'টেক্সট':'Text'},{id:'JSON',label:'JSON'}].map(f => (
                    <button key={f.id} onClick={() => downloadReport(f.id)} disabled={!reportRows.length} className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-extrabold cursor-pointer transition-all hover:-translate-y-0.5 disabled:opacity-40 disabled:cursor-not-allowed bg-gradient-to-r from-[#0B3B39] to-[#0F766E] text-white shadow-md shadow-teal-900/20">
                      {f.id==='PDF' ? <Printer className="w-3.5 h-3.5" aria-hidden="true" /> : <FileDown className="w-3.5 h-3.5" aria-hidden="true" />}{f.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className={`flex flex-col sm:flex-row gap-2 pt-1 border-t ${isDark ? 'border-teal-800/50' : 'border-[#0B3B39]/10'}`}>
                <button onClick={() => window.open(`https://wa.me/?text=${encodeURIComponent(reportSummaryText())}`, '_blank', 'noopener,noreferrer')} disabled={!reportRows.length} className="flex-1 inline-flex items-center justify-center gap-2 rounded-full py-2.5 text-sm font-extrabold bg-[#25D366] hover:bg-[#1fb857] text-white cursor-pointer transition-colors disabled:opacity-40"><MessageCircle className="w-4 h-4" aria-hidden="true" />WhatsApp</button>
                <button onClick={async () => { try { await navigator.clipboard.writeText(reportSummaryText()); addToast(isBn ? 'রিপোর্ট কপি হয়েছে' : 'Report copied', 'success'); } catch { addToast(isBn ? 'কপি হয়নি' : 'Copy failed', 'error'); } }} disabled={!reportRows.length} className="flex-1 inline-flex items-center justify-center gap-2 rounded-full py-2.5 text-sm font-extrabold bg-gradient-to-r from-[#0B3B39] to-[#0F766E] text-white cursor-pointer disabled:opacity-40"><Copy className="w-4 h-4" aria-hidden="true" />{isBn ? 'রিপোর্ট কপি করুন' : 'Copy Report'}</button>
                <button onClick={closeReport} className={`rounded-full px-6 py-2.5 text-sm font-extrabold cursor-pointer ring-1 ${isDark ? 'ring-teal-800/60 text-slate-200' : 'ring-[#0B3B39]/15 text-slate-600'}`}>{isBn ? 'বন্ধ করুন' : 'Close'}</button>
              </div>
            </div>
          </div>
        </div>, document.body)}

      {/* Modal for Receipt Slip */}
      {activeSlip && (
        <ReceiptModal submission={activeSlip} onClose={() => setActiveSlip(null)} />
      )}
    </div>
  );
};
