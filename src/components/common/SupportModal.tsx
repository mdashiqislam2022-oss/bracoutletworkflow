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
  const isDark = userPreferences.theme === 'dark';
  const isBn = userPreferences.language === 'bn';

  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Lock body scroll and listen for Escape key when modal is open
  useEffect(() => {
    if (!isOpen) return;

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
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
      className="fixed inset-0 z-[99999] flex items-center justify-center p-3 sm:p-5 bg-[#062B29]/75 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-200"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="support-modal-title"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-lg my-auto rounded-3xl border shadow-2xl overflow-hidden transition-all transform scale-100 ${
          isDark
            ? 'bg-[#0B2422] border-[#24443F]/80 text-white'
            : 'bg-[#FFFEFA] border-[#DCEFEA] text-[#0B2422]'
        }`}
      >
        {/* Header */}
        <div
          className={`px-5 sm:px-6 py-4 sm:py-5 border-b flex items-center justify-between ${
            isDark ? 'bg-[#0B2422]/90 border-[#12312E]' : 'bg-[#F4FAF8]/90 border-[#E8F4F1]'
          }`}
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-teal-500/15 border border-teal-500/30 flex items-center justify-center text-teal-500 shadow-xs shrink-0">
              <Headphones className="w-5 h-5" />
            </div>
            <div>
              <h2 id="support-modal-title" className="text-base sm:text-lg font-black tracking-tight flex items-center gap-2">
                <span>{isBn ? 'সহায়তা ও যোগাযোগ কেন্দ্র' : 'Direct Support & Helpdesk'}</span>
              </h2>
              <p className="text-xs text-[#5B7A76] dark:text-[#7FA8A2]">
                {isBn
                  ? 'সরাসরি ডেভেলপার আশিকের সাথে যোগাযোগ করুন'
                  : 'Contact lead developer Ashiq for immediate assistance'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label={isBn ? 'সহায়তা মডাল বন্ধ করুন' : 'Close support modal'}
            className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
              isDark ? 'hover:bg-[#12312E] text-[#7FA8A2]' : 'hover:bg-[#DCEFEA] text-[#5B7A76]'
            }`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-4 sm:p-6 space-y-4 sm:space-y-5">
          {/* Card 1: WhatsApp Support */}
          <div
            className={`p-4 rounded-2xl border transition-all ${
              isDark
                ? 'bg-[#12312E]/60 border-teal-500/30 hover:border-teal-500/60'
                : 'bg-teal-50/50 border-teal-200 hover:border-teal-400 shadow-2xs'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 rounded-2xl bg-teal-500 text-white flex items-center justify-center shadow-md shrink-0">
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
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-500 active:scale-[0.99] text-white text-xs sm:text-sm font-bold shadow-md transition-all cursor-pointer select-none"
              >
                <MessageCircle className="w-4 h-4 shrink-0" />
                <span>{isBn ? 'হোয়াটসঅ্যাপে মেসেজ পাঠান' : 'Open WhatsApp Chat'}</span>
                <ExternalLink className="w-3.5 h-3.5 ml-0.5 opacity-80 shrink-0" />
              </a>
            </div>
          </div>

          {/* Card 2: Email Support */}
          <div
            className={`p-4 rounded-2xl border transition-all ${
              isDark
                ? 'bg-[#12312E]/60 border-[#0F766E]/30 hover:border-[#0F766E]/60'
                : 'bg-[#E8F4F1]/50 border-[#BFE0D8] hover:border-[#2DD4BF] shadow-2xs'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 rounded-2xl bg-[#0F766E] text-white flex items-center justify-center shadow-md shrink-0">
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
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#0B3B39] hover:bg-[#0F766E] active:scale-[0.99] text-white text-xs sm:text-sm font-bold shadow-md transition-all cursor-pointer select-none"
              >
                <Mail className="w-4 h-4 shrink-0" />
                <span>{isBn ? 'ইমেইল পাঠান' : 'Send Support Email'}</span>
                <ExternalLink className="w-3.5 h-3.5 ml-0.5 opacity-80 shrink-0" />
              </a>
            </div>
          </div>

          {/* Lead Developer Info */}
          <div
            className={`p-3.5 rounded-2xl border flex items-center justify-between gap-2 text-xs ${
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
            onClick={onClose}
            className={`px-4 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer shrink-0 ${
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

