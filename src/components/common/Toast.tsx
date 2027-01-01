import React, { useEffect, useRef, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { playToastSound } from '../../lib/toastSound';

type ToastType = 'success' | 'error' | 'info';

interface ShownToast {
  message: string;
  type: ToastType;
  key: number;
}

const EXIT_MS = 320;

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
      setShown({ message: toastMessage.message, type, key: counterRef.current });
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

  const theme =
    shown.type === 'success'
      ? {
          shell:
            'bg-gradient-to-r from-[#0B3B39] via-[#0B5E52] to-[#0F766E] shadow-[0_18px_40px_-12px_rgba(15,118,110,0.65)]',
          icon: <CheckCircle2 className="w-5 h-5 text-[#5EEAD4]" />,
          bar: 'bg-[#2DD4BF]',
        }
      : shown.type === 'error'
        ? {
            shell:
              'bg-gradient-to-r from-[#4C0519] via-[#881337] to-[#BE123C] shadow-[0_18px_40px_-12px_rgba(190,18,60,0.6)]',
            icon: <AlertCircle className="w-5 h-5 text-[#FDA4AF]" />,
            bar: 'bg-[#FB7185]',
          }
        : {
            shell:
              'bg-gradient-to-r from-[#0B2A4A] via-[#0E4A6E] to-[#0F766E] shadow-[0_18px_40px_-12px_rgba(14,116,144,0.6)]',
            icon: <Info className="w-5 h-5 text-[#7DD3FC]" />,
            bar: 'bg-[#38BDF8]',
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
        className={`relative overflow-hidden flex items-center gap-3 pl-3 pr-2.5 py-3 rounded-[20px] text-white border border-white/15 backdrop-blur-md ${theme.shell}`}
      >
        {/* soft glass highlights */}
        <span className="pointer-events-none absolute -top-10 -right-6 w-28 h-28 rounded-full bg-white/10 blur-xl" />
        <span className="pointer-events-none absolute -bottom-12 left-10 w-24 h-24 rounded-full bg-white/5 blur-xl" />

        <span className="animate-toast-icon relative shrink-0 w-9 h-9 rounded-full bg-white/12 border border-white/20 flex items-center justify-center shadow-inner">
          {theme.icon}
        </span>

        <span className="relative flex-1 text-[13px] leading-snug font-semibold max-w-sm">
          {shown.message}
        </span>

        <button
          onClick={clearToast}
          aria-label={isBn ? 'বন্ধ করুন' : 'Close'}
          className="relative shrink-0 w-7 h-7 rounded-full bg-white/10 border border-white/15 hover:bg-white/20 text-white/80 hover:text-white transition-all hover:rotate-90 duration-300 cursor-pointer flex items-center justify-center"
        >
          <X className="w-3.5 h-3.5" />
        </button>

        {/* auto-dismiss progress */}
        {!leaving && (
          <span className="absolute left-0 bottom-0 h-[3px] w-full bg-white/10 overflow-hidden">
            <span className={`animate-toast-progress block h-full w-full origin-left ${theme.bar}`} />
          </span>
        )}
      </div>
    </div>
  );
};
