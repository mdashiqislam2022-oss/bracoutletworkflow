import React from 'react';
import { ChequeCardEntry, ChequeBookRecord, DebitCardRecord } from '../../types';
import { useApp } from '../../context/AppContext';

interface PrintableSlipSectionProps {
  entry: ChequeCardEntry | null;
}

export const PrintableSlipSection: React.FC<PrintableSlipSectionProps> = ({ entry }) => {
  const { userPreferences } = useApp();
  const isBn = userPreferences.language === 'bn';
  if (!entry) return null;

  return (
    <div id="printable-slip-section" className="hidden">
      <div className="max-w-2xl mx-auto p-6 border-2 border-[#0B3B39] rounded-xl font-sans text-[#0B3B39] bg-[#FFFEFA]">
        {/* Slip Header */}
        <div className="text-center border-b-2 border-[#0B3B39] pb-4 mb-4">
          <h2 className="text-xl font-black uppercase tracking-wider">BRAC BANK PLC</h2>
          <p className="text-xs font-bold text-[#24443F]">{isBn ? 'SME ও শাখা ব্যাংকিং কার্যক্রম' : 'SME & Branch Banking Operations'}</p>
          <h3 className="text-sm font-black mt-2 underline uppercase">
            {entry.type === 'CHEQUE'
              ? (isBn ? 'অফিসিয়াল চেক বই চালান ও হস্তান্তর স্লিপ' : 'OFFICIAL CHEQUE BOOK CONSIGNMENT & DELIVERY SLIP')
              : (isBn ? 'অফিসিয়াল ডেবিট কার্ড হস্তান্তর ও প্রাপ্তি ভাউচার' : 'OFFICIAL DEBIT CARD DELIVERY & RECEIPT VOUCHER')}
          </h3>
          <div className="flex justify-between text-xs mt-2 font-mono">
            <span>
              {isBn ? 'ভাউচার আইডি:' : 'VOUCHER ID:'} <strong>{entry.id}</strong>
            </span>
            <span>
              {isBn ? 'ছাপানোর তারিখ:' : 'PRINT DATE:'} <strong>{new Date().toLocaleString(isBn ? 'bn-BD' : 'en-GB')}</strong>
            </span>
          </div>
        </div>

        {/* Slip Details Table */}
        <table className="w-full border-collapse border border-[#0B3B39] text-xs mb-4">
          <tbody>
            <tr className="border-b border-[#0B3B39]">
              <td className="p-2 font-bold bg-[#E8F4F1] w-1/3 border-r border-[#0B3B39]">{isBn ? 'গ্রাহকের নাম / শিরোনাম:' : 'Customer Name / Title:'}</td>
              <td className="p-2 font-black text-sm">
                {entry.type === 'CHEQUE'
                  ? (entry as ChequeBookRecord).accountTitle
                  : (entry as DebitCardRecord).cardName}
              </td>
            </tr>
            <tr className="border-b border-[#0B3B39]">
              <td className="p-2 font-bold bg-[#E8F4F1] border-r border-[#0B3B39]">{isBn ? 'অ্যাকাউন্ট নম্বর:' : 'Account Number:'}</td>
              <td className="p-2 font-mono font-bold">{entry.accountNumber}</td>
            </tr>
            <tr className="border-b border-[#0B3B39]">
              <td className="p-2 font-bold bg-[#E8F4F1] border-r border-[#0B3B39]">{isBn ? 'গ্রাহকের মোবাইল:' : 'Customer Mobile:'}</td>
              <td className="p-2 font-mono font-bold">{entry.mobileNumber}</td>
            </tr>
            <tr className="border-b border-[#0B3B39]">
              <td className="p-2 font-bold bg-[#E8F4F1] border-r border-[#0B3B39]">{isBn ? 'স্টেশন আউটলেট:' : 'Station Outlet:'}</td>
              <td className="p-2 font-bold">{entry.outletName}</td>
            </tr>
            <tr className="border-b border-[#0B3B39]">
              <td className="p-2 font-bold bg-[#E8F4F1] border-r border-[#0B3B39]">{isBn ? 'রেকর্ড করেছেন (AFO):' : 'Recorded By (AFO):'}</td>
              <td className="p-2 font-bold">{entry.userName}</td>
            </tr>
            <tr className="border-b border-[#0B3B39]">
              <td className="p-2 font-bold bg-[#E8F4F1] border-r border-[#0B3B39]">{isBn ? 'স্টেশনে গৃহীত:' : 'Received on Station:'}</td>
              <td className="p-2 font-mono font-bold">{entry.receivedDate}</td>
            </tr>
            <tr className="border-b border-[#0B3B39]">
              <td className="p-2 font-bold bg-[#E8F4F1] border-r border-[#0B3B39]">{isBn ? 'অবস্থা / হস্তান্তরের বিবরণ:' : 'Status / Handover Details:'}</td>
              <td className="p-2 font-mono font-black">
                {entry.status === 'DELIVERED_TO_CUSTOMER'
                  ? (isBn ? `হস্তান্তর করা হয়েছে: ${entry.deliveryDate || entry.receivedDate}` : `DELIVERED ON: ${entry.deliveryDate || entry.receivedDate}`)
                  : entry.status === 'DESTROYED_EXPIRED'
                  ? (isBn ? `ধ্বংস করা হয়েছে: ${entry.destroyedAt || 'রেকর্ড করা হয়েছে'} (মেয়াদ ৯০+ দিন SOP)` : `DESTROYED ON: ${entry.destroyedAt || 'Recorded'} (Validity 90+d SOP)`)
                  : (isBn ? 'ভল্টে আছে (গ্রাহকের সংগ্রহের অপেক্ষায়)' : 'IN VAULT (PENDING CUSTOMER COLLECTION)')}
              </td>
            </tr>
            {entry.status === 'DESTROYED_EXPIRED' && entry.destructionReason && (
              <tr className="border-b border-[#0B3B39]">
                <td className="p-2 font-bold bg-[#E8F4F1] border-r border-[#0B3B39]">{isBn ? 'ধ্বংসের SOP কারণ:' : 'Destruction SOP Reason:'}</td>
                <td className="p-2 text-[#B42318] italic font-semibold">{entry.destructionReason}</td>
              </tr>
            )}
            <tr className="border-b border-[#0B3B39]">
              <td className="p-2 font-bold bg-[#E8F4F1] border-r border-[#0B3B39]">{isBn ? 'সম্পদের বিবরণ:' : 'Asset Specifications:'}</td>
              <td className="p-2 font-mono">
                {entry.type === 'CHEQUE'
                  ? (isBn ? `চেক বই: ${(entry as ChequeBookRecord).leafCount} পাতা | CCH রেঞ্জ: ${(entry as ChequeBookRecord).startCchNumber} থেকে ${(entry as ChequeBookRecord).endCchNumber}` : `Cheque Book: ${(entry as ChequeBookRecord).leafCount} Leaves | CCH Range: ${(entry as ChequeBookRecord).startCchNumber} to ${(entry as ChequeBookRecord).endCchNumber}`)
                  : (isBn ? `ডেবিট কার্ড: ${(entry as DebitCardRecord).cardType || 'VISA কন্টাক্টলেস ডেবিট'}` : `Debit Card: ${(entry as DebitCardRecord).cardType || 'VISA Contactless Debit'}`)}
              </td>
            </tr>
            {entry.notes && (
              <tr>
                <td className="p-2 font-bold bg-[#E8F4F1] border-r border-[#0B3B39]">{isBn ? 'বিশেষ মন্তব্য:' : 'Special Remarks:'}</td>
                <td className="p-2 italic">{entry.notes}</td>
              </tr>
            )}
          </tbody>
        </table>

        {/* Acknowledgment declaration */}
        <p className="text-[10px] text-[#24443F] mb-8 leading-relaxed">
          {isBn ? '* আমি এতদ্বারা নিশ্চিত করছি যে BRAC Bank স্টেশন সম্পদ ভল্টের প্রমিত কার্যপদ্ধতি অনুযায়ী উপরোক্ত ব্যাংকিং সম্পদ গ্রহণ/প্রক্রিয়া করেছি।' : '* I hereby confirm that I have received/processed the aforementioned banking asset in accordance with BRAC Bank Station Asset Vault standard operating procedures.'}
        </p>

        {/* Signatures */}
        <div className="grid grid-cols-2 gap-8 pt-8 text-center text-xs">
          <div>
            <div className="border-t border-[#0B3B39] pt-1 font-bold">
              {entry.status === 'DESTROYED_EXPIRED'
                ? (isBn ? 'সুপারভাইজার / অডিট অফিসার সাক্ষী' : 'Supervisor / Audit Officer Witness')
                : (isBn ? 'গ্রাহক / প্রাপকের স্বাক্ষর' : 'Customer / Recipient Signature')}
            </div>
            <div className="text-[10px] text-[#3F5F5B]">{isBn ? 'তারিখ:' : 'Date:'} ________________________</div>
          </div>
          <div>
            <div className="border-t border-[#0B3B39] pt-1 font-bold">{isBn ? 'অনুমোদিত স্টেশন অফিসারের সিল ও স্বাক্ষর' : 'Authorized Station Officer Seal & Sign'}</div>
            <div className="text-[10px] text-[#3F5F5B]">{entry.userName}</div>
          </div>
        </div>
      </div>
    </div>
  );
};
