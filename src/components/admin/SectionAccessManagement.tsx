import React, { useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext';
import {
  LayoutDashboard,
  CreditCard,
  Landmark,
  Calculator,
  ArrowRightLeft,
  HandCoins,
  Truck,
  StickyNote,
  UserCircle,
  Settings,
  Lock,
  RotateCcw,
  Users,
  ShieldCheck
} from 'lucide-react';
import { USER_SECTIONS } from '../../utils/sectionAccess';

const SECTION_META: Record<string, { icon: any; en: string; bn: string; color: string }> = {
  dashboard: { icon: LayoutDashboard, en: 'Dashboard', bn: 'ড্যাশবোর্ড', color: '#0F766E' },
  cheque_cards: { icon: CreditCard, en: 'Cheque & Debit Cards', bn: 'চেক ও ডেবিট কার্ড', color: '#0E7490' },
  loan_accounts: { icon: Landmark, en: 'All Accounts', bn: 'সকল অ্যাকাউন্ট', color: '#14B8A6' },
  denomination_segregation: { icon: Calculator, en: 'Cash Counting', bn: 'নগদ গণনা', color: '#0D9488' },
  cash_transfer: { icon: ArrowRightLeft, en: 'Transfer & Analysis', bn: 'ট্রান্সফার ও বিশ্লেষণ', color: '#2A9D8F' },
  supporting: { icon: HandCoins, en: 'Supporting', bn: 'সাপোর্টিং', color: '#059669' },
  courier_section: { icon: Truck, en: 'Courier Section', bn: 'কুরিয়ার সেকশন', color: '#0CA6A0' },
  note_rule: { icon: StickyNote, en: 'Note & Rule', bn: 'নোট ও নিয়ম', color: '#6B9E78' },
  profile: { icon: UserCircle, en: 'Profile', bn: 'প্রোফাইল', color: '#147D8F' },
  settings: { icon: Settings, en: 'Preferences', bn: 'পছন্দসমূহ', color: '#647E7B' }
};

export const SectionAccessManagement: React.FC = () => {
  const { users, sectionAccess, setSectionAccess, resetSectionAccess, userPreferences } = useApp();
  const isDark = (userPreferences.theme === 'dark' || userPreferences.theme === 'sapphire');
  const isBn = userPreferences.language === 'bn';
  const L = (en: string, bn: string) => (isBn ? bn : en);

  // null = All Users default; otherwise a specific user id
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [busySection, setBusySection] = useState<string | null>(null);

  const sortedUsers = useMemo(
    () => [...users].sort((a, b) => (a.fullName || '').localeCompare(b.fullName || '')),
    [users]
  );
  const selectedUser = selectedUserId ? users.find((u) => u.id === selectedUserId) : null;

  // Row that applies to the current selection (exact scope), and the
  // effective value a user would actually get.
  const rowFor = (sectionId: string) =>
    sectionAccess.find((r) => r.sectionId === sectionId && (r.userId || null) === selectedUserId);
  const globalRowFor = (sectionId: string) =>
    sectionAccess.find((r) => r.sectionId === sectionId && !r.userId);
  const effectiveEnabled = (sectionId: string) => {
    const own = rowFor(sectionId);
    if (own) return own.enabled;
    if (selectedUserId) {
      const g = globalRowFor(sectionId);
      if (g) return g.enabled;
    }
    return true;
  };

  const handleToggle = async (sectionId: string) => {
    if (busySection) return;
    setBusySection(sectionId);
    await setSectionAccess(selectedUserId, sectionId, !effectiveEnabled(sectionId));
    setBusySection(null);
  };

  const handleResetAll = async () => {
    if (busySection) return;
    setBusySection('__all__');
    await resetSectionAccess(selectedUserId, null);
    setBusySection(null);
  };

  const card = isDark
    ? 'bg-[#0A2A28]/95 border-[#0F766E]/35 text-white'
    : 'bg-white border-[#0F766E]/15 text-[#0B3B39] shadow-[0_10px_30px_rgba(11,59,57,0.06)]';

  return (
    <div className="flex flex-col gap-4 p-1 sm:p-2">
      <div className={`rounded-3xl border p-5 ${card}`}>
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#0B3B39] to-[#0F766E] flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5 text-[#2DD4BF]" />
          </div>
          <div className="min-w-0">
            <h2 className="text-base sm:text-lg font-extrabold">
              {L('Section Access', 'সেকশন অ্যাক্সেস')}
            </h2>
            <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              {L(
                'Enable or disable user-portal sections. A specific user setting overrides the All Users default. Disabled sections stay visible but locked.',
                'ইউজার পোর্টালের সেকশন চালু/বন্ধ করুন। নির্দিষ্ট ইউজারের সেটিং সকল ইউজারের ডিফল্টের উপরে প্রযোজ্য হবে। বন্ধ সেকশন দেখা যাবে, কিন্তু তালাবদ্ধ থাকবে।'
              )}
            </p>
          </div>
        </div>

        {/* Target selector */}
        <div className="mt-5 flex flex-col sm:flex-row sm:items-center gap-3">
          <label className={`text-xs font-bold shrink-0 ${isDark ? 'text-[#2DD4BF]' : 'text-[#0F766E]'}`}>
            {L('Apply to', 'কার জন্য')}
          </label>
          <select
            value={selectedUserId ?? ''}
            onChange={(e) => setSelectedUserId(e.target.value || null)}
            className={`w-full sm:max-w-md rounded-2xl border px-3 py-2.5 text-sm font-semibold outline-none focus:ring-2 focus:ring-[#0F766E]/40 ${
              isDark ? 'bg-[#0F766E]/15 border-[#0F766E]/40 text-white' : 'bg-[#0F766E]/5 border-[#0F766E]/25 text-[#0B3B39]'
            }`}
          >
            <option value="">{L('All Users (default)', 'সকল ইউজার (ডিফল্ট)')}</option>
            {sortedUsers.map((u) => (
              <option key={u.id} value={u.id}>
                {u.fullName} — {u.outletName}{u.outletCode ? ` (${u.outletCode})` : ''}
              </option>
            ))}
          </select>
          <button
            onClick={handleResetAll}
            disabled={!!busySection}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-2 text-xs font-bold transition-colors cursor-pointer disabled:opacity-50 ${
              isDark
                ? 'border-[#0F766E]/40 text-[#2DD4BF] hover:bg-[#0F766E]/20'
                : 'border-[#0F766E]/30 text-[#0F766E] hover:bg-[#0F766E]/10'
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            {selectedUser
              ? L('Reset this user to default', 'এই ইউজারকে ডিফল্টে ফেরান')
              : L('Reset All Users default', 'সকল ইউজারের ডিফল্ট রিসেট')}
          </button>
        </div>

        {selectedUser && (
          <p className={`mt-3 inline-flex items-center gap-1.5 text-xs font-semibold ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
            <Users className="w-3.5 h-3.5" />
            {selectedUser.fullName} · {selectedUser.outletName}
            {selectedUser.username ? ` · @${selectedUser.username}` : ''}
          </p>
        )}
      </div>

      <div className={`rounded-3xl border p-3 sm:p-4 ${card}`}>
        <div className="flex flex-col divide-y divide-[#0F766E]/10">
          {USER_SECTIONS.map((sectionId) => {
            const meta = SECTION_META[sectionId];
            const Icon = meta.icon;
            const enabled = effectiveEnabled(sectionId);
            const hasOwnRow = !!rowFor(sectionId);
            const inherited = !!selectedUserId && !hasOwnRow && !!globalRowFor(sectionId);
            return (
              <div key={sectionId} className="flex items-center gap-3 py-3 px-1">
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${enabled ? '' : 'opacity-40 grayscale'}`}
                  style={{ backgroundColor: `${meta.color}1A` }}
                >
                  <Icon className="w-[18px] h-[18px]" style={{ color: meta.color }} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className={`text-sm font-bold truncate ${enabled ? '' : 'opacity-50'}`}>
                    {isBn ? meta.bn : meta.en}
                  </p>
                  <p className={`text-[11px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                    {enabled ? L('Enabled', 'চালু আছে') : L('Disabled — locked for user', 'বন্ধ — ইউজারের জন্য তালাবদ্ধ')}
                    {inherited ? ` · ${L('from All Users default', 'সকল ইউজারের ডিফল্ট থেকে')}` : ''}
                    {selectedUserId && hasOwnRow ? ` · ${L('set for this user', 'এই ইউজারের জন্য সেট করা')}` : ''}
                  </p>
                </div>
                {!enabled && <Lock className="w-4 h-4 shrink-0 text-slate-400" />}
                <button
                  role="switch"
                  aria-checked={enabled}
                  aria-label={`${isBn ? meta.bn : meta.en} ${enabled ? L('enabled', 'চালু') : L('disabled', 'বন্ধ')}`}
                  onClick={() => handleToggle(sectionId)}
                  disabled={!!busySection}
                  className={`relative w-12 h-7 rounded-full shrink-0 transition-colors cursor-pointer disabled:opacity-50 ${
                    enabled ? 'bg-gradient-to-r from-[#0B3B39] to-[#0F766E]' : isDark ? 'bg-slate-700' : 'bg-slate-300'
                  }`}
                >
                  <span
                    className={`absolute top-1 w-5 h-5 rounded-full bg-white shadow transition-all ${
                      enabled ? 'left-6' : 'left-1'
                    }`}
                  />
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
