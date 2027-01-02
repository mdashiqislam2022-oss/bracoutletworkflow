import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import {
  Mail,
  X,
  Clock,
  Trash2,
  ChevronDown,
  ChevronUp,
  Send
} from 'lucide-react';
import { StationMailMessage } from '../../types';

interface MailModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const MailModal: React.FC<MailModalProps> = ({ isOpen, onClose }) => {
  const {
    currentUser,
    authMode,
    mailMessages,
    markMailAsRead,
    markAllMailAsRead,
    deleteMailMessage,
    sendMailMessage,
    showToast,
    userPreferences
  } = useApp();

  const isDark = (userPreferences.theme === 'dark' || userPreferences.theme === 'sapphire');
  const isBn = userPreferences.language === 'bn';
  const [expandedMailId, setExpandedMailId] = useState<string | null>(null);
  const [isComposing, setIsComposing] = useState(false);
  const [composeSubject, setComposeSubject] = useState('');
  const [composeContent, setComposeContent] = useState('');

  if (!isOpen) return null;

  // Filter messages relevant to current user
  const relevantMessages = mailMessages.filter((m) => {
    if (authMode === 'USER' && currentUser) {
      return (
        m.recipientUserId === 'ALL' ||
        m.recipientUserId === currentUser.id ||
        m.recipientOutletId === 'ALL' ||
        m.recipientOutletId === currentUser.outletId
      );
    }
    // Admin inbox: only show mail actually sent TO the admin (e.g. AFO support
    // requests). The admin's own outgoing notes/memos should not appear here.
    return m.senderRole === 'USER';
  });

  const formatDate = (isoString: string) => {
    try {
      const d = new Date(isoString);
      return d.toLocaleString(isBn ? 'bn-BD' : 'en-US', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
      });
    } catch {
      return isoString;
    }
  };

  const toggleExpand = (mail: StationMailMessage) => {
    if (!mail.isRead) {
      markMailAsRead(mail.id);
    }
    setExpandedMailId(expandedMailId === mail.id ? null : mail.id);
  };

  const handleSendToAdmin = () => {
    if (!composeSubject.trim() || !composeContent.trim()) {
      showToast({ message: isBn ? 'অনুগ্রহ করে বিষয় ও বার্তা দুটোই লিখুন।' : 'Please write both a subject and a message.', type: 'error' });
      return;
    }
    sendMailMessage({
      subject: composeSubject.trim(),
      content: composeContent.trim(),
      category: 'DIRECT_MEMO',
      priority: 'NORMAL'
    });
    setComposeSubject('');
    setComposeContent('');
    setIsComposing(false);
  };

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#062B29]/70 backdrop-blur-xs animate-in fade-in duration-150"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`w-full max-w-lg rounded-[28px] shadow-2xl border flex flex-col max-h-[82vh] overflow-hidden transition-colors ${
          isDark ? 'bg-[#0B2422] border-[#12312E] text-white' : 'bg-[#FFFEFA] border-[#DCEFEA] text-[#0B2422]'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Simple Header */}
        <div className={`p-4 sm:p-5 border-b flex items-center justify-between gap-3 ${
          isDark ? 'border-[#12312E] bg-[#0B2422]/60' : 'border-[#E8F4F1] bg-[#F4FAF8]'
        }`}>
          <div className="flex items-center gap-2.5">
            <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${
              isDark ? 'bg-teal-500/20 text-teal-400' : 'bg-teal-100 text-teal-700'
            }`}>
              <Mail className="w-4 h-4" />
            </div>
            <div>
              <h3 className={`text-sm sm:text-base font-bold ${isDark ? 'text-white' : 'text-[#0B2422]'}`}>
                {isBn ? 'মেইল ও মেসেজ' : 'Mail & Messages'}
              </h3>
              <p className={`text-[11px] ${isDark ? 'text-[#7FA8A2]' : 'text-[#5B7A76]'}`}>
                {isBn ? 'অ্যাডমিন ও প্রধান কার্যালয় থেকে অফিসিয়াল যোগাযোগ' : 'Official communications from Admin & Headquarters'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {authMode === 'USER' && (
              <button
                onClick={() => setIsComposing((prev) => !prev)}
                className={`text-[11px] font-semibold hover:underline px-2 py-1 cursor-pointer ${
                  isDark ? 'text-teal-400' : 'text-teal-600'
                }`}
              >
                {isComposing ? (isBn ? 'বাতিল করুন' : 'Cancel') : (isBn ? 'অ্যাডমিনকে মেসেজ করুন' : 'Message Admin')}
              </button>
            )}
            {relevantMessages.some((m) => !m.isRead) && (
              <button
                onClick={markAllMailAsRead}
                className={`text-[11px] font-semibold hover:underline px-2 py-1 cursor-pointer ${
                  isDark ? 'text-teal-400' : 'text-teal-600'
                }`}
              >
                {isBn ? 'সব পড়া হয়েছে হিসেবে চিহ্নিত করুন' : 'Mark all read'}
              </button>
            )}
            <button
              onClick={onClose}
              aria-label={isBn ? 'বন্ধ করুন' : 'Close'}
              className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                isDark ? 'hover:bg-[#12312E] text-[#7FA8A2] hover:text-white' : 'hover:bg-[#E8F4F1] text-[#5B7A76] hover:text-[#0B2422]'
              }`}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Compose message to Admin (AFO users only) */}
        {authMode === 'USER' && isComposing && (
          <div className={`p-4 border-b space-y-2.5 ${
            isDark ? 'border-[#12312E] bg-[#0B2422]/40' : 'border-[#E8F4F1] bg-[#F4FAF8]'
          }`}>
            <input
              type="text"
              value={composeSubject}
              onChange={(e) => setComposeSubject(e.target.value)}
              placeholder={isBn ? 'বিষয়' : 'Subject'}
              className={`w-full px-3 py-2 rounded-xl text-xs border outline-none ${
                isDark
                  ? 'bg-[#12312E] border-[#24443F] text-white placeholder:text-[#5B7A76]'
                  : 'bg-[#FFFEFA] border-[#DCEFEA] text-[#0B2422] placeholder:text-[#7FA8A2]'
              }`}
            />
            <textarea
              value={composeContent}
              onChange={(e) => setComposeContent(e.target.value)}
              placeholder={isBn ? 'অ্যাডমিনের জন্য আপনার সমস্যা বা প্রশ্ন বর্ণনা করুন...' : 'Describe your issue or question for Admin...'}
              rows={3}
              className={`w-full px-3 py-2 rounded-xl text-xs border outline-none resize-none ${
                isDark
                  ? 'bg-[#12312E] border-[#24443F] text-white placeholder:text-[#5B7A76]'
                  : 'bg-[#FFFEFA] border-[#DCEFEA] text-[#0B2422] placeholder:text-[#7FA8A2]'
              }`}
            />
            <button
              onClick={handleSendToAdmin}
              className="w-full flex items-center justify-center gap-1.5 text-xs font-semibold py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white transition-colors cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              {isBn ? 'অ্যাডমিনের কাছে পাঠান' : 'Send to Admin'}
            </button>
          </div>
        )}

        {/* Message Feed List */}
        <div className="p-4 overflow-y-auto space-y-3 flex-1">
          {relevantMessages.length > 0 ? (
            relevantMessages.map((mail, idx) => {
              const isExpanded = expandedMailId === mail.id;
              return (
                <div
                  key={`${mail.id}-${idx}`}
                  onClick={() => toggleExpand(mail)}
                  className={`p-4 rounded-2xl border transition-all cursor-pointer ${
                    !mail.isRead
                      ? isDark
                        ? 'bg-[#12312E]/90 border-teal-500/50 shadow-xs'
                        : 'bg-teal-50/60 border-teal-300/90 shadow-xs'
                      : isDark
                      ? 'bg-[#12312E]/40 border-[#12312E] hover:border-[#24443F]'
                      : 'bg-[#F4FAF8] border-[#DCEFEA]/90 hover:border-[#BFE0D8]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 mb-1.5">
                    <div className="flex items-center gap-2">
                      {!mail.isRead && (
                        <span className="w-2.5 h-2.5 rounded-full bg-teal-500 shrink-0 shadow-2xs" />
                      )}
                      <span className={`font-bold text-xs ${isDark ? 'text-teal-400' : 'text-teal-700'}`}>
                        {mail.senderName}
                      </span>
                    </div>
                  </div>

                  <h4 className={`text-xs sm:text-sm font-bold mb-1.5 ${
                    isDark ? 'text-white' : 'text-[#0B2422]'
                  }`}>
                    {mail.subject}
                  </h4>

                  <p className={`text-xs leading-relaxed whitespace-pre-wrap ${
                    isDark ? 'text-[#DCEFEA] font-normal' : 'text-[#12312E] font-normal'
                  } ${!isExpanded ? 'line-clamp-2' : ''}`}>
                    {mail.content}
                  </p>

                  {/* Sent Date & Time at bottom right */}
                  <div className={`mt-3 pt-2 border-t border-dashed flex items-center justify-between text-[11px] ${
                    isDark ? 'border-[#24443F]/70 text-[#7FA8A2]' : 'border-[#DCEFEA] text-[#5B7A76]'
                  }`}>
                    <span className="italic">
                      {isExpanded ? (isBn ? 'সংকুচিত করতে ক্লিক করুন' : 'Click to collapse') : (isBn ? 'পুরো বার্তা পড়তে ক্লিক করুন' : 'Click to read full message')}
                    </span>
                    <div className="flex items-center gap-3">
                      <span className="flex items-center gap-1 font-medium">
                        <Clock className={`w-3.5 h-3.5 ${isDark ? 'text-[#7FA8A2]' : 'text-[#5B7A76]'}`} />
                        <span>{isBn ? 'পাঠানো হয়েছে:' : 'Sent:'} {formatDate(mail.timestamp)}</span>
                      </span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteMailMessage(mail.id);
                        }}
                        className={`hover:text-red-500 transition-colors p-1 cursor-pointer ${
                          isDark ? 'text-[#7FA8A2]' : 'text-[#5B7A76]'
                        }`}
                        title={isBn ? 'বার্তা মুছে ফেলুন' : 'Delete message'}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                      {isExpanded ? (
                        <ChevronUp className="w-4 h-4" />
                      ) : (
                        <ChevronDown className="w-4 h-4" />
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="text-center py-12">
              <div className={`w-10 h-10 rounded-full mx-auto flex items-center justify-center mb-2.5 ${
                isDark ? 'bg-[#12312E] text-[#7FA8A2]' : 'bg-[#E8F4F1] text-[#5B7A76]'
              }`}>
                <Mail className="w-5 h-5" />
              </div>
              <p className={`font-bold text-xs ${isDark ? 'text-[#BFE0D8]' : 'text-[#24443F]'}`}>{isBn ? 'কোনো বার্তা নেই' : 'No Messages'}</p>
              <p className={`text-[11px] mt-0.5 ${isDark ? 'text-[#7FA8A2]' : 'text-[#5B7A76]'}`}>{isBn ? 'আপনার মেইল ইনবক্স খালি।' : 'Your mail inbox is empty.'}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
