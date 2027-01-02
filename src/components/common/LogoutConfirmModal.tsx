import React from 'react';
import { LogOut, AlertTriangle, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';

interface LogoutConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export const LogoutConfirmModal: React.FC<LogoutConfirmModalProps> = ({
  isOpen,
  onClose,
  onConfirm
}) => {
  const { userPreferences, currentUser, currentAdmin, authMode } = useApp();
  const isDark = (userPreferences.theme === 'dark' || userPreferences.theme === 'sapphire');
  const isBn = userPreferences.language === 'bn';

  if (!isOpen) return null;

  const displayName = currentUser?.fullName || currentAdmin?.fullName || (isBn ? 'ব্যবহারকারী' : 'User');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#062B29]/70 backdrop-blur-xs animate-in fade-in duration-200">
      <div
        className={`w-full max-w-md rounded-3xl border shadow-2xl overflow-hidden transition-all transform scale-100 ${
          isDark
            ? 'bg-[#0B2422] border-[#24443F]/80 text-white'
            : 'bg-[#FFFEFA] border-[#DCEFEA] text-[#0B2422]'
        }`}
      >
        {/* Top Accent Warning Header */}
        <div
          className={`p-6 border-b flex items-start gap-4 ${
            isDark ? 'bg-[#0B2422]/90 border-[#12312E]' : 'bg-teal-50/50 border-teal-100'
          }`}
        >
          <div className="w-12 h-12 rounded-2xl bg-teal-500/15 border border-teal-500/30 flex items-center justify-center text-teal-500 shrink-0 shadow-xs">
            <LogOut className="w-6 h-6" />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="text-base sm:text-lg font-black tracking-tight text-[#0B2422] dark:text-white">
              {isBn ? 'লগআউট নিশ্চিতকরণ' : 'Confirm Logout'}
            </h3>
            <p className="text-xs text-[#5B7A76] dark:text-[#7FA8A2] mt-1 leading-relaxed">
              {isBn
                ? `আপনি কি নিশ্চিতভাবে আউটলেট পোর্টাল (${displayName}) থেকে লগআউট করতে চান?`
                : `Are you sure you want to sign out of the portal (${displayName})?`}
            </p>
          </div>
          <button
            onClick={onClose}
            aria-label={isBn ? 'বন্ধ করুন' : 'Close'}
            className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
              isDark ? 'hover:bg-[#12312E] text-[#7FA8A2]' : 'hover:bg-[#DCEFEA] text-[#5B7A76]'
            }`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Info Body */}
        <div className="p-6 space-y-4">
          <div
            className={`p-3.5 rounded-2xl border flex items-center gap-3 text-xs ${
              isDark
                ? 'bg-[#12312E]/50 border-[#24443F]/70 text-[#BFE0D8]'
                : 'bg-[#F4FAF8] border-[#DCEFEA] text-[#3F5F5B]'
            }`}
          >
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>
              {isBn
                ? 'লগআউট করার পর পুনরায় প্রবেশ করতে আপনাকে মোবাইল বা ইউজার আইডি দিয়ে সাইন-ইন করতে হবে।'
                : 'After logging out, you will need your PIN or credentials to sign back into this station.'}
            </span>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              onClick={onClose}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                isDark
                  ? 'bg-[#12312E] hover:bg-[#24443F] text-[#DCEFEA]'
                  : 'bg-[#E8F4F1] hover:bg-[#DCEFEA] text-[#24443F]'
              }`}
            >
              {isBn ? 'বাতিল করুন' : 'Cancel'}
            </button>
            <button
              onClick={() => {
                onClose();
                onConfirm();
              }}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#B42318] hover:bg-[#912018] text-white text-xs font-black shadow-md transition-all cursor-pointer active:scale-95"
            >
              <LogOut className="w-4 h-4" />
              <span>{isBn ? 'হ্যাঁ, লগআউট করুন' : 'Yes, Sign Out'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
