import type { SectionAccessRecord } from '../types';

// User-portal sidebar sections the admin can enable/disable.
// Order matches the user sidebar (MAIN / OPERATIONS / ACCOUNT).
export const USER_SECTIONS = [
  'dashboard',
  'cheque_cards',
  'loan_accounts',
  'denomination_segregation',
  'cash_transfer',
  'supporting',
  'courier_section',
  'note_rule',
  'profile',
  'settings'
] as const;

export type UserSectionId = (typeof USER_SECTIONS)[number];

export const isUserSection = (id: string): id is UserSectionId =>
  (USER_SECTIONS as readonly string[]).includes(id);

// Effective access for one user: a per-user row wins over the
// all-users (user_id = null) row; no row at all means enabled.
export const isSectionEnabled = (
  records: SectionAccessRecord[],
  userId: string | null | undefined,
  sectionId: string
): boolean => {
  if (!isUserSection(sectionId)) return true;
  const own = userId
    ? records.find((r) => r.userId === userId && r.sectionId === sectionId)
    : undefined;
  if (own) return own.enabled;
  const global = records.find((r) => !r.userId && r.sectionId === sectionId);
  if (global) return global.enabled;
  return true;
};

export const firstEnabledSection = (
  records: SectionAccessRecord[],
  userId: string | null | undefined
): string | null =>
  USER_SECTIONS.find((id) => isSectionEnabled(records, userId, id)) || null;
