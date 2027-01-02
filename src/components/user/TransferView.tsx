import React, { useState, useMemo } from 'react';
import { useApp } from '../../context/AppContext';
import { OutletCashSummaryPanel } from '../common/OutletCashSummaryPanel';
import {
  ArrowRightLeft,
  Wallet,
  Landmark,
  Calendar,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
   History,
  Send,
  Copy,
  Check,
   StickyNote,
  X
} from 'lucide-react';
import { CashTransferType, SegregationTransactionType } from '../../types';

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

const emptyDenoms = (): Record<DenomKey, number> => ({
  note1: 0, note2: 0, note5: 0, note10: 0, note20: 0,
  note50: 0, note100: 0, note200: 0, note500: 0, note1000: 0
});

export const TransferView: React.FC = () => {
   const { currentUser, userPreferences, cashTransfers, addCashTransfer, showToast, outlets, segregationRecords, updateSegregationNote, updateCashTransferNote } = useApp();
    const isDark = (userPreferences.theme === 'dark' || userPreferences.theme === 'sapphire');
  const isBn = userPreferences.language === 'bn';
  const cardBg = isDark ? 'bg-[#122E2B] border-[#1E3A37]' : 'bg-white border-[#DDE7E2]';
  const inputBg = isDark
    ? 'bg-[#0A2422] border-[#2C4A47] text-slate-100'
    : 'bg-white border-[#DDE7E2] text-slate-900';

    const [transferType, setTransferType] = useState<CashTransferType>('RTGS');
      const [activeTab, setActiveTab] = useState<'transfer' | 'history'>('transfer');
  const [amountInput, setAmountInput] = useState('');
  const [rtgsChargeEnabled, setRtgsChargeEnabled] = useState(false);
  const [rtgsChargeAmount, setRtgsChargeAmount] = useState('100');
  const [denoms, setDenoms] = useState<Record<DenomKey, number>>(emptyDenoms());
    const [note, setNote] = useState('');
    const [copiedTotal, setCopiedTotal] = useState(false);
  const [destinationOutletId, setDestinationOutletId] = useState('');
  const [outletSearchTerm, setOutletSearchTerm] = useState('');
  const [outletDropdownOpen, setOutletDropdownOpen] = useState(false);
    const [dateFilter, setDateFilter] = useState('');
  const [datePickerOpen, setDatePickerOpen] = useState(false);
  const [calendarMonth, setCalendarMonth] = useState(() => {
    const d = dateFilter ? new Date(dateFilter) : new Date();
    return { year: d.getFullYear(), month: d.getMonth() };
  });
  const [monthDropdownOpen, setMonthDropdownOpen] = useState(false);
  const [yearDropdownOpen, setYearDropdownOpen] = useState(false);
   const monthNamesList = isBn
    ? [
        'জানুয়ারি',
        'ফেব্রুয়ারি',
        'মার্চ',
        'এপ্রিল',
        'মে',
        'জুন',
        'জুলাই',
        'আগস্ট',
        'সেপ্টেম্বর',
        'অক্টোবর',
        'নভেম্বর',
        'ডিসেম্বর'
      ]
    : [
        'January',
        'February',
        'March',
        'April',
        'May',
        'June',
        'July',
        'August',
        'September',
        'October',
        'November',
        'December'
      ];
  const yearOptionsList = Array.from({ length: 20 }, (_, i) => 2020 + i);
  const myTransfers = useMemo(() => {
    return cashTransfers.filter((t) => !currentUser || t.userId === currentUser.id);
  }, [cashTransfers, currentUser]);

  const rtgsTotal = useMemo(() => {
    return myTransfers.filter((t) => t.transferType === 'RTGS').reduce((sum, t) => sum + t.amount, 0);
  }, [myTransfers]);

  const moveMoneyTotal = useMemo(() => {
    return myTransfers.filter((t) => t.transferType === 'MOVE_MONEY').reduce((sum, t) => sum + t.amount, 0);
  }, [myTransfers]);
  
  const transferToOutletTotal = useMemo(() => {
    return myTransfers.filter((t) => t.transferType === 'TRANSFER_TO_OUTLET').reduce((sum, t) => sum + t.amount, 0);
  }, [myTransfers]);

  const filteredOutlets = useMemo(() => {
    const term = outletSearchTerm.trim().toLowerCase();
    const list = outlets.filter((o) => o.id !== currentUser?.outletId);
    if (!term) return list;
    return list.filter((o) => o.name.toLowerCase().includes(term) || o.code?.toLowerCase().includes(term));
  }, [outlets, outletSearchTerm, currentUser]);

  const selectedDestinationOutlet = outlets.find((o) => o.id === destinationOutletId);

  const segregatedTotal = useMemo(() => {
    return [...DENOM_LEFT, ...DENOM_RIGHT].reduce((sum, d) => sum + denoms[d.key] * d.value, 0);
  }, [denoms]);
  
        const canSaveTransfer = useMemo(() => {
    const amt = parseFloat(amountInput);
    if (isNaN(amt) || amt <= 0) return false;
    if (transferType === 'RTGS' || transferType === 'TRANSFER_TO_OUTLET') {
      if (segregatedTotal <= 0 || amt !== segregatedTotal) return false;
    }
    if (transferType === 'RTGS' && rtgsChargeEnabled) {
      const chargeAmt = parseFloat(rtgsChargeAmount);
      if (isNaN(chargeAmt) || chargeAmt < 0 || chargeAmt > amt) return false;
    }
    if (transferType === 'TRANSFER_TO_OUTLET' && !destinationOutletId) return false;
    return true;
  }, [amountInput, transferType, segregatedTotal, destinationOutletId, rtgsChargeEnabled, rtgsChargeAmount]);
  
  const [historyTypeFilter, setHistoryTypeFilter] = useState<string>('ALL');
  const [historyTypeDropdownOpen, setHistoryTypeDropdownOpen] = useState(false);
    const [noteEditRowId, setNoteEditRowId] = useState<string | null>(null);
  const [noteInputText, setNoteInputText] = useState('');

  const handleSubmitRowNote = (item: { id: string; source: 'segregation' | 'transfer'; rawNote: string }) => {
    if (!noteInputText.trim()) return;
    const merged = item.rawNote ? `${item.rawNote} | ${noteInputText.trim()}` : noteInputText.trim();
    if (item.source === 'segregation') {
      updateSegregationNote(item.id, merged);
    } else {
      updateCashTransferNote(item.id, merged);
    }
    setNoteEditRowId(null);
    setNoteInputText('');
       showToast({
      message: isBn ? 'নোট যোগ করা হয়েছে।' : 'Note added.',
      type: 'success'
    });
  };

  const mySegregations = useMemo(() => {
    return segregationRecords.filter((r) => !currentUser || r.userId === currentUser.id);
  }, [segregationRecords, currentUser]);

  const combinedUserHistory = useMemo(() => {
          const segItems = mySegregations.map((r) => ({
      id: r.id,
      historyType: r.transactionType as string,
      amount: r.actualAmount,
      note: r.accountTitle,
      bearerName: r.bearerName,
      source: 'segregation' as const,
      rawNote: r.notes || '',
      createdAt: r.createdAt
    }));
    const transferItems = myTransfers.map((t) => ({
      id: t.id,
      historyType: t.transferType as string,
      amount: t.amount,
      note: t.transferType === 'TRANSFER_TO_OUTLET' ? (isBn ? `${t.destinationOutletName || 'আউটলেট'} আউটলেটে` : `To ${t.destinationOutletName || 'Outlet'}`) : (t.note || ''),
      bearerName: undefined as string | undefined,
      source: 'transfer' as const,
      rawNote: t.note || '',
      createdAt: t.createdAt
    }));
    let items = [...segItems, ...transferItems];
    if (dateFilter) {
      items = items.filter((i) => new Date(i.createdAt).toLocaleDateString('en-CA') === dateFilter);
    }
    if (historyTypeFilter !== 'ALL') {
      items = items.filter((i) => i.historyType === historyTypeFilter);
    }
    return items.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [mySegregations, myTransfers, dateFilter, historyTypeFilter, isBn]);

  const combinedHistoryTotal = useMemo(() => {
    return combinedUserHistory.reduce((sum, i) => sum + i.amount, 0);
  }, [combinedUserHistory]);


       const handleDenomChange = (key: DenomKey, value: string) => {
    const num = parseInt(value, 10);
    const safeNum = isNaN(num) ? 0 : num;
    setDenoms((prev) => {
      const updated = { ...prev, [key]: safeNum };
      if (transferType === 'RTGS' || transferType === 'TRANSFER_TO_OUTLET') {
        const newTotal = [...DENOM_LEFT, ...DENOM_RIGHT].reduce((sum, d) => sum + updated[d.key] * d.value, 0);
        setAmountInput(newTotal > 0 ? String(newTotal) : '');
      }
      return updated;
    });
  };

    const handleSaveTransfer = () => {
    const amt = parseFloat(amountInput);
    if (!currentUser || isNaN(amt) || amt <= 0) return;

    if (transferType === 'RTGS' || transferType === 'TRANSFER_TO_OUTLET') {
      if (segregatedTotal <= 0) {
        showToast({
  message: isBn
    ? 'টাকা স্থানান্তর সংরক্ষণের আগে অবশ্যই নোটের বিবরণ দিতে হবে।'
    : 'You must provide denomination details before saving the transfer.',
  type: 'error'
});
        return;
      }
      if (amt !== segregatedTotal) {
       showToast({
  message: isBn
    ? 'টাকার পরিমাণ এবং নোটের মোট টাকার পরিমাণ অবশ্যই সমান হতে হবে।'
    : 'The transfer amount and total denomination amount must match.',
  type: 'error'
});
        return;
      }
    }

    if (transferType === 'TRANSFER_TO_OUTLET' && !destinationOutletId) {
      showToast({
  message: isBn
    ? 'অনুগ্রহ করে টাকা পাঠানোর জন্য একটি আউটলেট নির্বাচন করুন।'
    : 'Please select a destination outlet.',
  type: 'error'
});
      return;
    }

       const rtgsChargeAmt = transferType === 'RTGS' && rtgsChargeEnabled ? (parseFloat(rtgsChargeAmount) || 0) : 0;
    if (transferType === 'RTGS' && rtgsChargeEnabled && rtgsChargeAmt > amt) {
     showToast({
  message: isBn
    ? 'RTGS চার্জের পরিমাণ মোট RTGS টাকার পরিমাণের বেশি হতে পারবে না।'
    : 'The RTGS charge cannot exceed the total RTGS amount.',
  type: 'error'
});
      return;
    }

    addCashTransfer({
      outletId: currentUser.outletId,
      transferType,
      amount: amt,
      chargeAmount: transferType === 'RTGS' ? rtgsChargeAmt : undefined,
      denominations: transferType !== 'MOVE_MONEY' ? denoms : undefined,
      note: note.trim() || undefined,
      destinationOutletId: transferType === 'TRANSFER_TO_OUTLET' ? destinationOutletId : undefined
    });
    setAmountInput('');
    setDenoms(emptyDenoms());
    setNote('');
    setDestinationOutletId('');
    setOutletSearchTerm('');
    setRtgsChargeEnabled(false);
    setRtgsChargeAmount('100');
  };

  const historyTypeLabel = (tp: string) =>
    isBn && tp === 'MOVE_MONEY'
      ? 'মুভ মানি'
      : isBn && tp === 'TRANSFER_TO_OUTLET'
      ? 'আউটলেটে ট্রান্সফার'
      : tp;

  return (
    <div className="space-y-4 md:space-y-6">
      <div className={`rounded-2xl border p-4 md:p-5 ${cardBg}`}>
                <div className="flex items-center justify-between mb-1">
          <h2 className={`font-bold text-lg flex items-center gap-2 ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>
                        <ArrowRightLeft className="text-teal-600" size={20} />
            {isBn ? 'ট্রান্সফার ও বিশ্লেষণ' : 'Transfer & Analysis'}
          </h2>
          <button
            type="button"
            onClick={() => setActiveTab((prev) => (prev === 'transfer' ? 'history' : 'transfer'))}
            className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold ${
              activeTab === 'history' ? 'bg-teal-700 text-white border-teal-600' : inputBg
            }`}
          >
            <History size={14} />
                        {activeTab === 'history'
              ? (isBn ? 'ট্রান্সফার' : 'Transfer')
              : (isBn ? 'ইতিহাস' : 'History')}
          </button>
               </div>

        {activeTab === 'transfer' && (
                   <div className="animate-tab-fade">
        <OutletCashSummaryPanel outletId={currentUser?.outletId || ''} isDark={isDark} />

               {/* 3 Summary Boxes */}
        <div className="grid grid-cols-3 gap-3 mb-6 max-w-2xl">
          <div className="rounded-xl border p-3 border-[#0B3B39]/40 bg-[#0B3B39]/10">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-teal-800">
                           <Landmark size={13} /> {isBn ? 'RTGS ট্রান্সফার' : 'RTGS Transfer'}
            </div>
            <div className="text-lg font-extrabold mt-1 text-teal-800">৳ {rtgsTotal.toLocaleString()}</div>
          </div>
          <div className="rounded-xl border p-3 border-teal-600/40 bg-teal-600/10">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-teal-600">
                            <Wallet size={13} /> {isBn ? 'মুভ মানি ট্রান্সফার' : 'Move Money Transfer'}
            </div>
            <div className="text-lg font-extrabold mt-1 text-teal-600">৳ {moveMoneyTotal.toLocaleString()}</div>
          </div>
          <div className="rounded-xl border p-3 border-teal-400/50 bg-teal-400/10">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-teal-500">
                           <Send size={13} /> {isBn ? 'আউটলেটে ট্রান্সফারকৃত টাকা' : 'Transferred Amount to Outlet'}
            </div>
            <div className="text-lg font-extrabold mt-1 text-teal-500">৳ {transferToOutletTotal.toLocaleString()}</div>
          </div>
        </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Left: Transfer form */}
          <div className={`rounded-xl border p-3 space-y-2 ${inputBg}`}>
            <div className="text-xs font-bold flex items-center gap-1.5 text-teal-700">
                           <Send size={14} /> {isBn ? 'ট্রান্সফারের ধরন' : 'Transfer Option'}
            </div>

                        <div className="flex gap-2">
              <button
                onClick={() => setTransferType('RTGS')}
                className={`flex-1 py-1.5 rounded-lg text-xs font-bold border ${
                  transferType === 'RTGS'
                    ? 'bg-[#0B3B39] text-white border-[#0B3B39]'
                    : `${inputBg}`
                }`}
              >
                               {isBn ? 'RTGS ট্রান্সফার' : 'RTGS Transfer'}
              </button>
              <button
                onClick={() => setTransferType('MOVE_MONEY')}
                className={`flex-1 py-1.5 rounded-lg text-xs font-bold border ${
                  transferType === 'MOVE_MONEY'
                    ? 'bg-teal-600 text-white border-teal-600'
                    : `${inputBg}`
                }`}
              >
                                {isBn ? 'মুভ মানি' : 'Move Money'}
              </button>
              <button
                onClick={() => setTransferType('TRANSFER_TO_OUTLET')}
                className={`flex-1 py-1.5 rounded-lg text-xs font-bold border ${
                  transferType === 'TRANSFER_TO_OUTLET'
                    ? 'bg-teal-500 text-white border-teal-500'
                    : `${inputBg}`
                }`}
              >
                                {isBn ? 'আউটলেটে ট্রান্সফার' : 'Transfer to Outlet'}
              </button>
            </div>

                        {transferType === 'RTGS' && (
              <div className={`rounded-lg border p-2 ${inputBg}`}>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                                    <span className="text-xs font-bold text-slate-500">
                    {isBn ? 'RTGS চার্জ' : 'RTGS Charge'}
                  </span>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => setRtgsChargeEnabled(true)}
                      className={`px-3 py-1 rounded-md text-[11px] font-bold border ${
                        rtgsChargeEnabled ? 'bg-teal-700 text-white border-teal-600' : `${inputBg}`
                      }`}
                    >
                                           {isBn ? 'হ্যাঁ' : 'Yes'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setRtgsChargeEnabled(false)}
                      className={`px-3 py-1 rounded-md text-[11px] font-bold border ${
                        !rtgsChargeEnabled ? 'bg-rose-500 text-white border-rose-500' : `${inputBg}`
                      }`}
                    >
                                           {isBn ? 'না' : 'No'}
                    </button>
                  </div>
                </div>
                <input
                  type="number"
                  min={0}
                  value={rtgsChargeAmount}
                  onChange={(e) => setRtgsChargeAmount(e.target.value)}
                  disabled={!rtgsChargeEnabled}
                                    placeholder={isBn ? 'চার্জের পরিমাণ' : 'Charge amount'}
                  className={`w-full rounded-lg border px-2 py-1.5 text-xs ${inputBg} ${!rtgsChargeEnabled ? 'opacity-40 cursor-not-allowed' : ''}`}
                />
              </div>
            )}

            <input
              type="number"
              min={0}
              value={amountInput}
              onChange={(e) => setAmountInput(e.target.value)}
                            placeholder={isBn ? 'পরিমাণ' : 'Amount'}
              className={`w-full rounded-lg border px-2 py-1.5 text-xs ${inputBg}`}
            />
            <input
              value={note}
              onChange={(e) => setNote(e.target.value)}
                          placeholder={isBn ? 'নোট (ঐচ্ছিক)' : 'Note (optional)'}
              className={`w-full rounded-lg border px-2 py-1.5 text-xs ${inputBg}`}
            />

            {transferType === 'TRANSFER_TO_OUTLET' && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setOutletDropdownOpen((v) => !v)}
                  className={`w-full flex items-center justify-between rounded-lg border px-2 py-1.5 text-xs font-semibold ${inputBg}`}
                >
                                   <span className="truncate">
                    {selectedDestinationOutlet
                      ? selectedDestinationOutlet.name
                      : (isBn ? 'গন্তব্য আউটলেট নির্বাচন করুন' : 'Select Destination Outlet')}
                  </span>
                  <ChevronDown size={13} className="text-slate-400 shrink-0" />
                </button>
                {outletDropdownOpen && (
                  <div className={`absolute z-30 mt-1 w-full rounded-xl border shadow-lg ${cardBg}`}>
                    <div className="p-2 border-b border-[#2C4A47]/20">
                      <input
                        autoFocus
                        value={outletSearchTerm}
                        onChange={(e) => setOutletSearchTerm(e.target.value)}
                                                placeholder={isBn ? 'আউটলেট খুঁজুন...' : 'Search outlet...'}
                        className={`w-full rounded-lg border px-2 py-1 text-xs ${inputBg}`}
                      />
                    </div>
                    <div className="max-h-40 overflow-y-auto">
                      {filteredOutlets.length === 0 && (
                                               <div className="text-[11px] text-slate-500 text-center py-3">
                          {isBn ? 'কোনো আউটলেট পাওয়া যায়নি।' : 'No outlet found.'}
                        </div>
                      )}
                      {filteredOutlets.map((o) => (
                        <button
                          key={o.id}
                          type="button"
                          onClick={() => {
                            setDestinationOutletId(o.id);
                            setOutletDropdownOpen(false);
                            setOutletSearchTerm('');
                          }}
                          className={`w-full text-left px-3 py-1.5 text-xs font-semibold hover:bg-teal-600/10 ${
                            destinationOutletId === o.id ? 'text-teal-600' : ''
                          }`}
                        >
                          {o.name} {o.code ? `(${o.code})` : ''}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

                        <button
              onClick={handleSaveTransfer}
              disabled={!canSaveTransfer}
              className="w-full py-1.5 rounded-lg bg-gradient-to-r from-[#0B3B39] to-[#0F766E] text-white text-xs font-bold disabled:opacity-40 disabled:cursor-not-allowed"
            >
                           {isBn ? 'ট্রান্সফার সংরক্ষণ করুন' : 'Save Transfer'}
            </button>
          </div>

                            {/* Right: Segregation panel (enabled for RTGS & Transfer to Outlet, disabled for Move Money) */}
         <div className={`rounded-xl border p-3 space-y-2 transition-all ${inputBg} ${transferType === 'MOVE_MONEY' ? 'opacity-40 grayscale pointer-events-none' : ''}`}>
              <div className="text-xs font-bold flex items-center gap-1.5 text-teal-800 mb-1">
                                {isBn ? 'নোটের হিসাব' : 'Segregation'}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  {DENOM_LEFT.map((d) => (
                    <div key={d.key} className="flex items-center gap-1.5">
                      <span className="text-[10px] w-9 font-semibold text-slate-500">{isBn ? '৳' : 'Tk'}{d.value}</span>
                      <input
                        type="number"
                        min={0}
                                                disabled={transferType === 'MOVE_MONEY'}
                        value={denoms[d.key] || ''}
                        onChange={(e) => handleDenomChange(d.key, e.target.value)}
                        placeholder="0"
                        className={`w-full rounded-lg border px-2 py-1 text-xs ${inputBg}`}
                      />
                    </div>
                  ))}
                </div>
                <div className="space-y-1.5">
                  {DENOM_RIGHT.map((d) => (
                    <div key={d.key} className="flex items-center gap-1.5">
                      <span className="text-[10px] w-9 font-semibold text-slate-500">{isBn ? '৳' : 'Tk'}{d.value}</span>
                      <input
                        type="number"
                        min={0}
                                                disabled={transferType === 'MOVE_MONEY'}
                        value={denoms[d.key] || ''}
                        onChange={(e) => handleDenomChange(d.key, e.target.value)}
                        placeholder="0"
                        className={`w-full rounded-lg border px-2 py-1 text-xs ${inputBg}`}
                      />
                    </div>
                  ))}
                </div>
              </div>
              <div className="flex items-center justify-end gap-2 text-[11px] font-bold pt-1 border-t border-[#2C4A47]/30">
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(String(segregatedTotal));
                    setCopiedTotal(true);
                    setTimeout(() => setCopiedTotal(false), 1500);
                  }}
                                    title={isBn ? 'সঠিক পরিমাণ কপি করুন' : 'Copy exact amount'}
                  className={`p-1 rounded-md border transition-colors ${
                    copiedTotal
                      ? 'border-teal-600 text-teal-600'
                      : isDark
                      ? 'border-[#2C4A47] text-slate-400 hover:text-slate-200'
                      : 'border-[#DDE7E2] text-slate-500 hover:text-slate-800'
                  }`}
                               >
                  {copiedTotal ? <Check size={12} /> : <Copy size={12} />}
                </button>
                                {isBn ? 'মোট নোটের পরিমাণ:' : 'Segregated Total:'} ৳ {segregatedTotal.toLocaleString()}
              </div>
                      </div>
        </div>
                  </div>
        )}

        {activeTab === 'history' && (
          <div className="animate-tab-fade">
            <div className="flex items-center justify-between gap-2 mb-3 flex-wrap">
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setHistoryTypeDropdownOpen((v) => !v)}
                  className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold ${inputBg}`}
                >
                                  {historyTypeFilter === 'ALL'
                    ? (isBn ? 'সকল ধরন' : 'All Types')
                    : historyTypeLabel(historyTypeFilter)}
                  <ChevronDown size={12} className="text-slate-400" />
                </button>
                {historyTypeDropdownOpen && (
                  <div className={`absolute left-0 z-20 mt-1 w-40 rounded-xl border shadow-lg max-h-64 overflow-y-auto ${cardBg}`}>
                    {['ALL', 'CD', 'CW', 'ID', 'LD', 'LR', 'BC', 'RTGS', 'MOVE_MONEY', 'TRANSFER_TO_OUTLET'].map((tp) => (
                      <button
                        key={tp}
                        type="button"
                        onClick={() => { setHistoryTypeFilter(tp); setHistoryTypeDropdownOpen(false); }}
                        className={`w-full text-left px-3 py-2 text-xs font-semibold hover:bg-teal-600/10 ${historyTypeFilter === tp ? 'text-teal-600' : ''}`}
                      >
                                                {tp === 'ALL'
                          ? (isBn ? 'সকল ধরন' : 'All Types')
                          : historyTypeLabel(tp)}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="relative">
                <button
                  onClick={() => setDatePickerOpen((v) => !v)}
                  className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold ${inputBg}`}
                >
                  <Calendar size={12} className="text-teal-600" />
                  {dateFilter
                    ? new Date(dateFilter + 'T00:00:00').toLocaleDateString(isBn ? 'bn-BD' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
                                        : (isBn ? 'সকল তারিখ' : 'All Dates')}
                  <ChevronDown size={12} className="text-slate-400" />
                </button>

                <div
                  className={`absolute right-0 z-30 mt-2 w-72 rounded-2xl border shadow-lg p-3 origin-top-right transition-all duration-150 ease-out ${cardBg} ${
                    datePickerOpen ? 'opacity-100 scale-100 pointer-events-auto' : 'opacity-0 scale-95 pointer-events-none'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <button
                      onClick={() =>
                        setCalendarMonth((prev) => {
                          const m = prev.month === 0 ? 11 : prev.month - 1;
                          const y = prev.month === 0 ? prev.year - 1 : prev.year;
                          return { year: y, month: m };
                        })
                      }
                      className="p-1 rounded-lg hover:bg-teal-600/10 text-slate-500"
                    >
                      <ChevronLeft size={16} />
                    </button>
                    <div className="flex items-center gap-1">
                      <div className="relative">
                        <button
                          type="button"
                          onClick={() => { setMonthDropdownOpen((v) => !v); setYearDropdownOpen(false); }}
                          className={`text-xs font-bold py-1 px-2 rounded-md border cursor-pointer flex items-center gap-1 ${
                            isDark ? 'bg-[#0A2422] border-[#2C4A47] text-white' : 'bg-[#F4FAF8] border-[#DDE7E2] text-slate-900'
                          }`}
                        >
                          {monthNamesList[calendarMonth.month]}
                          <span className="text-[9px] opacity-60">▼</span>
                        </button>
                        {monthDropdownOpen && (
                          <div
                            className={`absolute left-0 top-full mt-1 z-50 max-h-48 overflow-y-auto rounded-lg border shadow-xl w-32 ${
                              isDark ? 'bg-[#173B37] border-[#2C4A47]' : 'bg-white border-[#DDE7E2]'
                            }`}
                          >
                            {monthNamesList.map((mName, idx) => (
                              <button
                                key={mName}
                                type="button"
                                onClick={() => {
                                  setCalendarMonth((prev) => ({ ...prev, month: idx }));
                                  setMonthDropdownOpen(false);
                                }}
                                className={`w-full text-left text-xs font-semibold px-3 py-1.5 cursor-pointer ${
                                  idx === calendarMonth.month
                                    ? 'bg-teal-800 text-white'
                                    : isDark
                                    ? 'text-slate-200 hover:bg-[#1C3A37]'
                                    : 'text-slate-800 hover:bg-[#E8F4F1]'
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
                          onClick={() => { setYearDropdownOpen((v) => !v); setMonthDropdownOpen(false); }}
                          className={`text-xs font-bold py-1 px-2 rounded-md border cursor-pointer font-mono flex items-center gap-1 ${
                            isDark ? 'bg-[#0A2422] border-[#2C4A47] text-white' : 'bg-[#F4FAF8] border-[#DDE7E2] text-slate-900'
                          }`}
                        >
                          {calendarMonth.year}
                          <span className="text-[9px] opacity-60">▼</span>
                        </button>
                        {yearDropdownOpen && (
                          <div
                            className={`absolute left-0 top-full mt-1 z-50 max-h-48 overflow-y-auto rounded-lg border shadow-xl w-20 ${
                              isDark ? 'bg-[#173B37] border-[#2C4A47]' : 'bg-white border-[#DDE7E2]'
                            }`}
                          >
                            {yearOptionsList.map((y) => (
                              <button
                                key={y}
                                type="button"
                                onClick={() => {
                                  setCalendarMonth((prev) => ({ ...prev, year: y }));
                                  setYearDropdownOpen(false);
                                }}
                                className={`w-full text-left text-xs font-semibold px-3 py-1.5 cursor-pointer font-mono ${
                                  y === calendarMonth.year
                                    ? 'bg-teal-800 text-white'
                                    : isDark
                                    ? 'text-slate-200 hover:bg-[#1C3A37]'
                                    : 'text-slate-800 hover:bg-[#E8F4F1]'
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
                      onClick={() =>
                        setCalendarMonth((prev) => {
                          const m = prev.month === 11 ? 0 : prev.month + 1;
                          const y = prev.month === 11 ? prev.year + 1 : prev.year;
                          return { year: y, month: m };
                        })
                      }
                      className="p-1 rounded-lg hover:bg-teal-600/10 text-slate-500"
                    >
                      <ChevronRight size={16} />
                    </button>
                  </div>

                  <div className="grid grid-cols-7 gap-1 mb-1">
                                       {(isBn
                      ? ['রবি', 'সোম', 'মঙ্গল', 'বুধ', 'বৃহস্পতি', 'শুক্র', 'শনি']
                      : ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']
                    ).map((d, i) => (
                      <div
                        key={d}
                        className={`text-center text-[10px] font-bold ${i === 5 || i === 6 ? 'text-rose-500' : 'text-slate-400'}`}
                      >
                        {d}
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-7 gap-1">
                    {Array.from({ length: new Date(calendarMonth.year, calendarMonth.month, 1).getDay() }).map((_, i) => (
                      <div key={`blank-${i}`} />
                    ))}
                    {Array.from({ length: new Date(calendarMonth.year, calendarMonth.month + 1, 0).getDate() }).map((_, i) => {
                      const day = i + 1;
                      const dow = new Date(calendarMonth.year, calendarMonth.month, day).getDay();
                      const isWeekend = dow === 5 || dow === 6;
                      const dateStr = `${calendarMonth.year}-${String(calendarMonth.month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                      const isSelected = dateFilter === dateStr;
                      const isToday = dateStr === new Date().toLocaleDateString('en-CA');
                      return (
                        <button
                          key={day}
                          onClick={() => {
                            setDateFilter(dateStr);
                            setDatePickerOpen(false);
                          }}
                          className={`h-8 rounded-lg text-xs font-semibold transition ${
                            isSelected
                              ? 'bg-teal-700 text-white'
                              : isToday
                              ? 'border border-teal-600 text-teal-600'
                              : isWeekend
                              ? 'text-rose-500 hover:bg-rose-500/10'
                              : 'hover:bg-teal-600/10'
                          }`}
                        >
                          {day}
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex items-center justify-between mt-2 pt-2 border-t border-[#2C4A47]/20">
                    <button
                      onClick={() => {
                        setDateFilter('');
                        setDatePickerOpen(false);
                      }}
                      className="text-xs font-semibold text-rose-500"
                    >
                                           {isBn ? 'পরিষ্কার' : 'Clear'}
                    </button>
                    <button
                      onClick={() => {
                        const t = new Date();
                        setCalendarMonth({ year: t.getFullYear(), month: t.getMonth() });
                        setDateFilter(t.toLocaleDateString('en-CA'));
                        setDatePickerOpen(false);
                      }}
                      className="text-xs font-semibold text-teal-600"
                    >
                                            {isBn ? 'আজ' : 'Today'}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div className={`flex items-center justify-between rounded-lg border px-3 py-2 mb-2 text-[11px] font-bold ${inputBg}`}>
              <span>
                               {isBn ? 'মোট' : 'Total'} (
                {historyTypeFilter === 'ALL'
                  ? (isBn ? 'সকল ধরন' : 'All Types')
                  : historyTypeLabel(historyTypeFilter)} ·{' '}
                {dateFilter
                  ? new Date(dateFilter + 'T00:00:00').toLocaleDateString(isBn ? 'bn-BD' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
                                   : (isBn ? 'সকল তারিখ' : 'All Dates')})
              </span>
              <span>৳ {combinedHistoryTotal.toLocaleString()}</span>
            </div>

            <div className="space-y-1.5 max-h-96 overflow-y-auto">
              {combinedUserHistory.length === 0 && (
                              <div className="text-xs text-slate-500 text-center py-6">
                  {isBn
                    ? 'কোনো লেনদেনের ইতিহাস পাওয়া যায়নি।'
                    : 'No transaction history found.'}
                </div>
              )}
                            {combinedUserHistory.map((h) => (
                <div key={h.id} className={`relative rounded-lg border px-3 py-2 text-[11px] ${inputBg}`}>
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="font-bold">{historyTypeLabel(h.historyType)}</span>
                      {h.note ? <span className="text-slate-500"> ({h.note})</span> : null}
                      {h.bearerName ? (
                        <span className="ml-1 inline-block px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-600 text-[9px] font-bold align-middle">
                                                    {isBn ? 'বাহক:' : 'Bearer:'} {h.bearerName}
                        </span>
                      ) : null}
                      <div className="text-slate-500">{new Date(h.createdAt).toLocaleString(isBn ? 'bn-BD' : undefined)}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setNoteEditRowId(noteEditRowId === h.id ? null : h.id);
                          setNoteInputText('');
                        }}
                        className="text-slate-400 hover:text-teal-600"
                        title={isBn ? 'নোট যোগ করুন' : 'Add Note'}
                        aria-label={isBn ? 'নোট যোগ করুন' : 'Add Note'}
                      >
                        <StickyNote size={14} />
                      </button>
                      <div className="font-extrabold">৳ {h.amount.toLocaleString()}</div>
                    </div>
                  </div>
                                  </div>
              ))}
            </div>
          </div>
        )}

        {/* Note Popup — rendered as a centered modal, outside the scrollable list */}
        {noteEditRowId && (() => {
          const targetRow = combinedUserHistory.find((h) => h.id === noteEditRowId);
          if (!targetRow) return null;
          return (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
              <div className={`rounded-2xl border shadow-lg p-4 max-w-sm w-full ${cardBg}`}>
                <div className="flex items-center justify-between mb-2">
                                   <span className="text-sm font-bold">
                    {isBn ? 'নোট যোগ করুন' : 'Add Note'}
                  </span>
                  <button type="button" onClick={() => setNoteEditRowId(null)} className="text-slate-400" title={isBn ? 'বন্ধ করুন' : 'Close'} aria-label={isBn ? 'বন্ধ করুন' : 'Close'}>
                    <X size={16} />
                  </button>
                </div>
                <textarea
                  value={noteInputText}
                  onChange={(e) => setNoteInputText(e.target.value)}
                                   placeholder={
                    isBn
                      ? 'আপনার সংশোধনের নোট লিখুন...'
                      : 'Note your correction...'
                  }
                  rows={3}
                  autoFocus
                  className={`w-full rounded-lg border px-2 py-1.5 text-xs mb-3 ${inputBg}`}
                />
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setNoteEditRowId(null)}
                    className={`flex-1 py-1.5 rounded-lg text-xs font-semibold border ${inputBg}`}
                  >
                                       {isBn ? 'বাতিল' : 'Cancel'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSubmitRowNote(targetRow)}
                    className="flex-1 py-1.5 rounded-lg bg-gradient-to-r from-[#0B3B39] to-[#0F766E] text-white text-xs font-bold"
                  >
                                        {isBn ? 'জমা দিন' : 'Submit'}
                  </button>
                </div>
              </div>
            </div>
          );
              })()}

      </div>
    </div>
  );
};
