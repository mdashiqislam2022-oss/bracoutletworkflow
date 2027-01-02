import React, { useEffect, useRef, useState } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { AuthPage } from './components/auth/AuthPage';
import { Header } from './components/common/Header';
import { Sidebar } from './components/common/Sidebar';
import { Toast } from './components/common/Toast';
import { MustChangePinModal } from './components/common/MustChangePinModal';

// User views
import { UserDashboard } from './components/user/UserDashboard';
import { ChequeCardRegistryView } from './components/user/ChequeCardRegistryView';
import { LoanAccountDetailsView } from './components/user/LoanAccountDetailsView';
import { ChequeCardModal } from './components/user/ChequeCardModal';
import { UserProfileView } from './components/user/UserProfile';
import { UserSettingsView } from './components/user/UserSettings';
import { DenominationSegregationView } from './components/user/DenominationSegregationView';
import { NoteAndRuleView } from './components/user/NoteAndRuleView';
import { TransferView } from './components/user/TransferView';
import { SupportingView } from './components/user/SupportingView';
import { CourierSectionView } from './components/user/CourierSectionView';

// Admin views
import { AdminDashboard } from './components/admin/AdminDashboard';
import { UserManagement } from './components/admin/UserManagement';
import { OutletManagement } from './components/admin/OutletManagement';
import { AfoTransferManagement } from './components/admin/AfoTransferManagement';
import { AccessDelegation } from './components/admin/AccessDelegation';
import { SystemSettings } from './components/admin/SystemSettings';
import { SqlSchemaViewer } from './components/admin/SqlSchemaViewer';
import { DenominationSegregationAdmin } from './components/admin/DenominationSegregationAdmin';
import { AddRulesView } from './components/admin/AddRulesView';
import { SectionAccessManagement } from './components/admin/SectionAccessManagement';
import { isSectionEnabled, firstEnabledSection } from './utils/sectionAccess';
import { fontScope, fontAreaScope, FONT_TARGETS } from './lib/userPreferences';
import type { FontTarget } from './types';

const MainLayout: React.FC = () => {
   const { authMode, activeNavTab, userPreferences, isAddEntryModalOpen, closeAddEntryModal, initialAddEntryType, currentAdmin, currentUser, sectionAccess, isLoggingOut, loggingOutName } = useApp();
  const isDark = userPreferences.theme === 'dark';

  // User-portal section transition: remember the previous section so the new
  // page can glide in from the direction of travel in the sidebar list
  // (down the list = rises from below, up the list = settles from above).
  const userSectionOrder = [
    'dashboard', 'cheque_cards', 'loan_accounts', 'denomination_segregation',
    'cash_transfer', 'supporting', 'courier_section', 'note_rule', 'profile', 'settings',
  ];
  const prevNavTabRef = useRef(activeNavTab);
  const prevSectionIndex = userSectionOrder.indexOf(prevNavTabRef.current);
  const nextSectionIndex = userSectionOrder.indexOf(activeNavTab);
  const sectionEnterClass =
    prevSectionIndex >= 0 && nextSectionIndex >= 0 && nextSectionIndex < prevSectionIndex
      ? 'animate-section-enter-up'
      : 'animate-section-enter-down';
  useEffect(() => {
    prevNavTabRef.current = activeNavTab;
  }, [activeNavTab]);

  // Portal entry animation: plays once when login succeeds (NONE -> USER/ADMIN).
  // Purely visual and non-blocking — the portal is usable immediately, and the
  // classes are removed afterwards so no transform lingers to trap popups.
  const prevAuthModeRef = useRef(authMode);
  const [portalEntering, setPortalEntering] = useState(false);
  useEffect(() => {
    const prev = prevAuthModeRef.current;
    prevAuthModeRef.current = authMode;
    if (prev === 'NONE' && authMode !== 'NONE') {
      setPortalEntering(true);
      const t = window.setTimeout(() => setPortalEntering(false), 2150);
      return () => window.clearTimeout(t);
    }
  }, [authMode]);

  useEffect(() => {
    const handleWheel = (e: WheelEvent) => {
      const active = document.activeElement as HTMLElement | null;
      if (active && active.tagName === 'INPUT' && (active as HTMLInputElement).type === 'number') {
        active.blur();
      }
    };
    document.addEventListener('wheel', handleWheel, { passive: true });
    return () => document.removeEventListener('wheel', handleWheel);
  }, []);


  // Logout farewell animation: portal gracefully folds away, a silk
  // farewell card appears, then the overlay lifts to reveal login.
  const isBn = userPreferences.language === 'bn';
  const logoutOverlay = isLoggingOut ? (
    <div
      className="fixed inset-0 z-[95] overflow-hidden"
      style={{
        opacity: authMode === 'NONE' ? 0 : 1,
        transition: 'opacity 0.78s cubic-bezier(0.22,1,0.36,1)',
        pointerEvents: 'auto',
      }}
      aria-hidden="true"
    >
      <div className="animate-logout-veil absolute inset-0 bg-[radial-gradient(ellipse_at_center,#0B5A50_0%,#073F38_48%,#03211D_100%)]" />
      <div className="animate-logout-glow-a absolute -left-32 top-[-25%] h-[62vh] w-[62vh] rounded-full bg-[radial-gradient(circle,rgba(45,212,191,0.34),transparent_65%)]" />
      <div className="animate-logout-glow-b absolute -right-24 bottom-[-30%] h-[66vh] w-[66vh] rounded-full bg-[radial-gradient(circle,rgba(167,139,250,0.26),transparent_65%)]" />
      {[
        'left-[18%] top-[24%]', 'left-[28%] top-[68%]', 'right-[20%] top-[28%]',
        'right-[30%] top-[72%]', 'left-[46%] top-[16%]', 'right-[44%] bottom-[14%]',
      ].map((pos, i) => (
        <span key={pos} className={`animate-logout-sparkle absolute ${pos} h-1.5 w-1.5 rounded-full bg-teal-200 shadow-[0_0_14px_rgba(94,234,212,0.95)]`} style={{ animationDelay: `${0.25 + i * 0.14}s` }} />
      ))}
      <div
        className="absolute left-1/2 top-1/2 flex h-[320px] w-[min(560px,92vw)] overflow-hidden rounded-[32px] bg-white shadow-[0_44px_110px_rgba(0,0,0,0.42)] ring-1 ring-white/50"
        style={{
          transform: authMode === 'NONE'
            ? 'translate(-50%,-50%) scale(0.9)'
            : undefined,
          opacity: authMode === 'NONE' ? 0 : undefined,
          transition: 'transform 0.78s cubic-bezier(0.22,1,0.36,1), opacity 0.78s cubic-bezier(0.22,1,0.36,1)',
        }}
      >
        <div className="animate-logout-card-inner flex h-full w-full">
          <div className="relative flex w-[42%] flex-col justify-between bg-gradient-to-br from-[#0B5A50] via-[#073F38] to-[#042B26] p-6">
            <div className="animate-logout-sheen absolute inset-0 bg-[linear-gradient(115deg,transparent_30%,rgba(255,255,255,0.24)_48%,transparent_62%)]" />
            <div className="relative flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#5EEAD4] to-[#0F766E] shadow-lg ring-1 ring-white/70">
              <svg viewBox="0 0 24 24" className="h-6 w-6 text-white" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M3 21h18" /><path d="M5 18v-7M9.5 18v-7M14.5 18v-7M19 18v-7" /><path d="M12 3 3 8h18L12 3z" /></svg>
            </div>
            <div className="relative">
              <p className="text-lg font-extrabold leading-tight text-white">Outlet Work<br />Portal</p>
              <p className="mt-2 text-[11px] font-semibold tracking-[0.22em] text-teal-200/90">BRAC BANK • AFO</p>
            </div>
          </div>
          <div className="relative flex flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
            <div className="animate-logout-iconwrap relative flex h-20 w-20 items-center justify-center">
              <span className="animate-logout-ring absolute inset-0 rounded-full border-2 border-teal-300/70" />
              <span className="flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-[#14B8A6] to-[#0F766E] shadow-[0_16px_40px_rgba(20,184,166,0.45)]">
                <svg viewBox="0 0 24 24" className="h-8 w-8 text-white" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path className="animate-logout-door" d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><path className="animate-logout-arrow" d="M16 17l5-5-5-5M21 12H9" /></svg>
              </span>
            </div>
            <div className="animate-logout-brand">
              <p className="text-sm font-extrabold tracking-[0.28em] text-[#073F38]">{isBn ? 'আবার দেখা হবে' : 'SEE YOU SOON'}</p>
              {loggingOutName && <p className="mt-1.5 text-xs font-semibold text-teal-800/70">{loggingOutName}</p>}
            </div>
            <div className="h-[3px] w-40 overflow-hidden rounded-full bg-teal-900/10">
              <div className="animate-logout-progress h-full rounded-full bg-gradient-to-r from-teal-600 via-emerald-500 to-teal-400" />
            </div>
            <p className="animate-logout-brand text-[11px] font-semibold text-slate-500">{isBn ? 'নিরাপদে লগআউট হচ্ছে…' : 'Signing out securely…'}</p>
          </div>
        </div>
      </div>
    </div>
  ) : null;

  if (authMode === 'NONE') {
    return (
      <div className={`min-h-screen flex items-center justify-center p-3 sm:p-6 ${
        isDark ? 'bg-[#0F172A]' : 'bg-[#ECEFF2]'
      }`}>
        <Toast />
      {logoutOverlay}
        {logoutOverlay}
        <AuthPage />
      </div>
    );
  }

  const renderActiveView = () => {
        if (authMode === 'USER') {
      const effectiveTab = isSectionEnabled(sectionAccess, currentUser?.id, activeNavTab)
        ? activeNavTab
        : firstEnabledSection(sectionAccess, currentUser?.id);
      if (!effectiveTab) {
        return (
          <div className="flex flex-col items-center justify-center gap-2 py-24 text-center px-6">
            <p className="text-base font-extrabold">{userPreferences.language === 'bn' ? 'সব সেকশন বন্ধ আছে' : 'All sections are disabled'}</p>
            <p className="text-sm opacity-70">{userPreferences.language === 'bn' ? 'অনুগ্রহ করে অ্যাডমিনের সঙ্গে যোগাযোগ করুন। লগআউট উপরের মেনু থেকে করা যাবে।' : 'Please contact Admin. You can log out from the top menu.'}</p>
          </div>
        );
      }
      switch (effectiveTab) {
        case 'dashboard':
          return <UserDashboard />;
        case 'cheque_cards':
          return <ChequeCardRegistryView />;
        case 'loan_accounts':
          return <LoanAccountDetailsView />;
                   case 'denomination_segregation':
          return <DenominationSegregationView />;
        case 'note_rule':
          return <NoteAndRuleView />;
               case 'cash_transfer':
          return <TransferView />;
        case 'supporting':
          return <SupportingView />;
        case 'courier_section':
          return <CourierSectionView />;
        case 'profile':
          return <UserProfileView />;
        case 'settings':
          return <UserSettingsView />;
        default:
          return <UserDashboard />;
      }
                 } else if (authMode === 'ADMIN') {
      // Section-level access guard: Master Admin always allowed. A delegated admin must have
      // the matching permission — Delegation page is never accessible to a delegated admin.
      const sectionPermissionMap: Record<string, string | null> = {
        dashboard: 'SECTION_DASHBOARD',
        users: 'SECTION_AFO_DIRECTORY',
        outlets: 'SECTION_OUTLET_DETAILS',
        denomination_segregation: 'SECTION_CASH_ANALYSIS',
        afo_transfer: 'SECTION_AFO_TRANSFER',
        delegation: null,
        system_settings: 'SECTION_SETTINGS',
        sql_schema: 'SECTION_SQL_RLS',
        section_access: 'SECTION_SECTION_ACCESS'
      };
      const requiredPermission = sectionPermissionMap[activeNavTab];
      const isAllowed =
        currentAdmin?.isMainAdmin ||
        (requiredPermission !== null && currentAdmin?.permissions?.includes(requiredPermission as any));

      if (!isAllowed) {
        return <AdminDashboard />;
      }

      switch (activeNavTab) {
        case 'dashboard':
          return <AdminDashboard />;
        case 'users':
          return <UserManagement />;
        case 'outlets':
          return <OutletManagement />;
                case 'denomination_segregation':
          return <DenominationSegregationAdmin />;
        case 'add_rules':
          return <AddRulesView />;
        case 'afo_transfer':
          return <AfoTransferManagement />;
        case 'delegation':
          return <AccessDelegation />;
        case 'system_settings':
          return <SystemSettings />;
        case 'sql_schema':
          return <SqlSchemaViewer />;
        case 'section_access':
          return <SectionAccessManagement />;
        default:
          return <AdminDashboard />;
      }
    }
    return null;
  };

  return (
    <div className={`min-h-screen p-2 sm:p-4 md:p-6 lg:p-8 flex items-center justify-center ${
      isDark ? 'bg-[#0D1A17]' : 'bg-[#ECEFF2]'
    }`}>
      <Toast />

      {/* Login Animation 4 (current): "Silk Card Morph" — starts as the
          login card itself (teal panel + white panel), a check draws in,
          then the card smoothly expands to become the portal frame while
          sidebar, header and main glide in staggered.
          Login Animation 3 (noted, restorable): "Celestial Bloom" —
          preserved in git history at commit 23806b1, CSS kept in index.css
          under the login3 names. Animations 1 and 2 noted likewise. */}
      {portalEntering && (
        <div className="animate-login4-overlay pointer-events-none fixed inset-0 z-[90] overflow-hidden bg-[radial-gradient(ellipse_at_center,#F4FBF9_0%,#E2F0EC_55%,#CFE6DF_100%)]" aria-hidden="true">
          <div className="animate-login4-glow-a absolute -left-32 top-[-25%] h-[60vh] w-[60vh] rounded-full bg-[radial-gradient(circle,rgba(45,212,191,0.30),transparent_65%)]" />
          <div className="animate-login4-glow-b absolute -right-24 bottom-[-30%] h-[65vh] w-[65vh] rounded-full bg-[radial-gradient(circle,rgba(20,184,166,0.22),transparent_65%)]" />
          {/* The login card, morphing into the portal */}
          <div className="animate-login4-card absolute left-1/2 top-1/2 flex h-[320px] w-[min(560px,92vw)] overflow-hidden rounded-[32px] bg-white shadow-[0_40px_100px_rgba(4,51,46,0.28)] ring-1 ring-teal-900/10">
            <div className="relative flex w-[42%] flex-col justify-between bg-gradient-to-br from-[#0B5A50] via-[#073F38] to-[#042B26] p-6">
              <div className="animate-login4-sheen absolute inset-0 bg-[linear-gradient(115deg,transparent_30%,rgba(255,255,255,0.22)_48%,transparent_62%)]" />
              <div className="relative flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#5EEAD4] to-[#0F766E] shadow-lg ring-1 ring-white/70">
                <svg viewBox="0 0 24 24" className="h-6 w-6 text-white" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M3 21h18" /><path d="M5 18v-7M9.5 18v-7M14.5 18v-7M19 18v-7" /><path d="M12 3 3 8h18L12 3z" /></svg>
              </div>
              <div className="relative">
                <p className="text-lg font-extrabold leading-tight text-white">Outlet Work<br />Portal</p>
                <p className="mt-2 text-[11px] font-semibold tracking-[0.22em] text-teal-200/90">BRAC BANK • AFO</p>
              </div>
            </div>
            <div className="relative flex flex-1 flex-col items-center justify-center gap-4 p-6">
              <div className="animate-login4-checkwrap relative flex h-20 w-20 items-center justify-center">
                <span className="animate-login4-ring absolute inset-0 rounded-full border-2 border-teal-300/70" />
                <span className="flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-[#14B8A6] to-[#0F766E] shadow-[0_16px_40px_rgba(20,184,166,0.45)]">
                  <svg viewBox="0 0 24 24" className="h-8 w-8 text-white" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path className="animate-login4-check" d="M4.5 12.5 9.5 17.5 19.5 6.5" /></svg>
                </span>
              </div>
              <p className="animate-login4-brand text-sm font-extrabold tracking-[0.28em] text-[#073F38]">WELCOME</p>
              <div className="h-[3px] w-40 overflow-hidden rounded-full bg-teal-900/10">
                <div className="animate-login4-progress h-full rounded-full bg-gradient-to-r from-teal-400 via-emerald-500 to-teal-600" />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Forced PIN change when an admin created/reset the user's PIN */}
      <MustChangePinModal />

      {/* Universal Add Entry (Cheque vs Card) Modal */}
      <ChequeCardModal
        isOpen={isAddEntryModalOpen}
        onClose={closeAddEntryModal}
        initialType={initialAddEntryType}
      />
      
      {/* Aesthetic Rounded Outer Canvas matching the reference image */}
      <div style={(authMode === 'USER' ? fontAreaScope(userPreferences.fontSettings).style : undefined) as React.CSSProperties} className={`${portalEntering ? 'portal-entering4 animate-login4-enter' : ''} ${isLoggingOut ? 'portal-leaving' : ''} ${authMode === 'USER' ? fontAreaScope(userPreferences.fontSettings).className : ''} w-full max-w-[1400px] min-h-[92vh] rounded-[28px] md:rounded-[36px] border p-3 sm:p-6 md:p-8 flex flex-col md:flex-row gap-3 md:gap-6 ${
        isDark 
          ? 'bg-[#172622] border-[#2C463F] shadow-[0_20px_50px_rgba(0,0,0,0.35)] text-[#EEF5F2]' 
          : 'bg-[#F7F9FB] border-white/80 shadow-[0_15px_50px_rgba(0,0,0,0.04)] text-slate-900'
      }`}>
        {/* Docked Left Sidebar */}
        <Sidebar />

        {/* Main Content Area */}
        <div className="flex-1 flex flex-col min-w-0">
          <Header />
          <main className="flex-1 min-w-0">
            {authMode === 'USER' ? (
              <div
                key={activeNavTab}
                className={`${sectionEnterClass} ${FONT_TARGETS.includes(activeNavTab as FontTarget) ? fontScope(userPreferences.fontSettings?.[activeNavTab as FontTarget]).className : ''}`}
                style={(FONT_TARGETS.includes(activeNavTab as FontTarget) ? fontScope(userPreferences.fontSettings?.[activeNavTab as FontTarget]).style : undefined) as React.CSSProperties}
              >
                {renderActiveView()}
              </div>
            ) : (
              renderActiveView()
            )}
          </main>
        </div>
      </div>
    </div>
  );
};

export default function App() {
  return (
    <AppProvider>
      <MainLayout />
    </AppProvider>
  );
}
