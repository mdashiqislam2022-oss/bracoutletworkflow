import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { maskMobileMiddle } from '../../lib/userPreferences';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';
import { CustomDatePicker } from '../common/CustomDatePicker';
import {
  Truck,
  PackageCheck,
  Plus,
  Search,
  Download,
  Pencil,
  Trash2,
  X,
  Save,
  Phone,
  CalendarDays,
  Loader2,
  Inbox,
  Eye,
  ChevronDown,
  Check,
  Building2,
  UserRound,
  Hash,
  StickyNote,
  FileSpreadsheet,
  FileText,
  Printer,
  Braces,
  Clock3,
  SendHorizonal,
  ChevronLeft,
  ChevronRight,
  Undo2,
  Sparkles,
  Copy,
  TriangleAlert,
  BarChart3,
  History,
  Pin
} from 'lucide-react';

// Account type short forms (Agent Banking Type of Account Scheme).
// The dropdown shows only the short form, as requested; the full name is
// kept here for the helper text under the dropdown and for CSV export.
const ACCOUNT_TYPES = [
  { code: 'SBA', name: 'Savings Bank Account', bnName: 'সেভিংস ব্যাংক অ্যাকাউন্ট' },
  { code: 'CAA', name: 'Current Account - Agent/Individual', bnName: 'কারেন্ট অ্যাকাউন্ট — এজেন্ট/ব্যক্তি' },
  { code: 'SPPRB', name: 'Savings Probashi Poribar Remittance Beneficiary', bnName: 'সেভিংস প্রবাসী পরিবার রেমিট্যান্স সুবিধাভোগী' },
  { code: 'ABSAD', name: 'Agent Banking Savings Account - Digital', bnName: 'এজেন্ট ব্যাংকিং সেভিংস অ্যাকাউন্ট — ডিজিটাল' },
  { code: 'ABSDN', name: 'Agent Banking Savings Deposit Normal', bnName: 'এজেন্ট ব্যাংকিং সেভিংস জমা সাধারণ' },
  { code: 'SRPPT', name: 'Savings Remittance Probashi Poribar TARA', bnName: 'সেভিংস রেমিট্যান্স প্রবাসী পরিবার তারা' },
  { code: 'SRTHM', name: 'Savings Remittance TARA Homemaker', bnName: 'সেভিংস রেমিট্যান্স তারা গৃহিণী' },
  { code: 'CSTUG', name: 'Current Account - SME TARA Uddokta Group', bnName: 'কারেন্ট অ্যাকাউন্ট — SME তারা উদ্যোক্তা গ্রুপ' },
  { code: 'SRPPR', name: 'Savings Remittance Probashi Poribar Receiver', bnName: 'সেভিংস রেমিট্যান্স প্রবাসী পরিবার গ্রহীতা' }
] as const;

type AccountTypeCode = (typeof ACCOUNT_TYPES)[number]['code'];

const accountTypeName = (code: string, isBn: boolean) => {
  const t = ACCOUNT_TYPES.find((x) => x.code === code);
  return t ? (isBn ? t.bnName : t.name) : '';
};
const courierCompanyLabel = (name: string, isBn: boolean) =>
  isBn && name === 'Other' ? 'অন্যান্য' : name;

type CourierStatus = 'PENDING' | 'SENT';

const COURIER_COMPANIES = [
  'Sundarban Courier',
  'SA Paribahan',
  'Pathao Courier',
  'RedX',
  'Steadfast Courier',
  'Paperfly',
  'eCourier',
  'Other'
];

const NOTE_CHIPS = [
  { bn: 'স্বাক্ষর বাকি', en: 'Signature pending' },
  { bn: 'ছবি বাকি', en: 'Photo pending' },
  { bn: 'ম্যানেজারের অনুমোদন বাকি', en: 'Manager approval pending' },
  { bn: 'ইনিশিয়াল ডিপোজিট বাকি', en: 'Initial deposit pending' },
  { bn: 'ফাংশন এখনো হয়নি', en: 'Function not done yet' },
  { bn: 'NID কপি বাকি', en: 'NID copy pending' },
  { bn: 'নমিনির ছবি বাকি', en: 'Nominee photo pending' },
  { bn: 'ঠিকানার প্রমাণ বাকি', en: 'Address proof pending' },
  { bn: 'গ্রাহককে ফোন করা হয়েছে', en: 'Customer called' },
  { bn: 'আবার যাচাই করতে হবে', en: 'Needs re-check' }
];

interface CourierRecord {
  id: string;
  courier_date: string;
  account_title: string;
  account_number: string;
  mobile_number: string;
  account_type: string;
  status: CourierStatus | null;
  sent_date: string | null;
  tracking_id: string | null;
  courier_company: string | null;
  is_urgent: boolean | null;
  serial_number: number | null;
  note: string | null;
  note_color: string | null;
  outlet_id: string | null;
  outlet_name: string | null;
  outlet_code: string | null;
  user_id: string | null;
  user_name: string | null;
  created_at: string;
  updated_at: string;
}


const NOTE_COLORS: Record<string, { bg: string; text: string; border: string; swatch: string }> = {
  yellow: { bg: 'linear-gradient(135deg,#fef9c3,#fef08a 55%,#fde68a)', text: '#713f12', border: 'rgba(253,224,71,0.7)', swatch: '#fde047' },
  pink: { bg: 'linear-gradient(135deg,#fce7f3,#fbcfe8 55%,#f9a8d4)', text: '#831843', border: 'rgba(249,168,212,0.7)', swatch: '#f9a8d4' },
  mint: { bg: 'linear-gradient(135deg,#d1fae5,#a7f3d0 55%,#6ee7b7)', text: '#064e3b', border: 'rgba(110,231,183,0.7)', swatch: '#6ee7b7' },
  sky: { bg: 'linear-gradient(135deg,#e0f2fe,#bae6fd 55%,#7dd3fc)', text: '#0c4a6e', border: 'rgba(125,211,252,0.7)', swatch: '#7dd3fc' },
  lavender: { bg: 'linear-gradient(135deg,#ede9fe,#ddd6fe 55%,#c4b5fd)', text: '#4c1d95', border: 'rgba(196,181,253,0.7)', swatch: '#c4b5fd' },
  peach: { bg: 'linear-gradient(135deg,#ffedd5,#fed7aa 55%,#fdba74)', text: '#7c2d12', border: 'rgba(253,186,116,0.7)', swatch: '#fdba74' }
};
const noteColorOf = (key?: string | null) => NOTE_COLORS[key || 'yellow'] || NOTE_COLORS.yellow;

const formatSerial = (n?: number | null) => (n ? `CR-${String(n).padStart(3, '0')}` : '');

const todayStr = () => {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const formatDate = (dateStr: string, isBn: boolean) => {
  const d = new Date(`${dateStr}T00:00:00`);
  if (isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString(isBn ? 'bn-BD' : 'en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    weekday: 'short'
  });
};


// Small calendar button that sits inside a stat box (top-right corner).
const BoxDatePicker: React.FC<{
  value: string;
  onChange: (date: string) => void;
  isDark: boolean;
  isBn: boolean;
  accent: 'amber' | 'emerald';
}> = ({ value, onChange, isDark, isBn, accent }) => {
  const [isOpen, setIsOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleOutside = (event: MouseEvent | TouchEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('mousedown', handleOutside, true);
    document.addEventListener('touchstart', handleOutside, true);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutside, true);
      document.removeEventListener('touchstart', handleOutside, true);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [isOpen]);

  const initial = value ? new Date(`${value}T00:00:00`) : new Date();
  const [viewYear, setViewYear] = useState(initial.getFullYear());
  const [viewMonth, setViewMonth] = useState(initial.getMonth());

  const monthName = new Date(viewYear, viewMonth, 1).toLocaleDateString(
    isBn ? 'bn-BD' : 'en-GB',
    { month: 'long', year: 'numeric' }
  );
  const firstDay = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const cells: (number | null)[] = [
    ...Array.from({ length: firstDay }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1)
  ];
  const toStr = (day: number) =>
    `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  const moveMonth = (delta: number) => {
    const d = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(d.getFullYear());
    setViewMonth(d.getMonth());
  };

  return (
    <div ref={wrapperRef} className="relative shrink-0" onClick={(e) => e.stopPropagation()}>
      <button
        type="button"
        title={isBn ? 'তারিখ বেছে নিন' : 'Pick a date'}
        onClick={() => setIsOpen((open) => !open)}
        className={`w-8 h-8 rounded-lg flex items-center justify-center border transition-all cursor-pointer ${
          value
            ? accent === 'amber'
              ? 'bg-amber-500 text-white border-amber-500 shadow-md'
              : 'bg-emerald-600 text-white border-emerald-600 shadow-md'
            : isDark
              ? accent === 'amber'
                ? 'bg-amber-500/15 text-amber-400 border-amber-500/25 hover:bg-amber-500/25'
                : 'bg-emerald-500/15 text-emerald-400 border-emerald-500/25 hover:bg-emerald-500/25'
              : accent === 'amber'
                ? 'bg-amber-50 text-amber-600 border-amber-200 hover:bg-amber-100'
                : 'bg-emerald-50 text-emerald-600 border-emerald-200 hover:bg-emerald-100'
        }`}
      >
        <CalendarDays className="w-4 h-4" />
      </button>

      {isOpen && (
        <>
          <div
            className={`absolute right-0 top-full mt-2 z-50 w-[216px] rounded-xl border shadow-2xl p-2 courier-menu-pop ${
              isDark ? 'bg-[#1E293B] border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-900'
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <button
                type="button"
                onClick={() => moveMonth(-1)}
                className={`w-7 h-7 rounded-full flex items-center justify-center cursor-pointer ${isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-100'}`}
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <p className="text-xs font-extrabold">{monthName}</p>
              <button
                type="button"
                onClick={() => moveMonth(1)}
                className={`w-7 h-7 rounded-full flex items-center justify-center cursor-pointer ${isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-100'}`}
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-7 gap-0.5 text-center">
              {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((d) => (
                <span key={d} className={`text-[9px] font-bold py-1 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                  {d}
                </span>
              ))}
              {cells.map((day, i) =>
                day === null ? (
                  <span key={`empty-${i}`} />
                ) : (
                  <button
                    key={day}
                    type="button"
                    onClick={() => {
                      onChange(toStr(day));
                      setIsOpen(false);
                    }}
                    className={`h-7 rounded-md text-[10px] font-bold transition-colors cursor-pointer ${
                      value === toStr(day)
                        ? accent === 'amber'
                          ? 'bg-amber-500 text-white shadow'
                          : 'bg-emerald-600 text-white shadow'
                        : toStr(day) === todayStr()
                          ? isDark
                            ? 'bg-slate-800 text-emerald-400'
                            : 'bg-emerald-50 text-emerald-700'
                          : isDark
                            ? 'hover:bg-slate-800 text-slate-200'
                            : 'hover:bg-slate-100 text-slate-700'
                    }`}
                  >
                    {day}
                  </button>
                )
              )}
            </div>
            <div className="flex items-center justify-between mt-2.5 pt-2.5 border-t border-slate-200/70 dark:border-slate-700/70">
              <button
                type="button"
                onClick={() => {
                  onChange('');
                  setIsOpen(false);
                }}
                className="text-[11px] font-bold text-rose-500 hover:text-rose-400 cursor-pointer"
              >
                {isBn ? 'সব তারিখ' : 'All dates'}
              </button>
              <button
                type="button"
                onClick={() => {
                  onChange(todayStr());
                  setIsOpen(false);
                }}
                className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 cursor-pointer"
              >
                {isBn ? 'আজ' : 'Today'}
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
};


const CompanyDropdown: React.FC<{
  value: string;
  onChange: (v: string) => void;
  isDark: boolean;
  isBn: boolean;
}> = ({ value, onChange, isDark, isBn }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open ]);
  return (
    <div>
      <label className={`block text-[11px] font-bold mb-1.5 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
        {isBn ? 'কুরিয়ার কোম্পানি' : 'Courier Company'}{' '}
        <span className={`font-medium ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
          ({isBn ? 'ঐচ্ছিক' : 'optional'})
        </span>
      </label>
      <div className="relative" ref={ref}>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className={`w-full flex items-center gap-2.5 rounded-xl border px-3.5 py-3 text-sm font-semibold cursor-pointer transition-all ${
            open ? 'ring-2 ring-emerald-500/40 border-emerald-500' : ''
          } ${isDark ? 'bg-slate-900/60 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-900'}`}
        >
          <span className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <Truck className="w-4 h-4" />
          </span>
          <span className="truncate">{value ? courierCompanyLabel(value, isBn) : (isBn ? 'কোম্পানি বেছে নিন' : 'Select company')}</span>
          <ChevronDown className={`w-4 h-4 ml-auto shrink-0 transition-transform duration-200 ${open ? 'rotate-180' : ''} ${isDark ? 'text-slate-400' : 'text-slate-500'}`} />
        </button>
        {open && (
          <div
            className={`absolute left-0 right-0 bottom-full mb-2 z-50 rounded-2xl border shadow-2xl p-1.5 courier-menu-pop max-h-64 overflow-y-auto ${
              isDark ? 'bg-[#1E293B] border-slate-700' : 'bg-white border-slate-200'
            }`}
          >
            {COURIER_COMPANIES.map((c) => {
              const selected = c === value;
              return (
                <button
                  key={c}
                  type="button"
                  onClick={() => { onChange(c); setOpen(false); }}
                  className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-semibold cursor-pointer transition-colors text-left ${
                    selected
                      ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
                      : isDark
                        ? 'text-slate-200 hover:bg-slate-800'
                        : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <Truck className={`w-4 h-4 shrink-0 ${selected ? 'text-emerald-500' : isDark ? 'text-slate-500' : 'text-slate-400'}`} />
                  <span className="truncate">{courierCompanyLabel(c, isBn)}</span>
                  {selected && <Check className="w-4 h-4 ml-auto shrink-0 text-emerald-500" />}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export const CourierSectionView: React.FC = () => {
  const { currentUser, userPreferences, showToast } = useApp();
  const isDark = (userPreferences.theme === 'dark' || userPreferences.theme === 'sapphire');
  const isBn = userPreferences.language === 'bn';

  const [records, setRecords] = useState<CourierRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [period, setPeriod] = useState<'ALL' | 'TODAY' | 'MONTH'>('ALL');
  const [typeFilter, setTypeFilter] = useState<string>('ALL');
  const [dateFilter, setDateFilter] = useState<string>('');
  const [viewTarget, setViewTarget] = useState<CourierRecord | null>(null);
  const [isTypeDropdownOpen, setIsTypeDropdownOpen] = useState(false);
  const [closingModal, setClosingModal] = useState<'form' | 'view' | 'delete' | 'status' | 'generate' | 'bulk' | 'summary' | 'note' | null>(null);
  const [isExportMenuOpen, setIsExportMenuOpen] = useState(false);
  const [exportDate, setExportDate] = useState<string>('');
  const [exportFrom, setExportFrom] = useState<string>('');
  const [exportTo, setExportTo] = useState<string>('');
  const [exportMode, setExportMode] = useState<'SINGLE' | 'RANGE'>('SINGLE');
  const [exportRangeStep, setExportRangeStep] = useState<'FROM' | 'TO'>('FROM');
  const [fileStatus, setFileStatus] = useState<CourierStatus>('PENDING');
  const [statusFilter, setStatusFilter] = useState<'ALL' | CourierStatus>('ALL');
  const [activeBox, setActiveBox] = useState<'TODAY' | 'TOTAL' | 'PENDING' | 'SENT' | null>(null);
  const [totalDate, setTotalDate] = useState<string>('');
  const [pendingDate, setPendingDate] = useState<string>('');
  const [sentDate, setSentDate] = useState<string>('');
  const [statusAction, setStatusAction] = useState<{
    record: CourierRecord;
    target: CourierStatus;
  } | null>(null);
  const [actionDate, setActionDate] = useState<string>(todayStr());
  const [actionTrackingId, setActionTrackingId] = useState<string>('');
  const [actionCompany, setActionCompany] = useState<string>('');
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [animatingSendId, setAnimatingSendId] = useState<string | null>(null);
  const [isGenerateOpen, setIsGenerateOpen] = useState(false);
  const [isSummaryOpen, setIsSummaryOpen] = useState(false);
  const [summaryMonth, setSummaryMonth] = useState(() => todayStr().slice(0, 7));
  const [generateScope, setGenerateScope] = useState<'PENDING' | 'SENT' | 'BOTH'>('BOTH');
  const [generateDate, setGenerateDate] = useState<string>('');
  const [generateFrom, setGenerateFrom] = useState<string>('');
  const [generateTo, setGenerateTo] = useState<string>('');
  const [isCopied, setIsCopied] = useState(false);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<CourierRecord | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [focusRecordId, setFocusRecordId] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isBulkOpen, setIsBulkOpen] = useState(false);
  const [bulkDate, setBulkDate] = useState<string>(todayStr());
  const [bulkTrackingId, setBulkTrackingId] = useState<string>('');
  const [bulkCompany, setBulkCompany] = useState<string>('Sundarban Courier');
  const [duplicateRecord, setDuplicateRecord] = useState<CourierRecord | null>(null);
  const [isBulkSaving, setIsBulkSaving] = useState(false);
  const [isAnalyticsOpen, setIsAnalyticsOpen] = useState(false);
  const [sortOldest, setSortOldest] = useState(false);
  const [undoRecord, setUndoRecord] = useState<CourierRecord | null>(null);
  const [noteTarget, setNoteTarget] = useState<CourierRecord | null>(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [noteColor, setNoteColor] = useState('yellow');
  const [isSavingNote, setIsSavingNote] = useState(false);
  const [undoSeconds, setUndoSeconds] = useState(10);
  const undoTimerRef = useRef<number | null>(null);

  // Form state — courier date defaults to the present date, always.
  const [courierDate, setCourierDate] = useState(todayStr());
  const [accountTitle, setAccountTitle] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [accountType, setAccountType] = useState<AccountTypeCode>('SBA');
  const [note, setNote] = useState('');
  const [formCompany, setFormCompany] = useState<string>('');
  const [isUrgent, setIsUrgent] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const companySelect = (value: string, setter: (v: string) => void) => (
    <CompanyDropdown value={value} onChange={setter} isDark={isDark} isBn={isBn} />
  );

  const cardBg = isDark ? 'bg-[#1A2333] border-slate-800' : 'bg-white border-slate-200';
  const inputCls = `w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none transition-all focus:ring-2 focus:ring-emerald-500/25 focus:border-emerald-500 ${
    isDark
      ? 'bg-slate-900 border-slate-700 text-slate-100 placeholder:text-slate-500'
      : 'bg-white border-slate-300 text-slate-900 placeholder:text-slate-400 shadow-2xs'
  }`;
  const labelCls = `block text-xs font-bold mb-1.5 ${isDark ? 'text-slate-200' : 'text-slate-800'}`;

  const loadRecords = useCallback(async () => {
    if (!supabase || !isSupabaseConfigured) {
      setIsLoading(false);
      setLoadError(
        isBn
          ? 'Supabase সংযোগ সেট করা নেই, তাই কুরিয়ার তথ্য লোড করা যাচ্ছে না।'
          : 'Supabase is not configured, so courier records cannot be loaded.'
      );
      return;
    }
    setIsLoading(true);
    setLoadError(null);
    let query = supabase
      .from('courier_records')
      .select('*')
      .order('courier_date', { ascending: false })
      .order('created_at', { ascending: false });
    if (currentUser?.outletId) {
      query = query.eq('outlet_id', currentUser.outletId);
    }
    const { data, error } = await query;
    if (error) {
      setLoadError(error.message);
      setRecords([]);
    } else {
      setRecords((data || []) as CourierRecord[]);
    }
    setIsLoading(false);
  }, [currentUser?.outletId, isBn]);

  useEffect(() => {
    loadRecords();
  }, [loadRecords]);

  // Arriving from a courier notification: show Pending and highlight that file.
  useEffect(() => {
    if (!undoRecord) return;
    const interval = window.setInterval(() => {
      setUndoSeconds((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearInterval(interval);
  }, [undoRecord]);

  useEffect(() => {
    const focusId = sessionStorage.getItem('courier-focus-record');
    if (!focusId) return;
    sessionStorage.removeItem('courier-focus-record');
    setFocusRecordId(focusId);
    setActiveBox('PENDING');
    setStatusFilter('PENDING');
    setPeriod('ALL');
    setDateFilter('');
    setSearch('');
  }, []);

  useEffect(() => {
    if (!focusRecordId || records.length === 0) return;
    const timer = window.setTimeout(() => {
      document
        .getElementById(`courier-row-${focusRecordId}`)
        ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 350);
    return () => window.clearTimeout(timer);
  }, [focusRecordId, records]);

  const today = todayStr();
  const thisMonthPrefix = today.slice(0, 7);

  const todaysCount = useMemo(
    () => records.filter((r) => r.courier_date === today).length,
    [records, today]
  );
  const thisMonthCount = useMemo(
    () => records.filter((r) => r.courier_date?.startsWith(thisMonthPrefix)).length,
    [records, thisMonthPrefix]
  );

  const totalSentCount = records.filter(
    (r) => r.status === 'SENT' && (!totalDate || (r.sent_date || r.courier_date) === totalDate)
  ).length;
  const sentThisMonthCount = records.filter(
    (r) => r.status === 'SENT' && (r.sent_date || r.courier_date)?.startsWith(thisMonthPrefix)
  ).length;
  const pendingCount = records.filter(
    (r) =>
      (r.status || 'PENDING') === 'PENDING' &&
      (!pendingDate || r.courier_date === pendingDate)
  ).length;
  const pendingAgeDays = (r: CourierRecord) => {
    if ((r.status || 'PENDING') !== 'PENDING') return 0;
    const start = new Date(`${r.courier_date}T00:00:00`).getTime();
    const end = new Date(`${today}T00:00:00`).getTime();
    return Math.max(0, Math.floor((end - start) / 86400000));
  };
  const overduePendingCount = records.filter((r) => pendingAgeDays(r) > 7).length;

  // Compact analytics for the current month.
  const analytics = useMemo(() => {
    const now = new Date();
    const monthPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const sent = records.filter((r) => (r.status || 'PENDING') === 'SENT');
    const sentThisMonth = sent.filter((r) => (r.sent_date || r.courier_date).startsWith(monthPrefix));
    const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    const daily = Array.from({ length: daysInMonth }, (_, i) => {
      const day = String(i + 1).padStart(2, '0');
      return {
        day: i + 1,
        count: sentThisMonth.filter((r) => (r.sent_date || r.courier_date) === `${monthPrefix}-${day}`).length
      };
    });
    const maxDaily = Math.max(1, ...daily.map((d) => d.count));
    const typeCounts = ACCOUNT_TYPES.map((t) => ({
      code: t.code,
      count: records.filter((r) => r.account_type === t.code).length
    }))
      .filter((t) => t.count > 0)
      .sort((a, b) => b.count - a.count)
      .slice(0, 4);
    const maxType = Math.max(1, ...typeCounts.map((t) => t.count));
    const turnarounds = sent
      .map((r) => Math.floor((new Date(`${r.sent_date || r.courier_date}T00:00:00`).getTime() - new Date(`${r.courier_date}T00:00:00`).getTime()) / 86400000))
      .filter((d) => d >= 0);
    const avgDays = turnarounds.length
      ? turnarounds.reduce((a, b) => a + b, 0) / turnarounds.length
      : null;
    return { daily, maxDaily, typeCounts, maxType, avgDays, sentThisMonth: sentThisMonth.length };
  }, [records]);
  const sentCount = records.filter(
    (r) => r.status === 'SENT' && (!sentDate || (r.sent_date || r.courier_date) === sentDate)
  ).length;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter((r) => {
      if (statusFilter !== 'ALL' && (r.status || 'PENDING') !== statusFilter) return false;
      if (dateFilter) {
        const matchDate =
          statusFilter === 'SENT' ? r.sent_date || r.courier_date : r.courier_date;
        if (matchDate !== dateFilter) return false;
      }
      if (!dateFilter && period === 'TODAY' && r.courier_date !== today) return false;
      if (!dateFilter && period === 'MONTH' && !r.courier_date?.startsWith(thisMonthPrefix)) return false;
      if (typeFilter !== 'ALL' && r.account_type !== typeFilter) return false;
      if (!q) return true;
      return [
        r.account_title,
        r.account_number,
        r.mobile_number,
        r.account_type,
        r.note || '',
        r.tracking_id || '',
        r.courier_company || '',
        formatSerial(r.serial_number),
        r.serial_number ? String(r.serial_number) : '',
        r.courier_date
      ]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [records, search, period, typeFilter, dateFilter, statusFilter, today, thisMonthPrefix]);

  // Group the visible records by courier date, newest date first.
  const grouped = useMemo(() => {
    const groups = new Map<string, CourierRecord[]>();
    for (const r of filtered) {
      const list = groups.get(r.courier_date) || [];
      list.push(r);
      groups.set(r.courier_date, list);
    }
    for (const list of groups.values()) {
      list.sort((a, b) => Number(!!b.is_urgent) - Number(!!a.is_urgent));
    }
    return Array.from(groups.entries()).sort((a, b) =>
      sortOldest ? a[0].localeCompare(b[0]) : b[0].localeCompare(a[0])
    );
  }, [filtered, sortOldest]);

  const dateFilterCount = useMemo(
    () => (dateFilter ? records.filter((r) => r.courier_date === dateFilter).length : 0),
    [records, dateFilter]
  );

  const closeFormModal = () => {
    setClosingModal('form');
    window.setTimeout(() => {
      setIsModalOpen(false);
      setClosingModal(null);
    }, 210);
  };

  const closeViewModal = () => {
    setClosingModal('view');
    window.setTimeout(() => {
      setViewTarget(null);
      setClosingModal(null);
    }, 210);
  };

  const closeStatusModal = () => {
    setClosingModal('status');
    window.setTimeout(() => {
      setStatusAction(null);
      setClosingModal(null);
    }, 210);
  };

  const closeGenerateModal = () => {
    setClosingModal('generate');
    window.setTimeout(() => {
      setIsGenerateOpen(false);
      setClosingModal(null);
      setIsCopied(false);
    }, 210);
  };

  const closeSummaryModal = () => {
    setClosingModal('summary');
    window.setTimeout(() => {
      setIsSummaryOpen(false);
      setClosingModal(null);
    }, 210);
  };

  const openNoteEditor = (record: CourierRecord) => {
    setNoteTarget(record);
    setNoteDraft(record.note || '');
    setNoteColor(record.note_color || 'yellow');
  };

  const closeNoteModal = () => {
    setClosingModal('note');
    window.setTimeout(() => {
      setNoteTarget(null);
      setClosingModal(null);
    }, 210);
  };

  const handleSaveNote = async () => {
    if (!noteTarget || !supabase) return;
    setIsSavingNote(true);
    const { error } = await supabase
      .from('courier_records')
      .update({ note: noteDraft.trim() || null, note_color: noteColor, updated_at: new Date().toISOString() })
      .eq('id', noteTarget.id);
    setIsSavingNote(false);
    if (error) {
      showToast({ message: error.message, type: 'error' });
      return;
    }
    closeNoteModal();
    showToast({
      message: noteDraft.trim()
        ? isBn ? 'নোট আপডেট হয়েছে।' : 'Note updated.'
        : isBn ? 'নোট মুছে ফেলা হয়েছে।' : 'Note cleared.',
      type: 'success'
    });
    loadRecords();
  };

  const closeDeleteModal = () => {
    setClosingModal('delete');
    window.setTimeout(() => {
      setDeleteTarget(null);
      setClosingModal(null);
    }, 210);
  };

  const resetForm = () => {
    setEditingId(null);
    setCourierDate(todayStr());
    setAccountTitle('');
    setAccountNumber('');
    setMobileNumber('');
    setAccountType('SBA');
    setFileStatus('PENDING');
    setNote('');
    setFormCompany('Sundarban Courier');
    setIsUrgent(false);
    setDuplicateRecord(null);
    setFormError(null);
    setIsTypeDropdownOpen(false);
  };

  const openAddModal = () => {
    resetForm();
    setIsModalOpen(true);
  };

  // Dashboard Add Entry launcher: auto-open the Add Courier form on arrival.
  useEffect(() => {
    if (sessionStorage.getItem('pending-entry-action') === 'courier') {
      sessionStorage.removeItem('pending-entry-action');
      openAddModal();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const openEditModal = (r: CourierRecord) => {
    setEditingId(r.id);
    setCourierDate(r.courier_date || todayStr());
    setAccountTitle(r.account_title || '');
    setAccountNumber(r.account_number || '');
    setMobileNumber(r.mobile_number || '');
    setAccountType(
      (ACCOUNT_TYPES.some((t) => t.code === r.account_type)
        ? r.account_type
        : 'SBA') as AccountTypeCode
    );
    setFileStatus(r.status === 'SENT' ? 'SENT' : 'PENDING');
    setNote(r.note || '');
    setFormCompany(r.courier_company || 'Sundarban Courier');
    setIsUrgent(!!r.is_urgent);
    setDuplicateRecord(null);
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleSave = async (force = false, addAnother = false) => {
    if (!courierDate) {
      setFormError(isBn ? 'কুরিয়ারের তারিখ বেছে নিন।' : 'Please select the courier date.');
      return;
    }
    if (!accountTitle.trim()) {
      setFormError(isBn ? 'অ্যাকাউন্ট টাইটেল লিখুন।' : 'Please enter the Account Title.');
      return;
    }
    if (!accountNumber.trim()) {
      setFormError(isBn ? 'অ্যাকাউন্ট নম্বর লিখুন।' : 'Please enter the Account Number.');
      return;
    }
    const mobile = mobileNumber.replace(/[\s-]/g, '');
    if (!/^01\d{9}$/.test(mobile)) {
      setFormError(
        isBn
          ? 'সঠিক ১১ সংখ্যার মোবাইল নম্বর দিন (01 দিয়ে শুরু)।'
          : 'Please enter a valid 11-digit mobile number starting with 01.'
      );
      return;
    }
    if (!supabase) {
      setFormError(
        isBn ? 'Supabase সংযোগ নেই, সেভ করা যাচ্ছে না।' : 'Supabase is not connected, cannot save.'
      );
      return;
    }

    if (!force) {
      const duplicate = records.find(
        (r) => r.id !== editingId && r.account_number === accountNumber.trim()
      );
      if (duplicate) {
        setDuplicateRecord(duplicate);
        return;
      }
    }
    setDuplicateRecord(null);

    setIsSaving(true);
    setFormError(null);
    const payload = {
      courier_date: courierDate,
      account_title: accountTitle.trim().toUpperCase(),
      account_number: accountNumber.trim(),
      mobile_number: mobile,
      account_type: accountType,
      status: fileStatus,
      sent_date:
        fileStatus === 'SENT'
          ? records.find((r) => r.id === editingId)?.sent_date || courierDate
          : null,
      note: note.trim() || null,
      courier_company: formCompany || null,
      is_urgent: isUrgent,
      outlet_id: currentUser?.outletId || null,
      outlet_name: currentUser?.outletName || null,
      outlet_code: currentUser?.outletCode || null,
      user_id: currentUser?.id || null,
      user_name: currentUser?.fullName || null,
      updated_at: new Date().toISOString()
    };

    const { error } = editingId
      ? await supabase.from('courier_records').update(payload).eq('id', editingId)
      : await supabase.from('courier_records').insert({
          id: `courier-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
          ...payload,
          // Always stamp the insert with the logged-in user's outlet
          // (row-level security scopes courier records by outlet).
          outlet_id: currentUser?.outletId || payload.outlet_id
        });

    setIsSaving(false);
    if (error) {
      setFormError(error.message);
      return;
    }
    if (addAnother && !editingId) {
      const keepDate = courierDate;
      resetForm();
      setCourierDate(keepDate);
    } else {
      closeFormModal();
      resetForm();
    }
    showToast({
      message: isBn
        ? editingId
          ? 'কুরিয়ার তথ্য আপডেট হয়েছে।'
          : 'কুরিয়ার তথ্য সেভ হয়েছে।'
        : editingId
          ? 'Courier record updated.'
          : 'Courier record saved.',
      type: 'success'
    });
    loadRecords();
  };

  const handleDelete = async () => {
    if (!deleteTarget || !supabase) return;
    setIsDeleting(true);
    const { error } = await supabase.from('courier_records').delete().eq('id', deleteTarget.id);
    setIsDeleting(false);
    if (error) {
      showToast({ message: error.message, type: 'error' });
      return;
    }
    const deleted = deleteTarget;
    closeDeleteModal();
    setUndoRecord(deleted);
    setUndoSeconds(10);
    if (undoTimerRef.current) window.clearTimeout(undoTimerRef.current);
    undoTimerRef.current = window.setTimeout(() => setUndoRecord(null), 10000);
    loadRecords();
  };

  const handleUndoDelete = async () => {
    if (!undoRecord || !supabase) return;
    const record = undoRecord;
    setUndoRecord(null);
    if (undoTimerRef.current) window.clearTimeout(undoTimerRef.current);
    const { error } = await supabase.from('courier_records').insert({
      ...record,
      // Always stamp the insert with the logged-in user's outlet
      // (row-level security scopes courier records by outlet).
      outlet_id: currentUser?.outletId || record.outlet_id
    });
    if (error) {
      showToast({ message: error.message, type: 'error' });
      return;
    }
    showToast({
      message: isBn ? 'ফাইলটি ফিরিয়ে আনা হয়েছে।' : 'File restored.',
      type: 'success'
    });
    loadRecords();
  };

  const inRange = (date: string, from: string, to: string) =>
    (!from || date >= from) && (!to || date <= to);
  const exportSource =
    exportFrom || exportTo
      ? records.filter((r) => inRange(r.courier_date, exportFrom, exportTo))
      : exportDate
        ? records.filter((r) => r.courier_date === exportDate)
        : filtered;

  const selectedRecords = records.filter(
    (r) => selectedIds.includes(r.id) && (r.status || 'PENDING') === 'PENDING'
  );

  const toggleSelected = (id: string) =>
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const closeBulkModal = () => {
    setClosingModal('bulk');
    window.setTimeout(() => {
      setIsBulkOpen(false);
      setClosingModal(null);
    }, 210);
  };

  const handleBulkSend = async () => {
    if (!supabase || selectedRecords.length === 0 || !bulkDate) return;
    setIsBulkSaving(true);
    const payload: Record<string, unknown> = {
      status: 'SENT',
      sent_date: bulkDate,
      updated_at: new Date().toISOString()
    };
    if (bulkTrackingId.trim()) payload.tracking_id = bulkTrackingId.trim();
    if (bulkCompany) payload.courier_company = bulkCompany;
    const { error } = await supabase
      .from('courier_records')
      .update(payload)
      .in('id', selectedRecords.map((r) => r.id));
    setIsBulkSaving(false);
    if (error) {
      showToast({ message: error.message, type: 'error' });
      return;
    }
    const count = selectedRecords.length;
    closeBulkModal();
    setSelectedIds([]);
    setBulkTrackingId('');
    setBulkCompany('Sundarban Courier');
    showToast({
      message: isBn
        ? `${count}টি ফাইল কুরিয়ার সম্পন্ন হিসেবে সেভ হয়েছে।`
        : `${count} file${count > 1 ? 's' : ''} marked as Courier Sent.`,
      type: 'success'
    });
    loadRecords();
  };

  const handleSendClick = (record: CourierRecord) => {
    if (animatingSendId) return;
    setAnimatingSendId(record.id);
    window.setTimeout(() => {
      openStatusAction(record, 'SENT');
      window.setTimeout(() => setAnimatingSendId(null), 60);
    }, 360);
  };

  const openStatusAction = (record: CourierRecord, target: CourierStatus) => {
    setActionDate(todayStr());
    setActionTrackingId('');
    setActionCompany('Sundarban Courier');
    setStatusAction({ record, target });
  };

  const handleStatusChange = async () => {
    if (!statusAction || !supabase) return;
    setIsUpdatingStatus(true);
    const { error } = await supabase
      .from('courier_records')
      .update({
        status: statusAction.target,
        sent_date: statusAction.target === 'SENT' ? actionDate : null,
        tracking_id:
          statusAction.target === 'SENT' ? actionTrackingId.trim() || statusAction.record.tracking_id : statusAction.record.tracking_id,
        courier_company:
          statusAction.target === 'SENT' ? actionCompany || statusAction.record.courier_company : statusAction.record.courier_company,
        updated_at: new Date().toISOString()
      })
      .eq('id', statusAction.record.id);
    setIsUpdatingStatus(false);
    if (error) {
      showToast({ message: error.message, type: 'error' });
      return;
    }
    closeStatusModal();
    showToast({
      message:
        statusAction.target === 'SENT'
          ? isBn
            ? 'ফাইলটি কুরিয়ার সম্পন্ন হিসেবে সেভ হয়েছে।'
            : 'File marked as Courier Sent.'
          : isBn
            ? 'ফাইলটি আবার পেন্ডিংয়ে ফিরিয়ে আনা হয়েছে।'
            : 'File moved back to Pending.',
      type: 'success'
    });
    loadRecords();
  };


  const generateRecords = records.filter((r) => {
    if (generateFrom || generateTo) return inRange(r.courier_date, generateFrom, generateTo);
    if (!generateDate) return true;
    return r.courier_date === generateDate || r.sent_date === generateDate;
  });
  const generatePending = generateRecords.filter((r) => (r.status || 'PENDING') === 'PENDING');
  const generateSent = generateRecords.filter((r) => r.status === 'SENT');

  const buildGenerateMessage = () => {
    const fmt = (d?: string | null) => (d ? formatDate(d, isBn) : '—');
    const recordLines = (list: CourierRecord[], sent: boolean) =>
      list.length === 0
        ? [isBn ? '   কোনো ফাইল নেই।' : '   No files.']
        : list.flatMap((r, i) => [
            `${i + 1}. ${formatSerial(r.serial_number) ? `[${formatSerial(r.serial_number)}] ` : ''}${r.account_title}${r.is_urgent ? (isBn ? ' 🔴 জরুরি' : ' 🔴 URGENT') : ''}`,
            `   ${isBn ? 'অ্যাকাউন্ট নম্বর' : 'Account Number'}: ${r.account_number}`,
            `   ${isBn ? 'মোবাইল' : 'Mobile'}: ${r.mobile_number}`,
            `   ${isBn ? 'অ্যাকাউন্ট টাইপ' : 'Account Type'}: ${r.account_type}`,
            `   ${isBn ? 'ইনপুট তারিখ' : 'Input Date'}: ${fmt(r.courier_date)}`,
            ...(sent
              ? [`   ${isBn ? 'পাঠানোর তারিখ' : 'Sent Date'}: ${fmt(r.sent_date || r.courier_date)}`]
              : []),
            ...(sent && r.courier_company
              ? [`   ${isBn ? 'কুরিয়ার কোম্পানি' : 'Courier Company'}: ${courierCompanyLabel(r.courier_company, isBn)}`]
              : []),
            ...(sent && r.tracking_id
              ? [`   ${isBn ? 'ট্র্যাকিং আইডি' : 'Tracking ID'}: ${r.tracking_id}`]
              : []),
            ...(r.note ? [`   ${isBn ? 'নোট' : 'Note'}: ${r.note}`] : [])
          ]);

    const lines: string[] = [
      isBn ? '📦 কুরিয়ার রিপোর্ট' : '📦 Courier Report',
      '━━━━━━━━━━━━━━━━━━━━',
      `🏢 ${isBn ? 'আউটলেট' : 'Outlet'}: ${currentUser?.outletName || '—'}${currentUser?.outletCode ? ` (${currentUser.outletCode})` : ''}`,
      `📅 ${isBn ? 'তারিখ' : 'Date'}: ${generateFrom || generateTo ? `${fmt(generateFrom || generateTo)} — ${fmt(generateTo || generateFrom)}` : generateDate ? fmt(generateDate) : fmt(today)}`,
      '',
      isBn ? '📊 সারসংক্ষেপ' : '📊 Summary',
      `⏳ ${isBn ? 'পেন্ডিং ফাইল' : 'Pending Files'}: ${generatePending.length} ${isBn ? 'টি' : ''}`.trim(),
      `✅ ${isBn ? 'কুরিয়ার সম্পন্ন' : 'Courier Sent'}: ${generateSent.length} ${isBn ? 'টি' : ''}`.trim(),
      `📁 ${isBn ? 'মোট ফাইল' : 'Total Files'}: ${generatePending.length + generateSent.length} ${isBn ? 'টি' : ''}`.trim()
    ];

    if (generateScope === 'PENDING' || generateScope === 'BOTH') {
      lines.push(
        '',
        '━━━━━━━━━━━━━━━━━━━━',
        `⏳ ${isBn ? 'পেন্ডিং ফাইল' : 'Pending Files'} (${generatePending.length})`,
        '━━━━━━━━━━━━━━━━━━━━',
        ...recordLines(generatePending, false)
      );
    }
    if (generateScope === 'SENT' || generateScope === 'BOTH') {
      lines.push(
        '',
        '━━━━━━━━━━━━━━━━━━━━',
        `✅ ${isBn ? 'কুরিয়ার সম্পন্ন' : 'Courier Sent'} (${generateSent.length})`,
        '━━━━━━━━━━━━━━━━━━━━',
        ...recordLines(generateSent, true)
      );
    }
    lines.push('', '━━━━━━━━━━━━━━━━━━━━');
    return lines.join('\n');
  };

  const handleCopyGenerate = async () => {
    try {
      await navigator.clipboard.writeText(buildGenerateMessage());
      setIsCopied(true);
      showToast({
        message: isBn ? 'মেসেজটি কপি হয়েছে।' : 'Message copied.',
        type: 'success'
      });
      window.setTimeout(() => setIsCopied(false), 2000);
    } catch {
      showToast({
        message: isBn ? 'কপি করা যায়নি, লেখাটি সিলেক্ট করে কপি করুন।' : 'Copy failed, please select the text manually.',
        type: 'error'
      });
    }
  };

  const handleWhatsAppGenerate = () => {
    const url = `https://wa.me/?text=${encodeURIComponent(buildGenerateMessage())}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const exportRows = () =>
    exportSource.map((r) => [
      formatSerial(r.serial_number),
      r.courier_date,
      r.account_title,
      r.account_number,
      r.mobile_number,
      r.account_type,
      accountTypeName(r.account_type, isBn),
      r.status === 'SENT' ? (isBn ? 'পাঠানো হয়েছে' : 'Sent') : (isBn ? 'পেন্ডিং' : 'Pending'),
      r.sent_date || '',
      r.tracking_id || '',
      r.courier_company ? courierCompanyLabel(r.courier_company, isBn) : '',
      r.note || '',
      r.outlet_name || '',
      r.user_name || ''
    ]);

  const EXPORT_HEADER = isBn
    ? [
        'ফাইল সিরিয়াল', 'কুরিয়ারের তারিখ', 'অ্যাকাউন্ট টাইটেল', 'অ্যাকাউন্ট নম্বর',
        'মোবাইল নম্বর', 'অ্যাকাউন্ট টাইপ', 'অ্যাকাউন্ট টাইপের নাম', 'ফাইলের স্ট্যাটাস',
        'পাঠানোর তারিখ', 'ট্র্যাকিং আইডি', 'কুরিয়ার কোম্পানি', 'নোট', 'আউটলেট', 'এন্ট্রি করেছেন'
      ]
    : [
        'File Serial', 'Courier Date', 'Account Title', 'Account Number',
        'Mobile Number', 'Account Type', 'Account Type Name', 'File Status',
        'Sent Date', 'Tracking ID', 'Courier Company', 'Note', 'Outlet', 'Entered By'
      ];

  const downloadBlob = (content: BlobPart, type: string, filename: string) => {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const escapeHtml = (v: string) =>
    String(v ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  const buildExportTableHtml = (forPrint = false) => {
    const head = EXPORT_HEADER.map(
      (h) =>
        `<th style="border:1px solid #cbd5e1;background:#ecfdf5;color:#065f46;padding:8px 10px;text-align:left;font-size:12px;">${escapeHtml(h)}</th>`
    ).join('');
    const body = exportRows()
      .map(
        (row, i) =>
          `<tr>${row
            .map(
              (cell) =>
                `<td style="border:1px solid #e2e8f0;padding:7px 10px;font-size:12px;${i % 2 ? 'background:#f8fafc;' : ''}">${escapeHtml(cell)}</td>`
            )
            .join('')}</tr>`
      )
      .join('');
    const title = isBn ? `কুরিয়ার রেকর্ড — ${currentUser?.outletName || 'আউটলেট'}${exportDate ? ` — ${exportDate}` : ''}` : `Courier Records — ${currentUser?.outletName || 'Outlet'}${exportDate ? ` — ${exportDate}` : ''}`;
    return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${escapeHtml(title)}</title></head>
<body style="font-family:Arial,Helvetica,sans-serif;color:#0f172a;${forPrint ? 'margin:28px;' : ''}">
<h2 style="margin:0 0 4px;color:#065f46;">${escapeHtml(title)}</h2>
<p style="margin:0 0 14px;font-size:12px;color:#64748b;">${isBn ? `তৈরি করা হয়েছে: ${today} &nbsp;•&nbsp; মোট রেকর্ড: ${exportSource.length}` : `Generated: ${today} &nbsp;•&nbsp; Total records: ${exportSource.length}`}</p>
<table style="border-collapse:collapse;width:100%;"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table>
</body></html>`;
  };

  const handleExport = (format: 'csv' | 'excel' | 'pdf' | 'word' | 'txt' | 'json') => {
    setIsExportMenuOpen(false);
    const base = exportFrom || exportTo ? `courier-records-${exportFrom || exportTo}-to-${exportTo || exportFrom}` : exportDate ? `courier-records-${exportDate}` : `courier-records-${today}`;
    if (format === 'csv') {
      const escape = (v: string) => `"${String(v ?? '').replace(/"/g, '""')}"`;
      const lines = exportRows().map((row) => row.map(escape).join(','));
      downloadBlob(
        '\ufeff' + [EXPORT_HEADER.map(escape).join(','), ...lines].join('\n'),
        'text/csv;charset=utf-8;',
        `${base}.csv`
      );
    } else if (format === 'excel') {
      downloadBlob(
        '\ufeff' + buildExportTableHtml(),
        'application/vnd.ms-excel;charset=utf-8;',
        `${base}.xls`
      );
    } else if (format === 'word') {
      downloadBlob(
        '\ufeff' + buildExportTableHtml(),
        'application/msword;charset=utf-8;',
        `${base}.doc`
      );
    } else if (format === 'txt') {
      const text = [
        isBn ? `কুরিয়ার রেকর্ড — ${currentUser?.outletName || 'আউটলেট'}` : `Courier Records — ${currentUser?.outletName || 'Outlet'}`,
        isBn ? `তৈরি করা হয়েছে: ${today} | মোট রেকর্ড: ${exportSource.length}` : `Generated: ${today} | Total records: ${exportSource.length}`,
        '='.repeat(72),
        ...exportRows().map((row) =>
          EXPORT_HEADER.map((h, i) => `${h}: ${row[i] || '-'}`).join('\n')
        ).join(`\n${'-'.repeat(72)}\n`)
      ].join('\n');
      downloadBlob(text, 'text/plain;charset=utf-8;', `${base}.txt`);
    } else if (format === 'json') {
      downloadBlob(
        JSON.stringify(exportSource, null, 2),
        'application/json;charset=utf-8;',
        `${base}.json`
      );
    } else if (format === 'pdf') {
      const win = window.open('', '_blank');
      if (!win) {
        showToast({
          message: isBn
            ? 'PDF খুলতে ব্রাউজারের পপআপ অনুমতি দিন।'
            : 'Please allow popups to open the PDF view.',
          type: 'error'
        });
        return;
      }
      win.document.write(
        buildExportTableHtml(true) +
          '<script>window.onload=function(){setTimeout(function(){window.print();},250);};</' +
          'script>'
      );
      win.document.close();
    }
  };

  const selectedTypeName = accountTypeName(accountType, isBn);

  return (
    <div className="space-y-4 animate-in fade-in duration-200">
      <style>{`
        @keyframes courier-backdrop-in { from { opacity: 0; } to { opacity: 1; } }
        @keyframes courier-backdrop-out { from { opacity: 1; } to { opacity: 0; } }
        @keyframes courier-panel-in {
          0% { opacity: 0; transform: translateY(18px) scale(0.96); }
          60% { opacity: 1; transform: translateY(-2px) scale(1.005); }
          100% { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes courier-panel-out {
          from { opacity: 1; transform: translateY(0) scale(1); }
          to { opacity: 0; transform: translateY(14px) scale(0.96); }
        }
        @keyframes courier-menu-pop {
          from { opacity: 0; transform: translateY(-6px) scale(0.97); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
        .courier-backdrop { animation: courier-backdrop-in 0.22s ease-out both; }
        .courier-backdrop-closing { animation: courier-backdrop-out 0.21s ease-in both; }
        .courier-panel { animation: courier-panel-in 0.32s cubic-bezier(0.22, 1, 0.36, 1) both; }
        .courier-panel-closing { animation: courier-panel-out 0.21s ease-in both; }
        .courier-menu-pop { animation: courier-menu-pop 0.18s cubic-bezier(0.22, 1, 0.36, 1) both; transform-origin: top right; }
        @keyframes courier-send-icon-fly {
          0% { transform: translate3d(0, 0, 0) scale(1); opacity: 1; }
          70% { transform: translate3d(42px, -1px, 0) scale(1.08); opacity: 1; }
          100% { transform: translate3d(56px, -2px, 0) scale(1.05); opacity: 0; }
        }
        @keyframes courier-send-text-vanish {
          0% { opacity: 1; }
          55% { opacity: 0.25; }
          100% { opacity: 0; }
        }
        .courier-send-icon-flying { animation: courier-send-icon-fly 0.34s cubic-bezier(0.4, 0, 0.2, 1) both; will-change: transform, opacity; }
        .courier-send-text-vanishing { animation: courier-send-text-vanish 0.3s ease-out both; will-change: opacity; }
        @media (prefers-reduced-motion: reduce) {
          .courier-backdrop, .courier-backdrop-closing, .courier-panel, .courier-panel-closing, .courier-menu-pop, .courier-send-icon-flying, .courier-send-text-vanishing { animation-duration: 0.01s; }
        }
      `}</style>
      {/* Header */}
      <div data-font-area="courier-section-header" className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
              {isBn ? 'আউটলেট ফাইল কুরিয়ার' : 'Outlet File Courier'}
            </span>
            <span className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              • {currentUser?.outletName || ''}
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight mt-1 text-slate-900 dark:text-white">
            {isBn ? 'কুরিয়ার সেকশন' : 'Courier Section'}
          </h1>
          <p className={`text-xs mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            {isBn
              ? 'আউটলেটের ফাইল কুরিয়ারের সকল তথ্য এক জায়গায় সংরক্ষণ ও বিশ্লেষণ করুন।'
              : 'Save and analyse every outlet file courier record in one place.'}
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          <button
            type="button"
            onClick={() => { setSummaryMonth(todayStr().slice(0, 7)); setIsSummaryOpen(true); }}
            className={`flex items-center gap-1.5 px-3.5 py-2.5 rounded-full text-xs font-extrabold border shadow-sm transition-all cursor-pointer active:scale-[0.98] ${
              isDark
                ? 'bg-teal-500/10 hover:bg-teal-500/20 text-teal-300 border-teal-500/30'
                : 'bg-teal-50 hover:bg-teal-100 text-teal-800 border-teal-200'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5 text-teal-600" />
            {isBn ? 'মাসের সারসংক্ষেপ' : 'Monthly Summary'}
          </button>
          <button
            type="button"
            onClick={() => setIsGenerateOpen(true)}
            className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-full text-xs font-extrabold text-white shadow-md transition-all cursor-pointer bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 hover:shadow-lg active:scale-[0.98]"
          >
            <Sparkles className="w-3.5 h-3.5" />
            {isBn ? 'জেনারেট' : 'Generate'}
          </button>
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                if (!isExportMenuOpen && dateFilter && !exportDate) setExportDate(dateFilter);
                setIsExportMenuOpen((open) => !open);
              }}
              disabled={records.length === 0}
              className={`flex items-center gap-1.5 px-3.5 py-2.5 rounded-full text-xs font-bold border transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                isDark
                  ? 'bg-slate-800/80 hover:bg-slate-800 text-slate-200 border-slate-700'
                  : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200 shadow-2xs'
              }`}
            >
              <Download className="w-3.5 h-3.5 text-emerald-500" />
              {isBn ? 'ডাউনলোড' : 'Export'}
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform duration-200 ${isExportMenuOpen ? 'rotate-180' : ''}`}
              />
            </button>
            {isExportMenuOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setIsExportMenuOpen(false)} />
                <div
                  className={`absolute right-0 top-full mt-2 z-50 w-72 rounded-2xl border shadow-2xl p-1.5 courier-menu-pop ${
                    isDark ? 'bg-[#1E293B] border-slate-700' : 'bg-white border-slate-200'
                  }`}
                >
                  <p
                    className={`px-3 pt-2 pb-1.5 text-[10px] font-bold uppercase tracking-wider ${
                      isDark ? 'text-slate-500' : 'text-slate-400'
                    }`}
                  >
                    {isBn ? 'ডাউনলোডের তারিখ (ঐচ্ছিক)' : 'Download date (optional)'}
                  </p>
                  <div className="px-1.5 pb-1">
                    <div className={`grid grid-cols-2 gap-1 p-1 rounded-full border mb-2 ${isDark ? 'bg-slate-900/70 border-slate-700' : 'bg-slate-100/80 border-slate-200'}`}>
                      {([
                        { id: 'SINGLE', label: isBn ? 'একটি তারিখ' : 'Single Date' },
                        { id: 'RANGE', label: isBn ? 'তারিখের রেঞ্জ' : 'Date Range' }
                      ] as const).map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => {
                            setExportMode(m.id);
                            setExportRangeStep('FROM');
                            if (m.id === 'SINGLE') { setExportFrom(''); setExportTo(''); }
                            else setExportDate('');
                          }}
                          className={`py-1.5 rounded-full text-[11px] font-extrabold cursor-pointer transition-all ${
                            exportMode === m.id
                              ? 'bg-emerald-600 text-white shadow-sm'
                              : isDark ? 'text-slate-300 hover:bg-slate-800' : 'text-slate-600 hover:bg-white'
                          }`}
                        >
                          {m.label}
                        </button>
                      ))}
                    </div>
                    {exportMode === 'RANGE' && (
                      <div className="flex items-center gap-1.5 mb-2">
                        {([
                          { id: 'FROM', label: isBn ? 'থেকে' : 'From', value: exportFrom },
                          { id: 'TO', label: isBn ? 'পর্যন্ত' : 'To', value: exportTo }
                        ] as const).map((step) => (
                          <button
                            key={step.id}
                            type="button"
                            onClick={() => setExportRangeStep(step.id)}
                            className={`flex-1 px-2 py-1.5 rounded-full text-[11px] font-bold border cursor-pointer truncate ${
                              exportRangeStep === step.id
                                ? 'border-emerald-500 bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
                                : isDark ? 'border-slate-700 text-slate-300' : 'border-slate-200 text-slate-600'
                            }`}
                          >
                            {step.label}: {step.value ? formatDate(step.value, isBn) : '—'}
                          </button>
                        ))}
                      </div>
                    )}
                    <CustomDatePicker
                      value={exportMode === 'SINGLE' ? exportDate : exportRangeStep === 'FROM' ? exportFrom : exportTo}
                      onChange={(d) => {
                        if (exportMode === 'SINGLE') {
                          setExportDate(d);
                        } else if (exportRangeStep === 'FROM') {
                          setExportFrom(d);
                          setExportRangeStep('TO');
                        } else {
                          setExportTo(d);
                        }
                      }}
                      label={exportMode === 'SINGLE' ? '' : exportRangeStep === 'FROM' ? (isBn ? 'শুরুর তারিখ বেছে নিন' : 'Pick start date') : (isBn ? 'শেষের তারিখ বেছে নিন' : 'Pick end date')}
                      isDark={isDark}
                    />
                    <div className="flex items-center justify-between gap-2 mt-2 px-1">
                      <p className={`text-[11px] font-semibold ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                        {exportFrom || exportTo
                          ? `${formatDate(exportFrom || exportTo, isBn)} — ${formatDate(exportTo || exportFrom, isBn)}: ${exportSource.length} ${isBn ? 'টি কুরিয়ার' : 'courier(s)'}`
                          : exportDate
                          ? `${formatDate(exportDate, isBn)} — ${records.filter((r) => r.courier_date === exportDate).length} ${isBn ? 'টি কুরিয়ার' : 'courier(s)'}`
                          : isBn
                            ? `তারিখ না বাছলে পেজে দেখানো ${filtered.length}টি তথ্য যাবে।`
                            : `No date = the ${filtered.length} record(s) shown on the page.`}
                      </p>
                      {(exportDate || exportFrom || exportTo) && (
                        <button
                          type="button"
                          onClick={() => { setExportDate(''); setExportFrom(''); setExportTo(''); }}
                          className="shrink-0 inline-flex items-center gap-1 text-[11px] font-bold text-rose-500 hover:text-rose-400 cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                          {isBn ? 'সব তারিখ' : 'All dates'}
                        </button>
                      )}
                    </div>
                  </div>
                  <div className={`mx-2 my-1.5 border-t ${isDark ? 'border-slate-700/70' : 'border-slate-100'}`} />
                  <p
                    className={`px-3 pt-1 pb-1.5 text-[10px] font-bold uppercase tracking-wider ${
                      isDark ? 'text-slate-500' : 'text-slate-400'
                    }`}
                  >
                    {isBn ? 'ফাইল ফরম্যাট বেছে নিন' : 'Choose file format'}
                  </p>
                  {(
                    [
                      { id: 'excel', label: 'Excel', ext: '.xls', icon: FileSpreadsheet, color: 'text-emerald-500 bg-emerald-50 dark:bg-emerald-500/10' },
                      { id: 'csv', label: 'CSV', ext: '.csv', icon: FileText, color: 'text-teal-500 bg-teal-50 dark:bg-teal-500/10' },
                      { id: 'pdf', label: 'PDF', ext: '.pdf', icon: Printer, color: 'text-rose-500 bg-rose-50 dark:bg-rose-500/10' },
                      { id: 'word', label: 'Word', ext: '.doc', icon: FileText, color: 'text-blue-500 bg-blue-50 dark:bg-blue-500/10' },
                      { id: 'txt', label: isBn ? 'টেক্সট' : 'Text', ext: '.txt', icon: FileText, color: 'text-slate-500 bg-slate-100 dark:bg-slate-800' },
                      { id: 'json', label: 'JSON', ext: '.json', icon: Braces, color: 'text-amber-500 bg-amber-50 dark:bg-amber-500/10' }
                    ] as const
                  ).map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        disabled={exportSource.length === 0}
                        onClick={() => handleExport(item.id)}
                        className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-left transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                          isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-50'
                        }`}
                      >
                        <span className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${item.color}`}>
                          <Icon className="w-4 h-4" />
                        </span>
                        <span className="flex-1 text-xs font-bold">{item.label}</span>
                        <span className={`text-[10px] font-mono ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                          {item.ext}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </div>
          <button
            type="button"
            onClick={openAddModal}
            className="flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white shadow-md transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            {isBn ? 'কুরিয়ার যোগ করুন' : 'Add Courier'}
          </button>
        </div>
      </div>

      {/* Stat boxes */}
      <p className={`text-[11px] font-bold uppercase tracking-wider ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
        {isBn ? 'ফাইলের অবস্থা অনুযায়ী হিসাব' : 'File status summary'}
      </p>
      <div data-font-area="courier-section-stats" className="relative z-30 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 md:gap-4">
        <div
          role="button"
          tabIndex={0}
          onClick={() => {
            if (activeBox === 'TODAY') {
              setActiveBox(null);
              setPeriod('ALL');
            } else {
              setActiveBox('TODAY');
              setPeriod('TODAY');
              setStatusFilter('ALL');
              setDateFilter('');
            }
          }}
          className={`rounded-2xl border p-4 md:p-5 cursor-pointer transition-all hover:-translate-y-0.5 hover:shadow-md ${cardBg} ${
            activeBox === 'TODAY'
              ? 'ring-2 ring-emerald-500/60 border-emerald-400'
              : ''
          }`}
        >
          <div className="flex items-start justify-between">
            <div>
              <p className={`text-xs font-bold ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                {isBn ? 'আজকের কুরিয়ার' : "Today's Courier"}
              </p>
              <p className="text-3xl font-extrabold mt-1 text-emerald-600 dark:text-emerald-400">
                {todaysCount}
              </p>
              <p className={`text-[11px] mt-1 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                {formatDate(today, isBn)}
              </p>
              <p className="text-[10px] font-bold mt-1.5 text-emerald-600 dark:text-emerald-400">
                {activeBox === 'TODAY'
                  ? isBn
                    ? 'সব দেখতে আবার চাপ দিন'
                    : 'Click again to show all'
                  : isBn
                    ? 'আজকের তথ্য দেখতে চাপ দিন'
                    : "Click to view today's records"}
              </p>
            </div>
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                isDark ? 'bg-emerald-500/15 text-emerald-400' : 'bg-emerald-50 text-emerald-600'
              }`}
            >
              <Truck className="w-5 h-5" />
            </div>
          </div>
        </div>

        <div
          role="button"
          tabIndex={0}
          onClick={() => {
            if (activeBox === 'TOTAL') {
              setActiveBox(null);
              setStatusFilter('ALL');
              setDateFilter('');
            } else {
              setActiveBox('TOTAL');
              setPeriod('ALL');
              setStatusFilter('SENT');
              setDateFilter(totalDate);
            }
          }}
          className={`rounded-2xl border p-4 md:p-5 cursor-pointer transition-all hover:-translate-y-0.5 hover:shadow-md ${cardBg} ${
            activeBox === 'TOTAL'
              ? 'ring-2 ring-indigo-500/60 border-indigo-400'
              : ''
          }`}
        >
          <div className="flex items-start justify-between">
            <div>
              <p className={`text-xs font-bold ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                {isBn ? 'মোট কুরিয়ার' : 'Total Courier'}
              </p>
              <p
                className={`text-3xl font-extrabold mt-1 ${
                  isDark ? 'text-slate-100' : 'text-slate-900'
                }`}
              >
                {totalSentCount}
              </p>
              <p className={`text-[11px] mt-1 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                {totalDate
                  ? formatDate(totalDate, isBn)
                  : isBn
                    ? `এই মাসে পাঠানো ${sentThisMonthCount}টি`
                    : `${sentThisMonthCount} sent this month`}
              </p>
              <p className="text-[10px] font-bold mt-1.5 text-indigo-600 dark:text-indigo-400">
                {activeBox === 'TOTAL'
                  ? isBn
                    ? 'সব দেখতে আবার চাপ দিন'
                    : 'Click again to show all'
                  : isBn
                    ? 'পাঠানো ফাইল দেখতে চাপ দিন'
                    : 'Click to view sent files'}
              </p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <BoxDatePicker
                value={totalDate}
                onChange={setTotalDate}
                isDark={isDark}
                isBn={isBn}
                accent="emerald"
              />
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                  isDark ? 'bg-indigo-500/15 text-indigo-400' : 'bg-indigo-50 text-indigo-600'
                }`}
              >
                <PackageCheck className="w-5 h-5" />
              </div>
            </div>
          </div>
        </div>

        <div
          role="button"
          tabIndex={0}
          onClick={() => {
            if (activeBox === 'PENDING') {
              setActiveBox(null);
              setStatusFilter('ALL');
              setDateFilter('');
            } else {
              setActiveBox('PENDING');
              setPeriod('ALL');
              setStatusFilter('PENDING');
              setDateFilter(pendingDate);
            }
          }}
          className={`rounded-2xl border p-4 md:p-5 text-left transition-all cursor-pointer hover:-translate-y-0.5 hover:shadow-md ${cardBg} ${
            activeBox === 'PENDING' ? 'ring-2 ring-amber-500/60 border-amber-400' : ''
          }`}
        >
          <div className="flex items-start justify-between">
            <div>
              <p className={`text-xs font-bold ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                {isBn ? 'পেন্ডিং ফাইল' : 'Pending Files'}
              </p>
              <p className="text-3xl font-extrabold mt-1 text-amber-500">{pendingCount}</p>
              <p className={`text-[11px] mt-1 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                {pendingDate
                  ? formatDate(pendingDate, isBn)
                  : isBn
                    ? 'অফিসে থাকা ফাইল'
                    : 'Files still at the office'}
              </p>
              <p className="text-[10px] font-bold mt-1.5 text-amber-600 dark:text-amber-400">
                {activeBox === 'PENDING'
                  ? isBn
                    ? 'সব দেখতে আবার চাপ দিন'
                    : 'Click again to show all'
                  : isBn
                    ? 'দেখতে চাপ দিন'
                    : 'Click to view'}
              </p>
            </div>
            <div className="flex flex-col items-end gap-2 shrink-0">
              <div className="flex items-center gap-1.5">
              <BoxDatePicker
                value={pendingDate}
                onChange={setPendingDate}
                isDark={isDark}
                isBn={isBn}
                accent="amber"
              />
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                  isDark ? 'bg-amber-500/15 text-amber-400' : 'bg-amber-50 text-amber-600'
                }`}
              >
                <Clock3 className="w-5 h-5" />
              </div>
              </div>
              {overduePendingCount > 0 && (
                <p className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full whitespace-nowrap bg-red-50 text-red-600 border border-red-200 text-[9px] font-extrabold dark:bg-red-500/10 dark:text-red-400 dark:border-red-500/30">
                  <TriangleAlert className="w-2.5 h-2.5 shrink-0" />
                  {isBn ? `${overduePendingCount}টি ৭ দিন+` : `${overduePendingCount} over 7 days`}
                </p>
              )}
            </div>
          </div>
        </div>

        <div
          role="button"
          tabIndex={0}
          onClick={() => {
            if (activeBox === 'SENT') {
              setActiveBox(null);
              setStatusFilter('ALL');
              setDateFilter('');
            } else {
              setActiveBox('SENT');
              setPeriod('ALL');
              setStatusFilter('SENT');
              setDateFilter(sentDate);
            }
          }}
          className={`rounded-2xl border p-4 md:p-5 text-left transition-all cursor-pointer hover:-translate-y-0.5 hover:shadow-md ${cardBg} ${
            activeBox === 'SENT' ? 'ring-2 ring-emerald-500/60 border-emerald-400' : ''
          }`}
        >
          <div className="flex items-start justify-between">
            <div>
              <p className={`text-xs font-bold ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                {isBn ? 'কুরিয়ার সম্পন্ন' : 'Courier Sent'}
              </p>
              <p className="text-3xl font-extrabold mt-1 text-emerald-600 dark:text-emerald-400">
                {sentCount}
              </p>
              <p className={`text-[11px] mt-1 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                {sentDate
                  ? formatDate(sentDate, isBn)
                  : isBn
                    ? 'পাঠানো হয়ে গেছে'
                    : 'Files already sent'}
              </p>
              <p className="text-[10px] font-bold mt-1.5 text-emerald-600 dark:text-emerald-400">
                {activeBox === 'SENT'
                  ? isBn
                    ? 'সব দেখতে আবার চাপ দিন'
                    : 'Click again to show all'
                  : isBn
                    ? 'দেখতে চাপ দিন'
                    : 'Click to view'}
              </p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <BoxDatePicker
                value={sentDate}
                onChange={setSentDate}
                isDark={isDark}
                isBn={isBn}
                accent="emerald"
              />
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                  isDark ? 'bg-emerald-500/15 text-emerald-400' : 'bg-emerald-50 text-emerald-600'
                }`}
              >
                <SendHorizonal className="w-5 h-5" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {statusFilter !== 'ALL' && (
        <div className="flex items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-bold border ${
              statusFilter === 'PENDING'
                ? 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/10 dark:text-amber-300 dark:border-amber-500/30'
                : 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-300 dark:border-emerald-500/30'
            }`}
          >
            {statusFilter === 'PENDING' ? <Clock3 className="w-3.5 h-3.5" /> : <SendHorizonal className="w-3.5 h-3.5" />}
            {statusFilter === 'PENDING'
              ? isBn
                ? `শুধু পেন্ডিং ফাইল দেখাচ্ছে (${filtered.length}টি)`
                : `Showing pending files only (${filtered.length})`
              : isBn
                ? `শুধু পাঠানো ফাইল দেখাচ্ছে (${filtered.length}টি)`
                : `Showing sent files only (${filtered.length})`}
          </span>
          <button
            type="button"
            onClick={() => { setStatusFilter('ALL'); setActiveBox(null); setDateFilter(''); }}
            className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-[11px] font-bold border cursor-pointer ${
              isDark ? 'border-slate-700 text-slate-300 hover:bg-slate-800' : 'border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            <X className="w-3 h-3" />
            {isBn ? 'সব দেখুন' : 'Show all'}
          </button>
        </div>
      )}

      {/* Search + filters */}
      {/* Compact collapsible analytics */}
      <div className={`rounded-2xl border overflow-hidden ${cardBg}`}>
        <button
          type="button"
          onClick={() => setIsAnalyticsOpen((v) => !v)}
          className="w-full flex items-center gap-2.5 px-4 py-2.5 cursor-pointer text-left"
        >
          <span className="w-7 h-7 rounded-lg bg-violet-100 text-violet-600 dark:bg-violet-500/15 dark:text-violet-400 flex items-center justify-center shrink-0">
            <BarChart3 className="w-4 h-4" />
          </span>
          <span className={`text-xs font-extrabold ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>
            {isBn ? 'এই মাসের অ্যানালাইসিস' : 'This Month Analytics'}
          </span>
          <span className={`text-[11px] font-bold ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            {isBn
              ? `পাঠানো ${analytics.sentThisMonth}টি${analytics.avgDays !== null ? ` · গড়ে ${analytics.avgDays.toFixed(1)} দিনে` : ''}`
              : `${analytics.sentThisMonth} sent${analytics.avgDays !== null ? ` · avg ${analytics.avgDays.toFixed(1)} days` : ''}`}
          </span>
          <ChevronDown
            className={`w-4 h-4 ml-auto shrink-0 transition-transform duration-300 ${isAnalyticsOpen ? 'rotate-180' : ''} ${isDark ? 'text-slate-400' : 'text-slate-500'}`}
          />
        </button>
        <div
          className="grid transition-all duration-300 ease-out"
          style={{
            gridTemplateRows: isAnalyticsOpen ? '1fr' : '0fr',
            opacity: isAnalyticsOpen ? 1 : 0
          }}
        >
          <div className="overflow-hidden">
            <div className={`grid md:grid-cols-5 gap-4 px-4 pb-3.5 pt-1 border-t ${isDark ? 'border-slate-800' : 'border-slate-100'}`}>
              <div className="md:col-span-3">
                <p className={`text-[10px] font-extrabold uppercase tracking-wide mb-2 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  {isBn ? 'প্রতিদিন পাঠানো ফাইল' : 'Files sent per day'}
                </p>
                <div className="flex items-end gap-[3px] h-16">
                  {analytics.daily.map((d) => (
                    <div
                      key={d.day}
                      title={`${d.day}: ${d.count}`}
                      className={`flex-1 rounded-t-sm transition-all ${d.count > 0 ? 'bg-emerald-500' : isDark ? 'bg-slate-800' : 'bg-slate-100'}`}
                      style={{ height: `${Math.max(6, (d.count / analytics.maxDaily) * 100)}%` }}
                    />
                  ))}
                </div>
                <div className={`flex justify-between text-[9px] font-bold mt-1 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                  <span>1</span>
                  <span>{Math.ceil(analytics.daily.length / 2)}</span>
                  <span>{analytics.daily.length}</span>
                </div>
              </div>
              <div className="md:col-span-2">
                <p className={`text-[10px] font-extrabold uppercase tracking-wide mb-2 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  {isBn ? 'অ্যাকাউন্ট টাইপ অনুযায়ী' : 'By account type'}
                </p>
                <div className="space-y-1.5">
                  {analytics.typeCounts.length === 0 && (
                    <p className={`text-[11px] ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                      {isBn ? 'এখনো কোনো তথ্য নেই' : 'No data yet'}
                    </p>
                  )}
                  {analytics.typeCounts.map((t) => (
                    <div key={t.code} className="flex items-center gap-2">
                      <span className={`w-12 text-[10px] font-extrabold ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>{t.code}</span>
                      <div className={`flex-1 h-2 rounded-full overflow-hidden ${isDark ? 'bg-slate-800' : 'bg-slate-100'}`}>
                        <div
                          className="h-full rounded-full bg-violet-500 transition-all"
                          style={{ width: `${(t.count / analytics.maxType) * 100}%` }}
                        />
                      </div>
                      <span className={`w-6 text-right text-[11px] font-extrabold ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>{t.count}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className={`relative z-0 rounded-2xl border p-2.5 md:p-3 ${cardBg}`}>
        <div className="flex flex-col lg:flex-row lg:items-center gap-2">
          <div className="relative flex-1">
            <Search
              className={`w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 ${
                isDark ? 'text-slate-500' : 'text-slate-400'
              }`}
            />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={
                isBn
                  ? 'নাম, অ্যাকাউন্ট নম্বর, মোবাইল বা নোট দিয়ে খুঁজুন…'
                  : 'Search by name, account number, mobile or note…'
              }
              className={`${inputCls} pl-10 rounded-full !py-2`}
            />
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {(
              [
                { id: 'ALL', label: isBn ? 'সব' : 'All' },
                { id: 'TODAY', label: isBn ? 'আজ' : 'Today' },
                { id: 'MONTH', label: isBn ? 'এই মাস' : 'This Month' }
              ] as const
            ).map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => { setPeriod(p.id); setDateFilter(''); setActiveBox(null); setStatusFilter('ALL'); }}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                  period === p.id && !dateFilter
                    ? isDark
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'bg-[#18181B] text-white shadow-sm'
                    : isDark
                      ? 'bg-slate-800/60 hover:bg-slate-800 text-slate-300 border border-slate-700/60'
                      : 'bg-white hover:bg-slate-50 text-slate-600 border border-slate-200'
                }`}
              >
                {p.label}
              </button>
            ))}
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              title={isBn ? 'অ্যাকাউন্ট টাইপ' : 'Account Type'}
              className={`px-3 py-1.5 rounded-full border text-xs font-bold outline-none cursor-pointer ${
                isDark
                  ? 'bg-slate-900 border-slate-700 text-slate-100'
                  : 'bg-white border-slate-200 text-slate-700'
              }`}
            >
              <option value="ALL">{isBn ? 'সব টাইপ' : 'All Types'}</option>
              {ACCOUNT_TYPES.map((t) => (
                <option key={t.code} value={t.code} title={isBn ? t.bnName : t.name}>
                  {t.code}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setSortOldest((v) => !v)}
              title={isBn ? 'সবচেয়ে পুরনো পেন্ডিং আগে দেখান' : 'Show oldest pending first'}
              className={`px-3 py-1.5 rounded-full text-xs font-bold border cursor-pointer whitespace-nowrap transition-all ${
                sortOldest
                  ? 'bg-amber-500 border-amber-500 text-white shadow-sm'
                  : isDark
                    ? 'bg-slate-800/60 hover:bg-slate-800 text-slate-300 border-slate-700/60'
                    : 'bg-white hover:bg-slate-50 text-slate-600 border-slate-200'
              }`}
            >
              {isBn ? 'পুরনো আগে' : 'Oldest First'}
            </button>
          </div>
        </div>

        {/* Specific date filter — pick a date to see only that day's couriers */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-2 mt-2">
          <div className="w-full sm:w-[260px] shrink-0 [&_button]:!py-1.5">
            <CustomDatePicker
              value={dateFilter}
              onChange={(d) => setDateFilter(d)}
              label=""
              isDark={isDark}
            />
          </div>
          {dateFilter ? (
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-300 dark:border-emerald-500/30">
                <CalendarDays className="w-3.5 h-3.5" />
                {formatDate(dateFilter, isBn)} — {dateFilterCount}{' '}
                {isBn ? 'টি কুরিয়ার' : dateFilterCount === 1 ? 'courier' : 'couriers'}
              </span>
              <button
                type="button"
                onClick={() => setDateFilter('')}
                className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-[11px] font-bold border cursor-pointer ${
                  isDark
                    ? 'border-slate-700 text-slate-300 hover:bg-slate-800'
                    : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                <X className="w-3 h-3" />
                {isBn ? 'সব তারিখ দেখুন' : 'Show All Dates'}
              </button>
            </div>
          ) : (
            <p className={`text-[11px] font-medium ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
              {isBn
                ? 'নির্দিষ্ট তারিখ বেছে নিলে শুধু ওই দিনের কুরিয়ার তথ্য দেখাবে।'
                : 'Pick a specific date to see only that day\'s courier records.'}
            </p>
          )}
        </div>
      </div>

      {/* Records, grouped by courier date */}
      {isLoading ? (
        <div className={`rounded-2xl border p-10 flex items-center justify-center gap-2 ${cardBg}`}>
          <Loader2 className="w-5 h-5 animate-spin text-emerald-500" />
          <span className={`text-sm font-semibold ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
            {isBn ? 'কুরিয়ার তথ্য লোড হচ্ছে…' : 'Loading courier records…'}
          </span>
        </div>
      ) : loadError ? (
        <div className={`rounded-2xl border p-6 text-center ${cardBg}`}>
          <p className="text-sm font-semibold text-rose-500">{loadError}</p>
          <button
            type="button"
            onClick={loadRecords}
            className="mt-3 px-4 py-2 rounded-full text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer"
          >
            {isBn ? 'আবার চেষ্টা করুন' : 'Try Again'}
          </button>
        </div>
      ) : grouped.length === 0 ? (
        <div className={`rounded-2xl border p-10 text-center ${cardBg}`}>
          <Inbox className={`w-10 h-10 mx-auto ${isDark ? 'text-slate-600' : 'text-slate-300'}`} />
          <p
            className={`text-sm font-bold mt-3 ${isDark ? 'text-slate-200' : 'text-slate-700'}`}
          >
            {records.length === 0
              ? isBn
                ? 'এখনো কোনো কুরিয়ার তথ্য যোগ করা হয়নি।'
                : 'No courier records yet.'
              : isBn
                ? 'খোঁজার সঙ্গে মিলে এমন কোনো রেকর্ড পাওয়া যায়নি।'
                : 'No records match your search.'}
          </p>
          {records.length === 0 && (
            <button
              type="button"
              onClick={openAddModal}
              className="mt-4 inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white shadow-md cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              {isBn ? 'প্রথম কুরিয়ার যোগ করুন' : 'Add Your First Courier'}
            </button>
          )}
        </div>
      ) : (
        grouped.map(([date, items]) => (
          <div key={date} data-font-area="courier-section-list" className={`rounded-2xl border overflow-hidden ${cardBg}`}>
            <div
              className={`flex items-center justify-between px-4 md:px-5 py-3 border-b ${
                isDark ? 'border-slate-800 bg-slate-900/40' : 'border-slate-100 bg-slate-50/70'
              }`}
            >
              <div className="flex items-center gap-2">
                <CalendarDays className="w-4 h-4 text-emerald-500" />
                <span
                  className={`text-xs font-extrabold ${isDark ? 'text-slate-100' : 'text-slate-800'}`}
                >
                  {formatDate(date, isBn)}
                </span>
                {date === today && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300">
                    {isBn ? 'আজ' : 'Today'}
                  </span>
                )}
              </div>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                  isDark ? 'bg-slate-800 text-slate-300' : 'bg-slate-100 text-slate-600'
                }`}
              >
                {items.length} {isBn ? 'টি কুরিয়ার' : items.length === 1 ? 'courier' : 'couriers'}
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] text-left">
                <thead>
                  <tr
                    className={`text-[10px] uppercase tracking-wider ${
                      isDark ? 'text-slate-500' : 'text-slate-400'
                    }`}
                  >
                    <th className="pl-4 md:pl-5 pr-1 py-3 w-10" />
                    <th className="px-4 md:px-5 py-3 font-bold">
                      {isBn ? 'অ্যাকাউন্ট টাইটেল' : 'Account Title'}
                    </th>
                    <th className="px-4 py-3 font-bold">
                      {isBn ? 'অ্যাকাউন্ট নম্বর' : 'Account Number'}
                    </th>
                    <th className="px-4 py-3 font-bold">{isBn ? 'মোবাইল' : 'Mobile'}</th>
                    <th className="px-4 py-3 font-bold">{isBn ? 'টাইপ' : 'Type'}</th>
                    <th className="px-4 py-3 font-bold">{isBn ? 'অবস্থা' : 'Status'}</th>
                    <th className="px-4 py-3 font-bold">{isBn ? 'নোট' : 'Note'}</th>
                    <th className="px-4 md:px-5 py-3 font-bold text-right">
                      {isBn ? 'অ্যাকশন' : 'Actions'}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((r) => {
                    const ageDays = pendingAgeDays(r);
                    const isOverdue = ageDays > 7;
                    return (
                    <tr
                      key={r.id}
                      id={`courier-row-${r.id}`}
                      className={`border-t ${
                        isDark
                          ? 'border-slate-800 hover:bg-slate-900/40'
                          : 'border-slate-100 hover:bg-slate-50/70'
                      }`}
                    >
                      <td className="pl-4 md:pl-5 pr-1 py-3.5 w-10 align-top">
                        {(r.status || 'PENDING') === 'PENDING' && (
                          <input
                            type="checkbox"
                            checked={selectedIds.includes(r.id)}
                            onChange={() => toggleSelected(r.id)}
                            title={isBn ? 'ফাইলটি বেছে নিন' : 'Select this file'}
                            className="w-4 h-4 mt-0.5 rounded accent-emerald-600 cursor-pointer"
                          />
                        )}
                      </td>
                      <td
                        className={`px-4 md:px-5 py-3.5 text-xs font-bold ${
                          isDark ? 'text-slate-100' : 'text-slate-800'
                        } ${
                          focusRecordId === r.id
                            ? 'shadow-[inset_3px_0_0_#ef4444] bg-red-50/70 dark:bg-red-500/10'
                            : isOverdue
                              ? 'shadow-[inset_3px_0_0_#ef4444]'
                              : ageDays >= 3
                                ? 'shadow-[inset_3px_0_0_#f59e0b]'
                                : ''
                        }`}
                      >
                        <span className="inline-flex items-center gap-1.5 flex-wrap">
                          {r.account_title}
                          {r.is_urgent && (
                            <span className="inline-flex items-center gap-0.5 px-1.5 py-px rounded-full bg-red-600 text-white text-[9px] font-extrabold uppercase tracking-wide">
                              <TriangleAlert className="w-2.5 h-2.5" />
                              {isBn ? 'জরুরি' : 'Urgent'}
                            </span>
                          )}
                        </span>
                        <span
                          className={`flex items-center gap-1 text-[10px] font-medium mt-0.5 ${
                            isDark ? 'text-slate-500' : 'text-slate-400'
                          }`}
                          title={isBn ? 'ইনপুট তারিখ' : 'Input date'}
                        >
                          <CalendarDays className="w-3 h-3 shrink-0" />
                          {activeBox === 'TOTAL' && (
                            <span className="font-bold">{isBn ? 'ইনপুট:' : 'Input:'}</span>
                          )}
                          {formatDate(r.courier_date, isBn)}
                        </span>
                        {(r.status || 'PENDING') === 'PENDING' && ageDays > 0 && (
                          <span
                            className={`mt-1 inline-flex items-center gap-1 px-1.5 py-px rounded-full border text-[9px] leading-tight font-extrabold whitespace-nowrap ${
                              isOverdue
                                ? 'bg-red-50 text-red-600 border-red-200 dark:bg-red-500/10 dark:text-red-400 dark:border-red-500/30'
                                : ageDays >= 3
                                  ? 'bg-orange-50 text-orange-600 border-orange-200 dark:bg-orange-500/10 dark:text-orange-400 dark:border-orange-500/30'
                                  : 'bg-amber-50 text-amber-600 border-amber-200 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/30'
                            }`}
                          >
                            {isOverdue && <TriangleAlert className="w-2.5 h-2.5 shrink-0" />}
                            {isBn
                              ? `${ageDays} দিন পেন্ডিং${isOverdue ? ' ⚠' : ''}`
                              : `${ageDays} day${ageDays > 1 ? 's' : ''} pending${isOverdue ? ' ⚠' : ''}`}
                          </span>
                        )}
                        {activeBox === 'TOTAL' && (
                          <span
                            className="flex items-center gap-1 text-[10px] font-medium mt-0.5 text-emerald-600 dark:text-emerald-400"
                            title={isBn ? 'কুরিয়ার পাঠানোর তারিখ' : 'Courier sent date'}
                          >
                            <SendHorizonal className="w-3 h-3 shrink-0" />
                            <span className="font-bold">{isBn ? 'পাঠানো:' : 'Sent:'}</span>
                            {formatDate(r.sent_date || r.courier_date, isBn)}
                          </span>
                        )}
                      </td>
                      <td
                        className={`px-4 py-3.5 text-xs font-mono font-semibold ${
                          isDark ? 'text-slate-300' : 'text-slate-700'
                        }`}
                      >
                        {r.account_number}
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`inline-flex items-center gap-1 text-xs font-semibold select-text ${
                            isDark ? 'text-slate-300' : 'text-slate-700'
                          }`}
                        >
                          <Phone className="w-3 h-3 text-emerald-500" />
                          {maskMobileMiddle(r.mobile_number, userPreferences.hideMobileMiddle === true)}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          title={
                            accountTypeName(r.account_type, isBn) ||
                            r.account_type
                          }
                          className="px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-indigo-50 text-indigo-700 border border-indigo-200 dark:bg-indigo-500/15 dark:text-indigo-300 dark:border-indigo-500/30"
                        >
                          {r.account_type}
                        </span>
                        {r.serial_number && (
                          <span className={`mt-1 block whitespace-nowrap text-[9px] font-extrabold tracking-wide ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                            {formatSerial(r.serial_number)}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        {r.status === 'SENT' ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-300 dark:border-emerald-500/30">
                            <SendHorizonal className="w-3 h-3" />
                            {isBn ? 'পাঠানো হয়েছে' : 'Sent'}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-500/10 dark:text-amber-300 dark:border-amber-500/30">
                            <Clock3 className="w-3 h-3" />
                            {isBn ? 'পেন্ডিং' : 'Pending'}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 max-w-[240px]">
                        {r.note ? (
                          <button
                            type="button"
                            onClick={() => openNoteEditor(r)}
                            title={isBn ? 'নোট বদলাতে চাপ দিন' : 'Click to edit note'}
                            style={{ background: noteColorOf(r.note_color).bg, color: noteColorOf(r.note_color).text, borderColor: noteColorOf(r.note_color).border }}
                            className="relative block w-full text-left cursor-pointer hover:-rotate-2 hover:scale-[1.03] transition-transform -rotate-1 rounded-[3px] px-3 pt-3.5 pb-2.5 text-xs font-bold leading-snug shadow-[0_4px_10px_rgba(0,0,0,0.18)] border"
                          >
                            <Pin className="absolute -top-2 left-1/2 -translate-x-1/2 w-4 h-4 text-red-500 fill-red-500 drop-shadow-[0_2px_2px_rgba(0,0,0,0.35)] rotate-45" />
                            <span className="line-clamp-3">{r.note}</span>
                            <span className="absolute bottom-0 right-0 w-3.5 h-3.5 bg-gradient-to-tl from-yellow-400/60 to-transparent rounded-tl-[10px]" />
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => openNoteEditor(r)}
                            title={isBn ? 'নোট যোগ করুন' : 'Add note'}
                            className={`flex items-center gap-1 text-xs font-semibold cursor-pointer rounded-full px-2 py-1 border border-dashed transition-all ${
                              isDark
                                ? 'text-slate-500 border-slate-700 hover:text-amber-300 hover:border-amber-400/50'
                                : 'text-slate-400 border-slate-200 hover:text-amber-600 hover:border-amber-300 hover:bg-amber-50'
                            }`}
                          >
                            <Plus className="w-3 h-3" />
                            {isBn ? 'নোট' : 'Note'}
                          </button>
                        )}
                      </td>
                      <td className="px-4 md:px-5 py-3.5">
                        <div className="flex items-center justify-end gap-1.5">
                          {r.status === 'SENT' ? (
                            <button
                              type="button"
                              onClick={() => openStatusAction(r, 'PENDING')}
                              title={isBn ? 'পেন্ডিংয়ে ফিরিয়ে আনুন' : 'Move back to Pending'}
                              className="h-8 px-3 rounded-full flex items-center gap-1.5 border text-[11px] font-bold transition-all cursor-pointer bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100 dark:bg-amber-500/10 dark:text-amber-300 dark:border-amber-500/30 dark:hover:bg-amber-500/20"
                            >
                              <Undo2 className="w-3.5 h-3.5" />
                              {isBn ? 'পেন্ডিংয়ে ফেরত' : 'To Pending'}
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleSendClick(r)}
                              title={isBn ? 'কুরিয়ার পাঠানো হয়েছে' : 'Mark as sent'}
                              className="relative overflow-hidden h-8 w-[84px] px-3 rounded-full flex items-center gap-1.5 text-[11px] font-extrabold transition-all cursor-pointer bg-emerald-600 text-white shadow-sm hover:bg-emerald-500"
                            >
                              <span
                                className={`relative z-10 flex shrink-0 ${
                                  animatingSendId === r.id ? 'courier-send-icon-flying' : ''
                                }`}
                              >
                                <SendHorizonal className="w-3.5 h-3.5" />
                              </span>
                              <span
                                className={`relative z-0 whitespace-nowrap ${
                                  animatingSendId === r.id ? 'courier-send-text-vanishing' : ''
                                }`}
                              >
                                {isBn ? 'পাঠান' : 'Send'}
                              </span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setViewTarget(r)}
                            title={isBn ? 'বিস্তারিত দেখুন' : 'View Details'}
                            className="h-8 px-3 rounded-full flex items-center gap-1.5 border text-[11px] font-bold transition-all cursor-pointer bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100 dark:bg-emerald-500/10 dark:text-emerald-300 dark:border-emerald-500/30 dark:hover:bg-emerald-500/20"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            {isBn ? 'দেখুন' : 'View'}
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(r)}
                            title={isBn ? 'সম্পাদনা' : 'Edit'}
                            className={`w-8 h-8 rounded-full flex items-center justify-center border transition-all cursor-pointer ${
                              isDark
                                ? 'border-slate-700 text-slate-300 hover:bg-slate-800'
                                : 'border-slate-200 text-slate-500 hover:bg-slate-100'
                            }`}
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(r)}
                            title={isBn ? 'মুছুন' : 'Delete'}
                            className={`w-8 h-8 rounded-full flex items-center justify-center border transition-all cursor-pointer ${
                              isDark
                                ? 'border-slate-700 text-rose-400 hover:bg-rose-500/10'
                                : 'border-slate-200 text-rose-500 hover:bg-rose-50'
                            }`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        ))
      )}

      {/* Add / Edit Courier popup */}
      {isModalOpen && (
        <div
          className={`fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/55 backdrop-blur-sm ${closingModal === 'form' ? 'courier-backdrop-closing' : 'courier-backdrop'}`}
          onClick={(e) => { if (e.target === e.currentTarget) closeFormModal(); }}
        >
          <div
            className={`w-full max-w-lg rounded-[24px] border shadow-2xl max-h-[92vh] overflow-y-auto ${closingModal === 'form' ? 'courier-panel-closing' : 'courier-panel'} ${
              isDark ? 'bg-[#16202F] border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-900'
            }`}
          >
            <div
              className={`flex items-center justify-between px-5 py-4 border-b sticky top-0 z-10 ${
                isDark ? 'border-slate-800 bg-[#16202F]' : 'border-slate-100 bg-white'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                    isDark ? 'bg-emerald-500/15 text-emerald-400' : 'bg-emerald-50 text-emerald-600'
                  }`}
                >
                  <Truck className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-sm font-extrabold">
                    {editingId
                      ? isBn
                        ? 'কুরিয়ার তথ্য সম্পাদনা'
                        : 'Edit Courier'
                      : isBn
                        ? 'নতুন কুরিয়ার যোগ করুন'
                        : 'Add Courier'}
                  </h2>
                  <p className={`text-[11px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                    {currentUser?.outletName || ''}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeFormModal}
                className={`w-8 h-8 rounded-full flex items-center justify-center cursor-pointer ${
                  isDark ? 'hover:bg-slate-800 text-slate-300' : 'hover:bg-slate-100 text-slate-500'
                }`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="px-5 py-4 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <CustomDatePicker
                  value={courierDate}
                  onChange={setCourierDate}
                  label={isBn ? 'কুরিয়ারের তারিখ' : 'Courier Date'}
                  required
                  isDark={isDark}
                />
                <div className="relative">
                  <label className={labelCls}>
                    {isBn ? 'অ্যাকাউন্ট টাইপ' : 'Account Type'}{' '}
                    <span className="text-rose-500">*</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => setIsTypeDropdownOpen((open) => !open)}
                    className={`w-full px-3.5 py-2.5 rounded-xl border text-left flex items-center justify-between gap-2 transition-all cursor-pointer select-none ${
                      isTypeDropdownOpen
                        ? 'border-emerald-500 ring-2 ring-emerald-500/20'
                        : isDark
                          ? 'bg-slate-900 border-slate-700 hover:border-slate-600'
                          : 'bg-white border-slate-300 hover:border-slate-400 shadow-2xs'
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <span className="px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-indigo-50 text-indigo-700 border border-indigo-200 dark:bg-indigo-500/15 dark:text-indigo-300 dark:border-indigo-500/30 shrink-0">
                        {accountType}
                      </span>
                      <span
                        className={`text-[11px] font-medium truncate ${
                          isDark ? 'text-slate-400' : 'text-slate-500'
                        }`}
                      >
                        {selectedTypeName}
                      </span>
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 shrink-0 transition-transform duration-200 ${
                        isTypeDropdownOpen ? 'rotate-180' : ''
                      } ${isDark ? 'text-slate-400' : 'text-slate-500'}`}
                    />
                  </button>
                  {isTypeDropdownOpen && (
                    <div
                      className={`absolute left-0 right-0 top-full mt-1.5 z-50 rounded-2xl border shadow-2xl p-1.5 max-h-[264px] overflow-y-auto animate-in fade-in zoom-in-95 duration-150 ${
                        isDark
                          ? 'bg-[#1E293B] border-slate-700'
                          : 'bg-white border-slate-200 shadow-xl'
                      }`}
                    >
                      {ACCOUNT_TYPES.map((t) => {
                        const isSelected = t.code === accountType;
                        return (
                          <button
                            key={t.code}
                            type="button"
                            onClick={() => {
                              setAccountType(t.code);
                              setIsTypeDropdownOpen(false);
                            }}
                            className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-left transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                              isSelected
                                ? 'bg-emerald-50 dark:bg-emerald-500/10'
                                : isDark
                                  ? 'hover:bg-slate-800'
                                  : 'hover:bg-slate-50'
                            }`}
                          >
                            <span
                              className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold border shrink-0 min-w-[64px] text-center ${
                                isSelected
                                  ? 'bg-emerald-600 text-white border-emerald-600'
                                  : 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-500/15 dark:text-indigo-300 dark:border-indigo-500/30'
                              }`}
                            >
                              {t.code}
                            </span>
                            <span
                              className={`flex-1 text-[11px] font-medium leading-tight ${
                                isDark ? 'text-slate-300' : 'text-slate-600'
                              }`}
                            >
                              {isBn ? t.bnName : t.name}
                            </span>
                            {isSelected && <Check className="w-4 h-4 text-emerald-500 shrink-0" />}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              <div>
                <label className={labelCls}>
                  {isBn ? 'অ্যাকাউন্ট টাইটেল' : 'Account Title'}{' '}
                  <span className="text-rose-500">*</span>
                </label>
                <input
                  value={accountTitle}
                  onChange={(e) => setAccountTitle(e.target.value.replace(/[0-9\u09E6-\u09EF]/g, ''))}
                  placeholder={isBn ? 'অ্যাকাউন্ট টাইটেল লিখুন' : 'Input Account Title'}
                  className={`${inputCls} uppercase`}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={labelCls}>
                    {isBn ? 'অ্যাকাউন্ট নম্বর' : 'Account Number'}{' '}
                    <span className="text-rose-500">*</span>
                  </label>
                  <input
                    value={accountNumber}
                    onChange={(e) => setAccountNumber(e.target.value.replace(/[^\d]/g, '').slice(0, 16))}
                    inputMode="numeric"
                    placeholder={isBn ? 'অ্যাকাউন্ট নম্বর লিখুন' : 'Input Account Number'}
                    maxLength={16}
                    className={`${inputCls} font-mono`}
                  />
                  <p className={`text-[10px] mt-1 text-right font-mono ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                    {accountNumber.length}/16
                  </p>
                </div>
                <div>
                  <label className={labelCls}>
                    {isBn ? 'মোবাইল নম্বর' : 'Mobile Number'}{' '}
                    <span className="text-rose-500">*</span>
                  </label>
                  <input
                    value={mobileNumber}
                    onChange={(e) =>
                      setMobileNumber(e.target.value.replace(/[^\d]/g, '').slice(0, 11))
                    }
                    inputMode="numeric"
                    placeholder="01XXXXXXXXX"
                    className={`${inputCls} font-mono`}
                  />
                </div>
              </div>

              <div>
                <label className={labelCls}>
                  {isBn ? 'ফাইলের অবস্থা' : 'File Status'} <span className="text-rose-500">*</span>
                </label>
                <div
                  className={`grid grid-cols-2 gap-1.5 p-1.5 rounded-2xl border ${
                    isDark ? 'bg-slate-900/70 border-slate-700' : 'bg-slate-100/80 border-slate-200'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setFileStatus('PENDING')}
                    className={`flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
                      fileStatus === 'PENDING'
                        ? 'bg-amber-500 text-white shadow-md'
                        : isDark
                          ? 'text-slate-300 hover:bg-slate-800'
                          : 'text-slate-600 hover:bg-white'
                    }`}
                  >
                    <Clock3 className="w-4 h-4" />
                    {isBn ? 'ফাইল পেন্ডিং' : 'File Pending'}
                    {fileStatus === 'PENDING' && <Check className="w-3.5 h-3.5" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => setFileStatus('SENT')}
                    className={`flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
                      fileStatus === 'SENT'
                        ? 'bg-emerald-600 text-white shadow-md'
                        : isDark
                          ? 'text-slate-300 hover:bg-slate-800'
                          : 'text-slate-600 hover:bg-white'
                    }`}
                  >
                    <SendHorizonal className="w-4 h-4" />
                    {isBn ? 'ফাইল পাঠানো হয়েছে' : 'File Sent'}
                    {fileStatus === 'SENT' && <Check className="w-3.5 h-3.5" />}
                  </button>
                </div>
                <p className={`text-[11px] mt-1.5 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                  {fileStatus === 'PENDING'
                    ? isBn
                      ? 'ফাইলটি এখনো অফিসে আছে, কুরিয়ার করা হয়নি।'
                      : 'The file is still at the office, not couriered yet.'
                    : isBn
                      ? 'ফাইলটি কুরিয়ারে পাঠানো হয়ে গেছে।'
                      : 'The file has already been sent by courier.'}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setIsUrgent((v) => !v)}
                className={`w-full flex items-center gap-2.5 rounded-xl border px-3.5 py-3 cursor-pointer transition-all text-left ${
                  isUrgent
                    ? 'border-red-300 bg-red-50 dark:bg-red-500/10 dark:border-red-500/40'
                    : isDark
                      ? 'border-slate-700 bg-slate-900/60 hover:bg-slate-800'
                      : 'border-slate-200 bg-white hover:bg-slate-50'
                }`}
              >
                <span className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${isUrgent ? 'bg-red-600 text-white' : isDark ? 'bg-slate-800 text-slate-400' : 'bg-slate-100 text-slate-500'}`}>
                  <TriangleAlert className="w-4 h-4" />
                </span>
                <span className="flex-1">
                  <span className={`block text-xs font-extrabold ${isUrgent ? 'text-red-600 dark:text-red-400' : isDark ? 'text-slate-200' : 'text-slate-800'}`}>
                    {isBn ? 'জরুরি ফাইল' : 'Urgent File'}
                  </span>
                  <span className={`block text-[11px] mt-0.5 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                    {isBn ? 'চালু করলে তালিকার উপরে লাল ব্যাজসহ দেখাবে।' : 'Shows at the top with a red badge.'}
                  </span>
                </span>
                <span className={`relative w-10 h-6 rounded-full transition-colors shrink-0 ${isUrgent ? 'bg-red-600' : isDark ? 'bg-slate-700' : 'bg-slate-200'}`}>
                  <span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-all ${isUrgent ? 'left-[18px]' : 'left-0.5'}`} />
                </span>
              </button>

              {fileStatus === 'SENT' && companySelect(formCompany, setFormCompany)}

              <div>
                <div className="flex items-center justify-between gap-2">
                  <label className={labelCls}>{isBn ? 'নোট (ঐচ্ছিক)' : 'Note (optional)'}</label>
                  {note.trim() && (
                    <button
                      type="button"
                      onClick={() => setNote('')}
                      className="flex items-center gap-1 text-[11px] font-bold text-red-500 hover:text-red-600 cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                      {isBn ? 'নোট মুছুন' : 'Clear note'}
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap gap-1.5 mb-2">
                  {NOTE_CHIPS.map((chip) => {
                    const text = isBn ? chip.bn : chip.en;
                    const active = note.includes(text);
                    return (
                      <button
                        key={chip.en}
                        type="button"
                        onClick={() => {
                          if (active) {
                            setNote(
                              note
                                .replace(text, '')
                                .replace(/,\s*,/g, ',')
                                .replace(/^\s*,\s*/, '')
                                .replace(/\s*,\s*$/, '')
                                .trim()
                            );
                          } else {
                            setNote(note.trim() ? `${note.trim().replace(/,\s*$/, '')}, ${text}` : text);
                          }
                        }}
                        className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border cursor-pointer transition-all active:scale-[0.97] ${
                          active
                            ? 'bg-emerald-600 border-emerald-600 text-white shadow-sm'
                            : isDark
                              ? 'border-slate-700 bg-slate-800/60 text-slate-300 hover:bg-slate-800'
                              : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        {active ? <Check className="w-3 h-3" /> : <Plus className="w-3 h-3" />}
                        {text}
                      </button>
                    );
                  })}
                </div>
                <textarea
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  rows={3}
                  placeholder={
                    isBn
                      ? 'এই কুরিয়ার সম্পর্কে কোনো নোট থাকলে লিখুন…'
                      : 'Write any note about this courier…'
                  }
                  className={`${inputCls} resize-none`}
                />
              </div>

              {duplicateRecord && (
                <div className="rounded-xl border border-amber-300 bg-amber-50 dark:bg-amber-500/10 dark:border-amber-500/40 px-3.5 py-3">
                  <p className="flex items-start gap-2 text-xs font-bold text-amber-700 dark:text-amber-300">
                    <TriangleAlert className="w-4 h-4 shrink-0 mt-px" />
                    {isBn
                      ? `এই অ্যাকাউন্ট নম্বর আগেই আছে — ${duplicateRecord.account_title}, ${formatDate(duplicateRecord.courier_date, isBn)} তারিখে যোগ করা (${duplicateRecord.status === 'SENT' ? 'পাঠানো হয়েছে' : 'পেন্ডিং'})।`
                      : `This account number already exists — ${duplicateRecord.account_title}, added on ${formatDate(duplicateRecord.courier_date, isBn)} (${duplicateRecord.status === 'SENT' ? 'Sent' : 'Pending'}).`}
                  </p>
                  <div className="flex gap-2 mt-2.5">
                    <button
                      type="button"
                      onClick={() => setDuplicateRecord(null)}
                      className="px-3 py-1.5 rounded-full text-[11px] font-bold border border-amber-300 text-amber-700 dark:text-amber-300 cursor-pointer"
                    >
                      {isBn ? 'ঠিক আছে, বাতিল' : 'OK, cancel'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSave(true)}
                      disabled={isSaving}
                      className="px-3 py-1.5 rounded-full text-[11px] font-extrabold bg-amber-500 hover:bg-amber-400 text-white cursor-pointer disabled:opacity-50"
                    >
                      {isBn ? 'তবুও সেভ করুন' : 'Save anyway'}
                    </button>
                  </div>
                </div>
              )}

              {formError && (
                <p className="text-xs font-semibold text-rose-500 bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 rounded-xl px-3.5 py-2.5">
                  {formError}
                </p>
              )}
            </div>

            <div
              className={`flex items-center justify-end gap-2 px-5 py-4 border-t sticky bottom-0 ${
                isDark ? 'border-slate-800 bg-[#16202F]' : 'border-slate-100 bg-white'
              }`}
            >
              <button
                type="button"
                onClick={closeFormModal}
                className={`px-4 py-2.5 rounded-full text-xs font-bold border cursor-pointer ${
                  isDark
                    ? 'border-slate-700 text-slate-300 hover:bg-slate-800'
                    : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                {isBn ? 'বাতিল' : 'Cancel'}
              </button>
              {!editingId && (
                <button
                  type="button"
                  onClick={() => handleSave(false, true)}
                  disabled={isSaving}
                  className={`flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-extrabold border cursor-pointer transition-all active:scale-[0.98] disabled:opacity-50 ${
                    isDark
                      ? 'border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/10'
                      : 'border-emerald-300 text-emerald-700 bg-emerald-50 hover:bg-emerald-100'
                  }`}
                >
                  <Plus className="w-4 h-4" />
                  {isBn ? 'সেভ করে আরেকটা' : 'Save & Add Another'}
                </button>
              )}
              <button
                type="button"
                onClick={() => handleSave()}
                disabled={isSaving}
                className="flex items-center gap-1.5 px-5 py-2.5 rounded-full text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white shadow-md transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSaving ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                {isSaving
                  ? isBn
                    ? 'সেভ হচ্ছে…'
                    : 'Saving…'
                  : isBn
                    ? 'সেভ করুন'
                    : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* View courier details popup */}
      {viewTarget && (
        <div
          className={`fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/55 backdrop-blur-sm ${closingModal === 'view' ? 'courier-backdrop-closing' : 'courier-backdrop'}`}
          onClick={(e) => { if (e.target === e.currentTarget) closeViewModal(); }}
        >
          <div
            className={`w-full max-w-2xl rounded-[26px] border shadow-2xl max-h-[92vh] overflow-y-auto ${closingModal === 'view' ? 'courier-panel-closing' : 'courier-panel'} ${
              isDark ? 'bg-[#16202F] border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-900'
            }`}
          >
            {/* Header */}
            <div className="relative overflow-hidden px-6 pt-6 pb-5 bg-gradient-to-br from-emerald-600 via-emerald-700 to-teal-800 text-white rounded-t-[26px]">
              <div className="absolute -right-8 -top-10 w-40 h-40 rounded-full bg-white/10" />
              <div className="absolute -right-2 top-14 w-24 h-24 rounded-full bg-white/10" />
              <div className="relative flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-12 h-12 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0 backdrop-blur-sm">
                    <Truck className="w-6 h-6" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-emerald-100/90">
                      {isBn ? 'কুরিয়ার বিস্তারিত' : 'Courier Details'}
                    </p>
                    <h2 className="text-lg sm:text-xl font-extrabold leading-tight truncate">
                      {viewTarget.account_title}
                    </h2>
                    <p className="text-xs font-mono text-emerald-50/90 mt-0.5">
                      {viewTarget.account_number}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={closeViewModal}
                  className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 border border-white/25 flex items-center justify-center cursor-pointer shrink-0 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="relative flex items-center gap-2 mt-4 flex-wrap">
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white text-emerald-800 text-[11px] font-extrabold shadow-sm">
                  {viewTarget.account_type}
                </span>
                <span
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-extrabold shadow-sm ${
                    viewTarget.status === 'SENT'
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {viewTarget.status === 'SENT' ? (
                    <SendHorizonal className="w-3.5 h-3.5" />
                  ) : (
                    <Clock3 className="w-3.5 h-3.5" />
                  )}
                  {viewTarget.status === 'SENT'
                    ? isBn
                      ? 'ফাইল পাঠানো হয়েছে'
                      : 'File Sent'
                    : isBn
                      ? 'ফাইল পেন্ডিং'
                      : 'File Pending'}
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/15 border border-white/25 text-[11px] font-bold backdrop-blur-sm">
                  <CalendarDays className="w-3.5 h-3.5" />
                  {formatDate(viewTarget.courier_date, isBn)}
                </span>
                {viewTarget.status === 'SENT' && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-300/90 text-emerald-950 border border-emerald-200 text-[11px] font-extrabold">
                    <SendHorizonal className="w-3.5 h-3.5" />
                    {isBn ? 'পাঠানো:' : 'Sent:'} {formatDate(viewTarget.sent_date || viewTarget.courier_date, isBn)}
                  </span>
                )}
                <a
                  href={`tel:${viewTarget.mobile_number}`}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/15 border border-white/25 text-[11px] font-bold font-mono backdrop-blur-sm hover:bg-white/25 transition-colors"
                >
                  <Phone className="w-3.5 h-3.5" />
                  {viewTarget.mobile_number}
                </a>
              </div>
            </div>

            {/* Details — two columns, label on one line, value on the next */}
            <div className="px-5 sm:px-6 py-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[
                  {
                    icon: CalendarDays,
                    label: isBn ? 'কুরিয়ারের তারিখ' : 'Courier Date',
                    value: formatDate(viewTarget.courier_date, isBn),
                    sub: viewTarget.courier_date === today ? (isBn ? 'আজকের কুরিয়ার' : "Today's courier") : undefined
                  },
                  {
                    icon: Building2,
                    label: isBn ? 'অ্যাকাউন্ট টাইপ' : 'Account Type',
                    value: viewTarget.account_type,
                    sub: accountTypeName(viewTarget.account_type, isBn)
                  },
                  {
                    icon: UserRound,
                    label: isBn ? 'অ্যাকাউন্ট টাইটেল' : 'Account Title',
                    value: viewTarget.account_title
                  },
                  {
                    icon: Hash,
                    label: isBn ? 'অ্যাকাউন্ট নম্বর' : 'Account Number',
                    value: viewTarget.account_number,
                    mono: true
                  },
                  {
                    icon: Phone,
                    label: isBn ? 'মোবাইল নম্বর' : 'Mobile Number',
                    value: viewTarget.mobile_number,
                    mono: true,
                    href: `tel:${viewTarget.mobile_number}`
                  },
                  {
                    icon: Building2,
                    label: isBn ? 'আউটলেট' : 'Outlet',
                    value: viewTarget.outlet_name || '—',
                    sub: viewTarget.outlet_code || undefined
                  },
                  {
                    icon: UserRound,
                    label: isBn ? 'এন্ট্রি দিয়েছেন' : 'Entered By',
                    value: viewTarget.user_name || '—'
                  },
                  {
                    icon: CalendarDays,
                    label: isBn ? 'সেভ করা হয়েছে' : 'Saved On',
                    value: viewTarget.created_at
                      ? new Date(viewTarget.created_at).toLocaleDateString(isBn ? 'bn-BD' : 'en-GB', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric'
                        })
                      : '—',
                    sub: viewTarget.created_at
                      ? new Date(viewTarget.created_at).toLocaleTimeString(isBn ? 'bn-BD' : 'en-GB', {
                          hour: '2-digit',
                          minute: '2-digit'
                        })
                      : undefined
                  }
                ].map((row) => {
                  const Icon = row.icon;
                  return (
                    <div
                      key={row.label}
                      className={`rounded-2xl border px-4 py-3.5 ${
                        isDark
                          ? 'border-slate-800 bg-slate-900/40'
                          : 'border-slate-200/80 bg-slate-50/80'
                      }`}
                    >
                      <p
                        className={`flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider ${
                          isDark ? 'text-slate-500' : 'text-slate-400'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5 text-emerald-500" />
                        {row.label}
                      </p>
                      {row.href ? (
                        <a
                          href={row.href}
                          className={`block mt-1.5 text-[15px] font-extrabold leading-snug text-emerald-600 dark:text-emerald-400 hover:underline break-words ${
                            row.mono ? 'font-mono tracking-wide' : ''
                          }`}
                        >
                          {row.value}
                        </a>
                      ) : (
                        <p
                          className={`mt-1.5 text-[15px] font-extrabold leading-snug break-words ${
                            row.mono ? 'font-mono tracking-wide' : ''
                          }`}
                        >
                          {row.value}
                        </p>
                      )}
                      {row.sub && (
                        <p
                          className={`mt-0.5 text-[11px] font-medium leading-snug ${
                            isDark ? 'text-slate-400' : 'text-slate-500'
                          }`}
                        >
                          {row.sub}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Courier sent date — only for sent files */}
              {viewTarget.status === 'SENT' && (
                <div
                  className={`mt-3 rounded-2xl border px-4 py-3.5 flex items-center gap-3.5 ${
                    isDark
                      ? 'border-emerald-500/30 bg-emerald-500/10'
                      : 'border-emerald-200 bg-gradient-to-r from-emerald-50 to-teal-50/70'
                  }`}
                >
                  <div className="w-11 h-11 shrink-0 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shadow-md shadow-emerald-600/25">
                    <SendHorizonal className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                      {isBn ? 'কুরিয়ার পাঠানোর তারিখ' : 'Courier Sent Date'}
                    </p>
                    <p className="mt-0.5 text-[16px] font-extrabold leading-snug">
                      {formatDate(viewTarget.sent_date || viewTarget.courier_date, isBn)}
                    </p>
                    <p className={`text-[11px] font-medium ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                      {isBn ? 'ইনপুট তারিখ' : 'Input date'}: {formatDate(viewTarget.courier_date, isBn)}
                      {'  →  '}
                      {isBn ? 'পাঠানোর তারিখ' : 'Sent date'}:{' '}
                      {formatDate(viewTarget.sent_date || viewTarget.courier_date, isBn)}
                    </p>
                  </div>
                  <span className="ml-auto shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-600 text-white text-[10px] font-extrabold">
                    <Check className="w-3 h-3" />
                    {isBn ? 'পাঠানো হয়েছে' : 'Sent'}
                  </span>
                </div>
              )}

              {/* Courier company — only when saved */}
              {viewTarget.status === 'SENT' && viewTarget.courier_company && (
                <div
                  className={`mt-3 rounded-2xl border px-4 py-3 flex items-center gap-3.5 ${
                    isDark
                      ? 'border-sky-500/30 bg-sky-500/10'
                      : 'border-sky-200 bg-gradient-to-r from-sky-50 to-cyan-50/70'
                  }`}
                >
                  <div className="w-10 h-10 shrink-0 rounded-2xl bg-gradient-to-br from-sky-500 to-cyan-600 text-white flex items-center justify-center shadow-md shadow-sky-600/25">
                    <Truck className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-sky-600 dark:text-sky-400">
                      {isBn ? 'কুরিয়ার কোম্পানি' : 'Courier Company'}
                    </p>
                    <p className="mt-0.5 text-[15px] font-extrabold leading-snug">{courierCompanyLabel(viewTarget.courier_company, isBn)}</p>
                  </div>
                </div>
              )}

              {/* Tracking ID — only when saved */}
              {viewTarget.status === 'SENT' && viewTarget.tracking_id && (
                <div
                  className={`mt-3 rounded-2xl border px-4 py-3.5 flex items-center gap-3.5 ${
                    isDark
                      ? 'border-indigo-500/30 bg-indigo-500/10'
                      : 'border-indigo-200 bg-gradient-to-r from-indigo-50 to-violet-50/70'
                  }`}
                >
                  <div className="w-11 h-11 shrink-0 rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white flex items-center justify-center shadow-md shadow-indigo-600/25">
                    <Truck className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                      {isBn ? 'কুরিয়ার ট্র্যাকিং আইডি' : 'Courier Tracking ID'}
                    </p>
                    <p className="mt-0.5 text-[16px] font-extrabold leading-snug font-mono tracking-wide break-all">
                      {viewTarget.tracking_id}
                    </p>
                  </div>
                  <button
                    type="button"
                    title={isBn ? 'ট্র্যাকিং আইডি কপি করুন' : 'Copy tracking ID'}
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(viewTarget.tracking_id || '');
                        showToast({
                          message: isBn ? 'ট্র্যাকিং আইডি কপি হয়েছে।' : 'Tracking ID copied.',
                          type: 'success'
                        });
                      } catch {
                        showToast({
                          message: isBn ? 'কপি করা যায়নি।' : 'Copy failed.',
                          type: 'error'
                        });
                      }
                    }}
                    className={`ml-auto shrink-0 w-9 h-9 rounded-full flex items-center justify-center border cursor-pointer transition-all active:scale-95 ${
                      isDark
                        ? 'border-indigo-500/40 text-indigo-300 hover:bg-indigo-500/20'
                        : 'border-indigo-200 bg-white text-indigo-600 hover:bg-indigo-100'
                    }`}
                  >
                    <Copy className="w-4 h-4" />
                  </button>
                </div>
              )}

              {/* File timeline */}
              {(() => {
                const isSentFile = viewTarget.status === 'SENT';
                const endDate = isSentFile ? viewTarget.sent_date || viewTarget.courier_date : todayStr();
                const pendingDays = Math.max(
                  0,
                  Math.round(
                    (new Date(`${endDate}T00:00:00`).getTime() -
                      new Date(`${viewTarget.courier_date}T00:00:00`).getTime()) /
                      86400000
                  )
                );
                const steps = [
                  {
                    icon: <Plus className="w-4 h-4" />,
                    dot: 'bg-sky-500',
                    title: isBn ? 'ফাইল যোগ করা হয়েছে' : 'File added',
                    detail: `${formatDate(viewTarget.courier_date, isBn)}${
                      viewTarget.user_name ? ` • ${viewTarget.user_name}` : ''
                    }`
                  },
                  {
                    icon: <Clock3 className="w-4 h-4" />,
                    dot: pendingDays > 7 ? 'bg-red-500' : pendingDays >= 3 ? 'bg-orange-500' : 'bg-amber-500',
                    title: isSentFile
                      ? isBn
                        ? `${pendingDays} দিন পেন্ডিং ছিল`
                        : `Pending for ${pendingDays} day${pendingDays === 1 ? '' : 's'}`
                      : isBn
                        ? `${pendingDays} দিন ধরে পেন্ডিং`
                        : `Pending for ${pendingDays} day${pendingDays === 1 ? '' : 's'} so far`,
                    detail: isSentFile
                      ? isBn
                        ? 'পাঠানোর আগে অফিসে ছিল'
                        : 'Waited at the office before sending'
                      : isBn
                        ? 'এখনো কুরিয়ার করা হয়নি'
                        : 'Not couriered yet'
                  },
                  isSentFile
                    ? {
                        icon: <SendHorizonal className="w-4 h-4" />,
                        dot: 'bg-emerald-500',
                        title: isBn ? 'কুরিয়ারে পাঠানো হয়েছে' : 'Sent by courier',
                        detail: `${formatDate(endDate, isBn)}${
                          viewTarget.courier_company ? ` • ${courierCompanyLabel(viewTarget.courier_company, isBn)}` : ''
                        }${viewTarget.tracking_id ? ` • ${viewTarget.tracking_id}` : ''}`
                      }
                    : {
                        icon: <Truck className="w-4 h-4" />,
                        dot: isDark ? 'bg-slate-600' : 'bg-slate-300',
                        title: isBn ? 'পাঠানোর অপেক্ষায়' : 'Waiting to be sent',
                        detail: isBn ? 'পাঠালেই এখানে তারিখ আসবে' : 'Date will appear here once sent'
                      }
                ];
                return (
                  <div
                    className={`mt-3 rounded-2xl border px-4 py-3.5 ${
                      isDark ? 'border-slate-700/60 bg-slate-800/40' : 'border-slate-200 bg-slate-50/80'
                    }`}
                  >
                    <p
                      className={`flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider ${
                        isDark ? 'text-slate-400' : 'text-slate-500'
                      }`}
                    >
                      <History className="w-3.5 h-3.5" />
                      {isBn ? 'ফাইলের ইতিহাস' : 'File Timeline'}
                    </p>
                    <div className="mt-3">
                      {steps.map((step, idx) => (
                        <div key={idx} className="relative flex gap-3 pb-4 last:pb-0">
                          {idx < steps.length - 1 && (
                            <span
                              className={`absolute left-[15px] top-8 bottom-0 w-0.5 ${
                                isDark ? 'bg-slate-700' : 'bg-slate-200'
                              }`}
                            />
                          )}
                          <span
                            className={`relative shrink-0 w-8 h-8 rounded-full ${step.dot} text-white flex items-center justify-center shadow-md`}
                          >
                            {step.icon}
                          </span>
                          <div className="min-w-0 pt-0.5">
                            <p className="text-[13px] font-extrabold leading-snug">{step.title}</p>
                            <p
                              className={`text-[11px] font-medium leading-snug ${
                                isDark ? 'text-slate-400' : 'text-slate-500'
                              }`}
                            >
                              {step.detail}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })()}

              {/* Note — full width */}
              <div
                className={`mt-3 rounded-2xl border px-4 py-3.5 ${
                  isDark
                    ? 'border-amber-500/20 bg-amber-500/5'
                    : 'border-amber-200/80 bg-amber-50/70'
                }`}
              >
                <p
                  className={`flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider ${
                    isDark ? 'text-amber-400/80' : 'text-amber-600'
                  }`}
                >
                  <StickyNote className="w-3.5 h-3.5" />
                  {isBn ? 'নোট' : 'Note'}
                </p>
                <p
                  className={`mt-1.5 text-sm font-medium whitespace-pre-wrap break-words leading-relaxed ${
                    viewTarget.note ? '' : isDark ? 'text-slate-500' : 'text-slate-400'
                  }`}
                >
                  {viewTarget.note || (isBn ? 'কোনো নোট নেই।' : 'No note.')}
                </p>
              </div>
            </div>

            {/* Footer */}
            <div
              className={`flex items-center justify-end gap-2 px-5 sm:px-6 py-4 border-t sticky bottom-0 ${
                isDark ? 'border-slate-800 bg-[#16202F]' : 'border-slate-100 bg-white'
              }`}
            >
              <button
                type="button"
                onClick={() => {
                  const target = viewTarget;
                  setViewTarget(null);
                  openEditModal(target);
                }}
                className={`flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-bold border cursor-pointer ${
                  isDark
                    ? 'border-slate-700 text-slate-200 hover:bg-slate-800'
                    : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Pencil className="w-3.5 h-3.5" />
                {isBn ? 'সম্পাদনা' : 'Edit'}
              </button>
              <button
                type="button"
                onClick={closeViewModal}
                className="px-5 py-2.5 rounded-full text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white shadow-md cursor-pointer"
              >
                {isBn ? 'বন্ধ করুন' : 'Close'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Send / back-to-pending confirmation */}
      {statusAction && (
        <div
          className={`fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/55 backdrop-blur-sm ${closingModal === 'status' ? 'courier-backdrop-closing' : 'courier-backdrop'}`}
          onClick={(e) => { if (e.target === e.currentTarget) closeStatusModal(); }}
        >
          <div
            className={`relative w-full max-w-md rounded-[24px] border shadow-2xl ${closingModal === 'status' ? 'courier-panel-closing' : 'courier-panel'} ${
              isDark ? 'bg-[#16202F] border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-900'
            }`}
          >
            <div className="px-6 pt-6 pb-4 text-center">
              <div
                className={`mx-auto w-14 h-14 rounded-2xl flex items-center justify-center ${
                  statusAction.target === 'SENT'
                    ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400'
                    : 'bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400'
                }`}
              >
                {statusAction.target === 'SENT' ? (
                  <SendHorizonal className="w-7 h-7" />
                ) : (
                  <Undo2 className="w-7 h-7" />
                )}
              </div>
              <h2 className="text-base font-extrabold mt-3">
                {statusAction.target === 'SENT'
                  ? isBn
                    ? 'ফাইলটি কি কুরিয়ার করা হয়েছে?'
                    : 'Has this file been couriered?'
                  : isBn
                    ? 'ফাইলটি পেন্ডিংয়ে ফিরিয়ে আনবেন?'
                    : 'Move this file back to Pending?'}
              </h2>
              <p className={`text-xs mt-1.5 leading-relaxed ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                <span className="font-bold">{statusAction.record.account_title}</span>
                {' • '}
                <span className="font-mono">{statusAction.record.account_number}</span>
                <br />
                {statusAction.target === 'SENT'
                  ? isBn
                    ? 'নিশ্চিত করলে ফাইলটি কুরিয়ার সম্পন্ন হিসেবে গণনা হবে।'
                    : 'Confirming will count this file as Courier Sent.'
                  : isBn
                    ? 'ফাইলটি আবার পেন্ডিং ফাইলের তালিকায় ফিরে যাবে।'
                    : 'The file will return to Pending Files.'}
              </p>
            </div>

            {statusAction.target === 'SENT' && (
              <div className="relative z-20 px-6 pb-2 space-y-3">
                <CustomDatePicker
                  value={actionDate}
                  onChange={setActionDate}
                  label={isBn ? 'কুরিয়ার পাঠানোর তারিখ' : 'Courier Sent Date'}
                  required
                  isDark={isDark}
                />
                <div>
                  <label
                    className={`block text-[11px] font-bold mb-1.5 ${
                      isDark ? 'text-slate-300' : 'text-slate-600'
                    }`}
                  >
                    {isBn ? 'কুরিয়ার ট্র্যাকিং আইডি' : 'Courier Tracking ID'}{' '}
                    <span className={`font-medium ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                      ({isBn ? 'ঐচ্ছিক' : 'optional'})
                    </span>
                  </label>
                  <div className="relative">
                    <Truck
                      className={`absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 pointer-events-none ${
                        isDark ? 'text-slate-500' : 'text-slate-400'
                      }`}
                    />
                    <input
                      type="text"
                      value={actionTrackingId}
                      onChange={(e) => setActionTrackingId(e.target.value)}
                      placeholder={isBn ? 'ট্র্যাকিং আইডি লিখুন (না লিখলেও চলবে)' : 'Enter tracking ID (optional)'}
                      className={`w-full rounded-xl border pl-10 pr-3.5 py-3 text-sm font-semibold outline-none transition-all focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500 ${
                        isDark
                          ? 'bg-slate-900/60 border-slate-700 text-slate-100 placeholder:text-slate-500'
                          : 'bg-white border-slate-200 text-slate-900 placeholder:text-slate-400'
                      }`}
                    />
                  </div>
                </div>
                {companySelect(actionCompany, setActionCompany)}
              </div>
            )}

            <div className="flex items-center justify-end gap-2 px-6 py-4">
              <button
                type="button"
                onClick={closeStatusModal}
                disabled={isUpdatingStatus}
                className={`px-4 py-2.5 rounded-full text-xs font-bold border cursor-pointer disabled:opacity-50 ${
                  isDark
                    ? 'border-slate-700 text-slate-200 hover:bg-slate-800'
                    : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                {isBn ? 'বাতিল' : 'Cancel'}
              </button>
              <button
                type="button"
                onClick={handleStatusChange}
                disabled={isUpdatingStatus || (statusAction.target === 'SENT' && !actionDate)}
                className={`flex items-center gap-1.5 px-5 py-2.5 rounded-full text-xs font-extrabold text-white shadow-md cursor-pointer disabled:opacity-50 ${
                  statusAction.target === 'SENT'
                    ? 'bg-emerald-600 hover:bg-emerald-500'
                    : 'bg-amber-500 hover:bg-amber-400'
                }`}
              >
                {isUpdatingStatus ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Check className="w-3.5 h-3.5" />
                )}
                {isBn ? 'নিশ্চিত করুন' : 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Generate message popup */}
      {isGenerateOpen && (
        <div
          className={`fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/55 backdrop-blur-sm ${closingModal === 'generate' ? 'courier-backdrop-closing' : 'courier-backdrop'}`}
          onClick={(e) => { if (e.target === e.currentTarget) closeGenerateModal(); }}
        >
          <div
            className={`w-full max-w-xl rounded-[24px] border shadow-2xl max-h-[92vh] overflow-y-auto ${closingModal === 'generate' ? 'courier-panel-closing' : 'courier-panel'} ${
              isDark ? 'bg-[#16202F] border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-900'
            }`}
          >
            <div
              className={`flex items-center justify-between px-5 py-4 border-b sticky top-0 z-10 ${
                isDark ? 'border-slate-800 bg-[#16202F]' : 'border-slate-100 bg-white'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-600 to-indigo-600 text-white flex items-center justify-center shadow-md">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-sm font-extrabold">
                    {isBn ? 'মেসেজ জেনারেট করুন' : 'Generate Message'}
                  </h2>
                  <p className={`text-[11px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                    {isBn
                      ? 'কোন তথ্য দিয়ে মেসেজ তৈরি হবে, বেছে নিন।'
                      : 'Choose which records to include.'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeGenerateModal}
                className={`w-8 h-8 rounded-full flex items-center justify-center cursor-pointer ${
                  isDark ? 'hover:bg-slate-800 text-slate-300' : 'hover:bg-slate-100 text-slate-500'
                }`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="px-5 py-4 space-y-4">
              <div
                className={`grid grid-cols-3 gap-1.5 p-1.5 rounded-2xl border ${
                  isDark ? 'bg-slate-900/70 border-slate-700' : 'bg-slate-100/80 border-slate-200'
                }`}
              >
                {(
                  [
                    { id: 'PENDING', label: isBn ? 'পেন্ডিং' : 'Pending', icon: Clock3, active: 'bg-amber-500 text-white shadow-md' },
                    { id: 'SENT', label: isBn ? 'পাঠানো' : 'Sent', icon: SendHorizonal, active: 'bg-emerald-600 text-white shadow-md' },
                    { id: 'BOTH', label: isBn ? 'দুটোই' : 'Both', icon: PackageCheck, active: 'bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-md' }
                  ] as const
                ).map((option) => {
                  const Icon = option.icon;
                  const isActive = generateScope === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => setGenerateScope(option.id)}
                      className={`flex items-center justify-center gap-1.5 px-2 py-2.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
                        isActive
                          ? option.active
                          : isDark
                            ? 'text-slate-300 hover:bg-slate-800'
                            : 'text-slate-600 hover:bg-white'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      {option.label}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-col sm:flex-row sm:items-end gap-3">
                <div className="flex-1">
                  <CustomDatePicker
                    value={generateFrom}
                    onChange={(d) => { setGenerateFrom(d); setGenerateDate(''); }}
                    label={isBn ? 'তারিখ থেকে (ঐচ্ছিক)' : 'From Date (optional)'}
                    isDark={isDark}
                  />
                </div>
                <div className="flex-1">
                  <CustomDatePicker
                    value={generateTo}
                    onChange={(d) => { setGenerateTo(d); setGenerateDate(''); }}
                    label={isBn ? 'তারিখ পর্যন্ত (ঐচ্ছিক)' : 'To Date (optional)'}
                    isDark={isDark}
                  />
                </div>
                {(generateFrom || generateTo) && (
                  <button
                    type="button"
                    onClick={() => { setGenerateFrom(''); setGenerateTo(''); }}
                    className={`shrink-0 inline-flex items-center gap-1 px-3 py-2.5 rounded-full text-[11px] font-bold border cursor-pointer ${
                      isDark ? 'border-slate-700 text-slate-300 hover:bg-slate-800' : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <X className="w-3 h-3" />
                    {isBn ? 'সব তারিখ' : 'All dates'}
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-3 py-1.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-500/10 dark:text-amber-300 dark:border-amber-500/30">
                  ⏳ {isBn ? 'পেন্ডিং' : 'Pending'}: {generatePending.length}
                </span>
                <span className="px-3 py-1.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-300 dark:border-emerald-500/30">
                  ✅ {isBn ? 'পাঠানো' : 'Sent'}: {generateSent.length}
                </span>
                <span className={`px-3 py-1.5 rounded-full text-[11px] font-bold border ${isDark ? 'border-slate-700 text-slate-300' : 'border-slate-200 text-slate-600'}`}>
                  📁 {isBn ? 'মোট' : 'Total'}: {generatePending.length + generateSent.length}
                </span>
              </div>

              <pre
                className={`whitespace-pre-wrap break-words rounded-2xl border px-4 py-4 text-[12.5px] leading-relaxed font-sans max-h-[42vh] overflow-y-auto select-text ${
                  isDark
                    ? 'border-slate-800 bg-slate-900/60 text-slate-100'
                    : 'border-slate-200 bg-slate-50/80 text-slate-800'
                }`}
              >
                {buildGenerateMessage()}
              </pre>
            </div>

            <div
              className={`flex items-center justify-end gap-2 px-5 py-4 border-t sticky bottom-0 ${
                isDark ? 'border-slate-800 bg-[#16202F]' : 'border-slate-100 bg-white'
              }`}
            >
              <button
                type="button"
                onClick={handleWhatsAppGenerate}
                title={isBn ? 'WhatsApp-এ পাঠান' : 'Send on WhatsApp'}
                className="flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-extrabold text-white shadow-md cursor-pointer transition-all active:scale-[0.98] bg-[#25D366] hover:bg-[#1ebe5b] shadow-[0_6px_16px_rgba(37,211,102,0.35)]"
              >
                <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" aria-hidden="true">
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413" />
                </svg>
                WhatsApp
              </button>
              <button
                type="button"
                onClick={handleCopyGenerate}
                className={`flex items-center gap-1.5 px-5 py-2.5 rounded-full text-xs font-extrabold text-white shadow-md cursor-pointer transition-all active:scale-[0.98] ${
                  isCopied
                    ? 'bg-emerald-600 hover:bg-emerald-500'
                    : 'bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500'
                }`}
              >
                {isCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {isCopied ? (isBn ? 'কপি হয়েছে' : 'Copied') : isBn ? 'মেসেজ কপি করুন' : 'Copy Message'}
              </button>
              <button
                type="button"
                onClick={closeGenerateModal}
                className={`px-4 py-2.5 rounded-full text-xs font-bold border cursor-pointer ${
                  isDark
                    ? 'border-slate-700 text-slate-200 hover:bg-slate-800'
                    : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                {isBn ? 'বন্ধ করুন' : 'Close'}
              </button>
            </div>
          </div>
        </div>
      )}


      {/* Monthly summary popup */}
      {isSummaryOpen && (() => {
        const monthRecords = records.filter((r) => r.courier_date.startsWith(summaryMonth));
        const sentRecords = monthRecords.filter((r) => r.status === 'SENT');
        const pendingRecords = monthRecords.filter((r) => r.status !== 'SENT');
        const sentInMonth = records.filter(
          (r) => r.status === 'SENT' && (r.sent_date || r.courier_date).startsWith(summaryMonth)
        );
        const avgDays = sentRecords.length
          ? sentRecords.reduce((sum, r) => {
              const end = r.sent_date || r.courier_date;
              return sum + Math.max(0, Math.round((new Date(`${end}T00:00:00`).getTime() - new Date(`${r.courier_date}T00:00:00`).getTime()) / 86400000));
            }, 0) / sentRecords.length
          : null;
        const typeCounts = ACCOUNT_TYPES.map((t) => ({
          code: t.code,
          count: monthRecords.filter((r) => r.account_type === t.code).length
        })).filter((t) => t.count > 0).sort((a, b) => b.count - a.count);
        const maxType = typeCounts[0]?.count || 1;
        const dayCounts = new Map<string, number>();
        sentInMonth.forEach((r) => {
          const d = r.sent_date || r.courier_date;
          dayCounts.set(d, (dayCounts.get(d) || 0) + 1);
        });
        const busiest = [...dayCounts.entries()].sort((a, b) => b[1] - a[1])[0];
        const monthLabel = new Date(`${summaryMonth}-01T00:00:00`).toLocaleDateString(isBn ? 'bn-BD' : 'en-GB', { month: 'long', year: 'numeric' });
        const shiftMonth = (delta: number) => {
          const d = new Date(`${summaryMonth}-01T00:00:00`);
          d.setMonth(d.getMonth() + delta);
          setSummaryMonth(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
        };
        const prevDate = new Date(`${summaryMonth}-01T00:00:00`);
        prevDate.setMonth(prevDate.getMonth() - 1);
        const prevMonth = `${prevDate.getFullYear()}-${String(prevDate.getMonth() + 1).padStart(2, '0')}`;
        const prevRecords = records.filter((r) => r.courier_date.startsWith(prevMonth));
        const prevSent = prevRecords.filter((r) => r.status === 'SENT').length;
        const prevMonthLabel = prevDate.toLocaleDateString(isBn ? 'bn-BD' : 'en-GB', { month: 'long', year: 'numeric' });
        const compareLine = (current: number, prev: number) => {
          if (prev === 0 && current === 0) return { text: isBn ? 'আগের মাসের সমান' : 'Same as last month', up: null as boolean | null };
          if (prev === 0) return { text: isBn ? `আগের মাসে ০ ছিল, এবার ${current}টি` : `Up from 0 last month`, up: true as boolean | null };
          const pct = Math.round(((current - prev) / prev) * 100);
          if (pct === 0) return { text: isBn ? 'আগের মাসের সমান' : 'Same as last month', up: null as boolean | null };
          return {
            text: isBn
              ? `আগের মাসের চেয়ে ${Math.abs(pct)}% ${pct > 0 ? 'বেশি' : 'কম'} (${prev} → ${current})`
              : `${Math.abs(pct)}% ${pct > 0 ? 'more' : 'less'} than last month (${prev} → ${current})`,
            up: (pct > 0) as boolean | null
          };
        };
        const sentCompare = compareLine(sentRecords.length, prevSent);
        const receivedCompare = compareLine(monthRecords.length, prevRecords.length);
        const summaryText = [
          `📊 ${isBn ? 'মাসের কুরিয়ার সারসংক্ষেপ' : 'Monthly Courier Summary'}`,
          `🏢 ${isBn ? 'আউটলেট' : 'Outlet'}: ${currentUser?.outletName || ''}`,
          `📅 ${monthLabel}`,
          '',
          `📁 ${isBn ? 'মোট ফাইল এসেছে' : 'Total files received'}: ${monthRecords.length}`,
          `✅ ${isBn ? 'পাঠানো হয়েছে' : 'Sent'}: ${sentRecords.length}`,
          `⏳ ${isBn ? 'পেন্ডিং আছে' : 'Pending'}: ${pendingRecords.length}`,
          ...(avgDays !== null ? [`⏱️ ${isBn ? 'গড়ে পাঠাতে লেগেছে' : 'Average days to send'}: ${avgDays.toFixed(1)} ${isBn ? 'দিন' : 'days'}`] : []),
          ...(typeCounts.length ? ['', `🏷️ ${isBn ? 'টাইপ অনুযায়ী' : 'By account type'}:`, ...typeCounts.map((t) => `   ${t.code}: ${t.count}`)] : []),
          ...(busiest ? ['', `🔥 ${isBn ? 'সবচেয়ে ব্যস্ত দিন' : 'Busiest day'}: ${formatDate(busiest[0], isBn)} (${busiest[1]} ${isBn ? 'টি ফাইল' : 'files'})`] : []),
          '',
          `📈 ${isBn ? 'আগের মাসের সঙ্গে তুলনা' : 'Compared to last month'} (${prevMonthLabel}):`,
          `   ${isBn ? 'পাঠানো' : 'Sent'}: ${sentCompare.text}`,
          `   ${isBn ? 'মোট ফাইল' : 'Received'}: ${receivedCompare.text}`
        ].join('\n');
        const statCards = [
          { label: isBn ? 'মোট ফাইল এসেছে' : 'Total Received', value: monthRecords.length, dot: 'bg-slate-500' },
          { label: isBn ? 'পাঠানো হয়েছে' : 'Sent', value: sentRecords.length, dot: 'bg-emerald-500' },
          { label: isBn ? 'পেন্ডিং আছে' : 'Pending', value: pendingRecords.length, dot: 'bg-amber-500' },
          { label: isBn ? 'গড়ে পাঠাতে (দিন)' : 'Avg. Days to Send', value: avgDays !== null ? avgDays.toFixed(1) : '—', dot: 'bg-slate-400' }
        ];
        return (
          <div
            className={`fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/55 backdrop-blur-sm ${closingModal === 'summary' ? 'courier-backdrop-closing' : 'courier-backdrop'}`}
            onClick={(e) => { if (e.target === e.currentTarget) closeSummaryModal(); }}
          >
            <div className={`w-full max-w-lg rounded-[24px] border shadow-2xl max-h-[92vh] overflow-y-auto ${closingModal === 'summary' ? 'courier-panel-closing' : 'courier-panel'} ${isDark ? 'bg-[#16202F] border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-900'}`}>
              <div className={`px-5 sm:px-6 py-4 flex items-center justify-between gap-3 border-b ${isDark ? 'border-slate-800' : 'border-slate-100'}`}>
                <div>
                  <p className={`text-[10px] font-bold uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{currentUser?.outletName || ''}</p>
                  <h2 className="text-lg font-extrabold leading-tight">{isBn ? 'মাসের সারসংক্ষেপ' : 'Monthly Summary'}</h2>
                </div>
                <button type="button" onClick={closeSummaryModal} className={`p-2 rounded-full cursor-pointer ${isDark ? 'hover:bg-slate-800 text-slate-300' : 'hover:bg-slate-100 text-slate-600'}`}>
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="px-5 sm:px-6 py-4">
                <div className={`flex items-center justify-between rounded-full border px-2 py-1.5 ${isDark ? 'border-slate-700 bg-slate-800/60' : 'border-slate-200 bg-slate-50'}`}>
                  <button type="button" onClick={() => shiftMonth(-1)} className="p-2 rounded-full hover:bg-slate-500/10 text-slate-500 cursor-pointer">
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <span className="text-sm font-extrabold">{monthLabel}</span>
                  <button type="button" onClick={() => shiftMonth(1)} className="p-2 rounded-full hover:bg-slate-500/10 text-slate-500 cursor-pointer">
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2.5">
                  {statCards.map((card) => (
                    <div key={card.label} className={`rounded-2xl border px-4 py-3.5 ${isDark ? 'border-slate-700/60 bg-slate-800/40' : 'border-slate-200 bg-slate-50/80'}`}>
                      <p className={`flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                        <span className={`w-2 h-2 rounded-full ${card.dot}`} />
                        {card.label}
                      </p>
                      <p className="mt-1.5 text-[26px] font-extrabold leading-none tracking-tight">{card.value}</p>
                    </div>
                  ))}
                </div>

                <div className={`mt-3 rounded-2xl border px-4 py-3.5 ${isDark ? 'border-slate-700/60 bg-slate-800/40' : 'border-slate-200 bg-slate-50/80'}`}>
                  <p className={`text-[10px] font-bold uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                    {isBn ? `আগের মাসের সঙ্গে তুলনা (${prevMonthLabel})` : `Compared to Last Month (${prevMonthLabel})`}
                  </p>
                  <div className="mt-2 space-y-1.5 text-[13px] font-bold">
                    <p className="flex items-center gap-2">
                      <span className={sentCompare.up === null ? 'text-slate-400' : sentCompare.up ? 'text-emerald-500' : 'text-red-500'}>
                        {sentCompare.up === null ? '→' : sentCompare.up ? '▲' : '▼'}
                      </span>
                      <span>{isBn ? 'পাঠানো' : 'Sent'}: {sentCompare.text}</span>
                    </p>
                    <p className="flex items-center gap-2">
                      <span className={receivedCompare.up === null ? 'text-slate-400' : receivedCompare.up ? 'text-emerald-500' : 'text-red-500'}>
                        {receivedCompare.up === null ? '→' : receivedCompare.up ? '▲' : '▼'}
                      </span>
                      <span>{isBn ? 'মোট ফাইল' : 'Received'}: {receivedCompare.text}</span>
                    </p>
                  </div>
                </div>

                {typeCounts.length > 0 && (
                  <div className={`mt-4 rounded-2xl border px-4 py-3.5 ${isDark ? 'border-slate-700/60 bg-slate-800/40' : 'border-slate-200 bg-slate-50/80'}`}>
                    <p className={`text-[10px] font-bold uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                      {isBn ? 'টাইপ অনুযায়ী ফাইল' : 'Files by Account Type'}
                    </p>
                    <div className="mt-2.5 space-y-2">
                      {typeCounts.map((t) => (
                        <div key={t.code} className="flex items-center gap-2.5">
                          <span className="w-14 shrink-0 text-[11px] font-extrabold">{t.code}</span>
                          <div className={`flex-1 h-2.5 rounded-full overflow-hidden ${isDark ? 'bg-slate-700' : 'bg-slate-200'}`}>
                            <div className="h-full rounded-full bg-slate-500 transition-all duration-500" style={{ width: `${(t.count / maxType) * 100}%` }} />
                          </div>
                          <span className="w-8 shrink-0 text-right text-[11px] font-extrabold">{t.count}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {busiest && (
                  <p className={`mt-3 text-xs font-bold ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                    🔥 {isBn ? 'সবচেয়ে ব্যস্ত দিন' : 'Busiest day'}: {formatDate(busiest[0], isBn)} — {busiest[1]} {isBn ? 'টি ফাইল পাঠানো হয়েছে' : 'files sent'}
                  </p>
                )}
                {monthRecords.length === 0 && (
                  <p className={`mt-4 text-center text-sm font-medium ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                    {isBn ? 'এই মাসে কোনো ফাইল নেই।' : 'No files this month.'}
                  </p>
                )}
              </div>
              <div className={`flex items-center justify-end gap-2 px-5 sm:px-6 py-4 border-t flex-wrap ${isDark ? 'border-slate-800' : 'border-slate-100'}`}>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(summaryText);
                      showToast({ message: isBn ? 'সারসংক্ষেপ কপি হয়েছে।' : 'Summary copied.', type: 'success' });
                    } catch {
                      showToast({ message: isBn ? 'কপি করা যায়নি।' : 'Copy failed.', type: 'error' });
                    }
                  }}
                  className="flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-extrabold text-white bg-slate-900 hover:bg-slate-700 shadow-md cursor-pointer transition-all active:scale-[0.98]"
                >
                  <Copy className="w-3.5 h-3.5" />
                  {isBn ? 'কপি করুন' : 'Copy'}
                </button>
                <button
                  type="button"
                  onClick={closeSummaryModal}
                  className={`px-4 py-2.5 rounded-full text-xs font-bold border cursor-pointer ${isDark ? 'border-slate-700 text-slate-200 hover:bg-slate-800' : 'border-slate-200 text-slate-700 hover:bg-slate-50'}`}
                >
                  {isBn ? 'বন্ধ করুন' : 'Close'}
                </button>
              </div>
            </div>
          </div>
        );
      })()}


      {/* Note editor popup */}
      {noteTarget && (
        <div
          className={`fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/55 backdrop-blur-sm ${closingModal === 'note' ? 'courier-backdrop-closing' : 'courier-backdrop'}`}
          onClick={(e) => { if (e.target === e.currentTarget) closeNoteModal(); }}
        >
          <div className={`w-full max-w-md rounded-[24px] border shadow-2xl max-h-[92vh] overflow-y-auto ${closingModal === 'note' ? 'courier-panel-closing' : 'courier-panel'} ${isDark ? 'bg-[#16202F] border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-900'}`}>
            <div className={`px-5 sm:px-6 py-4 flex items-start justify-between gap-3 border-b ${isDark ? 'border-slate-800' : 'border-slate-100'}`}>
              <div>
                <p className={`text-[10px] font-bold uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  {noteTarget.account_title} • {noteTarget.account_number}
                </p>
                <h2 className="text-lg font-extrabold leading-tight flex items-center gap-2">
                  <StickyNote className="w-5 h-5 text-amber-500" />
                  {isBn ? 'নোট বদলান' : 'Edit Note'}
                </h2>
              </div>
              <button type="button" onClick={closeNoteModal} className={`p-2 rounded-full cursor-pointer ${isDark ? 'hover:bg-slate-800 text-slate-300' : 'hover:bg-slate-100 text-slate-600'}`}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="px-5 sm:px-6 py-4">
              <div className="flex flex-wrap gap-1.5 mb-3">
                {NOTE_CHIPS.map((chip) => {
                  const text = isBn ? chip.bn : chip.en;
                  const active = noteDraft.includes(text);
                  return (
                    <button
                      key={chip.en}
                      type="button"
                      onClick={() => {
                        if (active) {
                          setNoteDraft(noteDraft.replace(text, '').replace(/,\s*,/g, ',').replace(/^\s*,\s*/, '').replace(/\s*,\s*$/, '').trim());
                        } else {
                          setNoteDraft(noteDraft.trim() ? `${noteDraft.trim().replace(/,\s*$/, '')}, ${text}` : text);
                        }
                      }}
                      className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border cursor-pointer transition-all active:scale-[0.97] ${
                        active
                          ? 'bg-emerald-600 border-emerald-600 text-white shadow-sm'
                          : isDark
                            ? 'border-slate-700 bg-slate-800/60 text-slate-300 hover:bg-slate-800'
                            : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      {active ? <Check className="w-3 h-3" /> : <Plus className="w-3 h-3" />}
                      {text}
                    </button>
                  );
                })}
              </div>
              <div style={{ background: noteColorOf(noteColor).bg, borderColor: noteColorOf(noteColor).border }} className="relative -rotate-1 rounded-[4px] border shadow-[0_6px_16px_rgba(0,0,0,0.18)] px-4 pt-5 pb-3 transition-all">
                <div className="absolute top-2 right-2.5 flex items-center gap-1.5 bg-white/60 backdrop-blur rounded-full px-2 py-1 shadow-sm">
                  {Object.entries(NOTE_COLORS).map(([key, c]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setNoteColor(key)}
                      title={isBn ? ({ yellow: 'হলুদ', pink: 'গোলাপি', mint: 'মিন্ট', sky: 'আকাশি', lavender: 'ল্যাভেন্ডার', peach: 'পিচ' } as Record<string, string>)[key] || key : key}
                      style={{ background: c.swatch }}
                      className={`w-4.5 h-4.5 w-[18px] h-[18px] rounded-full cursor-pointer transition-transform hover:scale-110 ${noteColor === key ? 'ring-2 ring-slate-700 ring-offset-1 scale-110' : 'ring-1 ring-black/10'}`}
                    />
                  ))}
                </div>
                <Pin className="absolute -top-2.5 left-1/2 -translate-x-1/2 w-5 h-5 text-red-500 fill-red-500 drop-shadow-[0_2px_2px_rgba(0,0,0,0.35)] rotate-45" />
                <textarea
                  value={noteDraft}
                  onChange={(e) => setNoteDraft(e.target.value)}
                  rows={3}
                  autoFocus
                  placeholder={isBn ? 'নোট লিখুন…' : 'Write a note…'}
                  style={{ color: noteColorOf(noteColor).text }}
                  className="w-full bg-transparent resize-none outline-none text-sm font-bold pr-36 placeholder:opacity-50"
                />
              </div>
            </div>
            <div className={`flex items-center gap-2 px-5 sm:px-6 py-4 border-t ${isDark ? 'border-slate-800' : 'border-slate-100'}`}>
              {noteDraft.trim() && (
                <button
                  type="button"
                  onClick={() => setNoteDraft('')}
                  className="flex items-center gap-1 px-3.5 py-2.5 rounded-full text-xs font-bold text-red-500 border border-red-200 hover:bg-red-50 dark:border-red-500/30 dark:hover:bg-red-500/10 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  {isBn ? 'নোট মুছুন' : 'Clear'}
                </button>
              )}
              <div className="ml-auto flex items-center gap-2">
                <button
                  type="button"
                  onClick={closeNoteModal}
                  className={`px-4 py-2.5 rounded-full text-xs font-bold border cursor-pointer ${isDark ? 'border-slate-700 text-slate-200 hover:bg-slate-800' : 'border-slate-200 text-slate-700 hover:bg-slate-50'}`}
                >
                  {isBn ? 'বাতিল' : 'Cancel'}
                </button>
                <button
                  type="button"
                  onClick={handleSaveNote}
                  disabled={isSavingNote}
                  className="flex items-center gap-1.5 px-5 py-2.5 rounded-full text-xs font-extrabold text-white bg-emerald-600 hover:bg-emerald-500 shadow-md cursor-pointer transition-all active:scale-[0.98] disabled:opacity-60"
                >
                  {isSavingNote ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                  {isBn ? 'আপডেট করুন' : 'Update'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Undo delete bar */}
      {undoRecord && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-40 courier-panel w-[calc(100%-2rem)] max-w-md">
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600 text-white shadow-2xl shadow-teal-600/40 border border-white/25">
            <div className="flex items-center gap-3 px-4 py-3">
              <span className="shrink-0 w-10 h-10 rounded-full bg-white text-teal-700 flex items-center justify-center text-sm font-black shadow-inner">
                {undoSeconds}s
              </span>
              <span className="flex-1 min-w-0 text-sm font-extrabold leading-snug drop-shadow-sm">
                {isBn ? 'ফাইলটি মুছে ফেলা হয়েছে' : 'File deleted'} — {undoRecord.account_title}
              </span>
              <button
                type="button"
                onClick={() => setUndoRecord(null)}
                className="shrink-0 p-1.5 rounded-full text-white/90 hover:bg-white/20 cursor-pointer"
                title={isBn ? 'বন্ধ করুন' : 'Dismiss'}
              >
                <X className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleUndoDelete}
                className="shrink-0 flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-black text-teal-800 bg-white hover:bg-teal-50 shadow-md cursor-pointer transition-all active:scale-[0.98] whitespace-nowrap"
              >
                <Undo2 className="w-4 h-4" />
                {isBn ? 'ফিরিয়ে আনুন' : 'Undo'}
              </button>
            </div>
            <div className="h-1 bg-white/25">
              <div
                className="h-full bg-white transition-all duration-1000 ease-linear"
                style={{ width: `${(undoSeconds / 10) * 100}%` }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Bulk send floating bar */}
      {selectedRecords.length > 0 && !isBulkOpen && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-40 courier-panel">
          <div
            className={`flex items-center gap-3 pl-5 pr-2 py-2 rounded-full shadow-2xl border ${
              isDark
                ? 'bg-[#16202F] border-slate-700 text-slate-100 shadow-black/50'
                : 'bg-slate-900 border-slate-800 text-white shadow-slate-900/30'
            }`}
          >
            <span className="flex items-center gap-2 text-xs font-extrabold whitespace-nowrap">
              <span className="w-6 h-6 rounded-full bg-emerald-500 text-white flex items-center justify-center text-[11px]">
                {selectedRecords.length}
              </span>
              {isBn ? 'টি ফাইল বেছে নেওয়া হয়েছে' : `file${selectedRecords.length > 1 ? 's' : ''} selected`}
            </span>
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              className="px-3 py-2 rounded-full text-xs font-bold text-slate-300 hover:bg-white/10 cursor-pointer whitespace-nowrap"
            >
              {isBn ? 'বাতিল' : 'Clear'}
            </button>
            <button
              type="button"
              onClick={() => {
                setBulkDate(todayStr());
                setBulkCompany('Sundarban Courier');
                setIsBulkOpen(true);
              }}
              className="flex items-center gap-1.5 px-5 py-2.5 rounded-full text-xs font-extrabold text-white bg-emerald-600 hover:bg-emerald-500 shadow-md cursor-pointer transition-all active:scale-[0.98] whitespace-nowrap"
            >
              <SendHorizonal className="w-3.5 h-3.5" />
              {isBn ? 'পাঠান' : 'Send'}
            </button>
          </div>
        </div>
      )}

      {/* Bulk send popup */}
      {isBulkOpen && (
        <div
          className={`fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/55 backdrop-blur-sm ${closingModal === 'bulk' ? 'courier-backdrop-closing' : 'courier-backdrop'}`}
          onClick={(e) => { if (e.target === e.currentTarget) closeBulkModal(); }}
        >
          <div
            className={`relative w-full max-w-md rounded-[24px] border shadow-2xl max-h-[92vh] overflow-y-auto ${closingModal === 'bulk' ? 'courier-panel-closing' : 'courier-panel'} ${
              isDark ? 'bg-[#16202F] border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-900'
            }`}
          >
            <div className="px-6 pt-6 pb-4 text-center">
              <div className="mx-auto w-14 h-14 rounded-2xl flex items-center justify-center bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400">
                <SendHorizonal className="w-7 h-7" />
              </div>
              <h2 className="text-base font-extrabold mt-3">
                {isBn
                  ? `${selectedRecords.length}টি ফাইল কুরিয়ার করা হয়েছে?`
                  : `Have these ${selectedRecords.length} files been couriered?`}
              </h2>
              <p className={`text-xs mt-1.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                {isBn
                  ? 'নিশ্চিত করলে সবগুলো ফাইল কুরিয়ার সম্পন্ন হিসেবে গণনা হবে।'
                  : 'Confirming will count all of them as Courier Sent.'}
              </p>
            </div>

            <div className="px-6 space-y-3">
              <div
                className={`rounded-2xl border max-h-40 overflow-y-auto divide-y ${
                  isDark ? 'border-slate-800 divide-slate-800 bg-slate-900/50' : 'border-slate-200 divide-slate-100 bg-slate-50/70'
                }`}
              >
                {selectedRecords.map((r) => (
                  <div key={r.id} className="flex items-center justify-between gap-3 px-3.5 py-2.5">
                    <span className="text-xs font-bold truncate">{r.account_title}</span>
                    <span className={`text-[11px] font-mono shrink-0 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                      {r.account_number}
                    </span>
                  </div>
                ))}
              </div>

              <div className="relative z-20">
                <CustomDatePicker
                  value={bulkDate}
                  onChange={setBulkDate}
                  label={isBn ? 'কুরিয়ার পাঠানোর তারিখ' : 'Courier Sent Date'}
                  required
                  isDark={isDark}
                />
              </div>

              <div>
                <label className={`block text-[11px] font-bold mb-1.5 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                  {isBn ? 'কুরিয়ার ট্র্যাকিং আইডি' : 'Courier Tracking ID'}{' '}
                  <span className={`font-medium ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                    ({isBn ? 'ঐচ্ছিক — সব ফাইলে একই আইডি বসবে' : 'optional — same ID for all files'})
                  </span>
                </label>
                <div className="relative">
                  <Truck className={`absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 pointer-events-none ${isDark ? 'text-slate-500' : 'text-slate-400'}`} />
                  <input
                    type="text"
                    value={bulkTrackingId}
                    onChange={(e) => setBulkTrackingId(e.target.value)}
                    placeholder={isBn ? 'ট্র্যাকিং আইডি লিখুন (না লিখলেও চলবে)' : 'Enter tracking ID (optional)'}
                    className={`w-full rounded-xl border pl-10 pr-3.5 py-3 text-sm font-semibold outline-none transition-all focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500 ${
                      isDark
                        ? 'bg-slate-900/60 border-slate-700 text-slate-100 placeholder:text-slate-500'
                        : 'bg-white border-slate-200 text-slate-900 placeholder:text-slate-400'
                    }`}
                  />
                </div>
              </div>
              {companySelect(bulkCompany, setBulkCompany)}
            </div>

            <div className="flex items-center justify-end gap-2 px-6 py-4">
              <button
                type="button"
                onClick={closeBulkModal}
                disabled={isBulkSaving}
                className={`px-4 py-2.5 rounded-full text-xs font-bold border cursor-pointer disabled:opacity-50 ${
                  isDark ? 'border-slate-700 text-slate-200 hover:bg-slate-800' : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                {isBn ? 'বাতিল' : 'Cancel'}
              </button>
              <button
                type="button"
                onClick={handleBulkSend}
                disabled={isBulkSaving || !bulkDate || selectedRecords.length === 0}
                className="flex items-center gap-1.5 px-5 py-2.5 rounded-full text-xs font-extrabold text-white shadow-md cursor-pointer disabled:opacity-50 bg-emerald-600 hover:bg-emerald-500"
              >
                {isBulkSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                {isBn ? 'নিশ্চিত করুন' : 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete confirmation */}
      {deleteTarget && (
        <div
          className={`fixed inset-0 z-50 flex items-center justify-center p-3 bg-slate-950/55 backdrop-blur-sm ${closingModal === 'delete' ? 'courier-backdrop-closing' : 'courier-backdrop'}`}
          onClick={(e) => { if (e.target === e.currentTarget) closeDeleteModal(); }}
        >
          <div
            className={`w-full max-w-sm rounded-[24px] border shadow-2xl p-5 ${closingModal === 'delete' ? 'courier-panel-closing' : 'courier-panel'} ${
              isDark ? 'bg-[#16202F] border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-900'
            }`}
          >
            <h2 className="text-sm font-extrabold">
              {isBn ? 'রেকর্ডটি মুছে ফেলবেন?' : 'Delete this record?'}
            </h2>
            <p className={`text-xs mt-2 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              {deleteTarget.account_title} • {deleteTarget.account_number} •{' '}
              {formatDate(deleteTarget.courier_date, isBn)}
            </p>
            <div className="flex items-center justify-end gap-2 mt-5">
              <button
                type="button"
                onClick={closeDeleteModal}
                className={`px-4 py-2.5 rounded-full text-xs font-bold border cursor-pointer ${
                  isDark
                    ? 'border-slate-700 text-slate-300 hover:bg-slate-800'
                    : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                {isBn ? 'বাতিল' : 'Cancel'}
              </button>
              <button
                type="button"
                onClick={handleDelete}
                disabled={isDeleting}
                className="flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-bold bg-rose-600 hover:bg-rose-500 text-white shadow-md cursor-pointer disabled:opacity-50"
              >
                {isDeleting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                {isBn ? 'মুছে ফেলুন' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
