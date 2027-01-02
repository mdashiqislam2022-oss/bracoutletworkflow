import React, { createContext, useContext, useState, useEffect, useMemo, useRef } from 'react';
import {
  UserProfile,
  AdminAccount,
  BRACBankOutlet,
  WorkSubmission,
  AuditLog,
  UserPreferences,
  SubmissionStatus,
  AdminPermission,
  StationMailMessage,
  StationNotification,
  ChequeCardEntry,
  ChequeBookRecord,
  DebitCardRecord,
  ChequeLeafCount,
  LoanAccountRecord,
  LoanStatus,
  PasswordResetRequest,
  PortalGovernanceSettings,
  DenominationAdjustmentRecord,
  AfoTransferRecord,
  CustomerAccountRecord,
  AllAccountRecord,
  DenominationSegregationRecord,
  SegregationTransactionType,
  MotherAmountRecord,
  OutletTransferRecord,
  OutletVaultRecord,
  CashTransferRecord,
  CashTransferType,
  DenominationCounts,
  NoteRecord,
  RuleRecord,
  SupportingRecord,
  SupportingFundingSource,
  SupportingStatus,
  SectionAccessRecord
} from '../types';
import {
  SupabaseService,
  setSupabaseServiceLanguage,
  mapDbToChequeCardEntry,
  mapDbToLoanRecord,
  mapDbToSubmission,
  mapDbToCustomerAccount,
  mapDbToSegregation,
  mapDbToMotherAmount,
  mapDbToOutletTransfer,
  mapDbToOutletVault,
  mapDbToCashTransfer,
  mapDbToNote,
  mapDbToRule,
  mapDbToSupporting,
  mapDbToOutlet,
  mapDbToAllAccount,
  mapDbToSectionAccess
} from '../services/supabaseService';
import { isSectionEnabled, firstEnabledSection } from '../utils/sectionAccess';
import { defaultUserPreferences, loadUserPreferences, saveUserPreferences, officeEndMinutes } from '../lib/userPreferences';
import { playNotificationSound } from '../lib/courierAlerts';
import { supabase } from '../lib/supabase';
import { generateRandomPin, isValidPin } from '../utils/pin';
import confetti from 'canvas-confetti';

export interface ToastData {
  message: string;
  text?: string;
  type: 'success' | 'error' | 'info';
}

export interface AppContextType {
  currentUser: UserProfile | null;

  isCloudDataLoaded: boolean;
  currentAdmin: AdminAccount | null;
  authMode: 'NONE' | 'USER' | 'ADMIN';
  outlets: BRACBankOutlet[];
  users: UserProfile[];
  admins: AdminAccount[];
  submissions: WorkSubmission[];
  userSubmissions: WorkSubmission[];
  auditLogs: AuditLog[];
  userPreferences: UserPreferences;
  activeNavTab: string;
  setActiveNavTab: (tab: string) => void;
  sectionAccess: SectionAccessRecord[];
  isSectionEnabledForMe: (sectionId: string) => boolean;
  setSectionAccess: (userId: string | null, sectionId: string, enabled: boolean) => Promise<boolean>;
  resetSectionAccess: (userId: string | null, sectionId: string | null) => Promise<boolean>;
  isSidebarOpen: boolean;
  setIsSidebarOpen: (open: boolean) => void;
  
  // Cheque & Debit Card Registry
  chequeCardEntries: ChequeCardEntry[];
  addChequeBookEntry: (data: {
    accountTitle: string;
    accountNumber: string;
    mobileNumber: string;
    receivedDate: string;
    leafCount: ChequeLeafCount;
    startCchNumber: string;
    endCchNumber: string;
    notes?: string;
  }) => ChequeBookRecord;
  addDebitCardEntry: (data: {
    cardName: string;
    accountNumber: string;
    mobileNumber: string;
    receivedDate: string;
    cardType?: string;
    notes?: string;
  }) => DebitCardRecord;
  updateChequeCardEntry: (entry: ChequeCardEntry) => void;
  updateChequeCardStatus: (
    id: string,
    status: 'RECEIVED' | 'DELIVERED_TO_CUSTOMER' | 'RETURNED' | 'DESTROYED_EXPIRED',
    deliveryDate?: string,
    notes?: string,
        destructionData?: { destroyedAt?: string; destructionReason?: string },
    extraFields?: Record<string, any>
  ) => void;
  deleteChequeCardEntry: (id: string) => void;
  restoreChequeCardEntry: (entry: ChequeCardEntry) => void;

  // Loan Account Registry
  loanRecords: LoanAccountRecord[];
  loanAccounts?: LoanAccountRecord[];
  addLoanRecord: (data: {
    accountTitle: string;
    customerName: string;
    mobileNumber: string;
    loanAccountNumber: string;
    loanAmount: number;
    monthlyInstallment: number;
    disbursementDate: string;
    interestRate: number;
    loanTenureYears: number;
    loanStatus?: LoanStatus;
    notes?: string;
  }) => LoanAccountRecord;
    updateLoanRecord: (record: LoanAccountRecord) => void;
  deleteLoanRecord: (id: string) => void;

    // Denomination Segregation Module
    customerAccounts: CustomerAccountRecord[];
  allAccounts: AllAccountRecord[];

   addOutletAccount: (data: {
    accountTitle: string;
    accountNumber: string;
    mobileNumber: string;
    accountType: string;
    accountHolderName: string;
    presentAddress: string;
    permanentAddress: string;
        sameAddress: boolean;
    openingDate: string;
    signatureDataUrl?: string;
  }) => void;

    // Update an existing Retail Account
  updateOutletAccount: (
    accountId: string,
    data: {
      accountTitle: string;
      accountNumber: string;
      mobileNumber: string;
      accountType: string;
      accountHolderName: string;
      presentAddress: string;
      permanentAddress: string;
      sameAddress: boolean;
      openingDate: string;
      signatureDataUrl?: string;
    }
  ) => Promise<boolean>;
  segregationRecords: DenominationSegregationRecord[];
  addCustomerAccount: (data: {
    accountNumber: string;
    accountTitle: string;
    mobileNumber: string;
    accountCategory: 'SAVINGS' | 'CURRENT';
  }) => CustomerAccountRecord;
  addSegregationRecord: (data: {
    transactionType: SegregationTransactionType;
    denominations: {
      note1: number; note2: number; note5: number; note10: number; note20: number;
      note50: number; note100: number; note200: number; note500: number; note1000: number;
    };
    totalReceivedAmount: number;
    chargeApplied: boolean;
    chargeAmount: number;
    returnAmount: number;
    actualAmount: number;
    linkedAccountSource: 'LOAN_ACCOUNT' | 'CHEQUE_CARD' | 'CUSTOMER_ACCOUNT';
    linkedAccountId: string;
    accountNumber: string;
       accountTitle: string;
    customerName: string;
    mobileNumber: string;
        notes?: string;
    crossOutletId?: string;
    crossOutletDirection?: 'HERE' | 'THERE';
    changeReceivedDenominations?: {
      note1: number; note2: number; note5: number; note10: number; note20: number;
      note50: number; note100: number; note200: number; note500: number; note1000: number;
    };
  }) => DenominationSegregationRecord;
    updateSegregationNote: (id: string, note: string) => void;

  // Total Cash Analysis Module
  motherAmounts: MotherAmountRecord[];
  outletTransfers: OutletTransferRecord[];
  outletVaults: OutletVaultRecord[];
  addMotherAmount: (data: { outletId: string; amount: number; note?: string }) => MotherAmountRecord;
  addOutletTransfer: (data: { outletId: string; amount: number; note?: string }) => OutletTransferRecord;
   addOutletVault: (data: { outletId: string; amount: number; note?: string }) => OutletVaultRecord;
  denominationAdjustments: DenominationAdjustmentRecord[];
  addDenominationAdjustment: (data: { outletId: string; denomKey: string; denomValue: number; newCount: number }) => DenominationAdjustmentRecord;
  
  // Note & Rule Module
  notes: NoteRecord[];
  rules: RuleRecord[];
    addNote: (data: { title: string; contentHtml: string; noteDate: string }) => NoteRecord;
  updateNote: (id: string, data: { title: string; contentHtml: string; noteDate: string }) => void;
  deleteNote: (id: string) => void;
    addRule: (data: { title: string; sector: string; contentHtml: string; ruleDate: string; outletIds: string[] }) => RuleRecord;
  updateRuleOutlets: (ruleId: string, outletIds: string[]) => void;
  deleteRule: (id: string) => void;
    cashTransfers: CashTransferRecord[];
      addCashTransfer: (data: { outletId: string; transferType: CashTransferType; amount: number; chargeAmount?: number; denominations?: DenominationCounts; note?: string; destinationOutletId?: string }) => CashTransferRecord;
         updateCashTransferNote: (id: string, note: string) => void;

  // Supporting Module
  supportingRecords: SupportingRecord[];
  addSupportingRecord: (data: {
    fundingSource: SupportingFundingSource;
    denominations?: DenominationCounts;
    amount: number;
    recipientName: string;
    mobileNumber?: string;
    smeOfficerName?: string;
    accountNumber?: string;
    accountTitle?: string;
    purpose: string;
    supportingDate: string;
    outletId: string;
    notes?: string;
  }) => SupportingRecord;
  markSupportingRecovered: (
    id: string,
    data: {
      recoveredFundingSource: SupportingFundingSource;
      recoveredDenominations?: DenominationCounts;
      recoveredAmount?: number;
    }
  ) => void;

  // Add/Edit Entry Modal controls
  isAddEntryModalOpen: boolean;
  setIsAddEntryModalOpen: (open: boolean) => void;
  initialAddEntryType: 'CHOICE' | 'CHEQUE' | 'CARD';
  editingChequeCardEntry: ChequeCardEntry | null;
  openAddEntryModal: (type?: 'CHOICE' | 'CHEQUE' | 'CARD') => void;
  openEditEntryModal: (entry: ChequeCardEntry) => void;
  closeAddEntryModal: () => void;

  // Mail & Messages
  mailMessages: StationMailMessage[];
  unreadMailCount: number;
  sendMailMessage: (msg: {
    recipientUserId?: string;
    recipientOutletId?: string;
    subject: string;
    content: string;
    priority?: 'NORMAL' | 'IMPORTANT' | 'URGENT';
    category?: 'CIRCULAR' | 'OPERATION_UPDATE' | 'AUDIT_NOTICE' | 'DIRECT_MEMO';
  }) => void;
  sendStationMail?: (msg: {
    recipientUserId?: string;
    recipientOutletId?: string;
    subject: string;
    content: string;
    priority?: 'NORMAL' | 'IMPORTANT' | 'URGENT';
    category?: 'CIRCULAR' | 'OPERATION_UPDATE' | 'AUDIT_NOTICE' | 'DIRECT_MEMO';
  }) => void;
  markMailAsRead: (id: string) => void;
  markAllMailAsRead: () => void;
  deleteMailMessage: (id: string) => void;

  // Notifications
  notifications: StationNotification[];
  unreadNotificationsCount: number;
  sendNotificationNote: (note: {
    title: string;
    message: string;
    type?: 'ADMIN_NOTE' | 'APPROVAL' | 'SYNC' | 'ALERT' | 'INFO';
    priority?: 'LOW' | 'MEDIUM' | 'HIGH';
    targetUserId?: string;
    targetOutletId?: string;
    targetAudience?: 'ADMIN_ONLY' | 'USER_ONLY' | 'ALL';
    linkTab?: string;
  }) => void;
  markNotificationAsRead: (id: string) => void;
  markAllNotificationsAsRead: () => void;
  clearNotifications: () => void;
  
  // Password Reset Requests (Admin & User)
  passwordResetRequests: PasswordResetRequest[];
  requestPasswordResetFromAdmin: (data: {
    fullName: string;
    emailOrPhone: string;
    outletId?: string;
    outletName?: string;
    outletCode?: string;
    userNote?: string;
  }) => Promise<{ success: boolean; requestId: string; message: string }>;
  resolvePasswordResetRequest: (
    requestId: string,
    updates: {
      username?: string;
      password: string;
      avatarUrl?: string;
      adminNote?: string;
    }
  ) => { success: boolean; message: string; generatedPin?: string };
  rejectPasswordResetRequest: (requestId: string, adminNote?: string) => { success: boolean; message: string };
  cancelPasswordResetRequest: (requestId: string, adminNote?: string) => { success: boolean; message: string };
  reopenPasswordResetRequest: (requestId: string) => { success: boolean; message: string; request?: PasswordResetRequest };
  adminUpdateUserProfile: (userId: string, updates: Partial<UserProfile>) => { success: boolean; message: string };

  // Governance & Admin Profile Management
  governanceSettings: PortalGovernanceSettings;
  updateGovernanceSettings: (updates: Partial<PortalGovernanceSettings>) => void;
  updateAdminProfileAndCredentials: (updates: {
    username?: string;
    password?: string;
    fullName?: string;
    email?: string;
    phone?: string;
    avatarUrl?: string;
  }) => { success: boolean; message?: string };

  // Auth methods & Aliases
    loginUserWithCredentials: (usernameOrEmail: string, password?: string) => Promise<{ success: boolean; needsSignup?: boolean; message?: string }>;
  loginUser: (usernameOrEmail: string, password?: string) => Promise<{ success: boolean; needsSignup?: boolean; message?: string }>;
  loginUserByEmail: (email: string) => Promise<{ success: boolean; needsSignup?: boolean; message?: string }>;
  loginWithGoogle: (email: string) => Promise<{ success: boolean; needsSignup?: boolean; message?: string }>;
    signUpUser: (data: { email: string; fullName: string; phone: string; outletId?: string; outletName?: string; outletCode?: string; district?: string; username?: string; password?: string; avatarUrl?: string; autoLogin?: boolean }) => Promise<{ success: boolean; message?: string; user?: UserProfile }>;
  signupWithGoogle: (data: { email: string; fullName: string; phone: string; outletId?: string; outletName?: string; outletCode?: string; username?: string; password?: string; avatarUrl?: string; autoLogin?: boolean }) => Promise<{ success: boolean; message?: string; user?: UserProfile }>;
  // Routes the unified login form: 'admin' identifiers try the admin
  // login first. Backed by the resolve_login RPC (no local admins list
  // is loaded before login anymore).
  resolveLoginIdentifier: (identifier: string) => Promise<{ kind: 'admin' | 'user' | null; auth_email?: string | null; username?: string | null; status?: string | null; locked_until?: string | null } | null>;
    loginAdminByPin: (username?: string, pin?: string) => Promise<{ success: boolean; message?: string }>;
  loginAdminWithPin: (username?: string, pin?: string) => Promise<{ success: boolean; message?: string }>;
  logout: () => void;
  isLoggingOut: boolean;
  loggingOutName: string;
  
  // User operations
  updateCurrentUserProfile: (updates: Partial<UserProfile>, options?: { toastMessage?: string }) => void;
  // User sets their own new PIN (hashed via set_user_pin RPC; clears must_change_pin)
  changeCurrentUserPin: (newPin: string) => Promise<{ success: boolean; message?: string }>;
  createNewSubmission: (submissionData: any) => WorkSubmission;
  submitWorkData: (submissionData: any) => WorkSubmission;
  updateSubmissionStatus: (id: string, status: SubmissionStatus, notes?: string) => void;
  updateUserPreferences: (updates: Partial<UserPreferences>) => void;
  
  // Admin operations
  deletedOutlets: BRACBankOutlet[];
  updateAdminProfile: (updates: Partial<AdminAccount>) => void;
  updateUserStatus: (userId: string, status: 'ACTIVE' | 'SUSPENDED') => void;
  updateUserOutletAssignment: (userId: string, outletId: string) => void;
  transferAfoToOutlet: (
    userId: string,
    targetOutletId: string,
    options?: { revokePreviousOutletAccess?: boolean; adminNote?: string }
  ) => { success: boolean; message: string };
     delegateAdminAccess: (data: { email: string; fullName: string; username: string; pin: string; permissions: AdminPermission[]; assignedOutletIds?: string[] }) => Promise<{ success: boolean; message?: string }>;
  revokeAdminDelegation: (adminId: string) => void;
  addOutlet: (outlet: Omit<BRACBankOutlet, 'id'>) => void;
  addNewOutlet: (outlet: Omit<BRACBankOutlet, 'id'>) => void;
  updateOutlet: (outletId: string, updates: Partial<BRACBankOutlet>) => { success: boolean; message: string };
  deleteOutlet: (outletId: string, purgeData?: boolean) => void;
  suspendOutlet: (outletId: string, reason?: string) => void;
  reactivateOutlet: (outletId: string) => void;
  restoreDeletedOutlet: (outletId: string) => void;
  permanentlyPurgeDeletedOutlet: (outletId: string) => void;
  toggleOutletStatus: (outletId: string) => void;
  adminCreateAFO: (data: {
    fullName: string;
    email: string;
    phone: string;
    outletId: string;
    username?: string;
    password?: string;
    designation?: string;
    employeeId?: string;
    avatarUrl?: string;
    bloodGroup?: string;
    emergencyContact?: string;
    bio?: string;
  }) => { success: boolean; message: string; user?: UserProfile; generatedPin?: string };
  deleteUser: (userId: string) => void;

  // Cross-Navigation between AFO and Outlets
  selectedOutletIdForNav: string | null;
  setSelectedOutletIdForNav: (id: string | null) => void;
  selectedUserIdForNav: string | null;
  setSelectedUserIdForNav: (id: string | null) => void;
  selectedAfoForTransfer: string | null;
  setSelectedAfoForTransfer: (id: string | null) => void;
  afoTransfers: AfoTransferRecord[];
  afoTransferResetTrigger: number;
  triggerAfoTransferReset: () => void;
  outletSubView: 'LIST' | 'DETAILS' | 'EDIT';
  setOutletSubView: (view: 'LIST' | 'DETAILS' | 'EDIT') => void;
  afoSubView: 'LIST' | 'DETAILS' | 'EDIT';
  setAfoSubView: (view: 'LIST' | 'DETAILS' | 'EDIT') => void;
  navigateToOutlet: (outletId: string, view?: 'DETAILS' | 'EDIT') => void;
  navigateToAfo: (userId: string, view?: 'DETAILS' | 'EDIT') => void;
  navigateToTransfer: (userId?: string) => void;
  refreshLiveMetrics: () => void;
  
  // Utils
  addAuditEntry: (action: string, details: string, outletName?: string) => void;
  resetAllDemoData: () => void;
  resetDemoData: () => void;
  toastMessage: ToastData | null;
  setToast: (msg: ToastData | { text: string; type: 'success' | 'error' | 'info' } | null) => void;
  showToast: (msg: string | ToastData | { text: string; type: 'success' | 'error' | 'info' } | null, type?: 'success' | 'error' | 'info') => void;
  addToast: (msg: string | ToastData | { text: string; type: 'success' | 'error' | 'info' } | null, type?: 'success' | 'error' | 'info') => void;
  clearToast: () => void;
}

const defaultGovernanceSettings: PortalGovernanceSettings = {
  allowSelfRegistration: true,
  requirePinAuth: true,
  allowOfficerProfileEdit: true,
  requireOutletOnSignup: true,
  systemBroadcastNotice: 'Welcome to BRAC Bank Field Officer Central Workflow System.',
   systemBroadcastType: 'INFO',
  enableBroadcastBanner: true,
  allowDenominationManualEdit: false,
};

const defaultPreferences: UserPreferences = defaultUserPreferences;

// Global unique id counter
let globalIdSequence = 0;
const createUniqueId = (prefix: string) => {
  globalIdSequence += 1;
  const time = Date.now().toString(36).toUpperCase();
  const rand = Math.random().toString(36).substring(2, 7).toUpperCase();
  return `${prefix}-${time}-${globalIdSequence}-${rand}`;
};

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Master Cloud State (Clean Slate - Supabase Exclusive Cloud Persistence)
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [admins, setAdmins] = useState<AdminAccount[]>([]);
  const [outlets, setOutlets] = useState<BRACBankOutlet[]>([]);
  const [deletedOutlets, setDeletedOutlets] = useState<BRACBankOutlet[]>([]);
  const [submissions, setSubmissions] = useState<WorkSubmission[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [userPreferences, setUserPreferences] = useState<UserPreferences>(() => loadUserPreferences());
  // Bangla localization for strings produced here (toasts, returned messages,
  // notifications, mail, audit details). English branch is the original text.
  const isBn = userPreferences.language === 'bn';
  const L = (en: string, bn: string): string => (isBn ? bn : en);
  const bnStatusLabel = (status: string): string =>
    ({
      ACTIVE: 'সক্রিয়',
      SUSPENDED: 'স্থগিত',
      INACTIVE: 'নিষ্ক্রিয়',
      PENDING: 'অপেক্ষমাণ',
      RECEIVED_AT_OUTLET: 'আউটলেটে গৃহীত',
      VERIFIED_AND_APPROVED: 'যাচাই ও অনুমোদিত',
      DELIVERED_TO_CUSTOMER: 'গ্রাহককে হস্তান্তরিত',
      IN_TRANSIT_TO_HUB: 'হাবে পাঠানোর পথে',
      REJECTED_ACTION_REQUIRED: 'প্রত্যাখ্যাত — পদক্ষেপ প্রয়োজন',
      RECEIVED: 'গৃহীত',
      RETURNED: 'ফেরত দেওয়া হয়েছে',
      DESTROYED_EXPIRED: 'মেয়াদোত্তীর্ণ — নষ্ট করা হয়েছে',
      RESOLVED: 'সমাধান হয়েছে',
      REJECTED: 'প্রত্যাখ্যাত',
      CANCELLED: 'বাতিল',
      RECOVERED: 'উদ্ধার হয়েছে'
    } as Record<string, string>)[status] || status;
  useEffect(() => {
    setSupabaseServiceLanguage(userPreferences.language);
  }, [userPreferences.language]);
  // Apply persisted theme / animation preference to the document.
  useEffect(() => {
    document.documentElement.classList.toggle('dark', userPreferences.theme === 'dark');
    document.documentElement.classList.toggle('glass', userPreferences.theme === 'glass');
    document.documentElement.classList.toggle('wooden', userPreferences.theme === 'wooden');
    document.documentElement.classList.toggle('no-animations', userPreferences.animationsEnabled === false);
  }, [userPreferences.theme, userPreferences.animationsEnabled]);
  const [mailMessages, setMailMessages] = useState<StationMailMessage[]>([]);
  const [notifications, setNotifications] = useState<StationNotification[]>([]);
  const [chequeCardEntries, setChequeCardEntries] = useState<ChequeCardEntry[]>([]);
  const [loanRecords, setLoanRecords] = useState<LoanAccountRecord[]>([]);
  const [customerAccounts, setCustomerAccounts] = useState<CustomerAccountRecord[]>([]);
  const [allAccounts, setAllAccounts] = useState<AllAccountRecord[]>([]);
  const [segregationRecords, setSegregationRecords] = useState<DenominationSegregationRecord[]>([]);
  const [supportingRecords, setSupportingRecords] = useState<SupportingRecord[]>([]);
  const [motherAmounts, setMotherAmounts] = useState<MotherAmountRecord[]>([]);
  const [outletTransfers, setOutletTransfers] = useState<OutletTransferRecord[]>([]);
  const [outletVaults, setOutletVaults] = useState<OutletVaultRecord[]>([]);
  const [cashTransfers, setCashTransfers] = useState<CashTransferRecord[]>([]);
  const [notes, setNotes] = useState<NoteRecord[]>([]);
  const [rules, setRules] = useState<RuleRecord[]>([]);
  const [passwordResetRequests, setPasswordResetRequests] = useState<PasswordResetRequest[]>([]);
  const [governanceSettings, setGovernanceSettings] = useState<PortalGovernanceSettings>(defaultGovernanceSettings);
  const [denominationAdjustments, setDenominationAdjustments] = useState<DenominationAdjustmentRecord[]>([]);
  const [afoTransfers, setAfoTransfers] = useState<AfoTransferRecord[]>([]);
  const [sectionAccess, setSectionAccessState] = useState<SectionAccessRecord[]>([]);

  // Current session
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  
  const [isCloudDataLoaded, setIsCloudDataLoaded] = useState<boolean>(!SupabaseService.isAvailable());
  const [currentAdmin, setCurrentAdmin] = useState<AdminAccount | null>(null);
  const [authMode, setAuthMode] = useState<'NONE' | 'USER' | 'ADMIN'>('NONE');
  
  // Navigation & UI
  const [activeNavTab, setActiveNavTab] = useState<string>('dashboard');
  const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(() => loadUserPreferences().sidebarDefault !== 'collapsed');
  const logoutRef = useRef<(() => Promise<void>) | null>(null);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [loggingOutName, setLoggingOutName] = useState('');
  const isLoggingOutRef = useRef(false);
  const [toastMessage, setToastMessage] = useState<ToastData | null>(null);

  // Cross-Navigation & Sub-views between AFO, Outlets, and Transfers
  const [selectedOutletIdForNav, setSelectedOutletIdForNav] = useState<string | null>(null);
  const [selectedUserIdForNav, setSelectedUserIdForNav] = useState<string | null>(null);
  const [selectedAfoForTransfer, setSelectedAfoForTransfer] = useState<string | null>(null);
  const [outletSubView, setOutletSubView] = useState<'LIST' | 'DETAILS' | 'EDIT'>('LIST');
  const [afoSubView, setAfoSubView] = useState<'LIST' | 'DETAILS' | 'EDIT'>('LIST');

  const [afoTransferResetTrigger, setAfoTransferResetTrigger] = useState<number>(0);

  const triggerAfoTransferReset = () => {
    setSelectedAfoForTransfer(null);
    setAfoTransferResetTrigger((prev) => prev + 1);
  };

    const refreshLiveMetrics = () => {
    // Re-fetch fresh live data from Supabase
    if (SupabaseService.isAvailable()) {
      SupabaseService.fetchAllData().then((cloudData) => {
        if (cloudData) {
          if (cloudData.outlets) setOutlets(cloudData.outlets);
          if (cloudData.users) setUsers(cloudData.users);
          if (cloudData.admins) setAdmins(cloudData.admins);
          if (cloudData.submissions) setSubmissions(cloudData.submissions);
          if (cloudData.chequeCardEntries) setChequeCardEntries(cloudData.chequeCardEntries);
          if (cloudData.loanRecords) setLoanRecords(cloudData.loanRecords);
          if (cloudData.mailMessages) setMailMessages(cloudData.mailMessages);
          if (cloudData.notifications) setNotifications(cloudData.notifications);
          if (cloudData.passwordResetRequests) setPasswordResetRequests(cloudData.passwordResetRequests);
          if (cloudData.afoTransfers) setAfoTransfers(cloudData.afoTransfers);
          if (cloudData.auditLogs) setAuditLogs(cloudData.auditLogs);
          if (cloudData.governanceSettings) setGovernanceSettings(cloudData.governanceSettings);
          if (cloudData.denominationAdjustments) setDenominationAdjustments(cloudData.denominationAdjustments);
          if (cloudData.segregationRecords) setSegregationRecords(cloudData.segregationRecords);
                  if (cloudData.motherAmounts) setMotherAmounts(cloudData.motherAmounts);
                    if (cloudData.supportingRecords) setSupportingRecords(cloudData.supportingRecords);
          if (cloudData.outletTransfers && cloudData.outletTransfers.length) setOutletTransfers(cloudData.outletTransfers);
          if (cloudData.outletVaults && cloudData.outletVaults.length) setOutletVaults(cloudData.outletVaults);
          if (cloudData.notes && cloudData.notes.length) setNotes(cloudData.notes);
if (cloudData.rules && cloudData.rules.length) setRules(cloudData.rules);
                    if (cloudData.cashTransfers && cloudData.cashTransfers.length) setCashTransfers(cloudData.cashTransfers);
        }
      }).catch((err) => console.warn('Refresh error:', err));
    }
    showToast({
      message: L('Refreshed!', 'রিফ্রেশ হয়েছে!'),
      type: 'success'
    });
  };

  const navigateToOutlet = (outletId: string, view: 'DETAILS' | 'EDIT' = 'DETAILS') => {
    setSelectedOutletIdForNav(outletId);
    setOutletSubView(view);
    setActiveNavTab('outlets');
  };

  const navigateToAfo = (userId: string, view: 'DETAILS' | 'EDIT' = 'DETAILS') => {
    setSelectedUserIdForNav(userId);
    setAfoSubView(view);
    setActiveNavTab('users');
  };

  const navigateToTransfer = (userId?: string) => {
    if (userId) {
      setSelectedAfoForTransfer(userId);
    } else {
      triggerAfoTransferReset();
    }
    setActiveNavTab('afo_transfer');
  };

  // Add/Edit Entry Modal state
  const [isAddEntryModalOpen, setIsAddEntryModalOpen] = useState<boolean>(false);
  const [initialAddEntryType, setInitialAddEntryType] = useState<'CHOICE' | 'CHEQUE' | 'CARD'>('CHOICE');
  const [editingChequeCardEntry, setEditingChequeCardEntry] = useState<ChequeCardEntry | null>(null);

  const openAddEntryModal = (type: 'CHOICE' | 'CHEQUE' | 'CARD' = 'CHOICE') => {
    setEditingChequeCardEntry(null);
    setInitialAddEntryType(type);
    setIsAddEntryModalOpen(true);
  };

  const openEditEntryModal = (entry: ChequeCardEntry) => {
    setEditingChequeCardEntry(entry);
    setInitialAddEntryType(entry.type);
    setIsAddEntryModalOpen(true);
  };

  const closeAddEntryModal = () => {
    setIsAddEntryModalOpen(false);
    setEditingChequeCardEntry(null);
  };

  // 1. Initial Load: public outlets only. No user/admin/business data
  // is fetched before login (Security Step 3); the full dataset loads
  // after a successful login via fetchAllData() + applyCloudData().
  useEffect(() => {
    let isMounted = true;

    const loadPublicData = async () => {
      if (SupabaseService.isAvailable()) {
        try {
          const publicData = await SupabaseService.fetchPublicData();
          if (publicData?.outlets && isMounted) {
            setOutlets(publicData.outlets);
          }
        } catch (err) {
          console.warn('Supabase initial fetch error:', err);
        } finally {
          if (isMounted) setIsCloudDataLoaded(true);
        }
      }
    };

    loadPublicData();

    return () => {
      isMounted = false;
    };
  }, []);

  // Real-Time Sync from Supabase Cloud Database: subscribed only while
  // logged in, never on the public login screen.
  useEffect(() => {
    if (authMode === 'NONE') return;

    const unsubscribe = SupabaseService.subscribeToChanges({
      onChequeCardChange: (payload) => {
        if (payload.eventType === 'INSERT' && payload.new) {
          const entry = mapDbToChequeCardEntry(payload.new);
          setChequeCardEntries((prev) => [entry, ...prev.filter((e) => e.id !== entry.id)]);
        } else if (payload.eventType === 'UPDATE' && payload.new) {
          const entry = mapDbToChequeCardEntry(payload.new);
          setChequeCardEntries((prev) => prev.map((e) => (e.id === entry.id ? entry : e)));
        } else if (payload.eventType === 'DELETE' && payload.old) {
          setChequeCardEntries((prev) => prev.filter((e) => e.id !== payload.old.id));
        }
      },
      onLoanChange: (payload) => {
        if (payload.eventType === 'INSERT' && payload.new) {
          const record = mapDbToLoanRecord(payload.new);
          setLoanRecords((prev) => [record, ...prev.filter((r) => r.id !== record.id)]);
        } else if (payload.eventType === 'UPDATE' && payload.new) {
          const record = mapDbToLoanRecord(payload.new);
          setLoanRecords((prev) => prev.map((r) => (r.id === record.id ? record : r)));
        } else if (payload.eventType === 'DELETE' && payload.old) {
          setLoanRecords((prev) => prev.filter((r) => r.id !== payload.old.id));
        }
      },
                 onAllAccountChange: async (payload) => {
        if (payload.eventType === 'INSERT' && payload.new) {
          const account = mapDbToAllAccount(payload.new);

          if (account.signaturePath) {
            const signatureUrl =
              await SupabaseService.getAccountSignatureUrl(
                account.signaturePath
              );
            account.signatureDataUrl = signatureUrl || undefined;
          }

          setAllAccounts((prev) => [
            account,
            ...prev.filter((a) => a.id !== account.id)
          ]);
        } else if (payload.eventType === 'UPDATE' && payload.new) {
          const account = mapDbToAllAccount(payload.new);

          if (account.signaturePath) {
            const signatureUrl =
              await SupabaseService.getAccountSignatureUrl(
                account.signaturePath
              );
            account.signatureDataUrl = signatureUrl || undefined;
          }

          setAllAccounts((prev) =>
            prev.map((a) => (a.id === account.id ? account : a))
          );
        } else if (payload.eventType === 'DELETE' && payload.old) {
          setAllAccounts((prev) =>
            prev.filter((a) => a.id !== payload.old.id)
          );
        }
      },
            onSubmissionChange: (payload) => {
        if (payload.eventType === 'INSERT' && payload.new) {
          const sub = mapDbToSubmission(payload.new);
          setSubmissions((prev) => [sub, ...prev.filter((s) => s.id !== sub.id)]);
        } else if (payload.eventType === 'UPDATE' && payload.new) {
          const sub = mapDbToSubmission(payload.new);
          setSubmissions((prev) => prev.map((s) => (s.id === sub.id ? sub : s)));
        } else if (payload.eventType === 'DELETE' && payload.old) {
          setSubmissions((prev) => prev.filter((s) => s.id !== payload.old.id));
        }
      },
            onOutletChange: (payload) => {
        if (payload.eventType === 'INSERT' && payload.new) {
          const outlet = mapDbToOutlet(payload.new);
          setOutlets((prev) => [
            ...prev.filter((o) => o.id !== outlet.id),
            outlet
          ]);
        } else if (payload.eventType === 'UPDATE' && payload.new) {
          const outlet = mapDbToOutlet(payload.new);
          setOutlets((prev) =>
            prev.map((o) => (o.id === outlet.id ? outlet : o))
          );
        } else if (payload.eventType === 'DELETE' && payload.old) {
          setOutlets((prev) =>
            prev.filter((o) => o.id !== payload.old.id)
          );
        }
      },
            onUserChange: (payload) => {
        if (payload.eventType === 'INSERT' && payload.new) {
          const u = payload.new;
          const mappedUser = {
            id: u.id,
            email: u.email,
            username: u.username,
            // PINs are hashed server-side; never keep one in client state
            password: '',
            mustChangePin: !!u.must_change_pin,
            fullName: u.full_name,
            phone: u.phone,
            avatarUrl: u.avatar_url,
            outletId: u.outlet_id,
            outletName: u.outlet_name,
            outletCode: u.outlet_code,
            outletLocation: u.outlet_location,
            employeeId: u.employee_id,
            designation: u.designation,
            yearsOfService: Number(u.years_of_service || 0),
            bio: u.bio,
            bloodGroup: u.blood_group,
            birthday: u.date_of_birth || undefined,
            joiningDate: u.joining_date || undefined,
            personalLeaves: Array.isArray(u.personal_leaves) ? u.personal_leaves : [],
            emergencyContact: u.emergency_contact,
            supervisorName: u.supervisor_name,
            role: u.role || 'USER',
            status: u.status || 'ACTIVE',
            needsResetLoginNotice: u.needs_reset_login_notice || false,
            createdAt: u.created_at,
            lastLoginAt: u.last_login_at,
                        isOnline: u.is_online || false,
            lastSeenAt: u.last_seen_at
          };
          setUsers((prev) => [mappedUser, ...prev.filter((x) => x.id !== mappedUser.id)]);
                } else if (payload.eventType === 'UPDATE' && payload.new) {
          const u = payload.new;
          setUsers((prev) =>
            prev.map((x) =>
              x.id === u.id
                                ? {
                    ...x,
                                                      username: u.username,
                    password: '',
                    mustChangePin: !!u.must_change_pin,
                    fullName: u.full_name,
                    phone: u.phone,
                    avatarUrl: u.avatar_url,
                    outletId: u.outlet_id,
                    outletName: u.outlet_name,
                    outletCode: u.outlet_code,
                    outletLocation: u.outlet_location,
                    employeeId: u.employee_id,
                    designation: u.designation,
                    birthday: u.date_of_birth || undefined,
                    joiningDate: u.joining_date || undefined,
                    personalLeaves: Array.isArray(u.personal_leaves) ? u.personal_leaves : x.personalLeaves,
                    supervisorName: u.supervisor_name,
                    role: u.role || 'USER',
                    status: u.status,
                    needsResetLoginNotice: u.needs_reset_login_notice || false,
                    isOnline: u.is_online || false,
                    lastSeenAt: u.last_seen_at,
                    lastLoginAt: u.last_login_at
                  }
                : x
            )
          );
        }
      },
      onNotificationChange: (payload) => {
        if (payload.eventType === 'INSERT' && payload.new) {
          const n = payload.new;
          const notif = {
            id: n.id,
            title: n.title || '',
            message: n.message || '',
            type: n.type || 'INFO',
            priority: n.priority || 'MEDIUM',
            targetUserId: n.target_user_id || 'ALL',
            targetOutletId: n.target_outlet_id || 'ALL',
            targetAudience: n.target_audience || 'ALL',
            linkTab: n.link_tab || 'dashboard',
            isRead: n.is_read || false,
            timestamp: n.created_at || new Date().toISOString()
          };
          setNotifications((prev) => [notif, ...prev.filter((x) => x.id !== notif.id)]);
        } else if (payload.eventType === 'UPDATE' && payload.new) {
          const n = payload.new;
          setNotifications((prev) =>
            prev.map((x) => (x.id === n.id ? { ...x, isRead: n.is_read || false } : x))
          );
        }
      },
      onSectionAccessChange: (payload) => {
        if ((payload.eventType === 'INSERT' || payload.eventType === 'UPDATE') && payload.new) {
          const rec = mapDbToSectionAccess(payload.new);
          setSectionAccessState((prev) => [...prev.filter((r) => r.id !== rec.id), rec]);
        } else if (payload.eventType === 'DELETE' && payload.old) {
          setSectionAccessState((prev) => prev.filter((r) => r.id !== payload.old.id));
        }
      },
      onResetRequestChange: (payload) => {
        if (payload.eventType === 'INSERT' && payload.new) {
          const r = payload.new;
          const req = {
            id: r.id,
            userId: r.user_id,
            fullName: r.full_name,
            emailOrPhone: r.email_or_phone,
            outletId: r.outlet_id,
            outletName: r.outlet_name,
            outletCode: r.outlet_code,
            userNote: r.user_note,
            requestedAt: r.requested_at,
            status: r.status,
            resolvedAt: r.resolved_at,
            resolvedBy: r.resolved_by,
            adminNote: r.admin_note
          };
          setPasswordResetRequests((prev) => [req, ...prev.filter((x) => x.id !== req.id)]);
        } else if (payload.eventType === 'UPDATE' && payload.new) {
          const r = payload.new;
          setPasswordResetRequests((prev) =>
            prev.map((x) =>
              x.id === r.id
                ? {
                    ...x,
                    status: r.status,
                    resolvedAt: r.resolved_at,
                    resolvedBy: r.resolved_by,
                    adminNote: r.admin_note
                  }
                : x
            )
          );
        }
      }
    });

    return () => {
      unsubscribe();
    };
  }, [authMode]);
    // Real-time Outlet Sync: Admin AFO ke onno outlet e transfer korle, AFO er nijer active session e shathe shathe update hobe
  useEffect(() => {
    if (!currentUser) return;
    const latest = users.find((u) => u.id === currentUser.id);
    if (!latest) return;

    // Credential Security: Admin username change, or an admin PIN
    // reset (must_change_pin newly set), forces immediate re-login.
    // (PINs are hashed server-side, so there is no password to compare.)
    if (latest.username !== currentUser.username || (latest.mustChangePin && !currentUser.mustChangePin)) {
      showToast({ message: L('Your login credentials were updated by Admin. Please log in again with your new username and password.', 'অ্যাডমিন আপনার লগইন তথ্য আপডেট করেছেন। অনুগ্রহ করে নতুন ইউজারনেম ও পাসওয়ার্ড দিয়ে আবার লগইন করুন।'), type: 'info' });
      try {
  sessionStorage.removeItem('brac_afo_active_user_id');
      sessionStorage.removeItem('brac_panda_welcomed_this_login');
} catch {
  // Ignore sessionStorage errors.
}
      void signOutAuth();
      clearSensitiveData();
      setCurrentUser(null);
      setAuthMode('NONE');
      setActiveNavTab('dashboard');
      return;
    }

    if (
      latest.outletId !== currentUser.outletId ||
      latest.outletName !== currentUser.outletName ||
      latest.outletCode !== currentUser.outletCode ||
      latest.status !== currentUser.status ||
      !!latest.mustChangePin !== !!currentUser.mustChangePin
    ) {
      setCurrentUser(latest);
    }
  }, [users, currentUser]);
    // Section access guard: if admin disables the section the user is
  // currently in (realtime), move them to the first enabled section.
  useEffect(() => {
    if (authMode !== 'USER' || !currentUser) return;
    if (!isSectionEnabled(sectionAccess, currentUser.id, activeNavTab)) {
      const fallback = firstEnabledSection(sectionAccess, currentUser.id);
      if (fallback && fallback !== activeNavTab) {
        setActiveNavTab(fallback);
        showToast({ message: L('This section has been disabled by Admin.', 'এই সেকশনটি অ্যাডমিন বন্ধ করে দিয়েছেন।'), type: 'info' });
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authMode, currentUser?.id, sectionAccess, activeNavTab]);

  const isSectionEnabledForMe = (sectionId: string) =>
    authMode !== 'USER' || !currentUser
      ? true
      : isSectionEnabled(sectionAccess, currentUser.id, sectionId);

  const setSectionAccess = async (userId: string | null, sectionId: string, enabled: boolean): Promise<boolean> => {
    const saved = await SupabaseService.setSectionAccess(userId, sectionId, enabled);
    if (!saved) {
      showToast({ message: L('Could not save section access. Please try again.', 'সেকশন অ্যাক্সেস সেভ করা যায়নি। আবার চেষ্টা করুন।'), type: 'error' });
      return false;
    }
    setSectionAccessState((prev) => [
      ...prev.filter((r) => !(r.sectionId === sectionId && (r.userId || null) === (userId || null))),
      saved
    ]);
    showToast({
      message: enabled
        ? L('Section enabled.', 'সেকশন চালু করা হয়েছে।')
        : L('Section disabled.', 'সেকশন বন্ধ করা হয়েছে।'),
      type: 'success'
    });
    return true;
  };

  const resetSectionAccess = async (userId: string | null, sectionId: string | null): Promise<boolean> => {
    const ok = await SupabaseService.resetSectionAccess(userId, sectionId);
    if (!ok) {
      showToast({ message: L('Could not reset section access. Please try again.', 'সেকশন অ্যাক্সেস রিসেট করা যায়নি। আবার চেষ্টা করুন।'), type: 'error' });
      return false;
    }
    setSectionAccessState((prev) =>
      prev.filter((r) => !((r.userId || null) === (userId || null) && (!sectionId || r.sectionId === sectionId)))
    );
    showToast({ message: L('Section access reset to default.', 'সেকশন অ্যাক্সেস ডিফল্টে ফিরিয়ে দেওয়া হয়েছে।'), type: 'success' });
    return true;
  };

  // Heartbeat: AFO's tab open thakle proti 20 second por "still active" signal pathabe
  useEffect(() => {
    if (authMode !== 'USER' || !currentUser) return;

    if (!isLoggingOutRef.current) SupabaseService.updateHeartbeat(currentUser.id);
    const heartbeatInterval = setInterval(() => {
      // Logout in progress: a heartbeat here would flip is_online back
      // to true after the offline write and block the next login.
      if (!isLoggingOutRef.current) SupabaseService.updateHeartbeat(currentUser.id);
    }, 20000);

    return () => clearInterval(heartbeatInterval);
  }, [authMode, currentUser?.id]);
    // Tab ba browser close hole sathe sathe AFO ke OFFLINE mark kora
  useEffect(() => {
    if (authMode !== 'USER' || !currentUser) return;
    const presenceUserId = currentUser.id;

    const markOfflineNow = () => {
      SupabaseService.setUserOfflineBeacon(presenceUserId);
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible' && !isLoggingOutRef.current) {
        SupabaseService.updateHeartbeat(presenceUserId);
      }
    };

    window.addEventListener('pagehide', markOfflineNow);
    window.addEventListener('beforeunload', markOfflineNow);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.removeEventListener('pagehide', markOfflineNow);
      window.removeEventListener('beforeunload', markOfflineNow);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [authMode, currentUser?.id]);
  
    // Heartbeat: Admin's tab open thakle proti 20 second por "still active" signal pathabe
  useEffect(() => {
    if (authMode !== 'ADMIN' || !currentAdmin) return;

    if (!isLoggingOutRef.current) SupabaseService.updateAdminHeartbeat(currentAdmin.id);
    const adminHeartbeatInterval = setInterval(() => {
      if (!isLoggingOutRef.current) SupabaseService.updateAdminHeartbeat(currentAdmin.id);
    }, 20000);

    return () => clearInterval(adminHeartbeatInterval);
  }, [authMode, currentAdmin?.id]);
    // Tab ba browser close hole sathe sathe Admin ke OFFLINE mark kora
  useEffect(() => {
    if (authMode !== 'ADMIN' || !currentAdmin) return;
    const presenceAdminId = currentAdmin.id;

    const markAdminOfflineNow = () => {
      SupabaseService.setAdminOfflineBeacon(presenceAdminId);
    };

    const handleAdminVisibilityChange = () => {
      if (document.visibilityState === 'visible' && !isLoggingOutRef.current) {
        SupabaseService.updateAdminHeartbeat(presenceAdminId);
      }
    };

    window.addEventListener('pagehide', markAdminOfflineNow);
    window.addEventListener('beforeunload', markAdminOfflineNow);
    document.addEventListener('visibilitychange', handleAdminVisibilityChange);

    return () => {
      window.removeEventListener('pagehide', markAdminOfflineNow);
      window.removeEventListener('beforeunload', markAdminOfflineNow);
      document.removeEventListener('visibilitychange', handleAdminVisibilityChange);
    };
  }, [authMode, currentAdmin?.id]);
  
  // Admin dashboard: প্রতি ১৫ সেকেন্ড পরপর AFO-দের online/offline status নতুন করে আনা (অন্য device-এর আপডেট দেখার জন্য)
  useEffect(() => {
    if (authMode !== 'ADMIN') return;

    const pollAfoPresence = () => {
      if (SupabaseService.isAvailable()) {
        SupabaseService.fetchAllData().then((cloudData) => {
          if (cloudData?.users) setUsers(cloudData.users);
        }).catch(() => {});
      }
    };

    pollAfoPresence();
    const presenceInterval = setInterval(pollAfoPresence, 15000);

    return () => clearInterval(presenceInterval);
  }, [authMode]);

  // Toast auto-clear
  const showToast = (
    msg: string | ToastData | { text: string; type: 'success' | 'error' | 'info' } | null,
    type?: 'success' | 'error' | 'info'
  ) => {
    if (!msg) {
      setToastMessage(null);
      return;
    }
    let message = '';
    let toastType: 'success' | 'error' | 'info' = type || 'info';

    if (typeof msg === 'string') {
      message = msg;
      if (type) toastType = type;
    } else {
      message = 'message' in msg ? msg.message : msg.text || '';
      toastType = msg.type || type || 'info';
    }

    // Preferences: toast popups can be turned off (errors always show).
    if (userPreferences.toastPopups === false && toastType !== 'error') return;
    const formatted: ToastData = {
      message,
      text: message,
      type: toastType
    };
    setToastMessage(formatted);
    setTimeout(() => {
      setToastMessage((current) => (current?.message === message ? null : current));
    }, (userPreferences.toastDurationSeconds || 4) * 1000);
  };

  const clearToast = () => {
    setToastMessage(null);
  };

  const addAuditEntry = (action: string, details: string, outletName?: string) => {
    const actorEmail = currentAdmin?.email || currentUser?.email || 'system@bracbank.com';
    const actorName = currentAdmin?.fullName || currentUser?.fullName || L('System Event', 'সিস্টেম ইভেন্ট');
    const actorRole = currentAdmin ? (currentAdmin.isMainAdmin ? 'ADMIN' : 'DELEGATED_ADMIN') : (currentUser ? 'USER' : 'USER');
    
    const newLog: AuditLog = {
      id: createUniqueId('LOG'),
      actorEmail,
      actorName,
      actorRole,
      action,
      details,
      outletName: outletName || currentUser?.outletName || L('Headquarters Control', 'হেড অফিস নিয়ন্ত্রণ'),
      ipAddress: '103.114.' + Math.floor(Math.random() * 200 + 10) + '.' + Math.floor(Math.random() * 200 + 10),
      timestamp: new Date().toISOString()
    };

    setAuditLogs((prev) => [newLog, ...prev]);
  };

  // Applies a full post-login cloud dataset (fetchAllData result) to
  // local state. Shared by the user and admin login flows; nothing
  // here runs before login anymore.
  const applyCloudData = async (cloudData: any) => {
    if (!cloudData) return;
    if (cloudData.outlets) setOutlets(cloudData.outlets);
    if (cloudData.users) setUsers(cloudData.users);
    if (cloudData.admins) setAdmins(cloudData.admins);
    if (cloudData.submissions) setSubmissions(cloudData.submissions);
    if (cloudData.chequeCardEntries) setChequeCardEntries(cloudData.chequeCardEntries);
    if (cloudData.loanRecords) setLoanRecords(cloudData.loanRecords);
    if (cloudData.customerAccounts) setCustomerAccounts(cloudData.customerAccounts);

    if (cloudData.allAccounts) {
      const accountsWithSignatures = await Promise.all(
        cloudData.allAccounts.map(async (account: any) => {
          if (!account.signaturePath) return account;

          const signatureUrl =
            await SupabaseService.getAccountSignatureUrl(
              account.signaturePath
            );

          return {
            ...account,
            signatureDataUrl: signatureUrl || undefined
          };
        })
      );

      setAllAccounts(accountsWithSignatures);
    }

    if (cloudData.segregationRecords) setSegregationRecords(cloudData.segregationRecords);
    if (cloudData.motherAmounts) setMotherAmounts(cloudData.motherAmounts);
    if (cloudData.supportingRecords) setSupportingRecords(cloudData.supportingRecords);
    if (cloudData.outletTransfers && cloudData.outletTransfers.length) setOutletTransfers(cloudData.outletTransfers);
    if (cloudData.outletVaults && cloudData.outletVaults.length) setOutletVaults(cloudData.outletVaults);
    if (cloudData.notes && cloudData.notes.length) setNotes(cloudData.notes);
    if (cloudData.rules && cloudData.rules.length) setRules(cloudData.rules);
    if (cloudData.cashTransfers && cloudData.cashTransfers.length) setCashTransfers(cloudData.cashTransfers);
    if (cloudData.mailMessages) setMailMessages(cloudData.mailMessages);
    if (cloudData.notifications) setNotifications(cloudData.notifications);
    if (cloudData.passwordResetRequests) setPasswordResetRequests(cloudData.passwordResetRequests);
    if (cloudData.afoTransfers) setAfoTransfers(cloudData.afoTransfers);
    if (cloudData.auditLogs) setAuditLogs(cloudData.auditLogs);
    if (cloudData.governanceSettings) setGovernanceSettings(cloudData.governanceSettings);
    if (cloudData.denominationAdjustments) setDenominationAdjustments(cloudData.denominationAdjustments);
    if (cloudData.sectionAccess) setSectionAccessState(cloudData.sectionAccess);
  };


  // ---- Preferences engines: session timeout, auto refresh, reminders ----
  // Session timeout: log out after the chosen idle minutes (0 = never).
  useEffect(() => {
    const minutes = userPreferences.sessionTimeoutMinutes || 0;
    if (authMode === 'NONE' || minutes <= 0) return;
    let timer = 0;
    const arm = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        showToast({ message: L('Session timed out. Please log in again.', 'সেশন টাইমআউট হয়েছে। অনুগ্রহ করে আবার লগইন করুন।'), type: 'info' });
        void logoutRef.current?.();
      }, minutes * 60000);
    };
    arm();
    const events: Array<keyof WindowEventMap> = ['pointerdown', 'keydown', 'touchstart', 'scroll'];
    events.forEach((e) => window.addEventListener(e, arm, { passive: true }));
    return () => {
      window.clearTimeout(timer);
      events.forEach((e) => window.removeEventListener(e, arm));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authMode, userPreferences.sessionTimeoutMinutes, userPreferences.language]);

  // Auto refresh: silently re-fetch cloud data every chosen minutes.
  useEffect(() => {
    const minutes = userPreferences.autoRefreshMinutes || 0;
    if (authMode === 'NONE' || minutes <= 0 || !SupabaseService.isAvailable()) return;
    const iv = window.setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      SupabaseService.fetchAllData()
        .then((cloudData) => { if (cloudData) void applyCloudData(cloudData); })
        .catch(() => undefined);
    }, minutes * 60000);
    return () => window.clearInterval(iv);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authMode, userPreferences.autoRefreshMinutes]);

  // Time-based reminders (checked every 20s, each fires once per day):
  // prayer (10 min before), work reminder (30 min before office end),
  // daily cutoff at office end, Saturday-evening Sunday courier prep.
  const reminderDataRef = useRef({ chequeCardEntries, currentUser });
  reminderDataRef.current = { chequeCardEntries, currentUser };
  useEffect(() => {
    if (authMode !== 'USER') return;
    const prefs = userPreferences;
    const fired = (key: string) => {
      try {
        const storageKey = `pref-reminder-${key}`;
        if (localStorage.getItem(storageKey)) return true;
        localStorage.setItem(storageKey, '1');
        return false;
      } catch { return false; }
    };
    const check = () => {
      const now = new Date();
      const minutes = now.getHours() * 60 + now.getMinutes();
      const dateKey = `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`;
      const weekday = now.getDay(); // 0 Sun … 5 Fri, 6 Sat
      const officeEnd = officeEndMinutes(prefs);

      if (prefs.prayerNotification !== false) {
        const prayers: Array<[number, string, string]> = [
          [300, 'Fajar', 'ফজর'], [795, weekday === 5 ? 'Jumma' : 'Johor', weekday === 5 ? 'জুমা' : 'যোহর'],
          [975, 'Asar', 'আসর'], [1080, 'Magrib', 'মাগরিব'], [1185, 'Esha', 'এশা'],
        ];
        prayers.forEach(([t, en, bn], i) => {
          if (minutes !== t - 10 || fired(`prayer-${dateKey}-${i}`)) return;
          const title = L(`${en} prayer in 10 minutes`, `১০ মিনিটে ${bn} নামাজের সময়`);
          const message = L(`Time to prepare for ${en} prayer.`, `${bn} নামাজের প্রস্তুতি নেওয়ার সময় হয়েছে।`);
          showToast({ message: `${title} — ${message}`, type: 'info' });
          void playNotificationSound();
          window.dispatchEvent(new CustomEvent('prayer-reminder'));
          const user = reminderDataRef.current.currentUser;
          const notif: StationNotification = {
            id: `PRAYER-${dateKey}-${i}-${user?.id || 'user'}`,
            title, message, type: 'INFO', priority: 'MEDIUM',
            targetUserId: user?.id, targetAudience: 'USER_ONLY',
            isRead: false, timestamp: now.toISOString(), linkTab: 'dashboard',
          };
          setNotifications((prev) => [notif, ...prev.filter((n) => n.id !== notif.id)]);
          SupabaseService.saveNotification(notif);
        });
      }

      const workday = weekday >= 0 && weekday <= 4; // Sun–Thu
      if (workday && prefs.workReminder !== false && minutes === officeEnd - 30 && !fired(`work-${dateKey}`)) {
        const pending = reminderDataRef.current.chequeCardEntries.filter((e) => e.status === 'RECEIVED').length;
        showToast({
          message: pending > 0
            ? L(`Office ends in 30 minutes — ${pending} cheque/card item(s) still pending.`, `অফিস শেষ হতে ৩০ মিনিট বাকি — ${pending}টি চেক/কার্ড এখনো পেন্ডিং।`)
            : L('Office ends in 30 minutes — please finish today\'s pending work.', 'অফিস শেষ হতে ৩০ মিনিট বাকি — আজকের পেন্ডিং কাজ শেষ করুন।'),
          type: 'info',
        });
        void playNotificationSound();
      }
      if (workday && prefs.dailyReminder !== false && minutes === officeEnd && !fired(`cutoff-${dateKey}`)) {
        showToast({ message: L('Office time is over — complete the daily outlet batch.', 'অফিসের সময় শেষ — দৈনিক আউটলেট ব্যাচ শেষ করুন।'), type: 'info' });
        void playNotificationSound();
      }
      if (weekday === 6 && prefs.sundayCourierReminder !== false && minutes === 18 * 60 && !fired(`sunday-courier-${dateKey}`)) {
        showToast({ message: L('Tomorrow is Sunday courier day — please arrange the files tonight.', 'কাল রবিবার কুরিয়ারের দিন — আজ রাতেই ফাইলগুলো গুছিয়ে রাখুন।'), type: 'info' });
        void playNotificationSound();
      }
    };
    check();
    const iv = window.setInterval(check, 20000);
    return () => window.clearInterval(iv);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authMode, userPreferences.prayerNotification, userPreferences.workReminder, userPreferences.dailyReminder, userPreferences.sundayCourierReminder, userPreferences.officeEndTime, userPreferences.language]);

  // Converts a 4-digit PIN into the actual password stored in Supabase Auth (keeps the 4-digit PIN UX unchanged)
  const derivePinPassword = (username: string, pin: string) => `Bank-${username}-${pin}!Key`;

  // Ends the Supabase Auth session (best effort). Used on logout and
  // whenever a login is rejected after Auth sign-in already succeeded
  // (suspended account, another active session, ...).
  const signOutAuth = async () => {
    try {
      await supabase?.auth.signOut();
    } catch {
      // Ignore sign-out errors; local state is cleared regardless.
    }
  };

  // Clears every sensitive in-memory dataset, keeping only the public
  // outlets list the login/signup screens need.
  const clearSensitiveData = () => {
    setUsers([]);
    setAdmins([]);
    setDeletedOutlets([]);
    setSubmissions([]);
    setAuditLogs([]);
    setMailMessages([]);
    setNotifications([]);
    setChequeCardEntries([]);
    setLoanRecords([]);
    setCustomerAccounts([]);
    setAllAccounts([]);
    setSegregationRecords([]);
    setSupportingRecords([]);
    setMotherAmounts([]);
    setOutletTransfers([]);
    setOutletVaults([]);
    setCashTransfers([]);
    setNotes([]);
    setRules([]);
    setPasswordResetRequests([]);
    setGovernanceSettings(defaultGovernanceSettings);
    setDenominationAdjustments([]);
    setAfoTransfers([]);
    setSectionAccessState([]);
  };

  // Routes the unified login form via the resolve_login RPC: only
  // 'admin' identifiers attempt the admin login first.
  const resolveLoginIdentifier = async (identifier: string) => {
    const cleanIdentifier = (identifier || '').trim();
    if (!cleanIdentifier) return null;
    return SupabaseService.resolveLogin(cleanIdentifier);
  };

  // User Credential Login (Username / Gmail and Password)
   const loginUserWithCredentials = async (usernameOrEmail: string, password?: string) => {
     const rawIdentifier = (usernameOrEmail || '').trim(); const cleanIdentifier = rawIdentifier.toLowerCase();
    if (!cleanIdentifier) {
      return { success: false, message: L('Please enter your username or Gmail address.', 'অনুগ্রহ করে আপনার ইউজারনেম বা Gmail ঠিকানা লিখুন।') };
    }

    // A PIN is always required — there is no empty-password login.
    const cleanPassword = (password || '').trim();
    if (!cleanPassword) {
      return { success: false, message: L('Please enter your 4-digit password.', 'অনুগ্রহ করে আপনার ৪-সংখ্যার পাসওয়ার্ড লিখুন।') };
    }

    // Verify the PIN server-side via the provision_user_auth RPC
    // (hash + lockout in the DB; never trust any client-side password
    // field) and provision/update this user's Supabase Auth login.
    // No user data is loaded before this succeeds.
    const provision = await SupabaseService.provisionUserAuth(rawIdentifier, cleanPassword);

    if (!provision || !provision.ok) {
      if (provision?.locked_until && new Date(provision.locked_until).getTime() > Date.now()) {
        const unlockTime = new Date(provision.locked_until).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
        return {
          success: false,
          message: L(`Account locked due to too many failed attempts. Please try again after ${unlockTime}.`, `অনেকবার ভুল চেষ্টার কারণে অ্যাকাউন্টটি লক হয়ে গেছে। অনুগ্রহ করে ${unlockTime}-এর পরে আবার চেষ্টা করুন।`)
        };
      }
      if (provision?.status === 'SUSPENDED' || provision?.code === 'suspended') {
        showToast({ message: L('Access Suspended: Contact Head Office Administrator.', 'অ্যাক্সেস স্থগিত: হেড অফিস অ্যাডমিনিস্ট্রেটরের সাথে যোগাযোগ করুন।'), type: 'error' });
        return { success: false, message: L('Your account has been temporarily suspended by BRAC Bank Operations.', 'BRAC ব্যাংক অপারেশনস আপনার অ্যাকাউন্ট সাময়িকভাবে স্থগিত করেছে।') };
      }
      if (provision?.code === 'not_found' || provision?.code === 'user_not_found' || provision?.code === 'no_user' || provision?.code === 'not_registered') {
        return {
          success: false,
          needsSignup: true,
          message: L('No registered AFO account found with these credentials. Please check or sign up.', 'এই তথ্য দিয়ে কোনো নিবন্ধিত AFO অ্যাকাউন্ট পাওয়া যায়নি। অনুগ্রহ করে যাচাই করুন বা সাইন আপ করুন।')
        };
      }
      return {
        success: false,
        message: L('Incorrect password. Please verify your 4-digit password and try again.', 'ভুল পাসওয়ার্ড। অনুগ্রহ করে আপনার ৪-সংখ্যার পাসওয়ার্ড যাচাই করে আবার চেষ্টা করুন।')
      };
    }

    const provisionedUsername = (provision.username || '').trim().toLowerCase();
    if (!provision.auth_email || !provisionedUsername) {
      return {
        success: false,
        message: L('Incorrect password. Please verify your 4-digit password and try again.', 'ভুল পাসওয়ার্ড। অনুগ্রহ করে আপনার ৪-সংখ্যার পাসওয়ার্ড যাচাই করে আবার চেষ্টা করুন।')
      };
    }

    // Sign in to Supabase Auth with the synthetic auth email and the
    // derived password the RPC just provisioned.
    const authResult = await SupabaseService.signInWithAuth(
      provision.auth_email,
      derivePinPassword(provisionedUsername, cleanPassword)
    );
    if (!authResult.success) {
      return {
        success: false,
        message: L('Incorrect password. Please verify your 4-digit password and try again.', 'ভুল পাসওয়ার্ড। অনুগ্রহ করে আপনার ৪-সংখ্যার পাসওয়ার্ড যাচাই করে আবার চেষ্টা করুন।')
      };
    }

    // Authenticated: load the full dataset, and in parallel clear /
    // check this tab's own stale presence so logout -> login is fast
    // and never blocked by our own leftover online flag.
    const cloudDataPromise = SupabaseService.fetchAllData();
    let preCheckedActive: boolean | null = null;
    if (provision.user_id) {
      let sameTab = false;
      try {
        if (sessionStorage.getItem('brac_afo_active_user_id') === provision.user_id) sameTab = true;
        const loggedOut = JSON.parse(sessionStorage.getItem('brac_afo_logged_out') || 'null');
        if (loggedOut && loggedOut.id === provision.user_id && Date.now() - loggedOut.at < 5 * 60 * 1000) sameTab = true;
      } catch { /* ignore */ }
      if (sameTab) await SupabaseService.setUserOffline(provision.user_id);
      preCheckedActive = (await SupabaseService.checkUserActiveSession(provision.user_id)).isActive;
    }
    const cloudData = await cloudDataPromise;
    if (cloudData) {
      await applyCloudData(cloudData);
    }

    const existingUser = (cloudData?.users || []).find(
      (u: any) =>
        (provision.user_id && u.id === provision.user_id) ||
        (u.username && u.username.toLowerCase() === provisionedUsername) ||
        (u.email && u.email.toLowerCase() === cleanIdentifier)
    );

    if (!existingUser) {
      await signOutAuth();
      clearSensitiveData();
      return {
        success: false,
        needsSignup: true,
        message: L('No registered AFO account found with these credentials. Please check or sign up.', 'এই তথ্য দিয়ে কোনো নিবন্ধিত AFO অ্যাকাউন্ট পাওয়া যায়নি। অনুগ্রহ করে যাচাই করুন বা সাইন আপ করুন।')
      };
    }

    if (existingUser.status === 'SUSPENDED') {
      await signOutAuth();
      clearSensitiveData();
      showToast({ message: L('Access Suspended: Contact Head Office Administrator.', 'অ্যাক্সেস স্থগিত: হেড অফিস অ্যাডমিনিস্ট্রেটরের সাথে যোগাযোগ করুন।'), type: 'error' });
      return { success: false, message: L('Your account has been temporarily suspended by BRAC Bank Operations.', 'BRAC ব্যাংক অপারেশনস আপনার অ্যাকাউন্ট সাময়িকভাবে স্থগিত করেছে।') };
    }

      // Same-tab check (hard refresh, or this tab just logged out):
      // sessionStorage is per-tab, so a match proves the stale online
      // flag is this tab's own — clear it before the single-session
      // check. The PIN was already verified above.
let isSameTabAfterRefresh = false;
try {
  if (sessionStorage.getItem('brac_afo_active_user_id') === existingUser.id) isSameTabAfterRefresh = true;
  const loggedOut = JSON.parse(sessionStorage.getItem('brac_afo_logged_out') || 'null');
  if (loggedOut && loggedOut.id === existingUser.id && Date.now() - loggedOut.at < 5 * 60 * 1000) isSameTabAfterRefresh = true;
} catch {
  // Ignore sessionStorage errors and keep normal login flow.
}

let sessionIsActive = preCheckedActive;
if (sessionIsActive === null) {
  if (isSameTabAfterRefresh) {
    await SupabaseService.setUserOffline(existingUser.id);
  }
  sessionIsActive = (await SupabaseService.checkUserActiveSession(existingUser.id)).isActive;
}

// Real-time Single-Session Check: another browser/tab still active হলে login block
if (sessionIsActive) {
  await signOutAuth();
  clearSensitiveData();
  return {
    success: false,
    message: L(`Already logged in: ${existingUser.fullName}, this AFO account is currently active on another browser/tab. Please log out there first.`, `ইতিমধ্যে লগইন করা আছে: ${existingUser.fullName}, এই AFO অ্যাকাউন্টটি অন্য ব্রাউজার/ট্যাবে সক্রিয় আছে। অনুগ্রহ করে আগে সেখান থেকে লগআউট করুন।`)
  };
}

        const hasPendingResetNotice = !!existingUser.needsResetLoginNotice;

    const updatedUser: UserProfile = {
      ...existingUser,
      needsResetLoginNotice: false,
      lastLoginAt: new Date().toISOString(),
      isOnline: true
    };

    setUsers((prev) => prev.map((u) => (u.id === updatedUser.id ? updatedUser : u)));
    SupabaseService.saveUserProfile(updatedUser);
    setCurrentUser(updatedUser);
    setCurrentAdmin(null);
    setAuthMode('USER');
      
     try {
  // Keep this only for the current browser tab.
  // It survives refresh, but is removed when the tab/browser is closed.
  sessionStorage.setItem('brac_afo_active_user_id', updatedUser.id);
  sessionStorage.removeItem('brac_afo_logged_out');
  if (!isSameTabAfterRefresh) sessionStorage.removeItem('brac_panda_welcomed_this_login');
} catch {
  // Ignore sessionStorage errors.
}
    setActiveNavTab(loadUserPreferences().defaultSection || 'dashboard');
    setIsSidebarOpen(loadUserPreferences().sidebarDefault !== 'collapsed');
    addAuditEntry('USER_LOGIN', L(`AFO ${updatedUser.fullName} logged into ${updatedUser.outletName} (${updatedUser.username || updatedUser.email})`, `AFO ${updatedUser.fullName} ${updatedUser.outletName}-এ লগইন করেছেন (${updatedUser.username || updatedUser.email})`), updatedUser.outletName);

    if (hasPendingResetNotice) {
      // User logged in using admin-reset credentials -> send celebratory welcome notification exclusively to this user!
      sendNotificationNote({
        title: L('🎉 Congratulations! Login Successful', '🎉 অভিনন্দন! লগইন সফল হয়েছে'),
        message: L(`Welcome back, ${updatedUser.fullName}! You have successfully logged in with your updated credentials provided by Central Admin. Your account is now fully active, verified, and secured.`, `আবার স্বাগতম, ${updatedUser.fullName}! সেন্ট্রাল অ্যাডমিনের দেওয়া হালনাগাদ তথ্য দিয়ে আপনি সফলভাবে লগইন করেছেন। আপনার অ্যাকাউন্ট এখন সম্পূর্ণ সক্রিয়, যাচাইকৃত ও সুরক্ষিত।`),
        type: 'APPROVAL',
        priority: 'HIGH',
        targetUserId: updatedUser.id,
        targetAudience: 'USER_ONLY',
        linkTab: 'dashboard'
      });

      try {
        confetti({ particleCount: 90, spread: 70, origin: { y: 0.6 } });
      } catch {
        // safe fallback
      }
      showToast({ message: L(`🎉 Congratulations ${updatedUser.fullName}! Logged in with updated credentials.`, `🎉 অভিনন্দন ${updatedUser.fullName}! হালনাগাদ তথ্য দিয়ে লগইন হয়েছে।`), type: 'success' });
    } else if (loadUserPreferences().welcomeMessage !== false) {
      showToast({ message: L(`Welcome back, ${updatedUser.fullName}! (${updatedUser.outletName})`, `আবার স্বাগতম, ${updatedUser.fullName}! (${updatedUser.outletName})`), type: 'success' });
    }

    return { success: true };
  };

  // User Google / Email Login Alias
  const loginUserByEmail = (email: string) => {
    return loginUserWithCredentials(email);
  };

  // User Sign Up with comprehensive details (Outlet, Name, Mobile, Gmail, Username, Password, OutletCode)
    const signUpUser = async ({
    email,
    fullName,
    phone,
    outletId,
    outletName,
    outletCode,
    district,
    username,
    password,
    avatarUrl,
    autoLogin = false
  }: {
    email: string;
    fullName: string;
    phone: string;
    outletId?: string;
    outletName?: string;
    outletCode?: string;
    district?: string;
    username?: string;
    password?: string;
    avatarUrl?: string;
    autoLogin?: boolean;
  }) => {
    const cleanEmail = (email || '').trim().toLowerCase();
    const cleanUsername = (username || cleanEmail.split('@')[0] || '').trim().toLowerCase();

    if (!cleanEmail || !cleanEmail.includes('@')) {
      return { success: false, message: L('Please enter a valid Gmail / Email address.', 'অনুগ্রহ করে একটি সঠিক Gmail / ইমেইল ঠিকানা লিখুন।') };
    }

    if (!fullName || !fullName.trim()) {
      return { success: false, message: L('Please enter your full name.', 'অনুগ্রহ করে আপনার পুরো নাম লিখুন।') };
    }

    if (!phone || !phone.trim()) {
      return { success: false, message: L('Please enter your mobile phone number.', 'অনুগ্রহ করে আপনার মোবাইল নম্বর লিখুন।') };
    }

    if (!isValidPin(password)) {
      return { success: false, message: L('Please choose a 4-digit PIN for your account.', 'অনুগ্রহ করে আপনার অ্যাকাউন্টের জন্য ৪-সংখ্যার একটি PIN বেছে নিন।') };
    }
    const cleanPin = password.trim();

    // Determine outlet by typed name or ID from the public outlets
    // list. An unmatched typed outlet is created/assigned server-side
    // by the signup_user RPC (no direct outlet insert from the client).
    const typedOutletName = (outletName || '').trim();
    const matchedOutlet = outlets.find((o) => o.id === outletId || (typedOutletName && o.name.toLowerCase() === typedOutletName.toLowerCase()));
    const outlet = matchedOutlet || (!typedOutletName ? outlets[0] : undefined);

    const result = await SupabaseService.signupUserRpc({
      email: cleanEmail,
      full_name: fullName.trim(),
      fullName: fullName.trim(),
      phone: phone.trim(),
      username: cleanUsername,
      pin: cleanPin,
      password: cleanPin,
      outlet_id: outlet?.id || outletId || null,
      outletId: outlet?.id || outletId || null,
      outlet_name: typedOutletName || outlet?.name || null,
      outletName: typedOutletName || outlet?.name || null,
      outlet_code: outletCode || outlet?.code || null,
      outletCode: outletCode || outlet?.code || null,
      district: district || null,
      avatar_url: avatarUrl || null,
      avatarUrl: avatarUrl || null
    });

    if (!result || !result.ok) {
      if (result?.code === 'email_exists') {
        return { success: false, message: L('An account with this email address already exists. Please login.', 'এই ইমেইল ঠিকানা দিয়ে ইতিমধ্যে একটি অ্যাকাউন্ট আছে। অনুগ্রহ করে লগইন করুন।') };
      }
      if (result?.code === 'username_taken') {
        return { success: false, message: L('This username is already taken. Please choose another username.', 'এই ইউজারনেমটি ইতিমধ্যে ব্যবহৃত হচ্ছে। অনুগ্রহ করে অন্য ইউজারনেম বেছে নিন।') };
      }
      if (result?.code === 'station_restricted') {
        const formerOutletName = typedOutletName || outlet?.name || '';
        const assignedOutletName = result.outlet_name || formerOutletName;
        return {
          success: false,
          message: L(`Station Access Restricted: You have been transferred from "${formerOutletName}". You cannot register for your former outlet. Please select your assigned station: "${assignedOutletName}".`, `স্টেশন অ্যাক্সেস সীমাবদ্ধ: আপনাকে "${formerOutletName}" থেকে বদলি করা হয়েছে। আপনি আপনার আগের আউটলেটে নিবন্ধন করতে পারবেন না। অনুগ্রহ করে আপনার নির্ধারিত স্টেশন নির্বাচন করুন: "${assignedOutletName}"।`)
        };
      }
      return { success: false, message: L('Signup failed. Please check the details entered.', 'সাইন আপ ব্যর্থ হয়েছে। অনুগ্রহ করে লেখা তথ্যগুলো যাচাই করুন।') };
    }

    const isReactivated = result.code === 'reactivated';
    const finalOutletId = result.outlet_id || outlet?.id || '';
    const finalOutletName = result.outlet_name || outlet?.name || typedOutletName;
    const finalOutletCode = result.outlet_code || outletCode || outlet?.code || 'BBL-OUT-101';
    const generatedEmployeeId = `BBL-AFO-${Math.floor(10000 + Math.random() * 90000)}`;

    // If the RPC assigned an outlet that is not in the public list
    // yet, add it locally so the UI can show it right away.
    if (finalOutletId && !outlets.some((o) => o.id === finalOutletId)) {
      const assignedOutlet: BRACBankOutlet = {
        id: finalOutletId,
        code: finalOutletCode,
        name: finalOutletName,
        district: district || outlet?.district || 'Dhaka',
        division: outlet?.division || 'Dhaka',
        zone: outlet?.zone || 'Operations Division',
        managerName: outlet?.managerName || 'Branch Manager',
        contactNumber: outlet?.contactNumber || '+880 1700-000000',
        address: outlet?.address || `${finalOutletName}, BRAC Bank Agent Banking`,
        isActive: true
      };
      setOutlets((prev) => [assignedOutlet, ...prev.filter((o) => o.id !== assignedOutlet.id)]);
    }

    const newUser: UserProfile = {
      id: result.user_id || createUniqueId('USR-AFO'),
      email: cleanEmail,
      username: result.username || cleanUsername,
      password: '',
      mustChangePin: false,
      fullName: fullName.trim(),
      phone: phone.trim(),
      avatarUrl: avatarUrl || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
      outletId: finalOutletId,
      outletName: finalOutletName,
      outletCode: finalOutletCode,
      outletLocation: outlet?.address || '',
      district: district || '',
      employeeId: result.employee_id || generatedEmployeeId,
      designation: 'Assistant Field Officer (AFO)',
      yearsOfService: 0.1,
      bio: `Assistant Field Officer stationed at ${finalOutletName} (${finalOutletCode}). Dedicated to customer KYC validation, card dispatches, and cheque book records.`,
      bloodGroup: 'B+',
      emergencyContact: '+880 1700-000000 (Family)',
      supervisorName: outlet?.managerName || 'Branch Manager',
      role: 'USER',
      status: 'ACTIVE',
      createdAt: new Date().toISOString(),
      lastLoginAt: new Date().toISOString()
    };

    setUsers((prev) => [newUser, ...prev.filter((u) => u.id !== newUser.id)]);

    if (isReactivated) {
      addAuditEntry('USER_SIGNUP', L(`Transferred AFO ${newUser.fullName} activated new station credentials for ${finalOutletName}`, `বদলিকৃত AFO ${newUser.fullName} ${finalOutletName}-এর জন্য নতুন স্টেশন তথ্য সক্রিয় করেছেন`), finalOutletName);
      showToast({ message: L(`Station credentials activated for ${finalOutletName}!`, `${finalOutletName}-এর জন্য স্টেশন তথ্য সক্রিয় হয়েছে!`), type: 'success' });
    } else {
      addAuditEntry('USER_SIGNUP', L(`New AFO registered: ${newUser.fullName} (@${newUser.username}, ${newUser.employeeId}) assigned to ${finalOutletName}`, `নতুন AFO নিবন্ধিত: ${newUser.fullName} (@${newUser.username}, ${newUser.employeeId}), ${finalOutletName}-এ নিযুক্ত`), finalOutletName);

      try {
        confetti({ particleCount: 80, spread: 60, origin: { y: 0.7 } });
      } catch {
        // safe fallback
      }

      showToast({ message: L(`Account created successfully! Welcome, ${newUser.fullName}.`, `অ্যাকাউন্ট সফলভাবে তৈরি হয়েছে! স্বাগতম, ${newUser.fullName}।`), type: 'success' });
    }

    if (autoLogin) {
      const loginResult = await loginUserWithCredentials(cleanEmail, cleanPin);
      if (!loginResult.success) {
        return {
          success: true,
          user: newUser,
          message: loginResult.message || (isReactivated ? L('Station credentials registered successfully.', 'স্টেশন তথ্য সফলভাবে নিবন্ধিত হয়েছে।') : undefined)
        };
      }
    }

    return {
      success: true,
      user: newUser,
      message: isReactivated ? L('Station credentials registered successfully.', 'স্টেশন তথ্য সফলভাবে নিবন্ধিত হয়েছে।') : undefined
    };
  };

  // User submits a password reset request directly to Central Admin.
  // Recorded server-side via the request_password_reset RPC (which
  // also notifies the admin); no direct notification insert here.
  const requestPasswordResetFromAdmin = async (data: {
    fullName: string;
    emailOrPhone: string;
    outletId?: string;
    outletName?: string;
    outletCode?: string;
    userNote?: string;
  }) => {
    const cleanEmailOrPhone = (data.emailOrPhone || '').trim();
    const cleanName = (data.fullName || '').trim();

    // Find if user already exists (only possible while logged in;
    // before login the server matches the account instead)
    const cleanSearch = cleanEmailOrPhone.toLowerCase();
    const cleanDigits = cleanEmailOrPhone.replace(/[\s-+()]/g, '');
    const matchedUser = users.find(
      (u) =>
        u.email.toLowerCase() === cleanSearch ||
        (u.username && u.username.toLowerCase() === cleanSearch) ||
        (u.phone && u.phone.replace(/[\s-+()]/g, '') === cleanDigits)
    );

    const requestFields = {
      userId: matchedUser?.id,
      fullName: cleanName || matchedUser?.fullName || 'Station Officer',
      emailOrPhone: cleanEmailOrPhone,
      outletId: data.outletId || matchedUser?.outletId || outlets[0]?.id,
      outletName: data.outletName || matchedUser?.outletName || outlets[0]?.name,
      outletCode: data.outletCode || matchedUser?.outletCode || 'BBL-OUT-101',
      userNote: data.userNote || L('User forgot password/username and requested reset from Central Admin.', 'ব্যবহারকারী পাসওয়ার্ড/ইউজারনেম ভুলে গেছেন এবং সেন্ট্রাল অ্যাডমিনের কাছে রিসেটের অনুরোধ করেছেন।')
    };

    const result = await SupabaseService.requestPasswordResetRpc({
      user_id: requestFields.userId || null,
      userId: requestFields.userId || null,
      full_name: requestFields.fullName,
      fullName: requestFields.fullName,
      email_or_phone: requestFields.emailOrPhone,
      emailOrPhone: requestFields.emailOrPhone,
      outlet_id: requestFields.outletId || null,
      outletId: requestFields.outletId || null,
      outlet_name: requestFields.outletName || null,
      outletName: requestFields.outletName || null,
      outlet_code: requestFields.outletCode || null,
      outletCode: requestFields.outletCode || null,
      user_note: requestFields.userNote,
      userNote: requestFields.userNote
    });

    if (!result || !result.ok) {
      return {
        success: false,
        requestId: '',
        message: L('Could not submit reset request.', 'রিসেট অনুরোধ জমা দেওয়া যায়নি।')
      };
    }

    const newRequest: PasswordResetRequest = {
      id: result.request_id || createUniqueId('REQ-RST'),
      userId: requestFields.userId,
      fullName: requestFields.fullName,
      emailOrPhone: requestFields.emailOrPhone,
      outletId: requestFields.outletId,
      outletName: requestFields.outletName,
      outletCode: requestFields.outletCode,
      userNote: requestFields.userNote,
      requestedAt: new Date().toISOString(),
      status: 'PENDING'
    };

    setPasswordResetRequests((prev) => [newRequest, ...prev.filter((r) => r.id !== newRequest.id)]);

    addAuditEntry(
      'PASSWORD_RESET_REQUESTED',
      L(`Officer ${newRequest.fullName} (${newRequest.emailOrPhone}) submitted a reset request to Admin. Ticket: ${newRequest.id}`, `অফিসার ${newRequest.fullName} (${newRequest.emailOrPhone}) অ্যাডমিনের কাছে রিসেট অনুরোধ জমা দিয়েছেন। টিকেট: ${newRequest.id}`),
      newRequest.outletName
    );

    showToast({
      message: L(`Reset request submitted to Central Admin. Ticket #${newRequest.id}`, `রিসেট অনুরোধ সেন্ট্রাল অ্যাডমিনের কাছে জমা হয়েছে। টিকেট #${newRequest.id}`),
      type: 'success'
    });

    return {
      success: true,
      requestId: newRequest.id,
      message: L(`Your reset request has been forwarded to the Central Admin desk. Ticket #${newRequest.id}`, `আপনার রিসেট অনুরোধ সেন্ট্রাল অ্যাডমিন ডেস্কে পাঠানো হয়েছে। টিকেট #${newRequest.id}`)
    };
  };

  // Admin resolves user password reset request with custom username, PIN & photo
  const resolvePasswordResetRequest = (
    requestId: string,
    updates: {
      username?: string;
      password: string;
      avatarUrl?: string;
      adminNote?: string;
    }
  ) => {
    const requestIndex = passwordResetRequests.findIndex((r) => r.id === requestId);
    if (requestIndex === -1) {
      return { success: false, message: L('Password reset request not found.', 'পাসওয়ার্ড রিসেট অনুরোধ পাওয়া যায়নি।') };
    }

    const req = passwordResetRequests[requestIndex];
    const pinToSet = isValidPin(updates.password) ? updates.password.trim() : generateRandomPin();
    const generatedPin = isValidPin(updates.password) ? undefined : pinToSet;
    const cleanSearch = req.emailOrPhone.toLowerCase();
    const cleanDigits = req.emailOrPhone.replace(/[\s-+()]/g, '');

    const userIndex = users.findIndex(
      (u) =>
        (req.userId && u.id === req.userId) ||
        u.email.toLowerCase() === cleanSearch ||
        (u.username && u.username.toLowerCase() === cleanSearch) ||
        (u.phone && u.phone.replace(/[\s-+()]/g, '') === cleanDigits)
    );

    let updatedTargetUser: UserProfile;

    if (userIndex !== -1) {
      const existing = users[userIndex];
      updatedTargetUser = {
        ...existing,
        username: updates.username?.trim().toLowerCase() || existing.username || existing.email.split('@')[0],
        password: '',
        mustChangePin: true,
        avatarUrl: updates.avatarUrl || existing.avatarUrl,
        needsResetLoginNotice: true
      };

      const newUsers = [...users];
      newUsers[userIndex] = updatedTargetUser;
      setUsers(newUsers);
    } else {
      // If user doesn't exist yet, create account for them
      const generatedEmployeeId = `BBL-AFO-${Math.floor(10000 + Math.random() * 90000)}`;
      updatedTargetUser = {
        id: req.userId || createUniqueId('USR-AFO'),
        email: req.emailOrPhone.includes('@') ? req.emailOrPhone.toLowerCase() : `${req.fullName.toLowerCase().replace(/\s+/g, '.')}@bracbank.com`,
        username: updates.username?.trim().toLowerCase() || req.fullName.toLowerCase().replace(/\s+/g, '_'),
        password: '',
        mustChangePin: true,
        fullName: req.fullName,
        phone: req.emailOrPhone.includes('@') ? '+880 1700-000000' : req.emailOrPhone,
        avatarUrl: updates.avatarUrl || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
        outletId: req.outletId || outlets[0].id,
        outletName: req.outletName || outlets[0].name,
        outletCode: req.outletCode || 'BBL-OUT-101',
        outletLocation: outlets[0].address,
        employeeId: generatedEmployeeId,
        designation: 'Assistant Field Officer (AFO)',
        yearsOfService: 0.5,
        bio: `Field Officer at ${req.outletName || outlets[0].name}.`,
        bloodGroup: 'B+',
        emergencyContact: '+880 1700-000000',
        supervisorName: 'Outlet Manager',
        role: 'USER',
        status: 'ACTIVE',
        needsResetLoginNotice: true,
        createdAt: new Date().toISOString(),
        lastLoginAt: new Date().toISOString()
      };
      setUsers((prev) => [updatedTargetUser, ...prev]);
    }
    // Admin-assigned PIN: hashed via set_user_pin, then must_change_pin
    // is set (RPC clears it, so flag update happens after, inside
    // saveUserProfile/setUserPin). The PIN itself is never stored on
    // the reset request or anywhere else in plaintext.
    SupabaseService.saveUserProfile(updatedTargetUser, { pin: pinToSet, mustChangePin: true });

    const updatedRequest: PasswordResetRequest = {
      ...req,
      status: 'RESOLVED',
      resolvedAt: new Date().toISOString(),
      resolvedBy: currentAdmin ? `${currentAdmin.fullName} (${L('Admin', 'অ্যাডমিন')})` : L('Central Administrator', 'সেন্ট্রাল অ্যাডমিনিস্ট্রেটর'),
      assignedUsername: updatedTargetUser.username,
      adminNote: updates.adminNote || L(`Password reset to 4-digit PIN by admin. Username: ${updatedTargetUser.username}`, `অ্যাডমিন পাসওয়ার্ড ৪-সংখ্যার PIN-এ রিসেট করেছেন। ইউজারনেম: ${updatedTargetUser.username}`)
    };

    const newReqs = [...passwordResetRequests];
    newReqs[requestIndex] = updatedRequest;
    setPasswordResetRequests(newReqs);
    SupabaseService.savePasswordResetRequest(updatedRequest);

    addAuditEntry(
      'PASSWORD_RESET_RESOLVED',
      L(`Admin resolved reset request #${requestId} for ${req.fullName}. New username: @${updatedTargetUser.username}, password updated.`, `অ্যাডমিন ${req.fullName}-এর রিসেট অনুরোধ #${requestId} সমাধান করেছেন। নতুন ইউজারনেম: @${updatedTargetUser.username}, পাসওয়ার্ড আপডেট হয়েছে।`),
      req.outletName
    );

    showToast({
      message: L(`Credentials updated for ${req.fullName}! Username: @${updatedTargetUser.username}`, `${req.fullName}-এর তথ্য আপডেট হয়েছে! ইউজারনেম: @${updatedTargetUser.username}`),
      type: 'success'
    });

    return {
      success: true,
      generatedPin,
      message: L(`Password reset successfully! User ${req.fullName} can now login with Username: "${updatedTargetUser.username}" and new PIN.`, `পাসওয়ার্ড সফলভাবে রিসেট হয়েছে! ব্যবহারকারী ${req.fullName} এখন ইউজারনেম "${updatedTargetUser.username}" ও নতুন PIN দিয়ে লগইন করতে পারবেন।`)
    };
  };

  // Reject a password reset request
  const rejectPasswordResetRequest = (requestId: string, adminNote?: string) => {
    const requestIndex = passwordResetRequests.findIndex((r) => r.id === requestId);
    if (requestIndex === -1) {
      return { success: false, message: L('Request not found.', 'অনুরোধ পাওয়া যায়নি।') };
    }

    const req = passwordResetRequests[requestIndex];
    const updatedRequest: PasswordResetRequest = {
      ...req,
      status: 'REJECTED',
      resolvedAt: new Date().toISOString(),
      resolvedBy: currentAdmin?.fullName || L('Central Administrator', 'সেন্ট্রাল অ্যাডমিনিস্ট্রেটর'),
      adminNote: adminNote || L('Request rejected by Admin after verification.', 'যাচাইয়ের পর অ্যাডমিন অনুরোধটি প্রত্যাখ্যান করেছেন।')
    };

    const newReqs = [...passwordResetRequests];
    newReqs[requestIndex] = updatedRequest;
    setPasswordResetRequests(newReqs);
    SupabaseService.savePasswordResetRequest(updatedRequest);

    addAuditEntry('PASSWORD_RESET_REJECTED', L(`Admin rejected reset request for ${req.fullName}`, `অ্যাডমিন ${req.fullName}-এর রিসেট অনুরোধ প্রত্যাখ্যান করেছেন`));
    showToast({ message: L(`Reset request for ${req.fullName} rejected.`, `${req.fullName}-এর রিসেট অনুরোধ প্রত্যাখ্যান করা হয়েছে।`), type: 'info' });

    return { success: true, message: L('Request marked as rejected.', 'অনুরোধটি প্রত্যাখ্যাত হিসেবে চিহ্নিত করা হয়েছে।') };
  };

  // Cancel a password reset request
  const cancelPasswordResetRequest = (requestId: string, adminNote?: string) => {
    const requestIndex = passwordResetRequests.findIndex((r) => r.id === requestId);
    if (requestIndex === -1) {
      return { success: false, message: L('Request not found.', 'অনুরোধ পাওয়া যায়নি।') };
    }

    const req = passwordResetRequests[requestIndex];
    const updatedRequest: PasswordResetRequest = {
      ...req,
      status: 'CANCELLED',
      resolvedAt: new Date().toISOString(),
      resolvedBy: currentAdmin?.fullName || L('Central Administrator', 'সেন্ট্রাল অ্যাডমিনিস্ট্রেটর'),
      adminNote: adminNote || L('Request cancelled by Admin.', 'অ্যাডমিন অনুরোধটি বাতিল করেছেন।')
    };

    const newReqs = [...passwordResetRequests];
    newReqs[requestIndex] = updatedRequest;
    setPasswordResetRequests(newReqs);
    SupabaseService.savePasswordResetRequest(updatedRequest);

    addAuditEntry('PASSWORD_RESET_CANCELLED', L(`Admin cancelled reset request for ${req.fullName}`, `অ্যাডমিন ${req.fullName}-এর রিসেট অনুরোধ বাতিল করেছেন`));
    showToast({ message: L(`Reset request for ${req.fullName} cancelled.`, `${req.fullName}-এর রিসেট অনুরোধ বাতিল করা হয়েছে।`), type: 'info' });

    return { success: true, message: L('Request cancelled successfully.', 'অনুরোধ সফলভাবে বাতিল করা হয়েছে।') };
  };

  // Re-open / Retrieve a cancelled reset request
  const reopenPasswordResetRequest = (requestId: string) => {
    const requestIndex = passwordResetRequests.findIndex((r) => r.id === requestId);
    if (requestIndex === -1) {
      return { success: false, message: L('Request not found.', 'অনুরোধ পাওয়া যায়নি।') };
    }

    const req = passwordResetRequests[requestIndex];
    const updatedRequest: PasswordResetRequest = {
      ...req,
      status: 'PENDING',
      resolvedAt: undefined,
      resolvedBy: undefined,
      adminNote: undefined
    };

    const newReqs = [...passwordResetRequests];
    newReqs[requestIndex] = updatedRequest;
    setPasswordResetRequests(newReqs);
    SupabaseService.savePasswordResetRequest(updatedRequest);

    addAuditEntry('PASSWORD_RESET_REOPENED', L(`Admin retrieved and re-opened reset request for ${req.fullName}`, `অ্যাডমিন ${req.fullName}-এর রিসেট অনুরোধ ফিরিয়ে এনে আবার খুলেছেন`));
    showToast({ message: L(`Reset request for ${req.fullName} retrieved and moved back to Pending!`, `${req.fullName}-এর রিসেট অনুরোধ ফিরিয়ে অপেক্ষমাণ অবস্থায় নেওয়া হয়েছে!`), type: 'success' });

    return { success: true, message: L('Request retrieved successfully.', 'অনুরোধ সফলভাবে ফিরিয়ে আনা হয়েছে।'), request: updatedRequest };
  };

  // Admin updates ANY user profile details (including avatar, password, username, outletCode)
  const adminUpdateUserProfile = (userId: string, updates: Partial<UserProfile>) => {
    const userIndex = users.findIndex((u) => u.id === userId);
    if (userIndex === -1) {
      return { success: false, message: L('User account not found.', 'ব্যবহারকারীর অ্যাকাউন্ট পাওয়া যায়নি।') };
    }

    const targetUser = users[userIndex];
    // PIN handling: blank/absent = leave the current PIN unchanged
    // (admin UI no longer sees the PIN, so it must never be re-saved).
    // A supplied 4-digit PIN is admin-assigned: hashed via set_user_pin
    // and the user must change it on next login.
    const pinToSet = updates.password?.trim() ? updates.password.trim() : undefined;
    if (pinToSet && !isValidPin(pinToSet)) {
      return { success: false, message: L('PIN must be exactly 4 digits, or left blank to keep the current PIN.', 'PIN ঠিক ৪ সংখ্যার হতে হবে, অথবা বর্তমান PIN রাখতে খালি রাখুন।') };
    }
    const { password: _ignoredPin, ...profileUpdates } = updates;
    const updatedUser: UserProfile = {
      ...targetUser,
      ...profileUpdates,
      password: '',
      mustChangePin: pinToSet ? true : targetUser.mustChangePin
    };

    const newUsers = [...users];
    newUsers[userIndex] = updatedUser;
    setUsers(newUsers);
    SupabaseService.saveUserProfile(updatedUser, pinToSet ? { pin: pinToSet, mustChangePin: true } : undefined);

    // If currently logged in as this user, update session
    if (currentUser?.id === userId) {
      setCurrentUser(updatedUser);
    }

    addAuditEntry(
      'ADMIN_USER_PROFILE_UPDATED',
      L(`Admin updated profile & photo for ${targetUser.fullName} (@${updatedUser.username || targetUser.username})`, `অ্যাডমিন ${targetUser.fullName}-এর প্রোফাইল ও ছবি আপডেট করেছেন (@${updatedUser.username || targetUser.username})`),
      updatedUser.outletName
    );

    showToast({ message: L(`Profile & photo updated for ${targetUser.fullName}!`, `${targetUser.fullName}-এর প্রোফাইল ও ছবি আপডেট হয়েছে!`), type: 'success' });
    return { success: true, message: L('User profile updated successfully.', 'ব্যবহারকারীর প্রোফাইল সফলভাবে আপডেট হয়েছে।') };
  };

  // Admin PIN / Password Login (verified via Supabase Auth)
    const loginAdminByPin = async (username?: string, pin?: string) => {
    const cleanUser = (username || '').trim().toLowerCase();
    const cleanPin = (pin || '').trim();

    // Resolve the admin's Supabase Auth email via the resolve_login
    // RPC (no admins list is loaded before login). Fall back to the
    // in-memory admins list if it is already loaded (e.g. re-login
    // within the same page session).
    let authEmail: string | null = null;
    let resolvedUsername = cleanUser;
    const resolved = await SupabaseService.resolveLogin(cleanUser);
    if (resolved?.kind === 'admin' && resolved.auth_email) {
      authEmail = resolved.auth_email;
      resolvedUsername = (resolved.username || cleanUser).trim().toLowerCase();
    } else {
      const matchingAdmin = admins.find((a) => a.username.toLowerCase() === cleanUser);
      if (matchingAdmin) {
        authEmail = matchingAdmin.email;
        resolvedUsername = matchingAdmin.username.toLowerCase();
      }
    }

    if (!authEmail) {
      addAuditEntry('ADMIN_AUTH_FAILED', L(`Failed admin login attempt with user: "${username}"`, `ব্যর্থ অ্যাডমিন লগইন চেষ্টা, ব্যবহারকারী: "${username}"`));
      return {
        success: false,
        message: L('Invalid admin credentials. Access denied.', 'ভুল অ্যাডমিন তথ্য। অ্যাক্সেস অস্বীকার করা হয়েছে।')
      };
    }

    // Real security check: verify the password against Supabase Auth (not local plain-text data)
       const derivedPassword = derivePinPassword(resolvedUsername, cleanPin);
    const authResult = await SupabaseService.signInWithAuth(authEmail, derivedPassword);
    if (!authResult.success) {
      addAuditEntry('ADMIN_AUTH_FAILED', L(`Failed admin login attempt with user: "${username}"`, `ব্যর্থ অ্যাডমিন লগইন চেষ্টা, ব্যবহারকারী: "${username}"`));
      return {
        success: false,
        message: L('Invalid admin credentials. Access denied.', 'ভুল অ্যাডমিন তথ্য। অ্যাক্সেস অস্বীকার করা হয়েছে।')
      };
    }

    // Authenticated: now load the full dataset and find this admin.
    const cloudData = await SupabaseService.fetchAllData();
    if (cloudData) {
      await applyCloudData(cloudData);
    }

    const admin = (cloudData?.admins || []).find(
      (a: any) =>
        (a.username && a.username.toLowerCase() === resolvedUsername) ||
        (a.email && authEmail && a.email.toLowerCase() === authEmail.toLowerCase())
    ) || admins.find((a) => a.username.toLowerCase() === resolvedUsername);

    if (!admin) {
      await signOutAuth();
      clearSensitiveData();
      addAuditEntry('ADMIN_AUTH_FAILED', L(`Failed admin login attempt with user: "${username}"`, `ব্যর্থ অ্যাডমিন লগইন চেষ্টা, ব্যবহারকারী: "${username}"`));
      return {
        success: false,
        message: L('Invalid admin credentials. Access denied.', 'ভুল অ্যাডমিন তথ্য। অ্যাক্সেস অস্বীকার করা হয়েছে।')
      };
    }

       if (admin.status === 'SUSPENDED') {
      await signOutAuth();
      clearSensitiveData();
      return { success: false, message: L('This Admin access has been revoked or suspended.', 'এই অ্যাডমিন অ্যাক্সেস বাতিল বা স্থগিত করা হয়েছে।') };
    }

    // Same browser tab hard-refresh check.
    let isSameTabAfterRefresh = false;
    try {
      if (sessionStorage.getItem('brac_admin_active_id') === admin.id) isSameTabAfterRefresh = true;
      const loggedOut = JSON.parse(sessionStorage.getItem('brac_admin_logged_out') || 'null');
      if (loggedOut && loggedOut.id === admin.id && Date.now() - loggedOut.at < 5 * 60 * 1000) isSameTabAfterRefresh = true;
    } catch {
      // Ignore sessionStorage errors and keep normal login flow.
    }

    if (isSameTabAfterRefresh) {
      await SupabaseService.setAdminOffline(admin.id);
    }

    // Real-time Single-Session Check: another browser/tab still active হলে login block
    const adminSessionStatus = await SupabaseService.checkAdminActiveSession(admin.id);
    if (adminSessionStatus.isActive) {
      await signOutAuth();
      clearSensitiveData();
      return {
        success: false,
        message: L(`Already logged in: ${admin.fullName}, this Admin account is currently active on another browser/tab. Please log out there first.`, `ইতিমধ্যে লগইন করা আছে: ${admin.fullName}, এই অ্যাডমিন অ্যাকাউন্টটি অন্য ব্রাউজার/ট্যাবে সক্রিয় আছে। অনুগ্রহ করে আগে সেখান থেকে লগআউট করুন।`)
      };
    }

    const updatedAdmin = {
      ...admin,
      lastLoginAt: new Date().toISOString()
    };

    SupabaseService.saveAdminAccount(updatedAdmin);

    setAdmins((prev) => {
      const exists = prev.some((a) => a.id === updatedAdmin.id);
      return exists ? prev.map((a) => (a.id === updatedAdmin.id ? updatedAdmin : a)) : [updatedAdmin, ...prev];
    });
    setCurrentAdmin(updatedAdmin);
    setCurrentUser(null);
        setAuthMode('ADMIN');
    setActiveNavTab('dashboard');
    try {
      sessionStorage.setItem('brac_admin_active_id', updatedAdmin.id);
      sessionStorage.removeItem('brac_admin_logged_out');
    } catch {
      // Ignore sessionStorage errors.
    }
    await SupabaseService.updateAdminHeartbeat(updatedAdmin.id);
    addAuditEntry('ADMIN_LOGIN_SUCCESS', L(`Admin ${admin.fullName} logged into Master Control Center`, `অ্যাডমিন ${admin.fullName} মাস্টার কন্ট্রোল সেন্টারে লগইন করেছেন`));
    showToast({ message: L(`Authenticated as ${admin.fullName} (Master Admin)`, `${admin.fullName} হিসেবে যাচাই সম্পন্ন (মাস্টার অ্যাডমিন)`), type: 'success' });
    return { success: true };
  };

    const logout = async () => {
    if (isLoggingOutRef.current) return;
    isLoggingOutRef.current = true;
    setLoggingOutName(currentUser?.fullName || currentAdmin?.fullName || '');
    setIsLoggingOut(true);
    const animationStartedAt = Date.now();
    try {
      // Remember this tab just logged out (per-tab sessionStorage), so
      // an immediate re-login here can clear any stale online flag
      // instead of being told "already logged in on another tab".
      if (currentUser) sessionStorage.setItem('brac_afo_logged_out', JSON.stringify({ id: currentUser.id, at: Date.now() }));
      if (currentAdmin) sessionStorage.setItem('brac_admin_logged_out', JSON.stringify({ id: currentAdmin.id, at: Date.now() }));
      sessionStorage.removeItem('brac_afo_active_user_id');
      sessionStorage.removeItem('brac_panda_welcomed_this_login');
      sessionStorage.removeItem('brac_admin_active_id');
    } catch {
      // Ignore sessionStorage errors.
    }

    // Mark presence offline while the Auth session is still valid,
    // then always sign out of Supabase Auth (user and admin alike).
    // Dedicated verified offline write (not a full profile upsert,
    // whose silent failure left the account "active" after logout).
    if (currentUser) {
      addAuditEntry('USER_LOGOUT', L(`AFO ${currentUser.fullName} logged out.`, `AFO ${currentUser.fullName} লগআউট করেছেন।`));
      const offlineSaved = await SupabaseService.setUserOffline(currentUser.id);
      if (!offlineSaved) {
        await SupabaseService.saveUserProfile({ ...currentUser, isOnline: false });
      }
    } else if (currentAdmin) {
      addAuditEntry('ADMIN_LOGOUT', L(`Admin ${currentAdmin.fullName} logged out.`, `অ্যাডমিন ${currentAdmin.fullName} লগআউট করেছেন।`));
      await SupabaseService.setAdminOffline(currentAdmin.id);
    }
    await signOutAuth();

    // Let the farewell animation play before revealing the login page.
    const remaining = 1850 - (Date.now() - animationStartedAt);
    if (remaining > 0) await new Promise((resolve) => window.setTimeout(resolve, remaining));

    // Clear every sensitive dataset; only the public outlets list
    // stays for the login/signup screens.
    clearSensitiveData();
    setCurrentUser(null);
    setCurrentAdmin(null);
    setAuthMode('NONE');
    setActiveNavTab('dashboard');
    window.setTimeout(() => {
      setIsLoggingOut(false);
      isLoggingOutRef.current = false;
      showToast({ message: L('Logged out securely.', 'নিরাপদে লগআউট হয়েছে।'), type: 'info' });
    }, 680);
  };

  logoutRef.current = logout;

  // User Profile Update
  const updateCurrentUserProfile = (updates: Partial<UserProfile>, options?: { toastMessage?: string }) => {
    if (!currentUser) return;
    const pinToSet = updates.password?.trim() ? updates.password.trim() : undefined;
    const { password: _ignoredPin, ...profileUpdates } = updates;
    const updated = {
      ...currentUser,
      ...profileUpdates,
      password: '',
      mustChangePin: pinToSet && isValidPin(pinToSet) ? false : currentUser.mustChangePin
    };
    setCurrentUser(updated);
    setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
    SupabaseService.saveUserProfile(updated, pinToSet && isValidPin(pinToSet) ? { pin: pinToSet } : undefined);
    addAuditEntry('PROFILE_UPDATED', L(`AFO ${currentUser.fullName} updated profile personal information`, `AFO ${currentUser.fullName} প্রোফাইলের ব্যক্তিগত তথ্য আপডেট করেছেন`), currentUser.outletName);
    showToast({ message: options?.toastMessage || L('Banking profile updated successfully!', 'ব্যাংকিং প্রোফাইল সফলভাবে আপডেট হয়েছে!'), type: 'success' });
  };

  // User sets their own new PIN. Hashed via set_user_pin RPC, which
  // also clears must_change_pin and any lockout state.
  const changeCurrentUserPin = async (newPin: string): Promise<{ success: boolean; message?: string }> => {
    if (!currentUser) {
      return { success: false, message: L('No active user session.', 'কোনো সক্রিয় ব্যবহারকারী সেশন নেই।') };
    }
    if (!isValidPin(newPin)) {
      return { success: false, message: L('PIN must be exactly 4 digits.', 'PIN ঠিক ৪ সংখ্যার হতে হবে।') };
    }
    const saved = await SupabaseService.setUserPin(currentUser.id, newPin.trim());
    if (!saved) {
      return { success: false, message: L('Could not save the new PIN. Please check your connection and try again.', 'নতুন PIN সংরক্ষণ করা যায়নি। অনুগ্রহ করে সংযোগ যাচাই করে আবার চেষ্টা করুন।') };
    }
    const updated = { ...currentUser, password: '', mustChangePin: false };
    setCurrentUser(updated);
    setUsers((prev) => prev.map((u) => (u.id === updated.id ? { ...u, password: '', mustChangePin: false } : u)));
    addAuditEntry('USER_PIN_CHANGED', L(`AFO ${currentUser.fullName} changed their PIN`, `AFO ${currentUser.fullName} তাঁর PIN পরিবর্তন করেছেন`), currentUser.outletName);
    showToast({ message: L('Your PIN has been changed successfully.', 'আপনার PIN সফলভাবে পরিবর্তন হয়েছে।'), type: 'success' });
    return { success: true };
  };

  // Create Submission
  const createNewSubmission = (data: any): WorkSubmission => {
    if (!currentUser) throw new Error(L('Must be logged in as AFO to submit work data', 'কাজের তথ্য জমা দিতে AFO হিসেবে লগইন থাকতে হবে'));

    const randomSuffix = Math.floor(10000 + Math.random() * 90000);
    const newSubmission: WorkSubmission = {
      ...data,
      id: createUniqueId(`SUB-${new Date().getFullYear()}`),
      trackingNo: `BBL-TRK-${randomSuffix}`,
      userId: currentUser.id,
      userName: currentUser.fullName,
      userEmail: currentUser.email,
      employeeId: currentUser.employeeId,
      outletId: currentUser.outletId,
      outletName: currentUser.outletName,
      submittedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      processedBy: currentUser.fullName,
      deliveryAcknowledgmentSigned: Boolean(data.customerSignatureCaptured ?? true),
      priorityLevel: 'NORMAL'
    };

    setSubmissions((prev) => [newSubmission, ...prev]);
    SupabaseService.saveSubmission(newSubmission);
    addAuditEntry(
      'WORK_DATA_SUBMITTED',
      L(`Registered ${newSubmission.serviceCategory} for customer ${newSubmission.customerName} (Track: ${newSubmission.trackingNo})`, `গ্রাহক ${newSubmission.customerName}-এর জন্য ${newSubmission.serviceCategory} নিবন্ধিত হয়েছে (ট্র্যাক: ${newSubmission.trackingNo})`),
      currentUser.outletName
    );

    try {
      confetti({ particleCount: 50, spread: 45, origin: { y: 0.8 } });
    } catch {
      // safe fallback
    }

    showToast({ message: L(`Entry recorded successfully! Tracking No: ${newSubmission.trackingNo}`, `এন্ট্রি সফলভাবে রেকর্ড হয়েছে! ট্র্যাকিং নং: ${newSubmission.trackingNo}`), type: 'success' });
    return newSubmission;
  };

  // Update Submission Status
  const updateSubmissionStatus = (id: string, status: SubmissionStatus, notes?: string) => {
    const actorName = currentAdmin?.fullName || currentUser?.fullName || 'AFO';
    setSubmissions((prev) =>
      prev.map((sub) => {
        if (sub.id === id) {
          const updated = {
            ...sub,
            status,
            notes: notes ? `${sub.notes}\n[${new Date().toLocaleDateString()}] ${notes}` : sub.notes,
            updatedAt: new Date().toISOString(),
            processedBy: actorName
          };
          addAuditEntry(
            'SUBMISSION_STATUS_CHANGE',
            L(`Status of ${sub.trackingNo} changed to ${status} by ${actorName}`, `${actorName} ${sub.trackingNo}-এর স্ট্যাটাস ${bnStatusLabel(status)}-এ পরিবর্তন করেছেন`),
            sub.outletName
          );
          SupabaseService.saveSubmission(updated);
          return updated;
        }
        return sub;
      })
    );
    showToast({ message: L(`Tracking status updated to ${status.replace(/_/g, ' ')}`, `ট্র্যাকিং স্ট্যাটাস আপডেট হয়েছে: ${bnStatusLabel(status)}`), type: 'success' });
  };

  // Admin Management Actions
  const updateUserStatus = (userId: string, status: 'ACTIVE' | 'SUSPENDED') => {
    setUsers((prev) =>
      prev.map((u) => {
        if (u.id === userId) {
          addAuditEntry('USER_STATUS_CHANGE', L(`Admin changed ${u.fullName} status to ${status}`, `অ্যাডমিন ${u.fullName}-এর স্ট্যাটাস ${bnStatusLabel(status)} করেছেন`));
          const updated = { ...u, status };
          SupabaseService.saveUserProfile(updated);
          return updated;
        }
        return u;
      })
    );
    showToast({ message: L(`User account status updated to ${status}`, `ব্যবহারকারীর অ্যাকাউন্ট স্ট্যাটাস আপডেট হয়েছে: ${bnStatusLabel(status)}`), type: 'info' });
  };

  const updateUserOutletAssignment = (userId: string, outletId: string) => {
    const outlet = outlets.find((o) => o.id === outletId);
    if (!outlet) return;

    setUsers((prev) =>
      prev.map((u) => {
        if (u.id === userId) {
          addAuditEntry('OUTLET_REASSIGNED', L(`AFO ${u.fullName} transferred to outlet: ${outlet.name}`, `AFO ${u.fullName}-কে আউটলেটে বদলি করা হয়েছে: ${outlet.name}`));
          const updated = {
            ...u,
            outletId: outlet.id,
            outletName: outlet.name,
            outletLocation: outlet.address,
            supervisorName: outlet.managerName
          };
          SupabaseService.saveUserProfile(updated);
          return updated;
        }
        return u;
      })
    );
    showToast({ message: L(`Outlet reassigned to ${outlet.name}`, `আউটলেট পুনর্নির্ধারণ হয়েছে: ${outlet.name}`), type: 'success' });
  };

  // Delegate Admin Access
     const delegateAdminAccess = async ({
    email,
    fullName,
    username,
    pin,
    permissions,
    assignedOutletIds
  }: {
    email: string;
    fullName: string;
    username: string;
    pin: string;
    permissions: AdminPermission[];
    assignedOutletIds?: string[];
  }) => {
    const cleanEmail = email.trim().toLowerCase();
    const cleanUsername = username.trim().toLowerCase();

    if (admins.some((a) => a.username.toLowerCase() === cleanUsername || a.email.toLowerCase() === cleanEmail)) {
      return { success: false, message: L('An admin with this email or username already exists.', 'এই ইমেইল বা ইউজারনেম দিয়ে ইতিমধ্যে একজন অ্যাডমিন আছেন।') };
    }

    // Create the REAL Supabase Auth login first — if this fails, we don't create the local record either.
    const derivedPassword = derivePinPassword(cleanUsername, pin);
    const authProvisionResult = await SupabaseService.createDelegatedAdminAuth(cleanEmail, derivedPassword);
    if (!authProvisionResult.success) {
      return { success: false, message: authProvisionResult.error || L('Failed to create admin login credentials.', 'অ্যাডমিন লগইন তথ্য তৈরি করা যায়নি।') };
    }

    const newDelegatedAdmin: AdminAccount = {
      id: createUniqueId('ADM-DEL'),
      email: cleanEmail,
      username: cleanUsername,
      pinHash: pin,
      fullName: fullName.trim(),
      avatarUrl: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80',
      isMainAdmin: false,
      delegatedBy: currentAdmin?.email || 'admin@bracbank.com',
      delegatedAt: new Date().toISOString(),
      permissions,
      assignedOutletIds: assignedOutletIds && assignedOutletIds.length > 0 ? assignedOutletIds : undefined,
      status: 'ACTIVE',
      createdAt: new Date().toISOString(),
      lastLoginAt: new Date().toISOString()
    };

    setAdmins((prev) => [newDelegatedAdmin, ...prev]);
    SupabaseService.saveAdminAccount(newDelegatedAdmin);
    addAuditEntry(
      'ADMIN_DELEGATION_GRANTED',
      L(`Main Admin delegated ${permissions.length} permissions to ${newDelegatedAdmin.email} (@${newDelegatedAdmin.username})`, `প্রধান অ্যাডমিন ${newDelegatedAdmin.email}-কে ${permissions.length}টি অনুমতি দিয়েছেন (@${newDelegatedAdmin.username})`)
    );
    showToast({ message: L(`Admin delegation successfully granted to ${fullName}!`, `${fullName}-কে সফলভাবে অ্যাডমিন দায়িত্ব দেওয়া হয়েছে!`), type: 'success' });
    return { success: true };
  };

  const revokeAdminDelegation = (adminId: string) => {
    const target = admins.find((a) => a.id === adminId);
    if (!target) return;
    if (target.isMainAdmin) {
      showToast({ message: L('Cannot revoke Primary Master Administrator.', 'প্রাথমিক মাস্টার অ্যাডমিনিস্ট্রেটরের দায়িত্ব বাতিল করা যাবে না।'), type: 'error' });
      return;
    }

    setAdmins((prev) => prev.filter((a) => a.id !== adminId));
    addAuditEntry('ADMIN_DELEGATION_REVOKED', L(`Revoked delegated admin credentials for ${target.fullName} (@${target.username})`, `${target.fullName}-এর অর্পিত অ্যাডমিন তথ্য বাতিল করা হয়েছে (@${target.username})`));
    showToast({ message: L(`Admin delegation revoked for ${target.fullName}.`, `${target.fullName}-এর অ্যাডমিন দায়িত্ব বাতিল করা হয়েছে।`), type: 'info' });
  };

  const updateAdminProfile = (updates: Partial<AdminAccount>) => {
        setCurrentAdmin((prev) => {
      if (!prev) return prev;
      const updatedAdmin = { ...prev, ...updates };
      SupabaseService.saveAdminAccount(updatedAdmin);
      return updatedAdmin;
    });

    setAdmins((prev) =>
      prev.map((adm) => {
        if (adm.id === currentAdmin?.id || (adm.isMainAdmin && currentAdmin?.isMainAdmin)) {
          return { ...adm, ...updates };
        }
        return adm;
      })
    );

    // If currentUser exists, sync avatarUrl as well so header updates immediately
    if (updates.avatarUrl) {
      setCurrentUser((prev) => (prev ? { ...prev, avatarUrl: updates.avatarUrl! } : prev));
    }

    addAuditEntry(
      'ADMIN_PROFILE_UPDATED',
      L(`Master Administrator updated profile details (${updates.fullName || currentAdmin?.fullName || 'Admin'})`, `মাস্টার অ্যাডমিনিস্ট্রেটর প্রোফাইলের বিবরণ আপডেট করেছেন (${updates.fullName || currentAdmin?.fullName || 'অ্যাডমিন'})`)
    );
    showToast({ message: L('Admin profile updated successfully!', 'অ্যাডমিন প্রোফাইল সফলভাবে আপডেট হয়েছে!'), type: 'success' });
  };

  const addOutlet = (outletData: Omit<BRACBankOutlet, 'id'>) => {
    const newOutlet: BRACBankOutlet = {
      ...outletData,
      id: createUniqueId('OUT-CUSTOM')
    };
    setOutlets((prev) => [...prev, newOutlet]);
    SupabaseService.saveOutlet(newOutlet);
    addAuditEntry('OUTLET_CREATED', L(`Added new BRAC Bank outlet: ${newOutlet.name} (${newOutlet.code})`, `নতুন BRAC ব্যাংক আউটলেট যোগ হয়েছে: ${newOutlet.name} (${newOutlet.code})`));
    showToast({ message: L(`Outlet "${newOutlet.name}" registered successfully!`, `"${newOutlet.name}" আউটলেট সফলভাবে নিবন্ধিত হয়েছে!`), type: 'success' });
  };

  const updateOutlet = (outletId: string, updates: Partial<BRACBankOutlet>) => {
    const outletIndex = outlets.findIndex((o) => o.id === outletId);
    if (outletIndex === -1) {
      return { success: false, message: L('Outlet not found.', 'আউটলেট পাওয়া যায়নি।') };
    }

    const oldOutlet = outlets[outletIndex];
    const updatedOutlet: BRACBankOutlet = {
      ...oldOutlet,
      ...updates
    };

    const newOutlets = [...outlets];
    newOutlets[outletIndex] = updatedOutlet;
    setOutlets(newOutlets);
    SupabaseService.saveOutlet(updatedOutlet);

    // Also update any users or submissions stationed at this outlet if name/code/location changed
    if (updates.name || updates.address || updates.code || updates.managerName) {
      setUsers((prev) =>
        prev.map((u) => {
          if (u.outletId !== outletId) return u;
          const updatedUser = {
            ...u,
            outletName: updates.name || u.outletName,
            outletCode: updates.code || u.outletCode,
            outletLocation: updates.address || u.outletLocation,
            supervisorName: updates.managerName || u.supervisorName
          };
          SupabaseService.saveUserProfile(updatedUser);
          return updatedUser;
        })
      );
    }

    addAuditEntry(
      'OUTLET_UPDATED',
      L(`Admin updated outlet profile: ${updatedOutlet.name} (${updatedOutlet.code})`, `অ্যাডমিন আউটলেট প্রোফাইল আপডেট করেছেন: ${updatedOutlet.name} (${updatedOutlet.code})`)
    );
    showToast({ message: L(`Outlet "${updatedOutlet.name}" updated successfully!`, `"${updatedOutlet.name}" আউটলেট সফলভাবে আপডেট হয়েছে!`), type: 'success' });
    return { success: true, message: L('Outlet details updated successfully.', 'আউটলেটের বিবরণ সফলভাবে আপডেট হয়েছে।') };
  };

  const suspendOutlet = (outletId: string, reason?: string) => {
    const target = outlets.find((o) => o.id === outletId);
    if (!target) return;

    const suspendReason = reason || L('Temporarily suspended by Central Administrator', 'সেন্ট্রাল অ্যাডমিনিস্ট্রেটর কর্তৃক সাময়িকভাবে স্থগিত');
    const suspendedOutlet: BRACBankOutlet = {
      ...target,
      isActive: false,
      isSuspended: true,
      status: 'SUSPENDED',
      suspendedAt: new Date().toISOString(),
      suspendedReason: suspendReason
    };
    setOutlets((prev) =>
      prev.map((o) => (o.id === outletId ? suspendedOutlet : o))
    );
    SupabaseService.saveOutlet(suspendedOutlet);

    addAuditEntry(
      'OUTLET_SUSPENDED',
      L(`Admin suspended branch outlet: ${target.name} (${target.code}). Reason: ${suspendReason}`, `অ্যাডমিন শাখা আউটলেট স্থগিত করেছেন: ${target.name} (${target.code})। কারণ: ${suspendReason}`),
      target.name
    );
    showToast({ message: L(`Outlet "${target.name}" suspended. Operational node is now inactive.`, `"${target.name}" আউটলেট স্থগিত করা হয়েছে। এটি এখন নিষ্ক্রিয়।`), type: 'info' });
  };

  const reactivateOutlet = (outletId: string) => {
    const target = outlets.find((o) => o.id === outletId);
    if (!target) return;

    const reactivatedOutlet: BRACBankOutlet = {
      ...target,
      isActive: true,
      isSuspended: false,
      status: 'ACTIVE',
      suspendedAt: undefined,
      suspendedReason: undefined
    };
    setOutlets((prev) =>
      prev.map((o) => (o.id === outletId ? reactivatedOutlet : o))
    );
    SupabaseService.saveOutlet(reactivatedOutlet);

    addAuditEntry(
      'OUTLET_REACTIVATED',
      L(`Admin reactivated branch outlet: ${target.name} (${target.code})`, `অ্যাডমিন শাখা আউটলেট পুনরায় সক্রিয় করেছেন: ${target.name} (${target.code})`),
      target.name
    );
    showToast({ message: L(`Outlet "${target.name}" reactivated! Operational node is online.`, `"${target.name}" আউটলেট পুনরায় সক্রিয় হয়েছে! এটি এখন অনলাইনে আছে।`), type: 'success' });
  };

  const deleteOutlet = (outletId: string, purgeData: boolean = true) => {
    const target = outlets.find((o) => o.id === outletId);
    if (!target) return;

    const deletedRecord: BRACBankOutlet = {
      ...target,
      isActive: false,
      isSuspended: false,
      isDeleted: true,
      status: 'INACTIVE',
      deletedAt: new Date().toISOString(),
      deletedReason: L('Permanently removed from active stations by Administrator', 'অ্যাডমিনিস্ট্রেটর কর্তৃক সক্রিয় স্টেশন থেকে স্থায়ীভাবে সরানো হয়েছে')
    };

    // Keep in deletedOutlets register for counting & audit/recovery
    setDeletedOutlets((prev) => [deletedRecord, ...prev.filter((d) => d.id !== outletId)]);

    // Remove from active outlets array
    setOutlets((prev) => prev.filter((o) => o.id !== outletId));
    SupabaseService.deleteOutlet(outletId);

    if (purgeData) {
      // Remove or unlink submissions for this deleted outlet
      setSubmissions((prev) => prev.filter((s) => s.outletId !== outletId));
      setChequeCardEntries((prev) => prev.filter((c) => c.outletId !== outletId));
      setLoanRecords((prev) => prev.filter((l) => l.outletId !== outletId));
    }

    // Update any users stationed at this deleted outlet
    const fallbackOutlet = outlets.find((o) => o.id !== outletId);
    setUsers((prev) =>
      prev.map((u) => {
        if (u.outletId === outletId) {
          const updated = {
            ...u,
            outletId: fallbackOutlet?.id || 'OUT-UNASSIGNED',
            outletName: fallbackOutlet ? `${fallbackOutlet.name} (${L('Station Reassigned', 'স্টেশন পুনর্নির্ধারিত')})` : L('Unassigned (Station Deleted)', 'অনির্ধারিত (স্টেশন মুছে ফেলা হয়েছে)'),
            outletCode: fallbackOutlet?.code || 'UNASSIGNED',
            outletLocation: fallbackOutlet?.address || L('Pending Central Reassignment', 'সেন্ট্রাল পুনর্নির্ধারণ অপেক্ষমাণ')
          };
          SupabaseService.saveUserProfile(updated);
          return updated;
        }
        return u;
      })
    );

    addAuditEntry('OUTLET_DELETED', L(`Admin deleted outlet: ${target.name} (${target.code})`, `অ্যাডমিন আউটলেট মুছে ফেলেছেন: ${target.name} (${target.code})`), target.name);
    showToast({ message: L(`Outlet "${target.name}" deleted and purged from active stations.`, `"${target.name}" আউটলেট মুছে সক্রিয় স্টেশন থেকে সরানো হয়েছে।`), type: 'info' });
  };

  const restoreDeletedOutlet = (outletId: string) => {
    const target = deletedOutlets.find((d) => d.id === outletId);
    if (!target) return;

    const restoredOutlet: BRACBankOutlet = {
      ...target,
      isActive: true,
      isSuspended: false,
      isDeleted: false,
      status: 'ACTIVE',
      deletedAt: undefined,
      deletedReason: undefined
    };

    setDeletedOutlets((prev) => prev.filter((d) => d.id !== outletId));
    setOutlets((prev) => [restoredOutlet, ...prev]);
    SupabaseService.saveOutlet(restoredOutlet);

    addAuditEntry('OUTLET_RESTORED', L(`Admin restored previously deleted outlet: ${target.name} (${target.code})`, `অ্যাডমিন আগে মুছে ফেলা আউটলেট পুনরুদ্ধার করেছেন: ${target.name} (${target.code})`), target.name);
    showToast({ message: L(`Outlet "${target.name}" restored to active directory!`, `"${target.name}" আউটলেট সক্রিয় ডিরেক্টরিতে পুনরুদ্ধার হয়েছে!`), type: 'success' });
  };

  const permanentlyPurgeDeletedOutlet = (outletId: string) => {
    setDeletedOutlets((prev) => prev.filter((d) => d.id !== outletId));
    showToast({ message: L('Deleted outlet record purged from archive.', 'মুছে ফেলা আউটলেটের রেকর্ড আর্কাইভ থেকে সরানো হয়েছে।'), type: 'info' });
  };

  const transferAfoToOutlet = (
    userId: string,
    targetOutletId: string,
    options?: { revokePreviousOutletAccess?: boolean; adminNote?: string }
  ) => {
    const user = users.find((u) => u.id === userId);
    if (!user) {
      return { success: false, message: L('User officer not found.', 'ব্যবহারকারী অফিসার পাওয়া যায়নি।') };
    }

    const targetOutlet = outlets.find((o) => o.id === targetOutletId);
    if (!targetOutlet) {
      return { success: false, message: L('Target outlet station not found.', 'লক্ষ্য আউটলেট স্টেশন পাওয়া যায়নি।') };
    }

    const previousOutletId = user.outletId;
    const previousOutletName = user.outletName;
    const previousOutletCode = user.outletCode;

    const shouldRevoke = options?.revokePreviousOutletAccess ?? true;
    const adminNote = options?.adminNote?.trim() || L('Administrative station transfer & operational reassignment.', 'প্রশাসনিক স্টেশন বদলি ও কার্যক্রম পুনর্নির্ধারণ।');

    const transferRecord: AfoTransferRecord = {
      id: createUniqueId('TRF'),
      userId: user.id,
      userName: user.fullName,
      userEmployeeId: user.employeeId,
      userAvatarUrl: user.avatarUrl,
      userEmail: user.email,
      userPhone: user.phone,
      fromOutletId: previousOutletId,
      fromOutletName: previousOutletName,
      fromOutletCode: previousOutletCode,
      fromOutletAddress: user.outletLocation || '',
      toOutletId: targetOutlet.id,
      toOutletName: targetOutlet.name,
      toOutletCode: targetOutlet.code,
      toOutletAddress: targetOutlet.address,
      transferredAt: new Date().toISOString(),
      transferredBy: currentAdmin?.fullName || L('Central Administrator', 'সেন্ট্রাল অ্যাডমিনিস্ট্রেটর'),
      revokePreviousOutletAccess: shouldRevoke,
      adminNote
    };

    setAfoTransfers((prev) => [transferRecord, ...prev]);

    const oldPrevList = user.previousOutletIds || [];
    const updatedPrevList = oldPrevList.includes(previousOutletId) ? oldPrevList : [...oldPrevList, previousOutletId];

    const updatedUser: UserProfile = {
      ...user,
      outletId: targetOutlet.id,
      outletName: targetOutlet.name,
      outletCode: targetOutlet.code,
      outletLocation: targetOutlet.address,
      supervisorName: targetOutlet.managerName,
      previousOutletIds: updatedPrevList,
      previousOutletAccessRevoked: shouldRevoke,
      lastTransferDate: new Date().toISOString(),
      transferHistory: [transferRecord, ...(user.transferHistory || [])]
    };

    setUsers((prev) => prev.map((u) => (u.id === userId ? updatedUser : u)));
        SupabaseService.saveUserProfile(updatedUser);

    if (currentUser?.id === userId) {
      setCurrentUser(updatedUser);
    }

    // Send direct notification to AFO
    sendNotificationNote({
      title: L('📋 Official Station Transfer Order', '📋 অফিসিয়াল স্টেশন বদলির আদেশ'),
      message: L(`You have been officially transferred to ${targetOutlet.name} (${targetOutlet.code}). All station workflows, delivery logs, and KYC registers are now connected to your new station. ${shouldRevoke ? 'Prior station credentials and access tokens have been securely revoked by Central Administration.' : ''}`, `আপনাকে আনুষ্ঠানিকভাবে ${targetOutlet.name} (${targetOutlet.code})-এ বদলি করা হয়েছে। সব স্টেশন কার্যক্রম, ডেলিভারি লগ ও KYC রেজিস্টার এখন আপনার নতুন স্টেশনের সাথে যুক্ত। ${shouldRevoke ? 'সেন্ট্রাল প্রশাসন আগের স্টেশনের তথ্য ও অ্যাক্সেস টোকেন নিরাপদে বাতিল করেছে।' : ''}`),
      type: 'ADMIN_NOTE',
      priority: 'HIGH',
      targetUserId: user.id,
      targetOutletId: targetOutlet.id,
      targetAudience: 'USER_ONLY',
      linkTab: 'dashboard'
    });

    // Also send station mail memo
    sendMailMessage({
      recipientUserId: user.id,
      recipientOutletId: targetOutlet.id,
      subject: L(`OFFICIAL DIRECTIVE: Station Reassignment to ${targetOutlet.name}`, `অফিসিয়াল নির্দেশনা: ${targetOutlet.name}-এ স্টেশন পুনর্নির্ধারণ`),
      content: L(`Assalamu Alaikum ${user.fullName},\n\nThis is an official administrative directive from BRAC Bank Operations HQ. Your field deployment station has been transferred from "${previousOutletName}" to "${targetOutlet.name}" (${targetOutlet.code}).\n\nReporting Supervisor: ${targetOutlet.managerName}\nStation Address: ${targetOutlet.address}\n\nSecurity Directive: ${shouldRevoke ? 'Access to previous station ID has been permanently locked and revoked. You may continue to login using your existing credentials, with all permissions bound strictly to your new station.' : 'Station access updated.'}\n\nAdmin Remarks: ${adminNote}\n\nBest regards,\nHead of Branch Operations & Central Admin`, `আসসালামু আলাইকুম ${user.fullName},\n\nএটি BRAC ব্যাংক অপারেশনস হেড অফিসের একটি অফিসিয়াল প্রশাসনিক নির্দেশনা। আপনার ফিল্ড কর্মস্থল "${previousOutletName}" থেকে "${targetOutlet.name}" (${targetOutlet.code})-এ বদলি করা হয়েছে।\n\nরিপোর্টিং সুপারভাইজার: ${targetOutlet.managerName}\nস্টেশনের ঠিকানা: ${targetOutlet.address}\n\nনিরাপত্তা নির্দেশনা: ${shouldRevoke ? 'আগের স্টেশন আইডির অ্যাক্সেস স্থায়ীভাবে লক ও বাতিল করা হয়েছে। আপনি আপনার বিদ্যমান তথ্য দিয়ে লগইন চালিয়ে যেতে পারবেন, সব অনুমতি শুধু আপনার নতুন স্টেশনের সাথে যুক্ত থাকবে।' : 'স্টেশন অ্যাক্সেস আপডেট হয়েছে।'}\n\nঅ্যাডমিন মন্তব্য: ${adminNote}\n\nশুভেচ্ছান্তে,\nশাখা অপারেশনস প্রধান ও সেন্ট্রাল অ্যাডমিন`),
      priority: 'URGENT',
      category: 'DIRECT_MEMO'
    });

    addAuditEntry(
      'AFO_STATION_TRANSFERRED',
      L(`Admin transferred AFO ${user.fullName} (${user.employeeId}) from ${previousOutletName} to ${targetOutlet.name}. Prior station access revoked: ${shouldRevoke ? 'YES' : 'NO'}.`, `অ্যাডমিন AFO ${user.fullName} (${user.employeeId})-কে ${previousOutletName} থেকে ${targetOutlet.name}-এ বদলি করেছেন। আগের স্টেশন অ্যাক্সেস বাতিল: ${shouldRevoke ? 'হ্যাঁ' : 'না'}।`),
      targetOutlet.name
    );

    showToast({
      message: L(`AFO ${user.fullName} transferred to ${targetOutlet.name}! ${shouldRevoke ? 'Previous outlet access restricted.' : ''}`, `AFO ${user.fullName}-কে ${targetOutlet.name}-এ বদলি করা হয়েছে! ${shouldRevoke ? 'আগের আউটলেটের অ্যাক্সেস সীমাবদ্ধ করা হয়েছে।' : ''}`),
      type: 'success'
    });

    return {
      success: true,
      message: L(`AFO officer ${user.fullName} transferred to ${targetOutlet.name} successfully.`, `AFO অফিসার ${user.fullName}-কে সফলভাবে ${targetOutlet.name}-এ বদলি করা হয়েছে।`)
    };
  };

  const adminCreateAFO = (data: {
    fullName: string;
    email: string;
    phone: string;
    outletId: string;
    username?: string;
    password?: string;
    designation?: string;
    employeeId?: string;
    avatarUrl?: string;
    bloodGroup?: string;
    emergencyContact?: string;
    bio?: string;
  }) => {
    const cleanEmail = data.email.trim().toLowerCase();
    const cleanUsername = (data.username || data.fullName.toLowerCase().replace(/\s+/g, '_')).trim().toLowerCase();

    if (users.some((u) => u.email.toLowerCase() === cleanEmail || (u.username && u.username.toLowerCase() === cleanUsername))) {
      return { success: false, message: L('An officer with this email or username already exists.', 'এই ইমেইল বা ইউজারনেম দিয়ে ইতিমধ্যে একজন অফিসার আছেন।') };
    }

    const assignedOutlet = outlets.find((o) => o.id === data.outletId) || outlets[0];
    const generatedEmpId = data.employeeId || `EMP-BBL-${Math.floor(1000 + Math.random() * 9000)}`;
    // Admin-assigned PIN: the create form pre-fills a random PIN (shown
    // once to the admin); if none/invalid was supplied, generate one
    // here and return it so the caller can show it once. No defaults.
    const pinToSet = isValidPin(data.password) ? data.password.trim() : generateRandomPin();
    const generatedPin = isValidPin(data.password) ? undefined : pinToSet;

    const newOfficer: UserProfile = {
      id: createUniqueId('USR-AFO'),
      fullName: data.fullName.trim(),
      email: cleanEmail,
      phone: data.phone.trim(),
      username: cleanUsername,
      password: '',
      mustChangePin: true,
      avatarUrl: data.avatarUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
      outletId: assignedOutlet.id,
      outletName: assignedOutlet.name,
      outletCode: assignedOutlet.code,
      outletLocation: assignedOutlet.address,
      employeeId: generatedEmpId,
      designation: data.designation || 'Assistant Field Officer (AFO)',
      yearsOfService: 1,
      bio: data.bio || `Field Officer deployed at ${assignedOutlet.name}.`,
      bloodGroup: data.bloodGroup || 'B+',
      emergencyContact: data.emergencyContact || data.phone,
      supervisorName: assignedOutlet.managerName,
      role: 'USER',
      status: 'ACTIVE',
      createdAt: new Date().toISOString(),
      lastLoginAt: new Date().toISOString()
    };

    setUsers((prev) => [newOfficer, ...prev]);
    SupabaseService.saveUserProfile(newOfficer, { pin: pinToSet, mustChangePin: true });
    addAuditEntry(
      'AFO_CREATED_BY_ADMIN',
      L(`Admin enrolled new officer: ${newOfficer.fullName} (${newOfficer.employeeId}) at ${assignedOutlet.name}`, `অ্যাডমিন নতুন অফিসার নথিভুক্ত করেছেন: ${newOfficer.fullName} (${newOfficer.employeeId}), ${assignedOutlet.name}-এ`),
      assignedOutlet.name
    );
    showToast({ message: L(`AFO Officer ${newOfficer.fullName} registered successfully!`, `AFO অফিসার ${newOfficer.fullName} সফলভাবে নিবন্ধিত হয়েছেন!`), type: 'success' });
    return { success: true, message: L('Officer enrolled successfully.', 'অফিসার সফলভাবে নথিভুক্ত হয়েছেন।'), user: newOfficer, generatedPin };
  };

  const deleteUser = (userId: string) => {
    const target = users.find((u) => u.id === userId);
    if (!target) return;
    setUsers((prev) => prev.filter((u) => u.id !== userId));
    SupabaseService.deleteUserProfile(userId);
    addAuditEntry('USER_DELETED', L(`Admin deleted AFO account: ${target.fullName} (${target.employeeId})`, `অ্যাডমিন AFO অ্যাকাউন্ট মুছে ফেলেছেন: ${target.fullName} (${target.employeeId})`));
    showToast({ message: L(`AFO account "${target.fullName}" removed.`, `"${target.fullName}"-এর AFO অ্যাকাউন্ট সরানো হয়েছে।`), type: 'info' });
  };

  const toggleOutletStatus = (outletId: string) => {
    setOutlets((prev) =>
      prev.map((o) => {
        if (o.id === outletId) {
          const updated = { ...o, isActive: !o.isActive };
          addAuditEntry('OUTLET_STATUS_TOGGLE', L(`Outlet ${o.name} status set to ${updated.isActive ? 'ACTIVE' : 'INACTIVE'}`, `${o.name} আউটলেটের স্ট্যাটাস ${updated.isActive ? 'সক্রিয়' : 'নিষ্ক্রিয়'} করা হয়েছে`));
          return updated;
        }
        return o;
      })
    );
  };

  const updateGovernanceSettings = (updates: Partial<PortalGovernanceSettings>) => {
    setGovernanceSettings((prev) => {
      const next = { ...prev, ...updates };
      addAuditEntry('GOVERNANCE_SETTINGS_UPDATED', L(`Portal governance policies modified`, `পোর্টাল পরিচালনা নীতি পরিবর্তন করা হয়েছে`));
      return next;
    });
    showToast({ message: L('Portal governance settings saved.', 'পোর্টাল পরিচালনা সেটিংস সংরক্ষিত হয়েছে।'), type: 'success' });
  };

  const updateAdminProfileAndCredentials = (updates: {
    username?: string;
    password?: string;
    fullName?: string;
    email?: string;
    phone?: string;
    avatarUrl?: string;
  }) => {
    if (!currentAdmin) return { success: false, message: L('No active admin session.', 'কোনো সক্রিয় অ্যাডমিন সেশন নেই।') };

    const cleanUsername = updates.username?.trim().toLowerCase();
    const cleanEmail = updates.email?.trim().toLowerCase();

    // Check duplicate username/email in other admins
    if (cleanUsername && admins.some((a) => a.id !== currentAdmin.id && a.username.toLowerCase() === cleanUsername)) {
      return { success: false, message: L('Username is already in use by another admin.', 'ইউজারনেমটি অন্য একজন অ্যাডমিন ব্যবহার করছেন।') };
    }
    if (cleanEmail && admins.some((a) => a.id !== currentAdmin.id && a.email.toLowerCase() === cleanEmail)) {
      return { success: false, message: L('Email is already in use by another admin.', 'ইমেইলটি অন্য একজন অ্যাডমিন ব্যবহার করছেন।') };
    }

    const updatedAdmin: AdminAccount = {
      ...currentAdmin,
      username: cleanUsername || currentAdmin.username,
      password: updates.password?.trim() || currentAdmin.password,
      pinHash: updates.password?.trim() || currentAdmin.pinHash,
      fullName: updates.fullName?.trim() || currentAdmin.fullName,
      email: cleanEmail || currentAdmin.email,
      phone: updates.phone?.trim() || currentAdmin.phone,
      avatarUrl: updates.avatarUrl || currentAdmin.avatarUrl
    };

    setAdmins((prev) => prev.map((a) => (a.id === currentAdmin.id ? updatedAdmin : a)));
    setCurrentAdmin(updatedAdmin);
    addAuditEntry('ADMIN_PROFILE_UPDATED', L(`Admin credentials/profile updated for ${updatedAdmin.fullName} (@${updatedAdmin.username})`, `${updatedAdmin.fullName}-এর অ্যাডমিন তথ্য/প্রোফাইল আপডেট হয়েছে (@${updatedAdmin.username})`));
    showToast({ message: L('Admin profile & credentials updated successfully!', 'অ্যাডমিন প্রোফাইল ও তথ্য সফলভাবে আপডেট হয়েছে!'), type: 'success' });
    return { success: true };
  };

  const updateUserPreferences = (updates: Partial<UserPreferences>) => {
    // If theme is changed, apply to documentElement immediately for instant response without frame lag
    if (updates.theme) {
      document.documentElement.classList.toggle('dark', updates.theme === 'dark');
      document.documentElement.classList.toggle('glass', updates.theme === 'glass');
      document.documentElement.classList.toggle('wooden', updates.theme === 'wooden');
    }
    setUserPreferences((prev) => {
      const next = { ...prev, ...updates };
      saveUserPreferences(next);
      return next;
    });
  };

  // Mail & Messages logic
    const sendMailMessage = (msg: {
    recipientUserId?: string;
    recipientOutletId?: string;
    subject: string;
    content: string;
    priority?: 'NORMAL' | 'IMPORTANT' | 'URGENT';
    category?: 'CIRCULAR' | 'OPERATION_UPDATE' | 'AUDIT_NOTICE' | 'DIRECT_MEMO';
  }) => {
    const senderName = currentAdmin?.fullName || currentUser?.fullName || L('Central Operations', 'সেন্ট্রাল অপারেশনস');
    const senderEmail = currentAdmin?.email || currentUser?.email || 'admin@bracbank.com';
    const senderRole = currentAdmin ? (currentAdmin.isMainAdmin ? 'ADMIN' : 'HEAD_OFFICE') : 'USER';
    
    const newMail: StationMailMessage = {
      id: createUniqueId('MAIL'),
      senderName,
      senderRole,
      senderEmail,
      recipientUserId: msg.recipientUserId || 'ALL',
      recipientOutletId: msg.recipientOutletId || 'ALL',
      subject: msg.subject,
      content: msg.content,
      priority: msg.priority || 'NORMAL',
      category: msg.category || 'DIRECT_MEMO',
      isRead: false,
      timestamp: new Date().toISOString()
    };

    setMailMessages((prev) => [newMail, ...prev]);
    SupabaseService.saveMailMessage(newMail);
    addAuditEntry('MAIL_DISPATCHED', L(`Sent message: "${msg.subject}"`, `বার্তা পাঠানো হয়েছে: "${msg.subject}"`));
    showToast({ message: L('Mail / Memo dispatched successfully!', 'মেইল / মেমো সফলভাবে পাঠানো হয়েছে!'), type: 'success' });
  };

  const markMailAsRead = (id: string) => {
    setMailMessages((prev) => {
      const updated = prev.map((m) => (m.id === id ? { ...m, isRead: true } : m));
      const target = updated.find((m) => m.id === id);
      if (target) SupabaseService.saveMailMessage(target);
      return updated;
    });
  };

  const markAllMailAsRead = () => {
    setMailMessages((prev) => {
      const updated = prev.map((m) => ({ ...m, isRead: true }));
      updated.forEach((m, idx) => {
        if (!prev[idx].isRead) SupabaseService.saveMailMessage(m);
      });
      return updated;
    });
    showToast({ message: L('All messages marked as read.', 'সব বার্তা পঠিত হিসেবে চিহ্নিত করা হয়েছে।'), type: 'info' });
  };

  const deleteMailMessage = (id: string) => {
    setMailMessages((prev) => prev.filter((m) => m.id !== id));
    SupabaseService.deleteMailMessage(id);
    showToast({ message: L('Message removed from inbox.', 'বার্তা ইনবক্স থেকে সরানো হয়েছে।'), type: 'info' });
  };

  // Notifications logic
  const sendNotificationNote = (note: {
    title: string;
    message: string;
    type?: 'ADMIN_NOTE' | 'APPROVAL' | 'SYNC' | 'ALERT' | 'INFO';
    priority?: 'LOW' | 'MEDIUM' | 'HIGH';
    targetUserId?: string;
    targetOutletId?: string;
    targetAudience?: 'ADMIN_ONLY' | 'USER_ONLY' | 'ALL';
    linkTab?: string;
  }) => {
    const newNotification: StationNotification = {
      id: createUniqueId('NOTIF'),
      title: note.title,
      message: note.message,
      type: note.type || 'ADMIN_NOTE',
      priority: note.priority || 'HIGH',
      targetUserId: note.targetUserId || 'ALL',
      targetOutletId: note.targetOutletId || 'ALL',
      targetAudience: note.targetAudience || 'ALL',
      isRead: false,
      timestamp: new Date().toISOString(),
      linkTab: note.linkTab || 'dashboard'
    };

    setNotifications((prev) => [newNotification, ...prev]);
    SupabaseService.saveNotification(newNotification);
    addAuditEntry('NOTIFICATION_BROADCAST', L(`Admin Note broadcasted: "${note.title}"`, `অ্যাডমিন নোট সম্প্রচার করা হয়েছে: "${note.title}"`));
    showToast({ message: L('Broadcast note sent to station notifications!', 'সম্প্রচার নোট স্টেশন নোটিফিকেশনে পাঠানো হয়েছে!'), type: 'success' });
  };

    const markNotificationAsRead = (id: string) => {
    setNotifications((prev) => {
      const updated = prev.map((n) => (n.id === id ? { ...n, isRead: true } : n));
      const target = updated.find((n) => n.id === id);
      if (target) SupabaseService.saveNotification(target);
      return updated;
    });
  };

    const markAllNotificationsAsRead = () => {
    if (authMode === 'USER' && currentUser) {
      setNotifications((prev) => {
        const updated = prev.map((n) => {
          if (n.targetAudience === 'ADMIN_ONLY') return n;
          if (n.targetUserId && n.targetUserId !== 'ALL') {
            const isUserMatch =
              n.targetUserId === currentUser.id ||
              (currentUser.username && n.targetUserId.toLowerCase() === currentUser.username.toLowerCase()) ||
              (currentUser.email && n.targetUserId.toLowerCase() === currentUser.email.toLowerCase());
            if (isUserMatch) return { ...n, isRead: true };
            return n;
          }
          if (n.targetOutletId && n.targetOutletId !== 'ALL') {
            if (n.targetOutletId === currentUser.outletId) return { ...n, isRead: true };
            return n;
          }
          return { ...n, isRead: true };
        });
        updated.forEach((n, idx) => {
          if (n.isRead && !prev[idx].isRead) SupabaseService.saveNotification(n);
        });
        return updated;
      });
    } else {
      setNotifications((prev) => {
        const updated = prev.map((n) => ({ ...n, isRead: true }));
        updated.forEach((n, idx) => {
          if (!prev[idx].isRead) SupabaseService.saveNotification(n);
        });
        return updated;
      });
    }
    showToast({ message: L('All notifications marked as read.', 'সব নোটিফিকেশন পঠিত হিসেবে চিহ্নিত করা হয়েছে।'), type: 'info' });
  };

    const clearNotifications = () => {
    if (authMode === 'USER' && currentUser) {
      setNotifications((prev) => {
        const remaining = prev.filter((n) => {
          if (n.targetAudience === 'ADMIN_ONLY') return true;
          if (n.targetUserId && n.targetUserId !== 'ALL') {
            const isUserMatch =
              n.targetUserId === currentUser.id ||
              (currentUser.username && n.targetUserId.toLowerCase() === currentUser.username.toLowerCase()) ||
              (currentUser.email && n.targetUserId.toLowerCase() === currentUser.email.toLowerCase());
            return !isUserMatch;
          }
          if (n.targetOutletId && n.targetOutletId !== 'ALL') {
            return n.targetOutletId !== currentUser.outletId;
          }
          return false;
        });
        const removedIds = new Set(remaining.map((n) => n.id));
        prev.forEach((n) => {
          if (!removedIds.has(n.id)) SupabaseService.deleteNotification(n.id);
        });
        return remaining;
      });
    } else {
      setNotifications((prev) => {
        prev.forEach((n) => SupabaseService.deleteNotification(n.id));
        return [];
      });
    }
    showToast({ message: L('Cleared notification center.', 'নোটিফিকেশন সেন্টার পরিষ্কার করা হয়েছে।'), type: 'info' });
  };

    const unreadMailCount = useMemo(() => {
    return mailMessages.filter((m) => {
      if (m.isRead) return false;
      if (authMode === 'USER' && currentUser) {
        if (m.recipientUserId && m.recipientUserId !== 'ALL') {
          const isUserMatch =
            m.recipientUserId === currentUser.id ||
            (currentUser.username && m.recipientUserId.toLowerCase() === currentUser.username.toLowerCase()) ||
            (currentUser.email && m.recipientUserId.toLowerCase() === currentUser.email.toLowerCase());
          if (!isUserMatch) return false;
        }
        if (m.recipientOutletId && m.recipientOutletId !== 'ALL') {
          if (m.recipientOutletId !== currentUser.outletId) return false;
        }
        return true;
      }
      // Admin: only count mail actually sent TO the admin, matching MailModal's inbox filter.
      return m.senderRole === 'USER';
    }).length;
  }, [mailMessages, authMode, currentUser]);

  const unreadNotificationsCount = useMemo(() => {
    return notifications.filter((n) => {
      if (n.isRead) return false;
      if (authMode === 'USER' && currentUser) {
        // Admin-only notifications must never show to regular users
        if (n.targetAudience === 'ADMIN_ONLY') return false;

        // If targeted to a specific user, strictly only that user can see it
        if (n.targetUserId && n.targetUserId !== 'ALL') {
          const isUserMatch =
            n.targetUserId === currentUser.id ||
            (currentUser.username && n.targetUserId.toLowerCase() === currentUser.username.toLowerCase()) ||
            (currentUser.email && n.targetUserId.toLowerCase() === currentUser.email.toLowerCase());
          if (!isUserMatch) return false;
        }

        // If targeted to a specific outlet, strictly only users of that outlet can see it
        if (n.targetOutletId && n.targetOutletId !== 'ALL') {
          if (n.targetOutletId !== currentUser.outletId) return false;
        }

        return true;
      }
      if (authMode === 'ADMIN' && currentAdmin) {
        if (n.targetAudience === 'USER_ONLY') return false;
        return true;
      }
      return true;
    }).length;
  }, [notifications, authMode, currentUser, currentAdmin]);

  // Cheque & Debit Card Registry operations
  const addChequeBookEntry = (data: {
    accountTitle: string;
    accountNumber: string;
    mobileNumber: string;
    receivedDate: string;
    leafCount: ChequeLeafCount;
    startCchNumber: string;
    endCchNumber: string;
    notes?: string;
  }): ChequeBookRecord => {
    const user = currentUser || {
      id: 'USR-AFO-001',
      fullName: 'Mohammad Ashiqul Islam',
      email: 'mdashiqislam2022@gmail.com',
      employeeId: 'EMP-BBL-7491',
      outletId: 'OUT-DHK-001',
      outletName: 'Motijheel Commercial SME Outlet'
    };

    const newRecord: ChequeBookRecord = {
      id: createUniqueId('REG-CHQ'),
      type: 'CHEQUE',
      accountTitle: data.accountTitle.trim(),
      accountNumber: data.accountNumber.trim(),
      mobileNumber: data.mobileNumber.trim(),
      receivedDate: data.receivedDate,
      leafCount: data.leafCount,
      startCchNumber: data.startCchNumber.trim(),
      endCchNumber: data.endCchNumber.trim(),
      outletId: user.outletId || 'OUT-DHK-001',
      outletName: user.outletName || 'Motijheel Commercial SME Outlet',
      userId: user.id,
      userName: user.fullName,
      status: 'RECEIVED',
      notes: data.notes,
      createdAt: new Date().toISOString()
    };

         setChequeCardEntries((prev) => [newRecord, ...prev]);
    SupabaseService.saveChequeCardEntry(newRecord);

    SupabaseService.saveAllAccount({
      id: `ALL-CARD-${newRecord.id}`,
      accountType: 'DEBIT_CARD',
      accountNumber: newRecord.accountNumber,
      accountTitle: newRecord.cardName,
      customerName: newRecord.cardName,
      mobileNumber: newRecord.mobileNumber,
      category: newRecord.cardType || 'DEBIT / CREDIT CARD',
      status: newRecord.status,
      outletId: newRecord.outletId,
      outletName: newRecord.outletName,
      userId: newRecord.userId,
      userName: newRecord.userName,
      isOutsideOutlet: false,
      sourceTable: 'cheque_card_registry',
      sourceId: newRecord.id,
      notes: newRecord.notes,
      createdAt: newRecord.createdAt,
      updatedAt: newRecord.createdAt
    });

    SupabaseService.saveAllAccount({
      id: `ALL-CHEQUE-${newRecord.id}`,
      accountType: 'CHEQUE',
      accountNumber: newRecord.accountNumber,
      accountTitle: newRecord.accountTitle,
      customerName: newRecord.accountTitle,
      mobileNumber: newRecord.mobileNumber,
      category: 'CHEQUE BOOK',
      status: newRecord.status,
      outletId: newRecord.outletId,
      outletName: newRecord.outletName,
      userId: newRecord.userId,
      userName: newRecord.userName,
      isOutsideOutlet: false,
      sourceTable: 'cheque_card_registry',
      sourceId: newRecord.id,
      notes: newRecord.notes,
      createdAt: newRecord.createdAt,
      updatedAt: newRecord.createdAt
    });

    // Also register in general submissions stream so dashboard syncs
    const newSubmission: WorkSubmission = {
      id: createUniqueId(`SUB-${new Date().getFullYear()}`),
      trackingNo: `BBL-CHQ-${Math.floor(10000 + Math.random() * 90000)}`,
      userId: user.id,
      userName: user.fullName,
      userEmail: user.email,
      employeeId: user.employeeId || 'EMP-BBL-7491',
      outletId: user.outletId || 'OUT-DHK-001',
      outletName: user.outletName || 'Motijheel Commercial SME Outlet',
      customerName: data.accountTitle,
      customerPhone: data.mobileNumber,
      customerNid: 'Verified in Core',
      accountOrCardNumber: data.accountNumber,
      serviceCategory: 'CHEQUE_BOOK_DISPATCH',
      status: 'RECEIVED_AT_OUTLET',
      chequeLeafCount: data.leafCount,
      chequeSerialStart: data.startCchNumber,
      chequeSerialEnd: data.endCchNumber,
      deliveryAcknowledgmentSigned: false,
      priorityLevel: 'NORMAL',
      notes: L(`Cheque Book Received (${data.leafCount} Leaves, ${data.startCchNumber} - ${data.endCchNumber})`, `চেক বই গৃহীত হয়েছে (${data.leafCount}টি পাতা, ${data.startCchNumber} - ${data.endCchNumber})`),
      submittedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      processedBy: user.fullName
    };
    setSubmissions((prev) => [newSubmission, ...prev]);
    SupabaseService.saveSubmission(newSubmission);

    addAuditEntry(
      'CHEQUE_BOOK_REGISTERED',
      L(`Received Cheque Book (${data.leafCount} LVS): ${data.accountTitle} (Acc: ${data.accountNumber}, CCH: ${data.startCchNumber} to ${data.endCchNumber})`, `চেক বই গৃহীত হয়েছে (${data.leafCount}টি পাতা): ${data.accountTitle} (অ্যাকাউন্ট: ${data.accountNumber}, CCH: ${data.startCchNumber} থেকে ${data.endCchNumber})`),
      user.outletName
    );

    try {
      confetti({ particleCount: 45, spread: 50, origin: { y: 0.8 } });
    } catch {}

    showToast({ message: L(`Cheque Book for "${data.accountTitle}" registered successfully!`, `"${data.accountTitle}"-এর চেক বই সফলভাবে নিবন্ধিত হয়েছে!`), type: 'success' });
    return newRecord;
  };

  const addDebitCardEntry = (data: {
    cardName: string;
    accountNumber: string;
    mobileNumber: string;
    receivedDate: string;
    cardType?: string;
    notes?: string;
  }): DebitCardRecord => {
    const user = currentUser || {
      id: 'USR-AFO-001',
      fullName: 'Mohammad Ashiqul Islam',
      email: 'mdashiqislam2022@gmail.com',
      employeeId: 'EMP-BBL-7491',
      outletId: 'OUT-DHK-001',
      outletName: 'Motijheel Commercial SME Outlet'
    };

    const newRecord: DebitCardRecord = {
      id: createUniqueId('REG-CRD'),
      type: 'CARD',
      cardName: data.cardName.trim(),
      accountNumber: data.accountNumber.trim(),
      mobileNumber: data.mobileNumber.trim(),
      receivedDate: data.receivedDate,
      cardType: data.cardType || 'VISA Contactless Debit',
      outletId: user.outletId || 'OUT-DHK-001',
      outletName: user.outletName || 'Motijheel Commercial SME Outlet',
      userId: user.id,
      userName: user.fullName,
      status: 'RECEIVED',
      notes: data.notes,
      createdAt: new Date().toISOString()
    };

    setChequeCardEntries((prev) => [newRecord, ...prev]);
    SupabaseService.saveChequeCardEntry(newRecord);

    // Also register in general submissions stream
    const newSubmission: WorkSubmission = {
      id: createUniqueId(`SUB-${new Date().getFullYear()}`),
      trackingNo: `BBL-CRD-${Math.floor(10000 + Math.random() * 90000)}`,
      userId: user.id,
      userName: user.fullName,
      userEmail: user.email,
      employeeId: user.employeeId || 'EMP-BBL-7491',
      outletId: user.outletId || 'OUT-DHK-001',
      outletName: user.outletName || 'Motijheel Commercial SME Outlet',
      customerName: data.cardName,
      customerPhone: data.mobileNumber,
      customerNid: 'Verified in Core',
      accountOrCardNumber: data.accountNumber,
      serviceCategory: 'DEBIT_CREDIT_CARD',
      status: 'RECEIVED_AT_OUTLET',
      deliveryAcknowledgmentSigned: false,
      priorityLevel: 'NORMAL',
      notes: L(`Debit Card Received for ${data.cardName} (Acc: ${data.accountNumber})`, `${data.cardName}-এর ডেবিট কার্ড গৃহীত হয়েছে (অ্যাকাউন্ট: ${data.accountNumber})`),
      submittedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      processedBy: user.fullName
    };
    setSubmissions((prev) => [newSubmission, ...prev]);
    SupabaseService.saveSubmission(newSubmission);

    addAuditEntry(
      'DEBIT_CARD_REGISTERED',
      L(`Received Debit Card: ${data.cardName} (Acc: ${data.accountNumber}, Mobile: ${data.mobileNumber})`, `ডেবিট কার্ড গৃহীত হয়েছে: ${data.cardName} (অ্যাকাউন্ট: ${data.accountNumber}, মোবাইল: ${data.mobileNumber})`),
      user.outletName
    );

    try {
      confetti({ particleCount: 45, spread: 50, origin: { y: 0.8 } });
    } catch {}

    showToast({ message: L(`Debit Card for "${data.cardName}" recorded successfully!`, `"${data.cardName}"-এর ডেবিট কার্ড সফলভাবে রেকর্ড হয়েছে!`), type: 'success' });
    return newRecord;
  };

    const updateChequeCardEntry = (updatedEntry: ChequeCardEntry) => {
    setChequeCardEntries((prev) =>
      prev.map((item) => (item.id === updatedEntry.id ? updatedEntry : item))
    );
    SupabaseService.saveChequeCardEntry(updatedEntry);

    SupabaseService.saveAllAccount({
      id: updatedEntry.type === 'CHEQUE'
        ? `ALL-CHEQUE-${updatedEntry.id}`
        : `ALL-CARD-${updatedEntry.id}`,
      accountType: updatedEntry.type === 'CHEQUE'
        ? 'CHEQUE'
        : 'DEBIT_CARD',
      accountNumber: updatedEntry.accountNumber,
      accountTitle:
        'accountTitle' in updatedEntry
          ? updatedEntry.accountTitle
          : updatedEntry.cardName,
      customerName:
        'accountTitle' in updatedEntry
          ? updatedEntry.accountTitle
          : updatedEntry.cardName,
      mobileNumber: updatedEntry.mobileNumber,
      category: updatedEntry.type === 'CHEQUE'
        ? 'CHEQUE BOOK'
        : updatedEntry.cardType || 'DEBIT / CREDIT CARD',
      status: updatedEntry.status,
      outletId: updatedEntry.outletId,
      outletName: updatedEntry.outletName,
      userId: updatedEntry.userId,
      userName: updatedEntry.userName,
      isOutsideOutlet: false,
      sourceTable: 'cheque_card_registry',
      sourceId: updatedEntry.id,
      notes: updatedEntry.notes,
      createdAt: updatedEntry.createdAt,
      updatedAt: new Date().toISOString()
    });
    addAuditEntry(
      'REGISTRY_ENTRY_UPDATED',
      L(`Updated details for ${updatedEntry.type === 'CHEQUE' ? 'Cheque Book' : 'Debit Card'} (${'accountTitle' in updatedEntry ? updatedEntry.accountTitle : updatedEntry.cardName})`, `${updatedEntry.type === 'CHEQUE' ? 'চেক বই' : 'ডেবিট কার্ড'}-এর বিবরণ আপডেট হয়েছে (${'accountTitle' in updatedEntry ? updatedEntry.accountTitle : updatedEntry.cardName})`)
    );
    showToast({ message: L('Entry updated successfully!', 'এন্ট্রি সফলভাবে আপডেট হয়েছে!'), type: 'success' });
  };

  const updateChequeCardStatus = (
    id: string,
    status: 'RECEIVED' | 'DELIVERED_TO_CUSTOMER' | 'RETURNED' | 'DESTROYED_EXPIRED',
    deliveryDate?: string,
    notes?: string,
       destructionData?: { destroyedAt?: string; destructionReason?: string },
    extraFields?: Record<string, any>
  ) => {
    let updatedToSave: ChequeCardEntry | null = null;
    setChequeCardEntries((prev) =>
      prev.map((item) => {
        if (item.id === id) {
          const updated = {
            ...item,
            status,
            deliveredAt:
              status === 'DELIVERED_TO_CUSTOMER'
                ? (deliveryDate || new Date().toISOString().split('T')[0])
                : undefined,
            destroyedAt:
              status === 'DESTROYED_EXPIRED'
                ? (destructionData?.destroyedAt || new Date().toISOString().split('T')[0])
                : undefined,
            destructionReason:
              status === 'DESTROYED_EXPIRED'
                ? (destructionData?.destructionReason || L('Expired: 90+ days pending without customer collection', 'মেয়াদোত্তীর্ণ: গ্রাহক সংগ্রহ না করায় ৯০+ দিন অপেক্ষমাণ ছিল'))
                : undefined,
                        notes: notes !== undefined ? notes : item.notes,
            ...(extraFields || {})
          };
          updatedToSave = updated;
          addAuditEntry(
            'REGISTRY_STATUS_CHANGED',
            L(`${item.type === 'CHEQUE' ? 'Cheque Book' : 'Debit Card'} (${'accountTitle' in item ? item.accountTitle : item.cardName}) marked as ${status}${deliveryDate ? ` (Delivery Date: ${deliveryDate})` : ''}${destructionData?.destroyedAt ? ` (Destroyed Date: ${destructionData.destroyedAt})` : ''}`, `${item.type === 'CHEQUE' ? 'চেক বই' : 'ডেবিট কার্ড'} (${'accountTitle' in item ? item.accountTitle : item.cardName}) ${bnStatusLabel(status)} হিসেবে চিহ্নিত হয়েছে${deliveryDate ? ` (হস্তান্তরের তারিখ: ${deliveryDate})` : ''}${destructionData?.destroyedAt ? ` (নষ্ট করার তারিখ: ${destructionData.destroyedAt})` : ''}`)
          );
          return updated;
        }
        return item;
      })
    );
    if (updatedToSave) {
      SupabaseService.saveChequeCardEntry(updatedToSave);
    }
    showToast({
      message: L(
        `Status updated to ${
          status === 'DELIVERED_TO_CUSTOMER'
            ? 'Delivered'
            : status === 'RECEIVED'
            ? 'Pending in Vault'
            : status === 'DESTROYED_EXPIRED'
            ? 'Marked as Destroyed (90+ Days Expired)'
            : status
        }`,
        `স্ট্যাটাস আপডেট হয়েছে: ${
          status === 'DELIVERED_TO_CUSTOMER'
            ? 'হস্তান্তরিত'
            : status === 'RECEIVED'
            ? 'ভল্টে অপেক্ষমাণ'
            : status === 'DESTROYED_EXPIRED'
            ? 'নষ্ট হিসেবে চিহ্নিত (৯০+ দিন মেয়াদোত্তীর্ণ)'
            : bnStatusLabel(status)
        }`
      ),
      type: 'success'
    });
  };

  const deleteChequeCardEntry = (id: string) => {
    setChequeCardEntries((prev) => prev.filter((item) => item.id !== id));
    SupabaseService.deleteChequeCardEntry(id);
  };

  const restoreChequeCardEntry = (entry: ChequeCardEntry) => {
    setChequeCardEntries((prev) => (prev.some((item) => item.id === entry.id) ? prev : [entry, ...prev]));
    SupabaseService.saveChequeCardEntry(entry);
  };

  // Loan Account CRUD Operations
    // Add a new Outlet Account
    const addOutletAccount = (data: {
    accountTitle: string;
    accountNumber: string;
    mobileNumber: string;
    accountType: string;
    accountHolderName: string;
    presentAddress: string;
    permanentAddress: string;
    sameAddress: boolean;
    openingDate: string;
    signatureDataUrl?: string;
  }) => {
    if (!currentUser) {
      showToast({
        message: L('Please log in to add an account.', 'অ্যাকাউন্ট যোগ করতে অনুগ্রহ করে লগইন করুন।'),
        type: 'error'
      });
      return;
    }

    const now = new Date().toISOString();

    const accountCategory =
      data.accountType === 'CAA' || data.accountType === 'CSTUG'
        ? 'CURRENT'
        : 'SAVINGS';

    const newAccount: AllAccountRecord = {
      id: createUniqueId('ALL-OUTLET'),

      accountType: accountCategory,
      accountNumber: data.accountNumber.trim(),
      accountTitle: data.accountTitle.trim(),
      customerName: data.accountHolderName.trim(),
      mobileNumber: data.mobileNumber.trim(),

      category: data.accountType,
      accountSchemeCode: data.accountType,
      accountHolderName: data.accountHolderName.trim(),

      presentAddress: data.presentAddress.trim(),
      permanentAddress: data.sameAddress
        ? data.presentAddress.trim()
        : data.permanentAddress.trim(),

            sameAddress: data.sameAddress,
      openingDate: data.openingDate,
      signatureDataUrl: data.signatureDataUrl,

      status: 'ACTIVE',

      outletId: currentUser.outletId,
      outletName: currentUser.outletName,
      userId: currentUser.id,
      userName: currentUser.fullName,

      isOutsideOutlet: false,

      sourceTable: 'manual_outlet_account',

      createdAt: now,
      updatedAt: now
    };

    setAllAccounts(prev => [newAccount, ...prev]);

    SupabaseService.saveAllAccount(newAccount);

        showToast({
      message: L('Outlet Account added successfully.', 'আউটলেট অ্যাকাউন্ট সফলভাবে যোগ হয়েছে।'),
      type: 'success'
    });
  };

      // Update Existing Retail Account
  const updateOutletAccount = async (
    accountId: string,
    data: {
      accountTitle: string;
      accountNumber: string;
      mobileNumber: string;
      accountType: string;
      accountHolderName: string;
      presentAddress: string;
      permanentAddress: string;
            sameAddress: boolean;
      openingDate: string;
      signatureDataUrl?: string;
    }
  ): Promise<boolean> => {
    const existingAccount = allAccounts.find(
      (account) =>
        account.id === accountId &&
        account.sourceTable === 'manual_outlet_account'
    );

    if (!existingAccount) {
      showToast({
        message: L('Retail Account not found.', 'রিটেইল অ্যাকাউন্ট পাওয়া যায়নি।'),
        type: 'error'
      });
      return false;
    }

    const accountCategory =
      data.accountType === 'CAA' || data.accountType === 'CSTUG'
        ? 'CURRENT'
        : 'SAVINGS';

    const updatedAccount: AllAccountRecord = {
      ...existingAccount,
      accountType: accountCategory,
      accountNumber: data.accountNumber.trim(),
      accountTitle: data.accountTitle.trim(),
      customerName: data.accountHolderName.trim(),
      mobileNumber: data.mobileNumber.trim(),
      category: data.accountType,
      accountSchemeCode: data.accountType,
      accountHolderName: data.accountHolderName.trim(),
      presentAddress: data.presentAddress.trim(),
      permanentAddress: data.sameAddress
        ? data.presentAddress.trim()
        : data.permanentAddress.trim(),
            sameAddress: data.sameAddress,
      openingDate: data.openingDate,
      signatureDataUrl:
        data.signatureDataUrl ?? existingAccount.signatureDataUrl,
      updatedAt: new Date().toISOString()
    };

    try {
      await SupabaseService.saveAllAccount(updatedAccount);

      setAllAccounts((prev) =>
        prev.map((account) =>
          account.id === accountId ? updatedAccount : account
        )
      );

      showToast({
        message: L('Retail Account updated successfully.', 'রিটেইল অ্যাকাউন্ট সফলভাবে আপডেট হয়েছে।'),
        type: 'success'
      });

      return true;
    } catch (error) {
      console.error('Retail Account update failed:', error);

      showToast({
        message: L('Account update failed. Please try again.', 'অ্যাকাউন্ট আপডেট ব্যর্থ হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।'),
        type: 'error'
      });

      return false;
    }
  };

  const addLoanRecord = (data: {
    accountTitle: string;
    customerName: string;
    mobileNumber: string;
    loanAccountNumber: string;
    loanAmount: number;
    monthlyInstallment: number;
    disbursementDate: string;
    interestRate: number;
    loanTenureYears: number;
    loanStatus?: LoanStatus;
    notes?: string;
  }): LoanAccountRecord => {
    const user = currentUser || {
      id: 'USR-AFO-001',
      fullName: 'Mohammad Ashiqul Islam',
      email: 'mdashiqislam2022@gmail.com',
      employeeId: 'EMP-BBL-7491',
      outletId: 'OUT-DHK-001',
      outletName: 'Motijheel Commercial SME Outlet'
    };

    const newRecord: LoanAccountRecord = {
      id: createUniqueId('LN-REC'),
      accountTitle: data.accountTitle.trim(),
      customerName: data.customerName.trim(),
      mobileNumber: data.mobileNumber.trim(),
      loanAccountNumber: data.loanAccountNumber.trim(),
      loanAmount: Number(data.loanAmount),
      monthlyInstallment: Number(data.monthlyInstallment),
      disbursementDate: data.disbursementDate,
      interestRate: Number(data.interestRate),
      loanTenureYears: Number(data.loanTenureYears),
      loanStatus: data.loanStatus || 'ACTIVE',
      outletId: user.outletId || 'OUT-DHK-001',
      outletName: user.outletName || 'Motijheel Commercial SME Outlet',
      userId: user.id,
      userName: user.fullName,
      notes: data.notes,
      createdAt: new Date().toISOString()
    };

        setLoanRecords((prev) => [newRecord, ...prev]);
    SupabaseService.saveLoanRecord(newRecord);

    SupabaseService.saveAllAccount({
      id: `ALL-LOAN-${newRecord.id}`,
      accountType: 'LOAN',
      accountNumber: newRecord.loanAccountNumber,
      accountTitle: newRecord.accountTitle,
      customerName: newRecord.customerName,
      mobileNumber: newRecord.mobileNumber,
      category: 'LOAN ACCOUNT',
      status: newRecord.loanStatus,
      outletId: newRecord.outletId,
      outletName: newRecord.outletName,
      userId: newRecord.userId,
      userName: newRecord.userName,
      isOutsideOutlet: false,
      loanAmount: newRecord.loanAmount,
      monthlyInstallment: newRecord.monthlyInstallment,
      disbursementDate: newRecord.disbursementDate,
      interestRate: newRecord.interestRate,
      loanTenureYears: newRecord.loanTenureYears,
      sourceTable: 'loan_records',
      sourceId: newRecord.id,
      notes: newRecord.notes,
      createdAt: newRecord.createdAt,
      updatedAt: newRecord.createdAt
    });

    addAuditEntry(
      'LOAN_ACCOUNT_REGISTERED',
      L(`Registered Loan Account: ${newRecord.accountTitle} (Loan Acc: ${newRecord.loanAccountNumber}, Amount: ৳${newRecord.loanAmount.toLocaleString()}, Tenure: ${newRecord.loanTenureYears}y @ ${newRecord.interestRate}%)`, `ঋণ অ্যাকাউন্ট নিবন্ধিত হয়েছে: ${newRecord.accountTitle} (ঋণ অ্যাকাউন্ট: ${newRecord.loanAccountNumber}, পরিমাণ: ৳${newRecord.loanAmount.toLocaleString()}, মেয়াদ: ${newRecord.loanTenureYears} বছর @ ${newRecord.interestRate}%)`),
      user.outletName
    );

    try {
      confetti({ particleCount: 45, spread: 50, origin: { y: 0.8 } });
    } catch {}

    showToast({ message: L(`Loan Account for "${data.accountTitle}" registered successfully!`, `"${data.accountTitle}"-এর ঋণ অ্যাকাউন্ট সফলভাবে নিবন্ধিত হয়েছে!`), type: 'success' });
    return newRecord;
  };

    const updateLoanRecord = (updatedRecord: LoanAccountRecord) => {
    const updatedAt = new Date().toISOString();

    const recordToSave = {
      ...updatedRecord,
      updatedAt
    };

    setLoanRecords((prev) =>
      prev.map((item) =>
        item.id === updatedRecord.id ? recordToSave : item
      )
    );

    SupabaseService.saveLoanRecord(recordToSave);

    SupabaseService.saveAllAccount({
      id: `ALL-LOAN-${recordToSave.id}`,
      accountType: 'LOAN',
      accountNumber: recordToSave.loanAccountNumber,
      accountTitle: recordToSave.accountTitle,
      customerName: recordToSave.customerName,
      mobileNumber: recordToSave.mobileNumber,
      category: 'LOAN ACCOUNT',
      status: recordToSave.loanStatus,
      outletId: recordToSave.outletId,
      outletName: recordToSave.outletName,
      userId: recordToSave.userId,
      userName: recordToSave.userName,
      isOutsideOutlet: false,
      loanAmount: recordToSave.loanAmount,
      monthlyInstallment: recordToSave.monthlyInstallment,
      disbursementDate: recordToSave.disbursementDate,
      interestRate: recordToSave.interestRate,
      loanTenureYears: recordToSave.loanTenureYears,
      sourceTable: 'loan_records',
      sourceId: recordToSave.id,
      notes: recordToSave.notes,
      createdAt: recordToSave.createdAt,
      updatedAt
    });
    addAuditEntry(
      'LOAN_ACCOUNT_UPDATED',
      L(`Updated loan record details for ${updatedRecord.accountTitle} (Loan Acc: ${updatedRecord.loanAccountNumber})`, `${updatedRecord.accountTitle}-এর ঋণ রেকর্ডের বিবরণ আপডেট হয়েছে (ঋণ অ্যাকাউন্ট: ${updatedRecord.loanAccountNumber})`)
    );
    showToast({ message: L('Loan record updated successfully!', 'ঋণ রেকর্ড সফলভাবে আপডেট হয়েছে!'), type: 'success' });
  };

  const deleteLoanRecord = (id: string) => {
    setLoanRecords((prev) => prev.filter((item) => item.id !== id));
    SupabaseService.deleteLoanRecord(id);
    showToast({ message: L('Loan account removed from registry.', 'ঋণ অ্যাকাউন্ট রেজিস্ট্রি থেকে সরানো হয়েছে।'), type: 'info' });
  };
  
  // Denomination Segregation Module — Customer Account (Savings/Current)
  const addCustomerAccount = (data: {
    accountNumber: string;
    accountTitle: string;
    mobileNumber: string;
    accountCategory: 'SAVINGS' | 'CURRENT';
  }): CustomerAccountRecord => {
    const user = currentUser || {
      id: 'USR-AFO-001',
      fullName: 'Mohammad Ashiqul Islam',
      outletId: 'OUT-DHK-001',
      outletName: 'Motijheel Commercial SME Outlet'
    };

        const newRecord: CustomerAccountRecord = {
      id: createUniqueId('CUST'),
      accountNumber: data.accountNumber.trim(),
      accountTitle: data.accountTitle.trim(),
      mobileNumber: data.mobileNumber.trim(),
      accountCategory: data.accountCategory,
      outletId: user.outletId || 'OUT-DHK-001',
      outletName: user.outletName || 'Motijheel Commercial SME Outlet',
      userId: user.id,
      userName: user.fullName,
      status: 'ACTIVE',
      createdAt: new Date().toISOString(),
      isOutsideOutlet: true
    };

        setCustomerAccounts((prev) => [newRecord, ...prev]);
    SupabaseService.saveCustomerAccount(newRecord);

    SupabaseService.saveAllAccount({
      id: `ALL-CUSTOMER-${newRecord.id}`,
      accountType: newRecord.accountCategory,
      accountNumber: newRecord.accountNumber,
      accountTitle: newRecord.accountTitle,
      customerName: newRecord.accountTitle,
      mobileNumber: newRecord.mobileNumber,
      category: newRecord.isOutsideOutlet
        ? 'EXTERNAL ACCOUNT'
        : newRecord.accountCategory,
      status: newRecord.status,
      outletId: newRecord.outletId,
      outletName: newRecord.outletName,
      userId: newRecord.userId,
      userName: newRecord.userName,
      isOutsideOutlet: newRecord.isOutsideOutlet === true,
      sourceTable: 'customer_accounts',
      sourceId: newRecord.id,
      notes: newRecord.notes,
      createdAt: newRecord.createdAt,
      updatedAt: newRecord.createdAt
    });
    addAuditEntry(
      'CUSTOMER_ACCOUNT_ADDED',
      L(`New ${data.accountCategory} account added: ${data.accountTitle} (Acc: ${data.accountNumber})`, `নতুন ${data.accountCategory} অ্যাকাউন্ট যোগ হয়েছে: ${data.accountTitle} (অ্যাকাউন্ট: ${data.accountNumber})`),
      user.outletName
    );
    showToast({ message: L(`Account for "${data.accountTitle}" added successfully!`, `"${data.accountTitle}"-এর অ্যাকাউন্ট সফলভাবে যোগ হয়েছে!`), type: 'success' });
    return newRecord;
  };

  // Denomination Segregation Module — Save Segregation Transaction
    const addSegregationRecord = (data: {
    transactionType: SegregationTransactionType;
    denominations: {
      note1: number; note2: number; note5: number; note10: number; note20: number;
      note50: number; note100: number; note200: number; note500: number; note1000: number;
    };
    totalReceivedAmount: number;
    chargeApplied: boolean;
    chargeAmount: number;
    returnAmount: number;
    actualAmount: number;
    linkedAccountSource: 'LOAN_ACCOUNT' | 'CHEQUE_CARD' | 'CUSTOMER_ACCOUNT';
    linkedAccountId: string;
    accountNumber: string;
        accountTitle: string;
    customerName: string;
    mobileNumber: string;
       bearerName?: string;
    notes?: string;
    crossOutletId?: string;
    crossOutletDirection?: 'HERE' | 'THERE';
    changeReceivedDenominations?: {
      note1: number; note2: number; note5: number; note10: number; note20: number;
      note50: number; note100: number; note200: number; note500: number; note1000: number;
    };
  }): DenominationSegregationRecord => {
    const user = currentUser || {
      id: 'USR-AFO-001',
      fullName: 'Mohammad Ashiqul Islam',
      outletId: 'OUT-DHK-001',
      outletName: 'Motijheel Commercial SME Outlet'
    };

    const crossOutlet = data.crossOutletId ? outlets.find((o) => o.id === data.crossOutletId) : undefined;

    const newRecord: DenominationSegregationRecord = {
      id: createUniqueId('SEG'),
      transactionType: data.transactionType,
      denominations: data.denominations,
      totalReceivedAmount: data.totalReceivedAmount,
      chargeApplied: data.chargeApplied,
      chargeAmount: data.chargeAmount,
      returnAmount: data.returnAmount,
      actualAmount: data.actualAmount,
      linkedAccountSource: data.linkedAccountSource,
      linkedAccountId: data.linkedAccountId,
      accountNumber: data.accountNumber,
      accountTitle: data.accountTitle,
      customerName: data.customerName,
      mobileNumber: data.mobileNumber,
                   bearerName: data.bearerName,
      changeReceivedDenominations: data.changeReceivedDenominations,
      outletId: user.outletId || 'OUT-DHK-001',
      outletName: user.outletName || 'Motijheel Commercial SME Outlet',
      userId: user.id,
      userName: user.fullName,
      notes: data.notes,
      crossOutletId: data.crossOutletId,
      crossOutletName: crossOutlet?.name,
      crossOutletDirection: data.crossOutletDirection,
      createdAt: new Date().toISOString()
    };

        setSegregationRecords((prev) => [newRecord, ...prev]);
    SupabaseService.saveSegregationRecord(newRecord);

            // "CHG" (Change/Vangti) transactions never touch Mother Amount, AFO Cash,
    // or Vault — they only rearrange denomination note counts. Skip all of that logic.
    if (data.transactionType !== 'CHG') {
      // Determine which outlet gets the NORMAL (full) effect, and which just gets
      // a plain Mother Amount deduction (cross-outlet bookkeeping-only adjustment)
      const isThere = data.crossOutletId && data.crossOutletDirection === 'THERE';
      const effectiveOutletId = isThere ? data.crossOutletId! : newRecord.outletId;
      const otherOutletId = data.crossOutletId
        ? (isThere ? newRecord.outletId : data.crossOutletId)
        : null;

      if (!data.crossOutletId) {
        // Normal (non cross-outlet) transaction: auto-adjust Mother Amount opposite
        // to vault movement, exactly as before.
        // CD/ID/LR/BC add cash TO the vault  -> that amount is deducted FROM Mother Amount
        // CW/LD  remove cash FROM the vault  -> that amount is added TO Mother Amount
        const latestMotherForSeg = motherAmounts
          .filter((m) => m.outletId === effectiveOutletId)
          .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0];
        const currentMotherForSeg = latestMotherForSeg?.amount || 0;
        const isCashOutType = data.transactionType === 'CW' || data.transactionType === 'LD';
        const updatedMotherForSeg = isCashOutType
          ? currentMotherForSeg + data.actualAmount
          : currentMotherForSeg - data.actualAmount;
        addMotherAmount({
          outletId: effectiveOutletId,
          amount: updatedMotherForSeg,
          note: L(`Auto-adjusted from ${data.transactionType} transaction (${data.accountTitle})`, `${data.transactionType} লেনদেন থেকে স্বয়ংক্রিয়ভাবে সমন্বয় হয়েছে (${data.accountTitle})`)
        });
      }

      // Cross-outlet bookkeeping adjustment: the OTHER outlet (the one that did NOT
      // physically hold the cash) only gets its Mother Amount reduced.
      // The EFFECTIVE outlet (which received the Total AFO Cash/Vault/Denomination
      // effect) gets NO Mother Amount change at all in a cross-outlet transaction.
            if (otherOutletId) {
        const latestMotherForOther = motherAmounts
          .filter((m) => m.outletId === otherOutletId)
          .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0];
        const currentMotherForOther = latestMotherForOther?.amount || 0;
        const isCashOutTypeForOther = data.transactionType === 'CW' || data.transactionType === 'LD';
        const updatedMotherForOther = isCashOutTypeForOther
          ? currentMotherForOther + data.actualAmount
          : currentMotherForOther - data.actualAmount;
        addMotherAmount({
          outletId: otherOutletId,
          amount: updatedMotherForOther,
          note: L(`Cross-outlet adjustment for ${data.transactionType} transaction (${data.accountTitle})`, `${data.transactionType} লেনদেনের জন্য অন্য আউটলেটের সাথে সমন্বয় (${data.accountTitle})`)
        });
      }
    }
    addAuditEntry(
      'DENOMINATION_SEGREGATION_SAVED',
      L(`Segregation (${data.transactionType}) saved for ${data.accountTitle} (Acc: ${data.accountNumber}) — Amount: ৳${data.actualAmount}${
        crossOutlet ? ` [Cross-Outlet: ${crossOutlet.name}, ${data.crossOutletDirection}]` : ''
      }`, `সেগ্রিগেশন (${data.transactionType}) সংরক্ষিত হয়েছে: ${data.accountTitle} (অ্যাকাউন্ট: ${data.accountNumber}) — পরিমাণ: ৳${data.actualAmount}${crossOutlet ? ` [অন্য আউটলেট: ${crossOutlet.name}, ${data.crossOutletDirection}]` : ''}`),
      user.outletName
    );
    try {
      confetti({ particleCount: 45, spread: 50, origin: { y: 0.8 } });
    } catch {}
       showToast({ message: L(`Transaction saved successfully for "${data.accountTitle}"!`, `"${data.accountTitle}"-এর লেনদেন সফলভাবে সংরক্ষিত হয়েছে!`), type: 'success' });
    return newRecord;
  };

  const updateSegregationNote = (id: string, note: string) => {
    setSegregationRecords((prev) => {
      const updated = prev.map((r) => (r.id === id ? { ...r, notes: note } : r));
      const record = updated.find((r) => r.id === id);
      if (record) SupabaseService.saveSegregationRecord(record);
      return updated;
    });
  };

  // Total Cash Analysis Module
  const addMotherAmount = (data: { outletId: string; amount: number; note?: string }): MotherAmountRecord => {
    const user = currentUser || { id: 'USR-AFO-001', fullName: 'Master Administrator' };
    const outlet = outlets.find((o) => o.id === data.outletId);
    const newRecord: MotherAmountRecord = {
      id: createUniqueId('MA'),
      outletId: data.outletId,
      outletName: outlet?.name || '',
      amount: data.amount,
      note: data.note,
      setByUserId: user.id,
      setByUserName: user.fullName,
      createdAt: new Date().toISOString()
    };
    setMotherAmounts((prev) => [newRecord, ...prev]);
    SupabaseService.saveMotherAmount(newRecord);
    addAuditEntry('MOTHER_AMOUNT_SET', L(`Mother Amount set to ৳${data.amount} for ${outlet?.name}`, `${outlet?.name}-এর জন্য মাদার অ্যামাউন্ট ৳${data.amount} নির্ধারণ করা হয়েছে`), outlet?.name);
    showToast({ message: L(`Mother Amount updated for ${outlet?.name}.`, `${outlet?.name}-এর মাদার অ্যামাউন্ট আপডেট হয়েছে।`), type: 'success' });
    return newRecord;
  };

  const addOutletTransfer = (data: { outletId: string; amount: number; note?: string }): OutletTransferRecord => {
    const user = currentUser || { id: 'USR-AFO-001', fullName: 'Master Administrator' };
    const outlet = outlets.find((o) => o.id === data.outletId);
    const newRecord: OutletTransferRecord = {
      id: createUniqueId('TR'),
      outletId: data.outletId,
      outletName: outlet?.name || '',
      amount: data.amount,
      note: data.note,
      setByUserId: user.id,
      setByUserName: user.fullName,
      createdAt: new Date().toISOString()
    };
    setOutletTransfers((prev) => [newRecord, ...prev]);
    SupabaseService.saveOutletTransfer(newRecord);
    addAuditEntry('OUTLET_TRANSFER_ADDED', L(`Transfer entry of ৳${data.amount} added for ${outlet?.name}`, `${outlet?.name}-এর জন্য ৳${data.amount} ট্রান্সফার এন্ট্রি যোগ হয়েছে`), outlet?.name);
    showToast({ message: L(`Transfer entry added for ${outlet?.name}.`, `${outlet?.name}-এর জন্য ট্রান্সফার এন্ট্রি যোগ হয়েছে।`), type: 'success' });
    return newRecord;
  };

  const addOutletVault = (data: { outletId: string; amount: number; note?: string }): OutletVaultRecord => {
    const user = currentUser || { id: 'USR-AFO-001', fullName: 'Master Administrator' };
    const outlet = outlets.find((o) => o.id === data.outletId);
    const newRecord: OutletVaultRecord = {
      id: createUniqueId('VT'),
      outletId: data.outletId,
      outletName: outlet?.name || '',
      amount: data.amount,
      note: data.note,
      setByUserId: user.id,
      setByUserName: user.fullName,
      createdAt: new Date().toISOString()
    };
    setOutletVaults((prev) => [newRecord, ...prev]);
    SupabaseService.saveOutletVault(newRecord);
    addAuditEntry('OUTLET_VAULT_SET', L(`Vault Amount set to ৳${data.amount} for ${outlet?.name}`, `${outlet?.name}-এর জন্য ভল্ট অ্যামাউন্ট ৳${data.amount} নির্ধারণ করা হয়েছে`), outlet?.name);
    showToast({ message: L(`Vault Amount updated for ${outlet?.name}.`, `${outlet?.name}-এর ভল্ট অ্যামাউন্ট আপডেট হয়েছে।`), type: 'success' });
    return newRecord;
  };
  
  const addDenominationAdjustment = (data: {
    outletId: string;
    denomKey: string;
    denomValue: number;
    newCount: number;
  }): DenominationAdjustmentRecord => {
    const user = currentUser || currentAdmin || { id: 'USR-ADMIN-001', fullName: 'Master Administrator' };
    const outlet = outlets.find((o) => o.id === data.outletId);

    const previousCount = segregationRecords
      .filter((r) => {
        const effectiveId = r.crossOutletDirection === 'THERE' && r.crossOutletId ? r.crossOutletId : r.outletId;
        return effectiveId === data.outletId;
      })
      .reduce((sum, r) => {
        if (r.transactionType === 'CHG') {
          return sum + ((r.changeReceivedDenominations as any)?.[data.denomKey] || 0) - ((r.denominations as any)?.[data.denomKey] || 0);
        }
        const sign = ['CD', 'ID', 'LR', 'BC'].includes(r.transactionType) ? 1 : -1;
        return sum + sign * ((r.denominations as any)?.[data.denomKey] || 0);
      }, 0)
      + denominationAdjustments
        .filter((a) => a.outletId === data.outletId && a.denomKey === data.denomKey)
        .reduce((sum, a) => sum + (a.newCount - a.previousCount), 0);

    const changeAmount = (data.newCount - previousCount) * data.denomValue;

    const newRecord: DenominationAdjustmentRecord = {
      id: createUniqueId('DADJ'),
      outletId: data.outletId,
      outletName: outlet?.name || '',
      denomKey: data.denomKey,
      denomValue: data.denomValue,
      previousCount,
      newCount: data.newCount,
      changeAmount,
      setByUserId: user.id,
      setByUserName: user.fullName,
      createdAt: new Date().toISOString()
    };

    setDenominationAdjustments((prev) => [newRecord, ...prev]);
    SupabaseService.saveDenominationAdjustment(newRecord);
    addAuditEntry(
      'DENOMINATION_MANUALLY_ADJUSTED',
      L(`${data.denomKey} count for ${outlet?.name} changed from ${previousCount} to ${data.newCount} (৳${changeAmount >= 0 ? '+' : ''}${changeAmount.toLocaleString()})`, `${outlet?.name}-এর জন্য ${data.denomKey} সংখ্যা ${previousCount} থেকে ${data.newCount}-এ পরিবর্তন হয়েছে (৳${changeAmount >= 0 ? '+' : ''}${changeAmount.toLocaleString()})`),
      outlet?.name
    );
    showToast({ message: L(`${data.denomKey} updated for ${outlet?.name}.`, `${outlet?.name}-এর জন্য ${data.denomKey} আপডেট হয়েছে।`), type: 'success' });
    return newRecord;
  };
  
  // Note & Rule Module
  const addNote = (data: { title: string; contentHtml: string; noteDate: string }): NoteRecord => {
    const user = currentUser || { id: 'USR-AFO-001', fullName: 'Ashiqul Islam', outletId: 'OUT-DHK-001', outletName: 'Kalaroa' };
    const newRecord: NoteRecord = {
      id: createUniqueId('NOTE'),
      outletId: user.outletId || '',
      outletName: user.outletName || '',
      userId: user.id,
      userName: user.fullName,
      title: data.title,
      contentHtml: data.contentHtml,
      noteDate: data.noteDate,
      createdAt: new Date().toISOString()
    };
    setNotes((prev) => [newRecord, ...prev]);
    SupabaseService.saveNote(newRecord);
    showToast({ message: L('Note saved successfully!', 'নোট সফলভাবে সংরক্ষিত হয়েছে!'), type: 'success' });
    return newRecord;
  };

  const deleteNote = (id: string) => {
    setNotes((prev) => prev.filter((n) => n.id !== id));
    SupabaseService.deleteNote(id);
    showToast({ message: L('Note deleted.', 'নোট মুছে ফেলা হয়েছে।'), type: 'info' });
  };
    const updateNote = (id: string, data: { title: string; contentHtml: string; noteDate: string }) => {
    setNotes((prev) =>
      prev.map((n) => {
        if (n.id !== id) return n;
        const updated = { ...n, title: data.title, contentHtml: data.contentHtml, noteDate: data.noteDate };
        SupabaseService.saveNote(updated);
        return updated;
      })
    );
    showToast({ message: L('Note updated successfully!', 'নোট সফলভাবে আপডেট হয়েছে!'), type: 'success' });
  };

  const addRule = (data: {
    title: string;
    sector: string;
    contentHtml: string;
    ruleDate: string;
    outletIds: string[];
  }): RuleRecord => {
    const user = currentUser || { id: 'USR-ADMIN-001', fullName: 'Master Administrator' };
    const newRecord: RuleRecord = {
      id: createUniqueId('RULE'),
      title: data.title,
      sector: data.sector,
      contentHtml: data.contentHtml,
      ruleDate: data.ruleDate,
      outletIds: data.outletIds,
      createdByUserId: user.id,
      createdByUserName: user.fullName,
      createdAt: new Date().toISOString()
    };
    setRules((prev) => [newRecord, ...prev]);
    SupabaseService.saveRule(newRecord);
    addAuditEntry('RULE_ADDED', L(`New rule "${data.title}" added for ${data.outletIds.length} outlet(s)`, `${data.outletIds.length}টি আউটলেটের জন্য নতুন নিয়ম "${data.title}" যোগ হয়েছে`));
    showToast({ message: L('Rule saved successfully!', 'নিয়ম সফলভাবে সংরক্ষিত হয়েছে!'), type: 'success' });
    return newRecord;
  };

  const updateRuleOutlets = (ruleId: string, outletIds: string[]) => {
    setRules((prev) =>
      prev.map((r) => {
        if (r.id !== ruleId) return r;
        const merged = Array.from(new Set([...r.outletIds, ...outletIds]));
        const updated = { ...r, outletIds: merged };
        SupabaseService.saveRule(updated);
        return updated;
      })
    );
    showToast({ message: L('Rule assigned to additional outlet(s).', 'নিয়মটি অতিরিক্ত আউটলেটে নির্ধারণ করা হয়েছে।'), type: 'success' });
  };
  
  const deleteRule = (id: string) => {
    setRules((prev) => prev.filter((r) => r.id !== id));
    SupabaseService.deleteRule(id);
    showToast({ message: L('Rule deleted.', 'নিয়ম মুছে ফেলা হয়েছে।'), type: 'info' });
  };
  
       const addCashTransfer = (data: { outletId: string; transferType: CashTransferType; amount: number; chargeAmount?: number; denominations?: DenominationCounts; note?: string; destinationOutletId?: string }): CashTransferRecord => {
    const user = currentUser || { id: 'USR-AFO-001', fullName: 'Master Administrator' };
    const outlet = outlets.find((o) => o.id === data.outletId);
    const destinationOutlet = data.destinationOutletId ? outlets.find((o) => o.id === data.destinationOutletId) : undefined;
        const newRecord: CashTransferRecord = {
      id: createUniqueId('CT'),
      transferType: data.transferType,
      amount: data.amount,
      chargeAmount: data.chargeAmount,
      denominations: data.denominations,
      outletId: data.outletId,
      outletName: outlet?.name || '',
      destinationOutletId: data.destinationOutletId,
      destinationOutletName: destinationOutlet?.name,
      userId: user.id,
      userName: user.fullName,
      note: data.note,
      createdAt: new Date().toISOString()
    };
    setCashTransfers((prev) => [newRecord, ...prev]);
    SupabaseService.saveCashTransfer(newRecord);

    // Move Money transfers are deducted directly from the outlet's current Mother Amount
    if (data.transferType === 'MOVE_MONEY') {
      const latestMother = motherAmounts
        .filter((m) => m.outletId === data.outletId)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0];
      const currentMotherAmount = latestMother?.amount || 0;
      addMotherAmount({
        outletId: data.outletId,
        amount: currentMotherAmount - data.amount,
        note: L(`Move Money transfer of ৳${data.amount}`, `৳${data.amount} মুভ মানি ট্রান্সফার`)
      });
    }
      
        // RTGS transfers move outlet cash INTO the Mother Amount (vault cash goes down, mother goes up)
    // If a charge is applied, only the amount AFTER deducting the charge is added to Mother Amount
    if (data.transferType === 'RTGS') {
      const rtgsChargeAmt = data.chargeAmount || 0;
      const rtgsNetAmount = data.amount - rtgsChargeAmt;
      const latestMotherRtgs = motherAmounts
        .filter((m) => m.outletId === data.outletId)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0];
      const currentMotherAmountRtgs = latestMotherRtgs?.amount || 0;
      addMotherAmount({
        outletId: data.outletId,
        amount: currentMotherAmountRtgs + rtgsNetAmount,
        note: rtgsChargeAmt > 0
          ? L(`RTGS transfer of ৳${data.amount} (Charge: ৳${rtgsChargeAmt}, Net: ৳${rtgsNetAmount})`, `৳${data.amount} RTGS ট্রান্সফার (চার্জ: ৳${rtgsChargeAmt}, নেট: ৳${rtgsNetAmount})`)
          : L(`RTGS transfer of ৳${data.amount}`, `৳${data.amount} RTGS ট্রান্সফার`)
      });
    }

    addAuditEntry(
      'CASH_TRANSFER_ADDED',
      L(`${data.transferType} transfer of ৳${data.amount} added for ${outlet?.name}${destinationOutlet ? ` → ${destinationOutlet.name}` : ''}`, `${outlet?.name}-এর জন্য ৳${data.amount} ${data.transferType} ট্রান্সফার যোগ হয়েছে${destinationOutlet ? ` → ${destinationOutlet.name}` : ''}`),
      outlet?.name
    );
    showToast({
      message: L(
        `${
          data.transferType === 'RTGS' ? 'RTGS' : data.transferType === 'MOVE_MONEY' ? 'Move Money' : 'Transfer to Outlet'
        } transfer saved.`,
        `${
          data.transferType === 'RTGS' ? 'RTGS' : data.transferType === 'MOVE_MONEY' ? 'মুভ মানি' : 'আউটলেটে ট্রান্সফার'
        } সংরক্ষিত হয়েছে।`
      ),
            type: 'success'
    });
    return newRecord;
  };

  const updateCashTransferNote = (id: string, note: string) => {
    setCashTransfers((prev) => {
      const updated = prev.map((t) => (t.id === id ? { ...t, note } : t));
      const record = updated.find((t) => t.id === id);
      if (record) SupabaseService.saveCashTransfer(record);
      return updated;
    });
  };
  
  const addSupportingRecord = (data: {
    fundingSource: SupportingFundingSource;
    denominations?: DenominationCounts;
    amount: number;
    recipientName: string;
    mobileNumber?: string;
    smeOfficerName?: string;
    accountNumber?: string;
    accountTitle?: string;
    purpose: string;
    supportingDate: string;
    outletId: string;
    notes?: string;
  }): SupportingRecord => {
    const user = currentUser || { id: 'USR-AFO-001', fullName: 'Master Administrator' };
    const outlet = outlets.find((o) => o.id === data.outletId);
    const newRecord: SupportingRecord = {
      id: createUniqueId('SUP'),
      fundingSource: data.fundingSource,
      denominations: data.fundingSource === 'CASH' ? data.denominations : undefined,
      amount: data.amount,
      recipientName: data.recipientName,
      mobileNumber: data.mobileNumber,
      smeOfficerName: data.smeOfficerName,
      accountNumber: data.accountNumber,
      accountTitle: data.accountTitle,
      purpose: data.purpose,
      supportingDate: data.supportingDate,
      status: 'PENDING',
      outletId: data.outletId,
      outletName: outlet?.name || '',
      userId: user.id,
      userName: user.fullName,
      notes: data.notes,
      createdAt: new Date().toISOString()
    };
    setSupportingRecords((prev) => [newRecord, ...prev]);
    SupabaseService.saveSupportingRecord(newRecord);

    if (data.fundingSource === 'BALANCE') {
      const latestMother = motherAmounts
        .filter((m) => m.outletId === data.outletId)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0];
      const currentMotherAmount = latestMother?.amount || 0;
      addMotherAmount({
        outletId: data.outletId,
        amount: currentMotherAmount - data.amount,
        note: L(`Supporting to ${data.recipientName} (Balance) - ৳${data.amount}`, `${data.recipientName}-কে সাপোর্টিং (ব্যালেন্স) - ৳${data.amount}`)
      });
    }

    addAuditEntry(
      'SUPPORTING_ADDED',
      L(`Supporting of ৳${data.amount} (${data.fundingSource}) given to ${data.recipientName} from ${outlet?.name}`, `${outlet?.name} থেকে ${data.recipientName}-কে ৳${data.amount} সাপোর্টিং দেওয়া হয়েছে (${data.fundingSource})`),
      outlet?.name
    );
    showToast({ message: L('Supporting record saved.', 'সাপোর্টিং রেকর্ড সংরক্ষিত হয়েছে।'), type: 'success' });
    return newRecord;
  };

    const markSupportingRecovered = (
    id: string,
    data: {
      recoveredFundingSource: SupportingFundingSource;
      recoveredDenominations?: DenominationCounts;
      recoveredAmount?: number;
    }
  ) => {
    const user = currentUser || { id: 'USR-AFO-001', fullName: 'Master Administrator' };
    const target = supportingRecords.find((r) => r.id === id);
    const recoveredAmt = data.recoveredFundingSource === 'CASH' ? (data.recoveredAmount || 0) : (target?.amount || 0);

    setSupportingRecords((prev) => {
      const updated = prev.map((r) =>
        r.id === id
          ? {
              ...r,
              status: 'RECOVERED' as SupportingStatus,
              recoveredAt: new Date().toISOString(),
              recoveredBy: user.fullName,
              recoveredFundingSource: data.recoveredFundingSource,
              recoveredDenominations: data.recoveredFundingSource === 'CASH' ? data.recoveredDenominations : undefined,
              recoveredAmount: recoveredAmt
            }
          : r
      );
      const record = updated.find((r) => r.id === id);
      if (record) SupabaseService.saveSupportingRecord(record);
      return updated;
    });

    // Balance recovery adds the amount back to Mother Amount only.
    // Cash recovery does NOT touch Mother Amount — it adds back to AFO Cash/Vault
    // via the recoveredDenominations, which OutletCashSummaryPanel & TotalCashAnalysisView read directly.
    if (data.recoveredFundingSource === 'BALANCE' && target) {
      const latestMother = motherAmounts
        .filter((m) => m.outletId === target.outletId)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0];
      const currentMotherAmount = latestMother?.amount || 0;
      addMotherAmount({
        outletId: target.outletId,
        amount: currentMotherAmount + (target.amount || 0),
        note: L(`Supporting recovered from ${target.recipientName} (Balance) + ৳${target.amount}`, `${target.recipientName}-এর কাছ থেকে সাপোর্টিং উদ্ধার হয়েছে (ব্যালেন্স) + ৳${target.amount}`)
      });
    }

    addAuditEntry(
      'SUPPORTING_RECOVERED',
      L(
        `Supporting of ৳${target?.amount || 0} to ${target?.recipientName || ''} marked recovered (${data.recoveredFundingSource}${
          data.recoveredFundingSource === 'CASH' ? ` - ৳${recoveredAmt}` : ''
        })`,
        `${target?.recipientName || ''}-কে দেওয়া ৳${target?.amount || 0} সাপোর্টিং উদ্ধার হিসেবে চিহ্নিত হয়েছে (${data.recoveredFundingSource}${
          data.recoveredFundingSource === 'CASH' ? ` - ৳${recoveredAmt}` : ''
        })`
      ),
      target?.outletName
    );
    showToast({ message: L('Supporting marked as recovered.', 'সাপোর্টিং উদ্ধার হিসেবে চিহ্নিত করা হয়েছে।'), type: 'success' });
  };

  const resetAllDemoData = () => {
    if (SupabaseService.isAvailable()) {
      SupabaseService.fetchAllData().then((cloudData) => {
        if (cloudData) {
          if (cloudData.outlets) setOutlets(cloudData.outlets);
          if (cloudData.users) setUsers(cloudData.users);
          if (cloudData.admins) setAdmins(cloudData.admins);
          if (cloudData.submissions) setSubmissions(cloudData.submissions);
          if (cloudData.chequeCardEntries) setChequeCardEntries(cloudData.chequeCardEntries);
          if (cloudData.loanRecords) setLoanRecords(cloudData.loanRecords);
          if (cloudData.mailMessages) setMailMessages(cloudData.mailMessages);
          if (cloudData.notifications) setNotifications(cloudData.notifications);
          if (cloudData.passwordResetRequests) setPasswordResetRequests(cloudData.passwordResetRequests);
          if (cloudData.afoTransfers) setAfoTransfers(cloudData.afoTransfers);
          if (cloudData.auditLogs) setAuditLogs(cloudData.auditLogs);
          if (cloudData.governanceSettings) setGovernanceSettings(cloudData.governanceSettings);
          if (cloudData.denominationAdjustments) setDenominationAdjustments(cloudData.denominationAdjustments);
        }
      }).catch((e) => console.warn('Supabase sync error:', e));
    }
    showToast({ message: L('Synchronized with Supabase Cloud Database.', 'Supabase ক্লাউড ডাটাবেসের সাথে সিঙ্ক হয়েছে।'), type: 'info' });
  };

  // Outlet-Based Data Scoping & Multi-Tenancy Architecture:
  // - For User Portal (AFO): Isolated by assigned Outlet ID/Name.
  //   Shared Outlet History: Automatically provides access to all past & current Cheques, Cards, Loans, and Work Submissions of the SAME outlet.
  // - For Admin Portal: Master global view across ALL outlets nationwide.
  const isUserPortal = authMode === 'USER' && !!currentUser && !currentAdmin;

    // Admin outlet-scoping: a delegated admin with assignedOutletIds only sees data for those outlets.
  // Master Admin, or a delegated admin with no outlet restriction, sees everything.
  const visibleOutlets = useMemo(() => {
    if (currentAdmin && !currentAdmin.isMainAdmin && currentAdmin.assignedOutletIds && currentAdmin.assignedOutletIds.length > 0) {
      return outlets.filter((o) => currentAdmin.assignedOutletIds!.includes(o.id));
    }
    return outlets;
  }, [outlets, currentAdmin]);

  const visibleUsers = useMemo(() => {
    if (currentAdmin && !currentAdmin.isMainAdmin && currentAdmin.assignedOutletIds && currentAdmin.assignedOutletIds.length > 0) {
      return users.filter((u) => currentAdmin.assignedOutletIds!.includes(u.outletId));
    }
    return users;
  }, [users, currentAdmin]);

  const scopedChequeCardEntries = useMemo(() => {
    if (isUserPortal && currentUser) {
      const userOutletId = (currentUser.outletId || '').trim().toLowerCase();
      const userOutletName = (currentUser.outletName || '').trim().toLowerCase();
      return chequeCardEntries.filter((e) => {
        const itemOutletId = (e.outletId || '').trim().toLowerCase();
        const itemOutletName = (e.outletName || '').trim().toLowerCase();
        return (
          (userOutletId && itemOutletId === userOutletId) ||
          (userOutletName && itemOutletName === userOutletName) ||
          (!itemOutletId && !userOutletId)
        );
      });
    }
    return chequeCardEntries;
  }, [chequeCardEntries, isUserPortal, currentUser]);

  const scopedLoanRecords = useMemo(() => {
    if (isUserPortal && currentUser) {
      const userOutletId = (currentUser.outletId || '').trim().toLowerCase();
      const userOutletName = (currentUser.outletName || '').trim().toLowerCase();
      return loanRecords.filter((e) => {
        const itemOutletId = (e.outletId || '').trim().toLowerCase();
        const itemOutletName = (e.outletName || '').trim().toLowerCase();
        return (
          (userOutletId && itemOutletId === userOutletId) ||
          (userOutletName && itemOutletName === userOutletName) ||
          (!itemOutletId && !userOutletId)
        );
      });
    }
    return loanRecords;
  }, [loanRecords, isUserPortal, currentUser]);

  const scopedSubmissions = useMemo(() => {
    if (isUserPortal && currentUser) {
      const userOutletId = (currentUser.outletId || '').trim().toLowerCase();
      const userOutletName = (currentUser.outletName || '').trim().toLowerCase();
      return submissions.filter((s) => {
        const itemOutletId = (s.outletId || '').trim().toLowerCase();
        const itemOutletName = (s.outletName || '').trim().toLowerCase();
        return (
          (userOutletId && itemOutletId === userOutletId) ||
          (userOutletName && itemOutletName === userOutletName) ||
          s.userId === currentUser.id
        );
      });
    }
    return submissions;
  }, [submissions, isUserPortal, currentUser]);

  // Filtered user submissions (Shared Outlet History for AFOs of the same outlet)
  const userSubmissions = useMemo(() => {
    if (!currentUser) return [];
    const userOutletId = (currentUser.outletId || '').trim().toLowerCase();
    const userOutletName = (currentUser.outletName || '').trim().toLowerCase();
    return submissions.filter((s) => {
      const itemOutletId = (s.outletId || '').trim().toLowerCase();
      const itemOutletName = (s.outletName || '').trim().toLowerCase();
      return (
        (userOutletId && itemOutletId === userOutletId) ||
        (userOutletName && itemOutletName === userOutletName) ||
        s.userId === currentUser.id
      );
    });
  }, [submissions, currentUser]);

  return (
    <AppContext.Provider
      value={{
        currentUser,
                currentUser,
        isCloudDataLoaded,
        currentAdmin,
        authMode,
                outlets: visibleOutlets,
        deletedOutlets,
               users: visibleUsers,
        admins,
        submissions: scopedSubmissions,
        userSubmissions,
        auditLogs,
        userPreferences,
        activeNavTab,
        setActiveNavTab,
        sectionAccess,
        isSectionEnabledForMe,
        setSectionAccess,
        resetSectionAccess,
        isSidebarOpen,
        setIsSidebarOpen,

        // Cheque & Card Registry
        chequeCardEntries: scopedChequeCardEntries,
        addChequeBookEntry,
        addDebitCardEntry,
        updateChequeCardEntry,
        updateChequeCardStatus,
        deleteChequeCardEntry,
        restoreChequeCardEntry,

        // Loan Account Registry
        loanRecords: scopedLoanRecords,
        loanAccounts: scopedLoanRecords,
        addLoanRecord,
        updateLoanRecord,
        deleteLoanRecord,

                // Denomination Segregation Module
               customerAccounts,
        allAccounts,
        addOutletAccount,
        updateOutletAccount,
        segregationRecords,
        addCustomerAccount,
        addSegregationRecord,
        updateSegregationNote,

                // Total Cash Analysis Module
        motherAmounts,
        outletTransfers,
        outletVaults,
        addMotherAmount,
        addOutletTransfer,
               denominationAdjustments,
        addDenominationAdjustment,

        // Note & Rule Module
                notes,
        rules,
        addNote,
        updateNote,
        deleteNote,
                addRule,
        updateRuleOutlets,
        deleteRule,
                       cashTransfers,
        addCashTransfer,
        updateCashTransferNote,
        supportingRecords,
        addSupportingRecord,
        markSupportingRecovered,
        
        // Add/Edit Entry Modal controls
        isAddEntryModalOpen,
        setIsAddEntryModalOpen,
        initialAddEntryType,
        editingChequeCardEntry,
        openAddEntryModal,
        openEditEntryModal,
        closeAddEntryModal,
        
        // Mail & Notifications
        mailMessages,
        unreadMailCount,
        sendMailMessage,
        sendStationMail: sendMailMessage,
        markMailAsRead,
        markAllMailAsRead,
        deleteMailMessage,

        notifications,
        unreadNotificationsCount,
        sendNotificationNote,
        markNotificationAsRead,
        markAllNotificationsAsRead,
        clearNotifications,
        
        // Governance & Admin Profile Management
        governanceSettings,
        updateGovernanceSettings,
        updateAdminProfileAndCredentials,

        // Password Reset Requests (Admin & User)
        passwordResetRequests,
        requestPasswordResetFromAdmin,
        resolvePasswordResetRequest,
        rejectPasswordResetRequest,
        cancelPasswordResetRequest,
        reopenPasswordResetRequest,
        adminUpdateUserProfile,

        // Auth functions and aliases
        loginUserWithCredentials,
        loginUser: loginUserWithCredentials,
        loginUserByEmail,
        loginWithGoogle: loginUserByEmail,
        signUpUser,
        signupWithGoogle: signUpUser,
        resolveLoginIdentifier,
        loginAdminByPin,
        loginAdminWithPin: loginAdminByPin,
        logout,
        isLoggingOut,
        loggingOutName,
        
        // User operations and aliases
        updateCurrentUserProfile,
        changeCurrentUserPin,
        createNewSubmission,
        submitWorkData: createNewSubmission,
        updateSubmissionStatus,
        updateUserPreferences,
        
        // Admin operations and aliases
        updateUserStatus,
        updateAdminProfile,
        updateUserOutletAssignment,
        transferAfoToOutlet,
        delegateAdminAccess,
        revokeAdminDelegation,
        addOutlet,
        addNewOutlet: addOutlet,
        updateOutlet,
        deleteOutlet,
        suspendOutlet,
        reactivateOutlet,
        restoreDeletedOutlet,
        permanentlyPurgeDeletedOutlet,
        toggleOutletStatus,
        adminCreateAFO,
        deleteUser,

        // Cross-Navigation between AFO, Outlets, and Transfers
        selectedOutletIdForNav,
        setSelectedOutletIdForNav,
        selectedUserIdForNav,
        setSelectedUserIdForNav,
        selectedAfoForTransfer,
        setSelectedAfoForTransfer,
        afoTransfers,
        afoTransferResetTrigger,
        triggerAfoTransferReset,
        outletSubView,
        setOutletSubView,
        afoSubView,
        setAfoSubView,
        navigateToOutlet,
        navigateToAfo,
        navigateToTransfer,
        refreshLiveMetrics,
        
        // Utils and aliases
        addAuditEntry,
        resetAllDemoData,
        resetDemoData: resetAllDemoData,
        toastMessage,
        setToast: showToast,
        showToast,
        addToast: showToast,
        clearToast
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
