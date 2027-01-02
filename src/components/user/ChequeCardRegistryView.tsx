import React, { useState, useMemo, useRef, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { maskMobileMiddle } from '../../lib/userPreferences';
import {
  CreditCard,
  BookOpen,
  Search,
  Calendar,
  Plus,
  CheckCircle2,
  Filter,
  Download,
  Copy,
  Printer,
  Trash2,
  Phone,
  User,
  Layers,
  Sparkles,
  Check,
  Edit3,
  CalendarCheck,
  Link2,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Clock,
  AlertTriangle,
  Flame,
  RotateCcw,
  FileSpreadsheet,
    ShieldAlert,
   X,
    MessageSquareText,
  MessageCircle,
  FileText,
  Braces,
  Eye,
  EyeOff,
  Undo2
} from 'lucide-react';
import { ChequeCardEntry, ChequeBookRecord, DebitCardRecord } from '../../types';
import { DestructionModal } from './DestructionModal';
import { PrintableSlipSection } from './PrintableSlipSection';
import { ValidityCrossBanner } from './ValidityCrossBanner';
import { generateChequeCardCSVContent, downloadCSVFile, getDaysInVault, generatePendingSmsText } from '../../utils/chequeCardCsvExport';
import { CustomDatePicker } from '../common/CustomDatePicker';
import { generateWhatsAppMessage, generateReminderMessage, toWhatsAppNumber } from '../../utils/whatsappMessage';

export type RegistryFilterType =
  | 'ALL'
  | 'PENDING_ALL'
  | 'PENDING_CHEQUE'
  | 'PENDING_CARD'
  | 'VALIDITY_CROSS'
  | 'DESTROY_READY'
  | 'DESTROYED'
  | 'DESTROYED_DATE'
  | 'CHEQUE'
  | 'CARD'
  | 'INTAKE_DATE'
  | 'DELIVERED_ALL'
  | 'DELIVERED_DATE'
  | 'DELIVERED_CHEQUE'
  | 'DELIVERED_CARD';

export const ChequeCardRegistryView: React.FC = () => {
    const {
    chequeCardEntries,
    updateChequeCardStatus,
    updateChequeCardEntry,
    deleteChequeCardEntry,
    restoreChequeCardEntry,
    openAddEntryModal,
    openEditEntryModal,
    userPreferences,
    currentUser,
    setToast
  } = useApp();

  const isDark = userPreferences.theme === 'dark';
  const isBn = userPreferences.language === 'bn';

  const todayStr = new Date().toISOString().split('T')[0];

  const [activeFilter, setActiveFilter] = useState<RegistryFilterType>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedEntry, setSelectedEntry] = useState<ChequeCardEntry | null>(null);
  const [isViewPopupClosing, setIsViewPopupClosing] = useState<boolean>(false);
  const closeViewPopup = () => {
    if (isViewPopupClosing) return;
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setSelectedEntry(null);
      return;
    }
    setIsViewPopupClosing(true);
    window.setTimeout(() => {
      setSelectedEntry(null);
      setIsViewPopupClosing(false);
    }, 210);
  };
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Delete Confirmation Modal state
  const [deletingEntry, setDeletingEntry] = useState<ChequeCardEntry | null>(null);
  const [isDeletePopupClosing, setIsDeletePopupClosing] = useState<boolean>(false);
  const closeDeletePopup = () => {
    if (isDeletePopupClosing) return;
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setDeletingEntry(null);
      return;
    }
    setIsDeletePopupClosing(true);
    window.setTimeout(() => {
      setDeletingEntry(null);
      setIsDeletePopupClosing(false);
    }, 210);
  };
  const [deletingRowId, setDeletingRowId] = useState<string | null>(null);
  const [undoEntry, setUndoEntry] = useState<ChequeCardEntry | null>(null);
  const [undoSeconds, setUndoSeconds] = useState(10);
  const undoTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!undoEntry) return;
    const interval = window.setInterval(() => {
      setUndoSeconds((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearInterval(interval);
  }, [undoEntry]);

  useEffect(() => () => {
    if (undoTimerRef.current) window.clearTimeout(undoTimerRef.current);
  }, []);

     // Delivery prompt modal state
  const [deliveryDatePromptId, setDeliveryDatePromptId] = useState<string | null>(null);
  const [isDeliveryPopupClosing, setIsDeliveryPopupClosing] = useState<boolean>(false);
  const closeDeliveryPopup = () => {
    if (isDeliveryPopupClosing) return;
    setIsDeliveryPickerOpen(false);
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setDeliveryDatePromptId(null);
      return;
    }
    setIsDeliveryPopupClosing(true);
    window.setTimeout(() => {
      setDeliveryDatePromptId(null);
      setIsDeliveryPopupClosing(false);
    }, 210);
  };
  const [customDeliveryDate, setCustomDeliveryDate] = useState<string>(todayStr);
  const [deliveryCardNumber, setDeliveryCardNumber] = useState<string>('');
  const [deliveryCvv, setDeliveryCvv] = useState<string>('');
    const [showFullCardNumber, setShowFullCardNumber] = useState<boolean>(false);
    // Clear card number & CCV every time the delivery popup opens for a (different) item
  useEffect(() => {
    setDeliveryCardNumber('');
    setDeliveryCvv('');
  }, [deliveryDatePromptId]);

  // Delivery Date Picker (Calendar Popup) State
    const [isDeliveryPickerOpen, setIsDeliveryPickerOpen] = useState<boolean>(false);
  const [deliveryViewDate, setDeliveryViewDate] = useState<Date>(new Date());
  const [calendarMonthDropdownOpen, setCalendarMonthDropdownOpen] = useState<boolean>(false);
  const [calendarYearDropdownOpen, setCalendarYearDropdownOpen] = useState<boolean>(false);
  const deliveryPickerRef = useRef<HTMLDivElement>(null);

  // Destruction Modal state (for 90+ days validity crossed items)
  const [destroyPromptEntry, setDestroyPromptEntry] = useState<ChequeCardEntry | null>(null);
    const [revertToPendingPromptEntry, setRevertToPendingPromptEntry] = useState<ChequeCardEntry | null>(null);

  // Intake Date Picker State
  const [intakeFilterDate, setIntakeFilterDate] = useState<string>(todayStr);
  const [isIntakePickerOpen, setIsIntakePickerOpen] = useState<boolean>(false);
  const [intakeViewDate, setIntakeViewDate] = useState<Date>(new Date());
  const intakePickerRef = useRef<HTMLDivElement>(null);

  // Delivered Date Picker State
  const [deliveredFilterDate, setDeliveredFilterDate] = useState<string>(todayStr);
  const [isDeliveredPickerOpen, setIsDeliveredPickerOpen] = useState<boolean>(false);
  const [deliveredViewDate, setDeliveredViewDate] = useState<Date>(new Date());
  const deliveredPickerRef = useRef<HTMLDivElement>(null);

  // Destroyed Date Picker State
  const [destroyedFilterDate, setDestroyedFilterDate] = useState<string>(todayStr);
  const [isDestroyedPickerOpen, setIsDestroyedPickerOpen] = useState<boolean>(false);
  const [destroyedViewDate, setDestroyedViewDate] = useState<Date>(new Date());
  const destroyedPickerRef = useRef<HTMLDivElement>(null);

  // Export popup state
  const [isExportPopupOpen, setIsExportPopupOpen] = useState<boolean>(false);
  const [isExportPopupClosing, setIsExportPopupClosing] = useState<boolean>(false);
  const [exportScope, setExportScope] = useState<'FILTERED' | 'ALL'>('FILTERED');
  const [exportType, setExportType] = useState<'ALL' | 'CHEQUE' | 'CARD'>('ALL');
  const [exportStatus, setExportStatus] = useState<'ALL' | 'RECEIVED' | 'DELIVERED_TO_CUSTOMER' | 'DESTROYED_EXPIRED' | 'RETURNED' | 'VALIDITY_CROSS'>('ALL');
  const [exportDateMode, setExportDateMode] = useState<'ALL' | 'SINGLE' | 'RANGE'>('ALL');
  const [exportDateBasis, setExportDateBasis] = useState<'RECEIVED' | 'DELIVERED' | 'DESTROYED'>('RECEIVED');
  const [exportSingleDate, setExportSingleDate] = useState<string>('');
  const [exportFromDate, setExportFromDate] = useState<string>('');
  const [exportToDate, setExportToDate] = useState<string>('');
  const [exportRangeStep, setExportRangeStep] = useState<'FROM' | 'TO'>('FROM');
  const [exportSearch, setExportSearch] = useState<string>('');

  const closeExportPopup = () => {
    if (isExportPopupClosing) return;
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setIsExportPopupOpen(false);
      return;
    }
    setIsExportPopupClosing(true);
    window.setTimeout(() => {
      setIsExportPopupOpen(false);
      setIsExportPopupClosing(false);
    }, 210);
  };
    const [isSmsPopupOpen, setIsSmsPopupOpen] = useState<boolean>(false);
  const [isSmsPopupClosing, setIsSmsPopupClosing] = useState<boolean>(false);
  const [smsText, setSmsText] = useState('');
  const [smsScope, setSmsScope] = useState<'ALL_PENDING' | 'NEAR_90'>('ALL_PENDING');
  const [smsCopied, setSmsCopied] = useState(false);

  const closeSmsPopup = () => {
    if (isSmsPopupClosing) return;
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setIsSmsPopupOpen(false);
      return;
    }
    setIsSmsPopupClosing(true);
    window.setTimeout(() => {
      setIsSmsPopupOpen(false);
      setIsSmsPopupClosing(false);
    }, 210);
  };

  const smsPendingItems = chequeCardEntries.filter((e) => e.status === 'RECEIVED');
  const smsNear90Items = smsPendingItems.filter((e) => { const d = getDaysInVault(e.receivedDate); return d >= 80 && d <= 90; });
  const smsScopedItems = smsScope === 'NEAR_90' ? smsNear90Items : smsPendingItems;
  const buildSmsText = (scope: 'ALL_PENDING' | 'NEAR_90') => {
    const items = scope === 'NEAR_90' ? smsNear90Items : smsPendingItems;
    if (items.length === 0) return isBn ? 'এই তালিকায় এখন কোনো আইটেম নেই।' : 'No items in this list right now.';
    return generatePendingSmsText(items, {
      outletName: currentUser?.outletName || '',
      outletCode: (currentUser as any)?.outletCode || '',
      officerName: currentUser?.fullName || '',
      isBn
    });
  };
  const handleGenerateSms = () => {
    if (smsPendingItems.length === 0) {
      setToast({
        message: isBn ? 'স্টেশন ভল্টে বর্তমানে কোন পেন্ডিং আইটেম নেই।' : 'No pending items found in station vault.',
        type: 'info'
      });
      return;
    }
    setSmsScope('ALL_PENDING');
    setSmsText(buildSmsText('ALL_PENDING'));
    setSmsCopied(false);
    setIsSmsPopupClosing(false);
    setIsSmsPopupOpen(true);
  };
  const handleSmsScopeChange = (scope: 'ALL_PENDING' | 'NEAR_90') => {
    setSmsScope(scope);
    setSmsText(buildSmsText(scope));
    setSmsCopied(false);
  };

  const handleCopySms = async () => {
    try {
      await navigator.clipboard.writeText(smsText);
      setSmsCopied(true);
      setTimeout(() => setSmsCopied(false), 2000);
    } catch {
            setToast({ message: isBn ? 'কপি করা যায়নি।' : 'Could not copy text.', type: 'error' });
    }
  };

  const handleWhatsAppMessage = (item: ChequeCardEntry) => {
    const waNumber = toWhatsAppNumber(item.mobileNumber);
    if (!waNumber) {
      setToast({
        message: isBn ? 'এই এন্ট্রিতে মোবাইল নম্বর নেই।' : 'No mobile number found for this entry.',
        type: 'error'
      });
      return;
    }
    const account = (item.accountNumber || '').trim();
    const pendingForAccount = account
      ? chequeCardEntries.filter((e) => e.status === 'RECEIVED' && (e.accountNumber || '').trim() === account)
      : [item];
    const text = generateWhatsAppMessage(pendingForAccount.length > 0 ? pendingForAccount : [item], {
      outletName: currentUser?.outletName || '',
      officerName: currentUser?.fullName || ''
    });
    window.open(`https://wa.me/${waNumber}?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
  };
  
  const handleReminderMessage = (item: ChequeCardEntry, channel: 'WHATSAPP' | 'SMS') => {
    const waNumber = toWhatsAppNumber(item.mobileNumber);
    if (!waNumber) {
      setToast({
        message: isBn ? 'এই এন্ট্রিতে মোবাইল নম্বর নেই।' : 'No mobile number found for this entry.',
        type: 'error'
      });
      return;
    }
    const account = (item.accountNumber || '').trim();
    const pendingForAccount = account
      ? chequeCardEntries.filter((e) => e.status === 'RECEIVED' && (e.accountNumber || '').trim() === account)
      : [item];
    const text = generateReminderMessage(pendingForAccount.length > 0 ? pendingForAccount : [item], {
      outletName: currentUser?.outletName || '',
      officerName: currentUser?.fullName || ''
    });

    if (channel === 'WHATSAPP') {
      window.open(`https://wa.me/${waNumber}?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
      return;
    }

    // SMS: copy the text too, so it can be pasted if the device does not open an SMS app
    navigator.clipboard?.writeText(text).catch(() => {});
    setToast({
      message: isBn ? 'বার্তা কপি হয়েছে। SMS অ্যাপ খুলছে...' : 'Message copied. Opening SMS app...',
      type: 'info'
    });
    window.location.href = `sms:${waNumber}?body=${encodeURIComponent(text)}`;
  };

  // Click outside listener for date picker & export dropdowns
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (intakePickerRef.current && !intakePickerRef.current.contains(e.target as Node)) {
        setIsIntakePickerOpen(false);
      }
      if (deliveredPickerRef.current && !deliveredPickerRef.current.contains(e.target as Node)) {
        setIsDeliveredPickerOpen(false);
      }
            if (destroyedPickerRef.current && !destroyedPickerRef.current.contains(e.target as Node)) {
        setIsDestroyedPickerOpen(false);
      }
      if (deliveryPickerRef.current && !deliveryPickerRef.current.contains(e.target as Node)) {
        setIsDeliveryPickerOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  // Stats calculation
  const totalCheques = useMemo(
    () => chequeCardEntries.filter((e) => e.type === 'CHEQUE').length,
    [chequeCardEntries]
  );
  const pendingCheques = useMemo(
    () => chequeCardEntries.filter((e) => e.type === 'CHEQUE' && e.status === 'RECEIVED').length,
    [chequeCardEntries]
  );
  const deliveredCheques = useMemo(
    () => chequeCardEntries.filter((e) => e.type === 'CHEQUE' && e.status === 'DELIVERED_TO_CUSTOMER').length,
    [chequeCardEntries]
  );

  const totalCards = useMemo(
    () => chequeCardEntries.filter((e) => e.type === 'CARD').length,
    [chequeCardEntries]
  );
  const pendingCards = useMemo(
    () => chequeCardEntries.filter((e) => e.type === 'CARD' && e.status === 'RECEIVED').length,
    [chequeCardEntries]
  );
  const deliveredCards = useMemo(
    () => chequeCardEntries.filter((e) => e.type === 'CARD' && e.status === 'DELIVERED_TO_CUSTOMER').length,
    [chequeCardEntries]
  );

  const totalPending = useMemo(
    () => chequeCardEntries.filter((e) => e.status === 'RECEIVED').length,
    [chequeCardEntries]
  );
  const totalDelivered = useMemo(
    () => chequeCardEntries.filter((e) => e.status === 'DELIVERED_TO_CUSTOMER').length,
    [chequeCardEntries]
  );
  const totalDestroyed = useMemo(
    () => chequeCardEntries.filter((e) => e.status === 'DESTROYED_EXPIRED').length,
    [chequeCardEntries]
  );

  // Validity Cross items (> 90 days in station vault and uncollected)
  const validityCrossActiveEntries = useMemo(
    () => chequeCardEntries.filter((e) => e.status === 'RECEIVED' && getDaysInVault(e.receivedDate) >= 90),
    [chequeCardEntries]
  );
  const validityCrossCount = validityCrossActiveEntries.length;

  // Specific Intake Date Stats
  const intakeEntriesOnDate = useMemo(
    () => chequeCardEntries.filter((e) => e.receivedDate === intakeFilterDate),
    [chequeCardEntries, intakeFilterDate]
  );
  const intakeCountOnDate = intakeEntriesOnDate.length;
  const intakeChequesOnDate = intakeEntriesOnDate.filter((e) => e.type === 'CHEQUE').length;
  const intakeCardsOnDate = intakeEntriesOnDate.filter((e) => e.type === 'CARD').length;

      // Specific Delivered Date Stats
  const deliveredEntriesOnDate = useMemo(
    () =>
      chequeCardEntries.filter(
        (e) =>
          e.status === 'DELIVERED_TO_CUSTOMER' &&
          (e.deliveredAt || '').slice(0, 10) === deliveredFilterDate
      ),
    [chequeCardEntries, deliveredFilterDate]
  );
  const deliveredCountOnDate = deliveredEntriesOnDate.length;
  const deliveredChequesOnDate = deliveredEntriesOnDate.filter(
    (e) => e.type === 'CHEQUE'
  ).length;
  const deliveredCardsOnDate = deliveredEntriesOnDate.filter(
    (e) => e.type === 'CARD'
  ).length;

  // Specific Destroyed Date Stats
  const destroyedEntriesOnDate = useMemo(
    () =>
      chequeCardEntries.filter(
        (e) =>
          e.status === 'DESTROYED_EXPIRED' &&
          (e.destroyedAt === destroyedFilterDate || (!e.destroyedAt && e.receivedDate === destroyedFilterDate))
      ),
    [chequeCardEntries, destroyedFilterDate]
  );
  const destroyedCountOnDate = destroyedEntriesOnDate.length;
  const destroyedChequesOnDate = destroyedEntriesOnDate.filter((e) => e.type === 'CHEQUE').length;
  const destroyedCardsOnDate = destroyedEntriesOnDate.filter((e) => e.type === 'CARD').length;

  const totalLeavesReceived = useMemo(() => {
    return chequeCardEntries.reduce((acc, curr) => {
      if (curr.type === 'CHEQUE') {
        return acc + (curr.leafCount || 0);
      }
      return acc;
    }, 0);
  }, [chequeCardEntries]);

    // Account cross-reference mapping (Account Number -> linked asset details)
  const accountAssetMap = useMemo(() => {
    const map = new Map<
      string,
      {
        hasCheque: boolean;
        hasCard: boolean;
        chequeEntry?: ChequeBookRecord;
        cardEntry?: DebitCardRecord;
        count: number;
      }
    >();

    chequeCardEntries.forEach((item) => {
      const acc = item.accountNumber.trim();
      if (!acc) return;

      const existing = map.get(acc) || {
        hasCheque: false,
        hasCard: false,
        count: 0
      };

      if (item.type === 'CHEQUE') {
        existing.hasCheque = true;
        existing.chequeEntry = item as ChequeBookRecord;
      }

      if (item.type === 'CARD') {
        existing.hasCard = true;
        existing.cardEntry = item as DebitCardRecord;
      }

      existing.count += 1;
      map.set(acc, existing);
    });

    return map;
  }, [chequeCardEntries]);

  // Filtered list
  const filteredEntries = useMemo(() => {
    return chequeCardEntries.filter((item) => {
      // Tab filter
      if (activeFilter === 'PENDING_ALL') {
        if (item.status !== 'RECEIVED') return false;
      } else if (activeFilter === 'PENDING_CHEQUE') {
        if (item.type !== 'CHEQUE' || item.status !== 'RECEIVED') return false;
      } else if (activeFilter === 'PENDING_CARD') {
        if (item.type !== 'CARD' || item.status !== 'RECEIVED') return false;
      } else if (activeFilter === 'VALIDITY_CROSS' || activeFilter === 'DESTROY_READY') {
        if (item.status !== 'RECEIVED' || getDaysInVault(item.receivedDate) < 90) return false;
      } else if (activeFilter === 'DESTROYED') {
        if (item.status !== 'DESTROYED_EXPIRED') return false;
      } else if (activeFilter === 'DESTROYED_DATE') {
        if (item.status !== 'DESTROYED_EXPIRED') return false;
        const dDate = item.destroyedAt || item.receivedDate;
        if (dDate !== destroyedFilterDate) return false;
      } else if (activeFilter === 'CHEQUE') {
        if (item.type !== 'CHEQUE') return false;
      } else if (activeFilter === 'CARD') {
        if (item.type !== 'CARD') return false;
      } else if (activeFilter === 'INTAKE_DATE') {
        if (item.receivedDate !== intakeFilterDate) return false;
      } else if (activeFilter === 'DELIVERED_ALL') {
        if (item.status !== 'DELIVERED_TO_CUSTOMER') return false;
                } else if (activeFilter === 'DELIVERED_DATE') {
        if (item.status !== 'DELIVERED_TO_CUSTOMER') return false;
               if ((item.deliveredAt || '').slice(0, 10) !== deliveredFilterDate) return false;
      } else if (activeFilter === 'DELIVERED_CHEQUE') {
        if (item.type !== 'CHEQUE' || item.status !== 'DELIVERED_TO_CUSTOMER') return false;
      } else if (activeFilter === 'DELIVERED_CARD') {
        if (item.type !== 'CARD' || item.status !== 'DELIVERED_TO_CUSTOMER') return false;
      }

      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const titleOrName = (item.type === 'CHEQUE' ? item.accountTitle : item.cardName).toLowerCase();
        const accNo = item.accountNumber.toLowerCase();
        const mobile = item.mobileNumber.toLowerCase();
        const cchStart = item.type === 'CHEQUE' ? item.startCchNumber.toLowerCase() : '';
        const cchEnd = item.type === 'CHEQUE' ? item.endCchNumber.toLowerCase() : '';

        return (
          titleOrName.includes(q) ||
          accNo.includes(q) ||
          mobile.includes(q) ||
          cchStart.includes(q) ||
          cchEnd.includes(q)
        );
      }

      return true;
    });
  }, [chequeCardEntries, activeFilter, searchQuery, intakeFilterDate, deliveredFilterDate, destroyedFilterDate]);


  // ---- Export popup: filtered source (specific item via search, or bulk via filters) ----
  const exportEntries = useMemo(() => {
    const base = exportScope === 'ALL' ? chequeCardEntries : filteredEntries;
    const q = exportSearch.trim().toLowerCase();
    const dateOf = (e: ChequeCardEntry) =>
      exportDateBasis === 'DELIVERED'
        ? (e.deliveredAt || '').slice(0, 10)
        : exportDateBasis === 'DESTROYED'
          ? (e.destroyedAt || '')
          : e.receivedDate;
    return base.filter((e) => {
      if (exportType !== 'ALL' && e.type !== exportType) return false;
      if (exportStatus === 'VALIDITY_CROSS') {
        if (!(e.status === 'RECEIVED' && getDaysInVault(e.receivedDate) >= 90)) return false;
      } else if (exportStatus !== 'ALL' && e.status !== exportStatus) return false;
      if (exportDateMode === 'SINGLE' && exportSingleDate) {
        if (dateOf(e) !== exportSingleDate) return false;
      }
      if (exportDateMode === 'RANGE' && (exportFromDate || exportToDate)) {
        const d = dateOf(e);
        if (!d) return false;
        const lo = exportFromDate && exportToDate ? (exportFromDate < exportToDate ? exportFromDate : exportToDate) : (exportFromDate || exportToDate);
        const hi = exportFromDate && exportToDate ? (exportFromDate < exportToDate ? exportToDate : exportFromDate) : (exportToDate || exportFromDate);
        if (d < lo || d > hi) return false;
      }
      if (q) {
        const name = (e.type === 'CHEQUE' ? e.accountTitle : e.cardName).toLowerCase();
        const cch = e.type === 'CHEQUE' ? `${e.startCchNumber} ${e.endCchNumber}`.toLowerCase() : '';
        if (!(name.includes(q) || e.accountNumber.toLowerCase().includes(q) || e.mobileNumber.toLowerCase().includes(q) || cch.includes(q))) return false;
      }
      return true;
    });
  }, [chequeCardEntries, filteredEntries, exportScope, exportType, exportStatus, exportDateMode, exportDateBasis, exportSingleDate, exportFromDate, exportToDate, exportSearch]);

  const exportStatusLabel = (e: ChequeCardEntry) =>
    e.status === 'DELIVERED_TO_CUSTOMER' ? (isBn ? 'ডেলিভার্ড' : 'Delivered')
    : e.status === 'DESTROYED_EXPIRED' ? (isBn ? 'ধ্বংসকৃত' : 'Destroyed')
    : e.status === 'RETURNED' ? (isBn ? 'ফেরত' : 'Returned')
    : getDaysInVault(e.receivedDate) >= 90 ? (isBn ? 'পেন্ডিং (৯০+ দিন)' : 'Pending (90+ days)')
    : (isBn ? 'পেন্ডিং' : 'Pending');

  const EXPORT_HEADERS = isBn
    ? ['ক্রম', 'ধরন', 'নাম / অ্যাকাউন্ট টাইটেল', 'অ্যাকাউন্ট নম্বর', 'মোবাইল', 'বিবরণ', 'গ্রহণের তারিখ', 'ডেলিভারির তারিখ', 'ধ্বংসের তারিখ', 'ভল্টে দিন', 'স্ট্যাটাস', 'আউটলেট', 'কর্মকর্তা', 'নোট']
    : ['SL', 'Type', 'Name / Account Title', 'Account Number', 'Mobile', 'Details', 'Received Date', 'Delivery Date', 'Destroyed Date', 'Days in Vault', 'Status', 'Outlet', 'Officer', 'Notes'];

  const exportRows = () => exportEntries.map((e, i) => [
    String(i + 1),
    e.type === 'CHEQUE' ? (isBn ? 'চেক বই' : 'Cheque Book') : (isBn ? 'ডেবিট কার্ড' : 'Debit Card'),
    e.type === 'CHEQUE' ? e.accountTitle : e.cardName,
    e.accountNumber,
    e.mobileNumber,
    e.type === 'CHEQUE' ? `${e.leafCount} ${isBn ? 'পাতা' : 'leaves'} (CCH: ${e.startCchNumber} - ${e.endCchNumber})` : (e.cardType || 'VISA Debit Card'),
    e.receivedDate,
    (e.deliveredAt || '').slice(0, 10),
    e.destroyedAt || '',
    String(getDaysInVault(e.receivedDate, e.status === 'DELIVERED_TO_CUSTOMER' ? e.deliveredAt : undefined)),
    exportStatusLabel(e),
    e.outletName || '',
    e.userName || '',
    e.notes || ''
  ]);

  const handleExportFormat = (format: 'excel' | 'csv' | 'pdf' | 'word' | 'txt' | 'json') => {
    if (exportEntries.length === 0) return;
    const datePart = exportDateMode === 'RANGE' && (exportFromDate || exportToDate)
      ? `-${exportFromDate || exportToDate}-to-${exportToDate || exportFromDate}`
      : exportDateMode === 'SINGLE' && exportSingleDate ? `-${exportSingleDate}` : `-${todayStr}`;
    const base = `cheque-card-export${datePart}`;
    const downloadBlob = (content: BlobPart, type: string, filename: string) => {
      const blob = new Blob([content], { type });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = filename; a.click();
      URL.revokeObjectURL(url);
    };
    const escapeHtml = (v: string) => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    const buildTableHtml = (forPrint = false) => {
      const head = EXPORT_HEADERS.map((h) => `<th style="border:1px solid #cbd5e1;background:#ecfdf5;color:#065f46;padding:8px 10px;text-align:left;font-size:12px;">${escapeHtml(h)}</th>`).join('');
      const body = exportRows().map((row, i) => `<tr>${row.map((cell) => `<td style="border:1px solid #e2e8f0;padding:7px 10px;font-size:12px;${i % 2 ? 'background:#f8fafc;' : ''}">${escapeHtml(cell)}</td>`).join('')}</tr>`).join('');
      const title = isBn ? `চেক বই ও ডেবিট কার্ড — ${currentUser?.outletName || 'আউটলেট'}` : `Cheque Books & Debit Cards — ${currentUser?.outletName || 'Outlet'}`;
      return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${escapeHtml(title)}</title></head><body style="font-family:Arial,Helvetica,sans-serif;color:#0f172a;${forPrint ? 'margin:28px;' : ''}"><h2 style="margin:0 0 4px;color:#065f46;">${escapeHtml(title)}</h2><p style="margin:0 0 14px;font-size:12px;color:#64748b;">${isBn ? `তৈরি: ${todayStr} • মোট রেকর্ড: ${exportEntries.length}` : `Generated: ${todayStr} • Total records: ${exportEntries.length}`}</p><table style="border-collapse:collapse;width:100%;"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></body></html>`;
    };
    if (format === 'csv') {
      const csvContent = generateChequeCardCSVContent(exportEntries, {
        outletName: currentUser?.outletName || '',
        outletCode: (currentUser as any)?.outletCode || '',
        outletLocation: currentUser?.outletLocation,
        officerName: currentUser?.fullName || '',
        officerId: currentUser?.employeeId || '',
        officerPhone: currentUser?.phone || '',
        reportTitle: isBn ? 'ব্র্যাক ব্যাংক পিএলসি - চেক বই ও ডেবিট কার্ড রেজিস্ট্রি রিপোর্ট' : 'BRAC BANK PLC - CHEQUE BOOK & DEBIT CARD REGISTRY REPORT',
        filterScopeName: exportScope === 'ALL' ? (isBn ? 'সকল রেকর্ড' : 'All Records') : getFilterScopeName()
      });
      downloadCSVFile(csvContent, `${base}.csv`);
    } else if (format === 'excel') {
      downloadBlob('\ufeff' + buildTableHtml(), 'application/vnd.ms-excel;charset=utf-8;', `${base}.xls`);
    } else if (format === 'word') {
      downloadBlob('\ufeff' + buildTableHtml(), 'application/msword;charset=utf-8;', `${base}.doc`);
    } else if (format === 'txt') {
      const text = [
        isBn ? `চেক বই ও ডেবিট কার্ড — ${currentUser?.outletName || 'আউটলেট'}` : `Cheque Books & Debit Cards — ${currentUser?.outletName || 'Outlet'}`,
        isBn ? `তৈরি: ${todayStr} | মোট রেকর্ড: ${exportEntries.length}` : `Generated: ${todayStr} | Total records: ${exportEntries.length}`,
        '='.repeat(72),
        ...exportRows().map((row) => EXPORT_HEADERS.map((h, i) => `${h}: ${row[i] || '-'}`).join('\n')).join(`\n${'-'.repeat(72)}\n`)
      ].join('\n');
      downloadBlob(text, 'text/plain;charset=utf-8;', `${base}.txt`);
    } else if (format === 'json') {
      const safe = exportEntries.map((e) => {
        const { ...rest } = e as any;
        delete rest.cardNumber; delete rest.ccv;
        return rest;
      });
      downloadBlob(JSON.stringify(safe, null, 2), 'application/json;charset=utf-8;', `${base}.json`);
    } else if (format === 'pdf') {
      const win = window.open('', '_blank');
      if (!win) {
        setToast({ message: isBn ? 'PDF খুলতে ব্রাউজারের পপআপ অনুমতি দিন।' : 'Please allow popups to open the PDF view.', type: 'error' });
        return;
      }
      win.document.write(buildTableHtml(true) + '<script>window.onload=function(){setTimeout(function(){window.print();},250);};</' + 'script>');
      win.document.close();
    }
    setToast({
      message: isBn ? `ডাউনলোড সম্পন্ন! মোট ${exportEntries.length}টি রেকর্ড।` : `Download complete! ${exportEntries.length} record(s).`,
      type: 'success'
    });
    closeExportPopup();
  };

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
    setToast({ message: isBn ? `ক্লিপবোর্ডে কপি হয়েছে: ${text}` : `Copied to clipboard: ${text}`, type: 'info' });
  };

   const handleConfirmDelivery = (id: string) => {
    const entry = chequeCardEntries.find((item) => item.id === id);

    if (!entry) {
      setToast({ message: isBn ? 'অ্যাকাউন্ট এন্ট্রি পাওয়া যায়নি!' : 'Account entry not found!', type: 'error' });
      return;
    }

    // Debit Card validation
    if (entry.type === 'CARD') {
      if (!/^\d{16}$/.test(deliveryCardNumber)) {
        setToast({
          message: isBn ? 'কার্ড নম্বরে ঠিক 16টি সংখ্যা থাকতে হবে!' : 'Card Number must contain exactly 16 digits!',
          type: 'error'
        });
        return;
      }

            // CCV is optional. If typed, it must be 3 or 4 digits. CCV is never saved.
      if (deliveryCvv && !/^\d{3}$/.test(deliveryCvv)) {
                setToast({
          message: isBn ? 'CCV ঠিক 3 সংখ্যার হতে হবে (অথবা খালি রাখুন)!' : 'CCV must be exactly 3 digits (or leave it empty)!',
          type: 'error'
        });
        return;
      }

      // One single save: status + delivery date + card number together
      updateChequeCardStatus(
        id,
        'DELIVERED_TO_CUSTOMER',
        customDeliveryDate || todayStr,
        undefined,
        undefined,
                { cardNumber: deliveryCardNumber, cardLast4: deliveryCardNumber.slice(-4), ccv: deliveryCvv || '' }
      );
    } else {
      updateChequeCardStatus(
        id,
        'DELIVERED_TO_CUSTOMER',
        customDeliveryDate || todayStr
      );
    }

    setDeliveryCardNumber('');
    setDeliveryCvv('');
    closeDeliveryPopup();

    setToast({
      message: isBn ? 'ডেলিভারির তারিখসহ ডেলিভার্ড হিসেবে চিহ্নিত করা হয়েছে!' : 'Marked as Delivered with delivery date recorded!',
      type: 'success'
    });
  };

  // Revert Delivered item back to Pending (allows fixing accidental deliveries)
  const handleRevertToPending = (entry: ChequeCardEntry) => {
    updateChequeCardStatus(entry.id, 'RECEIVED');
    setToast({
      message: isBn ? `${entry.type === 'CHEQUE' ? 'চেক বই' : 'ডেবিট কার্ড'} (${entry.accountNumber}) আবার ভল্টে পেন্ডিং অবস্থায় ফেরত নেওয়া হয়েছে!` : `Reverted ${entry.type === 'CHEQUE' ? 'Cheque Book' : 'Debit Card'} (${entry.accountNumber}) back to Pending in Vault!`,
      type: 'success'
    });
  };

  // Confirm Physical Destruction of Expired Asset (90+ Days SOP)
  const handleConfirmDestruction = (destructionDate: string, reason: string) => {
    if (!destroyPromptEntry) return;
    updateChequeCardStatus(
      destroyPromptEntry.id,
      'DESTROYED_EXPIRED',
      undefined,
      destroyPromptEntry.notes,
      {
        destroyedAt: destructionDate || todayStr,
        destructionReason: reason
      }
    );
    setToast({
      message: isBn ? `ধ্বংস হিসেবে চিহ্নিত করা হয়েছে: ${destroyPromptEntry.accountNumber}, তারিখ ${destructionDate || todayStr}` : `Asset marked as Destroyed: ${destroyPromptEntry.accountNumber} on ${destructionDate || todayStr}`,
      type: 'success'
    });
    setDestroyPromptEntry(null);
  };

  const handleConfirmDelete = () => {
    if (!deletingEntry || isDeletePopupClosing || deletingRowId) return;
    const deleted = deletingEntry;
    const finishDelete = () => {
      deleteChequeCardEntry(deleted.id);
      setDeletingEntry(null);
      setIsDeletePopupClosing(false);
      setDeletingRowId(null);
      setUndoEntry(deleted);
      setUndoSeconds(10);
      if (undoTimerRef.current) window.clearTimeout(undoTimerRef.current);
      undoTimerRef.current = window.setTimeout(() => setUndoEntry(null), 10000);
    };
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      finishDelete();
      return;
    }
    // Popup closes first, then the row itself slides/fades/collapses away,
    // and only then is the record removed and the Undo bar shown.
    setIsDeletePopupClosing(true);
    window.setTimeout(() => {
      setDeletingEntry(null);
      setIsDeletePopupClosing(false);
      setDeletingRowId(deleted.id);
      window.setTimeout(finishDelete, 920);
    }, 210);
  };

  const handleUndoDelete = () => {
    if (!undoEntry) return;
    const entry = undoEntry;
    setUndoEntry(null);
    if (undoTimerRef.current) window.clearTimeout(undoTimerRef.current);
    restoreChequeCardEntry(entry);
    setToast({ message: isBn ? 'রেকর্ডটি ফিরিয়ে আনা হয়েছে।' : 'Record restored.', type: 'success' });
  };

  const dismissUndo = () => {
    setUndoEntry(null);
    if (undoTimerRef.current) window.clearTimeout(undoTimerRef.current);
  };

  const handlePrintSlip = () => {
    window.print();
  };

  // Helper to get human-readable filter name
  const getFilterScopeName = () => {
    switch (activeFilter) {
      case 'ALL': return isBn ? 'সকল রেকর্ড (মাস্টার ডাটা)' : 'All Records (Master Vault)';
      case 'PENDING_ALL': return isBn ? 'সকল পেন্ডিং আইটেম (ইন-ভল্ট)' : 'All Pending Items (In-Vault)';
      case 'PENDING_CHEQUE': return isBn ? 'পেন্ডিং চেক বই সমূহ' : 'Pending Cheque Books';
      case 'PENDING_CARD': return isBn ? 'পেন্ডিং ডেবিট কার্ড সমূহ' : 'Pending Debit Cards';
      case 'VALIDITY_CROSS': return isBn ? '৯০+ দিন মেয়াদোত্তীর্ণ সতর্কবার্তা' : '90+ Days Validity Overdue Alert';
      case 'DESTROY_READY': return isBn ? 'ধ্বংসের জন্য প্রস্তুত (৯০+ দিন পেন্ডিং)' : 'Destroy-ready (90+ days pending)';
      case 'DESTROYED': return isBn ? 'ধ্বংসকৃত / মেয়াদোত্তীর্ণ আইটেম' : 'Destroyed / SOP Expired Items';
      case 'DESTROYED_DATE': return isBn ? `ধ্বংস তারিখ: ${destroyedFilterDate}` : `Destroyed on Date: ${destroyedFilterDate}`;
      case 'CHEQUE': return isBn ? 'সকল চেক বই রেজিস্ট্রি' : 'All Cheque Books Registry';
      case 'CARD': return isBn ? 'সকল ডেবিট কার্ড রেজিস্ট্রি' : 'All Debit Cards Registry';
      case 'INTAKE_DATE': return isBn ? `গ্রহণ তারিখ: ${intakeFilterDate}` : `Intake Received Date: ${intakeFilterDate}`;
      case 'DELIVERED_ALL': return isBn ? 'সকল বিতরণকৃত আইটেম' : 'All Delivered Items';
      case 'DELIVERED_DATE': return isBn ? `বিতরণ তারিখ: ${deliveredFilterDate}` : `Delivered on Date: ${deliveredFilterDate}`;
      case 'DELIVERED_CHEQUE': return isBn ? 'বিতরণকৃত চেক বই সমূহ' : 'Delivered Cheque Books';
      case 'DELIVERED_CARD': return isBn ? 'বিতরণকৃত ডেবিট কার্ড সমূহ' : 'Delivered Debit Cards';
      default: return isBn ? 'ফিল্টার করা রেকর্ড' : 'Filtered Records';
    }
  };


  // Helper calendar renderer
    const renderCalendarPicker = (
    currentSelectedDate: string,
    viewDate: Date,
    setViewDate: (d: Date) => void,
    onSelectDate: (dStr: string) => void,
    onClose: () => void
  ) => {
    const year = viewDate.getFullYear();
    const month = viewDate.getMonth();
    const monthNames = isBn
      ? ['জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন',
         'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর']
      : ['January', 'February', 'March', 'April', 'May', 'June',
         'July', 'August', 'September', 'October', 'November', 'December'];
    const yearOptions = Array.from({ length: 20 }, (_, i) => 2020 + i);

    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const firstDayOfWeek = new Date(year, month, 1).getDay();
    const daysArray = Array.from({ length: daysInMonth }, (_, i) => i + 1);
    const blanksArray = Array.from({ length: firstDayOfWeek }, (_, i) => i);

    const isSelected = (day: number) => {
      if (!currentSelectedDate) return false;
      const [selY, selM, selD] = currentSelectedDate.split('-').map(Number);
      return selY === year && selM === month + 1 && selD === day;
    };

    const isCurrentDay = (day: number) => {
      const t = new Date();
      return t.getFullYear() === year && t.getMonth() === month && t.getDate() === day;
    };

    return (
           <div
        onClick={(e) => e.stopPropagation()}
        className={`absolute right-0 top-full mt-2 z-50 w-[260px] rounded-2xl border p-3 shadow-xl animate-in fade-in zoom-in-95 duration-150 ${
          isDark ? 'bg-[#0F3330] border-slate-700 text-white' : 'bg-white border-slate-200 text-slate-900'
        }`}
      >
        {/* Month & Year Selection */}
        <div className="flex items-center justify-between mb-2">
          <button
            type="button"
            onClick={() => setViewDate(new Date(year, month - 1, 1))}
            className="p-1 rounded-lg hover:bg-teal-500/10 text-slate-500 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-1">
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setCalendarMonthDropdownOpen((v) => !v);
                  setCalendarYearDropdownOpen(false);
                }}
                className={`text-xs font-bold py-1 px-2 rounded-md border cursor-pointer flex items-center gap-1 ${
                  isDark ? 'bg-[#0B2422] border-slate-700 text-white' : 'bg-[#F4FAF8] border-slate-200 text-slate-900'
                }`}
              >
                {monthNames[month]}
                <span className="text-[9px] opacity-60">▼</span>
              </button>
              {calendarMonthDropdownOpen && (
                <div
                  className={`absolute left-0 top-full mt-1 z-50 max-h-40 overflow-y-auto rounded-lg border shadow-xl w-28 ${
                    isDark ? 'bg-[#14403C] border-slate-700' : 'bg-white border-slate-200'
                  }`}
                >
                  {monthNames.map((mName, idx) => (
                    <button
                      key={mName}
                      type="button"
                      onClick={() => {
                        setViewDate(new Date(year, idx, 1));
                        setCalendarMonthDropdownOpen(false);
                      }}
                      className={`w-full text-left text-xs font-semibold px-3 py-1.5 cursor-pointer ${
                        idx === month
                          ? 'bg-[#0F766E] text-white'
                          : isDark
                          ? 'text-slate-200 hover:bg-slate-800'
                          : 'text-slate-800 hover:bg-slate-100'
                      }`}
                    >
                      {mName}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setCalendarYearDropdownOpen((v) => !v);
                  setCalendarMonthDropdownOpen(false);
                }}
                className={`text-xs font-bold py-1 px-2 rounded-md border cursor-pointer font-mono flex items-center gap-1 ${
                  isDark ? 'bg-[#0B2422] border-slate-700 text-white' : 'bg-[#F4FAF8] border-slate-200 text-slate-900'
                }`}
              >
                {year}
                <span className="text-[9px] opacity-60">▼</span>
              </button>
              {calendarYearDropdownOpen && (
                <div
                  className={`absolute left-0 top-full mt-1 z-50 max-h-40 overflow-y-auto rounded-lg border shadow-xl w-16 ${
                    isDark ? 'bg-[#14403C] border-slate-700' : 'bg-white border-slate-200'
                  }`}
                >
                  {yearOptions.map((y) => (
                    <button
                      key={y}
                      type="button"
                      onClick={() => {
                        setViewDate(new Date(y, month, 1));
                        setCalendarYearDropdownOpen(false);
                      }}
                      className={`w-full text-left text-xs font-semibold px-3 py-1.5 cursor-pointer font-mono ${
                        y === year
                          ? 'bg-[#0F766E] text-white'
                          : isDark
                          ? 'text-slate-200 hover:bg-slate-800'
                          : 'text-slate-800 hover:bg-slate-100'
                      }`}
                    >
                      {y}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setViewDate(new Date(year, month + 1, 1))}
            className="p-1 rounded-lg hover:bg-teal-500/10 text-slate-500 cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* Days Header */}
        <div className="grid grid-cols-7 gap-0.5 text-center mb-1">
          {(isBn ? ['রবি', 'সোম', 'মঙ্গল', 'বুধ', 'বৃহস্পতি', 'শুক্র', 'শনি'] : ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']).map((d, i) => (
            <div
              key={d}
              className={`text-[9px] font-bold ${
                i === 5 || i === 6 ? 'text-rose-500' : 'text-slate-400 dark:text-slate-500'
              }`}
            >
              {d}
            </div>
          ))}
        </div>

        {/* Days Grid */}
        <div className="grid grid-cols-7 gap-0.5 text-center">
          {blanksArray.map((_, i) => (
            <div key={`blank-${i}`} className="h-7 w-7" />
          ))}

          {daysArray.map((day) => {
            const selected = isSelected(day);
            const current = isCurrentDay(day);
            const dow = new Date(year, month, day).getDay();
            const isWeekend = dow === 5 || dow === 6;

            return (
              <button
                key={day}
                type="button"
                onClick={() => {
                  const mStr = String(month + 1).padStart(2, '0');
                  const dStr = String(day).padStart(2, '0');
                  onSelectDate(`${year}-${mStr}-${dStr}`);
                  onClose();
                }}
                className={`h-7 w-7 rounded-lg text-[11px] font-semibold flex items-center justify-center transition-all cursor-pointer ${
                  selected
                    ? 'bg-[#0F766E] text-white'
                    : current
                    ? 'border border-teal-500 text-teal-500'
                    : isWeekend
                    ? 'text-rose-500 hover:bg-rose-500/10'
                    : isDark
                    ? 'text-slate-200 hover:bg-teal-500/10'
                    : 'text-slate-800 hover:bg-teal-500/10'
                }`}
              >
                {day}
              </button>
            );
          })}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            onClick={() => {
              onSelectDate(todayStr);
              setViewDate(new Date());
              onClose();
            }}
            className="text-[11px] font-semibold text-teal-500 cursor-pointer"
          >
            {isBn ? 'আজ' : 'Today'}
          </button>
          <button
            type="button"
            onClick={() => onClose()}
            className="text-[11px] font-semibold text-slate-400 hover:text-slate-600 cursor-pointer"
          >
            {isBn ? 'বন্ধ করুন' : 'Close'}
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="cheque-card-section space-y-4 animate-in fade-in duration-200">
      {/* Sticky Top Section (Station Asset Vault down through Search Bar - Exactly as in user image) */}
      <div data-font-area="cheque-cards-header"
        className={`sticky top-0 z-40 pt-1 pb-3 space-y-3.5 no-print transition-all backdrop-blur-md border-b ${
          isDark
            ? 'bg-[#0B2422]/98 border-slate-800/80 shadow-xs'
            : 'bg-[#F4FAF8]/98 border-slate-200/80 shadow-2xs'
        }`}
      >
        {/* Top Banner & Action Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-teal-500/10 text-teal-600 dark:text-teal-400 border border-teal-500/20">
                {isBn ? 'স্টেশন সম্পদ ভল্ট' : 'Station Asset Vault'}
              </span>
              <span className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                • {currentUser?.outletName || 'Motijheel Commercial SME Outlet'}
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight mt-1 text-slate-900 dark:text-white">
              {isBn ? 'চেক বই ও ডেবিট কার্ড রেজিস্ট্রি' : 'Cheque Book & Debit Card Registry'}
            </h1>
            <p className={`text-xs mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              {isBn
                ? 'আউটলেটে আগত সকল চেক বই এবং ডেবিট কার্ডের লাইভ রেকর্ড ও বিতরণ ট্র্যাকার'
                : 'Complete repository & daily intake log for all dispatched cheque books & debit cards.'}
            </p>
          </div>

                   {/* Action Buttons */}
          <div className="flex items-center gap-2.5 flex-wrap">
            <button
              type="button"
              id="sms-generate-btn"
              onClick={handleGenerateSms}
              title={isBn ? 'পেন্ডিং চেক ও কার্ডের SMS রিপোর্ট তৈরি করুন' : 'Generate SMS report of pending cheques & cards'}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-2xl text-xs font-bold border transition-all cursor-pointer ${
                isDark
                  ? 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-200'
                  : 'bg-white hover:bg-[#F4FAF8] border-slate-200/90 text-slate-700'
              }`}
            >
              <MessageSquareText className="w-3.5 h-3.5 text-teal-500" />
              <span>{isBn ? 'SMS তৈরি করুন' : 'SMS Generate'}</span>
            </button>

            {/* Export Button */}
            <button
              id="export-btn"
              type="button"
              onClick={() => { setIsExportPopupClosing(false); setIsExportPopupOpen(true); }}
              title={isBn ? 'তারিখ ও ফিল্টার বেছে সব ফরম্যাটে ডাউনলোড করুন' : 'Download in any format with date & filters'}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-2xl text-xs font-bold border transition-all cursor-pointer hover:-translate-y-px active:scale-[0.98] ${
                isDark
                  ? 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-200'
                  : 'bg-white hover:bg-[#F4FAF8] border-slate-200/90 text-slate-700 shadow-2xs'
              }`}
            >
              <Download className="w-3.5 h-3.5 text-teal-500" />
              <span>{isBn ? 'এক্সপোর্ট' : 'Export'}</span>
              <ChevronDown className="w-3.5 h-3.5 opacity-60" />
            </button>


            {/* Entry Modals */}
            <button
              id="open-cheque-entry-modal-btn"
              onClick={() => openAddEntryModal('CHEQUE')}
              className="flex items-center gap-1.5 px-4 py-2 rounded-2xl text-xs font-bold bg-gradient-to-r from-[#0B3B39] to-[#0F766E] hover:from-[#0E4A45] hover:to-[#0D9488] text-white shadow-md shadow-teal-700/25 transition-all cursor-pointer hover:-translate-y-px active:scale-[0.98]"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>{isBn ? '+ চেক এন্ট্রি' : '+ Cheque Entry'}</span>
            </button>

            <button
              id="open-card-entry-modal-btn"
              onClick={() => openAddEntryModal('CARD')}
              className="flex items-center gap-1.5 px-4 py-2 rounded-2xl text-xs font-bold bg-gradient-to-r from-[#312E81] to-[#6D28D9] hover:from-[#3730A3] hover:to-[#7C3AED] text-white shadow-md shadow-indigo-600/25 transition-all cursor-pointer hover:-translate-y-px active:scale-[0.98]"
            >
              <CreditCard className="w-3.5 h-3.5" />
              <span>{isBn ? '+ কার্ড এন্ট্রি' : '+ Card Entry'}</span>
            </button>
          </div>
        </div>

        {/* Metric Highlights (5 Interactive Analysis Cards including Validity Cross Section) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3" role="region" aria-label={isBn ? 'চেক ও ডেবিট কার্ডের পরিসংখ্যান সামারি' : 'Cheque and Debit Card statistics summary'}>
          {/* Metric 1: Cheque Books */}
          <div
            id="metric-card-cheque"
            role="button"
            tabIndex={0}
            aria-label={isBn ? `মোট ${totalCheques}টি চেক বই, ভল্টে ${pendingCheques}টি পেন্ডিং, ${deliveredCheques}টি ডেলিভার্ড। চেক ফিল্টার করতে ক্লিক করুন।` : `${totalCheques} Cheque Books total, ${pendingCheques} pending in vault, ${deliveredCheques} delivered. Click to filter cheques.`}
            onClick={() => setActiveFilter('CHEQUE')}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') setActiveFilter('CHEQUE'); }}
            className={`p-3.5 rounded-3xl border transition-all duration-300 hover:scale-[1.02] hover:-translate-y-0.5 hover:shadow-lg hover:z-10 motion-reduce:transition-none motion-reduce:hover:scale-100 motion-reduce:hover:translate-y-0 cursor-pointer relative ${
              activeFilter === 'CHEQUE' || activeFilter === 'PENDING_CHEQUE' || activeFilter === 'DELIVERED_CHEQUE'
                ? 'border-teal-500 ring-2 ring-teal-500/20'
                : isDark
                ? 'bg-[#0F3330] border-slate-800/80 hover:border-slate-700'
                : 'bg-white border-slate-200/70 hover:border-slate-300 shadow-xs'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className={`text-xs font-bold ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                {isBn ? 'চেক বই' : 'Cheque Books'}
              </span>
              <div className="w-7 h-7 rounded-xl bg-teal-500/10 text-teal-500 flex items-center justify-center" aria-hidden="true">
                <BookOpen className="w-3.5 h-3.5" />
              </div>
            </div>
            <div className="flex items-baseline justify-between mt-1.5">
              <div className="text-xl font-black tracking-tight text-teal-600 dark:text-teal-400">
                {totalCheques}
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  aria-label={isBn ? `${pendingCheques}টি পেন্ডিং চেক ফিল্টার করুন` : `Filter ${pendingCheques} pending cheques`}
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveFilter('PENDING_CHEQUE');
                  }}
                  className={`px-1.5 py-0.5 rounded text-[9px] font-extrabold cursor-pointer ${
                    activeFilter === 'PENDING_CHEQUE'
                      ? 'bg-amber-600 text-white'
                      : 'bg-amber-500/10 text-amber-700 dark:text-amber-300'
                  }`}
                >
                  {isBn ? 'পেন্ডিং:' : 'P:'} {pendingCheques}
                </button>
                <button
                  type="button"
                  aria-label={isBn ? `${deliveredCheques}টি ডেলিভার্ড চেক ফিল্টার করুন` : `Filter ${deliveredCheques} delivered cheques`}
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveFilter('DELIVERED_CHEQUE');
                  }}
                  className={`px-1.5 py-0.5 rounded text-[9px] font-extrabold cursor-pointer ${
                    activeFilter === 'DELIVERED_CHEQUE'
                      ? 'bg-[#0F766E] text-white'
                      : 'bg-teal-500/15 text-teal-800 dark:text-teal-300'
                  }`}
                >
                  {isBn ? 'ডেলিভার্ড:' : 'D:'} {deliveredCheques}
                </button>
              </div>
            </div>
            <div className={`text-[10px] font-semibold mt-1.5 truncate ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
              {totalLeavesReceived} {isBn ? 'টি চেকের পাতা স্টকে আছে' : 'cheque leaves in stock'}
            </div>
            <span aria-hidden="true" className="pointer-events-none absolute inset-x-5 bottom-0 h-1 rounded-full bg-teal-400/50" />
          </div>

          {/* Metric 2: Debit Cards */}
          <div
            id="metric-card-card"
            role="button"
            tabIndex={0}
            aria-label={isBn ? `মোট ${totalCards}টি ডেবিট কার্ড, ভল্টে ${pendingCards}টি পেন্ডিং, ${deliveredCards}টি ডেলিভার্ড। ডেবিট কার্ড ফিল্টার করতে ক্লিক করুন।` : `${totalCards} Debit Cards total, ${pendingCards} pending in vault, ${deliveredCards} delivered. Click to filter debit cards.`}
            onClick={() => setActiveFilter('CARD')}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') setActiveFilter('CARD'); }}
            className={`p-3.5 rounded-3xl border transition-all duration-300 hover:scale-[1.02] hover:-translate-y-0.5 hover:shadow-lg hover:z-10 motion-reduce:transition-none motion-reduce:hover:scale-100 motion-reduce:hover:translate-y-0 cursor-pointer relative ${
              activeFilter === 'CARD' || activeFilter === 'PENDING_CARD' || activeFilter === 'DELIVERED_CARD'
                ? 'border-teal-500 ring-2 ring-teal-500/20'
                : isDark
                ? 'bg-[#0F3330] border-slate-800/80 hover:border-slate-700'
                : 'bg-white border-slate-200/70 hover:border-slate-300 shadow-xs'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className={`text-xs font-bold ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                {isBn ? 'ডেবিট কার্ড' : 'Debit Cards'}
              </span>
              <div className="w-7 h-7 rounded-xl bg-teal-500/10 text-teal-500 flex items-center justify-center" aria-hidden="true">
                <CreditCard className="w-3.5 h-3.5" />
              </div>
            </div>
            <div className="flex items-baseline justify-between mt-1.5">
              <div className="text-xl font-black tracking-tight text-teal-600 dark:text-teal-400">
                {totalCards}
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  aria-label={isBn ? `${pendingCards}টি পেন্ডিং কার্ড ফিল্টার করুন` : `Filter ${pendingCards} pending cards`}
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveFilter('PENDING_CARD');
                  }}
                  className={`px-1.5 py-0.5 rounded text-[9px] font-extrabold cursor-pointer ${
                    activeFilter === 'PENDING_CARD'
                      ? 'bg-amber-600 text-white'
                      : 'bg-amber-500/10 text-amber-700 dark:text-amber-300'
                  }`}
                >
                  {isBn ? 'পেন্ডিং:' : 'P:'} {pendingCards}
                </button>
                <button
                  type="button"
                  aria-label={isBn ? `${deliveredCards}টি ডেলিভার্ড কার্ড ফিল্টার করুন` : `Filter ${deliveredCards} delivered cards`}
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveFilter('DELIVERED_CARD');
                  }}
                  className={`px-1.5 py-0.5 rounded text-[9px] font-extrabold cursor-pointer ${
                    activeFilter === 'DELIVERED_CARD'
                      ? 'bg-[#0F766E] text-white'
                      : 'bg-teal-500/15 text-teal-800 dark:text-teal-300'
                  }`}
                >
                  {isBn ? 'ডেলিভার্ড:' : 'D:'} {deliveredCards}
                </button>
              </div>
            </div>
            <div className={`text-[10px] font-semibold mt-1.5 truncate ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
              {isBn ? 'সক্রিয় কার্ড চালান' : 'Active card consignments'}
            </div>
            <span aria-hidden="true" className="pointer-events-none absolute inset-x-5 bottom-0 h-1 rounded-full bg-indigo-400/50" />
          </div>

          {/* Metric 3: Intake Analysis by Specific Date */}
          <div
            id="metric-card-intake"
            ref={intakePickerRef}
            role="button"
            tabIndex={0}
            aria-label={isBn ? `${intakeFilterDate} তারিখে ${intakeCountOnDate}টি আইটেম গ্রহণ করা হয়েছে। গ্রহণের রেকর্ড দেখতে ক্লিক করুন।` : `${intakeCountOnDate} assets received on intake date ${intakeFilterDate}. Click to view intake records.`}
            onClick={() => setActiveFilter('INTAKE_DATE')}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') setActiveFilter('INTAKE_DATE'); }}
            className={`p-3.5 rounded-3xl border transition-all duration-300 hover:scale-[1.02] hover:-translate-y-0.5 hover:shadow-lg hover:z-10 motion-reduce:transition-none motion-reduce:hover:scale-100 motion-reduce:hover:translate-y-0 cursor-pointer relative ${
              activeFilter === 'INTAKE_DATE'
                ? 'border-teal-500 ring-2 ring-teal-500/20'
                : isDark
                ? 'bg-[#0F3330] border-slate-800/80 hover:border-slate-700'
                : 'bg-white border-slate-200/70 hover:border-slate-300 shadow-xs'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className={`text-xs font-bold ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                {isBn ? 'গ্রহণের তারিখ' : 'Intake Date'}
              </span>

              <button
                type="button"
                aria-label={isBn ? `গ্রহণের তারিখ নির্বাচন করুন, বর্তমানে ${intakeFilterDate}` : `Select intake date, currently ${intakeFilterDate}`}
                onClick={(e) => {
                  e.stopPropagation();
                  setIsIntakePickerOpen(!isIntakePickerOpen);
                  setIsDeliveredPickerOpen(false);
                }}
                className="px-1.5 py-0.5 rounded-lg text-[9px] font-mono font-bold bg-teal-500/15 text-teal-800 dark:text-teal-300 hover:bg-teal-500/25 border border-teal-500/30 flex items-center gap-1 cursor-pointer transition-colors"
              >
                <Calendar className="w-2.5 h-2.5" aria-hidden="true" />
                <span>{intakeFilterDate === todayStr ? (isBn ? 'আজ' : 'Today') : intakeFilterDate.slice(5)}</span>
              </button>
            </div>

            <div className="flex items-baseline justify-between mt-1.5">
              <div className="text-xl font-black tracking-tight text-teal-600 dark:text-teal-400">
                {intakeCountOnDate}
              </div>
              <div className="flex items-center gap-1 text-[9px] font-bold text-slate-500 dark:text-slate-400">
                <span className="text-teal-600 dark:text-teal-400">{intakeChequesOnDate} {isBn ? 'চেক' : 'Chq'}</span>
                <span>•</span>
                <span className="text-teal-600 dark:text-teal-400">{intakeCardsOnDate} {isBn ? 'কার্ড' : 'Crd'}</span>
              </div>
            </div>

            <div className={`text-[10px] font-semibold mt-1.5 truncate ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
              {isBn ? 'গ্রহণ করা হয়েছে' : 'Received on'} <span className="font-mono">{intakeFilterDate}</span>
            </div>

            {isIntakePickerOpen &&
              renderCalendarPicker(
                intakeFilterDate,
                intakeViewDate,
                setIntakeViewDate,
                (dateStr) => {
                  setIntakeFilterDate(dateStr);
                  setActiveFilter('INTAKE_DATE');
                  setToast({ message: isBn ? `${dateStr} তারিখে গ্রহণ করা চালান দেখানো হচ্ছে` : `Showing intake consignments for: ${dateStr}`, type: 'info' });
                },
                () => setIsIntakePickerOpen(false)
              )}
            <span aria-hidden="true" className="pointer-events-none absolute inset-x-5 bottom-0 h-1 rounded-full bg-sky-400/50" />
          </div>

          {/* Metric 4: Delivered Assets */}
          <div
            id="metric-card-delivered"
            ref={deliveredPickerRef}
            role="button"
            tabIndex={0}
            aria-label={isBn ? `${activeFilter === 'DELIVERED_DATE' ? deliveredCountOnDate : totalDelivered}টি ডেলিভার্ড আইটেম, ভল্টে ${totalPending}টি পেন্ডিং। ডেলিভার্ড আইটেম দেখতে ক্লিক করুন।` : `${activeFilter === 'DELIVERED_DATE' ? deliveredCountOnDate : totalDelivered} delivered assets, ${totalPending} pending in vault. Click to view delivered assets.`}
            onClick={() => setActiveFilter('DELIVERED_ALL')}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') setActiveFilter('DELIVERED_ALL'); }}
            className={`p-3.5 rounded-3xl border transition-all duration-300 hover:scale-[1.02] hover:-translate-y-0.5 hover:shadow-lg hover:z-10 motion-reduce:transition-none motion-reduce:hover:scale-100 motion-reduce:hover:translate-y-0 cursor-pointer relative ${
              activeFilter === 'DELIVERED_ALL' || activeFilter === 'DELIVERED_DATE'
                ? 'border-teal-500 ring-2 ring-teal-500/20'
                : isDark
                ? 'bg-[#0F3330] border-slate-800/80 hover:border-slate-700'
                : 'bg-white border-slate-200/70 hover:border-slate-300 shadow-xs'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className={`text-xs font-bold ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                {isBn ? 'ডেলিভার্ড' : 'Delivered'}
              </span>

              <button
                type="button"
                aria-label={isBn ? `ডেলিভারির তারিখ নির্বাচন করুন, বর্তমানে ${deliveredFilterDate}` : `Select delivery date, currently ${deliveredFilterDate}`}
                onClick={(e) => {
                  e.stopPropagation();
                  setIsDeliveredPickerOpen(!isDeliveredPickerOpen);
                  setIsIntakePickerOpen(false);
                }}
                className="px-1.5 py-0.5 rounded-lg text-[9px] font-mono font-bold bg-teal-500/15 text-teal-800 dark:text-teal-300 hover:bg-teal-500/25 border border-teal-500/30 flex items-center gap-1 cursor-pointer transition-colors"
              >
                <CalendarCheck className="w-2.5 h-2.5" aria-hidden="true" />
                <span>{deliveredFilterDate === todayStr ? (isBn ? 'আজ' : 'Today') : deliveredFilterDate.slice(5)}</span>
              </button>
            </div>

            <div className="flex items-baseline justify-between mt-1.5">
              <div className="text-xl font-black tracking-tight text-teal-600 dark:text-teal-400">
                {activeFilter === 'DELIVERED_DATE' ? deliveredCountOnDate : totalDelivered}
              </div>

              <span className="text-[9px] font-extrabold text-teal-700 dark:text-teal-300 bg-teal-500/10 px-1.5 py-0.5 rounded">
                {totalPending} {isBn ? 'টি ভল্টে আছে' : 'In Vault'}
              </span>
            </div>

            <div className={`text-[10px] font-semibold mt-1.5 truncate ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
              {isBn ? 'গ্রাহকের কাছে হস্তান্তর করা হয়েছে' : 'Handed over to client'}
            </div>
                        {activeFilter === 'DELIVERED_DATE' && (
              <div className="grid grid-cols-2 gap-2 mt-2 pt-2 border-t border-teal-500/20">
                <div className="rounded-lg bg-teal-500/10 px-2 py-1.5">
                  <p className="text-[9px] font-bold text-teal-700 dark:text-teal-300">
                    {isBn ? 'চেক বই' : 'Cheque Books'}
                  </p>
                  <p className="text-sm font-black text-teal-700 dark:text-teal-300">
                    {deliveredChequesOnDate}
                  </p>
                </div>
                <div className="rounded-lg bg-teal-500/10 px-2 py-1.5">
                  <p className="text-[9px] font-bold text-teal-700 dark:text-teal-300">
                    {isBn ? 'ডেবিট কার্ড' : 'Debit Cards'}
                  </p>
                  <p className="text-sm font-black text-teal-700 dark:text-teal-300">
                    {deliveredCardsOnDate}
                  </p>
                </div>
              </div>
            )}

            {isDeliveredPickerOpen &&
              renderCalendarPicker(
                deliveredFilterDate,
                deliveredViewDate,
                setDeliveredViewDate,
                (dateStr) => {
                  setDeliveredFilterDate(dateStr);
                  setActiveFilter('DELIVERED_DATE');
                  setToast({ message: isBn ? `${dateStr} তারিখে ডেলিভারি দেওয়া আইটেম দেখানো হচ্ছে` : `Showing assets delivered on: ${dateStr}`, type: 'info' });
                },
                () => setIsDeliveredPickerOpen(false)
              )}
            <span aria-hidden="true" className="pointer-events-none absolute inset-x-5 bottom-0 h-1 rounded-full bg-emerald-400/50" />
          </div>

          {/* Metric 5: Validity Cross (90+ Days Pending & Destruction Tracker) - User Request */}
          <div
            id="metric-card-validity-cross"
            ref={destroyedPickerRef}
            role="button"
            tabIndex={0}
            aria-label={isBn ? `90 দিনের বেশি মেয়াদ পার হওয়া ${validityCrossCount}টি আইটেম। তালিকা দেখতে ক্লিক করুন।` : `${validityCrossCount} validity crossed items over 90 days. Click to review validity cross list.`}
            onClick={() => setActiveFilter('VALIDITY_CROSS')}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') setActiveFilter('VALIDITY_CROSS'); }}
            className={`p-3.5 rounded-3xl border transition-all duration-300 hover:scale-[1.02] hover:-translate-y-0.5 hover:shadow-lg hover:z-10 motion-reduce:transition-none motion-reduce:hover:scale-100 motion-reduce:hover:translate-y-0 cursor-pointer relative ${
              activeFilter === 'VALIDITY_CROSS' || activeFilter === 'DESTROYED' || activeFilter === 'DESTROYED_DATE'
                ? 'border-rose-500 ring-2 ring-rose-500/20 bg-rose-500/5'
                : validityCrossCount > 0
                ? isDark
                  ? 'bg-rose-950/20 border-rose-800/80 hover:border-rose-700'
                  : 'bg-rose-50/70 border-rose-200 hover:border-rose-300 shadow-xs'
                : isDark
                ? 'bg-[#0F3330] border-slate-800/80 hover:border-slate-700'
                : 'bg-white border-slate-200/70 hover:border-slate-300 shadow-xs'
            }`}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1">
                <span className={`text-xs font-bold ${validityCrossCount > 0 ? 'text-rose-600 dark:text-rose-400' : isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                  {isBn ? 'মেয়াদ পার (90+ দিন)' : 'Validity Cross (90+d)'}
                </span>
              </div>

              {/* Destruction Date Trigger */}
              <button
                type="button"
                aria-label={isBn ? `ধ্বংসের তারিখ নির্বাচন করুন, বর্তমানে ${destroyedFilterDate}` : `Select destruction date, currently ${destroyedFilterDate}`}
                onClick={(e) => {
                  e.stopPropagation();
                  setIsDestroyedPickerOpen(!isDestroyedPickerOpen);
                  setIsIntakePickerOpen(false);
                  setIsDeliveredPickerOpen(false);
                }}
                title={isBn ? 'ধ্বংসের রেকর্ড দেখতে ধ্বংসের তারিখ নির্বাচন করুন' : 'Select Destruction Date to view destroyed records'}
                className="px-1.5 py-0.5 rounded-lg text-[9px] font-mono font-bold bg-rose-500/15 text-rose-800 dark:text-rose-300 hover:bg-rose-500/25 border border-rose-500/30 flex items-center gap-1 cursor-pointer transition-colors"
              >
                <Calendar className="w-2.5 h-2.5" aria-hidden="true" />
                <span>{destroyedFilterDate === todayStr ? (isBn ? 'আজ' : 'Today') : destroyedFilterDate.slice(5)}</span>
              </button>
            </div>

            <div className="flex items-baseline justify-between mt-1.5">
              <div className="flex items-baseline gap-1.5">
                <div className="text-xl font-black tracking-tight text-rose-600 dark:text-rose-400">
                  {validityCrossCount}
                </div>
                <span className="text-[9px] font-bold text-rose-600 dark:text-rose-400">
                  {isBn ? 'ওভারডিউ' : 'Overdue'}
                </span>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  aria-label={isBn ? `${destroyedFilterDate} তারিখে ধ্বংস করা আইটেম ফিল্টার করুন: ${destroyedCountOnDate}টি` : `Filter items destroyed on ${destroyedFilterDate}: ${destroyedCountOnDate}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveFilter('DESTROYED_DATE');
                  }}
                  title={isBn ? `${destroyedFilterDate} তারিখে ধ্বংস করা আইটেম দেখুন` : `View items destroyed on ${destroyedFilterDate}`}
                  className={`px-1.5 py-0.5 rounded text-[9px] font-extrabold cursor-pointer ${
                    activeFilter === 'DESTROYED_DATE'
                      ? 'bg-rose-600 text-white'
                      : 'bg-rose-500/15 text-rose-800 dark:text-rose-300'
                  }`}
                >
                  {isBn ? 'ঐ তারিখে:' : 'On Date:'} {destroyedCountOnDate}
                </button>
                <button
                  type="button"
                  aria-label={isBn ? `সকল ধ্বংস করা আইটেম ফিল্টার করুন: ${totalDestroyed}টি` : `Filter all destroyed items: ${totalDestroyed}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveFilter('DESTROYED');
                  }}
                  title={isBn ? 'ধ্বংস হিসেবে চিহ্নিত সকল আইটেম দেখুন' : 'View all items marked as Destroyed'}
                  className={`px-1.5 py-0.5 rounded text-[9px] font-extrabold cursor-pointer ${
                    activeFilter === 'DESTROYED'
                      ? 'bg-gradient-to-r from-[#0B3B39] to-[#0F766E] hover:from-[#0E4A45] hover:to-[#0D9488] text-white'
                      : 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {isBn ? 'সকল:' : 'All:'} {totalDestroyed}
                </button>
              </div>
            </div>

            <div className={`text-[10px] font-semibold mt-1.5 truncate ${validityCrossCount > 0 ? 'text-rose-600 dark:text-rose-400 font-bold' : isDark ? 'text-slate-400' : 'text-slate-600'}`}>
              {validityCrossCount > 0 ? (isBn ? '⚠️ অবিলম্বে ধ্বংস করা প্রয়োজন' : '⚠️ Immediate destruction required') : (isBn ? `${destroyedFilterDate.slice(5)} তারিখে ধ্বংস: ${destroyedCountOnDate}টি` : `Destroyed on ${destroyedFilterDate.slice(5)}: ${destroyedCountOnDate}`)}
            </div>

            {isDestroyedPickerOpen &&
              renderCalendarPicker(
                destroyedFilterDate,
                destroyedViewDate,
                setDestroyedViewDate,
                (dateStr) => {
                  setDestroyedFilterDate(dateStr);
                  setActiveFilter('DESTROYED_DATE');
                  setToast({ message: isBn ? `${dateStr} তারিখে ধ্বংস করা আইটেম দেখানো হচ্ছে` : `Showing assets destroyed on: ${dateStr}`, type: 'info' });
                },
                () => setIsDestroyedPickerOpen(false)
              )}
            <span aria-hidden="true" className="pointer-events-none absolute inset-x-5 bottom-0 h-1 rounded-full bg-rose-400/50" />
          </div>
        </div>

        {/* Filter Tabs & Search Bar */}
        <div
          className={`p-3 rounded-3xl border flex flex-col md:flex-row items-center justify-between gap-3 ${
            isDark ? 'bg-[#0F3330] border-slate-800 shadow-sm' : 'bg-white border-slate-200/90 shadow-2xs'
          }`}
        >
          {/* Filter Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto w-full md:w-auto pb-1 md:pb-0 scrollbar-none" role="tablist" aria-label={isBn ? 'চেক ও কার্ড স্ট্যাটাস ফিল্টার' : 'Cheque and card status filters'}>
            {[
              { id: 'ALL', label: isBn ? `সকল (${chequeCardEntries.length})` : `All (${chequeCardEntries.length})` },
              { id: 'PENDING_ALL', label: isBn ? `সকল পেন্ডিং (${totalPending})` : `Pending All (${totalPending})` },
              { id: 'PENDING_CHEQUE', label: isBn ? `পেন্ডিং চেক (${pendingCheques})` : `Pending Chq (${pendingCheques})` },
              { id: 'PENDING_CARD', label: isBn ? `পেন্ডিং কার্ড (${pendingCards})` : `Pending Crd (${pendingCards})` },
              {
                id: 'VALIDITY_CROSS',
                label: isBn ? `⚠️ মেয়াদ পার: 90+ দিন (${validityCrossCount})` : `⚠️ Validity Cross: 90+d (${validityCrossCount})`,
                alert: validityCrossCount > 0
              },
              {
                id: 'DESTROY_READY',
                label: isBn ? `🔥 ধ্বংসের জন্য প্রস্তুত: 90+ দিন (${validityCrossCount})` : `🔥 Destroy-ready: 90+d (${validityCrossCount})`,
                alert: validityCrossCount > 0
              },
              { id: 'DESTROYED', label: isBn ? `🔥 সকল ধ্বংসকৃত (${totalDestroyed})` : `🔥 All Destroyed (${totalDestroyed})` },
              {
                id: 'DESTROYED_DATE',
                label: isBn ? `📅 ${destroyedFilterDate.slice(5)} তারিখে ধ্বংস (${destroyedCountOnDate})` : `📅 Destroyed on ${destroyedFilterDate.slice(5)} (${destroyedCountOnDate})`
              },
              { id: 'DELIVERED_ALL', label: isBn ? `ডেলিভার্ড (${totalDelivered})` : `Delivered (${totalDelivered})` },
              { id: 'CHEQUE', label: isBn ? `চেক (${totalCheques})` : `Cheques (${totalCheques})` },
              { id: 'CARD', label: isBn ? `কার্ড (${totalCards})` : `Cards (${totalCards})` }
            ].map((tab) => (
              <button
                key={tab.id}
                id={`filter-tab-${tab.id}`}
                role="tab"
                aria-selected={activeFilter === tab.id}
                aria-label={isBn ? `${tab.label} অনুযায়ী ফিল্টার করুন` : `Filter by ${tab.label}`}
                onClick={() => setActiveFilter(tab.id as RegistryFilterType)}
                className={`px-3 py-1.5 rounded-full text-xs font-extrabold transition-all whitespace-nowrap cursor-pointer ${
                  activeFilter === tab.id
                    ? isDark
                      ? 'bg-gradient-to-r from-[#0F766E] to-[#14B8A6] text-white shadow-sm'
                      : 'bg-gradient-to-r from-[#0B3B39] to-[#0F766E] hover:from-[#0E4A45] hover:to-[#0D9488] text-white shadow-sm'
                    : tab.alert
                    ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/30 hover:bg-rose-500/25'
                    : isDark
                    ? 'bg-slate-800/80 hover:bg-slate-800 text-slate-300'
                    : 'bg-slate-100 hover:bg-slate-200/80 text-slate-700'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Search Input */}
          <div className="relative w-full md:w-80 shrink-0">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              id="registry-search-input"
              type="text"
              aria-label={isBn ? 'নাম, অ্যাকাউন্ট নম্বর, মোবাইল বা CCH দিয়ে রেজিস্ট্রি খুঁজুন' : 'Search registry by name, account number, mobile, or CCH'}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={isBn ? 'নাম, অ্যাকাউন্ট, মোবাইল, CCH দিয়ে খুঁজুন...' : 'Search by Name, Account, Mobile, CCH...'}
              className={`w-full pl-9 pr-3.5 py-2 rounded-2xl border text-xs font-semibold focus:outline-none focus:ring-2 transition-all ${
                isDark
                  ? 'bg-[#0B2422] border-slate-700 focus:border-teal-500 focus:ring-teal-500/20 text-white placeholder-slate-500'
                  : 'bg-[#F4FAF8] border-slate-200 focus:border-teal-500 focus:ring-teal-500/20 text-slate-900 placeholder-slate-400'
              }`}
            />
          </div>
        </div>
      </div>

      {/* Dedicated Validity Cross Compliance Banner when tab is selected */}
      {(activeFilter === 'VALIDITY_CROSS' || activeFilter === 'DESTROYED' || activeFilter === 'DESTROYED_DATE') && (
        <ValidityCrossBanner
          isDark={isDark}
          expiredItemsCount={validityCrossCount}
          totalDestroyedCount={totalDestroyed}
          destroyedFilterDate={destroyedFilterDate}
          onSelectDestroyedDate={(dateStr) => {
            setDestroyedFilterDate(dateStr);
            setActiveFilter('DESTROYED_DATE');
            setToast({ message: isBn ? `${dateStr} তারিখের ধ্বংসের রেকর্ড ফিল্টার করা হয়েছে` : `Filtered destruction records for: ${dateStr}`, type: 'info' });
          }}
          destroyedChequesCountOnDate={destroyedChequesOnDate}
          destroyedCardsCountOnDate={destroyedCardsOnDate}
          destroyedTotalOnDate={destroyedCountOnDate}
          activeFilter={activeFilter}
          onSetActiveFilter={(f) => setActiveFilter(f)}
          onSelectDestroy={(entry) => setDestroyPromptEntry(entry)}
        />
      )}

      {/* Prominent Global 90+ Days Expiration Warning Alert Bar (User Request) */}
      {validityCrossCount > 0 && activeFilter !== 'VALIDITY_CROSS' && (
        <div
          id="urgent-validity-cross-alert-box"
          className="relative overflow-hidden p-4 sm:p-5 rounded-3xl bg-gradient-to-r from-rose-600 via-rose-500 to-red-500 text-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-lg shadow-rose-500/25 ring-1 ring-rose-400/50"
        >
          <div aria-hidden="true" className="pointer-events-none absolute -top-10 -right-6 w-36 h-36 rounded-full bg-white/10" />
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-14 right-32 w-28 h-28 rounded-full bg-white/10" />
          <div className="relative flex items-center gap-3.5 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-white/20 ring-1 ring-white/40 backdrop-blur flex items-center justify-center shrink-0">
              <Flame className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-sm sm:text-base font-black tracking-tight">
                  {isBn ? `অডিট সতর্কবার্তা: ${validityCrossCount}টি আইটেমের ৯০ দিন পার হয়েছে!` : `Audit Warning: ${validityCrossCount} item${validityCrossCount > 1 ? 's' : ''} crossed 90 days!`}
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-white text-rose-700">
                  {isBn ? 'ধ্বংস করতে হবে' : 'Destroy required'}
                </span>
              </div>
              <p className="text-xs text-rose-50/95 mt-1 leading-relaxed">
                {isBn ? 'এই চেক বই / ডেবিট কার্ড ৯০+ দিন ভল্টে পড়ে আছে। BRAC Bank SOP অনুযায়ী ধ্বংস করে লগ করতে হবে।' : 'These cheque books / debit cards have been in the vault for 90+ days. Per BRAC Bank SOP, destroy and log them.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setActiveFilter('VALIDITY_CROSS')}
            className="relative px-4 py-2.5 rounded-2xl bg-white hover:bg-rose-50 text-rose-700 text-xs font-black shadow-md cursor-pointer transition-all hover:-translate-y-0.5 flex items-center gap-1.5 shrink-0 self-start sm:self-center"
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>{isBn ? `${validityCrossCount}টি দেখুন ও ধ্বংস করুন` : `Review & Destroy (${validityCrossCount})`}</span>
          </button>
        </div>
      )}

      {/* Main Records Table View */}
      <div
        id="registry-table-container"
        role="region"
        aria-label={isBn ? 'চেক বই ও ডেবিট কার্ড রেজিস্ট্রি রেকর্ডের টেবিল' : 'Cheque book and debit card registry records table'}
        className="no-print"
      >
        {filteredEntries.length === 0 ? (
          <div className={`text-center py-16 px-4 rounded-2xl border ${isDark ? 'bg-[#1A2333] border-slate-800' : 'bg-white border-slate-200'}`}>
            <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center mx-auto text-slate-400 mb-3" aria-hidden="true">
              <Filter className="w-6 h-6" />
            </div>
            <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200">{isBn ? 'কোনো রেকর্ড পাওয়া যায়নি' : 'No records found'}</h3>
            <p className={`text-xs mt-1 max-w-sm mx-auto ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              {isBn ? 'বর্তমান ফিল্টারের সঙ্গে কোনো চেক বই বা ডেবিট কার্ড এন্ট্রি মেলেনি।' : 'No cheque book or debit card entry matched your current filter criteria.'}
            </p>
            <button
              onClick={() => openAddEntryModal()}
              aria-label={isBn ? 'নতুন এন্ট্রি রেকর্ড করুন' : 'Record new entry modal'}
              className="mt-4 px-4 py-2 rounded-2xl text-xs font-bold bg-gradient-to-r from-[#0B3B39] to-[#0F766E] hover:from-[#0E4A45] hover:to-[#0D9488] text-white shadow-md cursor-pointer inline-flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isBn ? 'নতুন এন্ট্রি রেকর্ড করুন' : 'Record New Entry'}</span>
            </button>
          </div>
        ) : (
          <div data-font-area="cheque-cards-list" className="overflow-x-hidden max-h-[680px] lg:max-h-[calc(100dvh-350px)] lg:min-h-[320px] overflow-y-auto relative z-0 isolate scrollbar-thin px-0.5 pb-1">
            <table className="w-full table-fixed border-separate border-spacing-y-2 text-left" aria-label={isBn ? 'চেক ও ডেবিট কার্ড রেকর্ড ডিরেক্টরি টেবিল' : 'Cheque and debit card records directory table'}>
              <colgroup><col className="w-[13%]" /><col className="w-[15%]" /><col className="w-[13%]" /><col className="w-[10%]" /><col className="w-[10%]" /><col className="w-[11%]" /><col className="w-[12%]" /><col className="w-[16%]" /></colgroup>
              <thead className="sticky top-0 z-10">
                <tr className={`text-[10px] uppercase tracking-wider [&>th]:sticky [&>th]:top-0 [&>th]:z-10 [&>th]:py-2.5 [&>th]:px-2.5 [&>th]:font-extrabold [&>th]:border-y [&>th:first-child]:rounded-l-xl [&>th:first-child]:border-l [&>th:last-child]:rounded-r-xl [&>th:last-child]:border-r [&>th]:shadow-[0_2px_8px_rgba(15,118,110,0.08)] ${isDark ? '[&>th]:bg-[#123B37] [&>th]:text-teal-100 [&>th]:border-teal-900/60' : '[&>th]:bg-[#E6F4F1] [&>th]:text-[#0B3B39] [&>th]:border-teal-100'}`}>
                  <th scope="col">{isBn ? 'সম্পদের ধরন' : 'Asset Type'}</th>
                  <th scope="col">{isBn ? 'অ্যাকাউন্ট টাইটেল / কার্ডধারী' : 'Account Title / Cardholder'}</th>
                  <th scope="col">{isBn ? 'অ্যাকাউন্ট নম্বর' : 'Account Number'}</th>
                  <th scope="col">{isBn ? 'মোবাইল (BD)' : 'Mobile (BD)'}</th>
                  <th scope="col">{isBn ? 'গ্রহণের তারিখ ও চলমান দিন' : 'Received Date & Live Days'}</th>
                  <th scope="col">{isBn ? 'বিবরণ / CCH' : 'Specifications / CCH'}</th>
                  <th scope="col">{isBn ? 'স্ট্যাটাস ও যাচাই' : 'Status & Verification'}</th>
                  <th scope="col" className="text-right">{isBn ? 'অ্যাকশন' : 'Actions'}</th>
                </tr>
              </thead>
              <tbody>
                {filteredEntries.map((item, idx) => {
                  const isCheque = item.type === 'CHEQUE';
                  const isDelivered = item.status === 'DELIVERED_TO_CUSTOMER';
                  const isDestroyed = item.status === 'DESTROYED_EXPIRED';
                  const isPending = item.status === 'RECEIVED';
                  const daysInVault = getDaysInVault(item.receivedDate);
                  const isValidityCrossed = isPending && daysInVault >= 90;
                  const daysOverdue = Math.max(0, daysInVault - 90);

                  const titleOrName = isCheque ? item.accountTitle : item.cardName;
                  const crossRef = accountAssetMap.get(item.accountNumber.trim());
                  const hasDualAssets = crossRef && crossRef.hasCheque && crossRef.hasCard;

                  return (
                    <tr
                      key={`${item.id}-${idx}`}
                      id={`registry-row-${item.id}`}
                      className={`${deletingRowId === item.id ? 'registry-row-deleting' : ''} transition-colors shadow-sm [&>td]:bg-white dark:[&>td]:bg-[#1A2333] [&>td:first-child]:rounded-l-2xl [&>td:last-child]:rounded-r-2xl [&>td]:border-y [&>td:first-child]:border-l [&>td:last-child]:border-r ${
                        isValidityCrossed
                          ? isDark
                            ? '[&>td]:!bg-rose-950/30 [&>td]:border-rose-900/40'
                            : '[&>td]:!bg-rose-50/80 [&>td]:border-rose-100 [&>td:first-child]:shadow-[inset_3px_0_0_#ef4444]'
                          : isPending
                          ? isDark
                            ? '[&>td]:border-amber-900/40 [&>td:first-child]:shadow-[inset_4px_0_0_#f59e0b] hover:[&>td]:bg-amber-950/20'
                            : '[&>td]:border-amber-200/80 [&>td:first-child]:shadow-[inset_4px_0_0_#f59e0b] hover:[&>td]:bg-amber-50/60'
                          : isDestroyed
                          ? isDark
                            ? '[&>td]:border-slate-800 opacity-90'
                            : '[&>td]:border-slate-200 opacity-95'
                          : isDark
                          ? '[&>td]:border-slate-800 hover:[&>td]:bg-slate-900/60'
                          : '[&>td]:border-slate-200 hover:[&>td]:bg-slate-50'
                      }`}
                    >
                      {/* Asset Type */}
                      <td className="px-2 py-2.5 align-top">
                        <div className="flex items-start gap-1.5 min-w-0">
                          <div
                            className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 font-bold border ${
                              isCheque
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-300 dark:border-emerald-500/30'
                                : 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-500/15 dark:text-indigo-300 dark:border-indigo-500/30'
                            }`}
                            aria-hidden="true"
                          >
                            {isCheque ? <BookOpen className="w-3.5 h-3.5" /> : <CreditCard className="w-3.5 h-3.5" />}
                          </div>
                          <div className="min-w-0 flex-1">
                            <span className="text-xs font-bold text-slate-800 dark:text-slate-100 block leading-tight">
                              {isCheque ? (isBn ? 'চেক বই' : 'Cheque Book') : (isBn ? 'ডেবিট কার্ড' : 'Debit Card')}
                            </span>
                            {crossRef && isCheque && crossRef.hasCard && crossRef.cardEntry && (
                              <button type="button" onClick={() => { setActiveFilter('CARD'); requestAnimationFrame(() => document.getElementById(`registry-row-${crossRef.cardEntry!.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })); }} className="mt-1.5 flex w-fit max-w-full items-center gap-1 px-1.5 py-0.5 rounded-full text-[8.5px] leading-tight font-extrabold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-300 dark:border-emerald-500/30 hover:bg-emerald-100 transition-colors cursor-pointer text-left">
                                <Link2 className="w-2.5 h-2.5 shrink-0" />
                                {isBn ? '+ ডেবিট কার্ড আছে' : '+ Has Debit Card'}
                                {crossRef.cardEntry.status === 'DELIVERED_TO_CUSTOMER' && <CheckCircle2 className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400 shrink-0" strokeWidth={2.5} />}
                              </button>
                            )}
                            {crossRef && !isCheque && crossRef.hasCheque && crossRef.chequeEntry && (
                              <button type="button" onClick={() => { setActiveFilter('CHEQUE'); requestAnimationFrame(() => document.getElementById(`registry-row-${crossRef.chequeEntry!.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })); }} className="mt-1.5 flex w-fit max-w-full items-center gap-1 px-1.5 py-0.5 rounded-full text-[8.5px] leading-tight font-extrabold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-300 dark:border-emerald-500/30 hover:bg-emerald-100 transition-colors cursor-pointer text-left">
                                <Link2 className="w-2.5 h-2.5 shrink-0" />
                                {isBn ? '+ চেক বই আছে' : '+ Has Cheque Book'}
                                {crossRef.chequeEntry.status === 'DELIVERED_TO_CUSTOMER' && <CheckCircle2 className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400 shrink-0" strokeWidth={2.5} />}
                              </button>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Account Title / Cardholder with Cross Reference Badge */}
                      <td className="py-2.5 px-2 align-top">
                        <div className="text-xs font-bold text-slate-800 dark:text-slate-100 break-words leading-snug">
                          {titleOrName}
                        </div>

                        {/* 90+ Day Overdue Explicit Warning (User Request) */}
                        {isValidityCrossed && (
                          <div className="mt-1 flex items-center gap-1">
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black bg-rose-600 text-white shadow-sm whitespace-nowrap">
                              <AlertTriangle className="w-3 h-3 shrink-0" aria-hidden="true" />
                              <span>{isBn ? '৯০+ দিন — ধ্বংস করুন' : '90+ days — Destroy'}</span>
                            </span>
                          </div>
                        )}

                                                <div className="flex items-start gap-1.5 mt-1 flex-wrap">
                          {crossRef && isCheque && crossRef.hasCard && crossRef.cardEntry && (
                            <div className="flex flex-col items-start gap-1">
                              <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400">
                                {crossRef.cardEntry.cardName}
                              </span>
                            </div>
                          )}

                          {crossRef && !isCheque && crossRef.hasCheque && crossRef.chequeEntry && (
                            <div className="flex flex-col items-start gap-1">
                              <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400">
                                {crossRef.chequeEntry.accountTitle}
                              </span>
                            </div>
                          )}
                        </div>
                      </td>

                      {/* Account Number */}
                      <td className="py-2.5 px-2 align-top">
                        <div className="flex items-start gap-1 text-[12px] font-extrabold tracking-[0.04em] tabular-nums text-slate-900 dark:text-white min-w-0" style={{ fontFamily: "'Manrope', 'Plus Jakarta Sans', sans-serif" }}>
                          <span className="break-all leading-snug">{item.accountNumber}</span>
                          <button
                            onClick={() => handleCopy(item.accountNumber, item.id + '-acc')}
                            aria-label={isBn ? `অ্যাকাউন্ট নম্বর ${item.accountNumber} কপি করুন` : `Copy account number ${item.accountNumber}`}
                            title={isBn ? 'অ্যাকাউন্ট নম্বর কপি করুন' : 'Copy Account Number'}
                            className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors cursor-pointer"
                          >
                            {copiedId === item.id + '-acc' ? (
                              <Check className="w-3 h-3 text-teal-500" aria-hidden="true" />
                            ) : (
                              <Copy className="w-3 h-3" aria-hidden="true" />
                            )}
                          </button>
                        </div>
                      </td>

                      {/* Mobile */}
                      <td className="py-2.5 px-2 align-top">
                        <div className="inline-flex items-center gap-1 text-[12px] font-extrabold text-slate-900 dark:text-white whitespace-nowrap tracking-wide">
                          <Phone className="w-3 h-3 text-emerald-500 shrink-0" aria-hidden="true" />
                          <span>{maskMobileMiddle(item.mobileNumber, userPreferences.hideMobileMiddle === true)}</span>
                        </div>
                      </td>

                                           {/* Received Date & Real-time Live Day Counter */}
                      <td className="py-2.5 px-2 align-top">
                        <div className="flex flex-col items-start gap-1.5">
                          <div className="flex flex-col gap-1">
                            <span className="text-[9px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                              {isBn ? 'গ্রহণের তারিখ' : 'Received Date'}
                            </span>
                            <span className="inline-flex flex-wrap items-center gap-x-1 gap-y-1 text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                              <span className="inline-flex items-center gap-1 whitespace-nowrap">
                                <Calendar className="w-3 h-3 text-emerald-500 shrink-0" />
                                {item.receivedDate}
                              </span>
                              {item.receivedDate === todayStr && (
                                <span className="inline-flex items-center px-1.5 py-0.5 rounded-full bg-teal-50 border border-teal-200 text-[8.5px] leading-none font-black tracking-wide text-teal-700 dark:bg-teal-500/10 dark:border-teal-500/30 dark:text-teal-300">{isBn ? 'আজ' : 'TODAY'}</span>
                              )}
                            </span>
                          </div>

                          {isPending && (
                            <div className="flex items-center gap-1">
                              {isValidityCrossed ? (
                                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-extrabold bg-rose-600 text-white">
                                  <Flame className="w-2.5 h-2.5" />
                                  {isBn ? `ভল্টে ${daysInVault} দিন (+${daysOverdue} দিন মেয়াদোত্তীর্ণ)` : `${daysInVault}d in Vault (+${daysOverdue}d Expired)`}
                                </span>
                              ) : (
                                <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1">
                                  <Clock className="w-2.5 h-2.5" />
                                  {isBn ? `ভল্টে ${daysInVault} দিন` : `${daysInVault} days in vault`}
                                </span>
                              )}
                            </div>
                          )}
                          {isPending && daysInVault >= 75 && daysInVault < 90 && (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[9.5px] leading-tight font-extrabold bg-amber-100 text-amber-800 border border-amber-300 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/40 whitespace-nowrap">
                              <AlertTriangle className="w-2.5 h-2.5 shrink-0" aria-hidden="true" />
                              {isBn ? `আর ${90 - daysInVault} দিন বাকি` : `${90 - daysInVault} days left`}
                            </span>
                          )}
                        </div>
                      </td>
                      {/* Specifications / CCH Range */}
                      <td className="py-2.5 px-2 align-top">
                        {isCheque ? (
                          <div className="space-y-0.5">
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] leading-tight font-extrabold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-300 dark:border-emerald-500/30">
                              <Layers className="w-2.5 h-2.5" aria-hidden="true" />
                              {(item as ChequeBookRecord).leafCount} {isBn ? 'পাতা' : 'LVS'}
                            </span>
                            <div className="mt-1 text-[10px] font-mono font-semibold text-slate-500 dark:text-slate-400 break-all leading-snug">
                              {(item as ChequeBookRecord).startCchNumber} ➔ {(item as ChequeBookRecord).endCchNumber}
                            </div>
                          </div>
                        ) : (
                          <div>
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-xl text-[9px] leading-tight font-extrabold bg-indigo-50 text-indigo-700 border border-indigo-200 dark:bg-indigo-500/15 dark:text-indigo-300 dark:border-indigo-500/30">
                              {(item as DebitCardRecord).cardType || (isBn ? 'VISA কন্টাক্টলেস ডেবিট' : 'VISA Contactless Debit')}
                            </span>
                          </div>
                        )}
                      </td>

                      {/* Status & Verification Details */}
                      <td className="py-2.5 px-2 align-top">
                        <div className="space-y-1" role="status" aria-label={isBn ? `স্ট্যাটাস: ${item.status === 'DELIVERED_TO_CUSTOMER' ? 'ডেলিভার্ড' : item.status === 'DESTROYED_EXPIRED' ? 'ধ্বংসকৃত' : 'ভল্টে পেন্ডিং'}` : `Status: ${item.status}`}>
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-extrabold leading-tight text-left ${
                                isDelivered
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-300 dark:border-emerald-500/30'
                                  : isDestroyed
                                  ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/30'
                                  : isValidityCrossed
                                  ? 'bg-rose-500 text-white shadow-2xs'
                                  : 'bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-500/10 dark:text-amber-300 dark:border-amber-500/30'
                              }`}
                            >
                              {isDelivered ? (
                                <CheckCircle2 className="w-2.5 h-2.5" aria-hidden="true" />
                              ) : isDestroyed ? (
                                <Flame className="w-2.5 h-2.5" aria-hidden="true" />
                              ) : isValidityCrossed ? (
                                <AlertTriangle className="w-2.5 h-2.5" aria-hidden="true" />
                              ) : (
                                <Clock className="w-2.5 h-2.5" aria-hidden="true" />
                              )}
                              <span>
                                {isDelivered
                                  ? (isBn ? 'ডেলিভার্ড' : 'DELIVERED')
                                  : isDestroyed
                                  ? (isBn ? 'ধ্বংসকৃত (90+ দিন SOP)' : 'DESTROYED (90+d SOP)')
                                  : isValidityCrossed
                                  ? (isBn ? 'মেয়াদ পার' : 'VALIDITY CROSSED')
                                  : (isBn ? 'স্টেশন ভল্টে আছে' : 'IN STATION VAULT')}
                              </span>
                            </span>
                          </div>

                          {/* Specific Context Dates */}
                                                    {isDelivered && (
                            <div className="mt-1 flex flex-col items-start gap-1">
                              <span className="text-[9px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                                {isBn ? 'ডেলিভারির তারিখ' : 'Delivered Date'}
                              </span>
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-700 dark:text-slate-300 whitespace-nowrap">
                                <CalendarCheck className="w-3 h-3 text-emerald-500 shrink-0" />
                                {item.deliveryDate || item.receivedDate}
                              </span>
                            </div>
                          )}

                          {isDestroyed && (
                            <div className="text-[10px] text-rose-700 dark:text-rose-300 font-semibold flex items-center gap-1">
                              <span>{isBn ? 'ধ্বংসের তারিখ:' : 'Destroyed on:'}</span>
                              <span className="font-mono font-bold">{item.destroyedAt || (isBn ? 'রেকর্ড করা হয়েছে' : 'Recorded')}</span>
                            </div>
                          )}

                          {isPending && !isValidityCrossed && (
                            <div className="text-[10px] font-medium text-slate-500">
                              {isBn ? 'গ্রাহকের সংগ্রহের অপেক্ষায়' : 'Pending customer collection'}
                            </div>
                          )}
                        </div>
                      </td>

                      {/* Action Buttons */}
                      <td className="px-2 py-2.5 text-right align-top">
                        <div className="flex items-center justify-end gap-1 flex-wrap">
                          {/* Deliver Prompt Trigger Button (if pending) */}
                          {isPending && (
                            <button
                              id={`deliver-btn-${item.id}`}
                              onClick={() => {
                                setCustomDeliveryDate(todayStr);
                                setDeliveryDatePromptId(item.id);
                              }}
                              aria-label={isBn ? `${titleOrName}-কে গ্রাহকের কাছে ডেলিভার্ড হিসেবে চিহ্নিত করুন` : `Mark ${titleOrName} as delivered to customer`}
                              title={isBn ? 'গ্রাহকের কাছে ডেলিভার্ড হিসেবে চিহ্নিত করুন' : 'Mark as Delivered to Customer'}
                              className="px-2.5 py-1 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold shadow-sm transition-all active:scale-[0.98] cursor-pointer flex items-center gap-1 whitespace-nowrap"
                            >
                              <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                              <span>{isBn ? 'ডেলিভারি দিন' : 'Deliver'}</span>
                            </button>
                          )}

                                                   {/* Revert to Pending Action (User Request - allows fixing accidental deliveries) */}
                          {isDelivered && (
                            <button
                              id={`revert-pending-btn-${item.id}`}
                              onClick={() => setRevertToPendingPromptEntry(item)}
                              aria-label={isBn ? `${titleOrName}-এর ডেলিভার্ড স্ট্যাটাস আবার ভল্টে পেন্ডিং অবস্থায় ফেরান` : `Revert ${titleOrName} delivered status back to pending in vault`}
                              title={isBn ? 'ডেলিভার্ড স্ট্যাটাস আবার ভল্টে পেন্ডিং অবস্থায় ফেরান' : 'Revert Delivered status back to Pending in Vault'}
                              className="p-1.5 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white shadow-sm transition-all active:scale-[0.98] cursor-pointer flex items-center justify-center"
                            >
                              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          )}
                          {/* Destroy Button for 90+ Days Expired Items (User Request) */}
                          {isValidityCrossed && (
                            <button
                              id={`destroy-btn-${item.id}`}
                              onClick={() => setDestroyPromptEntry(item)}
                              aria-label={isBn ? `${titleOrName}-এর শারীরিক ধ্বংস রেকর্ড করুন` : `Record physical destruction for ${titleOrName}`}
                              title={isBn ? 'অসংগৃহীত সম্পদের শারীরিক ধ্বংস রেকর্ড করুন (90+ দিন SOP)' : 'Record physical destruction of uncollected asset (90+ Days SOP)'}
                              className="group px-3 py-1.5 rounded-full bg-gradient-to-r from-[#B42318] via-rose-600 to-[#E5484D] text-white text-[11px] font-extrabold tracking-wide shadow-md shadow-rose-600/30 ring-1 ring-rose-300/60 transition-all duration-200 hover:-translate-y-px hover:shadow-lg hover:shadow-rose-600/40 hover:brightness-110 active:translate-y-0 active:scale-[0.98] cursor-pointer flex items-center gap-1.5 whitespace-nowrap"
                            >
                              <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-white/20 ring-1 ring-white/30 transition-transform duration-200 group-hover:scale-110">
                                <Flame className="w-3 h-3" aria-hidden="true" />
                              </span>
                              <span>{isBn ? 'ধ্বংস করুন' : 'Destroy'}</span>
                            </button>
                          )}

                          {/* Revert Destroyed back to Pending if needed */}
                          {isDestroyed && (
                            <button
                              onClick={() => handleRevertToPending(item)}
                              aria-label={isBn ? `ধ্বংস করা ${titleOrName} আবার ভল্টে পেন্ডিং অবস্থায় ফেরান` : `Restore destroyed item ${titleOrName} back to pending in vault`}
                              title={isBn ? 'ধ্বংস করা আইটেম আবার ভল্টে পেন্ডিং অবস্থায় ফেরান' : 'Restore Destroyed item back to Pending in Vault'}
                              className="px-3 py-1.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-[11px] font-bold hover:bg-slate-300 dark:hover:bg-slate-600 transition-colors cursor-pointer flex items-center gap-1"
                            >
                              <RotateCcw className="w-3 h-3" aria-hidden="true" />
                              <span>{isBn ? 'ফেরত আনুন' : 'Restore'}</span>
                            </button>
                          )}

                                                   {/* WhatsApp Message Button (pending items only) */}
                          {isPending && toWhatsAppNumber(item.mobileNumber) && (
                            <button
                              id={`whatsapp-btn-${item.id}`}
                              onClick={() => handleWhatsAppMessage(item)}
                              aria-label={isBn ? `${titleOrName}-কে WhatsApp বার্তা পাঠান` : `Send WhatsApp message to ${titleOrName}`}
                              title={isBn ? 'WhatsApp-এ পেন্ডিং নোটিশ পাঠান' : 'Send pending notice on WhatsApp'}
                              className="p-1.5 rounded-full border border-emerald-200 bg-emerald-50 text-emerald-600 hover:bg-emerald-100 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300 transition-colors cursor-pointer"
                            >
                              <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          )}

                          {/* 30+ Day Reminder Buttons (pending items only) */}
                          {isPending && daysInVault >= 30 && toWhatsAppNumber(item.mobileNumber) && (
                            <>
                              <button
                                id={`reminder-wa-btn-${item.id}`}
                                onClick={() => handleReminderMessage(item, 'WHATSAPP')}
                                aria-label={isBn ? `${titleOrName}-কে WhatsApp-এ ${daysInVault} দিনের রিমাইন্ডার পাঠান` : `Send ${daysInVault} day reminder on WhatsApp to ${titleOrName}`}
                                title={isBn ? `${daysInVault} দিন পেন্ডিং — WhatsApp রিমাইন্ডার পাঠান` : `${daysInVault} days pending - send WhatsApp reminder`}
                                className="px-3 py-1.5 rounded-full border border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-500/20 transition-colors cursor-pointer flex items-center gap-1 text-[11px] font-bold"
                              >
                                <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>{isBn ? 'রিমাইন্ডার' : 'Remind'}</span>
                              </button>
                              <button
                                id={`reminder-sms-btn-${item.id}`}
                                onClick={() => handleReminderMessage(item, 'SMS')}
                                aria-label={isBn ? `${titleOrName}-কে SMS-এ ${daysInVault} দিনের রিমাইন্ডার পাঠান` : `Send ${daysInVault} day reminder by SMS to ${titleOrName}`}
                                title={isBn ? `${daysInVault} দিন পেন্ডিং — SMS রিমাইন্ডার পাঠান` : `${daysInVault} days pending - send SMS reminder`}
                                className="p-1.5 rounded-full border border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-500/20 transition-colors cursor-pointer"
                              >
                                <MessageSquareText className="w-3.5 h-3.5" aria-hidden="true" />
                              </button>
                            </>
                          )}

                          {/* Edit Button */}
                          <button
                            id={`edit-btn-${item.id}`}
                            onClick={() => openEditEntryModal(item)}
                            aria-label={isBn ? `${titleOrName}-এর রেকর্ড এডিট করুন` : `Edit record for ${titleOrName}`}
                            title={isBn ? 'রেকর্ড এডিট করুন' : 'Edit Record'}
                            className={`p-1.5 rounded-full border transition-colors cursor-pointer ${
                              isDark
                                ? 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-300'
                                : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-600'
                            }`}
                          >
                            <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>

                          {/* View Slip Modal Button */}
                          <button
                            id={`view-slip-btn-${item.id}`}
                            onClick={() => { setIsViewPopupClosing(false); setSelectedEntry(item); setShowFullCardNumber(false); }}
                            aria-label={isBn ? `${titleOrName}-এর সম্পূর্ণ ডেলিভারি বা ধ্বংসের স্লিপ দেখুন` : `View full delivery or destruction slip for ${titleOrName}`}
                            title={isBn ? 'সম্পূর্ণ ডেলিভারি/ধ্বংসের স্লিপ দেখুন ও প্রিন্ট করুন' : 'View Full Delivery/Destruction Slip & Print'}
                            className={`p-1.5 rounded-full border transition-colors cursor-pointer ${
                              isDark
                                ? 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-300'
                                : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-600'
                            }`}
                          >
                            <Eye className="w-4 h-4" aria-hidden="true" />
                          </button>

                          {/* Delete Button */}
                          <button
                            id={`delete-btn-${item.id}`}
                            onClick={() => setDeletingEntry(item)}
                            aria-label={isBn ? `${titleOrName}-এর রেকর্ড মুছুন` : `Delete record for ${titleOrName}`}
                            title={isBn ? 'রেকর্ড মুছুন' : 'Delete Record'}
                            className="p-1.5 rounded-full border border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100 hover:text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-400 dark:hover:bg-rose-500/20 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Delete Confirmation Popup Modal */}
      {deletingEntry && (
        <div onClick={closeDeletePopup} className={`fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#03201E]/60 backdrop-blur-xs no-print ${isDeletePopupClosing ? 'delete-backdrop-closing' : 'delete-backdrop'}`}>
          <style>{`
            @keyframes delete-backdrop-in { from { opacity: 0; } to { opacity: 1; } }
            @keyframes delete-backdrop-out { from { opacity: 1; } to { opacity: 0; } }
            @keyframes delete-panel-in {
              0% { opacity: 0; transform: translateY(18px) scale(0.96); }
              60% { opacity: 1; transform: translateY(-2px) scale(1.005); }
              100% { opacity: 1; transform: translateY(0) scale(1); }
            }
            @keyframes delete-panel-out {
              from { opacity: 1; transform: translateY(0) scale(1); }
              to { opacity: 0; transform: translateY(14px) scale(0.96); }
            }
            .delete-backdrop { animation: delete-backdrop-in 0.22s ease-out both; }
            .delete-backdrop-closing { animation: delete-backdrop-out 0.21s ease-in both; }
            .delete-panel { animation: delete-panel-in 0.32s cubic-bezier(0.22, 1, 0.36, 1) both; will-change: transform, opacity; }
            .delete-panel-closing { animation: delete-panel-out 0.21s ease-in both; will-change: transform, opacity; }
            @media (prefers-reduced-motion: reduce) {
              .delete-backdrop, .delete-backdrop-closing, .delete-panel, .delete-panel-closing { animation-duration: 0.01s; }
            }
          `}</style>
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-sm rounded-3xl border shadow-2xl p-6 ${isDeletePopupClosing ? 'delete-panel-closing' : 'delete-panel'} ${
              isDark
                ? 'bg-[#0F3330] border-rose-900/50 text-white'
                : 'bg-white border-rose-100 text-slate-900'
            }`}
          >
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-2xl bg-rose-500/15 text-rose-600 dark:text-rose-400 flex items-center justify-center font-bold shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-black text-slate-900 dark:text-white">
                  {isBn ? 'মুছে ফেলা নিশ্চিত করুন?' : 'Confirm Delete?'}
                </h3>
                <p className="text-[11px] font-semibold text-slate-500">{isBn ? 'স্টেশন ভল্ট থেকে রেকর্ড সরানো' : 'Record removal from station vault'}</p>
              </div>
            </div>

            <div className="my-4 p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-xs space-y-1.5">
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400 font-medium">{isBn ? 'গ্রাহকের টাইটেল:' : 'Customer Title:'}</span>
                <span className="font-extrabold text-slate-900 dark:text-white">
                  {deletingEntry.type === 'CHEQUE' ? deletingEntry.accountTitle : deletingEntry.cardName}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400 font-medium">{isBn ? 'অ্যাকাউন্ট নম্বর:' : 'Account No:'}</span>
                <span className="font-mono font-extrabold text-slate-900 dark:text-white">{deletingEntry.accountNumber}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400 font-medium">{isBn ? 'সম্পদের ধরন:' : 'Asset Type:'}</span>
                <span className="font-bold text-rose-700 dark:text-rose-300">
                  {deletingEntry.type === 'CHEQUE' ? (isBn ? 'চেক বই চালান' : 'Cheque Book Consignment') : (isBn ? 'ডেবিট কার্ড চালান' : 'Debit Card Consignment')}
                </span>
              </div>
            </div>

            <p className="text-[11px] text-slate-500 dark:text-slate-400 mb-5 leading-relaxed">
              {isBn ? 'আপনি কি নিশ্চিতভাবে এই চালানের এন্ট্রিটি মুছে ফেলতে চান? মুছার পর ১০ সেকেন্ডের মধ্যে ফিরিয়ে আনা যাবে।' : 'Are you sure you want to delete this consignment entry? You can undo within 10 seconds after deleting.'}
            </p>

            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={closeDeletePopup}
                className={`px-4 py-2 rounded-xl text-xs font-bold border cursor-pointer transition-colors ${
                  isDark
                    ? 'border-slate-700 text-slate-300 hover:bg-slate-800'
                    : 'border-slate-300 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {isBn ? 'বাতিল' : 'Cancel'}
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="px-4 py-2 rounded-xl text-xs font-black bg-rose-600 hover:bg-rose-500 text-white shadow-md cursor-pointer flex items-center gap-1.5 transition-colors"
              >
                <Trash2 className="w-4 h-4" />
                <span>{isBn ? 'হ্যাঁ, রেকর্ড মুছুন' : 'Yes, Delete Record'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
            {/* Revert to Pending Confirmation Prompt Modal */}
      {revertToPendingPromptEntry && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#03201E]/60 backdrop-blur-xs animate-in fade-in duration-150 no-print">
          <div
            className={`w-full max-w-sm rounded-3xl border shadow-2xl p-6 transition-all ${
              isDark
                ? 'bg-[#0F3330] border-slate-700 text-white'
                : 'bg-white border-slate-200 text-slate-900'
            }`}
          >
            <div className="flex items-center gap-2.5 mb-3">
              <div className="w-9 h-9 rounded-2xl bg-teal-500/15 text-teal-600 dark:text-teal-400 flex items-center justify-center font-bold">
                <RotateCcw className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-black text-slate-900 dark:text-white">
                  {isBn ? 'পেন্ডিং অবস্থায় ফেরাবেন?' : 'Revert to Pending?'}
                </h3>
                <p className="text-[11px] font-semibold text-slate-500">{isBn ? 'স্ট্যাটাস পরিবর্তন নিশ্চিত করুন' : 'Confirm status change'}</p>
              </div>
            </div>

            <p className="text-xs font-semibold text-slate-600 dark:text-slate-300 mb-5">
              {isBn ? `এই ${revertToPendingPromptEntry.type === 'CHEQUE' ? 'চেক বইটি' : 'ডেবিট কার্ডটি'} ইতিমধ্যে ডেলিভারি দেওয়া হয়েছে। এটিকে আবার পেন্ডিং স্ট্যাটাসে ফেরাতে চান?` : `This ${revertToPendingPromptEntry.type === 'CHEQUE' ? 'Cheque Book' : 'Debit Card'} has already been delivered. Do you want to revert it back to Pending status?`}
            </p>

            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setRevertToPendingPromptEntry(null)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                  isDark
                    ? 'border-slate-700 text-slate-300 hover:bg-slate-800'
                    : 'border-slate-200 text-slate-600 hover:bg-[#F4FAF8]'
                }`}
              >
                {isBn ? 'না' : 'No'}
              </button>
              <button
                type="button"
                onClick={() => {
                  handleRevertToPending(revertToPendingPromptEntry);
                  setRevertToPendingPromptEntry(null);
                }}
                className="px-4 py-2 rounded-xl text-xs font-black bg-gradient-to-r from-[#0B3B39] to-[#0F766E] hover:from-[#0E4A45] hover:to-[#0D9488] text-white shadow-md cursor-pointer flex items-center gap-1.5"
              >
                <RotateCcw className="w-4 h-4" />
                <span>{isBn ? 'হ্যাঁ, ফেরান' : 'Yes, Revert'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Quick Delivery Date Confirmation Prompt Modal */}
      {deliveryDatePromptId && (
        <div onClick={closeDeliveryPopup} className={`fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#03201E]/60 backdrop-blur-xs no-print ${isDeliveryPopupClosing ? 'delivery-backdrop-closing' : 'delivery-backdrop'}`}>
          <style>{`
            @keyframes delivery-backdrop-in { from { opacity: 0; } to { opacity: 1; } }
            @keyframes delivery-backdrop-out { from { opacity: 1; } to { opacity: 0; } }
            @keyframes delivery-panel-in {
              0% { opacity: 0; transform: translateY(18px) scale(0.96); }
              60% { opacity: 1; transform: translateY(-2px) scale(1.005); }
              100% { opacity: 1; transform: translateY(0) scale(1); }
            }
            @keyframes delivery-panel-out {
              from { opacity: 1; transform: translateY(0) scale(1); }
              to { opacity: 0; transform: translateY(14px) scale(0.96); }
            }
            .delivery-backdrop { animation: delivery-backdrop-in 0.22s ease-out both; }
            .delivery-backdrop-closing { animation: delivery-backdrop-out 0.21s ease-in both; }
            .delivery-panel { animation: delivery-panel-in 0.32s cubic-bezier(0.22, 1, 0.36, 1) both; will-change: transform, opacity; }
            .delivery-panel-closing { animation: delivery-panel-out 0.21s ease-in both; will-change: transform, opacity; }
            @media (prefers-reduced-motion: reduce) {
              .delivery-backdrop, .delivery-backdrop-closing, .delivery-panel, .delivery-panel-closing { animation-duration: 0.01s; }
            }
          `}</style>
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-sm rounded-3xl border shadow-2xl p-6 ${isDeliveryPopupClosing ? 'delivery-panel-closing' : 'delivery-panel'} ${
              isDark
                ? 'bg-[#0F3330] border-slate-700 text-white'
                : 'bg-white border-slate-200 text-slate-900'
            }`}
          >
            <div className="flex items-center gap-2.5 mb-3">
              <div className="w-9 h-9 rounded-2xl bg-teal-500/15 text-teal-600 dark:text-teal-400 flex items-center justify-center font-bold">
                <CalendarCheck className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-black text-slate-900 dark:text-white">
                  {isBn ? 'গ্রাহকের কাছে ডেলিভারি নিশ্চিত করুন' : 'Confirm Delivery to Customer'}
                </h3>
                <p className="text-[11px] font-semibold text-slate-500">{isBn ? 'ডেলিভারি হস্তান্তরের তারিখ রেকর্ড করুন' : 'Record delivery handover date'}</p>
              </div>
            </div>

                        <div className="space-y-3 my-4">
              <div ref={deliveryPickerRef} className="relative">
                <label className="block text-xs font-bold mb-1.5 text-slate-700 dark:text-slate-300">
                  {isBn ? 'ডেলিভারির তারিখ নির্বাচন করুন:' : 'Select Delivery Date:'}
                </label>

                {/* Custom Date Trigger Button */}
                <button
                  type="button"
                  onClick={() => {
                    setIsDeliveryPickerOpen(!isDeliveryPickerOpen);
                    setDeliveryViewDate(new Date(customDeliveryDate || todayStr));
                  }}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl border text-xs font-bold focus:outline-none focus:ring-2 transition-all cursor-pointer ${
                    isDark
                      ? 'bg-[#0B2422] border-slate-700 focus:border-teal-500 text-white hover:bg-slate-800'
                      : 'bg-white border-slate-300 focus:border-teal-500 text-slate-900 shadow-2xs hover:bg-[#F4FAF8]'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <Calendar className="w-3.5 h-3.5 text-teal-500" aria-hidden="true" />
                    <span className="font-mono">
                      {customDeliveryDate
                        ? new Date(customDeliveryDate + 'T00:00:00').toLocaleDateString(isBn ? 'bn-BD' : 'en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
                        : (isBn ? 'তারিখ নির্বাচন করুন' : 'Select Date')}
                    </span>
                  </span>
                  <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform ${isDeliveryPickerOpen ? 'rotate-180' : ''}`} aria-hidden="true" />
                </button>

                {/* Custom Calendar Popup */}
                {isDeliveryPickerOpen &&
                  renderCalendarPicker(
                    customDeliveryDate,
                    deliveryViewDate,
                    setDeliveryViewDate,
                    (dateStr) => {
                      setCustomDeliveryDate(dateStr);
                      setToast({ message: isBn ? `ডেলিভারির তারিখ নির্বাচিত: ${dateStr}` : `Delivery date selected: ${dateStr}`, type: 'info' });
                    },
                    () => setIsDeliveryPickerOpen(false)
                  )}
                              {/* Debit Card Delivery Details */}
              {chequeCardEntries.find(
                (entry) => entry.id === deliveryDatePromptId
              )?.type === 'CARD' && (
                <div className="grid grid-cols-1 gap-3 mt-4">
                  <div>
                    <label className="block text-xs font-bold mb-1.5 text-slate-700 dark:text-slate-300">
                      {isBn ? 'ডেবিট কার্ড নম্বর (16 সংখ্যা) *' : 'Debit Card Number (16 Digits) *'}
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      autoComplete="off"
                      maxLength={16}
                      value={deliveryCardNumber}
                      onChange={(e) =>
                        setDeliveryCardNumber(
                          e.target.value.replace(/\D/g, '').slice(0, 16)
                        )
                      }
                      placeholder={isBn ? '16 সংখ্যার কার্ড নম্বর লিখুন' : 'Enter 16 digit card number'}
                      className={`w-full px-3.5 py-2.5 rounded-xl border text-sm font-mono tracking-wider outline-none focus:ring-2 focus:ring-teal-500 ${
                        isDark
                          ? 'bg-[#0B2422] border-slate-700 text-white'
                          : 'bg-white border-slate-300 text-slate-900'
                      }`}
                    />
                    <p className="text-[10px] text-slate-500 mt-1">
                      {deliveryCardNumber.length}/16 {isBn ? 'সংখ্যা' : 'digits'}
                    </p>
                  </div>

                  <div>
                    <label className="block text-xs font-bold mb-1.5 text-slate-700 dark:text-slate-300">
                    {isBn ? 'CCV / CVV নম্বর (ঐচ্ছিক)' : 'CCV / CVV Number (Optional)'}
                    </label>
                    <input
                                            type="text"
                      name="ccv-optional"
                      inputMode="numeric"
                      autoComplete="off"
                      data-lpignore="true"
                      data-form-type="other"
                      style={{ WebkitTextSecurity: 'disc' } as React.CSSProperties}
                      maxLength={3}
                      value={deliveryCvv}
                      onChange={(e) =>
                        setDeliveryCvv(
                          e.target.value.replace(/\D/g, '').slice(0, 3)
                        )
                      }
                       placeholder={isBn ? '3 সংখ্যার CCV লিখুন (ঐচ্ছিক)' : 'Enter 3 digit CCV (optional)'}
                      className={`w-full px-3.5 py-2.5 rounded-xl border text-sm font-mono tracking-wider outline-none focus:ring-2 focus:ring-teal-500 ${
                        isDark
                          ? 'bg-[#0B2422] border-slate-700 text-white'
                          : 'bg-white border-slate-300 text-slate-900'
                      }`}
                    />
                  </div>
                </div>
              )}
              </div>
            </div>
            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={closeDeliveryPopup}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                  isDark
                    ? 'border-slate-700 text-slate-300 hover:bg-slate-800'
                    : 'border-slate-300 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {isBn ? 'বাতিল' : 'Cancel'}
              </button>
              <button
                type="button"
                onClick={() => handleConfirmDelivery(deliveryDatePromptId)}
                className="px-4 py-2 rounded-xl text-xs font-black bg-gradient-to-r from-[#0B3B39] to-[#0F766E] hover:from-[#0E4A45] hover:to-[#0D9488] text-white shadow-md cursor-pointer flex items-center gap-1.5"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{isBn ? 'ডেলিভার্ড হিসেবে চিহ্নিত করুন' : 'Mark Delivered'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
            {isSmsPopupOpen && (
        <div className={`fixed inset-0 z-[9999] flex items-center justify-center bg-slate-950/55 backdrop-blur-sm p-4 ${isSmsPopupClosing ? 'sms-backdrop-closing' : 'sms-backdrop'}`} onClick={closeSmsPopup}>
          <style>{`
            @keyframes sms-backdrop-in { from { opacity: 0; } to { opacity: 1; } }
            @keyframes sms-backdrop-out { from { opacity: 1; } to { opacity: 0; } }
            @keyframes sms-panel-in {
              0% { opacity: 0; transform: translateY(18px) scale(0.96); }
              60% { opacity: 1; transform: translateY(-2px) scale(1.005); }
              100% { opacity: 1; transform: translateY(0) scale(1); }
            }
            @keyframes sms-panel-out {
              from { opacity: 1; transform: translateY(0) scale(1); }
              to { opacity: 0; transform: translateY(14px) scale(0.96); }
            }
            .sms-backdrop { animation: sms-backdrop-in 0.22s ease-out both; }
            .sms-backdrop-closing { animation: sms-backdrop-out 0.21s ease-in both; }
            .sms-panel { animation: sms-panel-in 0.32s cubic-bezier(0.22, 1, 0.36, 1) both; will-change: transform, opacity; }
            .sms-panel-closing { animation: sms-panel-out 0.21s ease-in both; will-change: transform, opacity; }
            @media (prefers-reduced-motion: reduce) {
              .sms-backdrop, .sms-backdrop-closing, .sms-panel, .sms-panel-closing { animation-duration: 0.01s; }
            }
          `}</style>
          <div onClick={(e) => e.stopPropagation()} className={`w-full max-w-lg max-h-[92vh] flex flex-col rounded-[26px] border shadow-2xl overflow-hidden ${isSmsPopupClosing ? 'sms-panel-closing' : 'sms-panel'} ${isDark ? 'bg-[#16202F] border-slate-700' : 'bg-white border-slate-200'}`}>
            <div className="relative bg-gradient-to-r from-emerald-600 to-teal-600 px-5 py-4 text-white overflow-hidden shrink-0">
              <div className="absolute -right-8 -top-10 w-32 h-32 rounded-full bg-white/10" />
              <div className="absolute right-16 -bottom-12 w-24 h-24 rounded-full bg-white/10" />
              <div className="relative flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0"><MessageSquareText className="w-5 h-5" /></div>
                  <div>
                    <p className="text-[10px] font-black uppercase tracking-widest text-emerald-100">{isBn ? 'বার্তা তৈরি' : 'Message Generate'}</p>
                    <h3 className="text-base font-black leading-tight">{isBn ? 'পেন্ডিং SMS রিপোর্ট' : 'Pending SMS Report'}</h3>
                    <p className="text-[11px] text-emerald-50/90 mt-0.5">{currentUser?.outletName || ''}</p>
                  </div>
                </div>
                <button onClick={closeSmsPopup} aria-label={isBn ? 'বন্ধ করুন' : 'Close'} className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center shrink-0 cursor-pointer"><X className="w-4 h-4" /></button>
              </div>
              <div className="relative flex flex-wrap gap-1.5 mt-3">
                <span className="px-2.5 py-1 rounded-full bg-white/15 border border-white/20 text-[11px] font-bold">📌 {smsScope === 'NEAR_90' ? (isBn ? '৮০–৯০ দিন' : '80–90 days') : (isBn ? 'মোট পেন্ডিং' : 'Pending')}: {smsScopedItems.length}</span>
                <span className="px-2.5 py-1 rounded-full bg-white/15 border border-white/20 text-[11px] font-bold">📘 {isBn ? 'চেক বই' : 'Cheque'}: {smsScopedItems.filter((e) => e.type === 'CHEQUE').length}</span>
                <span className="px-2.5 py-1 rounded-full bg-white/15 border border-white/20 text-[11px] font-bold">💳 {isBn ? 'কার্ড' : 'Card'}: {smsScopedItems.filter((e) => e.type === 'CARD').length}</span>
              </div>
            </div>
            <div className="p-4 overflow-y-auto">
              <div className={`grid grid-cols-2 gap-1 p-1 rounded-full border mb-3 ${isDark ? 'bg-slate-900/70 border-slate-700' : 'bg-slate-100/80 border-slate-200'}`}>
                {([
                  { id: 'ALL_PENDING', label: isBn ? `সব পেন্ডিং (${smsPendingItems.length})` : `All pending (${smsPendingItems.length})` },
                  { id: 'NEAR_90', label: isBn ? `⏰ ৮০–৯০ দিন (${smsNear90Items.length})` : `⏰ 80–90 days (${smsNear90Items.length})` }
                ] as const).map((m) => (
                  <button key={m.id} type="button" onClick={() => handleSmsScopeChange(m.id)} aria-pressed={smsScope === m.id} className={`py-1.5 rounded-full text-[11px] font-extrabold cursor-pointer transition-all ${smsScope === m.id ? 'bg-emerald-600 text-white shadow-sm' : isDark ? 'text-slate-300 hover:bg-slate-800' : 'text-slate-600 hover:bg-white'}`}>{m.label}</button>
                ))}
              </div>
              <div className={`rounded-2xl border px-4 py-3.5 text-[13px] leading-relaxed whitespace-pre-wrap break-words ${isDark ? 'bg-[#0B2422] border-slate-700 text-slate-100' : 'bg-[#F4FAF8] border-teal-100 text-slate-800'}`}>{smsText.split(/(\*[^*\n]+\*)/g).map((part, i) => part.startsWith('*') && part.endsWith('*') && part.length > 2 ? <strong key={i} className="font-black">{part.slice(1, -1)}</strong> : <span key={i}>{part}</span>)}</div>
            </div>
            <div className={`flex items-center gap-2 px-4 py-3.5 border-t shrink-0 ${isDark ? 'border-slate-700' : 'border-slate-100'}`}>
              <button onClick={() => window.open(`https://wa.me/?text=${encodeURIComponent(smsText)}`, '_blank', 'noopener,noreferrer')} className="flex-1 py-2.5 rounded-full bg-[#25D366] hover:bg-[#1fb857] text-white text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer transition-colors"><MessageCircle className="w-4 h-4" />WhatsApp</button>
              <button onClick={handleCopySms} className="flex-1 py-2.5 rounded-full bg-gradient-to-r from-[#0B3B39] to-[#0F766E] hover:from-[#0E4A45] hover:to-[#0D9488] text-white text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer transition-all">{smsCopied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}{smsCopied ? (isBn ? 'কপি হয়েছে!' : 'Copied!') : (isBn ? 'কপি করুন' : 'Copy Message')}</button>
              <button onClick={closeSmsPopup} className={`px-4 py-2.5 rounded-full border text-xs font-bold cursor-pointer ${isDark ? 'border-slate-600 text-slate-200 hover:bg-slate-800' : 'border-slate-300 text-slate-700 hover:bg-slate-100'}`}>{isBn ? 'বন্ধ' : 'Close'}</button>
            </div>
          </div>
        </div>
      )}

      {/* Export Popup */}
      {isExportPopupOpen && (
        <div className={`fixed inset-0 z-[9999] flex items-center justify-center bg-slate-950/55 backdrop-blur-sm p-4 ${isExportPopupClosing ? 'export-backdrop-closing' : 'export-backdrop'}`} onClick={closeExportPopup}>
          <style>{`
            @keyframes export-backdrop-in { from { opacity: 0; } to { opacity: 1; } }
            @keyframes export-backdrop-out { from { opacity: 1; } to { opacity: 0; } }
            @keyframes export-panel-in {
              0% { opacity: 0; transform: translateY(18px) scale(0.96); }
              60% { opacity: 1; transform: translateY(-2px) scale(1.005); }
              100% { opacity: 1; transform: translateY(0) scale(1); }
            }
            @keyframes export-panel-out {
              from { opacity: 1; transform: translateY(0) scale(1); }
              to { opacity: 0; transform: translateY(14px) scale(0.96); }
            }
            .export-backdrop { animation: export-backdrop-in 0.22s ease-out both; }
            .export-backdrop-closing { animation: export-backdrop-out 0.21s ease-in both; }
            .export-panel { animation: export-panel-in 0.32s cubic-bezier(0.22, 1, 0.36, 1) both; will-change: transform, opacity; }
            .export-panel-closing { animation: export-panel-out 0.21s ease-in both; will-change: transform, opacity; }
            @media (prefers-reduced-motion: reduce) {
              .export-backdrop, .export-backdrop-closing, .export-panel, .export-panel-closing { animation-duration: 0.01s; }
            }
          `}</style>
          <div onClick={(e) => e.stopPropagation()} className={`w-full max-w-lg max-h-[92vh] flex flex-col rounded-[26px] border shadow-2xl ${isExportPopupClosing ? 'export-panel-closing' : 'export-panel'} ${isDark ? 'bg-[#16202F] border-slate-700' : 'bg-white border-slate-200'}`}>
            <div className="relative bg-gradient-to-r from-emerald-600 to-teal-600 px-5 py-4 text-white overflow-hidden shrink-0 rounded-t-[26px]">
              <div className="absolute -right-8 -top-10 w-32 h-32 rounded-full bg-white/10" />
              <div className="absolute right-16 -bottom-12 w-24 h-24 rounded-full bg-white/10" />
              <div className="relative flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0"><Download className="w-5 h-5" /></div>
                  <div>
                    <p className="text-[10px] font-black uppercase tracking-widest text-emerald-100">{isBn ? 'ডাউনলোড' : 'Download'}</p>
                    <h3 className="text-base font-black leading-tight">{isBn ? 'এক্সপোর্ট' : 'Export'}</h3>
                    <p className="text-[11px] text-emerald-50/90 mt-0.5">{currentUser?.outletName || ''}</p>
                  </div>
                </div>
                <button onClick={closeExportPopup} aria-label={isBn ? 'বন্ধ করুন' : 'Close'} className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center shrink-0 cursor-pointer"><X className="w-4 h-4" /></button>
              </div>
              <div className="relative flex flex-wrap gap-1.5 mt-3">
                <span className="px-2.5 py-1 rounded-full bg-white/15 border border-white/20 text-[11px] font-bold">📌 {isBn ? 'ডাউনলোড হবে' : 'Will download'}: {exportEntries.length}{isBn ? 'টি' : ''}</span>
                <span className="px-2.5 py-1 rounded-full bg-white/15 border border-white/20 text-[11px] font-bold">📘 {isBn ? 'চেক বই' : 'Cheque'}: {exportEntries.filter((e) => e.type === 'CHEQUE').length}</span>
                <span className="px-2.5 py-1 rounded-full bg-white/15 border border-white/20 text-[11px] font-bold">💳 {isBn ? 'কার্ড' : 'Card'}: {exportEntries.filter((e) => e.type === 'CARD').length}</span>
              </div>
            </div>

            <div className="p-4 overflow-y-auto space-y-4">
              {/* Scope */}
              <div>
                <p className={`text-[10px] font-black uppercase tracking-wider mb-1.5 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>{isBn ? 'কোন রেকর্ড' : 'Which records'}</p>
                <div className={`grid grid-cols-2 gap-1 p-1 rounded-full border ${isDark ? 'bg-slate-900/70 border-slate-700' : 'bg-slate-100/80 border-slate-200'}`}>
                  {([
                    { id: 'FILTERED', label: isBn ? `পেজে দেখানো (${filteredEntries.length})` : `Shown on page (${filteredEntries.length})` },
                    { id: 'ALL', label: isBn ? `সব রেকর্ড (${chequeCardEntries.length})` : `All records (${chequeCardEntries.length})` }
                  ] as const).map((m) => (
                    <button key={m.id} type="button" onClick={() => setExportScope(m.id)} className={`py-1.5 rounded-full text-[11px] font-extrabold cursor-pointer transition-all ${exportScope === m.id ? 'bg-emerald-600 text-white shadow-sm' : isDark ? 'text-slate-300 hover:bg-slate-800' : 'text-slate-600 hover:bg-white'}`}>{m.label}</button>
                  ))}
                </div>
              </div>

              {/* Search specific item */}
              <div className={`flex items-center gap-2 px-3 py-2 rounded-2xl border ${isDark ? 'bg-[#0B2422] border-slate-700' : 'bg-[#F4FAF8] border-slate-200'}`}>
                <Search className="w-3.5 h-3.5 text-teal-500 shrink-0" />
                <input value={exportSearch} onChange={(e) => setExportSearch(e.target.value)} placeholder={isBn ? 'নির্দিষ্ট আইটেম খুঁজুন — নাম / অ্যাকাউন্ট / মোবাইল' : 'Find a specific item — name / account / mobile'} className={`flex-1 bg-transparent outline-none text-xs font-semibold ${isDark ? 'text-slate-100 placeholder:text-slate-500' : 'text-slate-800 placeholder:text-slate-400'}`} />
                {exportSearch && <button type="button" onClick={() => setExportSearch('')} className="cursor-pointer"><X className="w-3.5 h-3.5 text-slate-400" /></button>}
              </div>

              {/* Type + Status */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <p className={`text-[10px] font-black uppercase tracking-wider mb-1.5 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>{isBn ? 'ধরন' : 'Type'}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {([
                      { id: 'ALL', label: isBn ? 'সব' : 'All' },
                      { id: 'CHEQUE', label: isBn ? '📘 চেক বই' : '📘 Cheque' },
                      { id: 'CARD', label: isBn ? '💳 কার্ড' : '💳 Card' }
                    ] as const).map((m) => (
                      <button key={m.id} type="button" onClick={() => setExportType(m.id)} className={`px-2.5 py-1.5 rounded-full text-[11px] font-bold border cursor-pointer transition-all ${exportType === m.id ? 'bg-emerald-600 border-emerald-600 text-white shadow-sm' : isDark ? 'border-slate-700 text-slate-300 hover:bg-slate-800' : 'border-slate-200 text-slate-600 hover:bg-slate-50'}`}>{m.label}</button>
                    ))}
                  </div>
                </div>
                <div>
                  <p className={`text-[10px] font-black uppercase tracking-wider mb-1.5 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>{isBn ? 'স্ট্যাটাস' : 'Status'}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {([
                      { id: 'ALL', label: isBn ? 'সব' : 'All' },
                      { id: 'RECEIVED', label: isBn ? 'পেন্ডিং' : 'Pending' },
                      { id: 'DELIVERED_TO_CUSTOMER', label: isBn ? 'ডেলিভার্ড' : 'Delivered' },
                      { id: 'VALIDITY_CROSS', label: isBn ? '৯০+ দিন' : '90+ days' },
                      { id: 'DESTROYED_EXPIRED', label: isBn ? 'ধ্বংসকৃত' : 'Destroyed' },
                      { id: 'RETURNED', label: isBn ? 'ফেরত' : 'Returned' }
                    ] as const).map((m) => (
                      <button key={m.id} type="button" onClick={() => setExportStatus(m.id)} className={`px-2.5 py-1.5 rounded-full text-[11px] font-bold border cursor-pointer transition-all ${exportStatus === m.id ? 'bg-emerald-600 border-emerald-600 text-white shadow-sm' : isDark ? 'border-slate-700 text-slate-300 hover:bg-slate-800' : 'border-slate-200 text-slate-600 hover:bg-slate-50'}`}>{m.label}</button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Date */}
              <div>
                <p className={`text-[10px] font-black uppercase tracking-wider mb-1.5 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>{isBn ? 'তারিখ অনুযায়ী (ঐচ্ছিক)' : 'By date (optional)'}</p>
                <div className={`grid grid-cols-3 gap-1 p-1 rounded-full border mb-2 ${isDark ? 'bg-slate-900/70 border-slate-700' : 'bg-slate-100/80 border-slate-200'}`}>
                  {([
                    { id: 'ALL', label: isBn ? 'সব তারিখ' : 'All dates' },
                    { id: 'SINGLE', label: isBn ? 'একটি তারিখ' : 'Single Date' },
                    { id: 'RANGE', label: isBn ? 'তারিখের রেঞ্জ' : 'Date Range' }
                  ] as const).map((m) => (
                    <button key={m.id} type="button" onClick={() => { setExportDateMode(m.id); setExportRangeStep('FROM'); }} className={`py-1.5 rounded-full text-[11px] font-extrabold cursor-pointer transition-all ${exportDateMode === m.id ? 'bg-emerald-600 text-white shadow-sm' : isDark ? 'text-slate-300 hover:bg-slate-800' : 'text-slate-600 hover:bg-white'}`}>{m.label}</button>
                  ))}
                </div>
                {exportDateMode !== 'ALL' && (
                  <>
                    <div className="flex flex-wrap gap-1.5 mb-2">
                      {([
                        { id: 'RECEIVED', label: isBn ? 'গ্রহণের তারিখ' : 'Received date' },
                        { id: 'DELIVERED', label: isBn ? 'ডেলিভারির তারিখ' : 'Delivery date' },
                        { id: 'DESTROYED', label: isBn ? 'ধ্বংসের তারিখ' : 'Destroyed date' }
                      ] as const).map((m) => (
                        <button key={m.id} type="button" onClick={() => setExportDateBasis(m.id)} className={`px-2.5 py-1.5 rounded-full text-[11px] font-bold border cursor-pointer transition-all ${exportDateBasis === m.id ? 'border-emerald-500 bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300' : isDark ? 'border-slate-700 text-slate-300' : 'border-slate-200 text-slate-600'}`}>{m.label}</button>
                      ))}
                    </div>
                    {exportDateMode === 'RANGE' && (
                      <div className="flex items-center gap-1.5 mb-2">
                        {([
                          { id: 'FROM', label: isBn ? 'থেকে' : 'From', value: exportFromDate },
                          { id: 'TO', label: isBn ? 'পর্যন্ত' : 'To', value: exportToDate }
                        ] as const).map((step) => (
                          <button key={step.id} type="button" onClick={() => setExportRangeStep(step.id)} className={`flex-1 px-2 py-1.5 rounded-full text-[11px] font-bold border cursor-pointer truncate ${exportRangeStep === step.id ? 'border-emerald-500 bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300' : isDark ? 'border-slate-700 text-slate-300' : 'border-slate-200 text-slate-600'}`}>{step.label}: {step.value || '—'}</button>
                        ))}
                      </div>
                    )}
                    <CustomDatePicker
                      value={exportDateMode === 'SINGLE' ? exportSingleDate : exportRangeStep === 'FROM' ? exportFromDate : exportToDate}
                      onChange={(d) => {
                        if (exportDateMode === 'SINGLE') setExportSingleDate(d);
                        else if (exportRangeStep === 'FROM') { setExportFromDate(d); setExportRangeStep('TO'); }
                        else setExportToDate(d);
                      }}
                      label={exportDateMode === 'SINGLE' ? (isBn ? 'তারিখ বেছে নিন' : 'Pick a date') : exportRangeStep === 'FROM' ? (isBn ? 'শুরুর তারিখ বেছে নিন' : 'Pick start date') : (isBn ? 'শেষের তারিখ বেছে নিন' : 'Pick end date')}
                      isDark={isDark}
                    />
                  </>
                )}
              </div>

              {/* Formats */}
              <div>
                <p className={`text-[10px] font-black uppercase tracking-wider mb-1.5 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>{isBn ? 'ফাইল ফরম্যাট বেছে নিন' : 'Choose file format'}</p>
                {exportEntries.length === 0 && (
                  <p className="text-[11px] font-semibold text-rose-500 mb-2">{isBn ? 'এই ফিল্টারে কোনো রেকর্ড নেই — ফিল্টার বদলে দেখুন।' : 'No records match these filters — try changing them.'}</p>
                )}
                <div className="grid grid-cols-2 gap-2">
                  {([
                    { id: 'excel', label: 'Excel', ext: '.xls', icon: FileSpreadsheet, color: 'text-emerald-500 bg-emerald-50 dark:bg-emerald-500/10' },
                    { id: 'csv', label: 'CSV', ext: '.csv', icon: FileText, color: 'text-teal-500 bg-teal-50 dark:bg-teal-500/10' },
                    { id: 'pdf', label: 'PDF', ext: '.pdf', icon: Printer, color: 'text-rose-500 bg-rose-50 dark:bg-rose-500/10' },
                    { id: 'word', label: 'Word', ext: '.doc', icon: FileText, color: 'text-blue-500 bg-blue-50 dark:bg-blue-500/10' },
                    { id: 'txt', label: isBn ? 'টেক্সট' : 'Text', ext: '.txt', icon: FileText, color: 'text-slate-500 bg-slate-100 dark:bg-slate-800' },
                    { id: 'json', label: 'JSON', ext: '.json', icon: Braces, color: 'text-amber-500 bg-amber-50 dark:bg-amber-500/10' }
                  ] as const).map((item) => {
                    const Icon = item.icon;
                    return (
                      <button key={item.id} type="button" disabled={exportEntries.length === 0} onClick={() => handleExportFormat(item.id)} className={`flex items-center gap-2.5 px-3 py-2.5 rounded-2xl border text-left transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed hover:-translate-y-px hover:shadow-sm active:scale-[0.98] ${isDark ? 'border-slate-700 hover:bg-slate-800' : 'border-slate-200 hover:bg-slate-50'}`}>
                        <span className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${item.color}`}><Icon className="w-4 h-4" /></span>
                        <span className={`flex-1 text-xs font-bold ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>{item.label}</span>
                        <span className={`text-[10px] font-mono ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>{item.ext}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className={`flex items-center justify-between gap-2 px-4 py-3.5 border-t shrink-0 rounded-b-[26px] ${isDark ? 'border-slate-700' : 'border-slate-100'}`}>
              <p className={`text-[11px] font-bold ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{isBn ? `মোট ${exportEntries.length}টি রেকর্ড ডাউনলোড হবে` : `${exportEntries.length} record(s) will download`}</p>
              <button onClick={closeExportPopup} className={`px-4 py-2.5 rounded-full border text-xs font-bold cursor-pointer ${isDark ? 'border-slate-600 text-slate-200 hover:bg-slate-800' : 'border-slate-300 text-slate-700 hover:bg-slate-100'}`}>{isBn ? 'বন্ধ' : 'Close'}</button>
            </div>
          </div>
        </div>
      )}

      {/* Physical Destruction Modal with Date Picker (User Request) */}
      {destroyPromptEntry && (
        <DestructionModal
          entry={destroyPromptEntry}
          onClose={() => setDestroyPromptEntry(null)}
          onConfirm={handleConfirmDestruction}
          isDark={isDark}
          daysInVault={getDaysInVault(destroyPromptEntry.receivedDate)}
        />
      )}

      {/* Slip / Detail Modal */}
      {selectedEntry && (
        <div onClick={closeViewPopup} className={`fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#03201E]/60 backdrop-blur-xs no-print ${isViewPopupClosing ? 'view-backdrop-closing' : 'view-backdrop'}`}>
          <style>{`
            @keyframes view-backdrop-in { from { opacity: 0; } to { opacity: 1; } }
            @keyframes view-backdrop-out { from { opacity: 1; } to { opacity: 0; } }
            @keyframes view-panel-in {
              0% { opacity: 0; transform: translateY(18px) scale(0.96); }
              60% { opacity: 1; transform: translateY(-2px) scale(1.005); }
              100% { opacity: 1; transform: translateY(0) scale(1); }
            }
            @keyframes view-panel-out {
              from { opacity: 1; transform: translateY(0) scale(1); }
              to { opacity: 0; transform: translateY(14px) scale(0.96); }
            }
            .view-backdrop { animation: view-backdrop-in 0.22s ease-out both; }
            .view-backdrop-closing { animation: view-backdrop-out 0.21s ease-in both; }
            .view-panel { animation: view-panel-in 0.32s cubic-bezier(0.22, 1, 0.36, 1) both; will-change: transform, opacity; }
            .view-panel-closing { animation: view-panel-out 0.21s ease-in both; will-change: transform, opacity; }
            @media (prefers-reduced-motion: reduce) {
              .view-backdrop, .view-backdrop-closing, .view-panel, .view-panel-closing { animation-duration: 0.01s; }
            }
          `}</style>
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-lg rounded-3xl border shadow-2xl p-6 ${isViewPopupClosing ? 'view-panel-closing' : 'view-panel'} ${
              isDark
                ? 'bg-[#0F3330] border-slate-700 text-white'
                : 'bg-white border-slate-200 text-slate-900'
            }`}
          >
            <div className="flex items-center justify-between border-b pb-4 mb-4 border-slate-200 dark:border-slate-700">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-2xl bg-teal-500/10 text-teal-600 dark:text-teal-400 flex items-center justify-center font-bold">
                  {selectedEntry.type === 'CHEQUE' ? <BookOpen className="w-5 h-5" /> : <CreditCard className="w-5 h-5" />}
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-900 dark:text-white">
                    {selectedEntry.type === 'CHEQUE' ? (isBn ? 'চেক বই চালানের স্লিপ' : 'Cheque Book Consignment Slip') : (isBn ? 'ডেবিট কার্ড ডেলিভারি স্লিপ' : 'Debit Card Delivery Slip')}
                  </h3>
                  <p className="text-[11px] font-mono font-bold text-slate-500 dark:text-slate-400">{selectedEntry.id}</p>
                </div>
              </div>
              <button
                onClick={closeViewPopup}
                className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2.5 p-3.5 rounded-2xl bg-[#F4FAF8] dark:bg-[#0B2422] border border-slate-200 dark:border-slate-800">
                <div>
                  <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 block">{isBn ? 'নাম / অ্যাকাউন্ট টাইটেল:' : 'Name / Account Title:'}</span>
                  <span className="font-extrabold text-slate-900 dark:text-white text-xs">
                    {selectedEntry.type === 'CHEQUE' ? selectedEntry.accountTitle : selectedEntry.cardName}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 block">{isBn ? 'অ্যাকাউন্ট নম্বর:' : 'Account Number:'}</span>
                  <span className="font-mono font-extrabold text-slate-900 dark:text-white text-xs">{selectedEntry.accountNumber}</span>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 block">{isBn ? 'মোবাইল নম্বর (BD):' : 'Mobile Number (BD):'}</span>
                  <span className="font-extrabold text-teal-700 dark:text-teal-400 text-xs">{selectedEntry.mobileNumber}</span>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 block">{isBn ? 'গ্রহণের তারিখ:' : 'Received Date:'}</span>
                  <span className="font-extrabold text-slate-900 dark:text-white text-xs">{selectedEntry.receivedDate}</span>
                </div>
                <div className="col-span-2 pt-1 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
                  <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">{isBn ? 'ভল্ট ও স্ট্যাটাস ট্র্যাকিং:' : 'Vault & Status Tracking:'}</span>
                  <span className={`px-2 py-0.5 rounded-md font-mono font-black text-xs ${
                    selectedEntry.status === 'DELIVERED_TO_CUSTOMER'
                      ? 'bg-teal-500/15 text-teal-800 dark:text-teal-300 border border-teal-500/30'
                      : selectedEntry.status === 'DESTROYED_EXPIRED'
                      ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/30'
                      : 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/30'
                  }`}>
                    {selectedEntry.status === 'DELIVERED_TO_CUSTOMER'
                      ? (isBn ? `ডেলিভার্ড: ${selectedEntry.deliveryDate || selectedEntry.receivedDate}` : `DELIVERED: ${selectedEntry.deliveryDate || selectedEntry.receivedDate}`)
                      : selectedEntry.status === 'DESTROYED_EXPIRED'
                      ? (isBn ? `ধ্বংসের তারিখ: ${selectedEntry.destroyedAt || 'রেকর্ড করা হয়েছে'}` : `DESTROYED ON: ${selectedEntry.destroyedAt || 'Recorded'}`)
                      : (isBn ? `ভল্টে ${getDaysInVault(selectedEntry.receivedDate)} দিন (পেন্ডিং)` : `${getDaysInVault(selectedEntry.receivedDate)} Days in Vault (Pending)`)}
                  </span>
                </div>
              </div>

              {selectedEntry.type === 'CHEQUE' && (
                <div className="p-3.5 rounded-2xl bg-teal-500/10 border border-teal-500/20 text-teal-800 dark:text-teal-300">
                  <div className="flex justify-between items-center mb-1">
                    <span className="font-bold">{isBn ? 'চেক বইয়ের বিবরণ:' : 'Cheque Book Details:'}</span>
                    <span className="px-2 py-0.5 rounded-full bg-[#0F766E] text-white font-bold text-[10px]">
                      {(selectedEntry as ChequeBookRecord).leafCount} {isBn ? 'পাতা (LVS)' : 'Leaves (LVS)'}
                    </span>
                  </div>
                  <div className="font-mono text-xs">
                    {isBn ? 'শুরুর CCH:' : 'Start CCH:'} <span className="font-bold">{(selectedEntry as ChequeBookRecord).startCchNumber}</span>
                  </div>
                  <div className="font-mono text-xs">
                    {isBn ? 'শেষের CCH:' : 'End CCH:'} <span className="font-bold">{(selectedEntry as ChequeBookRecord).endCchNumber}</span>
                  </div>
                </div>
              )}

                           {selectedEntry.type === 'CARD' && (
                <div className="space-y-2">
                  <div className="p-3.5 rounded-2xl bg-teal-500/10 border border-teal-500/20 text-teal-800 dark:text-teal-300">
                    <div className="flex justify-between items-center">
                      <span className="font-bold">{isBn ? 'কার্ড প্রোডাক্ট:' : 'Card Product:'}</span>
                      <span className="px-2 py-0.5 rounded-full bg-[#0F766E] text-white font-bold text-[10px]">
                        {(selectedEntry as DebitCardRecord).cardType || (isBn ? 'VISA ডেবিট' : 'VISA Debit')}
                      </span>
                    </div>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-[#F4FAF8] dark:bg-[#0B2422] border border-slate-200 dark:border-slate-800">
                    <p className="text-[10px] font-bold uppercase text-slate-500">
                      {isBn ? 'ডেবিট কার্ড নম্বর' : 'Debit Card Number'}
                    </p>
                                        <div className="mt-1 flex items-center justify-between gap-2">
                      <p className="text-sm font-extrabold font-mono tracking-widest text-slate-900 dark:text-white">
                        {(selectedEntry as DebitCardRecord).cardNumber
                          ? showFullCardNumber
                            ? (selectedEntry as DebitCardRecord).cardNumber!.replace(/(\d{4})(?=\d)/g, '$1 ')
                            : `**** **** **** ${(selectedEntry as DebitCardRecord).cardNumber!.slice(-4)}`
                          : `**** **** **** ${(selectedEntry as DebitCardRecord).cardLast4 || '----'}`}
                      </p>
                      {(selectedEntry as DebitCardRecord).cardNumber && (
                        <button
                          type="button"
                          onClick={() => setShowFullCardNumber((v) => !v)}
                          title={showFullCardNumber ? (isBn ? 'কার্ড নম্বর লুকান' : 'Hide card number') : (isBn ? 'সম্পূর্ণ কার্ড নম্বর দেখান' : 'Show full card number')}
                          className="p-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          {showFullCardNumber ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      )}
                    </div>
                                       {(selectedEntry as DebitCardRecord).ccv && (
                      <div className="mt-2 flex items-center gap-2">
                        <span className="text-[10px] font-bold uppercase text-slate-500">CCV:</span>
                        <span className="text-sm font-extrabold font-mono tracking-widest text-slate-900 dark:text-white">
                          {showFullCardNumber ? (selectedEntry as DebitCardRecord).ccv : '***'}
                        </span>
                      </div>
                    )}
                    <p className="mt-1 text-[10px] text-slate-500">
                      {isBn ? 'কার্ড নম্বর ও CCV দেখাতে বা লুকাতে চোখের আইকনে ক্লিক করুন।' : 'Click the eye icon to show or hide the card number and CCV.'}
                    </p>
                  </div>
                </div>
              )}

              <div className="p-3.5 rounded-2xl bg-[#F4FAF8] dark:bg-[#0B2422] border border-slate-200 dark:border-slate-800 space-y-1.5 font-medium">
                <div className="flex justify-between">
                  <span className="text-slate-600 dark:text-slate-400">{isBn ? 'স্টেশন আউটলেট:' : 'Station Outlet:'}</span>
                  <span className="font-bold text-slate-900 dark:text-white">{selectedEntry.outletName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600 dark:text-slate-400">{isBn ? 'রেকর্ড করেছেন AFO:' : 'Recorded By AFO:'}</span>
                  <span className="font-bold text-slate-900 dark:text-white">{selectedEntry.userName}</span>
                </div>
                {selectedEntry.status === 'DESTROYED_EXPIRED' && selectedEntry.destructionReason && (
                  <div className="flex justify-between text-rose-600 dark:text-rose-400">
                    <span className="font-bold">{isBn ? 'ধ্বংসের কারণ:' : 'Destruction Reason:'}</span>
                    <span className="font-semibold">{selectedEntry.destructionReason}</span>
                  </div>
                )}
                {selectedEntry.notes && (
                  <div className="pt-1.5 border-t border-slate-200 dark:border-slate-800 text-[11px] text-slate-600 dark:text-slate-400">
                    <span className="font-bold text-slate-800 dark:text-slate-200">{isBn ? 'নোট:' : 'Notes:'}</span> {selectedEntry.notes}
                  </div>
                )}
              </div>
            </div>

            <div className="flex justify-between items-center mt-5 pt-3 border-t dark:border-slate-700">
              <button
                onClick={handlePrintSlip}
                className={`px-4 py-2 rounded-xl text-xs font-bold border flex items-center gap-1.5 cursor-pointer shadow-xs transition-all ${
                  isDark
                    ? 'border-slate-600 text-white bg-slate-800 hover:bg-slate-700'
                    : 'border-slate-300 text-slate-800 bg-[#F4FAF8] hover:bg-slate-100'
                }`}
              >
                <Printer className="w-4 h-4 text-teal-600" />
                <span>{isBn ? 'স্লিপ প্রিন্ট করুন' : 'Print Slip'}</span>
              </button>

              <button
                onClick={closeViewPopup}
                className="px-5 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-[#0B3B39] to-[#0F766E] hover:from-[#0E4A45] hover:to-[#0D9488] text-white shadow-md cursor-pointer"
              >
                {isBn ? 'বন্ধ করুন' : 'Close'}
              </button>
            </div>
          </div>
        </div>
      )}

            {/* Undo delete bar */}
      {undoEntry && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 w-[calc(100%-2rem)] max-w-md no-print">
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600 text-white shadow-2xl shadow-teal-600/40 border border-white/25">
            <div className="flex items-center gap-3 px-4 py-3">
              <span className="shrink-0 w-10 h-10 rounded-full bg-white text-teal-700 flex items-center justify-center text-sm font-black shadow-inner">
                {undoSeconds}s
              </span>
              <span className="flex-1 min-w-0 text-sm font-extrabold leading-snug drop-shadow-sm truncate">
                {isBn ? 'রেকর্ডটি মুছে ফেলা হয়েছে' : 'Record deleted'} — {undoEntry.type === 'CHEQUE' ? undoEntry.accountTitle : undoEntry.cardName}
              </span>
              <button
                type="button"
                onClick={dismissUndo}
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

      {/* Hidden Printable A4 Slip Voucher */}
      <PrintableSlipSection entry={selectedEntry} />
    </div>
  );
};
