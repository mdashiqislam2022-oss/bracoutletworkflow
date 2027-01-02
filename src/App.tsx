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
   const { authMode, activeNavTab, userPreferences, isAddEntryModalOpen, closeAddEntryModal, initialAddEntryType, currentAdmin, currentUser, sectionAccess } = useApp();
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
      const t = window.setTimeout(() => setPortalEntering(false), 1750);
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

  if (authMode === 'NONE') {
    return (
      <div className={`min-h-screen flex items-center justify-center p-3 sm:p-6 ${
        isDark ? 'bg-[#0F172A]' : 'bg-[#ECEFF2]'
      }`}>
        <Toast />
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

      {/* Login Animation 2 (current): "Liquid Aurora Rise" — a deep-teal
          aurora veil with rotating light rings and the bank emblem lifts
          away like a rising wave while the portal pieces glide in.
          Login Animation 1 (noted, restorable): "Aurora Glass Doors" —
          two glass doors parting from a glowing centre seam; preserved in
          git history at commit 8d56094 and its CSS keyframes are kept
          below in index.css under the login-animation-1 names. */}
      {portalEntering && (
        <div className="animate-login2-overlay pointer-events-none fixed inset-0 z-[90] overflow-hidden bg-gradient-to-br from-[#03211D] via-[#065F56] to-[#0B3B36]" aria-hidden="true">
          {/* Drifting aurora glows */}
          <div className="animate-login2-blob-a absolute -left-32 top-[-20%] h-[55vh] w-[55vh] rounded-full bg-[radial-gradient(circle,rgba(45,212,191,0.45),transparent_65%)]" />
          <div className="animate-login2-blob-b absolute -right-24 bottom-[-25%] h-[60vh] w-[60vh] rounded-full bg-[radial-gradient(circle,rgba(52,211,153,0.38),transparent_65%)]" />
          <div className="animate-login2-blob-c absolute left-[38%] top-[55%] h-[42vh] w-[42vh] rounded-full bg-[radial-gradient(circle,rgba(125,211,252,0.28),transparent_65%)]" />
          {/* Diagonal light sweep */}
          <div className="animate-login2-sweep absolute inset-y-[-20%] left-0 w-1/3 bg-gradient-to-r from-transparent via-white/14 to-transparent" />
          {/* Rotating rings + emblem */}
          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
            <div className="animate-login2-ring-a absolute left-1/2 top-1/2 h-52 w-52 rounded-full border border-dashed border-teal-200/50" />
            <div className="animate-login2-ring-b absolute left-1/2 top-1/2 h-40 w-40 rounded-full border border-emerald-200/35" />
            <div className="animate-login2-emblem relative flex h-24 w-24 items-center justify-center rounded-[30px] bg-gradient-to-br from-[#2DD4BF] via-[#14B8A6] to-[#0F766E] shadow-[0_30px_70px_rgba(20,184,166,0.55)] ring-1 ring-white/70">
              <svg viewBox="0 0 24 24" className="h-12 w-12 text-white" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 21h18" /><path d="M5 18v-7M9.5 18v-7M14.5 18v-7M19 18v-7" /><path d="M12 3 3 8h18L12 3z" />
              </svg>
            </div>
          </div>
          {/* Brand + growing progress line */}
          <div className="animate-login2-brand absolute left-1/2 top-[calc(50%+104px)] -translate-x-1/2 text-center">
            <p className="text-sm font-extrabold tracking-[0.32em] text-teal-50">OUTLET WORK PORTAL</p>
            <div className="mx-auto mt-3 h-[3px] w-44 overflow-hidden rounded-full bg-white/15">
              <div className="animate-login2-progress h-full rounded-full bg-gradient-to-r from-teal-300 via-emerald-200 to-teal-300" />
            </div>
          </div>
          {/* Rising sparkles */}
          {[
            ['14%', '78%', '0s'], ['24%', '88%', '0.18s'], ['36%', '82%', '0.32s'],
            ['64%', '86%', '0.1s'], ['76%', '76%', '0.26s'], ['86%', '90%', '0.05s'],
            ['48%', '92%', '0.4s'], ['56%', '80%', '0.22s'],
          ].map(([left, top, delay], i) => (
            <span
              key={i}
              className="animate-login2-sparkle absolute h-1.5 w-1.5 rounded-full bg-teal-100 shadow-[0_0_12px_rgba(153,246,228,0.95)]"
              style={{ left, top, animationDelay: delay }}
            />
          ))}
          {/* Curved wave edge at the bottom of the veil */}
          <svg className="absolute inset-x-0 bottom-[-1px] h-16 w-full text-[#F7F9FB]" viewBox="0 0 1440 80" preserveAspectRatio="none" fill="currentColor">
            <path d="M0,48 C240,90 480,6 720,34 C960,62 1200,10 1440,44 L1440,80 L0,80 Z" opacity="0.16" />
          </svg>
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
      <div style={(authMode === 'USER' ? fontAreaScope(userPreferences.fontSettings).style : undefined) as React.CSSProperties} className={`${portalEntering ? 'portal-entering2 animate-login2-enter' : ''} ${authMode === 'USER' ? fontAreaScope(userPreferences.fontSettings).className : ''} w-full max-w-[1400px] min-h-[92vh] rounded-[28px] md:rounded-[36px] border p-3 sm:p-6 md:p-8 flex flex-col md:flex-row gap-3 md:gap-6 ${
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
