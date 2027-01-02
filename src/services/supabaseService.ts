import { supabase, isSupabaseConfigured, supabaseUrl } from '../lib/supabase';
import {
  UserProfile,
  AdminAccount,
  BRACBankOutlet,
  WorkSubmission,
  AuditLog,
  StationMailMessage,
  StationNotification,
  ChequeCardEntry,
  ChequeBookRecord,
  DebitCardRecord,
  LoanAccountRecord,
  PasswordResetRequest,
  AfoTransferRecord,
        PortalGovernanceSettings,
  DenominationAdjustmentRecord,
   CustomerAccountRecord,
  AllAccountRecord,
  DenominationSegregationRecord,
    MotherAmountRecord,
  OutletTransferRecord,
    OutletVaultRecord,
  CashTransferRecord,
   NoteRecord,
  RuleRecord,
  SupportingRecord,
  SectionAccessRecord
} from '../types';

// UI language for user-visible error/alert text produced here.
// AppContext keeps this in sync with userPreferences.language.
let serviceLanguage: 'en' | 'bn' = 'en';
export const setSupabaseServiceLanguage = (language: string) => {
  serviceLanguage = language === 'bn' ? 'bn' : 'en';
};
const L = (en: string, bn: string): string => (serviceLanguage === 'bn' ? bn : en);

// Current Supabase Auth access token, tracked for the presence beacons
// below (they fire outside the supabase-js client, e.g. on tab close,
// so they cannot read the session themselves). Null when signed out;
// the beacons then fall back to the anon key.
let currentAccessToken: string | null = null;
if (supabase) {
  supabase.auth
    .getSession()
    .then(({ data }) => {
      currentAccessToken = data.session?.access_token || null;
    })
    .catch(() => {});
  supabase.auth.onAuthStateChange((_event, session) => {
    currentAccessToken = session?.access_token || null;
  });
}

// Result shapes of the security-definer auth RPCs (Security Step 3).
// These are the only pre-login database calls the client makes.
export interface ResolveLoginResult {
  kind: 'admin' | 'user' | null;
  auth_email?: string | null;
  username?: string | null;
  status?: string | null;
  locked_until?: string | null;
}

export interface ProvisionUserAuthResult {
  ok: boolean;
  code?: string | null;
  auth_email?: string | null;
  user_id?: string | null;
  username?: string | null;
  status?: string | null;
  locked_until?: string | null;
}

export interface SignupUserResult {
  ok: boolean;
  code?: 'created' | 'reactivated' | 'email_exists' | 'username_taken' | 'station_restricted' | 'invalid' | string | null;
  user_id?: string | null;
  outlet_id?: string | null;
  outlet_name?: string | null;
  outlet_code?: string | null;
  username?: string | null;
  employee_id?: string | null;
}

export interface RequestPasswordResetResult {
  ok: boolean;
  request_id?: string | null;
}
/**
 * Maps database snake_case or JSON record to TypeScript ChequeCardEntry
 */

export const mapDbToSectionAccess = (r: any): SectionAccessRecord => ({
  id: r.id,
  userId: r.user_id ?? null,
  sectionId: r.section_id,
  enabled: r.enabled !== false,
  updatedAt: r.updated_at
});

export const mapDbToChequeCardEntry = (row: any): ChequeCardEntry => {
  return {
    id: row.id,
    type: row.type || 'CHEQUE',
    accountNumber: row.account_number || '',
    mobileNumber: row.mobile_number || '',
    receivedDate: row.received_date || '',
    status: row.status || 'RECEIVED',
    outletId: row.outlet_id || '',
    outletName: row.outlet_name || '',
    userId: row.user_id,
    userName: row.user_name,
    deliveryDate: row.delivery_date || undefined,
    deliveredAt: row.delivered_at || undefined,
    deliveredToName: row.delivered_to_name || undefined,
    deliveredToPhone: row.delivered_to_phone || undefined,
    deliveredToRelation: row.delivered_to_relation || undefined,
    notes: row.notes || undefined,
    destroyedAt: row.destroyed_at || undefined,
    destructionReason: row.destruction_reason || undefined,
    createdAt: row.created_at || new Date().toISOString(),
    isLocked: row.is_locked || false,
    
    // Cheque-specific
    accountTitle: row.account_title || '',
    leafCount: row.leaf_count || 25,
    startCchNumber: row.start_cch_number || '',
    endCchNumber: row.end_cch_number || '',
    
       // Card-specific
    cardName: row.card_name || '',
    cardType: row.card_type || 'VISA Debit',
        cardLast4: row.card_last4 || '',
        cardNumber: row.card_number || '',
    ccv: row.ccv || ''
  } as ChequeCardEntry;
};

/**
 * Maps ChequeCardEntry to DB snake_case row
 */
export const mapChequeCardEntryToDb = (entry: ChequeCardEntry) => {
  const isCheque = entry.type === 'CHEQUE';
  const anyEntry = entry as any;
  return {
    id: entry.id,
    type: entry.type,
    account_number: entry.accountNumber,
    mobile_number: entry.mobileNumber,
    received_date: entry.receivedDate,
    status: entry.status,
    outlet_id: entry.outletId,
    outlet_name: entry.outletName,
    user_id: entry.userId,
    user_name: entry.userName,
    delivery_date: anyEntry.deliveryDate || entry.deliveredAt || null,
    delivered_at: entry.deliveredAt || null,
    delivered_to_name: anyEntry.deliveredToName || null,
    delivered_to_phone: anyEntry.deliveredToPhone || null,
    delivered_to_relation: anyEntry.deliveredToRelation || null,
    notes: entry.notes || null,
    destroyed_at: entry.destroyedAt || null,
    destruction_reason: entry.destructionReason || null,
    is_locked: anyEntry.isLocked || false,
    
    // Cheque specific
    account_title: isCheque ? (entry as ChequeBookRecord).accountTitle : null,
    leaf_count: isCheque ? (entry as ChequeBookRecord).leafCount : null,
    start_cch_number: isCheque ? (entry as ChequeBookRecord).startCchNumber : null,
    end_cch_number: isCheque ? (entry as ChequeBookRecord).endCchNumber : null,
    
       // Card specific
    card_name: !isCheque ? (entry as DebitCardRecord).cardName : null,
    card_type: !isCheque ? (entry as DebitCardRecord).cardType : null,
    card_last4: !isCheque ? ((entry as DebitCardRecord).cardLast4 || null) : null,
        card_number: !isCheque ? ((entry as DebitCardRecord).cardNumber || null) : null,
        ccv: !isCheque ? ((entry as DebitCardRecord).ccv || null) : null,
    
    updated_at: new Date().toISOString()
  };
};

/**
 * Maps DB row to LoanAccountRecord
 */
export const mapDbToLoanRecord = (row: any): LoanAccountRecord => {
  return {
    id: row.id,
    accountTitle: row.account_title || '',
    customerName: row.customer_name || '',
    mobileNumber: row.mobile_number || '',
    loanAccountNumber: row.loan_account_number || '',
    loanAmount: Number(row.loan_amount || 0),
    monthlyInstallment: Number(row.monthly_installment || 0),
    disbursementDate: row.disbursement_date || '',
    interestRate: Number(row.interest_rate || 0),
    loanTenureYears: Number(row.loan_tenure_years || 0),
    loanStatus: row.loan_status || 'ACTIVE',
    outletId: row.outlet_id || '',
    outletName: row.outlet_name || '',
    userId: row.user_id,
    userName: row.user_name,
    notes: row.notes || undefined,
    createdAt: row.created_at || new Date().toISOString(),
    updatedAt: row.updated_at || undefined
  };
};

/**
 * Maps LoanAccountRecord to DB row
 */
export const mapLoanRecordToDb = (record: LoanAccountRecord) => {
  return {
    id: record.id,
    account_title: record.accountTitle,
    customer_name: record.customerName,
    mobile_number: record.mobileNumber,
    loan_account_number: record.loanAccountNumber,
    loan_amount: record.loanAmount,
    monthly_installment: record.monthlyInstallment,
    disbursement_date: record.disbursementDate,
    interest_rate: record.interestRate,
    loan_tenure_years: record.loanTenureYears,
    loan_status: record.loanStatus,
    outlet_id: record.outletId,
    outlet_name: record.outletName,
    user_id: record.userId,
    user_name: record.userName,
    notes: record.notes || null,
    is_locked: (record as any).isLocked || false,
    updated_at: new Date().toISOString()
  };
};

/**
 * Maps DB row to CustomerAccountRecord
 */
export const mapDbToCustomerAccount = (row: any): CustomerAccountRecord => {
  return {
    id: row.id,
    accountNumber: row.account_number || '',
    accountTitle: row.account_title || '',
    mobileNumber: row.mobile_number || '',
    accountCategory: row.account_category || 'SAVINGS',
    outletId: row.outlet_id || '',
    outletName: row.outlet_name || '',
    userId: row.user_id,
    userName: row.user_name,
    status: row.status || 'ACTIVE',
    notes: row.notes || undefined,
    createdAt: row.created_at || new Date().toISOString(),
    isOutsideOutlet: row.is_outside_outlet || false
  };
};

export const mapDbToAllAccount = (row: any): AllAccountRecord => {
  return {
    id: row.id,
    accountType: row.account_type || 'SAVINGS',
    accountNumber: row.account_number || '',
    accountTitle: row.account_title || '',
    customerName: row.customer_name || '',
    mobileNumber: row.mobile_number || '',
    category: row.category || '',
    status: row.status || 'ACTIVE',
    outletId: row.outlet_id || '',
    outletName: row.outlet_name || '',
    userId: row.user_id,
    userName: row.user_name,
    isOutsideOutlet: row.is_outside_outlet || false,
    loanAmount: Number(row.loan_amount || 0),
    monthlyInstallment: Number(row.monthly_installment || 0),
    disbursementDate: row.disbursement_date || undefined,
    interestRate:
      row.interest_rate !== null && row.interest_rate !== undefined
        ? Number(row.interest_rate)
        : undefined,
    loanTenureYears:
      row.loan_tenure_years !== null && row.loan_tenure_years !== undefined
        ? Number(row.loan_tenure_years)
        : undefined,
        sourceTable: row.source_table || undefined,
    sourceId: row.source_id || undefined,
    notes: row.notes || undefined,

    // Outlet Account Details
    accountSchemeCode: row.account_scheme_code || undefined,
    accountHolderName: row.account_holder_name || undefined,
    presentAddress: row.present_address || undefined,
    permanentAddress: row.permanent_address || undefined,
       sameAddress: row.same_address ?? false,
    openingDate: row.opening_date || undefined,

    // Signature Storage Path
    signaturePath: row.signature_path || undefined,

    createdAt: row.created_at || new Date().toISOString(),
    updatedAt: row.updated_at || new Date().toISOString()
  };
};

/**
 * Maps CustomerAccountRecord to DB row
 */
export const mapCustomerAccountToDb = (record: CustomerAccountRecord) => {
  return {
    id: record.id,
    account_number: record.accountNumber,
    account_title: record.accountTitle,
    mobile_number: record.mobileNumber,
    account_category: record.accountCategory,
    outlet_id: record.outletId,
    outlet_name: record.outletName,
    user_id: record.userId,
    user_name: record.userName,
       status: record.status,
    notes: record.notes || null,
    is_outside_outlet: record.isOutsideOutlet || false,
    updated_at: new Date().toISOString()
  };
};
export const mapAllAccountToDb = (record: AllAccountRecord) => {
  return {
    id: record.id,
    account_type: record.accountType,
    account_number: record.accountNumber,
    account_title: record.accountTitle,
    customer_name: record.customerName || null,
    mobile_number: record.mobileNumber || null,
    category: record.category || null,
    status: record.status || null,
    outlet_id: record.outletId,
    outlet_name: record.outletName,
    user_id: record.userId || null,
    user_name: record.userName || null,
    is_outside_outlet: record.isOutsideOutlet || false,
    loan_amount: record.loanAmount || 0,
    monthly_installment: record.monthlyInstallment || 0,
    disbursement_date: record.disbursementDate || null,
    interest_rate: record.interestRate ?? null,
    loan_tenure_years: record.loanTenureYears ?? null,
        source_table: record.sourceTable || null,
    source_id: record.sourceId || null,
    notes: record.notes || null,

    // Outlet Account Details
    account_scheme_code: record.accountSchemeCode || null,
    account_holder_name: record.accountHolderName || null,
    present_address: record.presentAddress || null,
    permanent_address: record.permanentAddress || null,
        same_address: record.sameAddress ?? false,
    opening_date: record.openingDate || null,

    // Signature Storage Path
    signature_path: record.signaturePath || null,
    created_at: record.createdAt,
    updated_at: record.updatedAt || new Date().toISOString()
  };
};
/**
 * Maps DB row to DenominationSegregationRecord
 */
export const mapDbToSegregation = (row: any): DenominationSegregationRecord => {
  return {
    id: row.id,
    transactionType: row.transaction_type || 'CD',
    denominations: {
      note1: Number(row.note_1 || 0),
      note2: Number(row.note_2 || 0),
      note5: Number(row.note_5 || 0),
      note10: Number(row.note_10 || 0),
      note20: Number(row.note_20 || 0),
      note50: Number(row.note_50 || 0),
      note100: Number(row.note_100 || 0),
      note200: Number(row.note_200 || 0),
      note500: Number(row.note_500 || 0),
            note1000: Number(row.note_1000 || 0)
    },
    changeReceivedDenominations: row.change_note_1 !== undefined || row.change_note_1000 !== undefined ? {
      note1: Number(row.change_note_1 || 0),
      note2: Number(row.change_note_2 || 0),
      note5: Number(row.change_note_5 || 0),
      note10: Number(row.change_note_10 || 0),
      note20: Number(row.change_note_20 || 0),
      note50: Number(row.change_note_50 || 0),
      note100: Number(row.change_note_100 || 0),
      note200: Number(row.change_note_200 || 0),
      note500: Number(row.change_note_500 || 0),
      note1000: Number(row.change_note_1000 || 0)
    } : undefined,
    totalReceivedAmount: Number(row.total_received_amount || 0),
    chargeApplied: row.charge_applied || false,
    chargeAmount: Number(row.charge_amount || 0),
    returnAmount: Number(row.return_amount || 0),
    actualAmount: Number(row.actual_amount || 0),
        linkedAccountSource: row.linked_account_source || 'CUSTOMER_ACCOUNT',
    linkedAccountId: row.linked_account_id || '',
    accountNumber: row.account_number || '',
    accountTitle: row.account_title || '',
    customerName: row.customer_name || '',
    mobileNumber: row.mobile_number || '',
    bearerName: row.bearer_name || undefined,
    outletId: row.outlet_id || '',
    outletName: row.outlet_name || '',
       userId: row.user_id,
    userName: row.user_name,
    notes: row.notes || undefined,
    crossOutletId: row.cross_outlet_id || undefined,
    crossOutletName: row.cross_outlet_name || undefined,
    crossOutletDirection: row.cross_outlet_direction || undefined,
    createdAt: row.created_at || new Date().toISOString()
  };
};

/**
 * Maps DenominationSegregationRecord to DB row
 */
export const mapSegregationToDb = (record: DenominationSegregationRecord) => {
  return {
    id: record.id,
    transaction_type: record.transactionType,
    note_1: record.denominations.note1,
    note_2: record.denominations.note2,
    note_5: record.denominations.note5,
    note_10: record.denominations.note10,
    note_20: record.denominations.note20,
    note_50: record.denominations.note50,
    note_100: record.denominations.note100,
    note_200: record.denominations.note200,
    note_500: record.denominations.note500,
        note_1000: record.denominations.note1000,
    change_note_1: record.changeReceivedDenominations?.note1 || 0,
    change_note_2: record.changeReceivedDenominations?.note2 || 0,
    change_note_5: record.changeReceivedDenominations?.note5 || 0,
    change_note_10: record.changeReceivedDenominations?.note10 || 0,
    change_note_20: record.changeReceivedDenominations?.note20 || 0,
    change_note_50: record.changeReceivedDenominations?.note50 || 0,
    change_note_100: record.changeReceivedDenominations?.note100 || 0,
    change_note_200: record.changeReceivedDenominations?.note200 || 0,
    change_note_500: record.changeReceivedDenominations?.note500 || 0,
    change_note_1000: record.changeReceivedDenominations?.note1000 || 0,
    total_received_amount: record.totalReceivedAmount,
    charge_applied: record.chargeApplied,
    charge_amount: record.chargeAmount,
    return_amount: record.returnAmount,
    actual_amount: record.actualAmount,
        linked_account_source: record.linkedAccountSource,
    linked_account_id: record.linkedAccountId,
    account_number: record.accountNumber,
    account_title: record.accountTitle,
    customer_name: record.customerName,
    mobile_number: record.mobileNumber,
    bearer_name: record.bearerName || null,
       outlet_id: record.outletId,
    outlet_name: record.outletName,
    user_id: record.userId,
    user_name: record.userName,
        notes: record.notes || null,
    cross_outlet_id: record.crossOutletId || null,
    cross_outlet_name: record.crossOutletName || null,
    cross_outlet_direction: record.crossOutletDirection || null
  };
};
// ---------- Supporting Module ----------

export const mapDbToSupporting = (row: any): SupportingRecord => {
  return {
    id: row.id,
    fundingSource: row.funding_source || 'CASH',
    denominations: row.funding_source === 'CASH' ? {
      note1: Number(row.note_1 || 0),
      note2: Number(row.note_2 || 0),
      note5: Number(row.note_5 || 0),
      note10: Number(row.note_10 || 0),
      note20: Number(row.note_20 || 0),
      note50: Number(row.note_50 || 0),
      note100: Number(row.note_100 || 0),
      note200: Number(row.note_200 || 0),
      note500: Number(row.note_500 || 0),
      note1000: Number(row.note_1000 || 0)
    } : undefined,
    amount: Number(row.amount || 0),
    recipientName: row.recipient_name || '',
    mobileNumber: row.mobile_number || undefined,
    smeOfficerName: row.sme_officer_name || undefined,
    accountNumber: row.account_number || undefined,
    accountTitle: row.account_title || undefined,
    purpose: row.purpose || '',
    supportingDate: row.supporting_date || '',
        status: row.status || 'PENDING',
    recoveredAt: row.recovered_at || undefined,
    recoveredBy: row.recovered_by || undefined,
    recoveredFundingSource: row.recovered_funding_source || undefined,
    recoveredAmount: row.recovered_amount ? Number(row.recovered_amount) : undefined,
    recoveredDenominations: row.recovered_funding_source === 'CASH' ? {
      note1: Number(row.recovered_note_1 || 0),
      note2: Number(row.recovered_note_2 || 0),
      note5: Number(row.recovered_note_5 || 0),
      note10: Number(row.recovered_note_10 || 0),
      note20: Number(row.recovered_note_20 || 0),
      note50: Number(row.recovered_note_50 || 0),
      note100: Number(row.recovered_note_100 || 0),
      note200: Number(row.recovered_note_200 || 0),
      note500: Number(row.recovered_note_500 || 0),
      note1000: Number(row.recovered_note_1000 || 0)
    } : undefined,
    outletId: row.outlet_id || '',
    outletName: row.outlet_name || '',
    userId: row.user_id,
    userName: row.user_name,
    notes: row.notes || undefined,
    createdAt: row.created_at || new Date().toISOString()
  };
};

export const mapSupportingToDb = (record: SupportingRecord) => {
  return {
    id: record.id,
    funding_source: record.fundingSource,
    note_1: record.denominations?.note1 || 0,
    note_2: record.denominations?.note2 || 0,
    note_5: record.denominations?.note5 || 0,
    note_10: record.denominations?.note10 || 0,
    note_20: record.denominations?.note20 || 0,
    note_50: record.denominations?.note50 || 0,
    note_100: record.denominations?.note100 || 0,
    note_200: record.denominations?.note200 || 0,
    note_500: record.denominations?.note500 || 0,
    note_1000: record.denominations?.note1000 || 0,
    amount: record.amount,
    recipient_name: record.recipientName,
    mobile_number: record.mobileNumber || null,
    sme_officer_name: record.smeOfficerName || null,
    account_number: record.accountNumber || null,
    account_title: record.accountTitle || null,
    purpose: record.purpose || null,
    supporting_date: record.supportingDate,
       status: record.status,
    recovered_at: record.recoveredAt || null,
    recovered_by: record.recoveredBy || null,
    recovered_funding_source: record.recoveredFundingSource || null,
    recovered_amount: record.recoveredAmount || 0,
    recovered_note_1: record.recoveredDenominations?.note1 || 0,
    recovered_note_2: record.recoveredDenominations?.note2 || 0,
    recovered_note_5: record.recoveredDenominations?.note5 || 0,
    recovered_note_10: record.recoveredDenominations?.note10 || 0,
    recovered_note_20: record.recoveredDenominations?.note20 || 0,
    recovered_note_50: record.recoveredDenominations?.note50 || 0,
    recovered_note_100: record.recoveredDenominations?.note100 || 0,
    recovered_note_200: record.recoveredDenominations?.note200 || 0,
    recovered_note_500: record.recoveredDenominations?.note500 || 0,
    recovered_note_1000: record.recoveredDenominations?.note1000 || 0,
    outlet_id: record.outletId,
    outlet_name: record.outletName,
    user_id: record.userId,
    user_name: record.userName,
    notes: record.notes || null
  };
};

// ---------- Total Cash Analysis Module ----------

export const mapDbToMotherAmount = (row: any): MotherAmountRecord => ({
  id: row.id,
  outletId: row.outlet_id || '',
  outletName: row.outlet_name || '',
  amount: Number(row.amount || 0),
  note: row.note || undefined,
  setByUserId: row.set_by_user_id,
  setByUserName: row.set_by_user_name,
  createdAt: row.created_at || new Date().toISOString()
});

export const mapMotherAmountToDb = (record: MotherAmountRecord) => ({
  id: record.id,
  outlet_id: record.outletId,
  outlet_name: record.outletName,
  amount: record.amount,
  note: record.note || null,
  set_by_user_id: record.setByUserId,
  set_by_user_name: record.setByUserName
});

export const mapDbToOutletTransfer = (row: any): OutletTransferRecord => ({
  id: row.id,
  outletId: row.outlet_id || '',
  outletName: row.outlet_name || '',
  amount: Number(row.amount || 0),
  note: row.note || undefined,
  setByUserId: row.set_by_user_id,
  setByUserName: row.set_by_user_name,
  createdAt: row.created_at || new Date().toISOString()
});

export const mapOutletTransferToDb = (record: OutletTransferRecord) => ({
  id: record.id,
  outlet_id: record.outletId,
  outlet_name: record.outletName,
  amount: record.amount,
  note: record.note || null,
  set_by_user_id: record.setByUserId,
  set_by_user_name: record.setByUserName
});

export const mapDbToOutletVault = (row: any): OutletVaultRecord => ({
  id: row.id,
  outletId: row.outlet_id || '',
  outletName: row.outlet_name || '',
  amount: Number(row.amount || 0),
  note: row.note || undefined,
  setByUserId: row.set_by_user_id,
  setByUserName: row.set_by_user_name,
  createdAt: row.created_at || new Date().toISOString()
});

export const mapOutletVaultToDb = (record: OutletVaultRecord) => ({
  id: record.id,
  outlet_id: record.outletId,
  outlet_name: record.outletName,
  amount: record.amount,
  note: record.note || null,
    set_by_user_id: record.setByUserId,
  set_by_user_name: record.setByUserName
});

export const mapDbToDenominationAdjustment = (row: any): DenominationAdjustmentRecord => ({
  id: row.id,
  outletId: row.outlet_id || '',
  outletName: row.outlet_name || '',
  denomKey: row.denom_key || '',
  denomValue: Number(row.denom_value || 0),
  previousCount: Number(row.previous_count || 0),
  newCount: Number(row.new_count || 0),
  changeAmount: Number(row.change_amount || 0),
  setByUserId: row.set_by_user_id,
  setByUserName: row.set_by_user_name,
  createdAt: row.created_at || new Date().toISOString()
});

export const mapDenominationAdjustmentToDb = (record: DenominationAdjustmentRecord) => ({
  id: record.id,
  outlet_id: record.outletId,
  outlet_name: record.outletName,
  denom_key: record.denomKey,
  denom_value: record.denomValue,
  previous_count: record.previousCount,
  new_count: record.newCount,
  change_amount: record.changeAmount,
  set_by_user_id: record.setByUserId,
  set_by_user_name: record.setByUserName
});

export const mapDbToCashTransfer = (row: any): CashTransferRecord => ({
  id: row.id,
  transferType: row.transfer_type || 'RTGS',
  amount: Number(row.amount || 0),
  denominations: {
    note1: Number(row.note_1 || 0),
    note2: Number(row.note_2 || 0),
    note5: Number(row.note_5 || 0),
    note10: Number(row.note_10 || 0),
    note20: Number(row.note_20 || 0),
    note50: Number(row.note_50 || 0),
    note100: Number(row.note_100 || 0),
    note200: Number(row.note_200 || 0),
    note500: Number(row.note_500 || 0),
    note1000: Number(row.note_1000 || 0)
  },
    outletId: row.outlet_id || '',
  outletName: row.outlet_name || '',
  destinationOutletId: row.destination_outlet_id || undefined,
  destinationOutletName: row.destination_outlet_name || undefined,
  userId: row.user_id,
  userName: row.user_name,
  note: row.note || undefined,
  createdAt: row.created_at || new Date().toISOString()
});

export const mapCashTransferToDb = (record: CashTransferRecord) => ({
  id: record.id,
  transfer_type: record.transferType,
  amount: record.amount,
  note_1: record.denominations?.note1 || 0,
  note_2: record.denominations?.note2 || 0,
  note_5: record.denominations?.note5 || 0,
  note_10: record.denominations?.note10 || 0,
  note_20: record.denominations?.note20 || 0,
  note_50: record.denominations?.note50 || 0,
  note_100: record.denominations?.note100 || 0,
  note_200: record.denominations?.note200 || 0,
  note_500: record.denominations?.note500 || 0,
  note_1000: record.denominations?.note1000 || 0,
      outlet_id: record.outletId,
  outlet_name: record.outletName,
  destination_outlet_id: record.destinationOutletId || null,
  destination_outlet_name: record.destinationOutletName || null,
  user_id: record.userId,
  user_name: record.userName,
  note: record.note || null
});
// ---------- Note & Rule Module ----------

export const mapDbToNote = (row: any): NoteRecord => ({
  id: row.id,
  outletId: row.outlet_id || '',
  outletName: row.outlet_name || '',
  userId: row.user_id,
  userName: row.user_name,
  title: row.title || '',
  contentHtml: row.content_html || '',
  noteDate: row.note_date || '',
  createdAt: row.created_at || new Date().toISOString()
});

export const mapNoteToDb = (record: NoteRecord) => ({
  id: record.id,
  outlet_id: record.outletId,
  outlet_name: record.outletName,
  user_id: record.userId,
  user_name: record.userName,
  title: record.title,
  content_html: record.contentHtml,
  note_date: record.noteDate
});

export const mapDbToRule = (row: any): RuleRecord => ({
  id: row.id,
  title: row.title || '',
  sector: row.sector || '',
  contentHtml: row.content_html || '',
  ruleDate: row.rule_date || '',
  outletIds: Array.isArray(row.outlet_ids) ? row.outlet_ids : JSON.parse(row.outlet_ids || '[]'),
  createdByUserId: row.created_by_user_id,
  createdByUserName: row.created_by_user_name,
  createdAt: row.created_at || new Date().toISOString()
});

export const mapRuleToDb = (record: RuleRecord) => ({
  id: record.id,
  title: record.title,
  sector: record.sector,
  content_html: record.contentHtml,
  rule_date: record.ruleDate,
  outlet_ids: record.outletIds,
  created_by_user_id: record.createdByUserId,
  created_by_user_name: record.createdByUserName
});

/**
 * Maps DB row to WorkSubmission
 */
export const mapDbToSubmission = (row: any): WorkSubmission => {
  return {
    id: row.id,
    trackingNo: row.tracking_no || '',
    userId: row.user_id || '',
    userName: row.user_name || '',
    userEmail: row.user_email || '',
    employeeId: row.employee_id || '',
    outletId: row.outlet_id || '',
    outletName: row.outlet_name || '',
    customerName: row.customer_name || '',
    customerPhone: row.customer_phone || '',
    customerNid: row.customer_nid || '',
    accountOrCardNumber: row.account_or_card_number || '',
    serviceCategory: row.service_category || 'CHEQUE_BOOK_DISPATCH',
    status: row.status || 'RECEIVED_AT_OUTLET',
    chequeLeafCount: row.cheque_leaf_count,
    chequeSerialStart: row.cheque_serial_start,
    chequeSerialEnd: row.cheque_serial_end,
    cardLast4Digits: row.card_last_4_digits,
    cardType: row.card_type,
    deliveryAcknowledgmentSigned: row.delivery_acknowledgment_signed || false,
    priorityLevel: row.priority_level || 'NORMAL',
    notes: row.notes,
    submittedAt: row.submitted_at || row.created_at || new Date().toISOString(),
    updatedAt: row.updated_at || new Date().toISOString(),
    processedBy: row.processed_by
  };
};

/**
 * Maps WorkSubmission to DB row
 */
export const mapSubmissionToDb = (sub: WorkSubmission) => {
  return {
    id: sub.id,
    tracking_no: sub.trackingNo,
    user_id: sub.userId,
    user_name: sub.userName,
    user_email: sub.userEmail,
    employee_id: sub.employeeId,
    outlet_id: sub.outletId,
    outlet_name: sub.outletName,
    customer_name: sub.customerName,
    customer_phone: sub.customerPhone,
    customer_nid: sub.customerNid,
    account_or_card_number: sub.accountOrCardNumber,
    service_category: sub.serviceCategory,
    status: sub.status,
    cheque_leaf_count: sub.chequeLeafCount || null,
    cheque_serial_start: sub.chequeSerialStart || null,
    cheque_serial_end: sub.chequeSerialEnd || null,
    card_last_4_digits: sub.cardLast4Digits || null,
    card_type: sub.cardType || null,
    delivery_acknowledgment_signed: sub.deliveryAcknowledgmentSigned || false,
    priority_level: sub.priorityLevel || 'NORMAL',
    notes: sub.notes || null,
    processed_by: sub.processedBy || null,
    is_locked: (sub as any).isLocked || false,
    updated_at: new Date().toISOString()
  };
};

/**
 * Maps BRACBankOutlet to DB row
 */
export const mapOutletToDb = (outlet: BRACBankOutlet) => {
  return {
    id: outlet.id,
    code: outlet.code,
    name: outlet.name,
    district: outlet.district,
    division: outlet.division,
    zone: outlet.zone,
    manager_name: outlet.managerName,
    manager_phone: outlet.contactNumber || (outlet as any).managerPhone || null,
    contact_number: outlet.contactNumber || (outlet as any).managerPhone || null,
    contact_email: (outlet as any).contactEmail || null,
    address: outlet.address,
    operating_hours: outlet.operatingHours || null,
    established_year: outlet.establishedYear || null,
    is_active: outlet.isActive !== false,
    is_suspended: (outlet as any).isSuspended || false,
    is_deleted: (outlet as any).isDeleted || false,
    status: (outlet as any).status || (outlet.isActive ? 'ACTIVE' : 'INACTIVE'),
    suspended_at: (outlet as any).suspendedAt || null,
    suspended_reason: (outlet as any).suspendedReason || null,
    deleted_at: (outlet as any).deletedAt || null,
    deleted_reason: (outlet as any).deletedReason || null,
    updated_at: new Date().toISOString()
  };
};
/**
 * Maps DB row to BRACBankOutlet
 */
export const mapDbToOutlet = (row: any): BRACBankOutlet => {
  return {
    id: row.id,
    code: row.code || '',
    name: row.name || '',
    district: row.district || 'Dhaka',
    division: row.division || 'Dhaka',
    zone: row.zone || 'Operations Zone',
    managerName: row.manager_name || 'Outlet Manager',
    contactNumber: row.contact_number || row.manager_phone || '+880 1700-000000',
    address: row.address || '',
    operatingHours: row.operating_hours || undefined,
    establishedYear: row.established_year || undefined,
    isActive: row.is_active !== false && !row.is_deleted && !row.is_suspended
  };
};

/**
 * Supabase DB Service API
 */
export const SupabaseService = {
  // Check availability
  isAvailable: () => isSupabaseConfigured && !!supabase,

  // Upload an account signature to private Supabase Storage
  async uploadAccountSignature(
    signatureDataUrl: string,
    accountId: string
  ): Promise<string | null> {
    if (!this.isAvailable() || !supabase) {
      console.error('Supabase is not available.');
      return null;
    }

    try {
      // Accept JPG/JPEG data URLs only
      if (!/^data:image\/jpeg;base64,/.test(signatureDataUrl)) {
        console.error('Invalid signature format. JPG required.');
        return null;
      }

      const response = await fetch(signatureDataUrl);
      const blob = await response.blob();

      if (blob.type !== 'image/jpeg' || blob.size > 2 * 1024 * 1024) {
        console.error('Invalid signature file type or size.');
        return null;
      }

      // Verify exact signature dimensions
      const bitmap = await createImageBitmap(blob);

      const validDimensions =
        bitmap.width === 300 && bitmap.height === 100;

      bitmap.close();

      if (!validDimensions) {
        console.error('Signature must be 300 x 100 pixels.');
        return null;
      }

      // Generate a unique file path
      const fileName = `${crypto.randomUUID()}.jpg`;
      const filePath = `${accountId}/${fileName}`;

      const { error } = await supabase.storage
        .from('account-signatures')
        .upload(filePath, blob, {
          contentType: 'image/jpeg',
          cacheControl: '3600',
          upsert: false
        });

      if (error) {
        console.error('Signature upload failed:', error.message);
        return null;
      }

      // Return private storage path, not public URL
      return filePath;

    } catch (error) {
      console.error('Signature upload error:', error);
      return null;
    }
  },
    // Get temporary URL for a private account signature
  async getAccountSignatureUrl(
    signaturePath: string
  ): Promise<string | null> {
    if (!this.isAvailable() || !supabase || !signaturePath) {
      return null;
    }

    try {
      const { data, error } = await supabase.storage
        .from('account-signatures')
        .createSignedUrl(signaturePath, 3600);

      if (error) {
        console.error('Signature URL error:', error.message);
        return null;
      }

      return data?.signedUrl || null;
    } catch (error) {
      console.error('Signature URL generation failed:', error);
      return null;
    }
  },
    // Upload a profile picture to Supabase Storage and return its public URL
  async uploadAvatar(file: File, ownerId: string): Promise<string | null> {
    if (!this.isAvailable() || !supabase) return null;
    try {
      const fileExt = file.name.split('.').pop() || 'jpg';
      const fileName = `${ownerId}-${Date.now()}.${fileExt}`;
      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(fileName, file, { upsert: true, cacheControl: '3600' });

      if (uploadError) {
        console.warn('Error uploading avatar to Supabase Storage:', uploadError);
        return null;
      }

      const { data } = supabase.storage.from('avatars').getPublicUrl(fileName);
      return data?.publicUrl || null;
    } catch (err) {
      console.warn('Error uploading avatar:', err);
      return null;
    }
  },

  // Calls the secure Edge Function to create a REAL Supabase Auth login for a newly delegated admin.
  // Only succeeds if the caller is currently logged in as the Master Administrator (checked server-side).
  async createDelegatedAdminAuth(email: string, password: string): Promise<{ success: boolean; error?: string }> {
    if (!this.isAvailable() || !supabase) return { success: false, error: L('Supabase not available', 'Supabase উপলব্ধ নয়') };
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const accessToken = sessionData?.session?.access_token;
      if (!accessToken) {
        return { success: false, error: L('No active session found. Please log in again.', 'কোনো সক্রিয় সেশন পাওয়া যায়নি। অনুগ্রহ করে আবার লগইন করুন।') };
      }

      const response = await fetch(`${supabaseUrl}/functions/v1/create-delegated-admin`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`
        },
        body: JSON.stringify({ email, password })
      });

      const result = await response.json();
      if (!response.ok) {
        return { success: false, error: result?.error || L('Failed to create admin login.', 'অ্যাডমিন লগইন তৈরি করা যায়নি।') };
      }
      return { success: true };
    } catch (err) {
      console.warn('Error creating delegated admin auth:', err);
      return { success: false, error: L('Unexpected error while creating admin login.', 'অ্যাডমিন লগইন তৈরির সময় অপ্রত্যাশিত ত্রুটি হয়েছে।') };
    }
  },
    // Sign in using Supabase Auth (new secure system)
  async signInWithAuth(email: string, password: string) {
    if (!this.isAvailable() || !supabase) return { success: false, error: L('Supabase not available', 'Supabase উপলব্ধ নয়') };
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        console.warn('Supabase Auth sign-in error:', error.message);
        return { success: false, error: error.message };
      }
      return { success: true, session: data.session, user: data.user };
    } catch (err) {
      console.warn('Error during Supabase Auth sign-in:', err);
      return { success: false, error: L('Unexpected error during sign-in', 'লগইনের সময় অপ্রত্যাশিত ত্রুটি হয়েছে') };
    }
  },
  
  // Verify user password server-side via RPC (password never leaves the DB)
  async verifyUserPassword(identifier: string, password: string): Promise<boolean> {
    if (!this.isAvailable() || !supabase) return false;
    try {
      const { data, error } = await supabase.rpc('verify_user_password', {
        p_identifier: identifier,
        p_password: password
      });
      if (error) {
        console.warn('Error verifying password via RPC:', error.message);
        return false;
      }
      return !!data;
    } catch (err) {
      console.warn('Unexpected error verifying password:', err);
      return false;
    }
  },

  // Set a user's PIN via RPC: the DB hashes it, nulls any plaintext
  // password, and clears must_change_pin + lockout state. When
  // mustChangePin is requested (admin-created / admin-reset PIN), the
  // flag is set AFTER the RPC, because the RPC itself clears it.
  async setUserPin(userId: string, pin: string, options?: { mustChangePin?: boolean }): Promise<boolean> {
    if (!this.isAvailable() || !supabase) return false;
    const cleanPin = (pin || '').trim();
    if (!/^\d{4}$/.test(cleanPin)) return false;
    try {
      const { error } = await supabase.rpc('set_user_pin', {
        p_user_id: userId,
        p_pin: cleanPin
      });
      if (error) {
        console.warn('Error setting user PIN via RPC:', error.message);
        return false;
      }
      if (options?.mustChangePin) {
        const { error: flagError } = await supabase
          .from('user_profiles')
          .update({ must_change_pin: true })
          .eq('id', userId);
        if (flagError) {
          console.warn('PIN set, but failed to set must_change_pin:', flagError.message);
          return false;
        }
      }
      return true;
    } catch (err) {
      console.warn('Unexpected error setting user PIN:', err);
      return false;
    }
  },

  // Lockout status for the login error message. Called only after a
  // failed verify; returns the locked_until timestamp if the account
  // is currently locked, otherwise null.
  async getUserLockedUntil(userId: string): Promise<string | null> {
    if (!this.isAvailable() || !supabase) return null;
    try {
      const { data, error } = await supabase
        .from('user_profiles')
        .select('locked_until')
        .eq('id', userId)
        .maybeSingle();
      if (error || !data?.locked_until) return null;
      return new Date(data.locked_until).getTime() > Date.now() ? data.locked_until : null;
    } catch (err) {
      console.warn('Error checking user lockout status:', err);
      return null;
    }
  },

  // Public pre-login data: outlets only, with the minimal columns the
  // login/signup screens need. Everything else is fetched after login
  // via fetchAllData(), once a Supabase Auth session exists.
  async fetchPublicData(): Promise<{ outlets: BRACBankOutlet[] } | null> {
    if (!this.isAvailable() || !supabase) return null;
    try {
      const { data, error } = await supabase
        .from('outlets')
        .select('id, code, name, district, division, zone, manager_name, address, is_active, is_suspended, is_deleted, status')
        .order('name', { ascending: true });
      if (error) {
        console.warn('Supabase public outlets fetch error:', error.message);
        return null;
      }
      return { outlets: (data || []).map(mapDbToOutlet) };
    } catch (err) {
      console.warn('Supabase public fetch error:', err);
      return null;
    }
  },

  // Resolve a login identifier (username / email / phone) to its kind
  // and Supabase Auth email via the resolve_login RPC. No credentials
  // are checked here; this only routes the unified login form.
  async resolveLogin(identifier: string): Promise<ResolveLoginResult | null> {
    if (!this.isAvailable() || !supabase || !(identifier || '').trim()) return null;
    try {
      const { data, error } = await supabase.rpc('resolve_login', {
        p_identifier: identifier.trim()
      });
      if (error) {
        console.warn('Error resolving login identifier:', error.message);
        return null;
      }
      return (data as ResolveLoginResult) || null;
    } catch (err) {
      console.warn('Unexpected error resolving login identifier:', err);
      return null;
    }
  },

  // Verify a user's PIN (hash + lockout in the DB) and provision/update
  // their Supabase Auth login via the provision_user_auth RPC. On
  // success the caller signs in with the returned auth_email and the
  // derived password Bank-<lower username>-<pin>!Key.
  async provisionUserAuth(identifier: string, pin: string): Promise<ProvisionUserAuthResult | null> {
    if (!this.isAvailable() || !supabase) return null;
    try {
      const { data, error } = await supabase.rpc('provision_user_auth', {
        p_identifier: (identifier || '').trim(),
        p_pin: (pin || '').trim()
      });
      if (error) {
        console.warn('Error provisioning user auth:', error.message);
        return null;
      }
      return (data as ProvisionUserAuthResult) || null;
    } catch (err) {
      console.warn('Unexpected error provisioning user auth:', err);
      return null;
    }
  },

  // Self-registration via the signup_user RPC (creates or reactivates
  // the profile and its outlet assignment server-side).
  async signupUserRpc(payload: Record<string, any>): Promise<SignupUserResult | null> {
    if (!this.isAvailable() || !supabase) return null;
    try {
      const { data, error } = await supabase.rpc('signup_user', { p: payload });
      if (error) {
        console.warn('Error signing up user via RPC:', error.message);
        return null;
      }
      return (data as SignupUserResult) || null;
    } catch (err) {
      console.warn('Unexpected error signing up user:', err);
      return null;
    }
  },

  // Password-reset request via the request_password_reset RPC (the
  // server records the request and notifies the admin).
  async requestPasswordResetRpc(payload: Record<string, any>): Promise<RequestPasswordResetResult | null> {
    if (!this.isAvailable() || !supabase) return null;
    try {
      const { data, error } = await supabase.rpc('request_password_reset', { p: payload });
      if (error) {
        console.warn('Error requesting password reset via RPC:', error.message);
        return null;
      }
      return (data as RequestPasswordResetResult) || null;
    } catch (err) {
      console.warn('Unexpected error requesting password reset:', err);
      return null;
    }
  },

  // Fetch all initial data (post-login only)
  async fetchAllData() {
    if (!this.isAvailable() || !supabase) return null;

    try {
            const [
        outletsRes,
        usersRes,
        adminsRes,
        submissionsRes,
        chequeCardRes,
        loanRes,
        customerAccountsRes,
        allAccountsRes,
        segregationsRes,
        supportingRes,
                        motherAmountsRes,
        outletTransfersRes,
        outletVaultsRes,
                cashTransfersRes,
        notesRes,
        rulesRes,
        mailsRes,
        notifsRes,
        resetRequestsRes,
        transfersRes,
        auditLogsRes,
                governanceRes,
        denominationAdjustmentsRes,
        sectionAccessRes
      ] = await Promise.all([
        supabase.from('outlets').select('*').order('name', { ascending: true }),
        supabase.from('user_profiles').select('id, email, username, must_change_pin, full_name, phone, avatar_url, outlet_id, outlet_name, outlet_code, outlet_location, district, employee_id, designation, years_of_service, bio, blood_group, date_of_birth, joining_date, personal_leaves, emergency_contact, supervisor_name, facebook, instagram, whatsapp, social_links, role, status, previous_outlet_ids, previous_outlet_access_revoked, needs_reset_login_notice, created_at, last_login_at, is_online, last_seen_at'),
        supabase.from('admin_accounts').select('id, email, phone, username, full_name, avatar_url, is_main_admin, delegated_by, delegated_at, permissions, status, created_at, last_login_at, is_online, last_seen_at'),
        supabase.from('work_submissions').select('*').order('submitted_at', { ascending: false }),
        supabase.from('cheque_card_registry').select('*').order('created_at', { ascending: false }),
        supabase.from('loan_records').select('*').order('created_at', { ascending: false }),
        supabase.from('customer_accounts').select('*').order('created_at', { ascending: false }),
        supabase.from('all_accounts').select('*').order('created_at', { ascending: false }),
        supabase.from('denomination_segregations').select('*').order('created_at', { ascending: false }),
        supabase.from('supporting_records').select('*').order('created_at', { ascending: false }),
        supabase.from('mother_amounts').select('*').order('created_at', { ascending: false }),
        supabase.from('outlet_transfers').select('*').order('created_at', { ascending: false }),
        supabase.from('outlet_vaults').select('*').order('created_at', { ascending: false }),
        supabase.from('cash_transfers').select('*').order('created_at', { ascending: false }),
        supabase.from('afo_notes').select('*').order('created_at', { ascending: false }),
        supabase.from('outlet_rules').select('*').order('created_at', { ascending: false }),
        supabase.from('station_mail_messages').select('*').order('created_at', { ascending: false }),
        supabase.from('station_notifications').select('*').order('created_at', { ascending: false }),
        supabase.from('password_reset_requests').select('id, user_id, full_name, email_or_phone, outlet_id, outlet_name, outlet_code, user_note, requested_at, status, resolved_at, resolved_by, admin_note').order('requested_at', { ascending: false }),
        supabase.from('afo_transfers').select('*').order('transferred_at', { ascending: false }),
        supabase.from('audit_logs').select('*').order('timestamp', { ascending: false }).limit(100),
                supabase.from('portal_governance').select('*').limit(1),
        supabase.from('denomination_adjustments').select('*').order('created_at', { ascending: false }),
        supabase.from('section_access').select('*')
      ]);

      // Login depends on this users list: if the extended profile
      // columns are ever unavailable (e.g. missing column grant),
      // retry without them instead of returning an empty list,
      // which would lock every user out at login.
      let usersData: any[] | null = usersRes.data;
      if (usersRes.error) {
        console.warn('Profile load failed, retrying without extended columns:', usersRes.error.message);
        const fallback = await supabase.from('user_profiles').select('id, email, username, must_change_pin, full_name, phone, avatar_url, outlet_id, outlet_name, outlet_code, outlet_location, district, employee_id, designation, years_of_service, bio, blood_group, emergency_contact, supervisor_name, facebook, instagram, whatsapp, role, status, previous_outlet_ids, previous_outlet_access_revoked, needs_reset_login_notice, created_at, last_login_at, is_online, last_seen_at');
        usersData = fallback.data;
      }

      return {
        outlets: (outletsRes.data || []).map(mapDbToOutlet),
        users: (usersData || []).map((u: any) => ({
          id: u.id,
          email: u.email,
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
          district: u.district,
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
          facebook: u.facebook,
          instagram: u.instagram,
          whatsapp: u.whatsapp,
          socialLinks: Array.isArray(u.social_links) ? u.social_links : [],
          role: u.role || 'USER',
          status: u.status || 'ACTIVE',
          previousOutletIds: u.previous_outlet_ids || [],
          previousOutletAccessRevoked: u.previous_outlet_access_revoked || false,
          needsResetLoginNotice: u.needs_reset_login_notice || false,
          createdAt: u.created_at,
          lastLoginAt: u.last_login_at,
                    isOnline: u.is_online || false,
          lastSeenAt: u.last_seen_at
        })),
        
          admins: (adminsRes.data || []).map((a: any) => ({
          id: a.id,
          email: a.email,
          phone: a.phone,
          username: a.username,
          isOnline: a.is_online || false,
          lastSeenAt: a.last_seen_at,
          fullName: a.full_name,
          avatarUrl: a.avatar_url,
          isMainAdmin: a.is_main_admin,
          delegatedBy: a.delegated_by,
          delegatedAt: a.delegated_at,
          permissions: a.permissions || ['VIEW_ALL', 'MANAGE_USERS'],
          status: a.status || 'ACTIVE',
          createdAt: a.created_at,
          lastLoginAt: a.last_login_at
        })),
        submissions: (submissionsRes.data || []).map(mapDbToSubmission),
        chequeCardEntries: (chequeCardRes.data || []).map(mapDbToChequeCardEntry),
        loanRecords: (loanRes.data || []).map(mapDbToLoanRecord),
        customerAccounts: (customerAccountsRes.data || []).map(mapDbToCustomerAccount),
        allAccounts: (allAccountsRes.data || []).map(mapDbToAllAccount),
        segregationRecords: (segregationsRes.data || []).map(mapDbToSegregation),
        supportingRecords: (supportingRes.data || []).map(mapDbToSupporting),
        motherAmounts: (motherAmountsRes.data || []).map(mapDbToMotherAmount),
        outletTransfers: (outletTransfersRes.data || []).map(mapDbToOutletTransfer),
        outletVaults: (outletVaultsRes.data || []).map(mapDbToOutletVault),
        cashTransfers: (cashTransfersRes.data || []).map(mapDbToCashTransfer),
        notes: (notesRes.data || []).map(mapDbToNote),
        rules: (rulesRes.data || []).map(mapDbToRule),
        mailMessages: (mailsRes.data || []).map((m: any) => ({
          id: m.id,
          senderName: m.sender_name || 'Central Operations',
          senderRole: m.sender_role || 'ADMIN',
          senderEmail: m.sender_email || 'admin@bracbank.com',
          senderOutletId: m.sender_outlet_id,
          senderOutletName: m.sender_outlet_name,
          recipientUserId: m.recipient_user_id || 'ALL',
          recipientOutletId: m.recipient_outlet_id || 'ALL',
          subject: m.subject || '',
          content: m.content || '',
          priority: m.priority || 'NORMAL',
          category: m.category || 'DIRECT_MEMO',
          isRead: m.is_read || false,
          timestamp: m.created_at || m.timestamp || new Date().toISOString()
        })),
        notifications: (notifsRes.data || []).map((n: any) => ({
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
          timestamp: n.created_at || n.timestamp || new Date().toISOString()
        })),
        passwordResetRequests: (resetRequestsRes.data || []).map((r: any) => ({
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
        })),
        afoTransfers: (transfersRes.data || []).map((t: any) => ({
          id: t.id,
          userId: t.user_id,
          userName: t.user_name,
          userEmployeeId: t.user_employee_id,
          userAvatarUrl: t.user_avatar_url,
          userEmail: t.user_email,
          userPhone: t.user_phone,
          fromOutletId: t.from_outlet_id,
          fromOutletName: t.from_outlet_name,
          fromOutletCode: t.from_outlet_code,
          fromOutletAddress: t.from_outlet_address,
          toOutletId: t.to_outlet_id,
          toOutletName: t.to_outlet_name,
          toOutletCode: t.to_outlet_code,
          toOutletAddress: t.to_outlet_address,
          transferredAt: t.transferred_at,
          transferredBy: t.transferred_by,
          revokePreviousOutletAccess: t.revoke_previous_outlet_access !== false,
          adminNote: t.admin_note
        })),
        auditLogs: (auditLogsRes.data || []).map((l: any) => ({
          id: l.id,
          actorEmail: l.actor_email,
          actorName: l.actor_name,
          actorRole: l.actor_role,
          action: l.action,
          details: l.details,
          outletName: l.outlet_name,
          ipAddress: l.ip_address,
          timestamp: l.timestamp
        })),
               governanceSettings: governanceRes?.data?.[0]?.settings as PortalGovernanceSettings | null,
        denominationAdjustments: (denominationAdjustmentsRes.data || []).map(mapDbToDenominationAdjustment),
        sectionAccess: (sectionAccessRes?.data || []).map(mapDbToSectionAccess)
      };
    } catch (err) {
      console.warn('Supabase fetch error:', err);
      return null;
    }
  },

  // Save/Upsert Outlet
  async saveOutlet(outlet: BRACBankOutlet) {
    if (!this.isAvailable() || !supabase) return;
    try {
      const dbRow = mapOutletToDb(outlet);
      await supabase.from('outlets').upsert(dbRow);
    } catch (err) {
      console.warn('Error saving outlet to Supabase:', err);
    }
  },

  // Delete Outlet
  async deleteOutlet(id: string) {
    if (!this.isAvailable() || !supabase) return;
    try {
      await supabase.from('outlets').delete().eq('id', id);
    } catch (err) {
      console.warn('Error deleting outlet from Supabase:', err);
    }
  },

  // Save/Upsert Cheque/Card Entry
  async saveChequeCardEntry(entry: ChequeCardEntry) {
    if (!this.isAvailable() || !supabase) return;
    try {
      const dbRow = mapChequeCardEntryToDb(entry);
           const { error } = await supabase.from('cheque_card_registry').upsert(dbRow);
      if (error) {
        console.error('Supabase cheque_card_registry save FAILED:', error.message, error);
        alert(L('Database save failed: ', 'ডাটাবেসে সংরক্ষণ ব্যর্থ হয়েছে: ') + error.message);
      }
    } catch (err) {
      console.warn('Error saving cheque card to Supabase:', err);
    }
  },

  // Delete Cheque/Card Entry
  async deleteChequeCardEntry(id: string) {
    if (!this.isAvailable() || !supabase) return;
    try {
      await supabase.from('cheque_card_registry').delete().eq('id', id);
    } catch (err) {
      console.warn('Error deleting cheque card from Supabase:', err);
    }
  },

  // Save/Upsert Loan Record
  async saveLoanRecord(record: LoanAccountRecord) {
    if (!this.isAvailable() || !supabase) return;
    try {
      const dbRow = mapLoanRecordToDb(record);
      await supabase.from('loan_records').upsert(dbRow);
    } catch (err) {
      console.warn('Error saving loan record to Supabase:', err);
    }
  },

  // Delete Loan Record
  async deleteLoanRecord(id: string) {
    if (!this.isAvailable() || !supabase) return;
    try {
      await supabase.from('loan_records').delete().eq('id', id);
    } catch (err) {
      console.warn('Error deleting loan record from Supabase:', err);
    }
  },
  
  // Save/Upsert Customer Account (Savings/Current)
  async saveCustomerAccount(record: CustomerAccountRecord) {
    if (!this.isAvailable() || !supabase) return;
    try {
      const dbRow = mapCustomerAccountToDb(record);
      await supabase.from('customer_accounts').upsert(dbRow);
    } catch (err) {
      console.warn('Error saving customer account to Supabase:', err);
    }
  },
    // Save All Account and its Signature
async saveAllAccount(record: AllAccountRecord): Promise<void> {
  if (!this.isAvailable() || !supabase) {
    throw new Error(L('Supabase connection is not available.', 'Supabase সংযোগ উপলব্ধ নয়।'));
  }

  try {
    if (
      record.sourceTable === 'manual_outlet_account' &&
      (record as AllAccountRecord & { signatureDataUrl?: string }).signatureDataUrl
    ) {
      const signatureDataUrl = (
        record as AllAccountRecord & { signatureDataUrl?: string }
      ).signatureDataUrl!;

      const uploadedPath = await this.uploadAccountSignature(
        signatureDataUrl,
        record.id
      );

      if (!uploadedPath) {
        throw new Error(L('Signature upload failed.', 'স্বাক্ষর আপলোড ব্যর্থ হয়েছে।'));
      }

      record.signaturePath = uploadedPath;
    }

    // Save account record
    const dbRow = mapAllAccountToDb(record);

    const { error: accountError } = await supabase
      .from('all_accounts')
      .upsert(dbRow);

    if (accountError) {
      throw accountError;
    }

    // Save signature information in separate table
    if (
      record.sourceTable === 'manual_outlet_account' &&
      record.signaturePath
    ) {
      const { error: signatureError } = await supabase
        .from('account_signatures')
        .upsert({
          account_id: record.id,
          storage_path: record.signaturePath,
          file_name: record.signaturePath.split('/').pop() || null,
          mime_type: record.signaturePath.toLowerCase().endsWith('.png')
            ? 'image/png'
            : 'image/jpeg',
          updated_at: new Date().toISOString()
        });

      if (signatureError) {
        throw signatureError;
      }
    }

  } catch (err) {
    console.error('Error saving All Account or signature:', err);
    throw err;
  }
},

  // Delete Customer Account
  async deleteCustomerAccount(id: string) {
    if (!this.isAvailable() || !supabase) return;
    try {
      await supabase.from('customer_accounts').delete().eq('id', id);
    } catch (err) {
      console.warn('Error deleting customer account from Supabase:', err);
    }
  },

  // Save/Upsert Denomination Segregation Record
  async saveSegregationRecord(record: DenominationSegregationRecord) {
    if (!this.isAvailable() || !supabase) return;
    try {
      const dbRow = mapSegregationToDb(record);
      await supabase.from('denomination_segregations').upsert(dbRow);
    } catch (err) {
      console.warn('Error saving segregation record to Supabase:', err);
    }
  },

  // Delete Denomination Segregation Record
  async deleteSegregationRecord(id: string) {
    if (!this.isAvailable() || !supabase) return;
    try {
      await supabase.from('denomination_segregations').delete().eq('id', id);
    } catch (err) {
      console.warn('Error deleting segregation record from Supabase:', err);
    }
  },
  
  // Save/Upsert Supporting Record
  async saveSupportingRecord(record: SupportingRecord) {
    if (!this.isAvailable() || !supabase) return;
    try {
      const dbRow = mapSupportingToDb(record);
      await supabase.from('supporting_records').upsert(dbRow);
    } catch (err) {
      console.warn('Error saving supporting record to Supabase:', err);
    }
  },

  // Mark a Supporting Record as Recovered
  async markSupportingRecovered(id: string, recoveredBy: string) {
    if (!this.isAvailable() || !supabase) return;
    try {
      await supabase.from('supporting_records').update({
        status: 'RECOVERED',
        recovered_at: new Date().toISOString(),
        recovered_by: recoveredBy
      }).eq('id', id);
    } catch (err) {
      console.warn('Error marking supporting record recovered in Supabase:', err);
    }
  },

  // Delete Supporting Record
  async deleteSupportingRecord(id: string) {
    if (!this.isAvailable() || !supabase) return;
    try {
      await supabase.from('supporting_records').delete().eq('id', id);
    } catch (err) {
      console.warn('Error deleting supporting record from Supabase:', err);
    }
  },
  
  // Save Mother Amount Entry
  async saveMotherAmount(record: MotherAmountRecord) {
    if (!this.isAvailable() || !supabase) return;
    try {
      const dbRow = {
        ...mapMotherAmountToDb(record),
        created_at: record.createdAt
      };

      const { error } = await supabase
        .from('mother_amounts')
        .upsert(dbRow);

      if (error) {
        console.warn('Error saving mother amount to Supabase:', error.message);
      }
    } catch (err) {
      console.warn('Unexpected error saving mother amount to Supabase:', err);
    }
  },

  // Save Outlet Transfer Entry
  async saveOutletTransfer(record: OutletTransferRecord) {
    if (!this.isAvailable() || !supabase) return;
    try {
      const dbRow = mapOutletTransferToDb(record);
      await supabase.from('outlet_transfers').upsert(dbRow);
    } catch (err) {
      console.warn('Error saving outlet transfer to Supabase:', err);
    }
  },

    // Save Outlet Vault Entry
  async saveOutletVault(record: OutletVaultRecord) {
    if (!this.isAvailable() || !supabase) return;
    try {
      const dbRow = mapOutletVaultToDb(record);
      await supabase.from('outlet_vaults').upsert(dbRow);
    } catch (err) {
      console.warn('Error saving outlet vault to Supabase:', err);
    }
  },
  
  // Save Denomination Manual Adjustment
  async saveDenominationAdjustment(record: DenominationAdjustmentRecord) {
    if (!this.isAvailable() || !supabase) return;
    try {
      const dbRow = mapDenominationAdjustmentToDb(record);
      await supabase.from('denomination_adjustments').upsert(dbRow);
    } catch (err) {
      console.warn('Error saving denomination adjustment to Supabase:', err);
    }
  },

  // Save AFO Note
  async saveNote(record: NoteRecord) {
    if (!this.isAvailable() || !supabase) return;
    try {
      const dbRow = mapNoteToDb(record);
      await supabase.from('afo_notes').upsert(dbRow);
    } catch (err) {
      console.warn('Error saving note to Supabase:', err);
    }
  },

  // Delete AFO Note
  async deleteNote(id: string) {
    if (!this.isAvailable() || !supabase) return;
    try {
      await supabase.from('afo_notes').delete().eq('id', id);
    } catch (err) {
      console.warn('Error deleting note from Supabase:', err);
    }
  },

  // Save/Upsert Outlet Rule (used for both create & add-outlet update)
  async saveRule(record: RuleRecord) {
    if (!this.isAvailable() || !supabase) return;
    try {
      const dbRow = mapRuleToDb(record);
      await supabase.from('outlet_rules').upsert(dbRow);
    } catch (err) {
      console.warn('Error saving rule to Supabase:', err);
    }
  },
  
  // Delete Outlet Rule
  async deleteRule(id: string) {
    if (!this.isAvailable() || !supabase) return;
    try {
      await supabase.from('outlet_rules').delete().eq('id', id);
    } catch (err) {
      console.warn('Error deleting rule from Supabase:', err);
    }
  },
  
  // Save Cash Transfer Entry (RTGS / Move Money)
  async saveCashTransfer(record: CashTransferRecord) {
    if (!this.isAvailable() || !supabase) return;
    try {
      const dbRow = mapCashTransferToDb(record);
      await supabase.from('cash_transfers').upsert(dbRow);
    } catch (err) {
      console.warn('Error saving cash transfer to Supabase:', err);
    }
  },

  // Save/Upsert Work Submission
  async saveSubmission(sub: WorkSubmission) {
    if (!this.isAvailable() || !supabase) return;
    try {
      const dbRow = mapSubmissionToDb(sub);
      await supabase.from('work_submissions').upsert(dbRow);
    } catch (err) {
      console.warn('Error saving submission to Supabase:', err);
    }
  },

  // Delete Work Submission
  async deleteSubmission(id: string) {
    if (!this.isAvailable() || !supabase) return;
    try {
      await supabase.from('work_submissions').delete().eq('id', id);
    } catch (err) {
      console.warn('Error deleting submission from Supabase:', err);
    }
  },

  // Save/Upsert User Profile.
  // The plaintext password column is NEVER written, and must_change_pin
  // is excluded from the upsert (it is managed by set_user_pin / the
  // flag update in setUserPin, so a stale local copy cannot clobber it).
  // If a PIN is provided (pinOptions.pin, or a transient user.password
  // from a PIN-set path), it is applied via the set_user_pin RPC after
  // the profile row exists. Loaded profiles carry password: '', so
  // ordinary profile saves never touch the PIN.
  async saveUserProfile(user: UserProfile, pinOptions?: { pin?: string; mustChangePin?: boolean }): Promise<boolean> {
    if (!this.isAvailable() || !supabase) return false;
    const pinToSet = (pinOptions?.pin || user.password || '').trim() || undefined;
    try {
      const dbRow = {
        id: user.id,
        email: user.email,
        username: user.username,
        full_name: user.fullName,
        phone: user.phone,
        avatar_url: user.avatarUrl,
        outlet_id: user.outletId,
        outlet_name: user.outletName,
        outlet_code: user.outletCode,
                outlet_location: user.outletLocation,
        district: user.district || null,
        employee_id: user.employeeId,
        designation: user.designation,
        years_of_service: user.yearsOfService,
        bio: user.bio,
        blood_group: user.bloodGroup,
        // Only write these when the caller actually carries them, so a
        // stale profile object (login/logout presence save) can never
        // wipe a saved birthday / joining date / extra leaves.
        ...(user.birthday !== undefined ? { date_of_birth: user.birthday || null } : {}),
        ...(user.joiningDate !== undefined ? { joining_date: user.joiningDate || null } : {}),
        // personal_leaves JSON is legacy backup only; extra leaves now
        // live in the extra_leaves table and profile saves must not wipe it.
        emergency_contact: user.emergencyContact,
        supervisor_name: user.supervisorName,
        facebook: user.facebook,
        instagram: user.instagram,
        whatsapp: user.whatsapp,
        ...(user.socialLinks !== undefined ? { social_links: user.socialLinks } : {}),
        role: user.role,
        status: user.status,
        previous_outlet_ids: user.previousOutletIds || [],
        previous_outlet_access_revoked: user.previousOutletAccessRevoked || false,
        needs_reset_login_notice: user.needsResetLoginNotice || false,
        updated_at: new Date().toISOString(),
        last_login_at: user.lastLoginAt,
                is_online: user.isOnline || false,
        last_seen_at: user.lastSeenAt || new Date().toISOString()
      };
      const { error } = await supabase.from('user_profiles').upsert(dbRow);
      if (error) {
        console.warn('Error saving user profile to Supabase:', error.message);
        return false;
      }
      if (pinToSet) {
        const pinSaved = await this.setUserPin(user.id, pinToSet, { mustChangePin: pinOptions?.mustChangePin });
        if (!pinSaved) {
          // PIN-set callers are fire-and-forget; surface the failure
          // instead of leaving an account whose PIN silently differs.
          alert(L('The PIN could not be saved. Please try again, or contact the Admin to reset the PIN.', 'PIN সংরক্ষণ করা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন, অথবা PIN রিসেটের জন্য অ্যাডমিনের সাথে যোগাযোগ করুন।'));
        }
        return pinSaved;
      }
      return true;
    } catch (err) {
      console.warn('Error saving user profile to Supabase:', err);
      return false;
    }
  },
    // Lightweight heartbeat - only updates last_seen_at + is_online, doesn't touch other fields
  async updateHeartbeat(userId: string) {
    if (!this.isAvailable() || !supabase) return;
    try {
      await supabase
        .from('user_profiles')
        .update({ last_seen_at: new Date().toISOString(), is_online: true })
        .eq('id', userId);
    } catch (err) {
      console.warn('Error sending heartbeat:', err);
    }
  },
  
  // Real-time single-session check: onno kono tab/browser e ekhon active ase kina
  async checkUserActiveSession(userId: string): Promise<{ isActive: boolean }> {
    if (!this.isAvailable() || !supabase) return { isActive: false };
    try {
      const { data, error } = await supabase
        .from('user_profiles')
        .select('is_online, last_seen_at')
        .eq('id', userId)
        .single();
      if (error || !data) return { isActive: false };
      const lastSeenTime = data.last_seen_at ? new Date(data.last_seen_at).getTime() : 0;
      const secondsSinceLastSeen = (Date.now() - lastSeenTime) / 1000;
      const isActive = !!data.is_online && secondsSinceLastSeen < 35;
      return { isActive };
    } catch (err) {
      console.warn('Error checking active session:', err);
      return { isActive: false };
    }
  },

  // =========================================================
// AFO SINGLE ACTIVE SESSION FUNCTIONS
// =========================================================

/**
 * Try to acquire the single active session for an AFO user.
 * Returns false when another browser/tab already owns the session.
 */
async acquireAfoSession(userId: string, sessionId: string): Promise<{
  success: boolean;
  alreadyLoggedIn?: boolean;
  message?: string;
}> {
  if (!this.isAvailable() || !supabase) {
    return {
      success: false,
      message: L('Supabase is not available.', 'Supabase উপলব্ধ নয়।')
    };
  }

  try {
    const { data, error } = await supabase.rpc('acquire_afo_session', {
      p_user_id: userId,
      p_session_id: sessionId
    });

    if (error) {
      console.error('Error acquiring AFO session:', error);
      return {
        success: false,
        message: L('Unable to verify the active session.', 'সক্রিয় সেশন যাচাই করা যায়নি।')
      };
    }

    return {
      success: !!data?.success,
      alreadyLoggedIn: !!data?.already_logged_in,
      message: data?.message
    };
  } catch (err) {
    console.error('Error acquiring AFO session:', err);

    return {
      success: false,
      message: L('Unable to verify the active session.', 'সক্রিয় সেশন যাচাই করা যায়নি।')
    };
  }
},

/**
 * Keep the current AFO session alive.
 */
async heartbeatAfoSession(userId: string, sessionId: string): Promise<boolean> {
  if (!this.isAvailable() || !supabase) return false;

  try {
    const { data, error } = await supabase.rpc('heartbeat_afo_session', {
      p_user_id: userId,
      p_session_id: sessionId
    });

    if (error) {
      console.warn('Error sending AFO session heartbeat:', error);
      return false;
    }

    return !!data;
  } catch (err) {
    console.warn('Error sending AFO session heartbeat:', err);
    return false;
  }
},

/**
 * Release the active AFO session during logout.
 */
async releaseAfoSession(userId: string, sessionId: string): Promise<boolean> {
  if (!this.isAvailable() || !supabase) return false;

  try {
    const { data, error } = await supabase.rpc('release_afo_session', {
      p_user_id: userId,
      p_session_id: sessionId
    });

    if (error) {
      console.warn('Error releasing AFO session:', error);
      return false;
    }

    return !!data;
  } catch (err) {
    console.warn('Error releasing AFO session:', err);
    return false;
  }
},
  // Explicitly mark user offline (used on logout). Verified: the
  // update must return the row with is_online=false, otherwise we
  // retry once — a silently failed offline write leaves the account
  // "active" and blocks the next login for ~35 seconds.
  async setUserOffline(userId: string): Promise<boolean> {
    if (!this.isAvailable() || !supabase) return false;
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const { data, error } = await supabase
          .from('user_profiles')
          .update({ is_online: false, last_seen_at: new Date().toISOString() })
          .eq('id', userId)
          .select('is_online')
          .single();
        if (!error && data && data.is_online === false) return true;
        if (error) console.warn('Error setting user offline:', error.message);
      } catch (err) {
        console.warn('Error setting user offline:', err);
      }
    }
    return false;
  },
    // Beacon-safe offline signal — fires reliably even when the tab/browser is closing
  setUserOfflineBeacon(userId: string) {
    try {
      const supabaseUrl = (import.meta as any).env?.VITE_SUPABASE_URL || '';
      const supabaseAnonKey = (import.meta as any).env?.VITE_SUPABASE_ANON_KEY || '';
      if (!supabaseUrl || !supabaseAnonKey) return;

      fetch(`${supabaseUrl}/rest/v1/user_profiles?id=eq.${userId}`, {
        method: 'PATCH',
        keepalive: true,
        headers: {
          'Content-Type': 'application/json',
          apikey: supabaseAnonKey,
          Authorization: `Bearer ${currentAccessToken || supabaseAnonKey}`,
          Prefer: 'return=minimal'
        },
        body: JSON.stringify({ is_online: false })
      }).catch(() => {});
      } catch (err) {
        console.warn('Error sending offline beacon:', err);
      }
    },
    // Real-time single-session check for Admin: onno kono tab/browser e ekhon active ase kina
  async checkAdminActiveSession(adminId: string): Promise<{ isActive: boolean }> {
    if (!this.isAvailable() || !supabase) return { isActive: false };
    try {
      const { data, error } = await supabase
        .from('admin_accounts')
        .select('is_online, last_seen_at')
        .eq('id', adminId)
        .single();
      if (error || !data) return { isActive: false };
      const lastSeenTime = data.last_seen_at ? new Date(data.last_seen_at).getTime() : 0;
      const secondsSinceLastSeen = (Date.now() - lastSeenTime) / 1000;
      const isActive = !!data.is_online && secondsSinceLastSeen < 35;
      return { isActive };
    } catch (err) {
      console.warn('Error checking admin active session:', err);
      return { isActive: false };
    }
  },

  // Lightweight heartbeat for Admin - only updates last_seen_at + is_online
  async updateAdminHeartbeat(adminId: string) {
    if (!this.isAvailable() || !supabase) return;
    try {
      await supabase
        .from('admin_accounts')
        .update({ last_seen_at: new Date().toISOString(), is_online: true })
        .eq('id', adminId);
    } catch (err) {
      console.warn('Error sending admin heartbeat:', err);
    }
  },

  // Explicitly mark admin offline (used on logout), verified + retry
  // like setUserOffline so re-login is never blocked by a stale flag.
  async setAdminOffline(adminId: string): Promise<boolean> {
    if (!this.isAvailable() || !supabase) return false;
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const { data, error } = await supabase
          .from('admin_accounts')
          .update({ is_online: false, last_seen_at: new Date().toISOString() })
          .eq('id', adminId)
          .select('is_online')
          .single();
        if (!error && data && data.is_online === false) return true;
        if (error) console.warn('Error setting admin offline:', error.message);
      } catch (err) {
        console.warn('Error setting admin offline:', err);
      }
    }
    return false;
  },

  // Beacon-safe offline signal for Admin — fires reliably even when the tab/browser is closing
  setAdminOfflineBeacon(adminId: string) {
    try {
      const supabaseUrl = (import.meta as any).env?.VITE_SUPABASE_URL || '';
      const supabaseAnonKey = (import.meta as any).env?.VITE_SUPABASE_ANON_KEY || '';
      if (!supabaseUrl || !supabaseAnonKey) return;

      fetch(`${supabaseUrl}/rest/v1/admin_accounts?id=eq.${adminId}`, {
        method: 'PATCH',
        keepalive: true,
        headers: {
          'Content-Type': 'application/json',
          apikey: supabaseAnonKey,
          Authorization: `Bearer ${currentAccessToken || supabaseAnonKey}`,
          Prefer: 'return=minimal'
        },
        body: JSON.stringify({ is_online: false })
      }).catch(() => {});
    } catch (err) {
      console.warn('Error sending admin offline beacon:', err);
    }
  },

  // Delete User Profile
  async deleteUserProfile(id: string) {
    if (!this.isAvailable() || !supabase) return;
    try {
      await supabase.from('user_profiles').delete().eq('id', id);
    } catch (err) {
      console.warn('Error deleting user from Supabase:', err);
    }
  },

  // Save/Upsert Admin Account.
  // Credential columns (pin_hash / password) are NEVER written: admin
  // authentication lives in Supabase Auth, so a stale or forged local
  // copy cannot overwrite it.
  async saveAdminAccount(admin: AdminAccount) {
    if (!this.isAvailable() || !supabase) return;
    try {
      const dbRow = {
        id: admin.id,
        email: admin.email,
        phone: admin.phone,
        username: admin.username,
        full_name: admin.fullName,
        avatar_url: admin.avatarUrl,
        is_main_admin: admin.isMainAdmin,
        delegated_by: admin.delegatedBy,
        delegated_at: admin.delegatedAt,
        permissions: admin.permissions,
        status: admin.status,
        last_login_at: admin.lastLoginAt
      };
      await supabase.from('admin_accounts').upsert(dbRow);
    } catch (err) {
      console.warn('Error saving admin account to Supabase:', err);
    }
  },

  // Delete Admin Account
  async deleteAdminAccount(id: string) {
    if (!this.isAvailable() || !supabase) return;
    try {
      await supabase.from('admin_accounts').delete().eq('id', id);
    } catch (err) {
      console.warn('Error deleting admin from Supabase:', err);
    }
  },

  // Save Audit Log
  async saveAuditLog(log: AuditLog) {
    if (!this.isAvailable() || !supabase) return;
    try {
      const dbRow = {
        id: log.id,
        actor_email: log.actorEmail,
        actor_name: log.actorName,
        actor_role: log.actorRole,
        action: log.action,
        details: log.details,
        outlet_name: log.outletName,
        ip_address: log.ipAddress,
        timestamp: log.timestamp
      };
      await supabase.from('audit_logs').insert(dbRow);
    } catch (err) {
      console.warn('Error saving audit log to Supabase:', err);
    }
  },

  // Save Station Mail Message
  async saveMailMessage(msg: StationMailMessage) {
    if (!this.isAvailable() || !supabase) return;
    try {
      const dbRow = {
        id: msg.id,
        sender_name: msg.senderName,
        sender_role: msg.senderRole,
        sender_email: msg.senderEmail,
        recipient_user_id: msg.recipientUserId,
        recipient_outlet_id: msg.recipientOutletId,
        subject: msg.subject,
        content: msg.content,
        priority: msg.priority,
        category: msg.category,
        is_read: msg.isRead,
        created_at: msg.timestamp || new Date().toISOString()
      };
      await supabase.from('station_mail_messages').upsert(dbRow);
    } catch (err) {
      console.warn('Error saving mail message to Supabase:', err);
    }
  },

  // Delete Station Mail Message
  async deleteMailMessage(id: string) {
    if (!this.isAvailable() || !supabase) return;
    try {
      await supabase.from('station_mail_messages').delete().eq('id', id);
    } catch (err) {
      console.warn('Error deleting mail message from Supabase:', err);
    }
  },

  // Save Station Notification
  async saveNotification(notif: StationNotification) {
    if (!this.isAvailable() || !supabase) return;
    try {
      const dbRow = {
        id: notif.id,
        title: notif.title,
        message: notif.message,
        type: notif.type,
        priority: notif.priority,
        target_user_id: notif.targetUserId,
        target_outlet_id: notif.targetOutletId,
        target_audience: notif.targetAudience,
        link_tab: notif.linkTab,
        is_read: notif.isRead,
        created_at: notif.timestamp || new Date().toISOString()
      };
      await supabase.from('station_notifications').upsert(dbRow);
    } catch (err) {
      console.warn('Error saving notification to Supabase:', err);
    }
  },
    // Delete Station Notification
  async deleteNotification(id: string) {
    if (!this.isAvailable() || !supabase) return;
    try {
      await supabase.from('station_notifications').delete().eq('id', id);
    } catch (err) {
      console.warn('Error deleting notification from Supabase:', err);
    }
  },

  // Save Password Reset Request.
  // Deliberately stores NO requested PIN (plaintext or otherwise):
  // on approval the admin assigns a random PIN via set_user_pin.
  async savePasswordResetRequest(req: PasswordResetRequest) {
    if (!this.isAvailable() || !supabase) return;
    try {
      const dbRow = {
        id: req.id,
        user_id: req.userId || null,
        full_name: req.fullName,
        email_or_phone: req.emailOrPhone,
        outlet_id: req.outletId || null,
        outlet_name: req.outletName || null,
        outlet_code: req.outletCode || null,
        user_note: req.userNote,
        requested_at: req.requestedAt,
        status: req.status,
        resolved_at: req.resolvedAt || null,
        resolved_by: req.resolvedBy || null,
        admin_note: req.adminNote || null
      };
      await supabase.from('password_reset_requests').upsert(dbRow);
    } catch (err) {
      console.warn('Error saving password reset request to Supabase:', err);
    }
  },

  // Save AFO Transfer Record
  async saveTransfer(trf: AfoTransferRecord) {
    if (!this.isAvailable() || !supabase) return;
    try {
      const dbRow = {
        id: trf.id,
        user_id: trf.userId,
        user_name: trf.userName,
        user_employee_id: trf.userEmployeeId,
        user_avatar_url: trf.userAvatarUrl,
        user_email: trf.userEmail,
        user_phone: trf.userPhone,
        from_outlet_id: trf.fromOutletId,
        from_outlet_name: trf.fromOutletName,
        from_outlet_code: trf.fromOutletCode,
        from_outlet_address: trf.fromOutletAddress,
        to_outlet_id: trf.toOutletId,
        to_outlet_name: trf.toOutletName,
        to_outlet_code: trf.toOutletCode,
        to_outlet_address: trf.toOutletAddress,
        transferred_at: trf.transferredAt,
        transferred_by: trf.transferredBy,
        revoke_previous_outlet_access: trf.revokePreviousOutletAccess,
        admin_note: trf.adminNote
      };
      await supabase.from('afo_transfers').upsert(dbRow);
    } catch (err) {
      console.warn('Error saving transfer to Supabase:', err);
    }
  },

  // Save Governance Settings
  async saveGovernanceSettings(settings: PortalGovernanceSettings) {
    if (!this.isAvailable() || !supabase) return;
    try {
      await supabase.from('portal_governance').upsert({
        id: 'global_governance',
        settings,
        updated_at: new Date().toISOString()
      });
    } catch (err) {
      console.warn('Error saving governance settings to Supabase:', err);
    }
  },

  // Realtime Subscriptions for live updates (Admin & Outlet sync)
  // Admin: set section access for one user (userId) or all users (null).
  // Partial unique indexes mean upsert needs the matching conflict target,
  // so update-then-insert is used instead.
  async setSectionAccess(userId: string | null, sectionId: string, enabled: boolean): Promise<SectionAccessRecord | null> {
    if (!this.isAvailable() || !supabase) return null;
    try {
      let q = supabase.from('section_access').update({ enabled, updated_at: new Date().toISOString() }).eq('section_id', sectionId);
      q = userId ? q.eq('user_id', userId) : q.is('user_id', null);
      const { data: updated, error: updateError } = await q.select('*');
      if (updateError) throw updateError;
      if (updated && updated.length) return mapDbToSectionAccess(updated[0]);
      const { data, error } = await supabase
        .from('section_access')
        .insert({ user_id: userId, section_id: sectionId, enabled })
        .select('*')
        .single();
      if (error) throw error;
      return mapDbToSectionAccess(data);
    } catch (err) {
      console.warn('Error setting section access:', err);
      return null;
    }
  },

  // Admin: remove override row(s) back to default. sectionId null = all sections.
  async resetSectionAccess(userId: string | null, sectionId: string | null): Promise<boolean> {
    if (!this.isAvailable() || !supabase) return false;
    try {
      let q = supabase.from('section_access').delete();
      q = userId ? q.eq('user_id', userId) : q.is('user_id', null);
      if (sectionId) q = q.eq('section_id', sectionId);
      const { error } = await q;
      if (error) throw error;
      return true;
    } catch (err) {
      console.warn('Error resetting section access:', err);
      return false;
    }
  },

  subscribeToChanges(callbacks: {
    onChequeCardChange?: (payload: any) => void;
    onLoanChange?: (payload: any) => void;
    onSubmissionChange?: (payload: any) => void;
    onUserChange?: (payload: any) => void;
    onAdminChange?: (payload: any) => void;
    onOutletChange?: (payload: any) => void;
    onNotificationChange?: (payload: any) => void;
    onMailChange?: (payload: any) => void;
    onResetRequestChange?: (payload: any) => void;
    onTransferChange?: (payload: any) => void;
    onAllAccountChange?: (payload: any) => void;
    onSectionAccessChange?: (payload: any) => void;
  }) {
    if (!this.isAvailable() || !supabase) return () => {};

    const channel = supabase
      .channel('brac_live_outlet_sync')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'cheque_card_registry' },
        (payload) => callbacks.onChequeCardChange?.(payload)
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'loan_records' },
        (payload) => callbacks.onLoanChange?.(payload)
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'work_submissions' },
        (payload) => callbacks.onSubmissionChange?.(payload)
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'user_profiles' },
        (payload) => callbacks.onUserChange?.(payload)
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'admin_accounts' },
        (payload) => callbacks.onAdminChange?.(payload)
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'outlets' },
        (payload) => callbacks.onOutletChange?.(payload)
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'station_notifications' },
        (payload) => callbacks.onNotificationChange?.(payload)
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'station_mail_messages' },
        (payload) => callbacks.onMailChange?.(payload)
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'password_reset_requests' },
        (payload) => callbacks.onResetRequestChange?.(payload)
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'afo_transfers' },
        (payload) => callbacks.onTransferChange?.(payload)
      )
            .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'all_accounts' },
        (payload) => callbacks.onAllAccountChange?.(payload)
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'section_access' },
        (payload) => callbacks.onSectionAccessChange?.(payload)
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }
};
