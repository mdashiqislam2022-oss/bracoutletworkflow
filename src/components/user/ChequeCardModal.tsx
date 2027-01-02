import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '../../context/AppContext';
import {
  X,
  CreditCard,
  BookOpen,
  User,
  Hash,
  Phone,
  Layers,
  CheckCircle2,
  ChevronRight,
  ArrowLeft,
  Search,
  ChevronDown,
  Check,
  Truck,
  Landmark,
  Calculator,
  ArrowRightLeft,
  Wallet,
  StickyNote,
  Lock
} from 'lucide-react';
import { ChequeLeafCount } from '../../types';

const DEFAULT_CARD_TYPE = 'VISA MULTI-CURRENCY BUSINESS DEBIT CARD';

// Digits only (Bengali digits are converted), capped at the given length.
const digitsOnly = (value: string, maxLength: number) =>
  String(value || '')
    .replace(/[০-৯]/g, (d) => String('০১২৩৪৫৬৭৮৯'.indexOf(d)))
    .replace(/\D/g, '')
    .slice(0, maxLength);

const CARD_TYPE_GROUPS: { group: string; items: string[] }[] = [
  {
    group: 'Visa Credit Cards',
    items: [
      'Visa Infinite Credit Card',
      'Visa Signature Credit Card',
      'Visa Platinum Credit Card',
      'Visa Platinum Flexi Credit Card',
      'Visa TARA Platinum Credit Card',
      'Visa Gold Credit Card',
      'Visa Gold Flexi Credit Card',
      'Visa Classic Credit Card',
      'Visa Cashback Credit Card',
      'BASIS-BRAC Bank Co-Branded Credit Card (Visa)',
      'Visa Corporate Credit Card'
    ]
  },
  {
    group: 'Visa Debit Cards',
    items: [
      'Visa Signature Multicurrency Premium Banking Plus Debit Card',
      'Visa Platinum Multicurrency Premium Banking Senior Debit Card',
      'Visa Platinum Multi-Currency TARA Debit Card',
      'Visa Platinum Medical Quota Debit Card',
      'Visa AGAMI Debit Card',
      'Visa Multi-Currency Debit Card',
      'Visa Local Currency Debit Card'
    ]
  },
  {
    group: 'Visa Prepaid Cards',
    items: [
      'Visa Multi-Currency Prepaid Card',
      'Visa TARA Multi-Currency Prepaid Card'
    ]
  }
];
import { CustomDatePicker } from '../common/CustomDatePicker';
import { isSectionEnabled } from '../../utils/sectionAccess';

interface ChequeCardModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialType?: 'CHOICE' | 'CHEQUE' | 'CARD';
}

export const ChequeCardModal: React.FC<ChequeCardModalProps> = ({
  isOpen,
  onClose,
  initialType = 'CHOICE'
}) => {
  const {
    userPreferences,
    addChequeBookEntry,
    addDebitCardEntry,
    updateChequeCardEntry,
    editingChequeCardEntry,
    currentUser,
    chequeCardEntries,
    setActiveNavTab,
    sectionAccess,
    showToast
  } = useApp();
  const isDark = (userPreferences.theme === 'dark' || userPreferences.theme === 'sapphire');
  const isBn = userPreferences.language === 'bn';

  const isEditing = Boolean(editingChequeCardEntry);
  const [selectedType, setSelectedType] = useState<'CHOICE' | 'CHEQUE' | 'CARD'>(initialType);

  // Cheque Form State
  const [chequeForm, setChequeForm] = useState({
    accountTitle: '',
    accountNumber: '',
    mobileNumber: '',
    receivedDate: new Date().toISOString().split('T')[0],
    leafCount: 25 as ChequeLeafCount,
    startCchNumber: '',
    endCchNumber: '',
    notes: ''
  });

  // Card Form State
  const [cardForm, setCardForm] = useState({
    cardName: '',
    accountNumber: '',
    mobileNumber: '',
    receivedDate: new Date().toISOString().split('T')[0],
        cardType: DEFAULT_CARD_TYPE,
    notes: ''
  });

  const [cardTypeDropdownOpen, setCardTypeDropdownOpen] = useState(false);
  const [cardTypeSearch, setCardTypeSearch] = useState('');
    const [leafCountDropdownOpen, setLeafCountDropdownOpen] = useState(false);
  const [customLeafInput, setCustomLeafInput] = useState('');

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [autoFillNotice, setAutoFillNotice] = useState<'CHEQUE' | 'CARD' | null>(null);
  // Values filled automatically from a previous entry, so they can be
  // cleared again if the typed account/mobile no longer matches.
  const chequeAutoRef = useRef<{ account?: string; mobile?: string; title?: string }>({});
  const cardAutoRef = useRef<{ account?: string; mobile?: string; title?: string }>({});
  const [isClosing, setIsClosing] = useState(false);
  const closeTimerRef = useRef<number | null>(null);

  const handleClose = () => {
    if (isClosing) return;
    setIsClosing(true);
    closeTimerRef.current = window.setTimeout(() => {
      setIsClosing(false);
      onClose();
    }, 210);
  };

  // Universal entry launcher: cheque/card open right here; every other
  // entry type jumps to its section and auto-opens its entry form there.
  const goToEntry = (sectionId: string, action?: string) => {
    if (!isSectionEnabled(sectionAccess, currentUser?.id, sectionId)) {
      showToast(
        isBn ? 'এই সেকশনটি অ্যাডমিন বন্ধ করে দিয়েছেন' : 'This section has been disabled by Admin',
        'error'
      );
      return;
    }
    if (action) sessionStorage.setItem('pending-entry-action', action);
    handleClose();
    window.setTimeout(() => setActiveNavTab(sectionId), 230);
  };

  useEffect(() => {
    if (isOpen) setIsClosing(false);
    return () => {
      if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current);
    };
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) {
      if (editingChequeCardEntry) {
        setSelectedType(editingChequeCardEntry.type);
        if (editingChequeCardEntry.type === 'CHEQUE') {
          const chq = editingChequeCardEntry as any;
          setChequeForm({
            accountTitle: chq.accountTitle || '',
            accountNumber: digitsOnly(chq.accountNumber || '', 16),
            mobileNumber: digitsOnly(chq.mobileNumber || '', 11),
            receivedDate: chq.receivedDate || new Date().toISOString().split('T')[0],
            leafCount: chq.leafCount || 25,
            startCchNumber: digitsOnly(chq.startCchNumber || '', 8),
            endCchNumber: digitsOnly(chq.endCchNumber || '', 8),
            notes: chq.notes || ''
          });
        } else {
          const crd = editingChequeCardEntry as any;
          setCardForm({
            cardName: crd.cardName || '',
            accountNumber: digitsOnly(crd.accountNumber || '', 16),
            mobileNumber: digitsOnly(crd.mobileNumber || '', 11),
            receivedDate: crd.receivedDate || new Date().toISOString().split('T')[0],
                        cardType: crd.cardType || DEFAULT_CARD_TYPE,
            notes: crd.notes || ''
          });
        }
      } else {
        setSelectedType(initialType);
        setChequeForm({
          accountTitle: '',
          accountNumber: '',
          mobileNumber: '',
          receivedDate: new Date().toISOString().split('T')[0],
          leafCount: 25,
          startCchNumber: '',
          endCchNumber: '',
          notes: ''
        });
        setCardForm({
          cardName: '',
          accountNumber: '',
          mobileNumber: '',
          receivedDate: new Date().toISOString().split('T')[0],
                   cardType: DEFAULT_CARD_TYPE,
          notes: ''
        });
      }
      setErrors({});
      setAutoFillNotice(null);
      chequeAutoRef.current = {};
      cardAutoRef.current = {};
    }
  }, [isOpen, initialType, editingChequeCardEntry]);

  if (!isOpen && !isClosing) return null;

  // Auto calculate end CCH number if user enters start CCH number
  const handleStartCchChange = (startVal: string) => {
    const digits = digitsOnly(startVal, 8);
    setChequeForm((prev) => {
      const updated = { ...prev, startCchNumber: digits };
      if (digits) {
        const startNum = parseInt(digits, 10);
        if (!isNaN(startNum) && prev.leafCount) {
          const endNum = startNum + prev.leafCount - 1;
          updated.endCchNumber = String(endNum).padStart(digits.length, '0').slice(0, 8);
        }
      } else {
        updated.endCchNumber = '';
      }
      return updated;
    });
  };

    const handleLeafCountChange = (count: number) => {
    setChequeForm((prev) => {
      const updated = { ...prev, leafCount: count };
      if (prev.startCchNumber) {
        const startNum = parseInt(prev.startCchNumber, 10);
        if (!isNaN(startNum)) {
          const endNum = startNum + count - 1;
          updated.endCchNumber = String(endNum).padStart(prev.startCchNumber.length, '0').slice(0, 8);
        }
      }
      return updated;
    });
  };

  // ---- Auto-fill from existing cheque/card entries ----
  // Typing/pasting an account number that already exists fills the mobile
  // (and the title/name when it is still empty); typing/pasting a mobile
  // number that already exists fills the account number. No match means
  // completely normal manual entry.
  const findExistingEntry = (field: 'accountNumber' | 'mobileNumber', digits: string) => {
    if (!digits || isEditing) return undefined;
    const max = field === 'accountNumber' ? 16 : 11;
    const matches = (chequeCardEntries || []).filter(
      (entry: any) => digitsOnly(entry[field] || '', max) === digits
    );
    if (!matches.length) return undefined;
    return [...matches].sort((a: any, b: any) =>
      String(b.createdAt || b.receivedDate || '').localeCompare(String(a.createdAt || a.receivedDate || ''))
    )[0] as any;
  };

  const existingTitle = (entry: any) =>
    String(entry?.type === 'CARD' ? entry.cardName || '' : entry?.accountTitle || '')
      .replace(/[0-9০-৯]/g, '')
      .trim();

  const handleChequeAccountChange = (value: string) => {
    const digits = digitsOnly(value, 16);
    const match = findExistingEntry('accountNumber', digits);
    setChequeForm((prev) => {
      const next = { ...prev, accountNumber: digits };
      if (match) {
        const mobile = digitsOnly(match.mobileNumber || '', 11);
        const title = existingTitle(match);
        next.mobileNumber = mobile;
        if (title && (!prev.accountTitle.trim() || prev.accountTitle === chequeAutoRef.current.title)) {
          next.accountTitle = title;
          chequeAutoRef.current.title = title;
        }
        chequeAutoRef.current.mobile = mobile;
      } else {
        if (chequeAutoRef.current.mobile && prev.mobileNumber === chequeAutoRef.current.mobile) next.mobileNumber = '';
        if (chequeAutoRef.current.title && prev.accountTitle === chequeAutoRef.current.title) next.accountTitle = '';
        chequeAutoRef.current = {};
      }
      return next;
    });
    setAutoFillNotice(match ? 'CHEQUE' : null);
  };

  const handleChequeMobileChange = (value: string) => {
    const digits = digitsOnly(value, 11);
    const match = digits.length === 11 ? findExistingEntry('mobileNumber', digits) : undefined;
    setChequeForm((prev) => {
      const next = { ...prev, mobileNumber: digits };
      if (match) {
        const account = digitsOnly(match.accountNumber || '', 16);
        const title = existingTitle(match);
        next.accountNumber = account;
        if (title && (!prev.accountTitle.trim() || prev.accountTitle === chequeAutoRef.current.title)) {
          next.accountTitle = title;
          chequeAutoRef.current.title = title;
        }
        chequeAutoRef.current.account = account;
      } else if (digits.length === 11 || !digits) {
        if (chequeAutoRef.current.account && prev.accountNumber === chequeAutoRef.current.account) next.accountNumber = '';
        if (chequeAutoRef.current.title && prev.accountTitle === chequeAutoRef.current.title) next.accountTitle = '';
        chequeAutoRef.current = {};
      }
      return next;
    });
    if (match) setAutoFillNotice('CHEQUE');
    else if (digits.length === 11 || !digits) setAutoFillNotice(null);
  };

  const handleCardAccountChange = (value: string) => {
    const digits = digitsOnly(value, 16);
    const match = findExistingEntry('accountNumber', digits);
    setCardForm((prev) => {
      const next = { ...prev, accountNumber: digits };
      if (match) {
        const mobile = digitsOnly(match.mobileNumber || '', 11);
        const title = existingTitle(match).toUpperCase();
        next.mobileNumber = mobile;
        if (title && (!prev.cardName.trim() || prev.cardName === cardAutoRef.current.title)) {
          next.cardName = title;
          cardAutoRef.current.title = title;
        }
        cardAutoRef.current.mobile = mobile;
      } else {
        if (cardAutoRef.current.mobile && prev.mobileNumber === cardAutoRef.current.mobile) next.mobileNumber = '';
        if (cardAutoRef.current.title && prev.cardName === cardAutoRef.current.title) next.cardName = '';
        cardAutoRef.current = {};
      }
      return next;
    });
    setAutoFillNotice(match ? 'CARD' : null);
  };

  const handleCardMobileChange = (value: string) => {
    const digits = digitsOnly(value, 11);
    const match = digits.length === 11 ? findExistingEntry('mobileNumber', digits) : undefined;
    setCardForm((prev) => {
      const next = { ...prev, mobileNumber: digits };
      if (match) {
        const account = digitsOnly(match.accountNumber || '', 16);
        const title = existingTitle(match).toUpperCase();
        next.accountNumber = account;
        if (title && (!prev.cardName.trim() || prev.cardName === cardAutoRef.current.title)) {
          next.cardName = title;
          cardAutoRef.current.title = title;
        }
        cardAutoRef.current.account = account;
      } else if (digits.length === 11 || !digits) {
        if (cardAutoRef.current.account && prev.accountNumber === cardAutoRef.current.account) next.accountNumber = '';
        if (cardAutoRef.current.title && prev.cardName === cardAutoRef.current.title) next.cardName = '';
        cardAutoRef.current = {};
      }
      return next;
    });
    if (match) setAutoFillNotice('CARD');
    else if (digits.length === 11 || !digits) setAutoFillNotice(null);
  };

  const validateCheque = () => {
    const errs: Record<string, string> = {};
    if (!chequeForm.accountTitle.trim()) errs.accountTitle = isBn ? 'অ্যাকাউন্ট টাইটেল আবশ্যক (শুধু অক্ষর)' : 'Account Title is required (letters only)';
    if (!chequeForm.accountNumber.trim()) errs.accountNumber = isBn ? 'অ্যাকাউন্ট নম্বর আবশ্যক (শুধু সংখ্যা)' : 'Account Number is required (numbers only)';
    if (!chequeForm.mobileNumber.trim()) errs.mobileNumber = isBn ? 'মোবাইল নম্বর আবশ্যক (শুধু সংখ্যা)' : 'Mobile Number is required (numbers only)';
    else if (!/^01\d{9}$/.test(chequeForm.mobileNumber)) errs.mobileNumber = isBn ? 'সঠিক ১১ সংখ্যার বাংলাদেশি মোবাইল নম্বর দিন (01 দিয়ে শুরু)' : 'Enter a valid 11-digit Bangladeshi mobile number (starting with 01)';
    if (!chequeForm.receivedDate) errs.receivedDate = isBn ? 'গ্রহণের তারিখ আবশ্যক' : 'Received Date is required';
    if (!chequeForm.startCchNumber.trim()) errs.startCchNumber = isBn ? 'শুরুর CCH নম্বর আবশ্যক' : 'Start CCH Number is required';
    if (!chequeForm.endCchNumber.trim()) errs.endCchNumber = isBn ? 'শেষের CCH নম্বর আবশ্যক' : 'End CCH Number is required';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const validateCard = () => {
    const errs: Record<string, string> = {};
    if (!cardForm.cardName.trim()) errs.cardName = isBn ? 'কার্ডধারীর নাম আবশ্যক (শুধু অক্ষর)' : 'Cardholder Name is required (letters only)';
    if (!cardForm.accountNumber.trim()) errs.accountNumber = isBn ? 'অ্যাকাউন্ট নম্বর আবশ্যক (শুধু সংখ্যা)' : 'Account Number is required (numbers only)';
    if (!cardForm.mobileNumber.trim()) errs.mobileNumber = isBn ? 'মোবাইল নম্বর আবশ্যক (শুধু সংখ্যা)' : 'Mobile Number is required (numbers only)';
    else if (!/^01\d{9}$/.test(cardForm.mobileNumber)) errs.mobileNumber = isBn ? 'সঠিক ১১ সংখ্যার বাংলাদেশি মোবাইল নম্বর দিন (01 দিয়ে শুরু)' : 'Enter a valid 11-digit Bangladeshi mobile number (starting with 01)';
    if (!cardForm.receivedDate) errs.receivedDate = isBn ? 'গ্রহণের তারিখ আবশ্যক' : 'Received Date is required';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleChequeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateCheque()) return;

    if (isEditing && editingChequeCardEntry) {
      updateChequeCardEntry({
        ...editingChequeCardEntry,
        type: 'CHEQUE',
        accountTitle: chequeForm.accountTitle.trim(),
        accountNumber: chequeForm.accountNumber.trim(),
        mobileNumber: chequeForm.mobileNumber.trim(),
        receivedDate: chequeForm.receivedDate,
        leafCount: chequeForm.leafCount,
        startCchNumber: chequeForm.startCchNumber.trim(),
        endCchNumber: chequeForm.endCchNumber.trim(),
        notes: chequeForm.notes
      } as any);
    } else {
      addChequeBookEntry({
        accountTitle: chequeForm.accountTitle,
        accountNumber: chequeForm.accountNumber,
        mobileNumber: chequeForm.mobileNumber,
        receivedDate: chequeForm.receivedDate,
        leafCount: chequeForm.leafCount,
        startCchNumber: chequeForm.startCchNumber,
        endCchNumber: chequeForm.endCchNumber,
        notes: chequeForm.notes
      });
    }

    handleClose();
  };

  const handleCardSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateCard()) return;

    if (isEditing && editingChequeCardEntry) {
      updateChequeCardEntry({
        ...editingChequeCardEntry,
        type: 'CARD',
        cardName: cardForm.cardName.trim(),
        accountNumber: cardForm.accountNumber.trim(),
        mobileNumber: cardForm.mobileNumber.trim(),
        receivedDate: cardForm.receivedDate,
        cardType: cardForm.cardType,
        notes: cardForm.notes
      } as any);
    } else {
      addDebitCardEntry({
        cardName: cardForm.cardName,
        accountNumber: cardForm.accountNumber,
        mobileNumber: cardForm.mobileNumber,
        receivedDate: cardForm.receivedDate,
        cardType: cardForm.cardType,
        notes: cardForm.notes
      });
    }

    handleClose();
  };

  return (
    <div
      className={`fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-950/55 backdrop-blur-sm ${isClosing ? 'entry-backdrop-closing' : 'entry-backdrop'}`}
      onClick={handleClose}
    >
      <style>{`
        @keyframes entry-backdrop-in { from { opacity: 0; } to { opacity: 1; } }
        @keyframes entry-backdrop-out { from { opacity: 1; } to { opacity: 0; } }
        @keyframes entry-panel-in {
          0% { opacity: 0; transform: translateY(18px) scale(0.96); }
          60% { opacity: 1; transform: translateY(-2px) scale(1.005); }
          100% { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes entry-panel-out {
          from { opacity: 1; transform: translateY(0) scale(1); }
          to { opacity: 0; transform: translateY(14px) scale(0.96); }
        }
        .entry-backdrop { animation: entry-backdrop-in 0.22s ease-out both; }
        .entry-backdrop-closing { animation: entry-backdrop-out 0.21s ease-in both; }
        .entry-panel { animation: entry-panel-in 0.32s cubic-bezier(0.22, 1, 0.36, 1) both; will-change: transform, opacity; }
        .entry-panel-closing { animation: entry-panel-out 0.21s ease-in both; will-change: transform, opacity; }
        @keyframes entry-choice-in {
          from { opacity: 0; transform: translateY(10px) scale(0.97); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
        .entry-choice-card { animation: entry-choice-in 0.38s cubic-bezier(0.22, 1, 0.36, 1) both; }
        @media (prefers-reduced-motion: reduce) {
          .entry-backdrop, .entry-backdrop-closing, .entry-panel, .entry-panel-closing, .entry-choice-card { animation-duration: 0.01s; }
        }
      `}</style>
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full ${selectedType === 'CHOICE' ? 'max-w-2xl' : 'max-w-lg'} rounded-[26px] border shadow-2xl overflow-hidden flex flex-col max-h-[92vh] ${isClosing ? 'entry-panel-closing' : 'entry-panel'} ${
          isDark
            ? 'bg-[#0F3330] border-slate-700 text-white'
            : 'bg-white border-slate-200 text-slate-900'
        }`}
      >
        {/* Header */}
        <div className="relative bg-gradient-to-r from-emerald-600 to-teal-600 px-5 py-4 text-white overflow-hidden shrink-0">
          <div className="absolute -right-8 -top-10 w-32 h-32 rounded-full bg-white/10" />
          <div className="absolute right-16 -bottom-12 w-24 h-24 rounded-full bg-white/10" />
          <div className="relative flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              {selectedType !== 'CHOICE' && (
                <button
                  onClick={() => setSelectedType('CHOICE')}
                  className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 border border-white/20 flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                  title={isBn ? 'নির্বাচনে ফিরে যান' : 'Go back to selection'}
                  aria-label={isBn ? 'নির্বাচনে ফিরে যান' : 'Go back to selection'}
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
              )}
              <div className="w-11 h-11 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
                {selectedType === 'CARD' ? (
                  <CreditCard className="w-5 h-5" />
                ) : selectedType === 'CHEQUE' ? (
                  <BookOpen className="w-5 h-5" />
                ) : (
                  <Layers className="w-5 h-5" />
                )}
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-black uppercase tracking-widest text-emerald-100">
                  {selectedType === 'CARD'
                    ? isBn ? 'ডেবিট কার্ড' : 'Debit Card'
                    : selectedType === 'CHEQUE'
                    ? isBn ? 'চেক বই' : 'Cheque Book'
                    : isBn ? 'তথ্য এন্ট্রি' : 'Data Entry'}
                </p>
                <h2 className="text-base font-black leading-tight truncate">
                  {selectedType === 'CHOICE'
                    ? isBn
                      ? 'তথ্য এন্ট্রি নির্বাচন করুন'
                      : 'Select Entry Type'
                    : selectedType === 'CHEQUE'
                    ? isEditing
                      ? isBn
                        ? 'চেক বইয়ের তথ্য পরিবর্তন করুন'
                        : 'Edit Cheque Book Entry'
                      : isBn
                      ? 'চেক বই তথ্য এন্ট্রি'
                      : 'Cheque Book Entry'
                    : isEditing
                    ? isBn
                      ? 'ডেবিট কার্ডের তথ্য পরিবর্তন করুন'
                      : 'Edit Debit Card Entry'
                    : isBn
                    ? 'ডেবিট কার্ড তথ্য এন্ট্রি'
                    : 'Debit Card Entry'}
                </h2>
                <p className="text-[11px] text-emerald-50/90 mt-0.5 truncate">
                  {currentUser?.outletName || 'Motijheel Commercial SME Outlet'}
                </p>
              </div>
            </div>
            <button
              onClick={handleClose}
              aria-label={isBn ? 'বন্ধ করুন' : 'Close'}
              className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center shrink-0 cursor-pointer transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto flex-1">
          {/* Choice Screen: every entry type available across the site */}
          {selectedType === 'CHOICE' && (
            <div className="space-y-4 py-1">
              <div className="text-center pb-1">
                <h3 className={`text-sm font-black ${isDark ? 'text-white' : 'text-slate-900'}`}>
                  {isBn ? 'আপনি কোন তথ্য এন্ট্রি করতে চান?' : 'Which data do you want to enter?'}
                </h3>
                <p className={`text-xs font-semibold mt-0.5 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                  {isBn
                    ? 'নিচ থেকে যেকোনো এন্ট্রি বেছে নিন — সরাসরি সেই এন্ট্রির ফর্ম খুলবে:'
                    : 'Pick any entry below — its entry form opens directly:'}
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {[
                  { key: 'cheque', section: 'cheque_cards', icon: BookOpen, tile: 'from-teal-500 to-emerald-600', ring: 'hover:border-teal-500', name: isBn ? 'চেক বই এন্ট্রি' : 'Cheque Book Entry', desc: isBn ? 'নতুন চেক বই যোগ করুন' : 'Add a new cheque book', onClick: () => setSelectedType('CHEQUE') },
                  { key: 'card', section: 'cheque_cards', icon: CreditCard, tile: 'from-indigo-500 to-violet-600', ring: 'hover:border-indigo-400', name: isBn ? 'ডেবিট কার্ড এন্ট্রি' : 'Debit Card Entry', desc: isBn ? 'নতুন ডেবিট কার্ড যোগ করুন' : 'Add a new debit card', onClick: () => setSelectedType('CARD') },
                  { key: 'courier', section: 'courier_section', icon: Truck, tile: 'from-sky-500 to-blue-600', ring: 'hover:border-sky-400', name: isBn ? 'কুরিয়ার এন্ট্রি' : 'Courier Entry', desc: isBn ? 'কুরিয়ার ফাইল যোগ করুন' : 'Add a courier file', onClick: () => goToEntry('courier_section', 'courier') },
                  { key: 'loan', section: 'loan_accounts', icon: Landmark, tile: 'from-emerald-500 to-teal-700', ring: 'hover:border-emerald-400', name: isBn ? 'এসএমই লোন অ্যাকাউন্ট' : 'SME Loan Account', desc: isBn ? 'নতুন লোন যোগ করুন' : 'Add a new loan', onClick: () => goToEntry('loan_accounts', 'loan') },
                  { key: 'outlet', section: 'loan_accounts', icon: Layers, tile: 'from-cyan-500 to-sky-600', ring: 'hover:border-cyan-400', name: isBn ? 'আউটলেট অ্যাকাউন্ট' : 'Outlet Account', desc: isBn ? 'সেভিংস / কারেন্ট অ্যাকাউন্ট' : 'Savings / current account', onClick: () => goToEntry('loan_accounts', 'outlet-account') },
                  { key: 'cash', section: 'denomination_segregation', icon: Calculator, tile: 'from-amber-500 to-orange-600', ring: 'hover:border-amber-400', name: isBn ? 'ক্যাশ কাউন্টিং এন্ট্রি' : 'Cash Counting Entry', desc: isBn ? 'নগদ জমা / উত্তোলন' : 'Cash deposit / withdraw', onClick: () => goToEntry('denomination_segregation') },
                  { key: 'transfer', section: 'cash_transfer', icon: ArrowRightLeft, tile: 'from-violet-500 to-purple-600', ring: 'hover:border-violet-400', name: isBn ? 'ট্রান্সফার এন্ট্রি' : 'Transfer Entry', desc: isBn ? 'RTGS / মুভ মানি ট্রান্সফার' : 'RTGS / move money transfer', onClick: () => goToEntry('cash_transfer') },
                  { key: 'supporting', section: 'supporting', icon: Wallet, tile: 'from-rose-500 to-pink-600', ring: 'hover:border-rose-400', name: isBn ? 'সাপোর্টিং এন্ট্রি' : 'Supporting Entry', desc: isBn ? 'সাপোর্টিং যোগ করুন' : 'Add supporting', onClick: () => goToEntry('supporting') },
                  { key: 'note', section: 'note_rule', icon: StickyNote, tile: 'from-yellow-500 to-amber-600', ring: 'hover:border-yellow-400', name: isBn ? 'নতুন নোট' : 'New Note', desc: isBn ? 'নোট লিখে রাখুন' : 'Write a note', onClick: () => goToEntry('note_rule', 'note') },
                ].map((item, idx) => {
                  const disabled = !isSectionEnabled(sectionAccess, currentUser?.id, item.section);
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={item.onClick}
                      style={{ animationDelay: `${idx * 45}ms` }}
                      className={`entry-choice-card group relative p-4 rounded-2xl border-2 text-left transition-all duration-200 cursor-pointer flex flex-col gap-2.5 ${
                        disabled ? 'opacity-55 saturate-50 ' : 'hover:-translate-y-0.5 hover:shadow-lg active:scale-[0.98] '
                      }${item.ring} ${
                        isDark
                          ? 'bg-slate-800/90 border-slate-700 hover:bg-slate-800 text-white'
                          : 'bg-white border-slate-200 hover:bg-teal-50/50 text-slate-900 shadow-sm'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${item.tile} text-white flex items-center justify-center shadow-md group-hover:scale-110 transition-transform`}>
                          <Icon className="w-5 h-5" />
                        </div>
                        {disabled ? (
                          <Lock className="w-4 h-4 text-slate-400" />
                        ) : (
                          <ChevronRight className="w-4 h-4 text-slate-400 group-hover:translate-x-1 group-hover:text-teal-600 transition-all" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <h4 className={`text-[13px] font-black leading-snug ${isDark ? 'text-white' : 'text-slate-900'}`}>
                          {item.name}
                        </h4>
                        <p className={`text-[11px] font-semibold mt-0.5 leading-snug ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                          {disabled ? (isBn ? 'সেকশন বন্ধ আছে' : 'Section disabled') : item.desc}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Cheque Book Entry Form */}
          {selectedType === 'CHEQUE' && (
            <form onSubmit={handleChequeSubmit} className="space-y-4">
              {/* Account Title */}
              <div>
                <label
                  className={`block text-xs font-black mb-1.5 ${
                    isDark ? 'text-slate-200' : 'text-slate-900'
                  }`}
                >
                  {isBn ? '1) অ্যাকাউন্ট টাইটেল / গ্রাহকের নাম' : '1) Account Title / Customer Name'} <span className="text-rose-500">*</span>
                  <span className="text-[10px] font-normal text-slate-400 ml-1.5">{isBn ? '(শুধু অক্ষর, সংখ্যা নয়)' : '(Letters only, no digits)'}</span>
                </label>
                <div className="relative">
                  <User
                    className={`w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 ${
                      isDark ? 'text-slate-400' : 'text-slate-600'
                    }`}
                  />
                  <input
                    type="text"
                    required
                    value={chequeForm.accountTitle}
                    onChange={(e) => {
                      const textOnly = e.target.value.replace(/[0-9]/g, '');
                      setChequeForm({ ...chequeForm, accountTitle: textOnly });
                    }}
                    placeholder={isBn ? 'অ্যাকাউন্ট টাইটেল লিখুন' : 'Enter Account Title'}
                    className={`w-full pl-10 pr-3.5 py-2.5 rounded-xl border text-xs font-bold focus:outline-none focus:ring-2 transition-all ${
                      errors.accountTitle
                        ? 'border-rose-500 ring-2 ring-rose-500/20'
                        : isDark
                        ? 'bg-[#0B2422] border-slate-700 focus:border-teal-500 focus:ring-teal-500/20 text-white placeholder-slate-500'
                        : 'bg-white border-slate-300 focus:border-teal-500 focus:ring-teal-500/20 text-slate-900 placeholder-slate-400 shadow-2xs'
                    }`}
                  />
                </div>
                {errors.accountTitle && <p className="text-[11px] text-rose-500 mt-1 font-semibold">{errors.accountTitle}</p>}
              </div>

              {/* Account Number & Mobile Number */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label
                    className={`block text-xs font-black mb-1.5 ${
                      isDark ? 'text-slate-200' : 'text-slate-900'
                    }`}
                  >
                    {isBn ? '2) অ্যাকাউন্ট নম্বর' : '2) Account Number'} <span className="text-rose-500">*</span>
                    <span className="text-[10px] font-normal text-slate-400 ml-1">{isBn ? '(শুধু সংখ্যা, সর্বোচ্চ ১৬)' : '(Numbers only, max 16)'}</span>
                  </label>
                  <div className="relative">
                    <Hash
                      className={`w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 ${
                        isDark ? 'text-slate-400' : 'text-slate-600'
                      }`}
                    />
                    <input
                      type="text"
                      required
                      inputMode="numeric"
                      value={chequeForm.accountNumber}
                      maxLength={16}
                      onChange={(e) => handleChequeAccountChange(e.target.value)}
                      placeholder={isBn ? '16 সংখ্যার অ্যাকাউন্ট নম্বর' : '16-digit Account No'}
                      className={`w-full pl-10 pr-14 py-2.5 rounded-xl border text-xs font-bold focus:outline-none focus:ring-2 transition-all ${
                        errors.accountNumber
                          ? 'border-rose-500 ring-2 ring-rose-500/20'
                          : isDark
                          ? 'bg-[#0B2422] border-slate-700 focus:border-teal-500 focus:ring-teal-500/20 text-white placeholder-slate-500'
                          : 'bg-white border-slate-300 focus:border-teal-500 focus:ring-teal-500/20 text-slate-900 placeholder-slate-400 shadow-2xs'
                      }`}
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-bold text-slate-400 pointer-events-none">{chequeForm.accountNumber.length}/16</span>
                  </div>
                  {errors.accountNumber && <p className="text-[11px] text-rose-500 mt-1 font-semibold">{errors.accountNumber}</p>}
                </div>

                <div>
                  <label
                    className={`block text-xs font-black mb-1.5 ${
                      isDark ? 'text-slate-200' : 'text-slate-900'
                    }`}
                  >
                    {isBn ? '3) মোবাইল নম্বর (BD)' : '3) Mobile Number (BD)'} <span className="text-rose-500">*</span>
                    <span className="text-[10px] font-normal text-slate-400 ml-1">{isBn ? '(শুধু সংখ্যা, ১১টি)' : '(Numbers only, 11 digits)'}</span>
                  </label>
                  <div className="relative">
                    <Phone
                      className={`w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 ${
                        isDark ? 'text-slate-400' : 'text-slate-600'
                      }`}
                    />
                    <input
                      type="tel"
                      required
                      inputMode="numeric"
                      value={chequeForm.mobileNumber}
                      maxLength={11}
                      onChange={(e) => handleChequeMobileChange(e.target.value)}
                      placeholder="017XXXXXXXX"
                      className={`w-full pl-10 pr-14 py-2.5 rounded-xl border text-xs font-bold focus:outline-none focus:ring-2 transition-all ${
                        errors.mobileNumber
                          ? 'border-rose-500 ring-2 ring-rose-500/20'
                          : isDark
                          ? 'bg-[#0B2422] border-slate-700 focus:border-teal-500 focus:ring-teal-500/20 text-white placeholder-slate-500'
                          : 'bg-white border-slate-300 focus:border-teal-500 focus:ring-teal-500/20 text-slate-900 placeholder-slate-400 shadow-2xs'
                      }`}
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-bold text-slate-400 pointer-events-none">{cardForm.mobileNumber.length}/11</span>
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-bold text-slate-400 pointer-events-none">{chequeForm.mobileNumber.length}/11</span>
                  </div>
                  {errors.mobileNumber && <p className="text-[11px] text-rose-500 mt-1 font-semibold">{errors.mobileNumber}</p>}
                </div>
              </div>

              {autoFillNotice === 'CHEQUE' && (
                <p className="flex items-center gap-1.5 text-[11px] font-bold text-teal-600 dark:text-teal-300 -mt-1">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  {isBn ? 'আগের এন্ট্রি থেকে অটো পূরণ হয়েছে' : 'Auto-filled from a previous entry'}
                </p>
              )}

              {/* Received Date with Custom Calendar Picker & Leaf Count */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <CustomDatePicker
                    label={isBn ? '4) গ্রহণের তারিখ' : '4) Received Date'}
                    required
                    value={chequeForm.receivedDate}
                    onChange={(newDate) => setChequeForm({ ...chequeForm, receivedDate: newDate })}
                    isDark={isDark}
                    error={errors.receivedDate}
                  />
                </div>

                                <div className="relative">
                  <label
                    className={`block text-xs font-black mb-1.5 ${
                      isDark ? 'text-slate-200' : 'text-slate-900'
                    }`}
                  >
                    {isBn ? '5) পাতার সংখ্যা নির্বাচন (LVS)' : '5) LVS (Leaf Count Selection)'} <span className="text-rose-500">*</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setLeafCountDropdownOpen((v) => !v);
                      setCustomLeafInput(String(chequeForm.leafCount));
                    }}
                    className={`w-full flex items-center justify-between pl-10 pr-3.5 py-2.5 rounded-xl border text-xs font-extrabold focus:outline-none focus:ring-2 transition-all cursor-pointer relative ${
                      isDark
                        ? 'bg-[#0B2422] border-slate-700 focus:border-teal-500 focus:ring-teal-500/20 text-white'
                        : 'bg-white border-slate-300 focus:border-teal-500 focus:ring-teal-500/20 text-slate-900 shadow-2xs'
                    }`}
                  >
                    <Layers
                      className={`w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none ${
                        isDark ? 'text-slate-400' : 'text-slate-600'
                      }`}
                    />
                    <span>{chequeForm.leafCount} {isBn ? 'পাতা (LVS)' : 'Leaves (LVS)'}</span>
                    <ChevronDown size={14} className={`transition-transform ${leafCountDropdownOpen ? 'rotate-180' : ''}`} />
                  </button>

                  {leafCountDropdownOpen && (
                    <div
                      className={`absolute z-30 mt-1 w-full rounded-xl border shadow-lg p-2 ${
                        isDark ? 'bg-[#0B2422] border-slate-700' : 'bg-white border-slate-200'
                      }`}
                    >
                      <label className={`block text-[10px] font-bold mb-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                        {isBn ? 'পাতার সংখ্যা নিজে লিখুন' : 'Type Custom Leaf Count'}
                      </label>
                      <input
                        type="number"
                        min={1}
                        autoFocus
                        value={customLeafInput}
                        onChange={(e) => {
                          setCustomLeafInput(e.target.value);
                          const num = parseInt(e.target.value, 10);
                          if (!isNaN(num) && num > 0) {
                            handleLeafCountChange(num);
                          }
                        }}
                        placeholder={isBn ? 'যেমন: 30' : 'e.g. 30'}
                        className={`w-full px-3 py-1.5 rounded-lg border text-xs font-bold mb-2 focus:outline-none ${
                          isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-[#F4FAF8] border-slate-200 text-slate-900'
                        }`}
                      />

                      <div className={`text-[10px] font-bold px-1 pb-1 uppercase tracking-wide ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                        {isBn ? 'অথবা নির্দিষ্ট সংখ্যা বেছে নিন' : 'Or Choose Preset'}
                      </div>
                      <div className="grid grid-cols-3 gap-1.5">
                        {[10, 20, 25, 50, 100].map((count) => (
                          <button
                            key={count}
                            type="button"
                            onClick={() => {
                              handleLeafCountChange(count);
                              setCustomLeafInput(String(count));
                              setLeafCountDropdownOpen(false);
                            }}
                            className={`py-1.5 rounded-lg text-[11px] font-bold border ${
                              chequeForm.leafCount === count
                                ? 'bg-[#0F766E] text-white border-teal-500'
                                : isDark
                                ? 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700'
                                : 'bg-[#F4FAF8] border-slate-200 text-slate-700 hover:bg-slate-100'
                            }`}
                          >
                            {count}
                          </button>
                        ))}
                      </div>

                      <button
                        type="button"
                        onClick={() => setLeafCountDropdownOpen(false)}
                        className="w-full mt-2 py-1.5 rounded-lg text-xs font-bold bg-[#0F766E] text-white"
                      >
                        {isBn ? 'সম্পন্ন' : 'Done'}
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Start CCH Number & End CCH Number */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label
                    className={`block text-xs font-black mb-1.5 ${
                      isDark ? 'text-slate-200' : 'text-slate-900'
                    }`}
                  >
                    {isBn ? '6) শুরুর CCH নম্বর' : '6) START CCH NUMBER'} <span className="text-rose-500">*</span>
                    <span className="text-[10px] font-normal text-slate-400 ml-1">{isBn ? '(শুধু সংখ্যা, সর্বোচ্চ ৮)' : '(Numbers only, max 8)'}</span>
                  </label>
                  <div className="relative">
                  <input
                    type="text"
                    required
                    inputMode="numeric"
                    maxLength={8}
                    value={chequeForm.startCchNumber}
                    onChange={(e) => handleStartCchChange(e.target.value)}
                    placeholder={isBn ? 'যেমন: 9021401' : 'e.g. 9021401'}
                    className={`w-full pl-3.5 pr-12 py-2.5 rounded-xl border text-xs font-mono font-bold focus:outline-none focus:ring-2 transition-all ${
                      errors.startCchNumber
                        ? 'border-rose-500 ring-2 ring-rose-500/20'
                        : isDark
                        ? 'bg-[#0B2422] border-slate-700 focus:border-teal-500 text-teal-400'
                        : 'bg-white border-slate-300 focus:border-teal-500 text-teal-900 font-extrabold shadow-2xs'
                    }`}
                  />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-bold text-slate-400 pointer-events-none">{chequeForm.startCchNumber.length}/8</span>
                  </div>
                  {errors.startCchNumber && <p className="text-[11px] text-rose-500 mt-1 font-semibold">{errors.startCchNumber}</p>}
                </div>

                <div>
                  <label
                    className={`block text-xs font-black mb-1.5 ${
                      isDark ? 'text-slate-200' : 'text-slate-900'
                    }`}
                  >
                    {isBn ? '7) শেষের CCH নম্বর' : '7) END CCH NUMBER'} <span className="text-rose-500">*</span>
                    <span className="text-[10px] font-normal text-slate-400 ml-1">{isBn ? '(শুধু সংখ্যা, সর্বোচ্চ ৮)' : '(Numbers only, max 8)'}</span>
                  </label>
                  <div className="relative">
                  <input
                    type="text"
                    required
                    inputMode="numeric"
                    maxLength={8}
                    value={chequeForm.endCchNumber}
                    onChange={(e) => setChequeForm({ ...chequeForm, endCchNumber: digitsOnly(e.target.value, 8) })}
                    placeholder={isBn ? 'যেমন: 9021425' : 'e.g. 9021425'}
                    className={`w-full pl-3.5 pr-12 py-2.5 rounded-xl border text-xs font-mono font-bold focus:outline-none focus:ring-2 transition-all ${
                      errors.endCchNumber
                        ? 'border-rose-500 ring-2 ring-rose-500/20'
                        : isDark
                        ? 'bg-[#0B2422] border-slate-700 focus:border-teal-500 text-teal-400'
                        : 'bg-white border-slate-300 focus:border-teal-500 text-teal-900 font-extrabold shadow-2xs'
                    }`}
                  />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-bold text-slate-400 pointer-events-none">{chequeForm.endCchNumber.length}/8</span>
                  </div>
                  {errors.endCchNumber && <p className="text-[11px] text-rose-500 mt-1 font-semibold">{errors.endCchNumber}</p>}
                </div>
              </div>

              {/* Optional Notes */}
              <div>
                <label
                  className={`block text-xs font-black mb-1 ${
                    isDark ? 'text-slate-200' : 'text-slate-900'
                  }`}
                >
                  {isBn ? 'মন্তব্য / নোট (ঐচ্ছিক)' : 'Remarks / Notes (Optional)'}
                </label>
                <textarea
                  rows={2}
                  value={chequeForm.notes}
                  onChange={(e) => setChequeForm({ ...chequeForm, notes: e.target.value })}
                  placeholder={isBn ? 'যেমন: কুরিয়ারে পাঠানোর মাধ্যমে গৃহীত' : 'e.g. Received via courier dispatch'}
                  className={`w-full px-3.5 py-2.5 rounded-xl border text-xs font-semibold focus:outline-none focus:ring-2 transition-all resize-none ${
                    isDark
                      ? 'bg-[#0B2E2A] border-teal-800/70 focus:border-teal-400 focus:ring-teal-500/20 text-teal-50 placeholder-teal-200/40 shadow-inner'
                      : 'bg-gradient-to-br from-[#F0FDF9] to-[#ECFDF5] border-teal-200 focus:border-teal-400 focus:ring-teal-500/20 text-slate-900 placeholder-teal-700/40 shadow-inner'
                  }`}
                />
              </div>

              {/* Submit Buttons */}
              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={isEditing ? handleClose : () => setSelectedType('CHOICE')}
                  className={`px-4 py-2.5 rounded-xl text-xs font-extrabold border transition-colors cursor-pointer ${
                    isDark
                      ? 'border-slate-700 text-slate-300 hover:bg-slate-800'
                      : 'border-slate-300 text-slate-800 bg-slate-100 hover:bg-slate-200'
                  }`}
                >
                  {isEditing ? (isBn ? 'বাতিল' : 'Cancel') : (isBn ? 'ফিরে যান' : 'Back')}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl text-xs font-black bg-gradient-to-r from-[#0B3B39] to-[#0F766E] hover:from-[#0E4A45] hover:to-[#0D9488] text-white shadow-md transition-all cursor-pointer flex items-center gap-1.5"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{isEditing ? (isBn ? 'চেক বই এন্ট্রি আপডেট করুন' : 'Update Cheque Book Entry') : (isBn ? 'চেক বই এন্ট্রি সংরক্ষণ করুন' : 'Save Cheque Book Entry')}</span>
                </button>
              </div>
            </form>
          )}

          {/* Debit Card Entry Form */}
          {selectedType === 'CARD' && (
            <form onSubmit={handleCardSubmit} className="space-y-4">
              {/* Card Name */}
              <div>
                <label
                  className={`block text-xs font-black mb-1.5 ${
                    isDark ? 'text-slate-200' : 'text-slate-900'
                  }`}
                >
                  {isBn ? '1) কার্ডের নাম (কার্ডে ছাপা নাম)' : '1) Card Name (Name on Card)'} <span className="text-rose-500">*</span>
                  <span className="text-[10px] font-normal text-slate-400 ml-1.5">{isBn ? '(শুধু অক্ষর, সংখ্যা নয়)' : '(Letters only, no digits)'}</span>
                </label>
                <div className="relative">
                  <User
                    className={`w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 ${
                      isDark ? 'text-slate-400' : 'text-slate-600'
                    }`}
                  />
                  <input
                    type="text"
                    required
                    value={cardForm.cardName}
                    onChange={(e) => {
                      const textOnly = e.target.value.replace(/[0-9]/g, '').toUpperCase();
                      setCardForm({ ...cardForm, cardName: textOnly });
                    }}
                    placeholder={isBn ? 'কার্ডের নাম লিখুন' : 'Enter Card Name'}
                    className={`w-full pl-10 pr-3.5 py-2.5 rounded-xl border text-xs font-extrabold tracking-wide uppercase focus:outline-none focus:ring-2 transition-all ${
                      errors.cardName
                        ? 'border-rose-500 ring-2 ring-rose-500/20'
                        : isDark
                        ? 'bg-[#0B2422] border-slate-700 focus:border-teal-500 text-white placeholder-slate-500'
                        : 'bg-white border-slate-300 focus:border-teal-500 text-slate-900 placeholder-slate-400 shadow-2xs'
                    }`}
                  />
                </div>
                {errors.cardName && <p className="text-[11px] text-rose-500 mt-1 font-semibold">{errors.cardName}</p>}
              </div>

              {/* Account Number */}
              <div>
                <label
                  className={`block text-xs font-black mb-1.5 ${
                    isDark ? 'text-slate-200' : 'text-slate-900'
                  }`}
                >
                  {isBn ? '2) অ্যাকাউন্ট নম্বর' : '2) Account Number'} <span className="text-rose-500">*</span>
                  <span className="text-[10px] font-normal text-slate-400 ml-1">{isBn ? '(শুধু সংখ্যা, সর্বোচ্চ ১৬)' : '(Numbers only, max 16)'}</span>
                </label>
                <div className="relative">
                  <Hash
                    className={`w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 ${
                      isDark ? 'text-slate-400' : 'text-slate-600'
                    }`}
                  />
                  <input
                    type="text"
                    required
                    inputMode="numeric"
                    value={cardForm.accountNumber}
                    maxLength={16}
                    onChange={(e) => handleCardAccountChange(e.target.value)}
                    placeholder={isBn ? 'এই কার্ডের সঙ্গে যুক্ত 16 সংখ্যার অ্যাকাউন্ট নম্বর' : '16-digit Account No linked to this Card'}
                    className={`w-full pl-10 pr-14 py-2.5 rounded-xl border text-xs font-bold focus:outline-none focus:ring-2 transition-all ${
                      errors.accountNumber
                        ? 'border-rose-500 ring-2 ring-rose-500/20'
                        : isDark
                        ? 'bg-[#0B2422] border-slate-700 focus:border-teal-500 text-white placeholder-slate-500'
                        : 'bg-white border-slate-300 focus:border-teal-500 text-slate-900 placeholder-slate-400 shadow-2xs'
                    }`}
                  />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-bold text-slate-400 pointer-events-none">{cardForm.accountNumber.length}/16</span>
                </div>
                {errors.accountNumber && <p className="text-[11px] text-rose-500 mt-1 font-semibold">{errors.accountNumber}</p>}
              </div>

              {autoFillNotice === 'CARD' && (
                <p className="flex items-center gap-1.5 text-[11px] font-bold text-teal-600 dark:text-teal-300 -mt-1">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  {isBn ? 'আগের এন্ট্রি থেকে অটো পূরণ হয়েছে' : 'Auto-filled from a previous entry'}
                </p>
              )}

              {/* Mobile Number & Received Date */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label
                    className={`block text-xs font-black mb-1.5 ${
                      isDark ? 'text-slate-200' : 'text-slate-900'
                    }`}
                  >
                    {isBn ? '3) মোবাইল নম্বর (BD)' : '3) Mobile Number (BD)'} <span className="text-rose-500">*</span>
                    <span className="text-[10px] font-normal text-slate-400 ml-1">{isBn ? '(শুধু সংখ্যা, ১১টি)' : '(Numbers only, 11 digits)'}</span>
                  </label>
                  <div className="relative">
                    <Phone
                      className={`w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 ${
                        isDark ? 'text-slate-400' : 'text-slate-600'
                      }`}
                    />
                    <input
                      type="tel"
                      required
                      inputMode="numeric"
                      value={cardForm.mobileNumber}
                      maxLength={11}
                      onChange={(e) => handleCardMobileChange(e.target.value)}
                      placeholder="017XXXXXXXX"
                      className={`w-full pl-10 pr-3.5 py-2.5 rounded-xl border text-xs font-bold focus:outline-none focus:ring-2 transition-all ${
                        errors.mobileNumber
                          ? 'border-rose-500 ring-2 ring-rose-500/20'
                          : isDark
                          ? 'bg-[#0B2422] border-slate-700 focus:border-teal-500 text-white placeholder-slate-500'
                          : 'bg-white border-slate-300 focus:border-teal-500 text-slate-900 placeholder-slate-400 shadow-2xs'
                      }`}
                    />
                  </div>
                  {errors.mobileNumber && <p className="text-[11px] text-rose-500 mt-1 font-semibold">{errors.mobileNumber}</p>}
                </div>

                <div>
                  <CustomDatePicker
                    label={isBn ? '4) গ্রহণের তারিখ' : '4) Received Date'}
                    required
                    value={cardForm.receivedDate}
                    onChange={(newDate) => setCardForm({ ...cardForm, receivedDate: newDate })}
                    isDark={isDark}
                    error={errors.receivedDate}
                  />
                </div>
              </div>

                            {/* Card Type Variant — Searchable Dropdown */}
              <div className="relative">
                <label
                  className={`block text-xs font-black mb-1.5 ${
                    isDark ? 'text-slate-200' : 'text-slate-900'
                  }`}
                >
                  {isBn ? 'কার্ডের ধরন / প্রোডাক্ট' : 'Card Type / Product'}
                </label>
                <button
                  type="button"
                  onClick={() => setCardTypeDropdownOpen((v) => !v)}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl border text-xs font-extrabold focus:outline-none focus:ring-2 transition-all cursor-pointer ${
                    isDark
                      ? 'bg-[#0B2422] border-slate-700 focus:border-teal-500 text-white'
                      : 'bg-white border-slate-300 focus:border-teal-500 text-slate-900 shadow-2xs'
                  }`}
                >
                  <span className="truncate text-left">{cardForm.cardType}</span>
                  <ChevronDown size={15} className={`shrink-0 transition-transform ${cardTypeDropdownOpen ? 'rotate-180' : ''}`} />
                </button>

                {cardTypeDropdownOpen && (
                  <div
                    className={`absolute z-30 mt-1 w-full rounded-xl border shadow-lg ${
                      isDark ? 'bg-[#0B2422] border-slate-700' : 'bg-white border-slate-200'
                    }`}
                  >
                    <div className={`p-2 border-b ${isDark ? 'border-slate-700' : 'border-slate-100'}`}>
                      <div className="relative">
                        <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                          autoFocus
                          value={cardTypeSearch}
                          onChange={(e) => setCardTypeSearch(e.target.value)}
                          placeholder={isBn ? 'কার্ডের ধরন খুঁজুন...' : 'Search card type...'}
                          className={`w-full pl-8 pr-2 py-1.5 rounded-lg border text-xs font-semibold focus:outline-none ${
                            isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-[#F4FAF8] border-slate-200 text-slate-900'
                          }`}
                        />
                      </div>
                    </div>

                    <div className="max-h-64 overflow-y-auto py-1">
                      {!cardTypeSearch.trim() && (
                        <button
                          type="button"
                          onClick={() => {
                            setCardForm({ ...cardForm, cardType: DEFAULT_CARD_TYPE });
                            setCardTypeDropdownOpen(false);
                            setCardTypeSearch('');
                          }}
                          className={`w-full flex items-center justify-between text-left px-3 py-2 text-xs font-bold ${
                            cardForm.cardType === DEFAULT_CARD_TYPE
                              ? 'text-teal-500'
                              : isDark
                              ? 'text-slate-100 hover:bg-slate-800'
                              : 'text-slate-900 hover:bg-[#F4FAF8]'
                          }`}
                        >
                          {DEFAULT_CARD_TYPE}
                          {cardForm.cardType === DEFAULT_CARD_TYPE && <Check size={13} />}
                        </button>
                      )}

                      {CARD_TYPE_GROUPS.map((g) => {
                        const term = cardTypeSearch.trim().toLowerCase();
                        const matchedItems = g.items.filter((item) => item.toLowerCase().includes(term));
                        if (matchedItems.length === 0) return null;
                        return (
                          <div key={g.group}>
                            <div className={`px-3 pt-2 pb-1 text-[10px] font-bold uppercase tracking-wide ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                              {isBn ? ({ 'Visa Credit Cards': 'Visa ক্রেডিট কার্ড', 'Visa Debit Cards': 'Visa ডেবিট কার্ড', 'Visa Prepaid Cards': 'Visa প্রিপেইড কার্ড' } as Record<string, string>)[g.group] || g.group : g.group}
                            </div>
                            {matchedItems.map((item) => (
                              <button
                                key={item}
                                type="button"
                                onClick={() => {
                                  setCardForm({ ...cardForm, cardType: item });
                                  setCardTypeDropdownOpen(false);
                                  setCardTypeSearch('');
                                }}
                                className={`w-full flex items-center justify-between text-left px-3 py-2 text-xs font-semibold ${
                                  cardForm.cardType === item
                                    ? 'text-teal-500'
                                    : isDark
                                    ? 'text-slate-200 hover:bg-slate-800'
                                    : 'text-slate-800 hover:bg-[#F4FAF8]'
                                }`}
                              >
                                <span className="truncate pr-2">{item}</span>
                                {cardForm.cardType === item && <Check size={13} className="shrink-0" />}
                              </button>
                            ))}
                          </div>
                        );
                      })}

                      {cardTypeSearch.trim() &&
                        DEFAULT_CARD_TYPE.toLowerCase().includes(cardTypeSearch.trim().toLowerCase()) === false &&
                        CARD_TYPE_GROUPS.every(
                          (g) => g.items.filter((item) => item.toLowerCase().includes(cardTypeSearch.trim().toLowerCase())).length === 0
                        ) && (
                          <div className="text-xs text-slate-500 text-center py-4">{isBn ? 'মিলে যাওয়া কোনো কার্ডের ধরন পাওয়া যায়নি।' : 'No matching card type found.'}</div>
                        )}
                    </div>
                  </div>
                )}
              </div>

              {/* Remarks */}
              <div>
                <label
                  className={`block text-xs font-black mb-1 ${
                    isDark ? 'text-slate-200' : 'text-slate-900'
                  }`}
                >
                  {isBn ? 'মন্তব্য (ঐচ্ছিক)' : 'Remarks (Optional)'}
                </label>
                <textarea
                  rows={2}
                  value={cardForm.notes}
                  onChange={(e) => setCardForm({ ...cardForm, notes: e.target.value })}
                  placeholder={isBn ? 'যেমন: পিন মেইলার সংযুক্ত' : 'e.g. Pin mailer attached'}
                  className={`w-full px-3.5 py-2.5 rounded-xl border text-xs font-semibold focus:outline-none focus:ring-2 transition-all resize-none ${
                    isDark
                      ? 'bg-[#0B2E2A] border-teal-800/70 focus:border-teal-400 focus:ring-teal-500/20 text-teal-50 placeholder-teal-200/40 shadow-inner'
                      : 'bg-gradient-to-br from-[#F0FDF9] to-[#ECFDF5] border-teal-200 focus:border-teal-400 focus:ring-teal-500/20 text-slate-900 placeholder-teal-700/40 shadow-inner'
                  }`}
                />
              </div>

              {/* Submit Buttons */}
              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={isEditing ? handleClose : () => setSelectedType('CHOICE')}
                  className={`px-4 py-2.5 rounded-xl text-xs font-extrabold border transition-colors cursor-pointer ${
                    isDark
                      ? 'border-slate-700 text-slate-300 hover:bg-slate-800'
                      : 'border-slate-300 text-slate-800 bg-slate-100 hover:bg-slate-200'
                  }`}
                >
                  {isEditing ? (isBn ? 'বাতিল' : 'Cancel') : (isBn ? 'ফিরে যান' : 'Back')}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl text-xs font-black bg-gradient-to-r from-[#0B3B39] to-[#0F766E] hover:from-[#0E4A45] hover:to-[#0D9488] text-white shadow-md transition-all cursor-pointer flex items-center gap-1.5"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{isEditing ? (isBn ? 'ডেবিট কার্ড এন্ট্রি আপডেট করুন' : 'Update Debit Card Entry') : (isBn ? 'ডেবিট কার্ড এন্ট্রি সংরক্ষণ করুন' : 'Save Debit Card Entry')}</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
