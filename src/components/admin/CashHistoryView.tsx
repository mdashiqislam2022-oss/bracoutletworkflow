import React, { useState, useMemo } from 'react';
import { useApp } from '../../context/AppContext';
import { History, Building2, ChevronDown, Calendar, ChevronLeft, ChevronRight } from 'lucide-react';
import { DenominationCounts } from '../../types';

const DENOM_LIST: { key: keyof DenominationCounts; value: number }[] = [
  { key: 'note1', value: 1 }, { key: 'note2', value: 2 }, { key: 'note5', value: 5 },
  { key: 'note10', value: 10 }, { key: 'note20', value: 20 }, { key: 'note50', value: 50 },
  { key: 'note100', value: 100 }, { key: 'note200', value: 200 }, { key: 'note500', value: 500 },
  { key: 'note1000', value: 1000 }
];

export const CashHistoryView: React.FC = () => {
  const { outlets, motherAmounts, outletTransfers, cashTransfers, denominationAdjustments, userPreferences } = useApp();
   const isDark = (userPreferences.theme === 'dark' || userPreferences.theme === 'sapphire');
  const isBn = userPreferences.language === 'bn';
  const cardBg = isDark ? 'bg-[#1A2333] border-slate-800' : 'bg-white border-slate-200';
  const inputBg = isDark ? 'bg-[#0F172A] border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-900';

  const [viewOutlet, setViewOutlet] = useState('ALL');
  const [outletDropdownOpen, setOutletDropdownOpen] = useState(false);
  const [expandedHistoryId, setExpandedHistoryId] = useState<string | null>(null);

  const [historyDateFilter, setHistoryDateFilter] = useState('');
  const [historyDatePickerOpen, setHistoryDatePickerOpen] = useState(false);
  const [historyCalendarMonth, setHistoryCalendarMonth] = useState(() => {
    const d = new Date();
    return { year: d.getFullYear(), month: d.getMonth() };
  });
  const [historyMonthDropdownOpen, setHistoryMonthDropdownOpen] = useState(false);
  const [historyYearDropdownOpen, setHistoryYearDropdownOpen] = useState(false);
   const historyMonthNamesList = isBn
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
  const historyYearOptionsList = Array.from({ length: 20 }, (_, i) => 2020 + i);

  const selectedOutletName =
    viewOutlet === 'ALL'
      ? (isBn ? 'সকল আউটলেট' : 'All Outlets')
      : outlets.find((o) => o.id === viewOutlet)?.name ||
        (isBn ? 'সকল আউটলেট' : 'All Outlets');

  const getPreviousMotherAmount = (record: { outletId: string; createdAt: string }): number => {
    const prior = motherAmounts
      .filter((m) => m.outletId === record.outletId && new Date(m.createdAt).getTime() < new Date(record.createdAt).getTime())
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0];
    return prior?.amount || 0;
  };

   const translateHistoryKind = (kind: string): string => {
    if (!isBn) return kind;

    const labels: Record<string, string> = {
      'Mother Amount': 'মাদার অ্যামাউন্ট',
      'Transfer': 'টাকা স্থানান্তর',
      'RTGS Transfer': 'RTGS স্থানান্তর',
      'Transfer to Outlet': 'আউটলেটে টাকা স্থানান্তর',
      'Denomination Adjustment': 'নোটের সংখ্যা সমন্বয়'
    };

    return labels[kind] || kind;
  };

  const getMotherAmountReasonTag = (note?: string): string => {
    if (!note) return 'Manual';
    if (note.startsWith('Manual added')) return 'Manual +';
    if (note.startsWith('Manual subtracted')) return 'Manual −';
    if (note.includes('CD transaction')) return 'CD';
    if (note.includes('CW transaction')) return 'CW';
    if (note.includes('ID transaction')) return 'ID';
    if (note.includes('LD transaction')) return 'LD';
    if (note.includes('LR transaction')) return 'LR';
    if (note.includes('BC transaction')) return 'BC';
    if (note.includes('Move Money')) return 'Move Money';
    if (note.includes('RTGS')) return 'RTGS';
    if (note.includes('Cross-outlet')) return 'Cross-Outlet';
    return 'Adjustment';
  };

    const combinedHistory = useMemo(() => {
    const items = [
      ...motherAmounts.map((m) => ({ ...m, kind: 'Mother Amount' as const })),
      ...outletTransfers.map((t) => ({ ...t, kind: 'Transfer' as const })),
      ...cashTransfers
        .filter((t) => t.transferType === 'RTGS')
        .map((t) => ({ ...t, setByUserName: t.userName, kind: 'RTGS Transfer' as const })),
      ...cashTransfers
        .filter((t) => t.transferType === 'TRANSFER_TO_OUTLET')
        .map((t) => ({ ...t, setByUserName: t.userName, kind: 'Transfer to Outlet' as const })),
      ...denominationAdjustments.map((a) => ({
        ...a,
        amount: a.changeAmount,
        note: `Tk${a.denomValue}: ${a.previousCount} → ${a.newCount}`,
        kind: 'Denomination Adjustment' as const
      }))
    ];
    let scoped =
      viewOutlet === 'ALL'
        ? items
        : items.filter((i) => i.outletId === viewOutlet || (i as any).destinationOutletId === viewOutlet);
    if (historyDateFilter) {
      scoped = scoped.filter((i) => new Date(i.createdAt).toLocaleDateString('en-CA') === historyDateFilter);
    }
    return scoped.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
   }, [motherAmounts, outletTransfers, cashTransfers, denominationAdjustments, viewOutlet, historyDateFilter]);

  return (
    <div className="space-y-4 md:space-y-6">
      <div className={`rounded-2xl border p-4 md:p-5 ${cardBg}`}>
        <h2 className={`font-bold text-lg flex items-center gap-2 mb-4 ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>
                   <History className="text-emerald-500" size={20} />
          {isBn
            ? 'নগদ ও মাদার অ্যামাউন্টের ইতিহাস'
            : 'Cash & Mother Amount History'}
        </h2>

        <div className="flex flex-wrap items-center gap-2 mb-4">
          {/* Outlet Filter */}
          <div className="relative flex-1 min-w-[200px]">
            <button
              onClick={() => setOutletDropdownOpen((v) => !v)}
              className={`w-full flex items-center justify-between rounded-lg border px-3 py-2 text-sm font-semibold ${inputBg}`}
            >
              <span className="flex items-center gap-2 truncate">
                <Building2 size={15} className="text-emerald-500 shrink-0" /> {selectedOutletName}
              </span>
              <ChevronDown size={15} className="text-slate-400 shrink-0" />
            </button>
            {outletDropdownOpen && (
              <div className={`absolute z-20 mt-1 w-full rounded-xl border shadow-lg max-h-64 overflow-y-auto ${cardBg}`}>
                <button
                  onClick={() => { setViewOutlet('ALL'); setOutletDropdownOpen(false); }}
                  className={`w-full text-left px-3 py-2 text-xs font-semibold hover:bg-emerald-500/10 ${viewOutlet === 'ALL' ? 'text-emerald-500' : ''}`}
                >
                                   {isBn ? 'সকল আউটলেট' : 'All Outlets'}
                </button>
                {outlets.map((o) => (
                  <button
                    key={o.id}
                    onClick={() => { setViewOutlet(o.id); setOutletDropdownOpen(false); }}
                    className={`w-full text-left px-3 py-2 text-xs font-semibold hover:bg-emerald-500/10 ${viewOutlet === o.id ? 'text-emerald-500' : ''}`}
                  >
                    {o.name} {o.code ? `(${o.code})` : ''}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Date Picker */}
          <div className="relative">
            <button
              onClick={() => setHistoryDatePickerOpen((v) => !v)}
              className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold ${inputBg}`}
            >
              <Calendar size={13} className="text-emerald-500" />
                            {historyDateFilter
                ? new Date(historyDateFilter + 'T00:00:00').toLocaleDateString(
                    isBn ? 'bn-BD' : 'en-GB',
                    { day: 'numeric', month: 'short', year: 'numeric' }
                  )
                : (isBn ? 'তারিখ নির্বাচন করুন' : 'Select Date')}
            </button>

            <div
              className={`absolute right-0 z-30 mt-2 w-72 rounded-2xl border shadow-lg p-3 origin-top-right transition-all duration-150 ease-out ${cardBg} ${
                historyDatePickerOpen ? 'opacity-100 scale-100 pointer-events-auto' : 'opacity-0 scale-95 pointer-events-none'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <button
                  onClick={() =>
                    setHistoryCalendarMonth((prev) => {
                      const m = prev.month === 0 ? 11 : prev.month - 1;
                      const y = prev.month === 0 ? prev.year - 1 : prev.year;
                      return { year: y, month: m };
                    })
                  }
                  className="p-1 rounded-lg hover:bg-emerald-500/10 text-slate-500"
                >
                  <ChevronLeft size={16} />
                </button>
                <div className="flex items-center gap-1">
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => { setHistoryMonthDropdownOpen((v) => !v); setHistoryYearDropdownOpen(false); }}
                      className={`text-xs font-bold py-1 px-2 rounded-md border cursor-pointer flex items-center gap-1 ${
                        isDark ? 'bg-slate-900 border-slate-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
                      }`}
                    >
                      {historyMonthNamesList[historyCalendarMonth.month]}
                      <span className="text-[9px] opacity-60">▼</span>
                    </button>
                    {historyMonthDropdownOpen && (
                      <div
                        className={`absolute left-0 top-full mt-1 z-50 max-h-48 overflow-y-auto rounded-lg border shadow-xl w-32 ${
                          isDark ? 'bg-[#1E293B] border-slate-700' : 'bg-white border-slate-200'
                        }`}
                      >
                        {historyMonthNamesList.map((mName, idx) => (
                          <button
                            key={mName}
                            type="button"
                            onClick={() => {
                              setHistoryCalendarMonth((prev) => ({ ...prev, month: idx }));
                              setHistoryMonthDropdownOpen(false);
                            }}
                            className={`w-full text-left text-xs font-semibold px-3 py-1.5 cursor-pointer ${
                              idx === historyCalendarMonth.month
                                ? 'bg-emerald-600 text-white'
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
                      onClick={() => { setHistoryYearDropdownOpen((v) => !v); setHistoryMonthDropdownOpen(false); }}
                      className={`text-xs font-bold py-1 px-2 rounded-md border cursor-pointer font-mono flex items-center gap-1 ${
                        isDark ? 'bg-slate-900 border-slate-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
                      }`}
                    >
                      {historyCalendarMonth.year}
                      <span className="text-[9px] opacity-60">▼</span>
                    </button>
                    {historyYearDropdownOpen && (
                      <div
                        className={`absolute left-0 top-full mt-1 z-50 max-h-48 overflow-y-auto rounded-lg border shadow-xl w-20 ${
                          isDark ? 'bg-[#1E293B] border-slate-700' : 'bg-white border-slate-200'
                        }`}
                      >
                        {historyYearOptionsList.map((y) => (
                          <button
                            key={y}
                            type="button"
                            onClick={() => {
                              setHistoryCalendarMonth((prev) => ({ ...prev, year: y }));
                              setHistoryYearDropdownOpen(false);
                            }}
                            className={`w-full text-left text-xs font-semibold px-3 py-1.5 cursor-pointer font-mono ${
                              y === historyCalendarMonth.year
                                ? 'bg-emerald-600 text-white'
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
                  onClick={() =>
                    setHistoryCalendarMonth((prev) => {
                      const m = prev.month === 11 ? 0 : prev.month + 1;
                      const y = prev.month === 11 ? prev.year + 1 : prev.year;
                      return { year: y, month: m };
                    })
                  }
                  className="p-1 rounded-lg hover:bg-emerald-500/10 text-slate-500"
                >
                  <ChevronRight size={16} />
                </button>
              </div>

              <div className="grid grid-cols-7 gap-1 mb-1">
                               {(isBn
                  ? ['রবি', 'সোম', 'মঙ্গল', 'বুধ', 'বৃহস্পতি', 'শুক্র', 'শনি']
                  : ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']
                ).map((d, i) => (
                  <div key={d} className={`text-center text-[10px] font-bold ${i === 5 || i === 6 ? 'text-rose-500' : 'text-slate-400'}`}>
                    {d}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-1">
                {Array.from({ length: new Date(historyCalendarMonth.year, historyCalendarMonth.month, 1).getDay() }).map((_, i) => (
                  <div key={`blank-${i}`} />
                ))}
                {Array.from({ length: new Date(historyCalendarMonth.year, historyCalendarMonth.month + 1, 0).getDate() }).map((_, i) => {
                  const day = i + 1;
                  const dow = new Date(historyCalendarMonth.year, historyCalendarMonth.month, day).getDay();
                  const isWeekend = dow === 5 || dow === 6;
                  const dateStr = `${historyCalendarMonth.year}-${String(historyCalendarMonth.month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                  const isSelected = historyDateFilter === dateStr;
                  const isToday = dateStr === new Date().toLocaleDateString('en-CA');
                  return (
                    <button
                      key={day}
                      onClick={() => {
                        setHistoryDateFilter(dateStr);
                        setHistoryDatePickerOpen(false);
                      }}
                      className={`h-8 rounded-lg text-xs font-semibold transition ${
                        isSelected
                          ? 'bg-emerald-500 text-white'
                          : isToday
                          ? 'border border-emerald-500 text-emerald-500'
                          : isWeekend
                          ? 'text-rose-500 hover:bg-rose-500/10'
                          : 'hover:bg-emerald-500/10'
                      }`}
                    >
                                            {isBn
                        ? day.toLocaleString('bn-BD', { useGrouping: false })
                        : day}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-700/20">
                <button
                  onClick={() => { setHistoryDateFilter(''); setHistoryDatePickerOpen(false); }}
                  className="text-xs font-semibold text-rose-500"
                >
                                    {isBn ? 'মুছুন' : 'Clear'}
                </button>
                <button
                  onClick={() => {
                    const t = new Date();
                    setHistoryCalendarMonth({ year: t.getFullYear(), month: t.getMonth() });
                    setHistoryDateFilter(t.toLocaleDateString('en-CA'));
                    setHistoryDatePickerOpen(false);
                  }}
                  className="text-xs font-semibold text-emerald-500"
                >
                                    {isBn ? 'আজ' : 'Today'}
                </button>
              </div>
            </div>
          </div>
        </div>

               <div className="text-xs text-slate-500 mb-2">
          {isBn
            ? `${combinedHistory.length.toLocaleString('bn-BD')}টি রেকর্ড পাওয়া গেছে`
            : `${combinedHistory.length} entries found`}
        </div>

        <div className="space-y-1.5 max-h-[70vh] overflow-y-auto">
          {combinedHistory.length === 0 && (
                       <div className="text-xs text-slate-500 text-center py-6">
              {isBn ? 'কোনো ইতিহাস পাওয়া যায়নি।' : 'No history found.'}
            </div>
          )}
          {combinedHistory.map((h) => {
            const hasDenoms = (h.kind === 'RTGS Transfer' || h.kind === 'Transfer to Outlet') && !!(h as any).denominations;
            const isOpen = expandedHistoryId === h.id;
            const motherTag = h.kind === 'Mother Amount' ? getMotherAmountReasonTag(h.note) : '';
            return (
              <div key={`${h.kind}-${h.id}`} className={`rounded-lg border ${inputBg}`}>
                <button
                  type="button"
                  onClick={() => hasDenoms && setExpandedHistoryId(isOpen ? null : h.id)}
                  className={`w-full flex items-center justify-between px-3 py-2 text-[11px] text-left ${
                    hasDenoms ? 'cursor-pointer' : 'cursor-default'
                  }`}
                >
                  <div>
                                      <span className="font-bold">
                      {translateHistoryKind(h.kind)}
                    </span> — {h.outletName}
                    {h.kind === 'Transfer to Outlet' && (h as any).destinationOutletName ? (
                      <span className="text-teal-600 font-semibold"> → {(h as any).destinationOutletName}</span>
                    ) : null}
                    {h.kind === 'Mother Amount' ? (
                      <span className={`ml-1 inline-block px-1.5 py-0.5 rounded text-[9px] font-bold align-middle ${
                        motherTag === 'CW' || motherTag === 'LD' ? 'bg-red-500/10 text-red-600' : 'bg-emerald-500/10 text-emerald-600'
                      }`}>
                        {isBn ? ({ 'Manual': 'ম্যানুয়াল', 'Manual +': 'ম্যানুয়াল +', 'Manual −': 'ম্যানুয়াল −', 'Move Money': 'টাকা সরানো', 'Cross-Outlet': 'আউটলেট-বহির্ভূত', 'Adjustment': 'সমন্বয়' } as Record<string, string>)[motherTag] || motherTag : motherTag}
                      </span>
                    ) : (
                      h.note ? <span className="text-slate-500"> ({h.note})</span> : null
                    )}
                    {h.kind === 'Mother Amount' && (
                      <div className="text-slate-500">
                                                {isBn ? 'আগে:' : 'Before:'} ৳
                        {getPreviousMotherAmount(h).toLocaleString(
                          isBn ? 'bn-BD' : 'en-US'
                        )}
                        {' → '}
                        {isBn ? 'পরে:' : 'After:'} ৳
                        {h.amount.toLocaleString(isBn ? 'bn-BD' : 'en-US')}
                        {' '}
                        <span className={h.amount >= getPreviousMotherAmount(h) ? 'text-emerald-600 font-semibold' : 'text-red-500 font-semibold'}>
                          ({h.amount >= getPreviousMotherAmount(h) ? '+' : ''}{(h.amount - getPreviousMotherAmount(h)).toLocaleString(isBn ? 'bn-BD' : 'en-US')})
                        </span>
                      </div>
                    )}
                                       <div className="text-slate-500">
                      {new Date(h.createdAt).toLocaleString(
                        isBn ? 'bn-BD' : 'en-GB'
                      )}
                      {' · '}
                      {h.setByUserName}
                    </div>
                  </div>
                                   <div
                    className={`font-extrabold ${
                      h.kind === 'Mother Amount'
                        ? h.amount >= getPreviousMotherAmount(h)
                          ? 'text-emerald-600'
                          : 'text-red-500'
                        : h.kind === 'Denomination Adjustment'
                        ? (h.amount >= 0 ? 'text-emerald-600' : 'text-red-500')
                        : ''
                    }`}
                  >
                    {h.kind === 'Mother Amount' ? (h.amount >= getPreviousMotherAmount(h) ? '+ ' : '− ') : ''}
                    {h.kind === 'Denomination Adjustment' ? (h.amount >= 0 ? '+ ' : '− ') : ''}
                    ৳ {Math.abs(h.amount).toLocaleString(isBn ? 'bn-BD' : 'en-US')}
                  </div>
                </button>
                {isOpen && hasDenoms && (
                  <div className="px-3 pb-2 pt-1 border-t border-slate-700/20">
                    <div className="grid grid-cols-2 md:grid-cols-5 gap-2 text-[10px]">
                      {DENOM_LIST.map((d) => (
                        <div key={d.key} className="rounded-lg bg-black/5 dark:bg-white/5 px-2 py-1">
                                                   <span className="font-semibold">
                            {isBn ? '৳' : 'Tk'}
                            {d.value.toLocaleString(
                              isBn ? 'bn-BD' : 'en-US'
                            )}:
                          </span>
                          {' '}
                          {((h as any).denominations?.[d.key] || 0).toLocaleString(
                            isBn ? 'bn-BD' : 'en-US'
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
