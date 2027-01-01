import React, { useRef, useState } from 'react';
import { Flame, AlertTriangle, ShieldAlert, X, User, Hash, Layers, CalendarDays, Clock3 } from 'lucide-react';
import { ChequeCardEntry, ChequeBookRecord, DebitCardRecord } from '../../types';
import { useApp } from '../../context/AppContext';
import { CustomDatePicker } from '../common/CustomDatePicker';

interface DestructionModalProps {
  entry: ChequeCardEntry | null;
  onClose: () => void;
  onConfirm: (destructionDate: string, reason: string) => void;
  isDark: boolean;
  daysInVault: number;
}

export const DestructionModal: React.FC<DestructionModalProps> = ({ entry, onClose, onConfirm, isDark, daysInVault }) => {
  const { userPreferences } = useApp();
  const isBn = userPreferences.language === 'bn';
  const todayStr = new Date().toISOString().split('T')[0];
  const [destructionDate, setDestructionDate] = useState<string>(todayStr);
  const [reason, setReason] = useState<string>(
    isBn ? `মেয়াদ ৯০+ দিন অতিক্রম করেছে (ভল্টে ${daysInVault} দিন)। SOP তত্ত্বাবধানে শারীরিকভাবে ছিঁড়ে ধ্বংস করা হয়েছে।` : `Validity crossed 90+ days (${daysInVault} days in vault). Physically shredded and destroyed under SOP supervision.`
  );
  const [isClosing, setIsClosing] = useState(false);
  const closingRef = useRef(false);

  if (!entry) return null;

  const isCheque = entry.type === 'CHEQUE';
  const nameOrTitle = isCheque ? (entry as ChequeBookRecord).accountTitle : (entry as DebitCardRecord).cardName;
  const daysOverdue = Math.max(0, daysInVault - 90);
  const reduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  const closeWith = (action: () => void) => {
    if (closingRef.current) return;
    closingRef.current = true;
    setIsClosing(true);
    window.setTimeout(action, reduced ? 10 : 210);
  };

  const detail = (icon: React.ReactNode, label: string, value: React.ReactNode, mono = false) => (
    <div className={`rounded-2xl border px-3.5 py-3 ${isDark ? 'bg-[#12312E]/70 border-[#24443F]' : 'bg-[#F4FAF8] border-[#DCEFEA]'}`}>
      <span className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wide text-[#5B7A76] dark:text-[#7FA8A2]">{icon}{label}</span>
      <span className={`mt-1 block text-[13px] font-extrabold break-words ${mono ? 'font-mono tracking-wide' : ''} ${isDark ? 'text-white' : 'text-[#0B2422]'}`}>{value}</span>
    </div>
  );

  return (
    <div
      id="destruction-modal-backdrop"
      onClick={() => closeWith(onClose)}
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2B0605]/60 backdrop-blur-sm no-print ${isClosing ? 'destroy-backdrop-closing' : 'destroy-backdrop'}`}
    >
      <style>{`
        @keyframes destroy-backdrop-in { from { opacity: 0; } to { opacity: 1; } }
        @keyframes destroy-backdrop-out { from { opacity: 1; } to { opacity: 0; } }
        @keyframes destroy-panel-in {
          0% { opacity: 0; transform: translateY(18px) scale(0.96); }
          60% { opacity: 1; transform: translateY(-2px) scale(1.005); }
          100% { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes destroy-panel-out {
          from { opacity: 1; transform: translateY(0) scale(1); }
          to { opacity: 0; transform: translateY(14px) scale(0.96); }
        }
        .destroy-backdrop { animation: destroy-backdrop-in 0.22s ease-out both; }
        .destroy-backdrop-closing { animation: destroy-backdrop-out 0.21s ease-in both; }
        .destroy-panel { animation: destroy-panel-in 0.32s cubic-bezier(0.22, 1, 0.36, 1) both; will-change: transform, opacity; }
        .destroy-panel-closing { animation: destroy-panel-out 0.21s ease-in both; will-change: transform, opacity; }
        @media (prefers-reduced-motion: reduce) {
          .destroy-backdrop, .destroy-backdrop-closing, .destroy-panel, .destroy-panel-closing { animation-duration: 0.01s; }
        }
      `}</style>
      <div
        id="destruction-modal-content"
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-[26px] shadow-2xl ${isClosing ? 'destroy-panel-closing' : 'destroy-panel'} ${isDark ? 'bg-[#16202F] text-white' : 'bg-white text-[#0B2422]'}`}
      >
        {/* Header */}
        <div className="relative overflow-hidden rounded-t-[26px] bg-gradient-to-br from-[#7F1D1D] via-[#B42318] to-[#E5484D] px-5 py-4 text-white">
          <div className="pointer-events-none absolute -right-8 -top-10 h-32 w-32 rounded-full bg-white/10" />
          <div className="pointer-events-none absolute -bottom-12 right-20 h-24 w-24 rounded-full bg-white/10" />
          <div className="relative flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white/15 ring-1 ring-white/25 backdrop-blur">
              <Flame className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-black uppercase tracking-[0.18em] text-white/75">{isBn ? '৯০+ দিনের মেয়াদ • SOP' : '90+ Days Expiry • SOP'}</p>
              <h3 className="mt-0.5 text-base font-black leading-snug">{isBn ? 'সম্পদ শারীরিকভাবে ধ্বংসের রেকর্ড' : 'Record Asset Physical Destruction'}</h3>
              <p className="mt-0.5 text-[11px] font-semibold text-white/85">{isBn ? 'মেয়াদোত্তীর্ণ ভল্ট চালান ধ্বংসের অপরিবর্তনীয় রেকর্ড রাখুন' : 'Log irreversible destruction of expired vault consignments'}</p>
            </div>
            <button id="close-destruction-modal-btn" onClick={() => closeWith(onClose)} title={isBn ? 'বন্ধ করুন' : 'Close'} aria-label={isBn ? 'বন্ধ করুন' : 'Close'} className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full bg-white/15 ring-1 ring-white/25 transition hover:bg-white/25">
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="relative mt-3 flex flex-wrap gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-[11px] font-black text-[#B42318]"><AlertTriangle className="h-3.5 w-3.5" />{isBn ? 'সংরক্ষণের মেয়াদ শেষ' : 'Retention Period Expired'}</span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-black ring-1 ring-white/30">+{daysOverdue} {isBn ? 'দিন বেশি' : 'days past 90d limit'}</span>
          </div>
        </div>

        <div className="space-y-4 px-5 py-4">
          {/* Time in vault */}
          <div>
            <p className="mb-2 flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wide text-[#5B7A76] dark:text-[#7FA8A2]"><Clock3 className="h-3.5 w-3.5 text-red-500" />{isBn ? 'ভল্টে থাকার সময়' : 'Time in Vault'}</p>
            <div className="grid grid-cols-2 gap-2.5">
              {detail(<CalendarDays className="h-3 w-3" />, isBn ? 'স্টেশনে গৃহীত' : 'Received on Station', entry.receivedDate, true)}
              <div className={`rounded-2xl border px-3.5 py-3 ${isDark ? 'bg-red-500/10 border-red-500/30' : 'bg-red-50 border-red-200'}`}>
                <span className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wide text-red-500"><Clock3 className="h-3 w-3" />{isBn ? 'ভল্টে মোট সময়' : 'Total Time in Vault'}</span>
                <span className="mt-1 block text-[13px] font-black text-red-600 dark:text-red-400">{daysInVault} {isBn ? 'দিন' : 'days'}</span>
              </div>
            </div>
          </div>

          {/* Consignment details */}
          <div>
            <p className="mb-2 flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wide text-[#5B7A76] dark:text-[#7FA8A2]"><Layers className="h-3.5 w-3.5 text-teal-600" />{isBn ? 'চালানের বিবরণ' : 'Consignment Details'}</p>
            <div className="grid grid-cols-2 gap-2.5">
              {detail(<User className="h-3 w-3" />, isBn ? 'গ্রাহকের নাম / শিরোনাম' : 'Customer Name / Title', nameOrTitle)}
              {detail(<Hash className="h-3 w-3" />, isBn ? 'অ্যাকাউন্ট নম্বর' : 'Account Number', entry.accountNumber, true)}
              {detail(<Layers className="h-3 w-3" />, isBn ? 'সম্পদের ধরন' : 'Asset Type', isCheque ? (isBn ? 'চেক বই' : 'Cheque Book') : (isBn ? 'ডেবিট কার্ড' : 'Debit Card'))}
              {detail(<Hash className="h-3 w-3" />, isBn ? 'বিবরণ / CCH' : 'Specifications / CCH', isCheque
                ? (isBn ? `${(entry as ChequeBookRecord).leafCount} পাতা (${(entry as ChequeBookRecord).startCchNumber} - ${(entry as ChequeBookRecord).endCchNumber})` : `${(entry as ChequeBookRecord).leafCount} LVS (${(entry as ChequeBookRecord).startCchNumber} - ${(entry as ChequeBookRecord).endCchNumber})`)
                : (entry as DebitCardRecord).cardType || (isBn ? 'ডেবিট কার্ড' : 'Debit Card'), true)}
            </div>
          </div>

          {/* Date */}
          <div>
            <CustomDatePicker
              value={destructionDate}
              onChange={setDestructionDate}
              label={isBn ? 'ধ্বংস কার্যকর করার তারিখ' : 'Destruction Execution Date'}
              required
              isDark={isDark}
            />
            <p className="mt-1 text-[10px] font-semibold text-[#7FA8A2]">{isBn ? 'যে তারিখে জিনিসটি ধ্বংস করা হয়েছে' : 'Exact date item was destroyed'}</p>
          </div>

          {/* Reason */}
          <div>
            <label className="mb-1.5 flex items-center gap-1.5 text-xs font-black text-[#24443F] dark:text-[#BFE0D8]">
              <ShieldAlert className="h-3.5 w-3.5 text-red-500" />
              {isBn ? 'ধ্বংসের কারণ ও কমপ্লায়েন্স নোট' : 'Destruction Reason & Compliance Note'}
            </label>
            <textarea
              id="destruction-reason-input"
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder={isBn ? 'উদাঃ ৯০ দিনের বেশি সময় ধরে সংগ্রহ করা হয়নি। SOP নির্দেশিকা অনুযায়ী ছিদ্র করে ধ্বংস করা হয়েছে।' : 'e.g. Uncollected for >90 days. Perforated and destroyed per SOP guidelines.'}
              className={`w-full resize-none rounded-2xl border px-3.5 py-3 text-[13px] font-semibold leading-relaxed shadow-inner outline-none transition focus:ring-2 focus:ring-red-400/50 ${
                isDark
                  ? 'border-red-500/30 bg-red-500/10 text-red-50 placeholder:text-red-200/50'
                  : 'border-rose-200 bg-gradient-to-br from-rose-50 to-amber-50 text-[#5B2118] placeholder:text-[#A8766B]'
              }`}
            />
          </div>
        </div>

        {/* Actions */}
        <div className={`flex items-center justify-end gap-2.5 border-t px-5 py-3.5 ${isDark ? 'border-slate-700' : 'border-slate-100'}`}>
          <button id="cancel-destruction-btn" type="button" onClick={() => closeWith(onClose)} className={`cursor-pointer rounded-full border px-4 py-2.5 text-xs font-bold transition ${isDark ? 'border-slate-600 text-slate-200 hover:bg-slate-800' : 'border-slate-300 text-slate-700 hover:bg-slate-100'}`}>
            {isBn ? 'বাতিল' : 'Cancel'}
          </button>
          <button id="confirm-destruction-btn" type="button" onClick={() => closeWith(() => onConfirm(destructionDate, reason))} className="flex cursor-pointer items-center gap-1.5 rounded-full bg-gradient-to-r from-[#B42318] to-[#E5484D] px-4 py-2.5 text-xs font-black text-white shadow-md shadow-red-600/25 transition hover:brightness-110 active:scale-[0.98]">
            <Flame className="h-4 w-4" />
            <span>{isBn ? 'শারীরিক ধ্বংস নিশ্চিত করুন' : 'Confirm Physical Destruction'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
