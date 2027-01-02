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
      const t = window.setTimeout(() => setPortalEntering(false), 1100);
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

      {/* Login success sweep + check badge (visual only, never blocks clicks) */}
      {portalEntering && (
        <div className="pointer-events-none fixed inset-0 z-[90] overflow-hidden" aria-hidden="true">
          <div className="animate-portal-sweep absolute inset-y-0 -left-1/3 w-2/3 bg-gradient-to-r from-transparent via-teal-300/25 to-transparent" />
          <div className="animate-portal-badge absolute left-1/2 top-1/2 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-gradient-to-br from-[#0F766E] to-[#14B8A6] shadow-[0_18px_45px_rgba(15,118,110,0.45)] ring-4 ring-white/70">
            <svg viewBox="0 0 24 24" className="h-8 w-8 text-white" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path className="animate-portal-check" d="M4 12.5l5 5L20 6.5" /></svg>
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
      <div style={(authMode === 'USER' ? fontAreaScope(userPreferences.fontSettings).style : undefined) as React.CSSProperties} className={`${portalEntering ? 'portal-entering animate-portal-enter' : ''} ${authMode === 'USER' ? fontAreaScope(userPreferences.fontSettings).className : ''} w-full max-w-[1400px] min-h-[92vh] rounded-[28px] md:rounded-[36px] border p-3 sm:p-6 md:p-8 flex flex-col md:flex-row gap-3 md:gap-6 ${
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
