import React from 'react';
import { WorkSubmission } from '../../types';
import { useApp } from '../../context/AppContext';
import {
  X,
  Printer,
  CheckCircle2,
  Building2,
  Calendar,
  FileCheck,
  CreditCard,
  BookOpen,
  UserCheck,
  ShieldCheck,
  Share2
} from 'lucide-react';

interface ReceiptModalProps {
  submission: WorkSubmission;
  onClose: () => void;
}

export const ReceiptModal: React.FC<ReceiptModalProps> = ({ submission, onClose }) => {
  const { userPreferences } = useApp();
  const isBn = userPreferences.language === 'bn';
  const statusBn: Record<string, string> = {
    RECEIVED_AT_OUTLET: 'আউটলেটে গৃহীত',
    VERIFIED_AND_APPROVED: 'যাচাই ও অনুমোদিত',
    DELIVERED_TO_CUSTOMER: 'গ্রাহককে দেওয়া হয়েছে',
    IN_TRANSIT_TO_HUB: 'আঞ্চলিক হাবে পাঠানো হচ্ছে',
    REJECTED_ACTION_REQUIRED: 'প্রত্যাখ্যাত, ব্যবস্থা প্রয়োজন'
  };
  const categoryBn: Record<string, string> = {
    CHEQUE_BOOK_DISPATCH: 'চেক বই পাঠানো',
    DEBIT_CREDIT_CARD: 'ডেবিট / ক্রেডিট কার্ড',
    ACCOUNT_OPENING_DOCS: 'অ্যাকাউন্ট খোলার নথি',
    LOAN_KYC_VERIFICATION: 'লোন KYC যাচাইকরণ',
    REMITTANCE_CLEARANCE: 'রেমিট্যান্স ছাড়পত্র',
    MERCHANT_POS_SERVICES: 'মার্চেন্ট POS সেবা'
  };
  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#062B29]/40 backdrop-blur-xs">
      <div className="w-full max-w-lg bg-[#FFFEFA] rounded-[28px] shadow-2xl border border-[#E8F4F1] overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        
        {/* Receipt Header Banner */}
        <div className="p-6 bg-[#0B3B39] text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#FFFEFA]/10 flex items-center justify-center">
              <svg className="w-5 h-5 fill-current text-[#2DD4BF]" viewBox="0 0 24 24">
                <path d="M12 2L2 22h20L12 2zm0 5.5l5.5 11h-11L12 7.5z" />
              </svg>
            </div>
            <div>
              <h3 className="text-sm font-bold text-white tracking-wide">
                BRAC BANK LIMITED
              </h3>
              <p className="text-[10px] text-[#7FA8A2]">
                {isBn ? 'অফিসিয়াল আউটলেট কাজের প্রাপ্তি স্লিপ' : 'Official Outlet Work Acknowledgment Slip'}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            title={isBn ? 'বন্ধ করুন' : 'Close'}
            aria-label={isBn ? 'বন্ধ করুন' : 'Close'}
            className="w-8 h-8 rounded-full bg-[#FFFEFA]/10 hover:bg-[#FFFEFA]/20 text-white flex items-center justify-center cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Receipt Body */}
        <div className="p-6 space-y-5 text-xs text-[#12312E]">
          
          {/* Tracking Bar */}
          <div className="flex items-center justify-between p-3.5 bg-[#F4FAF8] rounded-2xl border border-[#E8F4F1]">
            <div>
              <span className="text-[10px] uppercase font-bold text-[#7FA8A2] block">
                {isBn ? 'অফিসিয়াল ট্র্যাকিং নম্বর' : 'Official Tracking No'}
              </span>
              <span className="font-mono font-black text-sm text-[#0B2422]">
                {submission.trackingNo}
              </span>
            </div>
            <div className="text-right">
              <span className="text-[10px] uppercase font-bold text-[#7FA8A2] block">
                {isBn ? 'অবস্থা' : 'Status'}
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#E8F4F1] text-[#0F766E]">
                {isBn ? (statusBn[submission.status] || submission.status.replace(/_/g, ' ')) : submission.status.replace(/_/g, ' ')}
              </span>
            </div>
          </div>

          {/* Details Table */}
          <div className="space-y-2.5 divide-y divide-[#E8F4F1]">
            <div className="pt-2 flex justify-between">
              <span className="text-[#7FA8A2] font-medium">{isBn ? 'গ্রাহকের নাম:' : 'Customer Name:'}</span>
              <span className="font-bold text-[#0B2422]">{submission.customerName}</span>
            </div>

            <div className="pt-2 flex justify-between">
              <span className="text-[#7FA8A2] font-medium">{isBn ? 'যোগাযোগের ফোন:' : 'Contact Phone:'}</span>
              <span className="font-mono font-medium">{submission.customerPhone}</span>
            </div>

            <div className="pt-2 flex justify-between">
              <span className="text-[#7FA8A2] font-medium">{isBn ? 'সেবার ধরন:' : 'Service Category:'}</span>
              <span className="font-semibold text-[#12312E]">
                {isBn ? (categoryBn[submission.serviceCategory] || submission.serviceCategory.replace(/_/g, ' ')) : submission.serviceCategory.replace(/_/g, ' ')}
              </span>
            </div>

            <div className="pt-2 flex justify-between">
              <span className="text-[#7FA8A2] font-medium">{isBn ? 'অ্যাকাউন্ট / কার্ড নম্বর:' : 'Account / Card Number:'}</span>
              <span className="font-mono font-bold text-[#0B2422]">{submission.accountOrCardNumber}</span>
            </div>

            {submission.chequeBookSeries && (
              <div className="pt-2 flex justify-between">
                <span className="text-[#7FA8A2] font-medium">{isBn ? 'চেক বইয়ের সিরিজ:' : 'Cheque Book Series:'}</span>
                <span className="font-mono font-medium">{submission.chequeBookSeries} ({submission.chequeLeavesCount} {isBn ? 'পাতা' : 'leaves'})</span>
              </div>
            )}

            {submission.cardType && (
              <div className="pt-2 flex justify-between">
                <span className="text-[#7FA8A2] font-medium">{isBn ? 'কার্ড পণ্য ও মেয়াদ শেষ:' : 'Card Product & Expiry:'}</span>
                <span className="font-medium">{submission.cardType} ({submission.cardExpiryMonthYear})</span>
              </div>
            )}

            <div className="pt-2 flex justify-between">
              <span className="text-[#7FA8A2] font-medium">{isBn ? 'আউটলেট স্টেশন:' : 'Outlet Station:'}</span>
              <span className="font-medium text-[#24443F]">{submission.outletName}</span>
            </div>

            <div className="pt-2 flex justify-between">
              <span className="text-[#7FA8A2] font-medium">{isBn ? 'রেকর্ড করেছেন অফিসার:' : 'Recorded By Officer:'}</span>
              <span className="font-medium text-[#24443F]">{submission.recordedByOfficer}</span>
            </div>

            <div className="pt-2 flex justify-between">
              <span className="text-[#7FA8A2] font-medium">{isBn ? 'জমা দেওয়ার সময়:' : 'Submission Timestamp:'}</span>
              <span className="font-mono text-[#5B7A76]">
                {new Date(submission.submittedAt).toLocaleString(isBn ? 'bn-BD' : undefined)}
              </span>
            </div>
          </div>

          {/* Barcode & Verification Note */}
          <div className="p-3 bg-[#F4FAF8] rounded-2xl border border-[#E8F4F1] text-center space-y-1">
            <div className="font-mono tracking-widest text-[11px] text-[#7FA8A2] select-all">
              ||| | |||| || ||| ||||| |||| | |||
            </div>
            <p className="text-[10px] text-[#7FA8A2]">
              {isBn ? 'ডিজিটালভাবে যাচাই করা হয়েছে এবং BRAC Bank কেন্দ্রীয় অডিট ট্রেইলে রেকর্ড করা হয়েছে।' : 'Digitally verified and logged to BRAC Bank Central Audit trail.'}
            </p>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-4 bg-[#F4FAF8] border-t border-[#E8F4F1] flex items-center justify-between">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-full bg-[#DCEFEA] hover:bg-[#BFE0D8] text-[#12312E] font-semibold text-xs transition-colors cursor-pointer"
          >
            {isBn ? 'বন্ধ করুন' : 'Close'}
          </button>

          <button
            onClick={handlePrint}
            className="px-5 py-2 rounded-full bg-[#0B3B39] hover:bg-[#0F766E] text-white font-bold text-xs flex items-center gap-2 shadow-sm cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5 text-[#2DD4BF]" />
            <span>{isBn ? 'রসিদ স্লিপ ছাপুন' : 'Print Receipt Slip'}</span>
          </button>
        </div>

      </div>
    </div>
  );
};
