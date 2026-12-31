import React, { useState, useRef, useEffect } from 'react';
import {
  AlertTriangle,
  Flame,
  ShieldAlert,
  Clock,
  CheckCircle2,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Filter,
  Sparkles,
  BookOpen,
  CreditCard,
  Layers,
  RotateCcw
} from 'lucide-react';
import { ChequeCardEntry } from '../../types';
import { useApp } from '../../context/AppContext';

interface ValidityCrossBannerProps {
  isDark: boolean;
  expiredItemsCount: number;
  totalDestroyedCount: number;
  destroyedFilterDate: string;
  onSelectDestroyedDate: (date: string) => void;
  destroyedChequesCountOnDate: number;
  destroyedCardsCountOnDate: number;
  destroyedTotalOnDate: number;
  activeFilter: string;
  onSetActiveFilter: (filter: any) => void;
  onSelectDestroy?: (entry: ChequeCardEntry) => void;
}

export const ValidityCrossBanner: React.FC<ValidityCrossBannerProps> = ({
  isDark,
  expiredItemsCount,
  totalDestroyedCount,
  destroyedFilterDate,
  onSelectDestroyedDate,
  destroyedChequesCountOnDate,
  destroyedCardsCountOnDate,
  destroyedTotalOnDate,
  activeFilter,
  onSetActiveFilter,
}) => {
  const { userPreferences } = useApp();
  const isBn = userPreferences.language === 'bn';
  const todayStr = new Date().toISOString().split('T')[0];
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayStr = yesterday.toISOString().split('T')[0];

  const [isDatePickerOpen, setIsDatePickerOpen] = useState(false);
  const [viewDate, setViewDate] = useState<Date>(new Date());
  const pickerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) {
        setIsDatePickerOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const renderCalendar = () => {
    const year = viewDate.getFullYear();
    const month = viewDate.getMonth();
    const monthNames = isBn
      ? [
          'জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন',
          'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর'
        ]
      : [
          'January', 'February', 'March', 'April', 'May', 'June',
          'July', 'August', 'September', 'October', 'November', 'December'
        ];

    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const firstDayOfWeek = new Date(year, month, 1).getDay();
    const daysArray = Array.from({ length: daysInMonth }, (_, i) => i + 1);
    const blanksArray = Array.from({ length: firstDayOfWeek }, (_, i) => i);

    const isSelected = (day: number) => {
      if (!destroyedFilterDate) return false;
      const [selY, selM, selD] = destroyedFilterDate.split('-').map(Number);
      return selY === year && selM === month + 1 && selD === day;
    };

    const isCurrentDay = (day: number) => {
      const t = new Date();
      return t.getFullYear() === year && t.getMonth() === month && t.getDate() === day;
    };

    return (
      <div
        className={`absolute left-0 sm:right-0 sm:left-auto top-full mt-2 z-50 w-[270px] rounded-3xl border p-3.5 shadow-2xl animate-in fade-in zoom-in-95 duration-150 ${
          isDark ? 'bg-[#0B2422] border-[#24443F] text-white' : 'bg-[#FFFEFA] border-[#DCEFEA] text-[#0B2422]'
        }`}
      >
        {/* Month & Year Selection */}
        <div className="flex items-center justify-between mb-2.5 pb-2 border-b border-[#E8F4F1] dark:border-[#12312E]">
          <button
            type="button"
            title={isBn ? 'আগের মাস' : 'Previous month'}
            aria-label={isBn ? 'আগের মাস' : 'Previous month'}
            onClick={() => setViewDate(new Date(year, month - 1, 1))}
            className="p-1 rounded-lg hover:bg-[#E8F4F1] dark:hover:bg-[#12312E] cursor-pointer"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>

          <div className="flex items-center gap-1">
            <select
              aria-label={isBn ? 'মাস নির্বাচন করুন' : 'Select month'}
              value={month}
              onChange={(e) => setViewDate(new Date(year, parseInt(e.target.value, 10), 1))}
              className={`text-xs font-black py-0.5 px-1.5 rounded-lg border cursor-pointer ${
                isDark ? 'bg-[#0B2422] border-[#24443F] text-white' : 'bg-[#F4FAF8] border-[#DCEFEA] text-[#0B2422]'
              }`}
            >
              {monthNames.map((mName, idx) => (
                <option key={mName} value={idx}>
                  {isBn ? mName : mName.slice(0, 3)}
                </option>
              ))}
            </select>

            <select
              aria-label={isBn ? 'বছর নির্বাচন করুন' : 'Select year'}
              value={year}
              onChange={(e) => setViewDate(new Date(parseInt(e.target.value, 10), month, 1))}
              className={`text-xs font-mono font-black py-0.5 px-1.5 rounded-lg border cursor-pointer ${
                isDark ? 'bg-[#0B2422] border-[#24443F] text-white' : 'bg-[#F4FAF8] border-[#DCEFEA] text-[#0B2422]'
              }`}
            >
              {Array.from({ length: 20 }, (_, i) => 2020 + i).map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            title={isBn ? 'পরের মাস' : 'Next month'}
            aria-label={isBn ? 'পরের মাস' : 'Next month'}
            onClick={() => setViewDate(new Date(year, month + 1, 1))}
            className="p-1 rounded-lg hover:bg-[#E8F4F1] dark:hover:bg-[#12312E] cursor-pointer"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Days Header */}
        <div className="grid grid-cols-7 gap-0.5 text-center mb-1">
          {(isBn ? ['রবি', 'সোম', 'মঙ্গল', 'বুধ', 'বৃহস্পতি', 'শুক্র', 'শনি'] : ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']).map((d, i) => (
            <div
              key={d}
              className={`text-[9px] font-bold ${
                i === 5 ? 'text-red-500' : 'text-[#7FA8A2] dark:text-[#5B7A76]'
              }`}
            >
              {d}
            </div>
          ))}
        </div>

        {/* Days Grid */}
        <div className="grid grid-cols-7 gap-0.5 text-center">
          {blanksArray.map((_, i) => (
            <div key={`blank-${i}`} className="h-6 w-6" />
          ))}

          {daysArray.map((day) => {
            const selected = isSelected(day);
            const current = isCurrentDay(day);

            return (
              <button
                key={day}
                type="button"
                onClick={() => {
                  const mStr = String(month + 1).padStart(2, '0');
                  const dStr = String(day).padStart(2, '0');
                  onSelectDestroyedDate(`${year}-${mStr}-${dStr}`);
                  setIsDatePickerOpen(false);
                }}
                className={`h-6 w-6 rounded-md text-[11px] font-bold flex items-center justify-center transition-all cursor-pointer ${
                  selected
                    ? 'bg-teal-600 text-white shadow-xs'
                    : current
                    ? 'bg-teal-50 text-teal-800 font-extrabold dark:bg-teal-950/60 dark:text-teal-300 border border-teal-400'
                    : isDark
                    ? 'text-[#DCEFEA] hover:bg-[#12312E]'
                    : 'text-[#12312E] hover:bg-[#E8F4F1]'
                }`}
              >
                {day}
              </button>
            );
          })}
        </div>

        {/* Quick Buttons: Today & Close */}
        <div className="mt-3 pt-2.5 border-t border-[#E8F4F1] dark:border-[#12312E] flex items-center justify-between">
          <button
            type="button"
            onClick={() => {
              onSelectDestroyedDate(todayStr);
              setViewDate(new Date());
              setIsDatePickerOpen(false);
            }}
            className="px-2.5 py-1 rounded-lg text-[10px] font-extrabold bg-teal-600 hover:bg-teal-500 text-white flex items-center gap-1 cursor-pointer"
          >
            <Sparkles className="w-2.5 h-2.5" />
            <span>{isBn ? 'আজ' : 'Today'}</span>
          </button>

          <button
            type="button"
            onClick={() => setIsDatePickerOpen(false)}
            className="px-2.5 py-1 rounded-lg text-[10px] font-bold border border-[#DCEFEA] dark:border-[#24443F] text-[#3F5F5B] dark:text-[#7FA8A2] hover:bg-[#E8F4F1] dark:hover:bg-[#12312E] cursor-pointer"
          >
            {isBn ? 'বন্ধ করুন' : 'Close'}
          </button>
        </div>
      </div>
    );
  };

  return (
    <div
      id="validity-cross-audit-banner"
      className={`p-4 sm:p-5 rounded-3xl border transition-all space-y-4 shadow-sm ${
        isDark
          ? 'bg-[#0B2422] border-teal-900/60 text-[#DCEFEA]'
          : 'bg-[#FFFEFA] border-teal-200/90 text-[#12312E]'
      }`}
    >
      {/* Top Section: Audit Notice & Active Overdue Alert */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5 border-b pb-3.5 border-[#E8F4F1] dark:border-[#12312E]/80">
        <div className="flex items-start sm:items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-red-500/15 text-red-700 dark:text-red-400 flex items-center justify-center font-bold shrink-0 shadow-xs">
            <Flame className="w-6 h-6 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-sm sm:text-base font-black text-[#0B2422] dark:text-white">
                {isBn ? 'মেয়াদ অতিক্রম (৯০+ দিন) কমপ্লায়েন্স ও ধ্বংস ড্যাশবোর্ড' : 'Validity Cross (90+ Days) Compliance & Destruction Dashboard'}
              </h3>
              {expiredItemsCount > 0 ? (
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-[#B42318] text-white animate-pulse">
                  ⚠️ {expiredItemsCount} {isBn ? 'টি জিনিস ধ্বংস করতে হবে' : 'Items Must Be Destroyed'}
                </span>
              ) : (
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-teal-600 text-white">
                  ✓ {isBn ? 'ভল্টের অবস্থা সম্পূর্ণ কমপ্লায়েন্ট' : 'Vault Status Fully Compliant'}
                </span>
              )}
            </div>
            <p className="text-xs text-[#3F5F5B] dark:text-[#7FA8A2] mt-1 max-w-2xl leading-relaxed">
              {isBn ? 'BRAC Bank ভল্ট বিধি অনুযায়ী, ৯০ দিনের বেশি সময় ধরে সংগ্রহ না করা চেক বই ও ডেবিট কার্ড শারীরিকভাবে ছিদ্র করে ধ্বংস হিসেবে রেকর্ড করতে হবে।' : 'Under BRAC Bank vault regulations, cheque books & debit cards pending uncollected for over 90 days must be physically perforated and logged as destroyed.'}
            </p>
          </div>
        </div>

        {/* Quick Switch Buttons for Validity Cross vs Destroyed */}
        <div className="flex items-center gap-2 flex-wrap self-start lg:self-center shrink-0">
          <button
            type="button"
            onClick={() => onSetActiveFilter('VALIDITY_CROSS')}
            className={`px-3 py-1.5 rounded-2xl text-xs font-black transition-all cursor-pointer flex items-center gap-1.5 ${
              activeFilter === 'VALIDITY_CROSS'
                ? 'bg-[#B42318] text-white shadow-md'
                : 'bg-red-500/10 hover:bg-red-500/20 text-red-700 dark:text-red-300 border border-red-500/30'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>{isBn ? '৯০+ দিন অতিক্রম' : '90+d Overdue'} ({expiredItemsCount})</span>
          </button>

          <button
            type="button"
            onClick={() => onSetActiveFilter('DESTROYED')}
            className={`px-3 py-1.5 rounded-2xl text-xs font-black transition-all cursor-pointer flex items-center gap-1.5 ${
              activeFilter === 'DESTROYED'
                ? 'bg-[#0B2422] text-white dark:bg-[#FFFEFA] dark:text-[#0B2422] shadow-md'
                : 'bg-[#E8F4F1] hover:bg-[#DCEFEA] dark:bg-[#12312E] dark:hover:bg-[#24443F] text-[#24443F] dark:text-[#BFE0D8] border border-[#DCEFEA] dark:border-[#24443F]'
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>{isBn ? 'সব ধ্বংসকৃত' : 'All Destroyed'} ({totalDestroyedCount})</span>
          </button>
        </div>
      </div>

      {/* Date Picker & Specific Destruction Date Analysis Box (User Request) */}
      <div
        id="destruction-date-picker-section"
        className={`p-3.5 sm:p-4 rounded-2xl border ${
          isDark
            ? 'bg-[#0B2422]/60 border-[#12312E] text-white'
            : 'bg-[#F4FAF8]/90 border-[#DCEFEA]/90 text-[#0B2422]'
        }`}
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Date Picker Trigger Controls */}
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-black text-[#12312E] dark:text-[#DCEFEA] flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-teal-600 dark:text-teal-400" />
              <span>{isBn ? 'ধ্বংসের তারিখ নির্বাচন করুন:' : 'Select Destruction Date:'}</span>
            </span>

            {/* Date Dropdown button with mini calendar */}
            <div className="relative" ref={pickerRef}>
              <button
                type="button"
                onClick={() => setIsDatePickerOpen(!isDatePickerOpen)}
                className={`px-3 py-1.5 rounded-xl text-xs font-mono font-black border flex items-center gap-2 cursor-pointer transition-all shadow-2xs ${
                  isDark
                    ? 'bg-[#12312E] hover:bg-[#24443F] border-[#24443F] text-teal-300'
                    : 'bg-[#FFFEFA] hover:bg-[#E8F4F1] border-teal-200 text-teal-800'
                }`}
              >
                <span>{destroyedFilterDate}</span>
                <span className="text-[10px] px-1.5 py-0.2 rounded font-sans font-bold bg-teal-500/20 text-teal-600 dark:text-teal-400">
                  {destroyedFilterDate === todayStr ? (isBn ? 'আজ' : 'Today') : destroyedFilterDate === yesterdayStr ? (isBn ? 'গতকাল' : 'Yesterday') : (isBn ? 'তারিখ' : 'Date')}
                </span>
                <Calendar className="w-3.5 h-3.5 text-teal-500" />
              </button>

              {isDatePickerOpen && renderCalendar()}
            </div>

            {/* Quick date presets */}
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => onSelectDestroyedDate(todayStr)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                  destroyedFilterDate === todayStr
                    ? 'bg-teal-600 text-white shadow-2xs'
                    : 'bg-[#DCEFEA]/80 hover:bg-[#BFE0D8] dark:bg-[#12312E] dark:hover:bg-[#24443F] text-[#24443F] dark:text-[#BFE0D8]'
                }`}
              >
                {isBn ? 'আজ' : 'Today'}
              </button>

              <button
                type="button"
                onClick={() => onSelectDestroyedDate(yesterdayStr)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                  destroyedFilterDate === yesterdayStr
                    ? 'bg-teal-600 text-white shadow-2xs'
                    : 'bg-[#DCEFEA]/80 hover:bg-[#BFE0D8] dark:bg-[#12312E] dark:hover:bg-[#24443F] text-[#24443F] dark:text-[#BFE0D8]'
                }`}
              >
                {isBn ? 'গতকাল' : 'Yesterday'}
              </button>
            </div>
          </div>

          {/* Date Breakdown Metrics: Cheques, Cards, and Total on Date */}
          <div className="flex items-center gap-2 flex-wrap">
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-teal-500/15 border border-teal-500/30 text-xs font-black text-teal-800 dark:text-teal-300">
              <BookOpen className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
              <span>{isBn ? 'ধ্বংসকৃত চেক:' : 'Cheques Destroyed:'}</span>
              <span className="font-mono text-sm px-1.5 py-0.2 rounded bg-teal-500/20">
                {destroyedChequesCountOnDate}
              </span>
            </div>

            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#0F766E]/15 border border-[#0F766E]/30 text-xs font-black text-[#0B3B39] dark:text-[#5EEAD4]">
              <CreditCard className="w-3.5 h-3.5 text-[#0B3B39] dark:text-[#2DD4BF]" />
              <span>{isBn ? 'ধ্বংসকৃত কার্ড:' : 'Cards Destroyed:'}</span>
              <span className="font-mono text-sm px-1.5 py-0.2 rounded bg-[#0F766E]/20">
                {destroyedCardsCountOnDate}
              </span>
            </div>

            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-red-500/10 border border-red-500/40 text-xs font-black text-red-800 dark:text-red-300 shadow-2xs">
              <Flame className="w-3.5 h-3.5 text-red-700 dark:text-red-400" />
              <span>{isBn ? `${destroyedFilterDate.slice(5)} তারিখে মোট:` : `Total on ${destroyedFilterDate.slice(5)}:`}</span>
              <span className="font-mono text-sm px-1.5 py-0.2 rounded bg-[#B42318] text-white">
                {destroyedTotalOnDate}
              </span>
            </div>
          </div>
        </div>

        {/* Filter View shortcut button if viewing specific destruction date */}
        <div className="mt-2.5 pt-2.5 border-t border-[#DCEFEA]/80 dark:border-[#12312E]/80 flex items-center justify-between flex-wrap gap-2 text-xs">
          <div className="text-[#3F5F5B] dark:text-[#7FA8A2] flex items-center gap-1">
            <span>{isBn ? 'এই তারিখের ধ্বংসের রেকর্ড দেখানো হচ্ছে:' : 'Showing destruction records for date:'}</span>
            <strong className="font-mono text-teal-600 dark:text-teal-400 font-black">
              {destroyedFilterDate}
            </strong>
            <span>({destroyedTotalOnDate} {isBn ? 'টি রেকর্ড করা হয়েছে' : 'items logged'})</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onSetActiveFilter('DESTROYED_DATE')}
              className={`px-3 py-1 rounded-xl text-[11px] font-black transition-all cursor-pointer flex items-center gap-1.5 ${
                activeFilter === 'DESTROYED_DATE'
                  ? 'bg-teal-600 text-white shadow-xs'
                  : 'bg-teal-500/15 hover:bg-teal-500/25 text-teal-800 dark:text-teal-300 border border-teal-500/30'
              }`}
            >
              <Filter className="w-3 h-3" />
              <span>{isBn ? `টেবিলে ${destroyedFilterDate} তারিখের রেকর্ড দেখুন (${destroyedTotalOnDate})` : `Show ${destroyedFilterDate} Records in Table (${destroyedTotalOnDate})`}</span>
            </button>

            <button
              type="button"
              onClick={() => onSetActiveFilter('DESTROYED')}
              className="px-2.5 py-1 rounded-xl text-[11px] font-bold text-[#5B7A76] hover:text-[#12312E] dark:hover:text-[#DCEFEA] transition-colors cursor-pointer"
            >
              {isBn ? 'সব ধ্বংসকৃত দেখুন' : 'Show All Destroyed'} ({totalDestroyedCount})
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
