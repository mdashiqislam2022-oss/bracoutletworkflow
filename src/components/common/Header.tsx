import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useApp } from '../../context/AppContext';
import {
  LayoutDashboard,
  FileSpreadsheet,
  Users,
  Database,
  UserCircle,
  Settings,
  Bell,
  Mail,
  Plus,
  LogOut,
  KeyRound,
  ShieldCheck,
  Building2,
  Globe,
  Sun,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  ChevronDown,
  SlidersHorizontal,
  Code2,
  CreditCard,
  ArrowRightLeft,
  RefreshCw
} from 'lucide-react';
import { t } from '../../utils/translations';
import { MailModal } from './MailModal';
import { NotificationModal } from './NotificationModal';
import { LogoutConfirmModal } from './LogoutConfirmModal';
import { fetchCourierAlerts, playNotificationSound, loadCourierAlertStates, courierAlertKey } from '../../lib/courierAlerts';
import { fontFamilyFor, fontStyleFor, fontZoomFor } from '../../lib/userPreferences';

export const Header: React.FC = () => {
  const {
    currentUser,
    currentAdmin,
    authMode,
    activeNavTab,
    setActiveNavTab,
    logout,
    userPreferences,
    updateUserPreferences,
    isSidebarOpen,
    setIsSidebarOpen,
    unreadMailCount,
    unreadNotificationsCount,
    openAddEntryModal,
    triggerAfoTransferReset,
    refreshLiveMetrics
  } = useApp();

  const isDark = userPreferences.theme === 'dark';
  const currentLang = userPreferences.language || 'en';
  const langText = t[currentLang] || t.en;
  const isBn = currentLang === 'bn';

  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [isMailModalOpen, setIsMailModalOpen] = useState(false);
  const [isNotificationModalOpen, setIsNotificationModalOpen] = useState(false);
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const profileMenuRef = useRef<HTMLDivElement>(null);
  const [courierAlertCount, setCourierAlertCount] = useState(0);

  // Courier pending alerts: check on login, ring the bell, play a soft chime once.
  useEffect(() => {
    if (authMode !== 'USER' || !currentUser) {
      setCourierAlertCount(0);
      return;
    }
    let cancelled = false;
    let cleanupGesture: (() => void) | undefined;
    let cleanupEvent: (() => void) | undefined;
    const checkAlerts = () =>
      fetchCourierAlerts(currentUser.outletId).then((allAlerts) => {
        if (cancelled) return;
        const states = loadCourierAlertStates(currentUser.id);
        const alerts = allAlerts.filter((a) => !states[courierAlertKey(a)]);
        setCourierAlertCount(alerts.length);
        return alerts;
      });
    const onAlertsChanged = () => void checkAlerts();
    window.addEventListener('courier-alerts-changed', onAlertsChanged);
    cleanupEvent = () => window.removeEventListener('courier-alerts-changed', onAlertsChanged);
    checkAlerts().then((alerts) => {
      if (!alerts || cancelled) return;
      if (alerts.length === 0) return;
      // Play on every login while the notification is still unread.
      let played = false;
      const attempt = async () => {
        if (played || cancelled) return;
        played = await playNotificationSound();
        if (played) cleanupGesture?.();
      };
      void attempt();
      const onGesture = () => void attempt();
      cleanupGesture = () => {
        document.removeEventListener('pointerdown', onGesture, true);
        document.removeEventListener('touchstart', onGesture, true);
        document.removeEventListener('keydown', onGesture, true);
      };
      document.addEventListener('pointerdown', onGesture, true);
      document.addEventListener('touchstart', onGesture, true);
      document.addEventListener('keydown', onGesture, true);
    });
    return () => {
      cancelled = true;
      cleanupGesture?.();
      cleanupEvent?.();
    };
  }, [authMode, currentUser?.id, currentUser?.outletId]);

  const totalNotificationCount = unreadNotificationsCount + courierAlertCount;

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(event.target as Node)) {
        setIsProfileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleHeaderRefresh = () => {
    setIsRefreshing(true);
    refreshLiveMetrics();
    setTimeout(() => {
      setIsRefreshing(false);
    }, 450);
  };

  const toggleTheme = () => {
    updateUserPreferences({ theme: isDark ? 'light' : 'dark' });
  };

  const toggleLanguage = () => {
    updateUserPreferences({ language: currentLang === 'en' ? 'bn' : 'en' });
  };

  // Nav pills based on auth mode
  const userPills = [
    { id: 'dashboard', label: langText.dashboard, icon: LayoutDashboard }
  ];

  const adminPills = [
    { id: 'dashboard', label: langText.dashboard, icon: LayoutDashboard },
    { id: 'users', label: langText.userDirectory, icon: Users },
    { id: 'afo_transfer', label: langText.afoTransfer || (isBn ? 'AFO ট্রান্সফার' : 'AFO Transfer'), icon: ArrowRightLeft },
    { id: 'delegation', label: langText.delegation, icon: KeyRound },
    { id: 'system_settings', label: langText.settings, icon: SlidersHorizontal },
    { id: 'sql_schema', label: langText.sqlSchema, icon: Code2 }
  ];

  const pills = authMode === 'ADMIN' ? adminPills : userPills;

  // Profile data
  const displayName = currentUser?.fullName || currentAdmin?.fullName || (isBn ? 'অফিসার' : 'Officer');
  const displayDesignation = currentUser?.designation || (currentAdmin?.isMainAdmin ? (isBn ? 'মাস্টার অ্যাডমিনিস্ট্রেটর' : 'Master Administrator') : (isBn ? 'ডেলিগেটেড অ্যাডমিন' : 'Delegated Admin'));
  const displayOutlet = currentUser?.outletName || (isBn ? 'BRAC ব্যাংক কেন্দ্রীয় প্রধান কার্যালয়' : 'BRAC Bank Central HQ');
  const avatarUrl = currentUser?.avatarUrl || currentAdmin?.avatarUrl || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80';

  const handleEditProfileClick = () => {
    setIsProfileMenuOpen(false);
    if (authMode === 'USER') {
      setActiveNavTab('profile');
    } else {
      setActiveNavTab('system_settings');
    }
  };

  const handleLogoutClick = () => {
    setIsProfileMenuOpen(false);
    setIsLogoutModalOpen(true);
  };

  const isStickyNavOnly = authMode === 'USER' && (activeNavTab === 'cheque_cards' || activeNavTab === 'loan_accounts');

  return (
    <header className={`${
      isStickyNavOnly
        ? 'flex flex-col gap-3 pb-3 pt-1.5 -mt-1 select-none transition-all'
        : `app-sticky-header sticky top-2 z-40 flex flex-col gap-3 rounded-[26px] border px-4 pb-3 pt-2.5 select-none backdrop-blur-md shadow-[0_10px_30px_rgba(11,59,57,0.10)] transition-all ${
            isDark ? 'bg-[#1B2D28]/85 border-[#0F766E]/25' : 'bg-[#FBFAF7]/85 border-[#0F766E]/15'
          }`
    }`}>
      {/* Top Row: Permanent Brand (Left) & Utilities + Profile (Right) */}
      <div className="flex items-center justify-between gap-4 w-full">
        {/* Left: Bank Brand Mark (matches login page logo) + Name 'Outlet Workflow' */}
        <div className="flex items-center gap-3">
          <div
            onClick={() => setActiveNavTab('dashboard')}
            className="flex items-center gap-2.5 cursor-pointer group select-none shrink-0"
            title="Outlet Workflow"
          >
            <div className="relative overflow-hidden w-9 h-9 sm:w-10 sm:h-10 rounded-xl sm:rounded-[14px] bg-gradient-to-br from-[#14B8A6] via-[#0F766E] to-[#0B3B39] text-white flex items-center justify-center ring-1 ring-white/30 group-hover:scale-105 transition-transform shrink-0">
              <span className="absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/25 to-transparent pointer-events-none" />
              <svg className="relative w-5 h-5 sm:w-[22px] sm:h-[22px]" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M12 2.6 21.4 8.2c.5.3.3 1.1-.3 1.1H2.9c-.6 0-.8-.8-.3-1.1L12 2.6Z" />
                <rect x="4.6" y="11" width="2.3" height="6.4" rx="0.7" />
                <rect x="10.85" y="11" width="2.3" height="6.4" rx="0.7" />
                <rect x="17.1" y="11" width="2.3" height="6.4" rx="0.7" />
                <rect x="3.2" y="18.6" width="17.6" height="1.9" rx="0.95" />
              </svg>
            </div>
            <div className="flex flex-col">
              <span
                style={{ fontFamily: "'Sora', 'Hind Siliguri', 'Noto Sans Bengali', 'Manrope', sans-serif" }}
                className={`text-sm sm:text-base font-bold tracking-tight leading-tight ${isDark ? 'text-white' : 'text-[#0B3B39]'}`}
              >
                Outlet Workflow
              </span>
              <span
                style={{ fontFamily: "'Manrope', 'Hind Siliguri', 'Noto Sans Bengali', 'Plus Jakarta Sans', sans-serif" }}
                className={`text-[10px] font-semibold tracking-wide uppercase ${isDark ? 'text-[#2DD4BF]' : 'text-[#0F766E]'}`}
              >
                {authMode === 'ADMIN'
                  ? (isBn ? 'কন্ট্রোল সেন্টার' : 'Control Center')
                  : `${currentUser?.outletName || (isBn ? 'মাঠ পর্যায়ের কার্যক্রম' : 'Field Operations')}${currentUser?.outletCode ? ` · ${currentUser.outletCode}` : ''}`}
              </span>
            </div>
          </div>
        </div>

        {/* Right Controls: Refresh + Theme Switcher + Language Switcher + Notifications + Mail + Profile Block */}
        <div className="flex items-center justify-end gap-2 shrink-0 flex-wrap sm:flex-nowrap">

          {/* Shifted Refresh Button - Left side of Theme toggle */}
          <button
            id="header-refresh-btn"
            onClick={handleHeaderRefresh}
            type="button"
            aria-label={currentLang === 'bn' ? 'ড্যাশবোর্ড ও মেট্রিক রিফ্রেশ করুন' : 'Refresh Dashboard & Metrics'}
            title={currentLang === 'bn' ? 'ড্যাশবোর্ড ও লাইভ ডাটা রিফ্রেশ করুন' : 'Refresh Dashboard & Live Metrics'}
            className={`w-9 h-9 rounded-full border flex items-center justify-center cursor-pointer relative overflow-hidden transition-all duration-300 transform active:scale-90 select-none ${
              isRefreshing
                ? 'bg-gradient-to-br from-[#0B3B39] to-[#0F766E] text-white border-[#0F766E] ring-2 ring-[#2DD4BF]/40 shadow-sm'
                : isDark
                ? 'bg-[#0F766E]/15 hover:bg-[#0F766E]/25 text-[#2DD4BF] border-[#0F766E]/40 shadow-sm hover:shadow-[#0F766E]/20'
                : 'bg-white hover:bg-[#0F766E]/5 text-[#0F766E] border-[#0F766E]/20 shadow-2xs hover:shadow-xs'
            }`}
          >
            <RefreshCw className={`w-4 h-4 transition-all duration-500 ${isRefreshing ? 'animate-spin text-white' : ''}`} />
          </button>

          {/* Theme Switcher Button - Smooth Morphing Sun/Moon Animation */}
          <button
            id="header-theme-toggle-btn"
            onClick={toggleTheme}
            type="button"
            aria-label={isDark ? (currentLang === 'bn' ? 'লাইট মোডে পরিবর্তন করুন' : 'Switch to Light Mode') : (currentLang === 'bn' ? 'ডার্ক মোডে পরিবর্তন করুন' : 'Switch to Dark Mode')}
            title={isDark ? (currentLang === 'bn' ? 'লাইট মোড অন করুন' : 'Switch to Light Theme') : (currentLang === 'bn' ? 'ডার্ক মোড অন করুন' : 'Switch to Dark Theme')}
            className={`w-9 h-9 rounded-full border flex items-center justify-center cursor-pointer relative overflow-hidden transition-all duration-300 transform active:scale-90 select-none ${
              isDark
                ? 'bg-[#0F766E]/15 hover:bg-[#0F766E]/25 text-amber-400 border-[#0F766E]/40 shadow-sm hover:shadow-[#0F766E]/20'
                : 'bg-white hover:bg-[#0F766E]/5 text-[#0F766E] border-[#0F766E]/20 shadow-2xs hover:shadow-xs'
            }`}
          >
            {/* Morphing Sun/Moon icon with smooth rotation & scale animation */}
            <div className="relative w-4 h-4 flex items-center justify-center">
              <Sun
                className={`w-4 h-4 text-amber-400 absolute transition-all duration-300 ease-out transform ${
                  isDark ? 'rotate-0 scale-100 opacity-100' : 'rotate-90 scale-0 opacity-0 pointer-events-none'
                }`}
              />
              <Moon
                className={`w-4 h-4 text-[#0F766E] absolute transition-all duration-300 ease-out transform ${
                  isDark ? '-rotate-90 scale-0 opacity-0 pointer-events-none' : 'rotate-0 scale-100 opacity-100'
                }`}
              />
            </div>
          </button>

          {/* Language Switcher Button (English / বাংলা) */}
          <button
            onClick={toggleLanguage}
            title={currentLang === 'en' ? 'Switch to বাংলা' : 'Switch to English'}
            className={`px-3 h-9 rounded-full border flex items-center gap-1.5 text-xs font-bold transition-all cursor-pointer ${
              isDark
                ? 'bg-[#0F766E]/15 hover:bg-[#0F766E]/25 text-slate-200 border-[#0F766E]/40 shadow-sm'
                : 'bg-white hover:bg-[#0F766E]/5 text-[#0B3B39] border-[#0F766E]/20 shadow-2xs'
            }`}
          >
            <Globe className={`w-3.5 h-3.5 ${isDark ? 'text-[#2DD4BF]' : 'text-[#0F766E]'}`} />
            <span>{currentLang === 'en' ? 'বাংলা' : 'EN'}</span>
          </button>

          {/* Circular Notification Bell */}
          <button
            onClick={() => setIsNotificationModalOpen(true)}
            className={`w-9 h-9 rounded-full border flex items-center justify-center shadow-2xs transition-all cursor-pointer relative ${
              isDark
                ? 'bg-[#0F766E]/15 hover:bg-[#0F766E]/25 text-slate-300 border-[#0F766E]/40'
                : 'bg-white hover:bg-[#0F766E]/5 text-[#40514E] border-[#0F766E]/20'
            } ${totalNotificationCount > 0 ? (courierAlertCount > 0 ? 'ring-2 ring-red-500/40' : 'ring-2 ring-[#2DD4BF]/40') : ''}`}
            title={totalNotificationCount > 0 ? (isBn ? `${totalNotificationCount}টি নোটিফিকেশন` : `${totalNotificationCount} Notifications`) : (isBn ? 'নোটিফিকেশন' : 'Notifications')}
            aria-label={totalNotificationCount > 0 ? (isBn ? `${totalNotificationCount}টি নোটিফিকেশন` : `${totalNotificationCount} Notifications`) : (isBn ? 'নোটিফিকেশন' : 'Notifications')}
          >
            <Bell className={`w-4 h-4 ${totalNotificationCount > 0 ? `animate-bell-shake ${courierAlertCount > 0 ? 'text-red-500' : (isDark ? 'text-[#2DD4BF]' : 'text-[#0F766E]')}` : ''}`} />
            {totalNotificationCount > 0 && (
              <span className={`min-w-4 h-4 px-1 rounded-full text-white text-[9px] font-extrabold flex items-center justify-center absolute -top-1 -right-1 ring-2 ring-white dark:ring-slate-900 shadow animate-pulse ${courierAlertCount > 0 ? 'bg-red-500' : 'bg-[#0F766E]'}`}>
                {totalNotificationCount}
              </span>
            )}
          </button>

          {/* Circular Mail Icon */}
          <button
            onClick={() => setIsMailModalOpen(true)}
            className={`w-9 h-9 rounded-full border flex items-center justify-center shadow-2xs transition-all cursor-pointer relative ${
              isDark
                ? 'bg-[#0F766E]/15 hover:bg-[#0F766E]/25 text-slate-300 border-[#0F766E]/40'
                : 'bg-white hover:bg-[#0F766E]/5 text-[#40514E] border-[#0F766E]/20'
            } ${unreadMailCount > 0 ? 'ring-2 ring-[#2DD4BF]/40' : ''}`}
            title={unreadMailCount > 0 ? (isBn ? `${unreadMailCount}টি অপঠিত মেইল` : `${unreadMailCount} Unread Mails`) : (isBn ? 'মেসেজ / মেইল' : 'Messages / Mail')}
            aria-label={unreadMailCount > 0 ? (isBn ? `${unreadMailCount}টি অপঠিত মেইল` : `${unreadMailCount} Unread Mails`) : (isBn ? 'মেসেজ / মেইল' : 'Messages / Mail')}
          >
            <Mail className={`w-4 h-4 ${unreadMailCount > 0 ? `animate-mail-pulse ${isDark ? 'text-[#2DD4BF]' : 'text-[#0F766E]'}` : ''}`} />
            {unreadMailCount > 0 && (
              <span className="w-2 h-2 rounded-full bg-[#14B8A6] absolute top-2 right-2 ring-1.5 ring-white dark:ring-slate-900 shadow-2xs animate-pulse" />
            )}
          </button>

          {/* Profile Card Block: Name + Designation + Outlet (Left) & Avatar Dropdown (Right) */}
          <div className="relative" ref={profileMenuRef}>
            <div
              onClick={() => setIsProfileMenuOpen(!isProfileMenuOpen)}
              className={`flex items-center gap-3 pl-3 pr-2 py-1 rounded-full border cursor-pointer transition-all ${
                isDark
                  ? 'bg-[#0F766E]/15 hover:bg-[#0F766E]/25 border-[#0F766E]/40 text-white'
                  : 'bg-white hover:bg-[#0F766E]/5 border-[#0F766E]/20 text-[#0B3B39] shadow-2xs'
              }`}
            >
              {/* Officer Details on Left of Avatar */}
              <div className="text-right hidden sm:block max-w-[170px]">
                <div
                  className={`text-xs font-bold truncate ${isDark ? 'text-white' : 'text-[#0B3B39]'}`}
                  style={{
                    fontFamily: fontFamilyFor(userPreferences.fontSettings?.profileName?.choice) || undefined,
                    fontStyle: fontStyleFor(userPreferences.fontSettings?.profileName?.choice),
                    fontSize: `${12 * fontZoomFor(userPreferences.fontSettings?.profileName?.size)}px`,
                  }}
                >
                  {displayName}
                </div>
                <div data-font-area="profileName-subtitle" className={`text-[10px] font-medium truncate ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  {displayDesignation} • {displayOutlet}
                </div>
              </div>

              {/* Profile Avatar */}
              <div className="relative">
                <img
                  src={avatarUrl}
                  alt={displayName}
                  referrerPolicy="no-referrer"
                  className="w-8 h-8 rounded-full object-cover ring-2 ring-[#0F766E]/40 shadow-xs"
                />
                <span className="w-2.5 h-2.5 rounded-full bg-[#14B8A6] absolute bottom-0 right-0 ring-2 ring-white"></span>
              </div>

              <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${
                isProfileMenuOpen ? `rotate-180 ${isDark ? 'text-[#2DD4BF]' : 'text-[#0F766E]'}` : (isDark ? 'text-slate-400' : 'text-[#647E7B]')
              }`} />
            </div>

            {/* Profile Dropdown Menu */}
            {isProfileMenuOpen && (
              <div className={`absolute right-0 top-12 mt-1 w-56 rounded-2xl p-2 shadow-xl border z-50 animate-in fade-in zoom-in-95 duration-150 ${
                isDark
                  ? 'bg-[#0C2E2B] border-[#0F766E]/40 text-white'
                  : 'bg-[#FBFAF7] border-[#0F766E]/15 text-[#0B3B39]'
              }`}>
                {/* Mobile Profile Details */}
                <div className={`p-2.5 border-b mb-1 block sm:hidden ${isDark ? 'border-[#0F766E]/30' : 'border-[#0F766E]/10'}`}>
                  <div className="text-xs font-bold text-slate-900 dark:text-white truncate">{displayName}</div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">{displayDesignation}</div>
                  <div className={`text-[10px] truncate ${isDark ? 'text-[#2DD4BF]' : 'text-[#0F766E]'}`}>{displayOutlet}</div>
                </div>

                {/* Action 1: Edit Profile */}
                <button
                  onClick={handleEditProfileClick}
                  className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold text-left transition-colors cursor-pointer ${
                    isDark
                      ? 'hover:bg-[#0F766E]/20 text-slate-200 hover:text-white'
                      : 'hover:bg-[#0F766E]/10 text-[#40514E] hover:text-[#0B3B39]'
                  }`}
                >
                  <UserCircle className={`w-4 h-4 ${isDark ? 'text-[#2DD4BF]' : 'text-[#0F766E]'}`} />
                  <span>{langText.editProfile}</span>
                </button>

                {/* Action 2: Settings */}
                <button
                  onClick={() => {
                    setIsProfileMenuOpen(false);
                    setActiveNavTab(authMode === 'USER' ? 'settings' : 'system_settings');
                  }}
                  className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold text-left transition-colors cursor-pointer ${
                    isDark
                      ? 'hover:bg-[#0F766E]/20 text-slate-200 hover:text-white'
                      : 'hover:bg-[#0F766E]/10 text-[#40514E] hover:text-[#0B3B39]'
                  }`}
                >
                  <Settings className={`w-4 h-4 ${isDark ? 'text-[#2DD4BF]/80' : 'text-[#647E7B]'}`} />
                  <span>{langText.preferences}</span>
                </button>

                <div className={`my-1 border-t ${isDark ? 'border-[#0F766E]/30' : 'border-[#0F766E]/10'}`} />

                {/* Action 3: Logout */}
                <button
                  onClick={handleLogoutClick}
                  className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold text-rose-500 hover:bg-rose-500/10 text-left transition-colors cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  <span>{langText.logout}</span>
                </button>
              </div>
            )}
          </div>

        </div>
      </div>

      {/* Bottom Row: Navigation Tabs (hidden on user Dashboard) */}
      {!(authMode === 'USER' && activeNavTab === 'dashboard') && (
      <div className={`flex items-center justify-between gap-2 overflow-x-auto scrollbar-none py-1 border-t ${
        isDark ? 'border-[#0F766E]/25' : 'border-[#0F766E]/10'
      }`}>
        <div className="flex items-center gap-2 overflow-x-auto scrollbar-none py-1">
          {pills.map((pill) => {
            const Icon = pill.icon;
            const isActive = activeNavTab === pill.id;
            return (
              <button
                key={pill.id}
                onClick={() => {
                  if (pill.id === 'afo_transfer') {
                    triggerAfoTransferReset();
                  }
                  setActiveNavTab(pill.id);
                }}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-full text-xs font-semibold transition-all shrink-0 cursor-pointer ${
                  isActive
                    ? authMode === 'ADMIN'
                      ? isDark
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'bg-[#18181B] text-white shadow-sm'
                      : isDark
                        ? 'bg-gradient-to-r from-[#0F766E] to-[#115E59] text-white shadow-[0_6px_16px_rgba(15,118,110,0.35)] ring-1 ring-[#2DD4BF]/30'
                        : 'bg-gradient-to-r from-[#0B3B39] to-[#0F766E] text-white shadow-[0_6px_16px_rgba(11,59,57,0.28)]'
                    : isDark
                      ? 'bg-[#0F766E]/10 hover:bg-[#0F766E]/20 text-slate-300 border border-[#0F766E]/30'
                      : 'bg-white/80 hover:bg-[#0F766E]/5 text-[#40514E] hover:text-[#0B3B39] border border-[#0F766E]/15'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive ? (authMode === 'ADMIN' ? (isDark ? 'text-slate-900' : 'text-white') : 'text-[#2DD4BF]') : (isDark ? 'text-[#2DD4BF]/70' : 'text-[#0F766E]')}`} />
                <span>{pill.label}</span>
              </button>
            );
          })}

          {/* Add Entry Button next to Dashboard Button for User Panel */}
          {authMode === 'USER' && activeNavTab !== 'courier_section' && activeNavTab !== 'cheque_cards' && activeNavTab !== 'profile' && activeNavTab !== 'settings' && (
            <button
              onClick={() => openAddEntryModal('CHOICE')}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold border transition-all shrink-0 cursor-pointer ${
                isDark
                  ? 'bg-[#2DD4BF]/10 hover:bg-[#2DD4BF]/15 text-[#2DD4BF] border-[#2DD4BF]/30 hover:text-[#2DD4BF]'
                  : 'bg-[#0F766E]/10 hover:bg-[#0F766E]/15 text-[#0B3B39] border-[#0F766E]/25 shadow-2xs hover:text-[#0B3B39]'
              }`}
            >
              <Plus className={`w-3.5 h-3.5 ${isDark ? 'text-[#2DD4BF]' : 'text-[#0F766E]'}`} />
              <span>{langText.addEntry}</span>
            </button>
          )}

          {/* Add Manager Action for Admin */}
          {authMode === 'ADMIN' && (
            <button
              onClick={() => setActiveNavTab('delegation')}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold border transition-all shrink-0 cursor-pointer ${
                activeNavTab === 'delegation'
                  ? isDark
                    ? 'bg-white text-slate-900 shadow-sm border-white'
                    : 'bg-[#18181B] text-white shadow-sm border-black'
                  : isDark
                    ? 'bg-slate-800/80 hover:bg-slate-800 text-slate-200 border-slate-700 hover:text-white'
                    : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200/80 shadow-2xs hover:text-slate-900'
              }`}
            >
              <Plus className="w-3.5 h-3.5 text-emerald-500" />
              <span>{langText.addManager}</span>
            </button>
          )}
        </div>

        {/* Subtle Developer Attribution */}
        <div className="hidden sm:flex items-center gap-1.5 pr-1 select-none opacity-40 hover:opacity-80 transition-opacity">
          <span className="text-[9px] font-medium tracking-wide text-slate-400 dark:text-slate-500">
            {isBn ? 'ডেভেলপ করেছেন' : 'developed by'} <span className="font-semibold text-slate-500 dark:text-slate-400">Ashiq</span>
          </span>
        </div>
      </div>
      )}

      {/* Official Mail & Memo Modal */}
      {typeof document !== 'undefined' && createPortal(
        <>
          <MailModal
            isOpen={isMailModalOpen}
            onClose={() => setIsMailModalOpen(false)}
          />
          <NotificationModal
            isOpen={isNotificationModalOpen}
            onClose={() => setIsNotificationModalOpen(false)}
          />
          <LogoutConfirmModal
            isOpen={isLogoutModalOpen}
            onClose={() => setIsLogoutModalOpen(false)}
            onConfirm={logout}
          />
        </>,
        document.body
      )}
    </header>
  );
};
