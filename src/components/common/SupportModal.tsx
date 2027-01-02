import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  Headphones,
  MessageCircle,
  Mail,
  Phone,
  Copy,
  Check,
  ExternalLink,
  ShieldCheck,
  Clock,
  Sparkles,
  UserCheck
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

interface SupportModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SupportModal: React.FC<SupportModalProps> = ({ isOpen, onClose }) => {
  const { userPreferences, setToast } = useApp();
  const isDark = (userPreferences.theme === 'dark' || userPreferences.theme === 'sapphire');
  const isBn = userPreferences.language === 'bn';

  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [isClosing, setIsClosing] = useState(false);

  const requestClose = () => {
    if (isClosing) return;
    const reduced = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) { onClose(); return; }
    setIsClosing(true);
    window.setTimeout(() => { setIsClosing(false); onClose(); }, 220);
  };

  // Lock body scroll and listen for Escape key when modal is open
  useEffect(() => {
    if (!isOpen) return;
    setIsClosing(false);

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        requestClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const whatsappNumber = '01620473754';
  const internationalWhatsapp = '+8801620473754';
  const supportEmail = 'mdashiqislam2022@gmail.com';

  const handleCopy = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setToast({
      message: isBn ? `${text} কপি করা হয়েছে!` : `Copied ${text} to clipboard!`,
      type: 'success'
    });
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const whatsappUrl = `https://wa.me/8801620473754?text=${encodeURIComponent(
    isBn
      ? 'হ্যালো আশিক, Outlet Workflow অ্যাপ্লিকেশন সম্পর্কে আমার সহায়তা প্রয়োজন।'
      : 'Hello Ashiq, I need support regarding Outlet Workflow Application.'
  )}`;
  const mailtoUrl = `mailto:${supportEmail}?subject=${encodeURIComponent(
    isBn ? 'Outlet Workflow - সরাসরি সহায়তার অনুরোধ' : 'Outlet Workflow - Direct Support Request'
  )}&body=${encodeURIComponent(
    isBn
      ? 'হাই আশিক,\n\nOutlet Workflow পোর্টালে আমার কারিগরি / পরিচালনাগত সহায়তা প্রয়োজন।\n\nআউটলেটের নাম:\nসমস্যার বিবরণ:\n'
      : 'Hi Ashiq,\n\nI need technical / operational assistance with the Outlet Workflow portal.\n\nOutlet Name:\nIssue Details:\n'
  )}`;
    const gmailWebUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(
    supportEmail
  )}&su=${encodeURIComponent(
    isBn ? 'Outlet Workflow - সরাসরি সহায়তার অনুরোধ' : 'Outlet Workflow - Direct Support Request'
  )}&body=${encodeURIComponent(
    isBn
      ? 'হাই আশিক,\n\nOutlet Workflow পোর্টালে আমার কারিগরি / পরিচালনাগত সহায়তা প্রয়োজন।\n\nআউটলেটের নাম:\nসমস্যার বিবরণ:\n'
      : 'Hi Ashiq,\n\nI need technical / operational assistance with the Outlet Workflow portal.\n\nOutlet Name:\nIssue Details:\n'
  )}`;

  const modalContent = (
    <div 
      className={`fixed inset-0 z-[99999] flex items-center justify-center p-3 sm:p-5 bg-slate-950/55 backdrop-blur-sm overflow-y-auto ${isClosing ? 'support-backdrop-closing' : 'support-backdrop'}`}
      onClick={requestClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="support-modal-title"
    >
      <style>{`
        @keyframes support-backdrop-in { from { opacity: 0; } to { opacity: 1; } }
        @keyframes support-backdrop-out { from { opacity: 1; } to { opacity: 0; } }
        @keyframes support-panel-in {
          0% { opacity: 0; transform: translateY(22px) scale(0.95); }
          60% { opacity: 1; transform: translateY(-3px) scale(1.006); }
          100% { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes support-panel-out {
          from { opacity: 1; transform: translateY(0) scale(1); }
          to { opacity: 0; transform: translateY(16px) scale(0.95); }
        }
        @keyframes support-card-in {
          from { opacity: 0; transform: translateY(12px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .support-backdrop { animation: support-backdrop-in 0.22s ease-out both; }
        .support-backdrop-closing { animation: support-backdrop-out 0.21s ease-in both; }
        .support-panel { animation: support-panel-in 0.38s cubic-bezier(0.22, 1, 0.36, 1) both; will-change: transform, opacity; }
        .support-panel-closing { animation: support-panel-out 0.21s ease-in both; will-change: transform, opacity; }
        .support-card { animation: support-card-in 0.42s cubic-bezier(0.22, 1, 0.36, 1) both; }
        @media (prefers-reduced-motion: reduce) {
          .support-backdrop, .support-backdrop-closing, .support-panel, .support-panel-closing, .support-card { animation-duration: 0.01s; }
        }
      `}</style>
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-lg my-auto rounded-[26px] border shadow-2xl overflow-hidden ${isClosing ? 'support-panel-closing' : 'support-panel'} ${
          isDark
            ? 'bg-[#0B2422] border-[#24443F]/80 text-white'
            : 'bg-[#FFFEFA] border-[#DCEFEA] text-[#0B2422]'
        }`}
      >
        {/* Header */}
        <div className="relative px-5 sm:px-6 py-5 bg-gradient-to-r from-emerald-600 via-teal-600 to-teal-700 text-white overflow-hidden flex items-center justify-between">
          <div className="absolute -right-8 -top-12 w-36 h-36 rounded-full bg-white/10 pointer-events-none" />
          <div className="absolute right-20 -bottom-14 w-28 h-28 rounded-full bg-white/10 pointer-events-none" />
          <div className="relative flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-white/15 border border-white/25 backdrop-blur flex items-center justify-center text-white shadow-lg shrink-0">
              <Headphones className="w-6 h-6" />
            </div>
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-emerald-100">{isBn ? 'সরাসরি সহায়তা' : 'Direct Support'}</p>
              <h2 id="support-modal-title" className="text-base sm:text-lg font-black tracking-tight leading-tight">
                <span>{isBn ? 'সহায়তা ও যোগাযোগ কেন্দ্র' : 'Direct Support & Helpdesk'}</span>
              </h2>
              <p className="text-xs text-emerald-50/90 mt-0.5">
                {isBn
                  ? 'সরাসরি ডেভেলপার আশিকের সাথে যোগাযোগ করুন'
                  : 'Contact lead developer Ashiq for immediate assistance'}
              </p>
            </div>
          </div>
          <button
            onClick={requestClose}
            aria-label={isBn ? 'সহায়তা মডাল বন্ধ করুন' : 'Close support modal'}
            className="relative w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 hover:rotate-90 transition-all duration-300 flex items-center justify-center cursor-pointer shrink-0 text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-4 sm:p-6 space-y-4 sm:space-y-5">
          {/* Card 1: WhatsApp Support */}
          <div
            className={`support-card p-4 rounded-2xl border transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg ${
              isDark
                ? 'bg-[#12312E]/60 border-teal-500/30 hover:border-teal-500/60'
                : 'bg-teal-50/50 border-teal-200 hover:border-teal-400 shadow-2xs'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-emerald-400 to-teal-600 text-white flex items-center justify-center shadow-lg shadow-teal-500/30 shrink-0">
                  <MessageCircle className="w-6 h-6" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-sm font-black text-[#0B2422] dark:text-white truncate">
                      {isBn ? 'হোয়াটসঅ্যাপ সরাসরি চ্যাট' : 'Direct WhatsApp Support'}
                    </h3>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-teal-500/20 text-teal-600 dark:text-teal-300 font-mono shrink-0">
                      {isBn ? 'দ্রুত উত্তর' : 'Fast Reply'}
                    </span>
                  </div>
                  <p className="text-xs font-mono font-bold text-teal-600 dark:text-teal-400 mt-0.5">
                    {whatsappNumber} ({internationalWhatsapp})
                  </p>
                </div>
              </div>

              {/* Copy button */}
              <button
                onClick={() => handleCopy(whatsappNumber, 'wa')}
                title={isBn ? 'WhatsApp নম্বর কপি করুন' : 'Copy WhatsApp Number'}
                className={`p-2 rounded-xl border transition-colors cursor-pointer shrink-0 ${
                  isDark
                    ? 'bg-[#12312E] hover:bg-[#24443F] border-[#24443F] text-[#BFE0D8]'
                    : 'bg-[#FFFEFA] hover:bg-[#E8F4F1] border-[#DCEFEA] text-[#24443F]'
                }`}
              >
                {copiedKey === 'wa' ? (
                  <Check className="w-4 h-4 text-teal-500" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
              </button>
            </div>

            <div className="mt-3.5 flex items-center gap-2">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:brightness-110 hover:-translate-y-px active:scale-[0.99] text-white text-xs sm:text-sm font-bold shadow-lg shadow-teal-600/25 transition-all cursor-pointer select-none"
              >
                <MessageCircle className="w-4 h-4 shrink-0" />
                <span>{isBn ? 'হোয়াটসঅ্যাপে মেসেজ পাঠান' : 'Open WhatsApp Chat'}</span>
                <ExternalLink className="w-3.5 h-3.5 ml-0.5 opacity-80 shrink-0" />
              </a>
            </div>
          </div>

          {/* Card 2: Email Support */}
          <div
            className={`support-card p-4 rounded-2xl border transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg [animation-delay:90ms] ${
              isDark
                ? 'bg-[#12312E]/60 border-[#0F766E]/30 hover:border-[#0F766E]/60'
                : 'bg-[#E8F4F1]/50 border-[#BFE0D8] hover:border-[#2DD4BF] shadow-2xs'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white flex items-center justify-center shadow-lg shadow-indigo-500/30 shrink-0">
                  <Mail className="w-6 h-6" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-sm font-black text-[#0B2422] dark:text-white truncate">
                      {isBn ? 'ইমেইল সহায়তা' : 'Direct Email Support'}
                    </h3>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#0F766E]/20 text-[#0B3B39] dark:text-[#5EEAD4] font-mono shrink-0">
                      {isBn ? 'অফিসিয়াল' : 'Official'}
                    </span>
                  </div>
                  <p className="text-xs font-mono font-bold text-[#0B3B39] dark:text-[#2DD4BF] mt-0.5 break-all">
                    {supportEmail}
                  </p>
                </div>
              </div>

              {/* Copy button */}
              <button
                onClick={() => handleCopy(supportEmail, 'mail')}
                title={isBn ? 'সহায়তার ইমেইল কপি করুন' : 'Copy Support Email'}
                className={`p-2 rounded-xl border transition-colors cursor-pointer shrink-0 ${
                  isDark
                    ? 'bg-[#12312E] hover:bg-[#24443F] border-[#24443F] text-[#BFE0D8]'
                    : 'bg-[#FFFEFA] hover:bg-[#E8F4F1] border-[#DCEFEA] text-[#24443F]'
                }`}
              >
                {copiedKey === 'mail' ? (
                  <Check className="w-4 h-4 text-teal-500" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
              </button>
            </div>

            <div className="mt-3.5 flex items-center gap-2">
              <a
                              
                href={gmailWebUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:brightness-110 hover:-translate-y-px active:scale-[0.99] text-white text-xs sm:text-sm font-bold shadow-lg shadow-indigo-600/25 transition-all cursor-pointer select-none"
              >
                <Mail className="w-4 h-4 shrink-0" />
                <span>{isBn ? 'ইমেইল পাঠান' : 'Send Support Email'}</span>
                <ExternalLink className="w-3.5 h-3.5 ml-0.5 opacity-80 shrink-0" />
              </a>
            </div>
          </div>

          {/* Lead Developer Info */}
          <div
            className={`support-card [animation-delay:180ms] p-3.5 rounded-2xl border flex items-center justify-between gap-2 text-xs ${
              isDark ? 'bg-[#062B29]/40 border-[#12312E] text-[#7FA8A2]' : 'bg-[#E8F4F1]/70 border-[#DCEFEA] text-[#3F5F5B]'
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              <UserCheck className="w-4 h-4 text-teal-500 shrink-0" />
              <div className="min-w-0">
                <span className="font-bold text-[#0B2422] dark:text-white block truncate">
                  {isBn ? 'প্রধান প্রকৌশলী: Mohammad Ashiqul Islam (Ashiq)' : 'Lead Engineer: Mohammad Ashiqul Islam (Ashiq)'}
                </span>
                <p className="text-[11px] text-[#7FA8A2] truncate">
                  {isBn ? 'অ্যাপ্লিকেশন আর্কিটেকচার ও আউটলেট সিস্টেম ডেভেলপমেন্ট' : 'Application Architecture & Outlet System Development'}
                </p>
              </div>
            </div>
            <div className="text-[11px] font-semibold text-teal-600 dark:text-teal-400 font-mono flex items-center gap-1 shrink-0">
              <span className="w-2 h-2 rounded-full bg-teal-500 inline-block animate-pulse"></span>
              {isBn ? 'অনলাইন' : 'Online'}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div
          className={`px-5 sm:px-6 py-3.5 border-t flex items-center justify-between text-xs ${
            isDark ? 'bg-[#0B2422]/90 border-[#12312E]' : 'bg-[#F4FAF8] border-[#E8F4F1]'
          }`}
        >
          <span className="text-[11px] text-[#7FA8A2] font-medium truncate">
            {isBn ? 'Outlet Workflow v2.4 • ডেভেলপ করেছেন Ashiq' : 'Outlet Workflow v2.4 • Developed by Ashiq'}
          </span>
          <button
            onClick={requestClose}
            className={`px-4 py-1.5 rounded-xl text-xs font-bold transition-all hover:-translate-y-px cursor-pointer shrink-0 ${
              isDark
                ? 'bg-[#12312E] hover:bg-[#24443F] text-[#DCEFEA]'
                : 'bg-[#DCEFEA] hover:bg-[#BFE0D8] text-[#12312E]'
            }`}
          >
            {isBn ? 'বন্ধ করুন' : 'Close'}
          </button>
        </div>
      </div>
    </div>
  );

  if (typeof document === 'undefined') return null;
  return createPortal(modalContent, document.body);
};

