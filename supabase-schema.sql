-- ==============================================================================
-- BRAC BANK AFO WORK STATION - SUPABASE DATABASE SCHEMA
-- Multi-Tenancy by Outlet, Real-Time Sync, Categorized Reporting, and Full Cloud Data Architecture
-- ==============================================================================

-- Enable UUID extension if not enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. OUTLETS TABLE
CREATE TABLE IF NOT EXISTS public.outlets (
    id TEXT PRIMARY KEY,
    code TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    district TEXT NOT NULL DEFAULT 'Dhaka',
    division TEXT NOT NULL DEFAULT 'Dhaka',
    zone TEXT NOT NULL DEFAULT 'Operations Division',
    manager_name TEXT NOT NULL DEFAULT 'Branch Manager',
    manager_phone TEXT,
    contact_number TEXT,
    contact_email TEXT,
    address TEXT NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT true,
        operating_hours TEXT,
    established_year TEXT,
    is_suspended BOOLEAN NOT NULL DEFAULT false,
    is_deleted BOOLEAN NOT NULL DEFAULT false,
    status TEXT NOT NULL DEFAULT 'ACTIVE',
    suspended_at TIMESTAMPTZ,
    suspended_reason TEXT,
    deleted_at TIMESTAMPTZ,
    deleted_reason TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 2. USER PROFILES (AFO OFFICERS) TABLE
CREATE TABLE IF NOT EXISTS public.user_profiles (
    id TEXT PRIMARY KEY,
    email TEXT NOT NULL UNIQUE,
    username TEXT NOT NULL UNIQUE,
    password TEXT NOT NULL DEFAULT '1234',
    full_name TEXT NOT NULL,
    phone TEXT NOT NULL,
    avatar_url TEXT,
    outlet_id TEXT NOT NULL,
    outlet_name TEXT NOT NULL,
    outlet_code TEXT,
    outlet_location TEXT,
    employee_id TEXT,
    designation TEXT DEFAULT 'Assistant Field Officer (AFO)',
    years_of_service NUMERIC DEFAULT 0,
    bio TEXT,
    blood_group TEXT,
    emergency_contact TEXT,
    supervisor_name TEXT,
    facebook TEXT,
    instagram TEXT,
    whatsapp TEXT,
    role TEXT NOT NULL DEFAULT 'USER',
    status TEXT NOT NULL DEFAULT 'ACTIVE',
    previous_outlet_ids TEXT[] DEFAULT '{}',
    previous_outlet_access_revoked BOOLEAN NOT NULL DEFAULT false,
    needs_reset_login_notice BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    last_login_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now())
);

-- 3. ADMIN ACCOUNTS TABLE
CREATE TABLE IF NOT EXISTS public.admin_accounts (
    id TEXT PRIMARY KEY,
    email TEXT NOT NULL UNIQUE,
    phone TEXT,
    username TEXT NOT NULL UNIQUE,
    pin_hash TEXT NOT NULL,
    password TEXT NOT NULL,
    full_name TEXT NOT NULL,
    avatar_url TEXT,
    is_main_admin BOOLEAN NOT NULL DEFAULT false,
    delegated_by TEXT,
    delegated_at TIMESTAMPTZ,
    permissions TEXT[] NOT NULL DEFAULT ARRAY['VIEW_ALL', 'MANAGE_USERS', 'MODIFY_OUTLETS'],
    status TEXT NOT NULL DEFAULT 'ACTIVE',
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    last_login_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now())
);

-- 4. CHEQUE & DEBIT CARD REGISTRY TABLE
CREATE TABLE IF NOT EXISTS public.cheque_card_registry (
    id TEXT PRIMARY KEY,
    type TEXT NOT NULL CHECK (type IN ('CHEQUE', 'CARD')),
    account_number TEXT NOT NULL,
    mobile_number TEXT NOT NULL,
    received_date DATE NOT NULL,
    status TEXT NOT NULL DEFAULT 'RECEIVED' CHECK (status IN ('RECEIVED', 'DELIVERED_TO_CUSTOMER', 'RETURNED', 'DESTROYED_EXPIRED')),
    outlet_id TEXT NOT NULL,
    outlet_name TEXT NOT NULL,
    user_id TEXT,
    user_name TEXT,
    delivery_date DATE,
    delivered_at TIMESTAMPTZ,
    delivered_to_name TEXT,
    delivered_to_phone TEXT,
    delivered_to_relation TEXT,
    notes TEXT,
    destroyed_at DATE,
    destruction_reason TEXT,
    is_locked BOOLEAN NOT NULL DEFAULT false,
    
    -- Cheque-specific fields
    account_title TEXT,
    leaf_count INTEGER,
    start_cch_number TEXT,
    end_cch_number TEXT,
    
    -- Card-specific fields
    card_name TEXT,
    card_type TEXT,
    
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 5. LOAN RECORDS TABLE
CREATE TABLE IF NOT EXISTS public.loan_records (
    id TEXT PRIMARY KEY,
    account_title TEXT NOT NULL,
    customer_name TEXT NOT NULL,
    mobile_number TEXT NOT NULL,
    loan_account_number TEXT NOT NULL,
    loan_amount NUMERIC NOT NULL DEFAULT 0,
    monthly_installment NUMERIC NOT NULL DEFAULT 0,
    disbursement_date DATE NOT NULL,
    interest_rate NUMERIC NOT NULL DEFAULT 9,
    loan_tenure_years NUMERIC NOT NULL DEFAULT 1,
    loan_status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (loan_status IN ('ACTIVE', 'CLOSED', 'OVERDUE', 'DEFAULTED')),
    outlet_id TEXT NOT NULL,
    outlet_name TEXT NOT NULL,
    user_id TEXT,
    user_name TEXT,
    notes TEXT,
    is_locked BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 6. WORK SUBMISSIONS STREAM TABLE
CREATE TABLE IF NOT EXISTS public.work_submissions (
    id TEXT PRIMARY KEY,
    tracking_no TEXT NOT NULL UNIQUE,
    user_id TEXT NOT NULL,
    user_name TEXT NOT NULL,
    user_email TEXT NOT NULL,
    employee_id TEXT,
    outlet_id TEXT NOT NULL,
    outlet_name TEXT NOT NULL,
    customer_name TEXT NOT NULL,
    customer_phone TEXT NOT NULL,
    customer_nid TEXT,
    account_or_card_number TEXT NOT NULL,
    service_category TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'RECEIVED_AT_OUTLET',
    cheque_leaf_count INTEGER,
    cheque_serial_start TEXT,
    cheque_serial_end TEXT,
    card_last_4_digits TEXT,
    card_type TEXT,
    delivery_acknowledgment_signed BOOLEAN NOT NULL DEFAULT false,
    priority_level TEXT NOT NULL DEFAULT 'NORMAL',
    notes TEXT,
    processed_by TEXT,
    is_locked BOOLEAN NOT NULL DEFAULT false,
    submitted_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 7. STATION MAIL & MEMOS TABLE
CREATE TABLE IF NOT EXISTS public.station_mail_messages (
    id TEXT PRIMARY KEY,
    sender_name TEXT NOT NULL,
    sender_role TEXT NOT NULL DEFAULT 'ADMIN',
    sender_email TEXT NOT NULL,
    sender_outlet_id TEXT,
    sender_outlet_name TEXT,
    recipient_user_id TEXT NOT NULL DEFAULT 'ALL',
    recipient_outlet_id TEXT NOT NULL DEFAULT 'ALL',
    subject TEXT NOT NULL,
    content TEXT NOT NULL,
    priority TEXT NOT NULL DEFAULT 'NORMAL' CHECK (priority IN ('NORMAL', 'IMPORTANT', 'URGENT')),
    category TEXT NOT NULL DEFAULT 'DIRECT_MEMO' CHECK (category IN ('CIRCULAR', 'OPERATION_UPDATE', 'AUDIT_NOTICE', 'DIRECT_MEMO')),
    is_read BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 8. STATION NOTIFICATIONS TABLE
CREATE TABLE IF NOT EXISTS public.station_notifications (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    type TEXT NOT NULL DEFAULT 'INFO' CHECK (type IN ('ADMIN_NOTE', 'APPROVAL', 'SYNC', 'ALERT', 'INFO')),
    priority TEXT NOT NULL DEFAULT 'MEDIUM' CHECK (priority IN ('LOW', 'MEDIUM', 'HIGH')),
    target_user_id TEXT NOT NULL DEFAULT 'ALL',
    target_outlet_id TEXT NOT NULL DEFAULT 'ALL',
    target_audience TEXT NOT NULL DEFAULT 'ALL' CHECK (target_audience IN ('ADMIN_ONLY', 'USER_ONLY', 'ALL')),
    link_tab TEXT DEFAULT 'dashboard',
    is_read BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 9. PASSWORD RESET REQUESTS TABLE
CREATE TABLE IF NOT EXISTS public.password_reset_requests (
    id TEXT PRIMARY KEY,
    user_id TEXT,
    full_name TEXT NOT NULL,
    email_or_phone TEXT NOT NULL,
    outlet_id TEXT,
    outlet_name TEXT,
    outlet_code TEXT,
    user_note TEXT NOT NULL,
    requested_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    status TEXT NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'RESOLVED', 'REJECTED', 'CANCELLED')),
    resolved_at TIMESTAMPTZ,
    resolved_by TEXT,
    admin_note TEXT
);

-- 10. AFO TRANSFERS HISTORY TABLE
CREATE TABLE IF NOT EXISTS public.afo_transfers (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    user_name TEXT NOT NULL,
    user_employee_id TEXT,
    user_avatar_url TEXT,
    user_email TEXT,
    user_phone TEXT,
    from_outlet_id TEXT NOT NULL,
    from_outlet_name TEXT NOT NULL,
    from_outlet_code TEXT,
    from_outlet_address TEXT,
    to_outlet_id TEXT NOT NULL,
    to_outlet_name TEXT NOT NULL,
    to_outlet_code TEXT,
    to_outlet_address TEXT,
    transferred_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    transferred_by TEXT NOT NULL,
    revoke_previous_outlet_access BOOLEAN NOT NULL DEFAULT true,
    admin_note TEXT
);

-- 11. AUDIT LOGS TABLE
CREATE TABLE IF NOT EXISTS public.audit_logs (
    id TEXT PRIMARY KEY,
    actor_email TEXT NOT NULL,
    actor_name TEXT NOT NULL,
    actor_role TEXT NOT NULL,
    action TEXT NOT NULL,
    details TEXT NOT NULL,
    outlet_name TEXT NOT NULL,
    ip_address TEXT,
    timestamp TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 12. PORTAL GOVERNANCE SETTINGS TABLE
CREATE TABLE IF NOT EXISTS public.portal_governance (
    id TEXT PRIMARY KEY DEFAULT 'global_governance',
    settings JSONB NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- ==============================================================================
-- INDEXES FOR MAXIMUM QUERY PERFORMANCE & OUTLET ISOLATION
-- ==============================================================================
CREATE INDEX IF NOT EXISTS idx_cheque_card_outlet ON public.cheque_card_registry(outlet_id, status);
CREATE INDEX IF NOT EXISTS idx_cheque_card_type ON public.cheque_card_registry(type, received_date);
CREATE INDEX IF NOT EXISTS idx_loan_outlet ON public.loan_records(outlet_id, loan_status);
CREATE INDEX IF NOT EXISTS idx_work_submissions_outlet ON public.work_submissions(outlet_id, status);
CREATE INDEX IF NOT EXISTS idx_work_submissions_user ON public.work_submissions(user_id);
CREATE INDEX IF NOT EXISTS idx_user_profiles_outlet ON public.user_profiles(outlet_id);
CREATE INDEX IF NOT EXISTS idx_station_notifs_target ON public.station_notifications(target_user_id, target_outlet_id);
CREATE INDEX IF NOT EXISTS idx_station_mail_recipient ON public.station_mail_messages(recipient_user_id, recipient_outlet_id);

-- ==============================================================================
-- ENABLE REALTIME PUBLICATION FOR ALL OPERATIONAL TABLES
-- ==============================================================================
ALTER PUBLICATION supabase_realtime ADD TABLE public.outlets;
ALTER PUBLICATION supabase_realtime ADD TABLE public.user_profiles;
ALTER PUBLICATION supabase_realtime ADD TABLE public.admin_accounts;
ALTER PUBLICATION supabase_realtime ADD TABLE public.cheque_card_registry;
ALTER PUBLICATION supabase_realtime ADD TABLE public.loan_records;
ALTER PUBLICATION supabase_realtime ADD TABLE public.work_submissions;
ALTER PUBLICATION supabase_realtime ADD TABLE public.station_mail_messages;
ALTER PUBLICATION supabase_realtime ADD TABLE public.station_notifications;
ALTER PUBLICATION supabase_realtime ADD TABLE public.password_reset_requests;
ALTER PUBLICATION supabase_realtime ADD TABLE public.afo_transfers;
ALTER PUBLICATION supabase_realtime ADD TABLE public.portal_governance;

-- ==============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES - OPEN FOR ANONYMOUS APPLET & SECURED AT SERVICE LEVEL
-- ==============================================================================
ALTER TABLE public.outlets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cheque_card_registry ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.loan_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.work_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.station_mail_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.station_notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.password_reset_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.afo_transfers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.portal_governance ENABLE ROW LEVEL SECURITY;

CREATE POLICY "select_outlets" ON public.outlets FOR SELECT USING (true);
CREATE POLICY "insert_outlets" ON public.outlets FOR INSERT WITH CHECK (true);
CREATE POLICY "update_outlets" ON public.outlets FOR UPDATE USING (true) WITH CHECK (true);

CREATE POLICY "select_user_profiles" ON public.user_profiles FOR SELECT USING (true);
CREATE POLICY "insert_user_profiles" ON public.user_profiles FOR INSERT WITH CHECK (true);
CREATE POLICY "update_user_profiles" ON public.user_profiles FOR UPDATE USING (true) WITH CHECK (true);

CREATE POLICY "select_admin_accounts" ON public.admin_accounts FOR SELECT USING (true);
CREATE POLICY "insert_admin_accounts" ON public.admin_accounts FOR INSERT WITH CHECK (true);
CREATE POLICY "update_admin_accounts" ON public.admin_accounts FOR UPDATE USING (true) WITH CHECK (true);

CREATE POLICY "select_cheque_card_registry" ON public.cheque_card_registry FOR SELECT USING (true);
CREATE POLICY "insert_cheque_card_registry" ON public.cheque_card_registry FOR INSERT WITH CHECK (true);
CREATE POLICY "update_cheque_card_registry" ON public.cheque_card_registry FOR UPDATE USING (true) WITH CHECK (true);

CREATE POLICY "select_loan_records" ON public.loan_records FOR SELECT USING (true);
CREATE POLICY "insert_loan_records" ON public.loan_records FOR INSERT WITH CHECK (true);
CREATE POLICY "update_loan_records" ON public.loan_records FOR UPDATE USING (true) WITH CHECK (true);

CREATE POLICY "select_work_submissions" ON public.work_submissions FOR SELECT USING (true);
CREATE POLICY "insert_work_submissions" ON public.work_submissions FOR INSERT WITH CHECK (true);
CREATE POLICY "update_work_submissions" ON public.work_submissions FOR UPDATE USING (true) WITH CHECK (true);

CREATE POLICY "select_station_mail_messages" ON public.station_mail_messages FOR SELECT USING (true);
CREATE POLICY "insert_station_mail_messages" ON public.station_mail_messages FOR INSERT WITH CHECK (true);
CREATE POLICY "update_station_mail_messages" ON public.station_mail_messages FOR UPDATE USING (true) WITH CHECK (true);

CREATE POLICY "select_station_notifications" ON public.station_notifications FOR SELECT USING (true);
CREATE POLICY "insert_station_notifications" ON public.station_notifications FOR INSERT WITH CHECK (true);
CREATE POLICY "update_station_notifications" ON public.station_notifications FOR UPDATE USING (true) WITH CHECK (true);

CREATE POLICY "select_password_reset_requests" ON public.password_reset_requests FOR SELECT USING (true);
CREATE POLICY "insert_password_reset_requests" ON public.password_reset_requests FOR INSERT WITH CHECK (true);
CREATE POLICY "update_password_reset_requests" ON public.password_reset_requests FOR UPDATE USING (true) WITH CHECK (true);

CREATE POLICY "select_afo_transfers" ON public.afo_transfers FOR SELECT USING (true);
CREATE POLICY "insert_afo_transfers" ON public.afo_transfers FOR INSERT WITH CHECK (true);
CREATE POLICY "update_afo_transfers" ON public.afo_transfers FOR UPDATE USING (true) WITH CHECK (true);

CREATE POLICY "select_audit_logs" ON public.audit_logs FOR SELECT USING (true);
CREATE POLICY "insert_audit_logs" ON public.audit_logs FOR INSERT WITH CHECK (true);
CREATE POLICY "update_audit_logs" ON public.audit_logs FOR UPDATE USING (true) WITH CHECK (true);

CREATE POLICY "select_portal_governance" ON public.portal_governance FOR SELECT USING (true);
CREATE POLICY "insert_portal_governance" ON public.portal_governance FOR INSERT WITH CHECK (true);
CREATE POLICY "update_portal_governance" ON public.portal_governance FOR UPDATE USING (true) WITH CHECK (true);


-- ==============================================================================
-- DENOMINATION SEGREGATION MODULE (Added separately, does not affect existing tables)
-- ==============================================================================

-- 13. CUSTOMER ACCOUNTS DIRECTORY TABLE (Savings/Current)
CREATE TABLE IF NOT EXISTS public.customer_accounts (
    id TEXT PRIMARY KEY,
    account_number TEXT NOT NULL,
    account_title TEXT NOT NULL,
    mobile_number TEXT NOT NULL,
    account_category TEXT NOT NULL DEFAULT 'SAVINGS' CHECK (account_category IN ('SAVINGS', 'CURRENT')),
    outlet_id TEXT NOT NULL,
    outlet_name TEXT NOT NULL,
    user_id TEXT,
    user_name TEXT,
    status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'INACTIVE')),
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 14. DENOMINATION SEGREGATION RECORDS TABLE
CREATE TABLE IF NOT EXISTS public.denomination_segregations (
    id TEXT PRIMARY KEY,
    transaction_type TEXT NOT NULL CHECK (transaction_type IN ('CD', 'CW', 'ID', 'LD', 'LR')),
    note_1 INTEGER NOT NULL DEFAULT 0,
    note_2 INTEGER NOT NULL DEFAULT 0,
    note_5 INTEGER NOT NULL DEFAULT 0,
    note_10 INTEGER NOT NULL DEFAULT 0,
    note_20 INTEGER NOT NULL DEFAULT 0,
    note_50 INTEGER NOT NULL DEFAULT 0,
    note_100 INTEGER NOT NULL DEFAULT 0,
    note_200 INTEGER NOT NULL DEFAULT 0,
    note_500 INTEGER NOT NULL DEFAULT 0,
    note_1000 INTEGER NOT NULL DEFAULT 0,
    total_received_amount NUMERIC NOT NULL DEFAULT 0,
    charge_applied BOOLEAN NOT NULL DEFAULT false,
    charge_amount NUMERIC NOT NULL DEFAULT 0,
    return_amount NUMERIC NOT NULL DEFAULT 0,
    actual_amount NUMERIC NOT NULL DEFAULT 0,
    linked_account_source TEXT NOT NULL CHECK (linked_account_source IN ('LOAN_ACCOUNT', 'CHEQUE_CARD', 'CUSTOMER_ACCOUNT')),
    linked_account_id TEXT,
    account_number TEXT,
    account_title TEXT,
    customer_name TEXT,
        mobile_number TEXT,
    bearer_name TEXT,
    outlet_id TEXT NOT NULL,
    outlet_name TEXT NOT NULL,
    user_id TEXT,
    user_name TEXT,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

ALTER TABLE public.customer_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.denomination_segregations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "select_customer_accounts" ON public.customer_accounts FOR SELECT USING (true);
CREATE POLICY "insert_customer_accounts" ON public.customer_accounts FOR INSERT WITH CHECK (true);
CREATE POLICY "update_customer_accounts" ON public.customer_accounts FOR UPDATE USING (true) WITH CHECK (true);

CREATE POLICY "select_denomination_segregations" ON public.denomination_segregations FOR SELECT USING (true);
CREATE POLICY "insert_denomination_segregations" ON public.denomination_segregations FOR INSERT WITH CHECK (true);
CREATE POLICY "update_denomination_segregations" ON public.denomination_segregations FOR UPDATE USING (true) WITH CHECK (true);

-- ==============================================================================
-- TOTAL CASH ANALYSIS MODULE (Mother Amount / Transfer / Vault)
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.mother_amounts (
    id TEXT PRIMARY KEY,
    outlet_id TEXT NOT NULL,
    outlet_name TEXT NOT NULL,
    amount NUMERIC NOT NULL DEFAULT 0,
    note TEXT,
    set_by_user_id TEXT,
    set_by_user_name TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.outlet_transfers (
    id TEXT PRIMARY KEY,
    outlet_id TEXT NOT NULL,
    outlet_name TEXT NOT NULL,
    amount NUMERIC NOT NULL DEFAULT 0,
    note TEXT,
    set_by_user_id TEXT,
    set_by_user_name TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.outlet_vaults (
    id TEXT PRIMARY KEY,
    outlet_id TEXT NOT NULL,
    outlet_name TEXT NOT NULL,
    amount NUMERIC NOT NULL DEFAULT 0,
    note TEXT,
    set_by_user_id TEXT,
    set_by_user_name TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

ALTER TABLE public.mother_amounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.outlet_transfers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.outlet_vaults ENABLE ROW LEVEL SECURITY;

CREATE POLICY "select_mother_amounts" ON public.mother_amounts FOR SELECT USING (true);
CREATE POLICY "insert_mother_amounts" ON public.mother_amounts FOR INSERT WITH CHECK (true);

CREATE POLICY "select_outlet_transfers" ON public.outlet_transfers FOR SELECT USING (true);
CREATE POLICY "insert_outlet_transfers" ON public.outlet_transfers FOR INSERT WITH CHECK (true);

CREATE POLICY "select_outlet_vaults" ON public.outlet_vaults FOR SELECT USING (true);
CREATE POLICY "insert_outlet_vaults" ON public.outlet_vaults FOR INSERT WITH CHECK (true);

-- ==============================================================================
-- AFO CASH TRANSFER MODULE (RTGS / Move Money)
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.cash_transfers (
    id TEXT PRIMARY KEY,
    transfer_type TEXT NOT NULL CHECK (transfer_type IN ('RTGS', 'MOVE_MONEY')),
    amount NUMERIC NOT NULL DEFAULT 0,
    note_1 INTEGER NOT NULL DEFAULT 0,
    note_2 INTEGER NOT NULL DEFAULT 0,
    note_5 INTEGER NOT NULL DEFAULT 0,
    note_10 INTEGER NOT NULL DEFAULT 0,
    note_20 INTEGER NOT NULL DEFAULT 0,
    note_50 INTEGER NOT NULL DEFAULT 0,
    note_100 INTEGER NOT NULL DEFAULT 0,
    note_200 INTEGER NOT NULL DEFAULT 0,
    note_500 INTEGER NOT NULL DEFAULT 0,
    note_1000 INTEGER NOT NULL DEFAULT 0,
    outlet_id TEXT NOT NULL,
    outlet_name TEXT NOT NULL,
    user_id TEXT,
    user_name TEXT,
    note TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

ALTER TABLE public.cash_transfers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "select_cash_transfers" ON public.cash_transfers FOR SELECT USING (true);
CREATE POLICY "insert_cash_transfers" ON public.cash_transfers FOR INSERT WITH CHECK (true);

-- ==============================================================================
-- NOTE & RULE MODULE
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.afo_notes (
    id TEXT PRIMARY KEY,
    outlet_id TEXT NOT NULL,
    outlet_name TEXT NOT NULL,
    user_id TEXT NOT NULL,
    user_name TEXT NOT NULL,
    title TEXT NOT NULL,
    content_html TEXT NOT NULL,
    note_date TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.outlet_rules (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    sector TEXT,
    content_html TEXT NOT NULL,
    rule_date TEXT NOT NULL,
    outlet_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_by_user_id TEXT,
    created_by_user_name TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

ALTER TABLE public.afo_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.outlet_rules ENABLE ROW LEVEL SECURITY;

CREATE POLICY "select_afo_notes" ON public.afo_notes FOR SELECT USING (true);
CREATE POLICY "insert_afo_notes" ON public.afo_notes FOR INSERT WITH CHECK (true);
CREATE POLICY "delete_afo_notes" ON public.afo_notes FOR DELETE USING (true);

CREATE POLICY "select_outlet_rules" ON public.outlet_rules FOR SELECT USING (true);
CREATE POLICY "insert_outlet_rules" ON public.outlet_rules FOR INSERT WITH CHECK (true);
CREATE POLICY "update_outlet_rules" ON public.outlet_rules FOR UPDATE USING (true) WITH CHECK (true);
CREATE POLICY "delete_outlet_rules" ON public.outlet_rules FOR DELETE USING (true);

-- ==============================================================================
-- TRANSFER TO OUTLET — Destination Outlet Support
-- ==============================================================================

ALTER TABLE public.cash_transfers ADD COLUMN IF NOT EXISTS destination_outlet_id TEXT;
ALTER TABLE public.cash_transfers ADD COLUMN IF NOT EXISTS destination_outlet_name TEXT;

-- ==============================================================================
-- CROSS-OUTLET CASH RECEIVING SUPPORT (Denomination Segregation)
-- ==============================================================================

ALTER TABLE public.denomination_segregations ADD COLUMN IF NOT EXISTS cross_outlet_id TEXT;
ALTER TABLE public.denomination_segregations ADD COLUMN IF NOT EXISTS cross_outlet_name TEXT;
ALTER TABLE public.denomination_segregations ADD COLUMN IF NOT EXISTS cross_outlet_direction TEXT;

-- ==============================================================================
-- CHANGE (VANGTI) TRANSACTION SUPPORT — Received Denomination columns
-- ==============================================================================

ALTER TABLE public.denomination_segregations ADD COLUMN IF NOT EXISTS change_note_1 INTEGER DEFAULT 0;
ALTER TABLE public.denomination_segregations ADD COLUMN IF NOT EXISTS change_note_2 INTEGER DEFAULT 0;
ALTER TABLE public.denomination_segregations ADD COLUMN IF NOT EXISTS change_note_5 INTEGER DEFAULT 0;
ALTER TABLE public.denomination_segregations ADD COLUMN IF NOT EXISTS change_note_10 INTEGER DEFAULT 0;
ALTER TABLE public.denomination_segregations ADD COLUMN IF NOT EXISTS change_note_20 INTEGER DEFAULT 0;
ALTER TABLE public.denomination_segregations ADD COLUMN IF NOT EXISTS change_note_50 INTEGER DEFAULT 0;
ALTER TABLE public.denomination_segregations ADD COLUMN IF NOT EXISTS change_note_100 INTEGER DEFAULT 0;
ALTER TABLE public.denomination_segregations ADD COLUMN IF NOT EXISTS change_note_200 INTEGER DEFAULT 0;
ALTER TABLE public.denomination_segregations ADD COLUMN IF NOT EXISTS change_note_500 INTEGER DEFAULT 0;
ALTER TABLE public.denomination_segregations ADD COLUMN IF NOT EXISTS change_note_1000 INTEGER DEFAULT 0;

-- ==============================================================================
-- SUPPORTING MODULE
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.supporting_records (
    id TEXT PRIMARY KEY,
    funding_source TEXT NOT NULL DEFAULT 'CASH' CHECK (funding_source IN ('CASH', 'BALANCE')),
    note_1 INTEGER DEFAULT 0,
    note_2 INTEGER DEFAULT 0,
    note_5 INTEGER DEFAULT 0,
    note_10 INTEGER DEFAULT 0,
    note_20 INTEGER DEFAULT 0,
    note_50 INTEGER DEFAULT 0,
    note_100 INTEGER DEFAULT 0,
    note_200 INTEGER DEFAULT 0,
    note_500 INTEGER DEFAULT 0,
    note_1000 INTEGER DEFAULT 0,
    amount NUMERIC NOT NULL DEFAULT 0,
    recipient_name TEXT NOT NULL,
    mobile_number TEXT,
    sme_officer_name TEXT,
    account_number TEXT,
    account_title TEXT,
    purpose TEXT,
    supporting_date TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'RECOVERED')),
    recovered_at TIMESTAMPTZ,
    recovered_by TEXT,
    outlet_id TEXT NOT NULL,
    outlet_name TEXT NOT NULL,
    user_id TEXT,
    user_name TEXT,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

ALTER TABLE public.supporting_records ENABLE ROW LEVEL SECURITY;

CREATE POLICY "select_supporting_records" ON public.supporting_records FOR SELECT USING (true);
CREATE POLICY "insert_supporting_records" ON public.supporting_records FOR INSERT WITH CHECK (true);
CREATE POLICY "update_supporting_records" ON public.supporting_records FOR UPDATE USING (true) WITH CHECK (true);

ALTER TABLE public.supporting_records ADD COLUMN IF NOT EXISTS recovered_funding_source TEXT;
ALTER TABLE public.supporting_records ADD COLUMN IF NOT EXISTS recovered_amount NUMERIC DEFAULT 0;
ALTER TABLE public.supporting_records ADD COLUMN IF NOT EXISTS recovered_note_1 INTEGER DEFAULT 0;
ALTER TABLE public.supporting_records ADD COLUMN IF NOT EXISTS recovered_note_2 INTEGER DEFAULT 0;
ALTER TABLE public.supporting_records ADD COLUMN IF NOT EXISTS recovered_note_5 INTEGER DEFAULT 0;
ALTER TABLE public.supporting_records ADD COLUMN IF NOT EXISTS recovered_note_10 INTEGER DEFAULT 0;
ALTER TABLE public.supporting_records ADD COLUMN IF NOT EXISTS recovered_note_20 INTEGER DEFAULT 0;
ALTER TABLE public.supporting_records ADD COLUMN IF NOT EXISTS recovered_note_50 INTEGER DEFAULT 0;
ALTER TABLE public.supporting_records ADD COLUMN IF NOT EXISTS recovered_note_100 INTEGER DEFAULT 0;
ALTER TABLE public.supporting_records ADD COLUMN IF NOT EXISTS recovered_note_200 INTEGER DEFAULT 0;
ALTER TABLE public.supporting_records ADD COLUMN IF NOT EXISTS recovered_note_500 INTEGER DEFAULT 0;
ALTER TABLE public.supporting_records ADD COLUMN IF NOT EXISTS recovered_note_1000 INTEGER DEFAULT 0;

-- ==============================================================================
-- DENOMINATION MANUAL ADJUSTMENT MODULE
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.denomination_adjustments (
    id TEXT PRIMARY KEY,
    outlet_id TEXT NOT NULL,
    outlet_name TEXT NOT NULL,
    denom_key TEXT NOT NULL,
    denom_value NUMERIC NOT NULL,
    previous_count INTEGER NOT NULL DEFAULT 0,
    new_count INTEGER NOT NULL DEFAULT 0,
    change_amount NUMERIC NOT NULL DEFAULT 0,
    set_by_user_id TEXT,
    set_by_user_name TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

ALTER TABLE public.denomination_adjustments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "select_denomination_adjustments" ON public.denomination_adjustments FOR SELECT USING (true);
CREATE POLICY "insert_denomination_adjustments" ON public.denomination_adjustments FOR INSERT WITH CHECK (true);

ALTER TABLE public.portal_governance ADD COLUMN IF NOT EXISTS allow_denomination_manual_edit BOOLEAN DEFAULT false;

-- ==============================================================================
-- COURIER SECTION MODULE (outlet file courier records)
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.courier_records (
    id TEXT PRIMARY KEY,
    courier_date DATE NOT NULL,
    account_title TEXT NOT NULL,
    account_number TEXT NOT NULL,
    mobile_number TEXT NOT NULL,
    account_type TEXT NOT NULL CHECK (account_type IN ('SBA','CAA','SPPRB','ABSAD','ABSDN','SRPPT','SRTHM','CSTUG','SRPPR')),
    note TEXT,
    outlet_id TEXT,
    outlet_name TEXT,
    outlet_code TEXT,
    user_id TEXT,
    user_name TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_courier_records_outlet_date ON public.courier_records(outlet_id, courier_date DESC);
CREATE INDEX IF NOT EXISTS idx_courier_records_account_number ON public.courier_records(account_number);
CREATE INDEX IF NOT EXISTS idx_courier_records_courier_date ON public.courier_records(courier_date DESC);

ALTER TABLE public.courier_records ENABLE ROW LEVEL SECURITY;
CREATE POLICY "select_courier_records" ON public.courier_records FOR SELECT USING (true);
CREATE POLICY "insert_courier_records" ON public.courier_records FOR INSERT WITH CHECK (true);
CREATE POLICY "update_courier_records" ON public.courier_records FOR UPDATE USING (true) WITH CHECK (true);
CREATE POLICY "delete_courier_records" ON public.courier_records FOR DELETE USING (true);

-- Courier file status: PENDING (still at office) / SENT (couriered)
ALTER TABLE public.courier_records ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'PENDING';
ALTER TABLE public.courier_records DROP CONSTRAINT IF EXISTS courier_records_status_check;
ALTER TABLE public.courier_records ADD CONSTRAINT courier_records_status_check CHECK (status IN ('PENDING','SENT'));
CREATE INDEX IF NOT EXISTS idx_courier_records_status ON public.courier_records(status);

-- Date a pending courier file was actually sent
ALTER TABLE public.courier_records ADD COLUMN IF NOT EXISTS sent_date DATE;

-- Courier tracking ID (optional, added 2026-12-31)
alter table public.courier_records add column if not exists tracking_id text;
create index if not exists idx_courier_records_tracking_id on public.courier_records (tracking_id);

-- Courier company name (optional, chosen when a file is sent).
alter table public.courier_records add column if not exists courier_company text;
create index if not exists idx_courier_records_company on public.courier_records (courier_company);

-- Urgent flag for courier files.
alter table public.courier_records add column if not exists is_urgent boolean not null default false;

-- Courier file serial number (CR-001, CR-002, ...)
alter table public.courier_records add column if not exists serial_number bigint;
create sequence if not exists public.courier_records_serial_seq;
alter table public.courier_records alter column serial_number set default nextval('public.courier_records_serial_seq');
create unique index if not exists idx_courier_records_serial on public.courier_records(serial_number);

-- Courier sticky note colour
alter table public.courier_records add column if not exists note_color text;


-- ==============================================================================
-- SECURITY: HASHED PINs + LOGIN LOCKOUT (applied 2026-12-31, idempotent)
-- Existing PINs hashed as-is (admin PIN unchanged). Plaintext in `password`
-- is intentionally NOT nulled yet; parent nulls it after code deploy.
-- Residual until RLS step: anon/authenticated can execute set_user_pin.
-- ==============================================================================
-- Security step 1+2 (2026-12-31): hashed PINs + lockout. Idempotent.
-- Admin PIN unchanged: existing plaintext is hashed as-is, plaintext NOT nulled yet.
create extension if not exists pgcrypto with schema extensions;

alter table public.user_profiles
  add column if not exists password_hash text,
  add column if not exists failed_attempts int not null default 0,
  add column if not exists locked_until timestamptz,
  add column if not exists must_change_pin boolean not null default false;

-- password was NOT NULL; must be nullable so set_user_pin can clear plaintext.
alter table public.user_profiles alter column password drop not null;

-- Backfill hashes from existing plaintext (counts only are reported).
update public.user_profiles
set password_hash = extensions.crypt(password, extensions.gen_salt('bf'))
where password is not null and password_hash is null;

create or replace function public.verify_user_password(p_identifier text, p_password text)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_id text;
  v_hash text;
  v_pw text;
  v_locked timestamptz;
  v_ok boolean;
begin
  if p_identifier is null or p_password is null then
    return false;
  end if;

  select id, password_hash, password, locked_until
    into v_id, v_hash, v_pw, v_locked
  from public.user_profiles
  where lower(username) = lower(p_identifier)
     or lower(email) = lower(p_identifier)
     or regexp_replace(phone, '[\s-]', '', 'g') = regexp_replace(p_identifier, '[\s-]', '', 'g')
  order by case
             when lower(username) = lower(p_identifier) then 0
             when lower(email) = lower(p_identifier) then 1
             else 2
           end
  limit 1;

  if not found then
    return false;
  end if;

  if v_locked is not null and v_locked > now() then
    return false;
  end if;

  if v_hash is not null then
    v_ok := (extensions.crypt(p_password, v_hash) = v_hash);
  elsif v_pw is not null then
    v_ok := (v_pw = p_password);
  else
    v_ok := false;
  end if;

  if v_ok then
    update public.user_profiles
    set failed_attempts = 0,
        locked_until = null,
        password_hash = coalesce(password_hash, extensions.crypt(p_password, extensions.gen_salt('bf')))
    where id = v_id;
    return true;
  end if;

  update public.user_profiles
  set locked_until = case when coalesce(failed_attempts, 0) + 1 >= 5
                          then now() + interval '10 minutes'
                          else locked_until end,
      failed_attempts = case when coalesce(failed_attempts, 0) + 1 >= 5
                             then 0
                             else coalesce(failed_attempts, 0) + 1 end
  where id = v_id;
  return false;
end;
$$;

create or replace function public.set_user_pin(p_user_id text, p_pin text)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  if p_pin is null or p_pin !~ '^[0-9]{4}$' then
    raise exception 'PIN must be exactly 4 digits' using errcode = '22023';
  end if;

  update public.user_profiles
  set password_hash = extensions.crypt(p_pin, extensions.gen_salt('bf')),
      password = null,
      must_change_pin = false,
      failed_attempts = 0,
      locked_until = null
  where id = p_user_id;

  return found;
end;
$$;

revoke all on function public.set_user_pin(text, text) from public;
grant execute on function public.verify_user_password(text, text) to anon, authenticated, service_role;
grant execute on function public.set_user_pin(text, text) to anon, authenticated, service_role;

select count(*)::int as total_users,
       count(password_hash)::int as with_hash,
       count(password)::int as with_plaintext_remaining,
       count(*) filter (where must_change_pin)::int as must_change_pin_count,
       count(*) filter (where locked_until > now())::int as currently_locked
from public.user_profiles;

-- ==============================================================================
-- Security step 3 (2026-12-31): real database lock (RLS).
-- Stage A (APPLIED live, backward compatible): auth_user_id linking on
-- user_profiles/admin_accounts, is_admin/is_main_admin/my_* helpers,
-- ensure_user_auth, resolve_login, provision_user_auth, signup_user,
-- request_password_reset RPCs, secured set_user_pin, guard triggers.
-- Full SQL: security/step3-stage-a.sql
-- Stage B (RUN ONLY AFTER Step 3 code deploy): drop USING(true) policies,
-- outlet/role-scoped policies, anon grant revocation, column protection,
-- storage policies, realtime identity tables removed.
-- Full SQL: security/step3-stage-b.sql ; rollback: security/step3-rollback.sql

-- Section Access (2026-12-31): admin enable/disable of user-portal
-- sidebar sections. user_id null = all-users default; per-user row
-- overrides it; no row = enabled. RLS: admin full access, authenticated
-- user reads global + own rows, anon none. Realtime enabled.
create table if not exists public.section_access (
  id uuid primary key default gen_random_uuid(),
  user_id text references public.user_profiles(id) on delete cascade,
  section_id text not null check (section_id in ('dashboard','cheque_cards','loan_accounts','denomination_segregation','cash_transfer','supporting','courier_section','note_rule','profile','settings')),
  enabled boolean not null default true,
  updated_at timestamptz not null default now()
);
create unique index if not exists section_access_user_section_uidx on public.section_access(user_id, section_id) where user_id is not null;
create unique index if not exists section_access_global_section_uidx on public.section_access(section_id) where user_id is null;
alter table public.section_access enable row level security;
revoke all on public.section_access from anon, public;
grant select, insert, update, delete on public.section_access to authenticated;
create policy section_access_select on public.section_access for select to authenticated
  using (public.is_admin() or user_id is null or user_id = public.my_user_id());
create policy section_access_insert on public.section_access for insert to authenticated
  with check (public.is_admin());
create policy section_access_update on public.section_access for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy section_access_delete on public.section_access for delete to authenticated
  using (public.is_admin());
alter table public.section_access replica identity full;
-- alter publication supabase_realtime add table public.section_access;

-- Profile: birthday (panda greeting), joining date, personal leaves (2027-01-01)
alter table public.user_profiles
  add column if not exists date_of_birth date,
  add column if not exists joining_date date,
  add column if not exists personal_leaves jsonb not null default '[]'::jsonb;
-- user_profiles uses column-level grants (password_hash stays hidden),
-- so new columns need explicit grants or every profile select fails
-- and login breaks. RLS still restricts which rows are visible.
grant select (date_of_birth, joining_date, personal_leaves),
      insert (date_of_birth, joining_date, personal_leaves),
      update (date_of_birth, joining_date, personal_leaves)
  on public.user_profiles to authenticated;

-- Extra leaves dedicated table (2027-01-02): profile extra leaves are
-- saved here permanently (never lost on refresh), RLS own user only.
-- Existing personal_leaves JSON rows migrated in; JSON kept as backup.
create table if not exists public.extra_leaves (
  id text primary key,
  user_id text not null references public.user_profiles(id) on delete cascade,
  outlet_id text,
  leave_date date not null,
  reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, leave_date)
);
create index if not exists idx_extra_leaves_user_date on public.extra_leaves(user_id, leave_date desc);
alter table public.extra_leaves enable row level security;
revoke all on public.extra_leaves from anon, public;
grant select, insert, update, delete on public.extra_leaves to authenticated;
create policy extra_leaves_select on public.extra_leaves for select to authenticated
  using (public.is_admin() or user_id = public.my_user_id());
create policy extra_leaves_insert on public.extra_leaves for insert to authenticated
  with check (public.is_admin() or user_id = public.my_user_id());
create policy extra_leaves_update on public.extra_leaves for update to authenticated
  using (public.is_admin() or user_id = public.my_user_id())
  with check (public.is_admin() or user_id = public.my_user_id());
create policy extra_leaves_delete on public.extra_leaves for delete to authenticated
  using (public.is_admin() or user_id = public.my_user_id());
insert into public.extra_leaves (id, user_id, outlet_id, leave_date, reason)
select coalesce(nullif(elem->>'id',''), 'leave-' || up.id || '-' || (elem->>'date')),
       up.id, up.outlet_id, (elem->>'date')::date, nullif(elem->>'reason','')
from public.user_profiles up
cross join lateral jsonb_array_elements(coalesce(up.personal_leaves, '[]'::jsonb)) as elem
where elem->>'date' ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
on conflict do nothing;

-- Profile social links (popular platforms chooser); legacy whatsapp/facebook/
-- instagram columns stay synced for existing displays.
alter table public.user_profiles
  add column if not exists social_links jsonb not null default '[]'::jsonb;
grant select (social_links), insert (social_links), update (social_links)
  on public.user_profiles to authenticated;

-- Professional single-session system; see security/portal-sessions.sql
-- Professional single-session system (2027-01-02)
-- One row per account = the current session. A new login atomically
-- replaces (invalidates) the previous session instead of being blocked
-- by it; logout deletes the row; heartbeat only refreshes last_seen.
-- Presence (is_online / last_seen_at) is display-only and never blocks
-- a login.

create table if not exists public.portal_active_sessions (
  account_kind text not null check (account_kind in ('user', 'admin')),
  account_id text not null,
  session_id uuid not null unique,
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  primary key (account_kind, account_id)
);

alter table public.portal_active_sessions enable row level security;
-- No policies: API-denied. Only the security-definer RPCs below touch it.

create or replace function public.claim_portal_session(
  p_kind text,
  p_account_id text,
  p_session_id uuid
) returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_auth uuid := auth.uid();
  v_replaced boolean := false;
begin
  if v_auth is null or p_kind not in ('user', 'admin') or p_session_id is null then
    return jsonb_build_object('success', false, 'code', 'unauthorized');
  end if;

  if p_kind = 'user' then
    if not exists (
      select 1 from public.user_profiles
      where id = p_account_id and auth_user_id = v_auth
    ) then
      return jsonb_build_object('success', false, 'code', 'unauthorized');
    end if;
  else
    if not exists (
      select 1 from public.admin_accounts
      where id = p_account_id and auth_user_id = v_auth
    ) then
      return jsonb_build_object('success', false, 'code', 'unauthorized');
    end if;
  end if;

  select exists (
    select 1 from public.portal_active_sessions
    where account_kind = p_kind and account_id = p_account_id
      and session_id <> p_session_id
  ) into v_replaced;

  insert into public.portal_active_sessions
    (account_kind, account_id, session_id, created_at, last_seen_at)
  values (p_kind, p_account_id, p_session_id, now(), now())
  on conflict (account_kind, account_id) do update
    set session_id = excluded.session_id,
        created_at = case
          when public.portal_active_sessions.session_id = excluded.session_id
            then public.portal_active_sessions.created_at
          else excluded.created_at
        end,
        last_seen_at = excluded.last_seen_at;

  if p_kind = 'user' then
    update public.user_profiles
      set is_online = true, last_seen_at = now()
      where id = p_account_id;
  else
    update public.admin_accounts
      set is_online = true, last_seen_at = now()
      where id = p_account_id;
  end if;

  return jsonb_build_object('success', true, 'replaced', v_replaced);
end;
$function$;

create or replace function public.heartbeat_portal_session(
  p_kind text,
  p_account_id text,
  p_session_id uuid
) returns boolean
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_auth uuid := auth.uid();
begin
  if v_auth is null or p_kind not in ('user', 'admin') or p_session_id is null then
    return false;
  end if;

  if p_kind = 'user' then
    if not exists (
      select 1 from public.user_profiles
      where id = p_account_id and auth_user_id = v_auth
    ) then
      return false;
    end if;
  else
    if not exists (
      select 1 from public.admin_accounts
      where id = p_account_id and auth_user_id = v_auth
    ) then
      return false;
    end if;
  end if;

  update public.portal_active_sessions
    set last_seen_at = now()
    where account_kind = p_kind and account_id = p_account_id
      and session_id = p_session_id;
  if not found then
    -- This session was replaced by a newer login (or released).
    return false;
  end if;

  -- Heartbeat refreshes last-seen only; it never re-marks online and
  -- never blocks anything.
  if p_kind = 'user' then
    update public.user_profiles set last_seen_at = now() where id = p_account_id;
  else
    update public.admin_accounts set last_seen_at = now() where id = p_account_id;
  end if;

  return true;
end;
$function$;

create or replace function public.release_portal_session(
  p_kind text,
  p_account_id text,
  p_session_id uuid
) returns boolean
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_auth uuid := auth.uid();
begin
  if v_auth is null or p_kind not in ('user', 'admin') or p_session_id is null then
    return false;
  end if;

  if p_kind = 'user' then
    if not exists (
      select 1 from public.user_profiles
      where id = p_account_id and auth_user_id = v_auth
    ) then
      return false;
    end if;
  else
    if not exists (
      select 1 from public.admin_accounts
      where id = p_account_id and auth_user_id = v_auth
    ) then
      return false;
    end if;
  end if;

  delete from public.portal_active_sessions
    where account_kind = p_kind and account_id = p_account_id
      and session_id = p_session_id;
  if not found then
    -- Already replaced by a newer session: leave its presence alone.
    return false;
  end if;

  if p_kind = 'user' then
    update public.user_profiles
      set is_online = false, last_seen_at = now()
      where id = p_account_id;
  else
    update public.admin_accounts
      set is_online = false, last_seen_at = now()
      where id = p_account_id;
  end if;

  return true;
end;
$function$;

revoke all on function public.claim_portal_session(text, text, uuid) from public, anon;
revoke all on function public.heartbeat_portal_session(text, text, uuid) from public, anon;
revoke all on function public.release_portal_session(text, text, uuid) from public, anon;
grant execute on function public.claim_portal_session(text, text, uuid) to authenticated;
grant execute on function public.heartbeat_portal_session(text, text, uuid) to authenticated;
grant execute on function public.release_portal_session(text, text, uuid) to authenticated;
