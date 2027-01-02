import React, { useState, useMemo, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import {
  Search,
  Plus,
  X,
  Check,
  Wallet,
  Landmark,
  CreditCard,
  Users,
  Banknote,
  ArrowDownCircle,
  ArrowUpCircle,
  RefreshCcw,
  Trash2,
  Tag,
  ChevronDown,
  Copy,
  Building2
} from 'lucide-react';
import { SegregationTransactionType } from '../../types';

type DenomKey = 'note1' | 'note2' | 'note5' | 'note10' | 'note20' | 'note50' | 'note100' | 'note200' | 'note500' | 'note1000';

const DENOM_LEFT: { key: DenomKey; value: number }[] = [
  { key: 'note1', value: 1 },
  { key: 'note2', value: 2 },
  { key: 'note5', value: 5 },
  { key: 'note10', value: 10 },
  { key: 'note20', value: 20 }
];
const DENOM_RIGHT: { key: DenomKey; value: number }[] = [
  { key: 'note50', value: 50 },
  { key: 'note100', value: 100 },
  { key: 'note200', value: 200 },
  { key: 'note500', value: 500 },
  { key: 'note1000', value: 1000 }
];

const TX_TYPES: {
  id: SegregationTransactionType;
  label: string;
  bnLabel: string;
  short: string;
  bnShort: string;
  icon: React.ElementType;
}[] = [
  {
    id: 'CD',
    label: 'Cash Deposit',
    bnLabel: 'নগদ জমা',
    short: 'Deposit',
    bnShort: 'জমা',
    icon: ArrowDownCircle
  },
  {
    id: 'CW',
    label: 'Cash Withdraw',
    bnLabel: 'নগদ উত্তোলন',
    short: 'Withdraw',
    bnShort: 'উত্তোলন',
    icon: ArrowUpCircle
  },
  {
    id: 'ID',
    label: 'Initial Deposit',
    bnLabel: 'প্রাথমিক জমা',
    short: 'Init',
    bnShort: 'প্রাথমিক',
    icon: Wallet
  },
  {
    id: 'LD',
    label: 'Loan Disbursement',
    bnLabel: 'লোন বিতরণ',
    short: 'Loan',
    bnShort: 'লোন',
    icon: Banknote
  },
  {
    id: 'LR',
    label: 'Loan Repayment',
    bnLabel: 'লোন পরিশোধ',
    short: 'Repay',
    bnShort: 'পরিশোধ',
    icon: RefreshCcw
  },
  {
    id: 'BC',
    label: 'Bill Collection',
    bnLabel: 'বিল সংগ্রহ',
    short: 'Bill',
    bnShort: 'বিল',
    icon: CreditCard
  }
];

// Charge Slabs — applicable only for CD (Cash Deposit) & CW (Cash Withdraw)
const CHARGE_SLABS: { min: number; max: number | null; amount?: number; percent?: number }[] = [
  { min: 1, max: 5000, amount: 10 },
  { min: 5001, max: 10000, amount: 20 },
  { min: 10001, max: 15000, amount: 25 },
  { min: 15001, max: 25000, amount: 50 },
  { min: 25001, max: 35000, amount: 70 },
  { min: 35001, max: 100000, amount: 100 },
  { min: 100001, max: 300000, amount: 200 },
  { min: 300001, max: null, percent: 0.001 }
];

const calculateSlabCharge = (amount: number): number => {
  if (amount <= 0) return 0;
  const slab = CHARGE_SLABS.find((s) => amount >= s.min && (s.max === null || amount <= s.max));
  if (!slab) return 0;
  if (slab.percent) return Math.round(amount * slab.percent);
  return slab.amount || 0;
};
const emptyDenoms = (): Record<DenomKey, number> => ({
  note1: 0, note2: 0, note5: 0, note10: 0, note20: 0,
  note50: 0, note100: 0, note200: 0, note500: 0, note1000: 0
});

interface UnifiedAccount {
  source: 'LOAN_ACCOUNT' | 'CHEQUE_CARD' | 'CUSTOMER_ACCOUNT';
  id: string;
  accountNumber: string;
  accountTitle: string;
  mobileNumber: string;
  categoryLabel: string;
}

export const DenominationSegregationView: React.FC = () => {
    const {
    currentUser,
    userPreferences,
    loanRecords,
    chequeCardEntries,
    customerAccounts,
    segregationRecords,
    addCustomerAccount,
    addSegregationRecord,
    showToast,
    outlets
  } = useApp();

  const isDark = (userPreferences.theme === 'dark' || userPreferences.theme === 'sapphire');
  const isBn = userPreferences.language === 'bn';
  const bnCategoryLabel = (raw?: string) => {
    if (!isBn || !raw) return raw;
    const map: Record<string, string> = {
      'LOAN ACCOUNT': 'লোন অ্যাকাউন্ট', 'CHEQUE BOOK': 'চেক বই',
      'DEBIT/CREDIT CARD': 'ডেবিট/ক্রেডিট কার্ড', 'EXTERNAL ACCOUNT': 'বাহিরের অ্যাকাউন্ট',
      SAVINGS: 'সেভিংস', CURRENT: 'কারেন্ট'
    };
    return map[raw] || raw;
  };

    // ---------- Calculator State ----------
   const [activeType, setActiveType] = useState<SegregationTransactionType>(() => {
    const saved = localStorage.getItem('lastSegregationType');
    return (saved as SegregationTransactionType) || 'CD';
  });
    useEffect(() => {
    localStorage.setItem('lastSegregationType', activeType);
  }, [activeType]);
  const [denoms, setDenoms] = useState<Record<DenomKey, number>>(emptyDenoms());
  const [chargeApplied, setChargeApplied] = useState(false);
  const [showChargeSheet, setShowChargeSheet] = useState(false);
   const [returnAmount, setReturnAmount] = useState(0);
  const [copiedFeedback, setCopiedFeedback] = useState(false);
    const [note, setNote] = useState('');
    const [bearerName, setBearerName] = useState('');
    const [showReturnPopup, setShowReturnPopup] = useState(false);
  const [returnDenoms, setReturnDenoms] = useState<Record<DenomKey, number>>(emptyDenoms());
    const [crossOutletId, setCrossOutletId] = useState('');
  const [crossOutletDirection, setCrossOutletDirection] = useState<'HERE' | 'THERE'>('HERE');
  const [crossOutletSearch, setCrossOutletSearch] = useState('');
  const [crossOutletDropdownOpen, setCrossOutletDropdownOpen] = useState(false);
    const [isChangeMode, setIsChangeMode] = useState(false);
  const [showChangePopup, setShowChangePopup] = useState(false);
  const [changeReceivedDenoms, setChangeReceivedDenoms] = useState<Record<DenomKey, number>>(emptyDenoms());
  
  // ---------- Account Search State ----------
  const [searchTerm, setSearchTerm] = useState('');
  const [searchTab, setSearchTab] = useState<'ALL' | 'SAVINGS' | 'LOAN' | 'CARDS'>('ALL');
  const [selectedAccount, setSelectedAccount] = useState<UnifiedAccount | null>(null);
    const [showAddCustomer, setShowAddCustomer] = useState(true);
  const [newCustAccNo, setNewCustAccNo] = useState('');
  const [newCustTitle, setNewCustTitle] = useState('');
  const [newCustMobile, setNewCustMobile] = useState('');
   const [newCustCategory, setNewCustCategory] = useState<'SAVINGS' | 'CURRENT'>('CURRENT');
  
  const crossOutlet = outlets.find((o) => o.id === crossOutletId);
  const filteredCrossOutlets = useMemo(() => {
    const term = crossOutletSearch.trim().toLowerCase();
    const list = outlets.filter((o) => o.id !== currentUser?.outletId);
    if (!term) return list;
    return list.filter((o) => o.name.toLowerCase().includes(term) || o.code?.toLowerCase().includes(term));
  }, [outlets, crossOutletSearch, currentUser]);

  // ---------- Derived: Totals ----------
  const totalReceivedAmount = useMemo(() => {
    return [...DENOM_LEFT, ...DENOM_RIGHT].reduce((sum, d) => sum + denoms[d.key] * d.value, 0);
  }, [denoms]);

  const totalPieces = useMemo(() => {
    return [...DENOM_LEFT, ...DENOM_RIGHT].reduce((sum, d) => sum + denoms[d.key], 0);
  }, [denoms]);
  
  const returnDenomTotal = useMemo(() => {
    return [...DENOM_LEFT, ...DENOM_RIGHT].reduce((sum, d) => sum + returnDenoms[d.key] * d.value, 0);
  }, [returnDenoms]);
  
  const changeReceivedTotal = useMemo(() => {
    return [...DENOM_LEFT, ...DENOM_RIGHT].reduce((sum, d) => sum + changeReceivedDenoms[d.key] * d.value, 0);
  }, [changeReceivedDenoms]);

  const handleChangeReceivedDenomChange = (key: DenomKey, value: string) => {
    const num = parseInt(value, 10);
    setChangeReceivedDenoms((prev) => ({ ...prev, [key]: isNaN(num) ? 0 : Math.max(0, num) }));
  };

    const chargeIsApplicable = activeType === 'CD' || activeType === 'CW';

  const computedChargeAmount = useMemo(() => {
    if (!chargeIsApplicable || !chargeApplied) return 0;
    return calculateSlabCharge(totalReceivedAmount);
  }, [chargeIsApplicable, chargeApplied, totalReceivedAmount]);

  const actualAmount = useMemo(() => {
    return Math.max(0, totalReceivedAmount - returnAmount - computedChargeAmount);
  }, [totalReceivedAmount, returnAmount, computedChargeAmount]);

    // ---------- Derived: Top Summary Cards ----------
  const summaryByType = useMemo(() => {
    const todayStr = new Date().toLocaleDateString('en-CA');
    const scoped = segregationRecords.filter(
      (r) =>
        (!currentUser || r.userId === currentUser.id) &&
        new Date(r.createdAt).toLocaleDateString('en-CA') === todayStr
    );
        const map: Record<SegregationTransactionType, { amount: number; count: number }> = {
      CD: { amount: 0, count: 0 },
      CW: { amount: 0, count: 0 },
      ID: { amount: 0, count: 0 },
      LD: { amount: 0, count: 0 },
      LR: { amount: 0, count: 0 },
      BC: { amount: 0, count: 0 },
      CHG: { amount: 0, count: 0 }
    };
        scoped.forEach((r) => {
      map[r.transactionType].amount += r.actualAmount;
      map[r.transactionType].count += 1;
    });
    return map;
  }, [segregationRecords, currentUser]);

    // Total charge amount collected from CD (Cash Deposit) transactions only — today only
  const totalChargeAmount = useMemo(() => {
    const todayStr = new Date().toLocaleDateString('en-CA');
    return segregationRecords
      .filter(
        (r) =>
          (!currentUser || r.userId === currentUser.id) &&
          r.transactionType === 'CD' &&
          new Date(r.createdAt).toLocaleDateString('en-CA') === todayStr
      )
      .reduce((sum, r) => sum + (r.chargeAmount || 0), 0);
  }, [segregationRecords, currentUser]);
  // ---------- Derived: Unified Account Search Results ----------
  const searchResults = useMemo((): UnifiedAccount[] => {
    const term = searchTerm.trim().toLowerCase();
    let list: UnifiedAccount[] = [];

    if (searchTab === 'ALL' || searchTab === 'LOAN') {
      loanRecords
        .filter((l) => !currentUser || l.outletId === currentUser.outletId)
        .forEach((l) => {
          list.push({
            source: 'LOAN_ACCOUNT',
            id: l.id,
            accountNumber: l.loanAccountNumber,
            accountTitle: l.customerName,
            mobileNumber: l.mobileNumber,
            categoryLabel: 'LOAN ACCOUNT'
          });
        });
    }
    if (searchTab === 'ALL' || searchTab === 'CARDS') {
      chequeCardEntries
        .filter((c) => !currentUser || c.outletId === currentUser.outletId)
        .forEach((c: any) => {
          list.push({
            source: 'CHEQUE_CARD',
            id: c.id,
            accountNumber: c.accountNumber,
            accountTitle: c.accountTitle || c.cardName || (isBn ? 'গ্রাহক' : 'Customer'),
            mobileNumber: c.mobileNumber,
            categoryLabel: c.type === 'CHEQUE' ? 'CHEQUE BOOK' : 'DEBIT/CREDIT CARD'
          });
        });
    }
    if (searchTab === 'ALL' || searchTab === 'SAVINGS') {
      customerAccounts
        .filter((a) => !currentUser || a.outletId === currentUser.outletId)
        .forEach((a) => {
                    list.push({
            source: 'CUSTOMER_ACCOUNT',
            id: a.id,
            accountNumber: a.accountNumber,
            accountTitle: a.accountTitle,
            mobileNumber: a.mobileNumber,
            categoryLabel: a.isOutsideOutlet ? 'EXTERNAL ACCOUNT' : a.accountCategory
          });
        });
    }

    if (!term) return list.slice(0, 8);
    return list.filter(
      (a) =>
        a.accountNumber.toLowerCase().includes(term) ||
        a.accountTitle.toLowerCase().includes(term) ||
        a.mobileNumber.toLowerCase().includes(term)
    );
  }, [searchTerm, searchTab, loanRecords, chequeCardEntries, customerAccounts, currentUser, isBn]);
  
  // ---------- Handlers ----------
   const ALL_DENOM_KEYS: DenomKey[] = [...DENOM_LEFT, ...DENOM_RIGHT].map((d) => d.key);

  const handleReturnDenomChange = (key: DenomKey, value: string) => {
    const capped = value.slice(0, 5);
    const num = Math.max(0, parseInt(capped || '0', 10) || 0);
    setReturnDenoms((prev) => {
      const updated = { ...prev, [key]: num };
      const newTotal = [...DENOM_LEFT, ...DENOM_RIGHT].reduce((sum, d) => sum + updated[d.key] * d.value, 0);
      setReturnAmount(newTotal);
      return updated;
    });
  };

  const handleDenomChange = (key: DenomKey, value: string) => {
    const capped = value.slice(0, 5);
    const num = Math.max(0, parseInt(capped || '0', 10) || 0);
    setDenoms((prev) => ({ ...prev, [key]: num }));
  };

    const handleDenomKeyDown = (e: React.KeyboardEvent<HTMLInputElement>, key: DenomKey) => {
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
      return;
    }
    if (e.key !== 'Enter') return;
    e.preventDefault();
    const idx = ALL_DENOM_KEYS.indexOf(key);
    const nextKey = ALL_DENOM_KEYS[idx + 1];
    if (nextKey) {
      const nextInput = document.getElementById(`denom-input-${nextKey}`) as HTMLInputElement | null;
      nextInput?.focus();
      nextInput?.select();
    }
  };

  const handleReturnAmountKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
    }
  };

                  const handleClear = () => {
    setDenoms(emptyDenoms());
    setChargeApplied(false);
    setShowChargeSheet(false);
    setReturnAmount(0);
    setReturnDenoms(emptyDenoms());
        setNote('');
    setBearerName('');
    setCrossOutletId('');
    setCrossOutletDirection('HERE');
    setIsChangeMode(false);
    setShowChangePopup(false);
    setChangeReceivedDenoms(emptyDenoms());
  };
    const handleCopyAmount = () => {
    if (actualAmount <= 0) return;
    navigator.clipboard.writeText(String(actualAmount));
    showToast({
  message: isBn
    ? `৳${actualAmount.toLocaleString()} টাকা কপি হয়েছে!`
    : `Amount ৳${actualAmount.toLocaleString()} copied!`,
  type: 'success'
});
    setCopiedFeedback(true);
    setTimeout(() => setCopiedFeedback(false), 2000);
  };

   const handleAddCustomer = () => {
    if (!newCustAccNo.trim() && !newCustTitle.trim() && !newCustMobile.trim()) {
      showToast({
  message: isBn
    ? 'অন্তত একটি তথ্য দিন: অ্যাকাউন্ট নম্বর, নাম অথবা মোবাইল নম্বর।'
    : 'Please enter at least one of: Account Number, Title, or Mobile Number.',
  type: 'error'
});
      return;
    }
    const created = addCustomerAccount({
      accountNumber: newCustAccNo,
      accountTitle: newCustTitle,
      mobileNumber: newCustMobile,
      accountCategory: newCustCategory
    });
    setSelectedAccount({
      source: 'CUSTOMER_ACCOUNT',
      id: created.id,
      accountNumber: created.accountNumber,
      accountTitle: created.accountTitle,
      mobileNumber: created.mobileNumber,
      categoryLabel: created.accountCategory
    });
    setNewCustAccNo('');
    setNewCustTitle('');
    setNewCustMobile('');
    setShowAddCustomer(false);
  };

    const handleSave = () => {
    if (isChangeMode) {
      if (changeReceivedTotal <= 0) {
        showToast({
  message: isBn
    ? 'গ্রাহকের কাছ থেকে প্রাপ্ত নোটের হিসাব দিন।'
    : 'Please enter the denomination received from customer.',
  type: 'error'
});
        return;
      }
      if (changeReceivedTotal !== totalReceivedAmount) {
        showToast({
  message: isBn
    ? 'প্রাপ্ত টাকা এবং প্রদত্ত টাকার পরিমাণ অবশ্যই সমান হতে হবে।'
    : 'Received amount and Given amount must match exactly.',
  type: 'error'
});
        return;
      }
      addSegregationRecord({
        transactionType: 'CHG',
        denominations: denoms,
        changeReceivedDenominations: changeReceivedDenoms,
        totalReceivedAmount: changeReceivedTotal,
        chargeApplied: false,
        chargeAmount: 0,
        returnAmount: 0,
        actualAmount: changeReceivedTotal,
        linkedAccountSource: 'CUSTOMER_ACCOUNT',
        linkedAccountId: '',
        accountNumber: 'N/A',
                accountTitle: 'Cash Change',
        customerName: 'Walk-in Customer',
        mobileNumber: '',
        notes: note.trim() || undefined,
        crossOutletId: crossOutletId || undefined,
        crossOutletDirection: crossOutletId ? crossOutletDirection : undefined
      });
      handleClear();
      return;
    }

    if (!selectedAccount) {
      showToast({
  message: isBn
    ? 'প্রথমে একটি অ্যাকাউন্ট নির্বাচন করুন।'
    : 'Please select an account first.',
  type: 'error'
});
      return;
    }
    if (totalReceivedAmount <= 0) {
      showToast({
  message: isBn
    ? 'অন্তত একটি নোটের সংখ্যা দিন।'
    : 'Please enter at least one denomination count.',
  type: 'error'
});
      return;
    }
             addSegregationRecord({
      transactionType: activeType,
      denominations: denoms,
      totalReceivedAmount,
            chargeApplied,
      chargeAmount: computedChargeAmount,
      returnAmount,
      actualAmount,
      linkedAccountSource: selectedAccount.source,
      linkedAccountId: selectedAccount.id,
      accountNumber: selectedAccount.accountNumber,
      accountTitle: selectedAccount.accountTitle,
      customerName: selectedAccount.accountTitle,
            mobileNumber: selectedAccount.mobileNumber,
      bearerName: activeType === 'CD' ? (bearerName.trim() || undefined) : undefined,
      notes: note.trim() || undefined,
      crossOutletId: crossOutletId || undefined,
      crossOutletDirection: crossOutletId ? crossOutletDirection : undefined
    });
    handleClear();
    setSelectedAccount(null);
  };

  const cardBg = isDark ? 'bg-[#122E2B] border-[#1E3A37]' : 'bg-white border-[#DDE7E2]';
  const inputBg = isDark
    ? 'bg-[#0A2422] border-[#2C4A47] text-slate-100'
    : 'bg-white border-[#DDE7E2] text-slate-900';

  return (
    <div className="space-y-4 md:space-y-6">
      {/* Top Summary Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
                {TX_TYPES.map((tx) => (
          <div key={tx.id} className={`rounded-xl border p-2.5 ${cardBg}`}>
            <div className="flex items-center gap-1 text-[10px] font-semibold text-slate-500">
              <tx.icon size={12} /> {tx.id}
            </div>
            <div className={`text-xs font-bold mt-0.5 truncate ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>
                {isBn ? tx.bnShort : tx.short}
            </div>
            <div className="text-sm font-extrabold mt-0.5 text-teal-600 truncate">
              ৳ {summaryByType[tx.id].amount.toLocaleString()}
            </div>
            <div className="text-[10px] text-slate-500">{summaryByType[tx.id].count} {isBn ? 'টি এন্ট্রি' : 'Entries'}</div>
          </div>
        ))}

        {/* Total Charge Amount (CD only) — box section, not part of the calculator */}
        <div className="rounded-xl border p-2.5 border-amber-500/40 bg-amber-500/10">
          <div className="flex items-center gap-1 text-[10px] font-semibold text-amber-600">
           <Tag size={12} /> {isBn ? 'চার্জ' : 'Charge'}
          </div>
          <div className="text-xs font-bold mt-0.5 text-amber-600 truncate">
          {isBn ? 'মোট চার্জ' : 'Total Charge'}
          </div>
          <div className="text-sm font-extrabold mt-0.5 text-amber-600 truncate">
            ৳ {totalChargeAmount.toLocaleString()}
          </div>
          <div className="text-[10px] text-amber-600/70 truncate">{isBn ? 'CD থেকে' : 'From CD'}</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-6">
        {/* LEFT: Denomination Calculator */}
               <div className={`rounded-2xl border p-4 md:p-5 ${cardBg}`}>
          <div className={`text-[11px] font-semibold mb-1.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            {new Date().toLocaleDateString(isBn ? 'bn-BD' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}
          </div>
          <div className="flex items-center justify-between mb-3">
            <h3 className={`font-bold flex items-center gap-2 ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>
            <Banknote size={18} className="text-teal-600" />
     {isBn ? 'নোটের হিসাব ক্যালকুলেটর' : 'Denomination Segregation Calculator'}
            </h3>
                           <button onClick={handleClear} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-500 hover:bg-rose-600 text-white text-xs font-bold shadow-sm transition active:scale-90">
             <Trash2 size={14} /> {isBn ? 'পরিষ্কার' : 'Clear'}
            </button>
          </div>

                     {/* Transaction Type Tabs */}
          <div className={`flex items-center gap-1 p-1 rounded-xl mb-4 ${isDark ? 'bg-[#0A2422]' : 'bg-[#E8F4F1]'}`}>
                       {TX_TYPES.map((tx) => {
              const isOutgoing = tx.id === 'CW' || tx.id === 'LD';
              return (
                <button
                  key={tx.id}
                  onClick={() => setActiveType(tx.id)}
                  className={`flex-1 flex flex-row items-center justify-center gap-1 px-1 py-1.5 rounded-lg text-[11px] md:text-xs font-bold transition ${
                    activeType === tx.id
                      ? isOutgoing
                        ? 'bg-rose-500 text-white shadow-sm'
                        : 'bg-teal-700 text-white shadow-sm'
                      : 'text-slate-400'
                  }`}
                >
                  <tx.icon size={13} className={activeType === tx.id ? 'text-white' : ''} />
                  <span>{tx.id}</span>
                </button>
              );
            })}
            </div>
                    {/* Charge Sheet Box */}
          <div className="relative mb-4">
            <div className="flex items-center justify-between gap-2 rounded-xl px-3 py-2.5 bg-amber-500/10 border border-amber-500/30 flex-wrap">
              <button
                onClick={() => setShowChargeSheet((v) => !v)}
                className="flex items-center gap-1.5 text-xs font-bold text-amber-600"
              >
                <Tag size={14} /> {isBn ? 'চার্জ শিট' : 'Charge Sheet'}
                <ChevronDown size={14} className={`transition-transform ${showChargeSheet ? 'rotate-180' : ''}`} />
              </button>

                           <div className={`rounded-lg border px-4 py-1.5 text-xs font-bold min-w-[100px] text-right ${inputBg}`}>
                ৳ {computedChargeAmount.toLocaleString()}
              </div>

              <div className="flex items-center gap-2 ml-auto">
                <span className="text-xs font-semibold text-slate-500">
  {isBn ? 'চার্জ প্রয়োগ:' : 'Apply Charge:'}
</span>
                <button
                  onClick={() => chargeIsApplicable && setChargeApplied(true)}
                  disabled={!chargeIsApplicable}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition ${
                    chargeApplied
                      ? 'bg-teal-700 text-white'
                      : `${inputBg} text-slate-500`
                  } ${!chargeIsApplicable ? 'opacity-40 cursor-not-allowed' : ''}`}
                >
                  {isBn ? 'হ্যাঁ' : 'Yes'}
                </button>
                <button
                  onClick={() => setChargeApplied(false)}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition ${
                    !chargeApplied ? 'bg-rose-500 text-white' : `${inputBg} text-slate-500`
                  }`}
                >
                    {isBn ? 'না' : 'No'}
                </button>
              </div>
            </div>

            {showChargeSheet && (
              <div className={`absolute z-20 top-full left-0 right-0 mt-2 rounded-xl border shadow-lg p-3 ${cardBg}`}>
                <div className="flex items-center justify-between mb-2">
                  <span className={`text-xs font-bold ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>
                   {activeType === 'CW'
  ? (isBn ? 'নগদ উত্তোলন (CW)' : 'Cash Withdraw (CW)')
  : (isBn ? 'নগদ জমা (CD)' : 'Cash Deposit (CD)')}{' '}
{isBn ? 'চার্জ স্ল্যাব' : 'Charge Slabs'}
                  </span>
                  <button onClick={() => setShowChargeSheet(false)} className="text-slate-400">
                    <X size={15} />
                  </button>
                </div>
                <div className="space-y-1 max-h-52 overflow-y-auto">
                  {CHARGE_SLABS.map((slab, idx) => (
                    <div
                      key={idx}
                      className={`flex items-center justify-between text-[11px] px-2 py-1.5 rounded-lg ${inputBg}`}
                    >
                      <span className="text-slate-500">
                        ৳ {slab.min.toLocaleString()} – {slab.max ? `৳ ${slab.max.toLocaleString()}` : '৳ 300,001+'}
                      </span>
                      <span className="font-bold text-amber-600">
                        {slab.percent ? (isBn ? '0.10% (হাজারে ৳1)' : `0.10% (1 Tk / 1k)`) : `৳ ${slab.amount}`}
                      </span>
                    </div>
                  ))}
                </div>
                {!chargeIsApplicable && (
                  <div className="mt-2 text-[10px] text-slate-500 text-center">
                   {isBn
  ? 'চার্জ স্ল্যাব শুধুমাত্র CD (নগদ জমা) এবং CW (নগদ উত্তোলন)-এর ক্ষেত্রে প্রযোজ্য।'
  : 'Charge slab only applies to CD (Cash Deposit) and CW (Cash Withdraw).'}
                  </div>
                )}
              </div>
            )}
                   </div>

          {/* Cross-Outlet Cash Location */}
          <div className="relative mb-4">
            <div className="flex items-center gap-2 flex-wrap rounded-xl px-3 py-2 bg-teal-500/10 border border-teal-500/30">
              <span className="text-xs font-bold text-teal-600 flex items-center gap-1 shrink-0">
                <Building2 size={13} /> {isBn ? 'অন্য আউটলেট:' : 'Cross-Outlet:'}
              </span>
              <button
                type="button"
                onClick={() => setCrossOutletDropdownOpen((v) => !v)}
                className={`flex-1 min-w-[140px] flex items-center justify-between rounded-lg border px-2 py-1 text-xs font-semibold ${inputBg}`}
              >
                <span className="truncate">
  {crossOutlet
    ? crossOutlet.name
    : (isBn ? 'আউটলেট নির্বাচন করুন (ঐচ্ছিক)' : 'Select Outlet (optional)')}
</span>
                <ChevronDown size={13} className="text-slate-400 shrink-0" />
              </button>
              {crossOutletId && (
                <>
                  <div className={`flex items-center gap-1 p-1 rounded-lg ${isDark ? 'bg-[#0A2422]' : 'bg-white'}`}>
                    <button
                      type="button"
                      onClick={() => setCrossOutletDirection('HERE')}
                      className={`px-2 py-1 rounded-md text-[10px] font-bold ${
                        crossOutletDirection === 'HERE' ? 'bg-teal-500 text-white' : 'text-slate-500'
                      }`}
                    >
                                         {activeType === 'CW' || activeType === 'LD'
  ? (isBn ? 'এখান থেকে নগদ প্রদান' : 'Cash Paid From Here')
  : (isBn ? 'এখানে নগদ গ্রহণ' : 'Cash Received Here')}
                    </button>
                    <button
                      type="button"
                      onClick={() => setCrossOutletDirection('THERE')}
                      className={`px-2 py-1 rounded-md text-[10px] font-bold ${
                        crossOutletDirection === 'THERE' ? 'bg-teal-500 text-white' : 'text-slate-500'
                      }`}
                    >
                    {activeType === 'CW' || activeType === 'LD'
  ? `${isBn ? 'নগদ প্রদান' : 'Cash Paid From'} ${crossOutlet?.name}`
  : `${isBn ? 'নগদ গ্রহণ' : 'Cash Received at'} ${crossOutlet?.name}`}
                    </button>
                  </div>
                                   <button type="button" onClick={() => setCrossOutletId('')} className="text-rose-500 shrink-0">
                    <X size={14} />
                  </button>
                </>
              )}

              <div className="w-px h-5 bg-teal-500/30 mx-1 shrink-0" />

              <button
                type="button"
                onClick={() => {
                  setIsChangeMode((v) => !v);
                  if (isChangeMode) {
                    setShowChangePopup(false);
                    setChangeReceivedDenoms(emptyDenoms());
                  }
                }}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border flex items-center gap-1 shrink-0 ${
                  isChangeMode ? 'bg-[#0B3B39] text-white border-[#0B3B39]' : `${inputBg} text-slate-500`
                }`}
              >
                  {isBn ? 'ভাংতি' : 'Change'}
              </button>
                           <button
                type="button"
                disabled={!isChangeMode}
                onClick={() => isChangeMode && setShowChangePopup((v) => !v)}
                className={`flex items-center justify-center w-7 h-7 rounded-lg border shrink-0 transition-all duration-150 ${
                  isChangeMode
                    ? 'text-teal-700 border-teal-300 hover:text-teal-800 hover:border-[#0B3B39] active:scale-90'
                    : 'text-slate-300 border-[#DDE7E2] dark:border-[#35544F] cursor-not-allowed'
                }`}
              >
                <ChevronDown size={18} className={`transition-transform duration-200 ${showChangePopup ? 'rotate-180' : ''}`} />
              </button>
              {isChangeMode && (
                <input
                  type="number"
                  readOnly
                  value={changeReceivedTotal || ''}
                  placeholder="0"
                  className={`w-20 rounded-lg border px-2 py-1 text-xs text-right font-bold shrink-0 ${inputBg}`}
                />
              )}
            </div>

            {isChangeMode && showChangePopup && (
              <div className={`mt-2 rounded-xl border shadow-lg p-3 ${cardBg}`}>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold text-teal-800">
  {isBn ? 'গ্রাহকের কাছ থেকে প্রাপ্ত নোট' : 'Received Denomination (from Customer)'}
</span>
                  <button onClick={() => setShowChangePopup(false)} className="text-slate-400">
                    <X size={14} />
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {[...DENOM_LEFT, ...DENOM_RIGHT].map((d) => (
                    <div key={d.key} className="flex items-center gap-1.5">
                      <span className="text-[10px] w-9 font-semibold text-slate-500">{isBn ? '৳' : 'Tk'}{d.value}</span>
                      <input
                        type="number"
                        min={0}
                        value={changeReceivedDenoms[d.key] || ''}
                        onChange={(e) => handleChangeReceivedDenomChange(d.key, e.target.value)}
                        placeholder="0"
                        className={`w-full rounded-lg border px-1.5 py-1 text-xs ${inputBg}`}
                      />
                    </div>
                  ))}
                </div>
                <div className="text-right text-[11px] font-bold text-teal-800 mt-2">
                 {isBn ? 'মোট প্রাপ্ত:' : 'Total Received:'} ৳ {changeReceivedTotal.toLocaleString()}
                </div>
              </div>
            )}

            {crossOutletDropdownOpen && (
              <div className={`absolute z-30 mt-1 w-full rounded-xl border shadow-lg ${cardBg}`}>
                <div className="p-2 border-b border-[#2C4A47]/20">
                  <input
                    autoFocus
                    value={crossOutletSearch}
                    onChange={(e) => setCrossOutletSearch(e.target.value)}
                    placeholder={isBn ? 'আউটলেট খুঁজুন...' : 'Search outlet...'}
                    className={`w-full rounded-lg border px-2 py-1 text-xs ${inputBg}`}
                  />
                </div>
                <div className="max-h-40 overflow-y-auto">
                  {filteredCrossOutlets.length === 0 && (
                    <div className="text-[11px] text-slate-500 text-center py-3">{isBn ? 'কোনো আউটলেট পাওয়া যায়নি।' : 'No outlet found.'}</div>
                  )}
                  {filteredCrossOutlets.map((o) => (
                    <button
                      key={o.id}
                      type="button"
                      onClick={() => {
                        setCrossOutletId(o.id);
                        setCrossOutletDirection('HERE');
                        setCrossOutletDropdownOpen(false);
                        setCrossOutletSearch('');
                      }}
                      className="w-full text-left px-3 py-1.5 text-xs font-semibold hover:bg-teal-600/10"
                    >
                      {o.name} {o.code ? `(${o.code})` : ''}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

                    {/* Denomination Grid */}
          <div className="flex gap-4 mb-4">
            {/* Left Column: 1, 2, 5, 10, 20 */}
            <div className="flex-1 space-y-2">
              {DENOM_LEFT.map((d) => (
                <div key={d.key} className="flex items-center gap-2">
                  <span className="text-xs w-10 shrink-0">
                    <span className="text-slate-400 font-normal">{isBn ? '৳' : 'Tk'}</span>
                    <span className={`font-extrabold ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>{d.value}</span>
                  </span>
                  <input
                    id={`denom-input-${d.key}`}
                    type="number"
                    min={0}
                    maxLength={5}
                    value={denoms[d.key] || ''}
                    onChange={(e) => handleDenomChange(d.key, e.target.value)}
                    onKeyDown={(e) => handleDenomKeyDown(e, d.key)}
                    placeholder="0"
                    className={`w-20 shrink-0 rounded-lg border px-2 py-1.5 text-sm ${inputBg}`}
                  />
                  <span className="flex-1 min-w-0 truncate text-[11px] text-slate-500 text-right">
                    ৳{(denoms[d.key] * d.value).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>

            {/* Divider Line */}
            <div className={`w-px ${isDark ? 'bg-[#26524C]' : 'bg-[#DCEFEA]'}`} />

            {/* Right Column: 50, 100, 200, 500, 1000 */}
            <div className="flex-1 space-y-2">
              {DENOM_RIGHT.map((d) => (
                <div key={d.key} className="flex items-center gap-2">
                  <span className="text-xs w-12 shrink-0">
                    <span className="text-slate-400 font-normal">{isBn ? '৳' : 'Tk'}</span>
                    <span className={`font-extrabold ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>{d.value}</span>
                  </span>
                  <input
                    id={`denom-input-${d.key}`}
                    type="number"
                    min={0}
                    maxLength={5}
                    value={denoms[d.key] || ''}
                    onChange={(e) => handleDenomChange(d.key, e.target.value)}
                    onKeyDown={(e) => handleDenomKeyDown(e, d.key)}
                    placeholder="0"
                    className={`w-20 shrink-0 rounded-lg border px-2 py-1.5 text-sm ${inputBg}`}
                  />
                  <span className="flex-1 min-w-0 truncate text-[11px] text-slate-500 text-right">
                    ৳{(denoms[d.key] * d.value).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          </div>

           
                                 <div className="grid grid-cols-2 gap-3 mb-4">
            <div className={`relative flex items-center gap-2 rounded-xl border px-2.5 py-1.5 ${inputBg}`}>
              <div className="flex flex-col leading-tight">
                                <span className="text-[11px] font-bold text-rose-500 flex items-center gap-1">
                 <ArrowUpCircle size={11} /> {isBn ? 'ফেরত টাকা' : 'Return Amount'}
                </span>
              </div>
                           <button
                type="button"
                onClick={() => setShowReturnPopup((v) => !v)}
                className="ml-auto flex items-center justify-center w-7 h-7 rounded-lg border border-[#DDE7E2] dark:border-[#35544F] text-slate-400 hover:text-teal-600 hover:border-teal-600 active:scale-90 transition-all duration-150 shrink-0"
                title={isBn ? 'ফেরত টাকার নোটভিত্তিক হিসাব' : 'Break down return amount by denomination'}
              >
                <ChevronDown size={18} className={`transition-transform duration-200 ${showReturnPopup ? 'rotate-180' : ''}`} />
              </button>
              <input
                type="number"
                min={0}
                value={returnAmount || ''}
                onChange={(e) => setReturnAmount(Math.max(0, parseInt(e.target.value || '0', 10)))}
                onKeyDown={handleReturnAmountKeyDown}
                placeholder="0"
                className={`w-24 rounded-lg border px-1.5 py-1 text-xs text-right ${inputBg}`}
              />

              {showReturnPopup && (
                <div className={`absolute z-30 bottom-full left-0 right-0 mb-2 rounded-xl border shadow-lg p-3 ${cardBg}`}>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold text-rose-500">
  {isBn ? 'ফেরত টাকার নোটভিত্তিক হিসাব' : 'Return Denomination Breakdown'}
</span>
                    <button onClick={() => setShowReturnPopup(false)} className="text-slate-400">
                      <X size={14} />
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {[...DENOM_LEFT, ...DENOM_RIGHT].map((d) => (
                      <div key={d.key} className="flex items-center gap-1.5">
                        <span className="text-[10px] w-9 font-semibold text-slate-500">{isBn ? '৳' : 'Tk'}{d.value}</span>
                        <input
                          type="number"
                          min={0}
                          value={returnDenoms[d.key] || ''}
                          onChange={(e) => handleReturnDenomChange(d.key, e.target.value)}
                          placeholder="0"
                          className={`w-full rounded-lg border px-1.5 py-1 text-xs ${inputBg}`}
                        />
                      </div>
                    ))}
                  </div>
                  <div className="text-right text-[11px] font-bold text-rose-500 mt-2">
                    {isBn ? 'মোট ফেরত:' : 'Total Return:'} ৳ {returnDenomTotal.toLocaleString()}
                  </div>
                </div>
              )}
            </div>
                        <button
              onClick={handleCopyAmount}
              disabled={actualAmount <= 0}
              className={`flex items-center justify-center gap-1.5 rounded-xl border text-xs font-semibold transition active:scale-95 ${inputBg} ${
                actualAmount <= 0 ? 'opacity-40 cursor-not-allowed' : 'hover:border-teal-600 text-slate-500'
              }`}
            >
              {copiedFeedback ? (
                <span className="flex items-center gap-1 text-teal-600 font-bold">
                  <Check size={13} /> {isBn ? 'কপি হয়েছে' : 'Copied'}
                </span>
              ) : (
                <>
                  <Copy size={13} /> {isBn ? 'টাকা কপি করুন' : 'Copy Amount'}
                </>
              )}
            </button>
          </div>
          {/* Totals */}
          <div className="grid grid-cols-2 gap-3 mb-4">
            <div className={`rounded-xl border p-3 ${inputBg}`}>
             <div className="text-[11px] text-slate-500">
  {isBn ? 'মোট প্রাপ্ত' : 'TOTAL RCVD'}
</div>
              <div className="text-lg font-extrabold">৳ {totalReceivedAmount.toLocaleString()}</div>
              <div className="text-[10px] text-slate-500">
  {totalPieces} {isBn ? 'টি নোট' : 'notes'}
</div>
            </div>
                        <div className="relative rounded-xl border border-teal-600/40 bg-teal-600/10 p-3">
              <span className={`absolute top-2 right-2 px-1.5 py-0.5 rounded text-[9px] font-bold ${
                activeType === 'CW' || activeType === 'LD' ? 'bg-red-500/15 text-red-600' : 'bg-teal-600/20 text-teal-800'
              }`}>
                {activeType}
              </span>
             <div className="text-[11px] text-teal-700 font-semibold">
  {isBn ? 'প্রকৃত পরিমাণ' : 'ACTUAL AMT'}
</div>
              <div className="text-lg font-extrabold text-teal-700">৳ {actualAmount.toLocaleString()}</div>
             <div className="text-[10px] text-teal-700">
  {isBn ? 'নিট পোস্টকৃত পরিমাণ' : 'Net posted amount'}
</div>
            </div>
          </div>

          {selectedAccount && (
            <div className={`rounded-xl border p-2.5 mb-3 flex items-center justify-between ${inputBg}`}>
              <div className="text-xs">
                <span className="font-bold">{selectedAccount.accountTitle}</span>
                <span className="text-slate-500"> — {selectedAccount.accountNumber}</span>
              </div>
              <button onClick={() => setSelectedAccount(null)} className="text-rose-500">
                <X size={14} />
              </button>
            </div>
          )}

                               <button
            onClick={handleSave}
            disabled={
              isChangeMode
                ? changeReceivedTotal <= 0 || changeReceivedTotal !== totalReceivedAmount
                : !selectedAccount || totalReceivedAmount <= 0
            }
            className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#0B3B39] to-[#0F766E] text-white font-bold text-sm disabled:opacity-40 disabled:cursor-not-allowed"
          >
                       {isBn ? 'সংরক্ষণ ও লেনদেন রেকর্ড করুন' : 'Save & Record Transaction'}
          </button>
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={
  isBn
    ? 'সংক্ষিপ্ত নোট লিখুন (ঐচ্ছিক)...'
    : 'Write a short note (optional)...'
}
            rows={2}
            className={`w-full mt-3 rounded-xl border px-3 py-2 text-xs resize-none ${inputBg}`}
          />
        </div>

        {/* RIGHT: Account & Customer Search */}
        <div className={`rounded-2xl border p-4 md:p-5 ${cardBg}`}>
          <div className="flex items-center justify-between mb-3">
            <h3 className={`font-bold flex items-center gap-2 ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>
             <Users size={18} className="text-teal-600" />
{isBn ? 'অ্যাকাউন্ট ও গ্রাহক অনুসন্ধান' : 'Account & Customer Search'}
            </h3>
            <button
              onClick={() => setShowAddCustomer((v) => !v)}
              className="text-xs font-semibold text-teal-600 flex items-center gap-1"
            >
              <Plus size={13} /> {isBn ? 'নতুন গ্রাহক যোগ করুন' : 'Add New Customer'}
            </button>
          </div>

          {showAddCustomer && (
            <div className={`rounded-xl border p-3 mb-3 space-y-2 ${inputBg}`}>
                            <input
                value={newCustAccNo}
                onChange={(e) => setNewCustAccNo(e.target.value.replace(/\D/g, '').slice(0, 16))}
                inputMode="numeric"
                maxLength={16}
               placeholder={
  isBn
    ? 'অ্যাকাউন্ট নম্বর (সর্বোচ্চ ১৬ সংখ্যা)'
    : 'Account Number (max 16 digits)'
}
                className={`w-full rounded-lg border px-2 py-1.5 text-sm ${inputBg}`}
              />
                            <input
                value={newCustTitle}
                onChange={(e) => setNewCustTitle(e.target.value.replace(/[^a-zA-Z\s.]/g, '').toUpperCase())}
                placeholder={
  isBn
    ? 'গ্রাহক / অ্যাকাউন্টের নাম'
    : 'Customer / Account Title'
}
                className={`w-full rounded-lg border px-2 py-1.5 text-sm ${inputBg}`}
              />
                                           <input
                value={newCustMobile}
                onChange={(e) => setNewCustMobile(e.target.value.replace(/\D/g, '').slice(0, 11))}
                inputMode="numeric"
                maxLength={11}
                placeholder={
  isBn
    ? 'মোবাইল নম্বর (১১ সংখ্যা)'
    : 'Mobile Number (11 digits)'
}
                className={`w-full rounded-lg border px-2 py-1.5 text-sm ${inputBg}`}
              />
              {activeType === 'CD' && (
                <input
                  value={bearerName}
                  onChange={(e) => setBearerName(e.target.value)}
                  placeholder={
  isBn
    ? 'বাহকের নাম (ঐচ্ছিক)'
    : 'Bearer Name (optional)'
}
                  className={`w-full rounded-lg border px-2 py-1.5 text-sm ${inputBg}`}
                />
              )}
              <div className="flex gap-2">
                                <button
                  onClick={() => setNewCustCategory('SAVINGS')}
                  className={`flex-1 py-1.5 rounded-lg text-xs font-semibold border transition ${
                    newCustCategory === 'SAVINGS'
                      ? 'bg-teal-700 border-teal-600 text-white'
                      : 'bg-transparent border-teal-600 text-teal-600'
                  }`}
                >
                                   {isBn ? 'সেভিংস' : 'Savings'}
                </button>
                <button
                  onClick={() => setNewCustCategory('CURRENT')}
                  className={`flex-1 py-1.5 rounded-lg text-xs font-semibold border transition ${
                    newCustCategory === 'CURRENT'
                      ? 'bg-[#0B3B39] border-[#0B3B39] text-white'
                      : 'bg-transparent border-[#0B3B39] text-teal-700'
                  }`}
                >
                                    {isBn ? 'কারেন্ট' : 'Current'}
                </button>
              </div>
              <button
                onClick={handleAddCustomer}
                className="w-full py-1.5 rounded-lg bg-gradient-to-r from-[#0B3B39] to-[#0F766E] text-white text-xs font-bold"
              >
                                {isBn ? 'গ্রাহক সংরক্ষণ করুন' : 'Save Customer'}
              </button>
            </div>
          )}

          <div className="relative mb-3">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={
  isBn
    ? 'অ্যাকাউন্ট নম্বর, গ্রাহকের নাম, মোবাইল খুঁজুন...'
    : 'Search Account No, Customer Name, Mobile...'
}
              className={`w-full rounded-lg border pl-9 pr-3 py-2 text-sm ${inputBg}`}
            />
          </div>

          <div className="flex gap-1.5 mb-3 flex-wrap">
            {[
              { id: 'ALL', label: isBn ? 'সকল অ্যাকাউন্ট' : 'All Accounts' },
{ id: 'SAVINGS', label: isBn ? 'সেভিংস/কারেন্ট' : 'Savings/Current' },
{ id: 'LOAN', label: isBn ? 'লোন অ্যাকাউন্ট' : 'Loan Accounts' },
{ id: 'CARDS', label: isBn ? 'কার্ড ও চেক' : 'Cards & Cheques' }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setSearchTab(tab.id as any)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold ${
                  searchTab === tab.id ? 'bg-teal-700 text-white' : `${inputBg} text-slate-500`
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="space-y-2 max-h-[360px] overflow-y-auto">
            {searchResults.length === 0 && (
              <div className="text-xs text-slate-500 text-center py-6">
  {isBn ? 'কোনো অ্যাকাউন্ট পাওয়া যায়নি।' : 'No accounts found.'}
</div>
            )}
                       {searchResults.map((acc) => (
              <div
                key={`${acc.source}-${acc.id}`}
                onClick={() => setSelectedAccount(acc)}
                className={`rounded-xl border p-2.5 flex items-center justify-between cursor-pointer hover:border-teal-600 transition ${inputBg}`}
              >
                                <div>
                  <div className="text-sm font-bold">
                    {acc.accountNumber}
                    {acc.accountTitle ? ` - ${acc.accountTitle}` : ''}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {bnCategoryLabel(acc.categoryLabel)}
                  </div>
                  <div className={`text-[11px] font-extrabold mt-0.5 ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
                    {acc.mobileNumber}
                  </div>
                </div>
                <span className="text-xs font-bold text-teal-600 flex items-center gap-1">
                  <Check size={13} /> {isBn ? 'নির্বাচন করুন' : 'Select'}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
