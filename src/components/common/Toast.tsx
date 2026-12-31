import React from 'react';
import { useApp } from '../../context/AppContext';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

export const Toast: React.FC = () => {
  const { toastMessage, clearToast, userPreferences } = useApp();
  const isBn = userPreferences.language === 'bn';

  if (!toastMessage) return null;

  const getIcon = () => {
    switch (toastMessage.type) {
      case 'success':
        return <CheckCircle2 className="w-4 h-4 text-[#2DD4BF] shrink-0" />;
      case 'error':
        return <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />;
      case 'info':
      default:
        return <Info className="w-4 h-4 text-[#5EEAD4] shrink-0" />;
    }
  };

  return (
    <div className="fixed bottom-6 right-6 z-50 animate-in fade-in slide-in-from-bottom-5 duration-200">
      <div className="flex items-center gap-3 px-4 py-3 rounded-full bg-[#0B3B39] text-white shadow-xl border border-[#24443F] text-xs font-medium max-w-md">
        {getIcon()}
        <span className="flex-1">{toastMessage.message}</span>
        <button
          onClick={clearToast}
          aria-label={isBn ? 'বন্ধ করুন' : 'Close'}
          className="p-1 rounded-full hover:bg-[#FFFEFA]/10 text-[#7FA8A2] hover:text-white transition-colors cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
