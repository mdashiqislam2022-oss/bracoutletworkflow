export type Role = 'USER' | 'ADMIN' | 'DELEGATED_ADMIN';

export interface BRACBankOutlet {
  id: string;
  name: string;
  code: string;
  zone: string;
  district: string;
  division: string;
  managerName: string;
  contactNumber: string;
  address: string;
  isActive: boolean;
  isSuspended?: boolean;
  status?: 'ACTIVE' | 'SUSPENDED' | 'INACTIVE';
  suspendedAt?: string;
  suspendedReason?: string;
  isDeleted?: boolean;
  deletedAt?: string;
  deletedReason?: string;
  imageUrl?: string;
  email?: string;
  operatingHours?: string;
  establishedYear?: string;
  notes?: string;
}

export interface AfoTransferRecord {
  id: string;
  userId?: string;
  userName?: string;
  userEmployeeId?: string;
  userAvatarUrl?: string;
  userEmail?: string;
  userPhone?: string;
  fromOutletId: string;
  fromOutletName: string;
  fromOutletCode?: string;
  fromOutletAddress?: string;
  toOutletId: string;
  toOutletName: string;
  toOutletCode?: string;
  toOutletAddress?: string;
  transferredAt: string;
  transferredBy: string;
  revokePreviousOutletAccess: boolean;
  adminNote?: string;
}

export interface UserProfile {
  id: string;
  email: string;
  username?: string;
  // Transient only: never populated from the database and never stored
  // in plaintext. A PIN being set is passed to the set_user_pin RPC
  // (which hashes it); loaded profiles always carry password: ''.
  password?: string;
  // True when an admin created/reset this account's PIN; the user is
  // forced to choose a new PIN after logging in.
  mustChangePin?: boolean;
  fullName: string;
  phone: string;
  avatarUrl: string;
  outletId: string;
  outletName: string;
    outletCode?: string;
  outletLocation: string;
  district?: string;
  employeeId: string;
  designation: string;
  yearsOfService: number;
  birthday?: string; // YYYY-MM-DD, used by dashboard panda greeting
  joiningDate?: string; // YYYY-MM-DD
  personalLeaves?: { id: string; date: string; reason?: string }[];
  bio: string;
  bloodGroup: string;
  emergencyContact: string;
  emergencyPhone?: string;
  supervisorName: string;
  supervisor?: string;
  facebook?: string;
  instagram?: string;
  whatsapp?: string;
  socialLinks?: { id: string; platform: string; value: string }[];
  role: Role;
  status: 'ACTIVE' | 'SUSPENDED' | 'PENDING';
  needsResetLoginNotice?: boolean;
  previousOutletIds?: string[];
  previousOutletAccessRevoked?: boolean;
  lastTransferDate?: string;
  transferHistory?: AfoTransferRecord[];
  createdAt: string;
  lastLoginAt: string;
  isOnline?: boolean;
    lastSeenAt?: string;
}

export interface PasswordResetRequest {
  id: string;
  userId?: string;
  fullName: string;
  emailOrPhone: string;
  outletId?: string;
  outletName?: string;
  outletCode?: string;
  userNote?: string;
  requestedUsername?: string;
  // NOTE: no requestedPassword field — a requested PIN is never stored
  // in plaintext. Admin assigns a random PIN on approval instead.
  requestedAvatarUrl?: string;
  requestedAt: string;
  status: 'PENDING' | 'RESOLVED' | 'REJECTED' | 'CANCELLED';
  resolvedAt?: string;
  resolvedBy?: string;
  assignedUsername?: string;
  adminNote?: string;
}

export interface StationMailMessage {
  id: string;
  senderName: string;
  senderRole: 'ADMIN' | 'HEAD_OFFICE' | 'SYSTEM' | 'USER';
  senderEmail: string;
  recipientUserId?: string; // specific user ID or 'ALL'
  recipientOutletId?: string; // specific outlet ID or 'ALL'
  subject: string;
  content: string;
  priority: 'NORMAL' | 'IMPORTANT' | 'URGENT';
  category: 'CIRCULAR' | 'OPERATION_UPDATE' | 'AUDIT_NOTICE' | 'DIRECT_MEMO';
  isRead: boolean;
  timestamp: string;
}

export interface StationNotification {
  id: string;
  title: string;
  message: string;
  type: 'ADMIN_NOTE' | 'APPROVAL' | 'SYNC' | 'ALERT' | 'INFO';
  priority: 'LOW' | 'MEDIUM' | 'HIGH';
  targetUserId?: string; // specific user ID or 'ALL'
  targetOutletId?: string; // specific outlet ID or 'ALL'
  targetAudience?: 'ADMIN_ONLY' | 'USER_ONLY' | 'ALL';
  isRead: boolean;
  timestamp: string;
  linkTab?: string;
}

export interface AdminAccount {
  id: string;
  email: string;
  phone?: string;
  username: string;
  pinHash: string; // 4-digit PIN representation
  password?: string;
  fullName: string;
  avatarUrl: string;
  isMainAdmin: boolean;
  delegatedBy?: string;
  delegatedAt?: string;
  permissions: AdminPermission[];
  assignedOutletIds?: string[]; // Outlets this admin is scoped to. Empty/undefined = no outlet restriction (only relevant for delegated admins)
  status: 'ACTIVE' | 'SUSPENDED';
  createdAt: string;
  lastLoginAt: string;
  isOnline?: boolean;
  lastSeenAt?: string;
}

// Section-level permissions — each maps to one Admin Portal page.
// 'DELEGATION' is intentionally excluded: it can never be granted to a delegated admin.
export type AdminPermission = 
  | 'VIEW_ALL'
  | 'MANAGE_USERS'
  | 'DELEGATE_ADMINS'
  | 'EXPORT_DATA'
  | 'MODIFY_OUTLETS'
  | 'AUDIT_LOGS'
  | 'SYSTEM_CONFIG'
  | 'SECTION_DASHBOARD'
  | 'SECTION_AFO_DIRECTORY'
  | 'SECTION_AFO_TRANSFER'
  | 'SECTION_OUTLET_DETAILS'
  | 'SECTION_CASH_ANALYSIS'
  | 'SECTION_SETTINGS'
  | 'SECTION_SQL_RLS'
  | 'SECTION_SECTION_ACCESS';

export type ServiceCategory = 
  | 'CHEQUE_BOOK_DISPATCH'
  | 'DEBIT_CREDIT_CARD'
  | 'ACCOUNT_OPENING_DOCS'
  | 'LOAN_KYC_VERIFICATION'
  | 'REMITTANCE_CLEARANCE'
  | 'MERCHANT_POS_SERVICES';

export type ChequeLeafCount = number;
export type LoanStatus = 'ACTIVE' | 'CLOSED' | 'OVERDUE' | 'DEFAULTED';

export interface LoanAccountRecord {
  id: string;
  accountTitle: string; // Only alphabetic/word characters
  customerName: string;
  mobileNumber: string; // Only numbers
  loanAccountNumber: string; // Only numbers
  loanAmount: number; // Principal loan amount (Taka)
  monthlyInstallment: number; // Monthly EMI amount (Taka)
  disbursementDate: string; // Date loan taken (YYYY-MM-DD)
  interestRate: number; // Interest percentage %
  loanTenureYears: number; // Duration in years
  loanStatus: LoanStatus;
  outletId: string;
  outletName: string;
  userId: string;
  userName: string;
  notes?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface ChequeBookRecord {
  id: string;
  type: 'CHEQUE';
  accountTitle: string;
  accountNumber: string;
  mobileNumber: string;
  receivedDate: string; // YYYY-MM-DD
  leafCount: ChequeLeafCount;
  startCchNumber: string;
  endCchNumber: string;
  outletId: string;
  outletName: string;
  userId: string;
  userName: string;
  status: 'RECEIVED' | 'DELIVERED_TO_CUSTOMER' | 'RETURNED' | 'DESTROYED_EXPIRED';
  deliveredAt?: string;
  destroyedAt?: string;
  destructionReason?: string;
  notes?: string;
  createdAt: string;
}

export interface DebitCardRecord {
  id: string;
  type: 'CARD';
  cardName: string;
  accountNumber: string;
  mobileNumber: string;
  receivedDate: string; // YYYY-MM-DD
  cardType?: string;
  cardLast4?: string;
  cardNumber?: string;
    ccv?: string;
  outletId: string;
  outletName: string;
  userId: string;
  userName: string;
  status: 'RECEIVED' | 'DELIVERED_TO_CUSTOMER' | 'RETURNED' | 'DESTROYED_EXPIRED';
  deliveredAt?: string;
  destroyedAt?: string;
  destructionReason?: string;
  notes?: string;
  createdAt: string;
}

export type ChequeCardEntry = ChequeBookRecord | DebitCardRecord;

export type SubmissionStatus = 
  | 'RECEIVED_AT_OUTLET'
  | 'VERIFIED_AND_APPROVED'
  | 'DELIVERED_TO_CUSTOMER'
  | 'IN_TRANSIT_TO_HUB'
  | 'REJECTED_ACTION_REQUIRED';

export interface WorkSubmission {
  id: string;
  trackingNo: string;
  userId: string;
  userName: string;
  userEmail: string;
  employeeId: string;
  outletId: string;
  outletName: string;
  customerName: string;
  customerPhone: string;
  customerNid: string;
  accountOrCardNumber: string;
  serviceCategory: ServiceCategory;
  status: SubmissionStatus;
  
  // Specific category details
  chequeLeafCount?: number;
  chequeSerialStart?: string;
  chequeSerialEnd?: string;
  cardLast4Digits?: string;
  cardType?: 'VISA_DEBIT' | 'MASTERCARD_DEBIT' | 'CREDIT_GOLD' | 'CREDIT_PLATINUM' | 'UNIONPAY';
  
  deliveryAcknowledgmentSigned: boolean;
  priorityLevel: 'NORMAL' | 'URGENT' | 'HIGH_VALUE';
  notes: string;
  submittedAt: string;
  updatedAt: string;
  processedBy?: string;
}

export interface AuditLog {
  id: string;
  actorEmail: string;
  actorName: string;
  actorRole: Role;
  action: string;
  details: string;
  outletName?: string;
  ipAddress: string;
  timestamp: string;
}

export type SoundKey = 'login' | 'toast' | 'notification' | 'cardSwipe' | 'panda';
export type SoundChoice = 'default' | 'chime' | 'bell' | 'pop' | 'soft' | 'whoosh' | 'sunrise' | 'crystal' | 'harp' | 'piano' | 'marimba' | 'sparkle' | 'ocean' | 'forest' | 'royal' | 'dream' | 'morning' | 'golden' | 'silver' | 'welcome';
export interface SoundSetting { enabled: boolean; choice: SoundChoice; }
/** Login panda body parts that can each have their own touch sound. */
export type PandaPart = 'head' | 'ears' | 'cheek' | 'belly' | 'armL' | 'armR' | 'footL' | 'footR';
/** Cute panda touch sounds (Preferences → Sound → Panda Touch Sound). */
export type PandaSoundChoice = 'default' | 'squeak' | 'eep' | 'giggle' | 'boing' | 'bubble' | 'purr' | 'chirp' | 'mew' | 'hiccup' | 'snore' | 'yawn' | 'nom' | 'trill' | 'surprise' | 'tickle' | 'bounce' | 'sneeze' | 'kiss' | 'pawtap';
/** Swipe-related sounds (Preferences → Sound → Bank Card Swipe Sound). */
export type SwipeSoundChoice = 'default' | 'silk' | 'velvet' | 'paper' | 'plastic' | 'breeze' | 'wind' | 'swift' | 'slow' | 'double' | 'reverse' | 'feather' | 'glass' | 'satin' | 'deep' | 'flick' | 'flip' | 'shuffle' | 'premium' | 'magic';

/** Font choices (Preferences → Font Settings). */
/** A font catalog id from lib/userPreferences (legacy ids still accepted). */
export type FontChoice = string;
export type FontSizeChoice = 'small' | 'medium' | 'large';
/** Places whose font can be customized separately (never the whole site at once). */
export type FontTarget =
  | 'dashboard' | 'cheque_cards' | 'courier_section' | 'note_rule' | 'profile' | 'settings' | 'sidebar' | 'profileName'
  // Specific parts inside a section (Preferences → Font Settings → area):
  | 'dashboard.hero' | 'dashboard.heroKpi' | 'dashboard.calendar' | 'dashboard.bankCards'
  | 'dashboard.charts' | 'dashboard.loan' | 'dashboard.kpiCards' | 'dashboard.previews'
  | 'cheque_cards.header' | 'cheque_cards.list'
  | 'courier_section.header' | 'courier_section.stats' | 'courier_section.list'
  | 'note_rule.hero' | 'note_rule.toolbar' | 'note_rule.notes'
  | 'profile.hero' | 'profile.quick' | 'profile.form' | 'profile.social' | 'profile.leave'
  | 'settings.hero' | 'settings.cards'
  | 'sidebar.menu' | 'sidebar.bottom'
  | 'profileName.subtitle';
export interface FontSetting { choice: FontChoice; size: FontSizeChoice; }

export interface UserPreferences {
  theme: 'light' | 'dark' | 'glass' | 'sapphire' | 'system';
  language: 'en' | 'bn';
  emailNotifications: boolean;
  smsAlerts: boolean;
  soundEffects: boolean;
  compactView: boolean;
  notificationSound: boolean;
  toastPopups: boolean;
  pandaEnabled: boolean;
  pandaSpeech: boolean;
  cardAutoRotate: boolean;
  animationsEnabled: boolean;
  defaultSection: string;
  dailyReminder: boolean;
  sessionTimeoutMinutes: number; // 0 = never
  sidebarDefault: 'expanded' | 'collapsed';
  autoRefreshMinutes: number; // 0 = off
  hideMobileMiddle: boolean;
  workReminder: boolean;
  prayerNotification: boolean;
  pandaIntervalSeconds: number;
  welcomeMessage: boolean;
  toastDurationSeconds: number;
  officeEndTime: string; // 'HH:MM'
  sundayCourierReminder: boolean;
  sounds: Record<SoundKey, SoundSetting>;
  pandaPartSounds: Record<PandaPart, PandaSoundChoice>;
  cardSwipeSound: SwipeSoundChoice;
  courierPendingWarningDays: number; // pending this many days -> courier notification
  fontSettings: Record<FontTarget, FontSetting>;
}

export interface PortalGovernanceSettings {
  allowSelfRegistration: boolean;
  requirePinAuth: boolean;
  allowOfficerProfileEdit: boolean;
  requireOutletOnSignup: boolean;
  systemBroadcastNotice: string;
  systemBroadcastType: 'INFO' | 'WARNING' | 'ALERT';
  enableBroadcastBanner: boolean;
  allowDenominationManualEdit: boolean;
}

// ==================== Denomination Segregation Module ====================

export type SegregationTransactionType = 'CD' | 'CW' | 'ID' | 'LD' | 'LR' | 'BC' | 'CHG';

export interface DenominationCounts {
  note1: number;
  note2: number;
  note5: number;
  note10: number;
  note20: number;
  note50: number;
  note100: number;
  note200: number;
  note500: number;
  note1000: number;
}

export type LinkedAccountSource = 'LOAN_ACCOUNT' | 'CHEQUE_CARD' | 'CUSTOMER_ACCOUNT';

export interface CustomerAccountRecord {
  id: string;
  accountNumber: string;
  accountTitle: string;
  mobileNumber: string;
  accountCategory: 'SAVINGS' | 'CURRENT';
  outletId: string;
  outletName: string;
  userId: string;
  userName: string;
  status: 'ACTIVE' | 'INACTIVE';
  notes?: string;
  createdAt: string;
  isOutsideOutlet?: boolean;
}
export interface AllAccountRecord {
  id: string;
  accountType:
    | 'LOAN'
    | 'SAVINGS'
    | 'CURRENT'
    | 'CHEQUE'
    | 'DEBIT_CARD'
    | 'CREDIT_CARD';

  accountNumber: string;
  accountTitle: string;

  customerName?: string;
  mobileNumber?: string;

  category?: string;
  status?: string;

  outletId: string;
  outletName: string;

  userId?: string;
  userName?: string;

  isOutsideOutlet: boolean;

  loanAmount?: number;
  monthlyInstallment?: number;
  disbursementDate?: string;
  interestRate?: number;
  loanTenureYears?: number;

  sourceTable?: string;
  sourceId?: string;

   notes?: string;

  // Outlet Account Details
  accountSchemeCode?: string;
  accountHolderName?: string;
  presentAddress?: string;
  permanentAddress?: string;
   sameAddress?: boolean;
  openingDate?: string;

  // Signature file path in private Supabase Storage
  signaturePath?: string;

  createdAt: string;
  updatedAt: string;
}
export interface DenominationSegregationRecord {
  id: string;
  transactionType: SegregationTransactionType;
  denominations: DenominationCounts;
  changeReceivedDenominations?: DenominationCounts;
  totalReceivedAmount: number;
  chargeApplied: boolean;
  chargeAmount: number;
  returnAmount: number;
  actualAmount: number;
  linkedAccountSource: LinkedAccountSource;
  linkedAccountId: string;
  accountNumber: string;
  accountTitle: string;
    customerName: string;
  mobileNumber: string;
  bearerName?: string;
  outletId: string;
  outletName: string;
  userId: string;
  userName: string;
  notes?: string;
  crossOutletId?: string;
  crossOutletName?: string;
  crossOutletDirection?: 'HERE' | 'THERE';
  createdAt: string;
}

// ==================== Total Cash Analysis Module ====================

export interface MotherAmountRecord {
  id: string;
  outletId: string;
  outletName: string;
  amount: number;
  note?: string;
  setByUserId: string;
  setByUserName: string;
  createdAt: string;
}

export interface OutletTransferRecord {
  id: string;
  outletId: string;
  outletName: string;
  amount: number;
  note?: string;
  setByUserId: string;
  setByUserName: string;
  createdAt: string;
}

export interface OutletVaultRecord {
  id: string;
  outletId: string;
  outletName: string;
  amount: number;
  note?: string;
  setByUserId: string;
  setByUserName: string;
  createdAt: string;
}

// ==================== AFO Cash Transfer Module ====================

export type CashTransferType = 'RTGS' | 'MOVE_MONEY' | 'TRANSFER_TO_OUTLET';

export interface CashTransferRecord {
  id: string;
  transferType: CashTransferType;
  amount: number;
  chargeAmount?: number;
  denominations?: DenominationCounts;
  outletId: string;
  outletName: string;
  destinationOutletId?: string;
  destinationOutletName?: string;
  userId: string;
  userName: string;
  note?: string;
  createdAt: string;
}

// ==================== Supporting Module ====================

export type SupportingFundingSource = 'CASH' | 'BALANCE';
export type SupportingStatus = 'PENDING' | 'RECOVERED';

export interface SupportingRecord {
  id: string;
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
   status: SupportingStatus;
  recoveredAt?: string;
  recoveredBy?: string;
  recoveredFundingSource?: SupportingFundingSource;
  recoveredDenominations?: DenominationCounts;
  recoveredAmount?: number;
  outletId: string;
  outletName: string;
  userId: string;
  userName: string;
  notes?: string;
  createdAt: string;
}
// ==================== Note & Rule Module ====================

export interface NoteRecord {
  id: string;
  outletId: string;
  outletName: string;
  userId: string;
  userName: string;
  title: string;
  contentHtml: string;
  noteDate: string;
  createdAt: string;
}

export interface RuleRecord {
  id: string;
  title: string;
  sector: string;
  contentHtml: string;
  ruleDate: string;
  outletIds: string[];
  createdByUserId: string;
  createdByUserName: string;
  createdAt: string;
}

// ==================== Denomination Manual Adjustment Module ====================

export interface DenominationAdjustmentRecord {
  id: string;
  outletId: string;
  outletName: string;
  denomKey: string;
  denomValue: number;
  previousCount: number;
  newCount: number;
  changeAmount: number;
  setByUserId: string;
  setByUserName: string;
  createdAt: string;
}

// Admin-controlled enable/disable for user-portal sidebar sections.
// userId null = the all-users default; a per-user row overrides it.
// No row for a section means enabled.
export interface SectionAccessRecord {
  id: string;
  userId: string | null;
  sectionId: string;
  enabled: boolean;
  updatedAt?: string;
}
