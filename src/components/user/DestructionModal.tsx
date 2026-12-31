import React, { useState } from 'react';
import { Flame, Calendar, AlertTriangle, ShieldAlert, X } from 'lucide-react';
import { ChequeCardEntry, ChequeBookRecord, DebitCardRecord } from '../../types';
import { useApp } from '../../context/AppContext';

interface DestructionModalProps {
  entry: ChequeCardEntry | null;
  onClose: () => void;
  onConfirm: (destructionDate: string, reason: string) => void;
  isDark: boolean;
  daysInVault: number;
}

export const DestructionModal: React.FC<DestructionModalProps> = ({
  entry,
  onClose,
  onConfirm,
  isDark,
  daysInVault
}) => {
  const { userPreferences } = useApp();
  const isBn = userPreferences.language === 'bn';
  const todayStr = new Date().toISOString().split('T')[0];
  const [destructionDate, setDestructionDate] = useState<string>(todayStr);
  const [reason, setReason] = useState<string>(
    isBn ? `মেয়াদ ৯০+ দিন অতিক্রম করেছে (ভল্টে ${daysInVault} দিন)। SOP তত্ত্বাবধানে শারীরিকভাবে ছিঁড়ে ধ্বংস করা হয়েছে।` : `Validity crossed 90+ days (${daysInVault} days in vault). Physically shredded and destroyed under SOP supervision.`
  );

  if (!entry) return null;

  const isCheque = entry.type === 'CHEQUE';
  const nameOrTitle = isCheque
    ? (entry as ChequeBookRecord).accountTitle
    : (entry as DebitCardRecord).cardName;
  const daysOverdue = Math.max(0, daysInVault - 90);

  return (
    <div
      id="destruction-modal-backdrop"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#062B29]/65 backdrop-blur-xs animate-in fade-in duration-150 no-print"
    >
      <div
        id="destruction-modal-content"
        className={`w-full max-w-lg rounded-3xl border shadow-2xl p-6 transition-all animate-in zoom-in-95 duration-150 ${
          isDark
            ? 'bg-[#0B2422] border-teal-900/60 text-white'
            : 'bg-[#FFFEFA] border-teal-200 text-[#0B2422]'
        }`}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b pb-4 mb-4 border-[#DCEFEA] dark:border-[#12312E]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-red-500/15 text-red-600 dark:text-red-400 flex items-center justify-center font-bold shrink-0">
              <Flame className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-black text-[#0B2422] dark:text-white flex items-center gap-2">
                <span>{isBn ? 'সম্পদ শারীরিকভাবে ধ্বংসের রেকর্ড করুন' : 'Record Asset Physical Destruction'}</span>
                <span className="px-2 py-0.5 rounded-md text-[10px] font-black bg-red-500/15 text-red-600 dark:text-red-400 border border-red-500/30">
                  {isBn ? '৯০+ দিনের মেয়াদ SOP' : '90+ Days Expiry SOP'}
                </span>
              </h3>
              <p className="text-[11px] font-semibold text-[#5B7A76]">
                {isBn ? 'মেয়াদোত্তীর্ণ ভল্ট চালান ধ্বংসের অপরিবর্তনীয় রেকর্ড রাখুন' : 'Log irreversible destruction of expired vault consignments'}
              </p>
            </div>
          </div>
          <button
            id="close-destruction-modal-btn"
            onClick={onClose}
            title={isBn ? 'বন্ধ করুন' : 'Close'}
            aria-label={isBn ? 'বন্ধ করুন' : 'Close'}
            className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-[#E8F4F1] dark:hover:bg-[#12312E] text-[#7FA8A2] hover:text-[#3F5F5B] dark:hover:text-[#DCEFEA] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Real-time Days Overdue Alert Box */}
        <div className="p-3.5 rounded-2xl bg-red-500/10 border border-red-500/25 mb-4">
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="font-bold text-red-700 dark:text-red-300 flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              <span>{isBn ? 'সংরক্ষণের মেয়াদ শেষ' : 'Retention Period Expired'}</span>
            </span>
            <span className="px-2.5 py-0.5 rounded-full font-mono text-[11px] font-black bg-red-600 text-white shadow-xs">
              +{daysOverdue} {isBn ? 'দিন, ৯০ দিনের সীমা অতিক্রম' : 'Days Past 90d Limit'}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2 text-[11px] mt-2 pt-2 border-t border-red-500/20 text-red-800 dark:text-red-200">
            <div>
              <span className="text-[#5B7A76] dark:text-[#7FA8A2] block text-[10px]">{isBn ? 'স্টেশনে গৃহীত:' : 'Received on Station:'}</span>
              <span className="font-mono font-extrabold">{entry.receivedDate}</span>
            </div>
            <div>
              <span className="text-[#5B7A76] dark:text-[#7FA8A2] block text-[10px]">{isBn ? 'ভল্টে মোট সময়:' : 'Total Time in Vault:'}</span>
              <span className="font-mono font-extrabold text-red-600 dark:text-red-400">
                {daysInVault} {isBn ? 'দিন সক্রিয়' : 'Days Active'}
              </span>
            </div>
          </div>
        </div>

        {/* Consignment Target Details */}
        <div className="space-y-3 text-xs mb-4">
          <div className="p-3.5 rounded-2xl bg-[#F4FAF8] dark:bg-[#0B2422] border border-[#DCEFEA] dark:border-[#12312E] grid grid-cols-2 gap-2.5 font-medium">
            <div>
              <span className="text-[10px] text-[#5B7A76] block">{isBn ? 'গ্রাহকের নাম / শিরোনাম:' : 'Customer Name / Title:'}</span>
              <span className="font-extrabold text-[#0B2422] dark:text-white text-xs">{nameOrTitle}</span>
            </div>
            <div>
              <span className="text-[10px] text-[#5B7A76] block">{isBn ? 'অ্যাকাউন্ট নম্বর:' : 'Account Number:'}</span>
              <span className="font-mono font-extrabold text-[#0B2422] dark:text-white text-xs">
                {entry.accountNumber}
              </span>
            </div>
            <div>
              <span className="text-[10px] text-[#5B7A76] block">{isBn ? 'সম্পদের শ্রেণিবিন্যাস:' : 'Asset Classification:'}</span>
              <span className="font-bold text-[#12312E] dark:text-[#DCEFEA]">
                {isCheque ? (isBn ? 'চেক বইয়ের চালান' : 'Cheque Book Consignment') : (isBn ? 'ডেবিট কার্ডের চালান' : 'Debit Card Consignment')}
              </span>
            </div>
            <div>
              <span className="text-[10px] text-[#5B7A76] block">{isBn ? 'বিবরণ / CCH:' : 'Specifications / CCH:'}</span>
              <span className="font-mono font-bold text-[#12312E] dark:text-[#DCEFEA] text-[11px]">
                {isCheque
                  ? isBn ? `${(entry as ChequeBookRecord).leafCount} পাতা (${(entry as ChequeBookRecord).startCchNumber} - ${(entry as ChequeBookRecord).endCchNumber})` : `${(entry as ChequeBookRecord).leafCount} LVS (${(entry as ChequeBookRecord).startCchNumber} - ${(entry as ChequeBookRecord).endCchNumber})`
                  : (entry as DebitCardRecord).cardType || (isBn ? 'ডেবিট কার্ড' : 'Debit Card')}
              </span>
            </div>
          </div>

          {/* Destruction Date Picker */}
          <div>
            <label className="block text-xs font-bold mb-1.5 text-[#24443F] dark:text-[#BFE0D8] flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-teal-600" />
                <span>{isBn ? 'ধ্বংস কার্যকর করার তারিখ:' : 'Destruction Execution Date (Date Picker):'}</span>
              </span>
              <span className="text-[10px] font-normal text-[#7FA8A2]">{isBn ? 'যে তারিখে জিনিসটি ধ্বংস করা হয়েছে' : 'Exact date item was destroyed'}</span>
            </label>
            <input
              id="destruction-date-input"
              type="date"
              value={destructionDate}
              onChange={(e) => setDestructionDate(e.target.value)}
              className={`w-full px-3.5 py-2.5 rounded-xl border text-xs font-bold font-mono focus:outline-none focus:ring-2 transition-all ${
                isDark
                  ? 'bg-[#0B2422] border-[#24443F] focus:border-teal-600 text-white'
                  : 'bg-[#FFFEFA] border-[#BFE0D8] focus:border-teal-600 text-[#0B2422] shadow-2xs'
              }`}
            />
          </div>

          {/* Destruction Reason / Remarks */}
          <div>
            <label className="block text-xs font-bold mb-1.5 text-[#24443F] dark:text-[#BFE0D8] flex items-center gap-1.5">
              <ShieldAlert className="w-3.5 h-3.5 text-teal-600" />
              <span>{isBn ? 'ধ্বংসের কারণ ও কমপ্লায়েন্স নোট:' : 'Destruction Reason & Compliance Note:'}</span>
            </label>
            <textarea
              id="destruction-reason-input"
              rows={2}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder={isBn ? 'উদাঃ ৯০ দিনের বেশি সময় ধরে সংগ্রহ করা হয়নি। SOP নির্দেশিকা অনুযায়ী ছিদ্র করে ধ্বংস করা হয়েছে।' : 'e.g. Uncollected for >90 days. Perforated and destroyed per SOP guidelines.'}
              className={`w-full px-3.5 py-2 rounded-xl border text-xs font-medium focus:outline-none focus:ring-2 transition-all resize-none ${
                isDark
                  ? 'bg-[#0B2422] border-[#24443F] focus:border-teal-600 text-white placeholder:text-[#5B7A76]'
                  : 'bg-[#FFFEFA] border-[#BFE0D8] focus:border-teal-600 text-[#0B2422] placeholder:text-[#7FA8A2] shadow-2xs'
              }`}
            />
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#DCEFEA] dark:border-[#12312E]">
          <button
            id="cancel-destruction-btn"
            type="button"
            onClick={onClose}
            className={`px-4 py-2 rounded-xl text-xs font-bold border cursor-pointer transition-colors ${
              isDark
                ? 'border-[#24443F] text-[#BFE0D8] hover:bg-[#12312E]'
                : 'border-[#BFE0D8] text-[#24443F] hover:bg-[#E8F4F1]'
            }`}
          >
            {isBn ? 'বাতিল' : 'Cancel'}
          </button>
          <button
            id="confirm-destruction-btn"
            type="button"
            onClick={() => onConfirm(destructionDate, reason)}
            className="px-4 py-2 rounded-xl text-xs font-black bg-[#B42318] hover:bg-[#912018] text-white shadow-md cursor-pointer flex items-center gap-1.5 transition-colors"
          >
            <Flame className="w-4 h-4" />
            <span>{isBn ? 'শারীরিক ধ্বংস নিশ্চিত করুন' : 'Confirm Physical Destruction'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
