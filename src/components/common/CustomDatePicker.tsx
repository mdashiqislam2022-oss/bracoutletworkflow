import React, { useState, useRef, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Clock,
  Sparkles,
  Check
} from 'lucide-react';

interface CustomDatePickerProps {
  value: string; // YYYY-MM-DD
  onChange: (dateStr: string) => void;
  label?: string;
  required?: boolean;
  isDark?: boolean;
  error?: string;
}

export const CustomDatePicker: React.FC<CustomDatePickerProps> = ({
  value,
  onChange,
  label,
  required = false,
  isDark = false,
  error
}) => {
  const { userPreferences } = useApp();
  const isBn = userPreferences.language === 'bn';
  const displayLabel = label === undefined ? (isBn ? 'গ্রহণের তারিখ' : 'Received Date') : label;

  const [isOpen, setIsOpen] = useState(false);
  const [pickerView, setPickerView] = useState<'DATE' | 'MONTH' | 'YEAR'>('DATE');
  const containerRef = useRef<HTMLDivElement>(null);

  // Parse initial selected date or today
  const getInitialDate = (valStr: string) => {
    if (valStr && !isNaN(new Date(valStr).getTime())) {
      return new Date(valStr);
    }
    return new Date();
  };

  const selectedDate = getInitialDate(value);
  const [viewDate, setViewDate] = useState<Date>(new Date(selectedDate));

  // Sync view when value changes
  useEffect(() => {
    if (value && !isNaN(new Date(value).getTime())) {
      setViewDate(new Date(value));
    }
  }, [value]);

  // Click outside to close
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
        if (isOpen) {
      document.addEventListener('mousedown', handleOutsideClick);
    }
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) setPickerView('DATE');
  }, [isOpen]);

  const today = new Date();
  const todayStr = today.toISOString().split('T')[0];

    const formatDisplayDate = (dStr: string) => {
    if (!dStr) {
      return isBn ? 'তারিখ নির্বাচন করুন' : 'Select Date';
    }

    try {
      const d = new Date(dStr);

      if (isNaN(d.getTime())) return dStr;

      return d.toLocaleDateString(
        isBn ? 'bn-BD' : 'en-GB',
        {
          day: '2-digit',
          month: 'short',
          year: 'numeric'
        }
      );
    } catch {
      return dStr;
    }
  };

  const handlePrevMonth = () => {
    setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() - 1, 1));
  };

  const handleNextMonth = () => {
    setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 1));
  };

  const handleSelectDay = (day: number) => {
    const y = viewDate.getFullYear();
    const m = String(viewDate.getMonth() + 1).padStart(2, '0');
    const d = String(day).padStart(2, '0');
    const dateStr = `${y}-${m}-${d}`;
    onChange(dateStr);
    setIsOpen(false);
  };

  const handleSelectToday = () => {
    const y = today.getFullYear();
    const m = String(today.getMonth() + 1).padStart(2, '0');
    const d = String(today.getDate()).padStart(2, '0');
    const dateStr = `${y}-${m}-${d}`;
    onChange(dateStr);
    setViewDate(new Date());
    setIsOpen(false);
  };

  // Calendar calculations
  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();
    const monthNames = isBn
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

  const monthShortNames = isBn
    ? ['জানু', 'ফেব্রু', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 'জুলাই', 'আগস্ট', 'সেপ্টে', 'অক্টো', 'নভে', 'ডিসে']
    : monthNames.map((m) => m.slice(0, 3));

  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayOfWeek = new Date(year, month, 1).getDay(); // 0 = Sun

  const daysArray = Array.from({ length: daysInMonth }, (_, i) => i + 1);
  const blanksArray = Array.from({ length: firstDayOfWeek }, (_, i) => i);

  const isSelected = (day: number) => {
    if (!value) return false;
    const [selY, selM, selD] = value.split('-').map(Number);
    return selY === year && selM === month + 1 && selD === day;
  };

  const isCurrentDay = (day: number) => {
    return (
      today.getFullYear() === year &&
      today.getMonth() === month &&
      today.getDate() === day
    );
  };

  return (
    <div className="relative" ref={containerRef}>
      {displayLabel && (
        <label className="block text-xs font-bold mb-1.5 text-[#12312E] dark:text-[#DCEFEA]">
          {displayLabel} {required && <span className="text-red-500">*</span>}
        </label>
      )}

      {/* Main Trigger Input Button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={`w-full px-3.5 py-2.5 rounded-xl border text-left flex items-center justify-between transition-all cursor-pointer select-none ${
          error
            ? 'border-red-500 ring-2 ring-red-500/20'
            : isOpen
            ? 'border-teal-500 ring-2 ring-teal-500/20'
            : isDark
            ? 'bg-[#0B2422] border-[#24443F] hover:border-[#3F5F5B] text-white'
            : 'bg-[#FFFEFA] border-[#BFE0D8] hover:border-[#7FA8A2] text-[#0B2422] shadow-2xs'
        }`}
      >
        <div className="flex items-center gap-2.5">
          <div
            className={`w-7 h-7 rounded-lg flex items-center justify-center ${
              isDark ? 'bg-teal-500/15 text-teal-400' : 'bg-teal-50 text-teal-600'
            }`}
          >
            <CalendarIcon className="w-4 h-4" />
          </div>
          <div>
            <div className="text-xs font-bold text-[#0B2422] dark:text-white">
              {formatDisplayDate(value)}
            </div>
            <div className="text-[10px] font-mono text-[#5B7A76] dark:text-[#7FA8A2]">
              {value || 'YYYY-MM-DD'}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {value === todayStr && (
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-teal-100 text-teal-700 dark:bg-teal-900/40 dark:text-teal-300">
                           {isBn ? 'আজ' : 'Today'}
            </span>
          )}
          <span className="text-xs text-[#7FA8A2]">▼</span>
        </div>
      </button>

      {/* Dropdown Calendar Popup */}
      {isOpen && (
        <div
          className={`absolute left-0 top-full mt-1.5 z-50 w-[252px] rounded-2xl border shadow-2xl p-2.5 animate-in fade-in zoom-in-95 duration-150 ${
            isDark
              ? 'bg-[#0B2422] border-[#24443F] text-white'
              : 'bg-[#FFFEFA] border-[#DCEFEA] text-[#0B2422] shadow-xl'
          }`}
        >
                    {/* Header: Prev/Next + Clickable Month & Year labels */}
          <div className="flex items-center justify-between mb-2 pb-1.5 border-b border-[#E8F4F1] dark:border-[#12312E] gap-1">
            <button
              type="button"
              onClick={() => {
                if (pickerView === 'DATE') handlePrevMonth();
                else if (pickerView === 'YEAR') setViewDate(new Date(year - 25, month, 1));
              }}
                           title={isBn ? 'পূর্ববর্তী' : 'Previous'}
              className={`p-1 rounded-md transition-colors cursor-pointer shrink-0 ${
                isDark ? 'hover:bg-[#12312E] text-[#BFE0D8]' : 'hover:bg-[#E8F4F1] text-[#24443F]'
              }`}
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>

            <div className="flex items-center gap-1.5">
              {pickerView !== 'YEAR' && (
                <button
                  type="button"
                  onClick={() => setPickerView(pickerView === 'MONTH' ? 'DATE' : 'MONTH')}
                  className={`text-[11px] font-extrabold py-0.5 px-2 rounded transition-colors cursor-pointer ${
                    isDark ? 'bg-[#0B2422] hover:bg-[#12312E] text-white' : 'bg-[#F4FAF8] hover:bg-[#E8F4F1] text-[#0B2422]'
                  }`}
                >
                  {monthShortNames[month]}
                </button>
              )}
              <button
                type="button"
                onClick={() => setPickerView(pickerView === 'YEAR' ? 'DATE' : 'YEAR')}
                className={`text-[11px] font-extrabold py-0.5 px-2 rounded transition-colors cursor-pointer font-mono ${
                  isDark ? 'bg-[#0B2422] hover:bg-[#12312E] text-white' : 'bg-[#F4FAF8] hover:bg-[#E8F4F1] text-[#0B2422]'
                }`}
              >
                {year}
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                if (pickerView === 'DATE') handleNextMonth();
                else if (pickerView === 'YEAR') setViewDate(new Date(year + 25, month, 1));
              }}
                           title={isBn ? 'পরবর্তী' : 'Next'}
              className={`p-1 rounded-md transition-colors cursor-pointer shrink-0 ${
                isDark ? 'hover:bg-[#12312E] text-[#BFE0D8]' : 'hover:bg-[#E8F4F1] text-[#24443F]'
              }`}
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* ===== YEAR VIEW ===== */}
          {pickerView === 'YEAR' && (
            <div className="grid grid-cols-4 gap-1 max-h-[168px] overflow-y-auto">
              {Array.from({ length: 25 }, (_, i) => 2015 + i).map((y) => (
                <button
                  key={y}
                  type="button"
                  onClick={() => {
                    setViewDate(new Date(y, month, 1));
                    setPickerView('MONTH');
                  }}
                  className={`py-1.5 rounded-md text-[11px] font-bold transition-colors cursor-pointer ${
                    y === year
                      ? 'bg-teal-600 text-white'
                      : isDark
                      ? 'text-[#DCEFEA] hover:bg-[#12312E]'
                      : 'text-[#12312E] hover:bg-[#E8F4F1]'
                  }`}
                >
                  {y}
                </button>
              ))}
            </div>
          )}

          {/* ===== MONTH VIEW ===== */}
          {pickerView === 'MONTH' && (
            <div className="grid grid-cols-3 gap-1">
              {monthNames.map((mName, idx) => (
                <button
                  key={mName}
                  type="button"
                  onClick={() => {
                    setViewDate(new Date(year, idx, 1));
                    setPickerView('DATE');
                  }}
                  className={`py-2 rounded-md text-[11px] font-bold transition-colors cursor-pointer ${
                    idx === month
                      ? 'bg-teal-600 text-white'
                      : isDark
                      ? 'text-[#DCEFEA] hover:bg-[#12312E]'
                      : 'text-[#12312E] hover:bg-[#E8F4F1]'
                  }`}
                >
                  {monthShortNames[idx]}
                </button>
              ))}
            </div>
          )}

          {/* ===== DATE VIEW ===== */}
          {pickerView === 'DATE' && (
            <>
              {/* Weekday headers */}
              <div className="grid grid-cols-7 gap-0.5 text-center mb-1">
                                {(isBn
                  ? ['রবি', 'সোম', 'মঙ্গল', 'বুধ', 'বৃহস্পতি', 'শুক্র', 'শনি']
                  : ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']
                ).map((d, i) => (
                  <div
                    key={d}
                    className={`text-[9px] font-bold ${
                      i === 5 || i === 6 ? 'text-red-500' : 'text-[#7FA8A2] dark:text-[#5B7A76]'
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
                  const dayOfWeek = new Date(year, month, day).getDay();
                  const isWeekend = dayOfWeek === 5 || dayOfWeek === 6;

                  return (
                    <button
                      key={day}
                      type="button"
                      onClick={() => handleSelectDay(day)}
                      className={`h-6 w-6 rounded-md text-[11px] font-semibold flex items-center justify-center transition-all cursor-pointer ${
                        selected
                          ? 'bg-teal-600 text-white font-bold shadow-xs'
                          : current
                          ? 'bg-teal-50 text-teal-800 font-bold dark:bg-teal-950/60 dark:text-teal-300 border border-teal-400 dark:border-teal-700'
                          : isWeekend
                          ? 'text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40'
                          : isDark
                          ? 'text-[#DCEFEA] hover:bg-[#12312E] hover:text-white'
                          : 'text-[#12312E] hover:bg-[#E8F4F1] hover:text-[#0B2422]'
                      }`}
                    >
                      {day}
                    </button>
                  );
                })}
              </div>
            </>
          )}

                    {/* Footer Quick Action: Real-Time "Today" Button */}
          {pickerView === 'DATE' && (
          <div className="mt-2 pt-2 border-t border-[#E8F4F1] dark:border-[#12312E] flex items-center justify-between">
            <span className="text-[10px] text-[#5B7A76] dark:text-[#7FA8A2] font-medium">
                           {isBn ? 'বর্তমান তারিখ' : 'Real-time Date'}
            </span>

            <button
              type="button"
              onClick={handleSelectToday}
              className="px-2.5 py-1 rounded-lg text-[10px] font-bold bg-teal-600 hover:bg-teal-500 text-white transition-all shadow-xs flex items-center gap-1 cursor-pointer"
            >
              <Sparkles className="w-2.5 h-2.5" />
                                                     <span>
                             {isBn ? 'আজ' : 'Today'} (
                             {isBn
                               ? today.getDate().toLocaleString('bn-BD', { useGrouping: false })
                               : today.getDate()}
                             /
                             {isBn
                               ? (today.getMonth() + 1).toLocaleString('bn-BD', { useGrouping: false })
                               : today.getMonth() + 1}
                             )
                           </span>
            </button>
          </div>
          )}
        </div>
      )}

      {error && <p className="text-[11px] text-red-500 mt-1 font-medium">{error}</p>}
    </div>
  );
};
