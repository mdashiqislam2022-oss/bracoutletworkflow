import React, { useState } from 'react';
import { KeyRound, LogOut } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { isValidPin } from '../../utils/pin';

// Shown after login when must_change_pin is set (admin created/reset
// the PIN). The user must choose their own PIN before continuing;
// the new PIN is hashed server-side via the set_user_pin RPC.
export const MustChangePinModal: React.FC = () => {
  const { userPreferences, currentUser, authMode, changeCurrentUserPin, logout } = useApp();
  const isDark = (userPreferences.theme === 'dark' || userPreferences.theme === 'sapphire');
  const isBn = userPreferences.language === 'bn';

  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  if (authMode !== 'USER' || !currentUser?.mustChangePin) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!isValidPin(newPin)) {
      setError(isBn ? 'PIN ঠিক ৪ সংখ্যার হতে হবে।' : 'PIN must be exactly 4 digits.');
      return;
    }
    if (newPin !== confirmPin) {
      setError(isBn ? 'দুইবার দেওয়া PIN মিলছে না। অনুগ্রহ করে আবার লিখুন।' : 'PINs do not match. Please re-enter your PIN.');
      return;
    }
    setIsSaving(true);
    const res = await changeCurrentUserPin(newPin);
    setIsSaving(false);
    if (!res.success) {
      setError(res.message || (isBn ? 'PIN সংরক্ষণ করা যায়নি। আবার চেষ্টা করুন।' : 'Could not save the PIN. Please try again.'));
    }
  };

  const inputClass = `w-full px-3.5 py-2.5 rounded-xl border text-sm font-mono font-bold tracking-[0.5em] text-center focus:outline-none ${
    isDark
      ? 'bg-[#12312E] border-[#24443F] text-white placeholder-slate-500'
      : 'bg-[#F4FAF8] border-[#DCEFEA] text-[#0B2422] placeholder-slate-400'
  }`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#062B29]/70 backdrop-blur-xs animate-in fade-in duration-200">
      <div
        className={`w-full max-w-md rounded-3xl border shadow-2xl overflow-hidden ${
          isDark
            ? 'bg-[#0B2422] border-[#24443F]/80 text-white'
            : 'bg-[#FFFEFA] border-[#DCEFEA] text-[#0B2422]'
        }`}
      >
        <div
          className={`p-6 border-b flex items-start gap-4 ${
            isDark ? 'bg-[#0B2422]/90 border-[#12312E]' : 'bg-teal-50/50 border-teal-100'
          }`}
        >
          <div className="w-12 h-12 rounded-2xl bg-teal-500/15 border border-teal-500/30 flex items-center justify-center text-teal-500 shrink-0 shadow-xs">
            <KeyRound className="w-6 h-6" />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="text-base sm:text-lg font-black tracking-tight">
              {isBn ? 'নতুন PIN সেট করুন' : 'Set Your New PIN'}
            </h3>
            <p className="text-xs text-[#5B7A76] dark:text-[#7FA8A2] mt-1 leading-relaxed">
              {isBn
                ? 'নিরাপত্তার জন্য অ্যাডমিনের দেওয়া PIN পরিবর্তন করে নিজের পছন্দের ৪-সংখ্যার PIN সেট করুন।'
                : 'For your security, please replace the PIN given by Admin with your own 4-digit PIN.'}
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className={`block text-[11px] font-semibold mb-1 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
              {isBn ? 'নতুন ৪-সংখ্যার PIN' : 'New 4-Digit PIN'}
            </label>
            <input
              type="password"
              inputMode="numeric"
              autoComplete="new-password"
              maxLength={4}
              placeholder="••••"
              value={newPin}
              onChange={(e) => setNewPin(e.target.value.replace(/[^0-9]/g, '').slice(0, 4))}
              className={inputClass}
            />
          </div>
          <div>
            <label className={`block text-[11px] font-semibold mb-1 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
              {isBn ? 'PINটি আবার লিখুন' : 'Re-enter PIN'}
            </label>
            <input
              type="password"
              inputMode="numeric"
              autoComplete="new-password"
              maxLength={4}
              placeholder="••••"
              value={confirmPin}
              onChange={(e) => setConfirmPin(e.target.value.replace(/[^0-9]/g, '').slice(0, 4))}
              className={inputClass}
            />
          </div>

          {error && (
            <p className="text-xs font-semibold text-red-600 dark:text-red-400">{error}</p>
          )}

          <div className="flex items-center justify-between gap-2.5 pt-2">
            <button
              type="button"
              onClick={logout}
              className={`flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                isDark
                  ? 'bg-[#12312E] hover:bg-[#24443F] text-[#DCEFEA]'
                  : 'bg-[#E8F4F1] hover:bg-[#DCEFEA] text-[#24443F]'
              }`}
            >
              <LogOut className="w-3.5 h-3.5" />
              {isBn ? 'লগআউট' : 'Log Out'}
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="px-5 py-2.5 rounded-xl bg-[#0F766E] hover:bg-[#0B3B39] disabled:opacity-60 text-white text-xs font-black shadow-md transition-all cursor-pointer active:scale-95"
            >
              {isSaving
                ? (isBn ? 'সংরক্ষণ হচ্ছে…' : 'Saving…')
                : (isBn ? 'PIN সংরক্ষণ করুন' : 'Save PIN')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
