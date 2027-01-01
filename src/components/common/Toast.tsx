import React, { useEffect, useRef, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { AlertCircle, CalendarPlus, Flame, Info, RotateCcw, Trash2, X } from 'lucide-react';
import { playToastSound } from '../../lib/toastSound';

type ToastType = 'success' | 'error' | 'info';

interface ShownToast {
  message: string;
  type: ToastType;
  key: number;
  destroyed: boolean;
  restored: boolean;
  extraLeaveAdded: boolean;
  extraLeaveDeleted: boolean;
}

/** Destroyed-item toast (English or Bangla wording). */
const isDestroyedMessage = (raw: string): boolean =>
  /marked as Destroyed/i.test(raw) ||
  raw.startsWith('ধ্বংস হিসেবে') ||
  raw.includes('নষ্ট হিসেবে চিহ্নিত');

/** Restore / back-to-pending toast (English or Bangla wording). */
const isRestoredMessage = (raw: string): boolean =>
  /^Reverted .* back to Pending/i.test(raw) ||
  /\brestored\b/i.test(raw) ||
  raw.includes('আবার ভল্টে পেন্ডিং') ||
  raw.includes('ফিরিয়ে আনা হয়েছে') ||
  raw.includes('পুনরুদ্ধার হয়েছে') ||
  raw.includes('আবার পেন্ডিংয়ে ফিরিয়ে');

/** Extra-leave toasts from the Profile leave section. */
const isExtraLeaveAddedMessage = (raw: string): boolean =>
  /^Extra leave added/i.test(raw) || raw.includes('অতিরিক্ত ছুটি যোগ হয়েছে');
const isExtraLeaveDeletedMessage = (raw: string): boolean =>
  /^Extra leave deleted/i.test(raw) || raw.includes('অতিরিক্ত ছুটি মুছে ফেলা হয়েছে');

const EXIT_MS = 320;

/** Keep toast text short and instantly readable. */
const shortenMessage = (raw: string, type: ToastType): string => {
  let m = (raw || '').trim();
  if (/^Marked as Delivered/i.test(m)) return 'Delivered';
  if (m.includes('ডেলিভারির তারিখসহ')) return 'ডেলিভারি হয়েছে';
  if (/^Reverted .* back to Pending/i.test(m)) return 'Restored to Pending';
  if (m.includes('আবার ভল্টে পেন্ডিং')) return 'পেন্ডিংয়ে ফিরিয়ে আনা হয়েছে';
  if (isDestroyedMessage(m)) {
    return /[\u0980-\u09FF]/.test(m) ? 'ধ্বংস হয়েছে' : 'Destroyed';
  }
  m = m
    .replace(/\bsuccessfully\b/gi, '')
    .replace(/সফলভাবে\s*/g, '')
    .replace(/\s+/g, ' ')
    .replace(/\s+([!.।])/g, '$1')
    .trim();
  // Long success/info notes: first sentence is enough for a toast.
  if (type !== 'error' && m.length > 72) {
    const first = m.split(/(?<=[.!।])\s+/)[0];
    if (first && first.length >= 18) m = first;
  }
  return m;
};

/** Animated checkmark: circle draws first, then the tick. */
const AnimatedCheck: React.FC = () => (
  <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" aria-hidden="true">
    <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" className="toast-check-circle" />
    <path d="M8 12.6l2.6 2.6L16.2 9.4" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className="toast-check-mark" />
  </svg>
);

export const Toast: React.FC = () => {
  const { toastMessage, clearToast, userPreferences } = useApp();
  const isBn = userPreferences.language === 'bn';
  const [shown, setShown] = useState<ShownToast | null>(null);
  const [leaving, setLeaving] = useState(false);
  const counterRef = useRef(0);
  const exitTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (toastMessage) {
      if (exitTimerRef.current) {
        window.clearTimeout(exitTimerRef.current);
        exitTimerRef.current = null;
      }
      counterRef.current += 1;
      const type = (toastMessage.type || 'info') as ToastType;
      setShown({ message: shortenMessage(toastMessage.message, type), type, key: counterRef.current, destroyed: isDestroyedMessage(toastMessage.message), restored: isRestoredMessage(toastMessage.message), extraLeaveAdded: isExtraLeaveAddedMessage(toastMessage.message), extraLeaveDeleted: isExtraLeaveDeletedMessage(toastMessage.message) });
      setLeaving(false);
      playToastSound(type, toastMessage.message);
    } else if (shown && !leaving) {
      // Animate out before unmounting.
      setLeaving(true);
      exitTimerRef.current = window.setTimeout(() => {
        setShown(null);
        setLeaving(false);
        exitTimerRef.current = null;
      }, EXIT_MS);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [toastMessage]);

  useEffect(
    () => () => {
      if (exitTimerRef.current) window.clearTimeout(exitTimerRef.current);
    },
    []
  );

  if (!shown) return null;

  const theme = shown.extraLeaveAdded
    ? {
        shell:
          'bg-gradient-to-r from-[#FFFBEB] via-white to-[#FDE68A] text-[#78350F] border-amber-300/80 shadow-[0_18px_40px_-12px_rgba(245,158,11,0.55)]',
        iconWrap: 'bg-gradient-to-br from-[#F59E0B] via-[#F97316] to-[#EA580C] text-white border-white/40',
        icon: <CalendarPlus className="w-5 h-5" strokeWidth={2.6} />,
        bar: 'bg-[#F59E0B]',
      }
    : shown.extraLeaveDeleted
      ? {
          shell:
            'bg-gradient-to-r from-[#FFF1F2] via-white to-[#FECDD3] text-[#881337] border-rose-300/80 shadow-[0_18px_40px_-12px_rgba(225,29,72,0.5)]',
          iconWrap: 'bg-gradient-to-br from-[#FB7185] via-[#E11D48] to-[#9F1239] text-white border-white/40',
          icon: <Trash2 className="w-5 h-5" strokeWidth={2.6} />,
          bar: 'bg-[#E11D48]',
        }
      : shown.destroyed
    ? {
        shell:
          'bg-gradient-to-r from-[#FEF2F2] via-white to-[#FECACA] text-[#7F1D1D] border-red-300/80 shadow-[0_18px_40px_-12px_rgba(220,38,38,0.5)]',
        iconWrap: 'bg-gradient-to-br from-[#F97316] via-[#EF4444] to-[#991B1B] text-white border-white/40',
        icon: <Flame className="toast-flame w-5 h-5" fill="currentColor" fillOpacity={0.35} />,
        bar: 'bg-[#DC2626]',
      }
    : shown.restored
      ? {
          shell:
            'bg-gradient-to-r from-[#ECFEFF] via-white to-[#CCFBF1] text-[#134E4A] border-teal-300/80 shadow-[0_18px_40px_-12px_rgba(13,148,136,0.5)]',
          iconWrap: 'bg-gradient-to-br from-[#2DD4BF] via-[#0D9488] to-[#115E59] text-white border-white/40',
          icon: <RotateCcw className="toast-restore-icon w-5 h-5" strokeWidth={2.6} />,
          bar: 'bg-[#0D9488]',
        }
      : shown.type === 'success'
      ? {
          shell:
            'bg-gradient-to-r from-[#ECFDF5] via-white to-[#D1FAE5] text-[#064E3B] border-emerald-300/70 shadow-[0_18px_40px_-12px_rgba(5,150,105,0.45)]',
          iconWrap: 'bg-gradient-to-br from-[#10B981] to-[#047857] text-white border-white/40',
          icon: <AnimatedCheck />,
          bar: 'bg-[#059669]',
        }
      : shown.type === 'error'
        ? {
            shell:
              'bg-gradient-to-r from-[#FFF1F2] via-white to-[#FFE4E6] text-[#881337] border-rose-300/70 shadow-[0_18px_40px_-12px_rgba(225,29,72,0.4)]',
            iconWrap: 'bg-gradient-to-br from-[#FB7185] to-[#BE123C] text-white border-white/40',
            icon: <AlertCircle className="w-5 h-5" />,
            bar: 'bg-[#E11D48]',
          }
        : {
            shell:
              'bg-gradient-to-r from-[#F0F9FF] via-white to-[#E0F2FE] text-[#0C4A6E] border-sky-300/70 shadow-[0_18px_40px_-12px_rgba(2,132,199,0.4)]',
            iconWrap: 'bg-gradient-to-br from-[#38BDF8] to-[#0369A1] text-white border-white/40',
            icon: <Info className="w-5 h-5" />,
            bar: 'bg-[#0284C7]',
          };
  return (
    <div
      key={shown.key}
      role="status"
      aria-live="polite"
      className={`fixed bottom-6 right-6 z-[9999] max-w-[calc(100vw-3rem)] ${
        leaving ? 'animate-toast-out' : 'animate-toast-in'
      }`}
    >
      <div
        className={`relative overflow-hidden flex items-center gap-2.5 pl-2.5 pr-2 py-2.5 rounded-2xl border backdrop-blur-md ${theme.shell}`}
      >
        {/* soft glass highlights */}
        <span className="pointer-events-none absolute -top-10 -right-6 w-28 h-28 rounded-full bg-white/50 blur-xl" />
        <span className="pointer-events-none absolute -bottom-12 left-10 w-24 h-24 rounded-full bg-white/40 blur-xl" />

        <span className={`animate-toast-icon relative shrink-0 w-8 h-8 rounded-full border flex items-center justify-center shadow-md ${theme.iconWrap}`}>
          {theme.icon}
        </span>

        <span className="relative flex-1 text-[13px] leading-snug font-bold max-w-[260px]">
          {shown.message}
        </span>

        <button
          onClick={clearToast}
          aria-label={isBn ? 'বন্ধ করুন' : 'Close'}
          className="relative shrink-0 w-7 h-7 rounded-full bg-black/5 border border-black/10 hover:bg-black/10 opacity-70 hover:opacity-100 transition-all hover:rotate-90 duration-300 cursor-pointer flex items-center justify-center"
        >
          <X className="w-3.5 h-3.5" />
        </button>

        {/* auto-dismiss progress */}
        {!leaving && (
          <span className="absolute left-0 bottom-0 h-[3px] w-full bg-black/5 overflow-hidden">
            <span className={`animate-toast-progress block h-full w-full origin-left ${theme.bar}`} />
          </span>
        )}
      </div>
    </div>
  );
};
