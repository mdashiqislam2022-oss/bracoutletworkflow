import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import {
  KeyRound,
  ShieldCheck,
  UserPlus,
  Mail,
  User,
  Trash2,
  AlertCircle,
  CheckCircle2
} from 'lucide-react';
import { AdminPermission } from '../../types';

const ALL_PERMISSIONS: { id: AdminPermission; label: string; labelBn: string; description: string; descriptionBn: string }[] = [
  {
    id: 'SECTION_DASHBOARD',
    label: 'Dashboard',
    labelBn: 'ড্যাশবোর্ড',
    description: 'View overall summary, quick find, and live stats',
    descriptionBn: 'সামগ্রিক সারসংক্ষেপ, কুইক ফাইন্ড ও লাইভ পরিসংখ্যান দেখুন'
  },
  {
    id: 'SECTION_AFO_DIRECTORY',
    label: 'AFO Directory',
    labelBn: 'AFO ডিরেক্টরি',
    description: 'View and manage field officers across assigned outlets',
    descriptionBn: 'নির্ধারিত আউটলেটের ফিল্ড অফিসারদের দেখুন ও পরিচালনা করুন'
  },
  {
    id: 'SECTION_AFO_TRANSFER',
    label: 'AFO Transfer',
    labelBn: 'AFO বদলি',
    description: 'Transfer field officers between outlets',
    descriptionBn: 'আউটলেটের মধ্যে ফিল্ড অফিসার বদলি করুন'
  },
  {
    id: 'SECTION_OUTLET_DETAILS',
    label: 'Outlet Details',
    labelBn: 'আউটলেটের বিবরণ',
    description: 'View and manage outlet registry information',
    descriptionBn: 'আউটলেট রেজিস্ট্রির তথ্য দেখুন ও পরিচালনা করুন'
  },
  {
    id: 'SECTION_CASH_ANALYSIS',
    label: 'Cash Analysis',
    labelBn: 'নগদ বিশ্লেষণ',
    description: 'View denomination segregation and cash counting entries',
    descriptionBn: 'নোটের বিভাজন ও নগদ গণনার এন্ট্রি দেখুন'
  },
  {
    id: 'SECTION_SETTINGS',
    label: 'Settings',
    labelBn: 'সেটিংস',
    description: 'Access system and profile settings',
    descriptionBn: 'সিস্টেম ও প্রোফাইল সেটিংসে প্রবেশ করুন'
  },
  {
    id: 'SECTION_SECTION_ACCESS',
    label: 'Section Access',
    labelBn: 'সেকশন অ্যাক্সেস',
    description: 'Enable or disable user-portal sections per user',
    descriptionBn: 'ইউজার অনুযায়ী ইউজার পোর্টালের সেকশন চালু/বন্ধ করুন'
  },
  {
    id: 'SECTION_SQL_RLS',
    label: 'SQL RLS',
    labelBn: 'SQL RLS',
    description: 'Access database schema and RLS reference page',
    descriptionBn: 'ডাটাবেস স্কিমা ও RLS রেফারেন্স পেজে প্রবেশ করুন'
  }
];

export const AccessDelegation: React.FC = () => {
   const { admins, currentAdmin, delegateAdminAccess, revokeAdminDelegation, userPreferences, outlets } = useApp();

  const isDark = (userPreferences.theme === 'dark' || userPreferences.theme === 'sapphire');
  const isBn = userPreferences.language === 'bn';

  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
    const [selectedPermissions, setSelectedPermissions] = useState<AdminPermission[]>([
    'SECTION_DASHBOARD',
    'SECTION_AFO_DIRECTORY'
  ]);
   const [delegationMode, setDelegationMode] = useState<'LIMITED' | 'FULL'>('LIMITED');
  const [selectedOutletIds, setSelectedOutletIds] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  const handleToggleOutlet = (outletId: string) => {
    if (selectedOutletIds.includes(outletId)) {
      setSelectedOutletIds(selectedOutletIds.filter((id) => id !== outletId));
    } else {
      setSelectedOutletIds([...selectedOutletIds, outletId]);
    }
  };
  if (!currentAdmin) return null;

  const handleTogglePermission = (permId: AdminPermission) => {
    if (selectedPermissions.includes(permId)) {
      setSelectedPermissions(selectedPermissions.filter((p) => p !== permId));
    } else {
      setSelectedPermissions([...selectedPermissions, permId]);
    }
  };

   const handleModeChange = (mode: 'LIMITED' | 'FULL') => {
    setDelegationMode(mode);
    if (mode === 'FULL') {
      setSelectedPermissions(ALL_PERMISSIONS.map((p) => p.id));
    } else {
      setSelectedPermissions(['SECTION_DASHBOARD', 'SECTION_AFO_DIRECTORY']);
    }
  };

    const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!email.trim() || !fullName.trim() || !username.trim() || !pin.trim()) {
      setError((isBn ? 'অনুগ্রহ করে অর্পিত অ্যাডমিনের সব তথ্য পূরণ করুন।' : 'Please fill in all delegated admin parameters.'));
      return;
    }

    if (pin.length !== 4 || !/^\d{4}$/.test(pin)) {
      setError((isBn ? 'সিকিউরিটি PIN অবশ্যই ঠিক ৪টি সংখ্যার হতে হবে।' : 'Security PIN must be exactly 4 numeric digits.'));
      return;
    }

    if (pin !== confirmPin) {
      setError((isBn ? 'PIN নিশ্চিতকরণ মিলছে না।' : 'PIN confirmations do not match.'));
      return;
    }

    if (selectedPermissions.length === 0) {
      setError((isBn ? 'অন্তত একটি কার্যক্রমের অনুমতি নির্বাচন করতে হবে।' : 'At least one operational permission must be selected.'));
      return;
    }

         const res = await delegateAdminAccess({
      email,
      fullName,
      username,
      pin,
      permissions: selectedPermissions,
      assignedOutletIds: selectedOutletIds
    });
    if (res.success) {
      setEmail('');
      setFullName('');
      setUsername('');
      setPin('');
      setConfirmPin('');
      setError(null);
    } else {
      setError(res.message || (isBn ? 'দায়িত্ব অর্পণ ব্যর্থ হয়েছে।' : 'Delegation failed.'));
    }
  };

  return (
    <div className="space-y-6">
      {/* Banner */}
      <div className={`rounded-[26px] p-6 border transition-all ${
        isDark
          ? 'bg-slate-900/90 border-slate-700/80 shadow-lg text-white'
          : 'bg-white border-slate-100 shadow-xs text-slate-900'
      } flex flex-col sm:flex-row sm:items-center justify-between gap-4`}>
        <div>
          <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
            isDark
              ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
              : 'bg-[#F4F6F8] text-slate-700 border border-slate-200'
          }`}>
            {isBn ? 'অ্যাক্সেস নিয়ন্ত্রণ প্রোটোকল' : 'Access Control Protocol'}
          </span>
          <h2 className={`text-xl sm:text-2xl font-extrabold mt-1 tracking-tight ${
            isDark ? 'text-white' : 'text-slate-900'
          }`}>
            {isBn ? 'অ্যাডমিন অ্যাক্সেস অর্পণ' : 'Admin Access Delegation'}
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            {isBn ? 'সূক্ষ্ম অনুমতির পরিধি ও ৪-সংখ্যার সিকিউরিটি PIN সহ সহকারী তত্ত্বাবধায়ক অ্যাডমিন অ্যাক্সেস দিন।' : 'Grant secondary supervisory admin access with granular permission scoping and 4-Digit Security PINs.'}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Delegation Form */}
        <div className={`lg:col-span-7 rounded-[28px] p-6 sm:p-7 border transition-all ${
          isDark
            ? 'bg-slate-900/90 border-slate-700/80 shadow-lg text-white'
            : 'bg-white border-slate-100 shadow-xs text-slate-900'
        }`}>
          <div className={`flex items-center gap-2 mb-4 pb-3 border-b ${
            isDark ? 'border-slate-800' : 'border-slate-100'
          }`}>
            <UserPlus className={`w-4 h-4 ${isDark ? 'text-emerald-400' : 'text-slate-700'}`} />
            <h3 className={`text-sm font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
              {isBn ? 'নতুন অ্যাডমিন ক্ষমতা দিন' : 'Grant New Admin Authority'}
            </h3>
          </div>

          {error && (
            <div className={`mb-4 p-3 rounded-2xl border text-xs flex items-center gap-2 ${
              isDark
                ? 'bg-rose-950/40 border-rose-500/30 text-rose-300'
                : 'bg-red-50 border-red-100 text-red-700'
            }`}>
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={`block font-semibold mb-1 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                  {isBn ? 'অফিসারের Gmail ঠিকানা *' : 'Officer Gmail Address *'}
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="supervisor@bracbank.com"
                    className={`w-full pl-9 pr-3 py-2.5 rounded-xl border text-xs focus:outline-none transition-colors ${
                      isDark
                        ? 'bg-slate-950/80 border-slate-700 text-white placeholder-slate-500 focus:border-emerald-500'
                        : 'bg-[#F4F6F8] border-slate-200/60 text-slate-900 focus:border-slate-400'
                    }`}
                  />
                </div>
              </div>

              <div>
                <label className={`block font-semibold mb-1 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                  {isBn ? 'পূর্ণ নাম ও পদবি *' : 'Full Name & Designation *'}
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder={isBn ? 'যেমন: শামসুন নাহার' : (isBn ? 'যেমন: শামসুন নাহার' : 'e.g. Shamsun Nahar')}
                    className={`w-full pl-9 pr-3 py-2.5 rounded-xl border text-xs focus:outline-none transition-colors ${
                      isDark
                        ? 'bg-slate-950/80 border-slate-700 text-white placeholder-slate-500 focus:border-emerald-500'
                        : 'bg-[#F4F6F8] border-slate-200/60 text-slate-900 focus:border-slate-400'
                    }`}
                  />
                </div>
              </div>

              <div>
                <label className={`block font-semibold mb-1 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                  {isBn ? 'অ্যাডমিন ইউজারনেম *' : 'Admin Username *'}
                </label>
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder={isBn ? 'যেমন: ops_supervisor_dhaka' : (isBn ? 'যেমন: ops_supervisor_dhaka' : 'e.g. ops_supervisor_dhaka')}
                  className={`w-full px-3 py-2.5 rounded-xl border text-xs font-mono focus:outline-none transition-colors ${
                    isDark
                      ? 'bg-slate-950/80 border-slate-700 text-white placeholder-slate-500 focus:border-emerald-500'
                      : 'bg-[#F4F6F8] border-slate-200/60 text-slate-900 focus:border-slate-400'
                  }`}
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className={`block font-semibold mb-1 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                    {isBn ? '৪-সংখ্যার PIN *' : '4-Digit PIN *'}
                  </label>
                  <input
                    type="password"
                    maxLength={4}
                    required
                    value={pin}
                    onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
                    placeholder="••••"
                    className={`w-full px-3 py-2.5 rounded-xl border text-xs font-mono text-center tracking-widest focus:outline-none transition-colors ${
                      isDark
                        ? 'bg-slate-950/80 border-slate-700 text-emerald-400 focus:border-emerald-500'
                        : 'bg-[#F4F6F8] border-slate-200/60 text-slate-900 focus:border-slate-400'
                    }`}
                  />
                </div>
                <div>
                  <label className={`block font-semibold mb-1 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                    {isBn ? 'PIN নিশ্চিত করুন *' : 'Confirm PIN *'}
                  </label>
                  <input
                    type="password"
                    maxLength={4}
                    required
                    value={confirmPin}
                    onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, ''))}
                    placeholder="••••"
                    className={`w-full px-3 py-2.5 rounded-xl border text-xs font-mono text-center tracking-widest focus:outline-none transition-colors ${
                      isDark
                        ? 'bg-slate-950/80 border-slate-700 text-emerald-400 focus:border-emerald-500'
                        : 'bg-[#F4F6F8] border-slate-200/60 text-slate-900 focus:border-slate-400'
                    }`}
                  />
                </div>
              </div>
            </div>

            {/* Granular Permission Checkboxes */}
            <div className={`pt-3 border-t ${isDark ? 'border-slate-800' : 'border-slate-100'}`}>
              <div className="flex items-center justify-between mb-3">
                <label className={`font-bold uppercase tracking-wider text-[11px] ${isDark ? 'text-slate-300' : 'text-slate-800'}`}>
                  {isBn ? 'অনুমতির পরিধি:' : 'Permission Scope:'}
                </label>
                <div className={`flex items-center gap-1.5 p-1 rounded-full border ${
                  isDark ? 'bg-slate-950/80 border-slate-800' : 'bg-[#F4F6F8] border-slate-200'
                }`}>
                  <button
                    type="button"
                    onClick={() => handleModeChange('LIMITED')}
                    className={`px-3 py-1 rounded-full text-[11px] font-semibold transition-colors cursor-pointer ${
                      delegationMode === 'LIMITED'
                        ? isDark ? 'bg-emerald-600 text-white' : 'bg-[#18181B] text-white shadow-2xs'
                        : isDark ? 'text-slate-400 hover:text-white' : 'text-slate-600'
                    }`}
                  >
                    {isBn ? 'সীমিত' : 'Limited'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleModeChange('FULL')}
                    className={`px-3 py-1 rounded-full text-[11px] font-bold transition-colors cursor-pointer ${
                      delegationMode === 'FULL'
                        ? isDark ? 'bg-emerald-600 text-white' : 'bg-[#18181B] text-white shadow-2xs'
                        : isDark ? 'text-slate-400 hover:text-white' : 'text-slate-600'
                    }`}
                  >
                    {isBn ? 'পূর্ণ অ্যাক্সেস' : 'Full Access'}
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                {ALL_PERMISSIONS.map((p) => {
                  const isChecked = selectedPermissions.includes(p.id);
                  return (
                    <label
                      key={p.id}
                      className={`flex items-start gap-3 p-3 rounded-2xl border transition-all cursor-pointer ${
                        isChecked
                          ? isDark
                            ? 'bg-slate-950/90 border-emerald-500/50 text-white'
                            : 'bg-[#F8FAFC] border-slate-300'
                          : isDark
                            ? 'bg-slate-900/60 border-slate-800 text-slate-300'
                            : 'bg-white border-slate-100'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => handleTogglePermission(p.id)}
                        className="mt-0.5 w-4 h-4 rounded accent-emerald-500 cursor-pointer"
                      />
                      <div>
                        <span className={`font-semibold block ${isDark ? 'text-white' : 'text-slate-900'}`}>
                          {isBn ? p.labelBn : p.label}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {isBn ? p.descriptionBn : p.description}
                        </span>
                      </div>
                    </label>
                  );
                               })}
              </div>
            </div>

            {/* Outlet Scope Selection */}
            <div className={`pt-3 border-t ${isDark ? 'border-slate-800' : 'border-slate-100'}`}>
              <label className={`font-bold uppercase tracking-wider text-[11px] block mb-1 ${isDark ? 'text-slate-300' : 'text-slate-800'}`}>
                {isBn ? 'আউটলেটের পরিধি:' : 'Outlet Scope:'}
              </label>
              <p className="text-[10px] text-slate-400 mb-3">
                {isBn ? 'এই অ্যাডমিন কোন আউটলেটগুলো দেখতে পাবেন তা নির্বাচন করুন। আউটলেটের কোনো সীমাবদ্ধতা না রাখতে খালি রাখুন (অন্যত্র অনুমতি থাকলেই কেবল দৃশ্যমান হবে)।' : 'Select the outlets this admin should see. Leave empty for no outlet restriction (visible only if permitted elsewhere).'}
              </p>
              <div className={`max-h-56 overflow-y-auto space-y-1.5 p-2 rounded-2xl border ${
                isDark ? 'bg-slate-950/60 border-slate-800' : 'bg-[#F8FAFC] border-slate-100'
              }`}>
                {outlets.map((o) => {
                  const isChecked = selectedOutletIds.includes(o.id);
                  return (
                    <label
                      key={o.id}
                      className={`flex items-center gap-2.5 px-3 py-2 rounded-xl cursor-pointer transition-all ${
                        isChecked
                          ? isDark ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200'
                          : isDark ? 'text-slate-300' : 'text-slate-700'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => handleToggleOutlet(o.id)}
                        className="w-3.5 h-3.5 rounded accent-emerald-500 cursor-pointer"
                      />
                      <span className="text-xs font-semibold">{o.name}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                className="px-6 py-2.5 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-2 shadow-sm cursor-pointer transition-all"
              >
                <CheckCircle2 className="w-4 h-4 text-white" />
                {isBn ? 'অনুমোদন করুন ও অর্পিত PIN জারি করুন' : 'Authorize & Issue Delegated PIN'}
              </button>
            </div>
          </form>
        </div>
        {/* Active Admins List */}
        <div className={`lg:col-span-5 rounded-[28px] p-6 sm:p-7 border transition-all flex flex-col justify-between ${
          isDark
            ? 'bg-slate-900/90 border-slate-700/80 shadow-lg text-white'
            : 'bg-white border-slate-100 shadow-xs text-slate-900'
        }`}>
          <div>
            <div className={`flex items-center justify-between mb-4 pb-3 border-b ${
              isDark ? 'border-slate-800' : 'border-slate-100'
            }`}>
              <div className="flex items-center gap-2">
                <ShieldCheck className={`w-4 h-4 ${isDark ? 'text-emerald-400' : 'text-slate-700'}`} />
                <h3 className={`text-sm font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
                  {isBn ? 'সক্রিয় অ্যাডমিন কর্তৃপক্ষ' : 'Active Admin Authorities'}
                </h3>
              </div>
              <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${
                isDark ? 'bg-slate-800 text-slate-300' : 'bg-[#F4F6F8] text-slate-600'
              }`}>
                {admins.length} {isBn ? 'মোট' : 'Total'}
              </span>
            </div>

            <div className="space-y-3">
              {admins.map((adm) => (
                <div
                  key={adm.id}
                  className={`p-4 rounded-2xl border space-y-2 text-xs transition-all ${
                    isDark
                      ? 'bg-slate-950/70 border-slate-800 text-slate-200'
                      : 'bg-[#F8FAFC] border-slate-100'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className={`font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
                          {adm.fullName}
                        </span>
                        {adm.isMainAdmin ? (
                          <span className="px-2 py-0.5 rounded-full text-[9px] font-extrabold bg-emerald-600 text-white">
                            {isBn ? 'মাস্টার' : 'MASTER'}
                          </span>
                        ) : (
                          <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold ${
                            isDark ? 'bg-slate-800 text-slate-300 border border-slate-700' : 'bg-slate-200 text-slate-700'
                          }`}>
                            {isBn ? 'অর্পিত' : 'DELEGATED'}
                          </span>
                        )}
                      </div>
                      <span className="text-[10px] text-slate-400 font-mono block">
                        @{adm.username} • {adm.email}
                      </span>
                    </div>

                    {!adm.isMainAdmin && (
                      <button
                        onClick={() => revokeAdminDelegation(adm.id)}
                        className="p-1.5 rounded-full hover:bg-rose-500/20 text-rose-400 transition-colors cursor-pointer"
                        title={isBn ? 'অ্যাডমিন অ্যাক্সেস প্রত্যাহার করুন' : (isBn ? 'অ্যাডমিন অ্যাক্সেস প্রত্যাহার করুন' : 'Revoke Admin Access')}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-1 pt-1">
                    {adm.permissions.map((perm) => (
                      <span
                        key={(() => { const found = ALL_PERMISSIONS.find((p) => p.id === perm); return found ? (isBn ? found.labelBn : found.label) : perm; })()}
                        className={`px-1.5 py-0.5 rounded-md text-[9px] font-mono border ${
                          isDark
                            ? 'bg-slate-900 border-slate-700 text-slate-300'
                            : 'bg-white border-slate-200 text-slate-600'
                        }`}
                      >
                        {(() => { const found = ALL_PERMISSIONS.find((p) => p.id === perm); return found ? (isBn ? found.labelBn : found.label) : perm; })()}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
