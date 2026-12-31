import React, { useState, useRef, useLayoutEffect, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import {
  LayoutDashboard,
  UserCircle,
  Settings,
  Users,
  Building2,
  KeyRound,
  Database,
  SlidersHorizontal,
  Code2,
  Headphones,
  PanelLeftClose,
  PanelLeftOpen,
  CreditCard,
  Landmark,
  ShieldCheck,
  Zap,
  ArrowRightLeft,
   Calculator,
       BarChart3,
  StickyNote,
  HandCoins,
  Truck,
  Lock
} from 'lucide-react';
import { t } from '../../utils/translations';
import { SupportModal } from './SupportModal';

export const Sidebar: React.FC = () => {
    const {
    authMode,
        currentUser,
    currentAdmin,
    activeNavTab,
    setActiveNavTab,
    isSectionEnabledForMe,
    showToast,
    userPreferences,
    isSidebarOpen,
    setIsSidebarOpen,
    triggerAfoTransferReset
  } = useApp();
  const [isSupportModalOpen, setIsSupportModalOpen] = useState(false);
  const userNavRef = useRef<HTMLElement | null>(null);
  const userItemRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [pill, setPill] = useState<{ top: number; height: number; left: number; width: number } | null>(null);
  const [pillReady, setPillReady] = useState(false);
  // During sidebar collapse/expand the pill must track the resizing layout
  // instantly, otherwise it lags at the old (small) width like a blob.
  const [pillResizing, setPillResizing] = useState(false);
  const prevOpenRef = useRef(isSidebarOpen);

  const measurePill = () => {
    const nav = userNavRef.current;
    const btn = userItemRefs.current[activeNavTab];
    if (!nav || !btn) { setPill(null); return; }
    // offset* values are layout-based (unaffected by transforms) and the
    // nav is the buttons' offsetParent, so they are already nav-relative.
    const bleed = isSidebarOpen ? 14 : 8; // aside padding + 2px over-bleed past the edge (clipped) so no thin teal seam line shows
    const left = isSidebarOpen ? 0 : btn.offsetLeft;
    const next = {
      top: btn.offsetTop,
      height: btn.offsetHeight,
      left,
      // Always span the full item width and bleed flush to the right edge.
      width: Math.max(btn.offsetWidth, nav.clientWidth - left) + bleed,
    };
    setPill((prev) => (prev && Math.abs(prev.top - next.top) < 0.5 && Math.abs(prev.height - next.height) < 0.5 && Math.abs(prev.left - next.left) < 0.5 && Math.abs(prev.width - next.width) < 0.5 ? prev : next));
  };
  const measureRef = useRef(measurePill);
  measureRef.current = measurePill;

  useLayoutEffect(() => { measurePill(); });

  useEffect(() => {
    if (prevOpenRef.current !== isSidebarOpen) {
      prevOpenRef.current = isSidebarOpen;
      setPillResizing(true);
      // Re-measure through the 300ms width transition and once it settles.
      const timers = [0, 60, 150, 320, 500].map((ms) =>
        window.setTimeout(() => { measureRef.current(); if (ms >= 320) setPillResizing(false); }, ms)
      );
      return () => timers.forEach((t) => window.clearTimeout(t));
    }
  }, [isSidebarOpen]);

  useEffect(() => {
    const raf = requestAnimationFrame(() => { measureRef.current(); setPillReady(true); });
    const onResize = () => measureRef.current();
    window.addEventListener('resize', onResize);
    // Recalc on every layout change: collapse/expand animation frames,
    // font loading, language switch, window resize.
    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && userNavRef.current) {
      ro = new ResizeObserver(onResize);
      ro.observe(userNavRef.current);
      (Object.values(userItemRefs.current) as (HTMLButtonElement | null)[]).forEach((el) => { if (el) ro!.observe(el); });
    }
    if (document.fonts?.ready) document.fonts.ready.then(onResize).catch(() => {});
    const settle = window.setTimeout(onResize, 600);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      ro?.disconnect();
      window.clearTimeout(settle);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const isDark = userPreferences.theme === 'dark';
  const currentLang = userPreferences.language || 'en';
  const langText = t[currentLang] || t.en;

  const isAdmin = authMode === 'ADMIN';

    // User Portal Navigation (grouped into MAIN / OPERATIONS / ACCOUNT sections)
  const userNavGroups = [
    {
      section: currentLang === 'bn' ? 'প্রধান' : 'MAIN',
      items: [
        { id: 'dashboard', color: '#0F766E', icon: LayoutDashboard, label: langText.dashboard, isDashboard: true }
      ]
    },
        {
      section: currentLang === 'bn' ? 'কার্যক্রম' : 'OPERATIONS',
      items: [
               { id: 'cheque_cards', color: '#0E7490', icon: CreditCard, label: langText.chequeCardRegistry },
        { id: 'loan_accounts', color: '#14B8A6', icon: Landmark, label: langText.loanAccounts },
        { id: 'denomination_segregation', color: '#0D9488', icon: Calculator, label: langText.denominationSegregation },
        { id: 'cash_transfer', color: '#2A9D8F', icon: ArrowRightLeft, label: langText.cashTransfer },
        { id: 'supporting', color: '#059669', icon: HandCoins, label: langText.supporting },
        { id: 'courier_section', color: '#0CA6A0', icon: Truck, label: currentLang === 'bn' ? 'কুরিয়ার সেকশন' : 'Courier Section' },
        { id: 'note_rule', color: '#6B9E78', icon: StickyNote, label: langText.noteRule }
      ]
    },
    {
      section: currentLang === 'bn' ? 'অ্যাকাউন্ট' : 'ACCOUNT',
      items: [
        { id: 'profile', color: '#147D8F', icon: UserCircle, label: langText.profile },
        { id: 'settings', color: '#647E7B', icon: Settings, label: langText.preferences }
      ]
    }
  ];

    // Admin Portal Navigation (Separated AFO and Outlets sections included)
    const fullAdminNav = [
    { id: 'dashboard', icon: LayoutDashboard, label: langText.dashboard, isDashboard: true, permissionKey: 'SECTION_DASHBOARD' },
    { id: 'users', icon: Users, label: langText.userDirectory, permissionKey: 'SECTION_AFO_DIRECTORY' },
    { id: 'afo_transfer', icon: ArrowRightLeft, label: langText.afoTransfer || (currentLang === 'bn' ? 'AFO ট্রান্সফার' : 'AFO Transfer'), permissionKey: 'SECTION_AFO_TRANSFER' },
    { id: 'outlets', icon: Building2, label: langText.outlets || (currentLang === 'bn' ? 'আউটলেট বিবরণী' : 'Outlet Details'), permissionKey: 'SECTION_OUTLET_DETAILS' },
    { id: 'denomination_segregation', icon: BarChart3, label: langText.cashAnalysis, permissionKey: 'SECTION_CASH_ANALYSIS' },
    { id: 'add_rules', icon: StickyNote, label: langText.addRules, permissionKey: 'SECTION_ADD_RULES' },
    { id: 'delegation', icon: KeyRound, label: langText.delegation, permissionKey: null },
    { id: 'section_access', icon: ShieldCheck, label: currentLang === 'bn' ? 'সেকশন অ্যাক্সেস' : 'Section Access', permissionKey: 'SECTION_SECTION_ACCESS' },
    { id: 'system_settings', icon: SlidersHorizontal, label: langText.settings, permissionKey: 'SECTION_SETTINGS' },
    { id: 'sql_schema', icon: Code2, label: langText.sqlSchema, permissionKey: 'SECTION_SQL_RLS' }
  ];

  // Master Admin sees everything. A delegated admin only sees sections they have permission for,
  // and Delegation (permissionKey: null) is never shown to a delegated admin.
  const adminNav = currentAdmin?.isMainAdmin
    ? fullAdminNav
    : fullAdminNav.filter(
        (item) => item.permissionKey && currentAdmin?.permissions?.includes(item.permissionKey as any)
      );

    const navItems = adminNav;

  return (
    <aside
      className={`${
        isSidebarOpen ? 'w-48 sm:w-52 px-3' : 'w-14 sm:w-16 px-1.5'
      } shrink-0 flex flex-col justify-between py-4 select-none border rounded-[26px] transition-all duration-300 ease-[cubic-bezier(0.4,0,0.2,1)] self-start sticky top-4 md:top-6 max-h-[calc(100vh-2rem)] md:max-h-[calc(100vh-3rem)] overflow-y-auto scrollbar-none z-20 ${
        isAdmin
          ? isDark
            ? 'bg-gradient-to-b from-[#0c1426] via-[#09101f] to-[#070b16] text-white border-emerald-500/25 shadow-[0_15px_40px_rgba(0,0,0,0.65)] ring-1 ring-emerald-500/10'
            : 'bg-white/95 text-slate-900 border-slate-200/90 shadow-[0_10px_30px_rgba(0,0,0,0.04)] backdrop-blur-md'
          : isDark
            ? 'bg-gradient-to-b from-[#08302D] via-[#0E4A45] to-[#0B5E52] text-white border-transparent shadow-none'
            : 'bg-gradient-to-b from-[#0E4A45] via-[#0B5E52] to-[#0F766E] text-white border-transparent shadow-none'
      }`}
    >
      {/* Top Section: Header Badge + Toggle Button + Navigation Items */}
      <div className="flex flex-col gap-4 w-full">
        {/* Toggle Button / Header */}
        <div className={`flex items-center ${isSidebarOpen ? 'justify-between px-1' : 'justify-center'} w-full`}>
          {isSidebarOpen && (
            <div className="flex items-center gap-1.5 transition-all duration-300 animate-fadeIn">
              {isAdmin ? (
                <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-widest ${
                  isDark
                    ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                    : 'bg-emerald-50 text-emerald-700 border border-emerald-300/80'
                }`}>
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  {currentLang === 'bn' ? 'HQ অ্যাডমিন' : 'HQ ADMIN'}
                </span>
              ) : (
                <span className={`text-[10px] font-bold uppercase tracking-wider text-teal-50/90`}>
                  {currentLang === 'bn' ? 'ব্যবহারকারী মেনু' : 'User Menu'}
                </span>
              )}
            </div>
          )}
          <button
            onClick={() => { setPillResizing(true); setIsSidebarOpen(!isSidebarOpen); }}
            title={isSidebarOpen ? (currentLang === 'bn' ? 'সাইডবার সংকুচিত করুন (শুধু আইকন)' : 'Collapse Sidebar (Icons only)') : (currentLang === 'bn' ? 'সাইডবার প্রসারিত করুন (নাম দেখান)' : 'Expand Sidebar (Show names)')}
            aria-label={isSidebarOpen ? (currentLang === 'bn' ? 'সাইডবার সংকুচিত করুন (শুধু আইকন)' : 'Collapse Sidebar (Icons only)') : (currentLang === 'bn' ? 'সাইডবার প্রসারিত করুন (নাম দেখান)' : 'Expand Sidebar (Show names)')}
                        className={`w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center transition-all duration-200 hover:scale-105 active:scale-95 cursor-pointer focus:outline-none focus-visible:outline-none ${
              isAdmin
                ? isDark
                  ? 'bg-slate-800/80 hover:bg-slate-700 text-emerald-400 border border-emerald-500/30 hover:border-emerald-400 shadow-sm'
                  : 'bg-slate-100 hover:bg-slate-200 text-emerald-700 border border-emerald-300/60 shadow-2xs'
                : 'bg-white/15 hover:bg-white/25 text-white border border-white/30 shadow-sm'
            }`}
          >
            {isSidebarOpen ? (
              <PanelLeftClose className={`w-4 h-4 transition-transform duration-300 ${isAdmin ? (isDark ? 'text-emerald-400' : 'text-emerald-600') : 'text-white'}`} />
            ) : (
              <PanelLeftOpen className={`w-4 h-4 transition-transform duration-300 ${isAdmin ? (isDark ? 'text-emerald-400' : 'text-emerald-600') : 'text-white'}`} />
            )}
          </button>
        </div>

                {/* Navigation Items */}
        {isAdmin ? (
          <nav className="flex flex-col gap-1.5 w-full">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeNavTab === item.id;
              const isDashboard = item.id === 'dashboard';

              // Admin-specific distinct styling with responsive light/dark mode support
              return (
                <button
                  key={item.id}
                  id={`sidebar-nav-${item.id}`}
                  onClick={() => {
                    if (item.id === 'afo_transfer') {
                      triggerAfoTransferReset();
                    }
                    setActiveNavTab(item.id);
                  }}
                  title={item.label}
                  className={`flex items-center transition-all duration-200 cursor-pointer ${
                    isSidebarOpen
                      ? `w-full gap-2.5 px-3 py-2.5 rounded-xl text-xs font-bold text-left ${
                          isActive
                            ? isDark
                              ? 'bg-gradient-to-r from-emerald-600 to-emerald-500 text-slate-950 shadow-[0_0_15px_rgba(16,185,129,0.35)] ring-1 ring-emerald-400 font-extrabold'
                              : 'bg-emerald-600 text-white shadow-md font-bold ring-1 ring-emerald-500'
                            : isDashboard
                              ? isDark
                                ? 'bg-slate-800/60 text-emerald-400 border border-emerald-500/20 hover:bg-slate-800'
                                : 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                              : isDark
                                ? 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/50'
                                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                        }`
                      : `w-9 h-9 sm:w-10 sm:h-10 mx-auto rounded-xl justify-center ${
                          isActive
                            ? isDark
                              ? 'bg-emerald-500 text-slate-950 shadow-[0_0_12px_rgba(16,185,129,0.4)]'
                              : 'bg-emerald-600 text-white shadow-md'
                            : isDashboard
                              ? isDark
                                ? 'bg-slate-800/80 text-emerald-400 border border-emerald-500/20 hover:bg-slate-700'
                                : 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                              : isDark
                                ? 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/60'
                                : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100'
                        }`
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 transition-colors ${
                      isActive
                        ? isDark
                          ? 'text-slate-950'
                          : 'text-white'
                        : isDashboard
                          ? isDark
                            ? 'text-emerald-400'
                            : 'text-emerald-700'
                          : isDark
                            ? 'text-slate-400'
                            : 'text-slate-500'
                    }`}
                  />
                  {isSidebarOpen && (
                    <span className="truncate whitespace-nowrap transition-all duration-300 ease-out">{item.label}</span>
                  )}
                </button>
              );
            })}
          </nav>
        ) : (
          <nav ref={userNavRef} className="relative flex flex-col gap-3 w-full">
            {pill && (
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute left-0 z-0 rounded-l-full rounded-r-none border-0 outline-none ring-0 shadow-none ${isDark ? 'bg-[#131B2A]' : 'bg-[#F7F9FB]'}`}
                style={{
                  top: 0,
                  height: pill.height,
                  width: pill.width,
                  transform: `translate(${pill.left}px, ${pill.top}px)`,
                  transition: pillReady && !pillResizing && !window.matchMedia('(prefers-reduced-motion: reduce)').matches
                    ? 'transform 450ms cubic-bezier(0.22,1.2,0.36,1)'
                    : 'none',
                  willChange: 'transform',
                }}
              >
                <svg aria-hidden="true" viewBox="0 0 18 18" className="absolute w-[19px] h-[19px]" style={{ top: '-18px', right: '1px' }}>
                  <path d="M18 0 A18 18 0 0 1 0 18 L18 18 Z" fill={isDark ? '#131B2A' : '#F7F9FB'} />
                </svg>
                <svg aria-hidden="true" viewBox="0 0 18 18" className="absolute w-[19px] h-[19px]" style={{ bottom: '-18px', right: '1px' }}>
                  <path d="M0 0 L18 0 L18 18 A18 18 0 0 0 0 0 Z" fill={isDark ? '#131B2A' : '#F7F9FB'} />
                </svg>
              </div>
            )}
            {userNavGroups.map((group) => (
              <div key={group.section} className="flex flex-col gap-1.5 w-full">
                {isSidebarOpen && (
                  <span className={`px-3 text-[9px] font-bold uppercase tracking-widest ${
                    'text-teal-100/65'
                  }`}>
                    {group.section}
                  </span>
                )}
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeNavTab === item.id;
                  const isDashboard = item.id === 'dashboard';
                  const isDisabled = !isSectionEnabledForMe(item.id);

                  // User portal styling
                  return (
                    <button
                      key={item.id}
                      ref={(el) => { userItemRefs.current[item.id] = el; }}
                      id={`sidebar-nav-${item.id}`}
                      onClick={() => {
                        if (isDisabled) {
                          showToast({
                            message: currentLang === 'bn' ? 'এই সেকশনটি অ্যাডমিন বন্ধ করে দিয়েছেন।' : 'This section has been disabled by Admin.',
                            type: 'info'
                          });
                          return;
                        }
                        if ((item.id === 'courier_section' && activeNavTab === 'courier_section') || (item.id === 'dashboard' && activeNavTab === 'dashboard')) {
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }
                        setActiveNavTab(item.id);
                      }}
                      aria-disabled={isDisabled}
                      title={isDisabled ? `${item.label} (${currentLang === 'bn' ? 'বন্ধ' : 'Disabled'})` : item.label}
                      className={`relative z-10 flex items-center transition-colors duration-300 border-0 outline-none ring-0 shadow-none focus:outline-none focus-visible:outline-none focus:ring-0 focus-visible:ring-0 ${isDisabled ? 'opacity-45 grayscale cursor-not-allowed' : 'cursor-pointer'} ${
                        isSidebarOpen
                          ? `gap-2.5 px-3 py-2.5 text-xs font-semibold text-left ${
                              isActive
                                ? `w-full ${isDark ? 'text-teal-50' : 'text-[#0B3B39]'} font-bold rounded-l-full rounded-r-none`
                                : isDashboard
                                  ? 'w-full rounded-2xl bg-white/15 text-white border border-white/25 hover:bg-white/20 font-bold shadow-xs'
                                  : 'w-full rounded-2xl text-teal-50/90 hover:text-white hover:bg-white/15'
                          }`
                          : `w-9 h-9 sm:w-10 sm:h-10 justify-center ${
                              isActive
                                ? `ml-auto ${isDark ? 'text-teal-50' : 'text-[#0B3B39]'} rounded-l-full rounded-r-none`
                                : isDashboard
                                  ? 'mx-auto rounded-full bg-white/15 text-white border border-white/25 hover:bg-white/20 shadow-xs'
                                  : 'mx-auto rounded-full text-teal-50/90 hover:text-white hover:bg-white/15'
                          }`
                      }`}
                    >
                      <Icon
                        style={{ color: isActive ? (isDark ? '#2DD4BF' : '#0F766E') : '#FFFFFF' }}
                        className="w-4 h-4 shrink-0 transition-colors"
                      />
                      {isSidebarOpen && (
                        <span className="truncate whitespace-nowrap transition-all duration-300 ease-out flex-1 text-left">{item.label}</span>
                      )}
                      {isDisabled && <Lock className="w-3.5 h-3.5 shrink-0 text-teal-100/80" />}
                    </button>
                  );
                })}
              </div>
            ))}
          </nav>
        )}
      </div>

      {/* Bottom Section */}
      <div className={`flex flex-col w-full gap-1 pt-2 border-t mt-auto ${
        isAdmin
          ? isDark ? 'border-slate-800/80' : 'border-slate-200'
          : 'border-white/20'
      }`}>
        {/* Support Button (Strictly OMITTED for Admin, Present for User) */}
        {!isAdmin ? (
          <button
            id="sidebar-support-btn"
            onClick={() => setIsSupportModalOpen(true)}
            title={currentLang === 'bn' ? 'সরাসরি সাপোর্ট (WhatsApp ও ইমেইল)' : 'Direct Support (WhatsApp & Email)'}
            className={`flex items-center transition-all cursor-pointer group ${
              isSidebarOpen
                ? `w-full gap-2 px-2.5 py-1.5 rounded-xl text-[11px] font-bold text-left ${
'bg-white/15 text-white hover:bg-white/20 border border-white/25 shadow-2xs'
                  }`
                : `w-8 h-8 mx-auto rounded-xl justify-center ${
'bg-white/15 text-white hover:bg-white/20 border border-white/25 shadow-2xs'
                  }`
            }`}
          >
            <Headphones className={`w-3.5 h-3.5 shrink-0 group-hover:scale-110 transition-transform text-white`} />
            {isSidebarOpen && (
              <div className="flex items-center justify-between w-full min-w-0">
                <span className="truncate whitespace-nowrap">
                  {currentLang === 'bn' ? 'সাপোর্ট' : 'Support'}
                </span>
                <span className={`text-[8px] font-medium px-1.5 py-0.2 rounded bg-white/20 text-white`}>
                  {currentLang === 'bn' ? 'সাহায্য' : 'Help'}
                </span>
              </div>
            )}
          </button>
        ) : (
          /* Admin Node Status Indicator when expanded */
          isSidebarOpen && (
            <div className={`px-2 py-1 rounded-lg border flex items-center justify-between transition-all ${
              isDark
                ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                : 'bg-emerald-50 border-emerald-200/80 text-emerald-700'
            }`}>
              <span className="text-[9px] font-bold uppercase tracking-wider flex items-center gap-1">
                <ShieldCheck className="w-3 h-3" />
                {currentLang === 'bn' ? 'কেন্দ্রীয় সুরক্ষিত' : 'CENTRAL SECURE'}
              </span>
              <span className="text-[8px] font-mono opacity-70">v2.4</span>
            </div>
          )
                )}

        {/* User Identity Card (Name + Outlet) */}
        {!isAdmin && currentUser && (
          <div className={`flex items-center mt-1 ${
            isSidebarOpen
              ? `gap-2 px-2.5 py-2 rounded-xl ${
                  'bg-white/12 border border-white/20'
                }`
              : 'justify-center py-1'
          }`}>
            <div className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 text-[11px] font-bold ${
'bg-white text-[#0F766E] border border-white/60 shadow-sm'
            }`}>
              {(currentUser.fullName || '?').trim().charAt(0).toUpperCase()}
            </div>
            {isSidebarOpen && (
              <div className="flex flex-col min-w-0 leading-tight">
                <span className={`text-[11px] font-bold truncate text-white`}>
                  {currentUser.fullName}
                </span>
                <span className={`text-[9px] truncate text-teal-100/85`}>
                  {currentUser.outletName}
                </span>
              </div>
            )}
          </div>
        )}

        {/* Subtle Developer Attribution Watermark */}
        {isSidebarOpen ? (
          <div className="px-1 text-center opacity-30 hover:opacity-70 transition-opacity mt-1">
            <span className={`text-[8px] font-medium tracking-tight select-none block ${isAdmin ? "text-slate-400 dark:text-slate-500" : "text-teal-100/80"}`}>
              {currentLang === 'bn' ? 'ডেভেলপ করেছেন Ashiq' : 'Developed by Ashiq'}
            </span>
          </div>
        ) : (
          <div className="text-center opacity-30 hover:opacity-70 transition-opacity mt-1" title={currentLang === 'bn' ? 'ডেভেলপ করেছেন Ashiq' : 'Developed by Ashiq'}>
            <span className={`text-[7px] font-mono select-none ${isAdmin ? "text-slate-400 dark:text-slate-600" : "text-teal-100/80"}`}>
              Ashiq
            </span>
          </div>
        )}
      </div>

      {/* Support Center Modal (Only triggers in user mode) */}
      {!isAdmin && (
        <SupportModal
          isOpen={isSupportModalOpen}
          onClose={() => setIsSupportModalOpen(false)}
        />
      )}
    </aside>
  );
};
