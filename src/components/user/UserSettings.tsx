import React, { useEffect, useRef, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { defaultUserPreferences } from '../../lib/userPreferences';
import {
  Settings, ShieldAlert, Globe, Bell, Volume2, Smartphone, Sun, Moon,
  Palette, Sparkles, LayoutDashboard, RotateCcw, Check, MessageSquare,
  AlarmClock, Mail, Layers, PawPrint, Home, ChevronDown, Lock,
  CreditCard, Landmark, Calculator, ArrowRightLeft, HandCoins, Truck,
  StickyNote, UserCircle,
} from 'lucide-react';

const Toggle: React.FC<{ checked: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }> = ({ checked, onChange, label, disabled }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label}
    disabled={disabled}
    onClick={() => onChange(!checked)}
    className={`relative h-7 w-12 shrink-0 rounded-full transition-colors duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-400 ${disabled ? 'cursor-not-allowed opacity-40' : 'cursor-pointer'} ${checked ? 'bg-gradient-to-r from-[#0B5E52] to-[#0F766E] shadow-md shadow-teal-900/20' : 'bg-slate-300 dark:bg-slate-600'}`}
  >
    <span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all duration-300 ${checked ? 'left-6' : 'left-1'}`} />
  </button>
);


// Row/Section MUST live at module level: defining them inside the view
// created a new component type on every render, so each preference change
// remounted the whole settings list, collapsed its height for a frame and
// the browser clamped the scroll position back to the top of the page.
const Row: React.FC<{
  icon: React.ReactNode; tint: string; title: string; desc: string;
  isDark: boolean; children: React.ReactNode;
}> = ({ icon, tint, title, desc, isDark, children }) => (
  <div className={`flex items-center justify-between gap-4 rounded-2xl px-3 py-3 transition-colors ${isDark ? 'hover:bg-white/[0.03]' : 'hover:bg-[#F4FAF8]'}`}>
    <div className="flex min-w-0 items-center gap-3">
      <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white shadow-md ${tint}`}>{icon}</div>
      <div className="min-w-0">
        <h4 className="text-[13px] font-bold leading-tight">{title}</h4>
        <p className={`mt-0.5 text-[11px] leading-snug ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{desc}</p>
      </div>
    </div>
    {children}
  </div>
);

const Section: React.FC<{ icon: React.ReactNode; title: string; desc: string; isDark: boolean; children: React.ReactNode }> = ({ icon, title, desc, isDark, children }) => (
  <section className={`rounded-[24px] border p-4 shadow-sm sm:p-5 ${isDark ? 'bg-[#14261F] border-[#1E3A37] text-white' : 'bg-white border-[#E3EFEA] text-slate-900'}`}>
    <div className="mb-2 flex items-center gap-3 px-1">
      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#0E4A45] to-[#0F766E] text-white shadow-md shadow-teal-900/20">{icon}</div>
      <div>
        <h3 className="text-sm font-extrabold leading-tight">{title}</h3>
        <p className={`text-[11px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{desc}</p>
      </div>
    </div>
    <div className={`divide-y ${isDark ? 'divide-white/5' : 'divide-[#EEF4F1]'}`}>{children}</div>
  </section>
);

export const UserSettingsView: React.FC = () => {
  const { userPreferences, updateUserPreferences, isSectionEnabledForMe } = useApp();
  const isDark = userPreferences.theme === 'dark';
  const isBn = userPreferences.language === 'bn';
  const [confirmReset, setConfirmReset] = useState(false);
  const [sectionMenuOpen, setSectionMenuOpen] = useState(false);
  // Which section's settings are shown in the Section Settings card.
  // Separate from defaultSection (landing section after login) so
  // browsing settings never silently changes the landing section.
  const [settingsSectionId, setSettingsSectionId] = useState<string>(userPreferences.defaultSection || 'dashboard');
  const sectionMenuRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!sectionMenuOpen) return;
    const onDown = (e: MouseEvent) => {
      if (sectionMenuRef.current && !sectionMenuRef.current.contains(e.target as Node)) setSectionMenuOpen(false);
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setSectionMenuOpen(false); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey); };
  }, [sectionMenuOpen]);
  const L = (en: string, bn: string) => (isBn ? bn : en);

  const card = isDark ? 'bg-[#14261F] border-[#1E3A37] text-white' : 'bg-white border-[#E3EFEA] text-slate-900';
  const sub = isDark ? 'text-slate-400' : 'text-slate-500';

  // Every user-portal section (sidebar order) can be the landing
  // section after login; icons match the sidebar.
  const sections = [
    { id: 'dashboard', en: 'Dashboard', bn: 'ড্যাশবোর্ড', icon: LayoutDashboard, tint: 'from-[#0F766E] to-[#0B5E52]' },
    { id: 'cheque_cards', en: 'Cheque & Debit Cards', bn: 'চেক ও ডেবিট কার্ড', icon: CreditCard, tint: 'from-[#0E7490] to-cyan-700' },
    { id: 'loan_accounts', en: 'All Accounts', bn: 'সব অ্যাকাউন্ট', icon: Landmark, tint: 'from-teal-500 to-emerald-600' },
    { id: 'denomination_segregation', en: 'Cash Counting', bn: 'ক্যাশ কাউন্টিং', icon: Calculator, tint: 'from-[#0D9488] to-teal-700' },
    { id: 'cash_transfer', en: 'Transfer & Analysis', bn: 'ট্রান্সফার ও অ্যানালাইসিস', icon: ArrowRightLeft, tint: 'from-[#2A9D8F] to-emerald-700' },
    { id: 'supporting', en: 'Supporting', bn: 'সাপোর্টিং', icon: HandCoins, tint: 'from-emerald-500 to-green-700' },
    { id: 'courier_section', en: 'Courier Section', bn: 'কুরিয়ার সেকশন', icon: Truck, tint: 'from-[#0CA6A0] to-teal-600' },
    { id: 'note_rule', en: 'Note & Rule', bn: 'নোট ও রুল', icon: StickyNote, tint: 'from-[#6B9E78] to-green-700' },
    { id: 'profile', en: 'Profile', bn: 'প্রোফাইল', icon: UserCircle, tint: 'from-[#147D8F] to-cyan-700' },
    { id: 'settings', en: 'Preferences', bn: 'প্রেফারেন্স', icon: Settings, tint: 'from-slate-500 to-slate-700' },
  ];
  const selectedSection = sections.find((sec) => sec.id === settingsSectionId) || sections[0];
  const SelectedSectionIcon = selectedSection.icon;
  const startSection = sections.find((sec) => sec.id === userPreferences.defaultSection) || sections[0];
  const isStartSection = selectedSection.id === startSection.id;

  // Relevant, working settings per section. Each toggle is wired to a
  // real persisted preference used by that part of the site.
  const sectionSettingRows = () => {
    const rows: React.ReactNode[] = [];
    const add = (key: string, icon: React.ReactNode, tint: string, en: string, bn: string, den: string, dbn: string, checked: boolean, onChange: (v: boolean) => void, disabled = false) =>
      rows.push(
        <Row key={key} isDark={isDark} icon={icon} tint={tint} title={L(en, bn)} desc={L(den, dbn)}>
          <Toggle label={L(en, bn)} disabled={disabled} checked={checked} onChange={onChange} />
        </Row>,
      );
    const toast = (den: string, dbn: string) => add('toast', <MessageSquare className="h-5 w-5" />, 'bg-gradient-to-br from-cyan-500 to-sky-600', 'Toast Popups', 'টোস্ট পপআপ', den, dbn, userPreferences.toastPopups !== false, (v) => updateUserPreferences({ toastPopups: v }));
    const sound = (den: string, dbn: string) => add('sound', <Volume2 className="h-5 w-5" />, 'bg-gradient-to-br from-emerald-500 to-teal-600', 'Sound Effects', 'সাউন্ড ইফেক্ট', den, dbn, userPreferences.soundEffects, (v) => updateUserPreferences({ soundEffects: v }));
    const anim = (den: string, dbn: string) => add('anim', <Sparkles className="h-5 w-5" />, 'bg-gradient-to-br from-violet-500 to-purple-600', 'Animations', 'অ্যানিমেশন', den, dbn, userPreferences.animationsEnabled !== false, (v) => updateUserPreferences({ animationsEnabled: v }));
    const email = (den: string, dbn: string) => add('email', <Mail className="h-5 w-5" />, 'bg-gradient-to-br from-indigo-500 to-violet-600', 'Email Notifications', 'ইমেইল নোটিফিকেশন', den, dbn, userPreferences.emailNotifications, (v) => updateUserPreferences({ emailNotifications: v }));
    const sms = (den: string, dbn: string) => add('sms', <Smartphone className="h-5 w-5" />, 'bg-gradient-to-br from-green-500 to-emerald-600', 'SMS Alerts', 'এসএমএস নোটিফিকেশন', den, dbn, userPreferences.smsAlerts, (v) => updateUserPreferences({ smsAlerts: v }));
    const reminder = (den: string, dbn: string) => add('reminder', <AlarmClock className="h-5 w-5" />, 'bg-gradient-to-br from-rose-500 to-pink-600', 'Daily 5:00 PM Reminder', 'দৈনিক বিকাল ৫টার রিমাইন্ডার', den, dbn, userPreferences.dailyReminder !== false, (v) => updateUserPreferences({ dailyReminder: v }));

    switch (selectedSection.id) {
      case 'dashboard':
        add('panda', <PawPrint className="h-5 w-5" />, 'bg-gradient-to-br from-slate-700 to-slate-900', 'Calendar Panda', 'ক্যালেন্ডার পান্ডা', 'Panda visits beside the dashboard calendar', 'ড্যাশবোর্ড ক্যালেন্ডারের পাশে পান্ডার আসা', userPreferences.pandaEnabled !== false, (v) => updateUserPreferences({ pandaEnabled: v }));
        add('speech', <MessageSquare className="h-5 w-5" />, 'bg-gradient-to-br from-teal-500 to-cyan-600', 'Panda Speech Bubble', 'পান্ডার কথা বাবল', 'Short messages the panda says while leaning', 'হেলান দিয়ে পান্ডার ছোট ছোট কথা', userPreferences.pandaSpeech !== false, (v) => updateUserPreferences({ pandaSpeech: v }), userPreferences.pandaEnabled === false);
        add('rotate', <Layers className="h-5 w-5" />, 'bg-gradient-to-br from-fuchsia-500 to-purple-600', 'Bank Card Auto-Rotate', 'ব্যাংক কার্ড অটো ঘূর্ণন', 'Stacked dashboard cards rotate every 5 seconds', 'ড্যাশবোর্ডের কার্ড প্রতি ৫ সেকেন্ডে ঘুরবে', userPreferences.cardAutoRotate !== false, (v) => updateUserPreferences({ cardAutoRotate: v }));
        break;
      case 'cheque_cards':
        sms('Customer SMS confirmation on cheque/card delivery', 'চেক/কার্ড ডেলিভারিতে গ্রাহককে এসএমএস নিশ্চিতকরণ');
        toast('Delivered, destroyed and restored messages in this section', 'এই সেকশনে ডেলিভারি, ধ্বংস ও ফেরতের মেসেজ');
        sound('Popup and action sounds in this section', 'এই সেকশনের পপআপ ও কাজের সাউন্ড');
        break;
      case 'courier_section':
        add('notif', <Bell className="h-5 w-5" />, 'bg-gradient-to-br from-amber-500 to-orange-600', 'Notification Sound', 'নোটিফিকেশন সাউন্ড', 'Chime when a courier file is near overdue', 'কুরিয়ার ফাইল দেরি হলে ঘণ্টার শব্দ', userPreferences.notificationSound !== false, (v) => updateUserPreferences({ notificationSound: v }), !userPreferences.soundEffects);
        reminder('Reminder to finish the day\'s courier batch by 5:00 PM', 'বিকাল ৫টার মধ্যে দিনের কুরিয়ার ব্যাচ শেষের রিমাইন্ডার');
        toast('Courier sent and deleted messages in this section', 'এই সেকশনে কুরিয়ার পাঠানো ও মোছার মেসেজ');
        break;
      case 'loan_accounts':
        email('Important account and loan notices by email', 'গুরুত্বপূর্ণ অ্যাকাউন্ট ও লোন নোটিস ইমেইলে');
        reminder('Reminder to complete the daily account batch', 'দৈনিক অ্যাকাউন্ট ব্যাচ শেষ করার রিমাইন্ডার');
        toast('Account saved and updated messages in this section', 'এই সেকশনে অ্যাকাউন্ট সেভ ও আপডেটের মেসেজ');
        break;
      case 'denomination_segregation':
        sound('Action sounds while counting cash', 'ক্যাশ গণনার সময় কাজের সাউন্ড');
        toast('Cash counting saved messages in this section', 'এই সেকশনে ক্যাশ কাউন্টিং সেভের মেসেজ');
        anim('Smooth movements in this section', 'এই সেকশনের মসৃণ নড়াচড়া');
        break;
      case 'cash_transfer':
        email('Important transfer notices by email', 'গুরুত্বপূর্ণ ট্রান্সফার নোটিস ইমেইলে');
        reminder('Reminder to complete the daily transfer batch', 'দৈনিক ট্রান্সফার ব্যাচ শেষ করার রিমাইন্ডার');
        toast('Transfer saved messages in this section', 'এই সেকশনে ট্রান্সফার সেভের মেসেজ');
        break;
      case 'supporting':
        email('Important supporting-record notices by email', 'গুরুত্বপূর্ণ সাপোর্টিং নোটিস ইমেইলে');
        sms('SMS alerts related to supporting records', 'সাপোর্টিং রেকর্ডের এসএমএস নোটিফিকেশন');
        toast('Supporting record saved messages in this section', 'এই সেকশনে সাপোর্টিং রেকর্ড সেভের মেসেজ');
        break;
      case 'note_rule':
        anim('Smooth note popup and list movements', 'নোট পপআপ ও তালিকার মসৃণ নড়াচড়া');
        toast('Note saved, deleted and restored messages', 'নোট সেভ, মোছা ও ফেরতের মেসেজ');
        sound('Action sounds in this section', 'এই সেকশনের কাজের সাউন্ড');
        break;
      case 'profile':
        email('Important profile and outlet notices by email', 'গুরুত্বপূর্ণ প্রোফাইল ও আউটলেট নোটিস ইমেইলে');
        sms('SMS alerts related to your profile', 'আপনার প্রোফাইলের এসএমএস নোটিফিকেশন');
        toast('Profile and extra-leave saved messages', 'প্রোফাইল ও অতিরিক্ত ছুটি সেভের মেসেজ');
        break;
      default:
        anim('Smooth page, popup and panda movements', 'পেজ, পপআপ ও পান্ডার মসৃণ নড়াচড়া');
        sound('Login chime, toast pop, card swipe and panda sounds', 'লগইন, টোস্ট, কার্ড সোয়াইপ ও পান্ডার সাউন্ড');
        toast('Small success/info messages at the bottom-right', 'নিচে ডানদিকে ছোট সফল/তথ্য মেসেজ');
    }
    return rows;
  };

  return (
    <div className="mx-auto max-w-4xl space-y-5 pb-4">
      {/* Hero */}
      <div className="relative overflow-hidden rounded-[26px] bg-gradient-to-br from-[#0E4A45] via-[#0B5E52] to-[#0F766E] p-6 text-white shadow-xl shadow-teal-950/20 sm:p-7">
        <div aria-hidden="true" className="pointer-events-none absolute -right-10 -top-14 h-44 w-44 rounded-full bg-[#2DD4BF]/20 blur-2xl" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-16 left-1/3 h-40 w-40 rounded-full bg-white/10 blur-2xl" />
        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/15 shadow-inner ring-1 ring-white/30 backdrop-blur">
              <Settings className="h-7 w-7" />
            </div>
            <div>
              <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ring-1 ring-white/25">
                {L('User Preferences', 'ইউজার পছন্দসমূহ')}
              </span>
              <h2 className="mt-1.5 text-xl font-extrabold leading-tight sm:text-2xl">
                {L('Preferences & Settings', 'প্রেফারেন্স ও সেটিংস')}
              </h2>
              <p className="mt-0.5 text-xs text-teal-100/85">
                {L('Theme, language, sounds, notifications and dashboard — all in one place.', 'থিম, ভাষা, সাউন্ড, নোটিফিকেশন আর ড্যাশবোর্ড — সব এক জায়গায়।')}
              </p>
            </div>
          </div>
          <span className="flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-[11px] font-extrabold text-[#0B3B39] shadow">
            <Check className="h-3.5 w-3.5" />
            {L('Saved automatically', 'অটো সেভ হয়')}
          </span>
        </div>
      </div>

      {/* Appearance */}
      <Section isDark={isDark} icon={<Palette className="h-4.5 w-4.5" />} title={L('Appearance', 'চেহারা ও থিম')} desc={L('How the site looks for you', 'সাইট আপনার কাছে কেমন দেখাবে')}>
        <div className="px-3 py-3">
          <div className="mb-3 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 text-white shadow-md">
              {isDark ? <Moon className="h-5 w-5" /> : <Sun className="h-5 w-5" />}
            </div>
            <div>
              <h4 className="text-[13px] font-bold leading-tight">{L('Display Theme', 'ডিসপ্লে থিম')}</h4>
              <p className={`mt-0.5 text-[11px] ${sub}`}>{L('Light or dark — applies everywhere instantly', 'লাইট বা ডার্ক — সঙ্গে সঙ্গে সব জায়গায় চালু হবে')}</p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {([
              { value: 'light' as const, label: L('Light', 'লাইট'), icon: <Sun className="h-4 w-4" />, preview: 'bg-gradient-to-br from-white to-[#E6F2EE] text-slate-800 ring-[#DDE7E2]' },
              { value: 'dark' as const, label: L('Dark', 'ডার্ক'), icon: <Moon className="h-4 w-4" />, preview: 'bg-gradient-to-br from-[#173B37] to-[#0B2422] text-white ring-[#1E3A37]' },
            ]).map((opt) => {
              const active = userPreferences.theme === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => updateUserPreferences({ theme: opt.value })}
                  aria-pressed={active}
                  className={`relative cursor-pointer rounded-2xl p-4 text-left ring-2 transition-all duration-300 hover:-translate-y-0.5 ${opt.preview} ${active ? 'ring-[#0F766E] shadow-lg shadow-teal-900/15' : 'ring-1'}`}
                >
                  <span className="flex items-center gap-2 text-sm font-extrabold">{opt.icon}{opt.label}</span>
                  <span className="mt-3 block space-y-1.5" aria-hidden="true">
                    <span className={`block h-2 w-3/4 rounded-full ${opt.value === 'dark' ? 'bg-white/25' : 'bg-slate-900/15'}`} />
                    <span className={`block h-2 w-1/2 rounded-full ${opt.value === 'dark' ? 'bg-[#2DD4BF]/60' : 'bg-[#0F766E]/40'}`} />
                  </span>
                  {active && (
                    <span className="absolute right-3 top-3 flex h-5 w-5 items-center justify-center rounded-full bg-[#0F766E] text-white shadow">
                      <Check className="h-3 w-3" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <Row isDark={isDark} icon={<Globe className="h-5 w-5" />} tint="bg-gradient-to-br from-sky-500 to-blue-600" title={L('Language / ভাষা', 'ভাষা / Language')} desc={L('Whole site in English or Bangla', 'পুরো সাইট ইংরেজি বা বাংলায়')}>
          <div className={`flex shrink-0 items-center rounded-full border p-1 ${isDark ? 'border-white/10 bg-white/5' : 'border-[#DDE7E2] bg-[#F4FAF8]'}`}>
            {([['en', 'English'], ['bn', 'বাংলা']] as const).map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => updateUserPreferences({ language: value })}
                aria-pressed={userPreferences.language === value}
                className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-bold transition-all ${userPreferences.language === value ? 'bg-gradient-to-r from-[#0B5E52] to-[#0F766E] text-white shadow' : isDark ? 'text-slate-400 hover:text-white' : 'text-slate-500 hover:text-slate-900'}`}
              >
                {label}
              </button>
            ))}
          </div>
        </Row>

        <Row isDark={isDark} icon={<Sparkles className="h-5 w-5" />} tint="bg-gradient-to-br from-violet-500 to-purple-600" title={L('Animations', 'অ্যানিমেশন')} desc={L('Smooth page, popup and panda movements', 'পেজ, পপআপ ও পান্ডার মসৃণ নড়াচড়া')}>
          <Toggle label={L('Animations', 'অ্যানিমেশন')} checked={userPreferences.animationsEnabled !== false} onChange={(v) => updateUserPreferences({ animationsEnabled: v })} />
        </Row>
      </Section>

      {/* Sound & notifications */}
      <Section isDark={isDark} icon={<Bell className="h-4.5 w-4.5" />} title={L('Sound & Notifications', 'সাউন্ড ও নোটিফিকেশন')} desc={L('Alerts, popups and reminder preferences', 'অ্যালার্ট, পপআপ ও রিমাইন্ডারের পছন্দ')}>
        <Row isDark={isDark} icon={<Volume2 className="h-5 w-5" />} tint="bg-gradient-to-br from-emerald-500 to-teal-600" title={L('Sound Effects', 'সাউন্ড ইফেক্ট')} desc={L('Login chime, toast pop, card swipe and panda sounds', 'লগইন, টোস্ট, কার্ড সোয়াইপ ও পান্ডার সাউন্ড')}>
          <Toggle label={L('Sound Effects', 'সাউন্ড ইফেক্ট')} checked={userPreferences.soundEffects} onChange={(v) => updateUserPreferences({ soundEffects: v })} />
        </Row>
        <Row isDark={isDark} icon={<Bell className="h-5 w-5" />} tint="bg-gradient-to-br from-amber-500 to-orange-600" title={L('Notification Sound', 'নোটিফিকেশন সাউন্ড')} desc={L('Chime when a courier file is near overdue', 'কুরিয়ার ফাইল দেরি হলে ঘণ্টার শব্দ')}>
          <Toggle label={L('Notification Sound', 'নোটিফিকেশন সাউন্ড')} disabled={!userPreferences.soundEffects} checked={userPreferences.notificationSound !== false} onChange={(v) => updateUserPreferences({ notificationSound: v })} />
        </Row>
        <Row isDark={isDark} icon={<MessageSquare className="h-5 w-5" />} tint="bg-gradient-to-br from-cyan-500 to-sky-600" title={L('Toast Popups', 'টোস্ট পপআপ')} desc={L('Small success/info messages at the bottom-right (errors always show)', 'নিচে ডানদিকে ছোট সফল/তথ্য মেসেজ (এরর সবসময় দেখাবে)')}>
          <Toggle label={L('Toast Popups', 'টোস্ট পপআপ')} checked={userPreferences.toastPopups !== false} onChange={(v) => updateUserPreferences({ toastPopups: v })} />
        </Row>
        <Row isDark={isDark} icon={<Smartphone className="h-5 w-5" />} tint="bg-gradient-to-br from-green-500 to-emerald-600" title={L('SMS Handover Alerts', 'গ্রাহক এসএমএস নোটিফিকেশন')} desc={L('Customer SMS confirmation on cheque/card delivery', 'চেক/কার্ড ডেলিভারিতে গ্রাহককে এসএমএস নিশ্চিতকরণ')}>
          <Toggle label={L('SMS Handover Alerts', 'গ্রাহক এসএমএস নোটিফিকেশন')} checked={userPreferences.smsAlerts} onChange={(v) => updateUserPreferences({ smsAlerts: v })} />
        </Row>
        <Row isDark={isDark} icon={<AlarmClock className="h-5 w-5" />} tint="bg-gradient-to-br from-rose-500 to-pink-600" title={L('Daily 5:00 PM Reminder', 'দৈনিক বিকাল ৫টার রিমাইন্ডার')} desc={L('Cutoff reminder to complete the daily outlet batch', 'দৈনিক আউটলেট ব্যাচ শেষ করার রিমাইন্ডার')}>
          <Toggle label={L('Daily 5:00 PM Reminder', 'দৈনিক বিকাল ৫টার রিমাইন্ডার')} checked={userPreferences.dailyReminder !== false} onChange={(v) => updateUserPreferences({ dailyReminder: v })} />
        </Row>
        <Row isDark={isDark} icon={<Mail className="h-5 w-5" />} tint="bg-gradient-to-br from-indigo-500 to-violet-600" title={L('Email Notifications', 'ইমেইল নোটিফিকেশন')} desc={L('Important outlet notices by email', 'গুরুত্বপূর্ণ আউটলেট নোটিস ইমেইলে')}>
          <Toggle label={L('Email Notifications', 'ইমেইল নোটিফিকেশন')} checked={userPreferences.emailNotifications} onChange={(v) => updateUserPreferences({ emailNotifications: v })} />
        </Row>
      </Section>

      {/* Section settings: dropdown selects which section's settings
          are shown above; landing section is set separately below. */}
      <Section isDark={isDark} icon={<SelectedSectionIcon className="h-4.5 w-4.5" />} title={L(`Section Settings — ${selectedSection.en}`, `সেকশন সেটিংস — ${selectedSection.bn}`)} desc={L('Choose a section below — its settings show here and save automatically', 'নিচে সেকশন বেছে নিন — ঐ সেকশনের সেটিংস এখানে দেখাবে ও অটো সেভ হবে')}>
        <div key={selectedSection.id} className="animate-tab-fade divide-y {isDark ? 'divide-white/5' : 'divide-[#EEF4F1]'}">
          {sectionSettingRows()}
        </div>
        <Row isDark={isDark} icon={<LayoutDashboard className="h-5 w-5" />} tint="bg-gradient-to-br from-[#0F766E] to-[#0B5E52]" title={L('Choose Section', 'সেকশন বেছে নিন')} desc={L(`Settings above are for: ${selectedSection.en}`, `উপরের সেটিংস এই সেকশনের জন্য: ${selectedSection.bn}`)}>
          <div ref={sectionMenuRef} className="relative shrink-0">
            <button
              type="button"
              aria-haspopup="listbox"
              aria-expanded={sectionMenuOpen}
              aria-label={L('Choose section for settings', 'সেটিংসের জন্য সেকশন বেছে নিন')}
              onClick={() => setSectionMenuOpen((v) => !v)}
              className={`flex cursor-pointer items-center gap-2.5 rounded-2xl border py-2 pl-2 pr-3 text-xs font-extrabold shadow-sm transition-all duration-300 hover:-translate-y-px hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-400 ${isDark ? 'border-white/10 bg-[#1C3A37] text-white' : 'border-[#CFE6DE] bg-gradient-to-r from-[#F0FAF7] to-white text-slate-800'}`}
            >
              <span className={`flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br text-white shadow ${selectedSection.tint}`}>
                <SelectedSectionIcon className="h-4 w-4" />
              </span>
              <span className="whitespace-nowrap">{isBn ? selectedSection.bn : selectedSection.en}</span>
              <ChevronDown className={`h-4 w-4 text-teal-600 transition-transform duration-300 ${sectionMenuOpen ? 'rotate-180' : ''}`} />
            </button>
            {sectionMenuOpen && (
              <div
                role="listbox"
                aria-label={L('Choose section for settings', 'সেটিংসের জন্য সেকশন বেছে নিন')}
                className={`animate-tab-fade absolute right-0 top-[calc(100%+8px)] z-50 max-h-[320px] w-[272px] overflow-y-auto rounded-2xl border p-1.5 shadow-2xl ${isDark ? 'border-white/10 bg-[#162B28] shadow-black/50' : 'border-[#DDE7E2] bg-white shadow-teal-950/15'}`}
              >
                {sections.map((sec) => {
                  const SecIcon = sec.icon;
                  const active = sec.id === selectedSection.id;
                  const enabled = isSectionEnabledForMe(sec.id);
                  return (
                    <button
                      key={sec.id}
                      type="button"
                      role="option"
                      aria-selected={active}
                      disabled={!enabled}
                      onClick={() => { setSettingsSectionId(sec.id); setSectionMenuOpen(false); }}
                      className={`flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs font-bold transition-all duration-200 ${!enabled ? 'cursor-not-allowed opacity-45' : 'cursor-pointer'} ${active ? 'bg-gradient-to-r from-[#0B5E52] to-[#0F766E] text-white shadow-md shadow-teal-900/25' : isDark ? 'text-slate-200 hover:bg-white/5' : 'text-slate-700 hover:bg-[#F0FAF7]'}`}
                    >
                      <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br text-white shadow ${sec.tint}`}>
                        <SecIcon className="h-4 w-4" />
                      </span>
                      <span className="min-w-0 flex-1 truncate">{isBn ? sec.bn : sec.en}</span>
                      {!enabled ? (
                        <span className="flex shrink-0 items-center gap-1 text-[10px] font-extrabold uppercase tracking-wide">
                          <Lock className="h-3.5 w-3.5" />
                          {L('Off', 'বন্ধ')}
                        </span>
                      ) : active ? (
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white text-[#0B5E52] shadow">
                          <Check className="h-3 w-3" />
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </Row>
        <Row isDark={isDark} icon={<Home className="h-5 w-5" />} tint="bg-gradient-to-br from-[#0E7490] to-cyan-700" title={L('Section After Login', 'লগইনের পরের সেকশন')} desc={L(`Next login opens: ${startSection.en}`, `পরের লগইনে খুলবে: ${startSection.bn}`)}>
          {isStartSection ? (
            <span className="flex shrink-0 items-center gap-1.5 rounded-full bg-gradient-to-r from-[#0B5E52] to-[#0F766E] px-3.5 py-2 text-xs font-extrabold text-white shadow">
              <Check className="h-3.5 w-3.5" />
              {L('Current start section', 'বর্তমান শুরুর সেকশন')}
            </span>
          ) : (
            <button
              type="button"
              onClick={() => updateUserPreferences({ defaultSection: selectedSection.id })}
              className={`shrink-0 cursor-pointer rounded-full border px-3.5 py-2 text-xs font-extrabold transition-all hover:-translate-y-px hover:shadow-md ${isDark ? 'border-white/15 text-slate-100 hover:bg-white/5' : 'border-[#CFE6DE] bg-[#F0FAF7] text-[#0B5E52]'}`}
            >
              {L(`Open ${selectedSection.en} after login`, `লগইনের পর ${selectedSection.bn} খুলুন`)}
            </button>
          )}
        </Row>
      </Section>

      {/* Scope + reset */}
      <div className={`flex items-start gap-3 rounded-[24px] border p-5 ${card}`}>
        <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-teal-600" />
        <div className="min-w-0 flex-1">
          <strong className="block text-[13px] font-bold">{L('Restricted User Scope', 'ইউজার অপারেশনাল স্কোপ')}</strong>
          <p className={`mt-0.5 text-[11px] leading-relaxed ${sub}`}>
            {L('Database architecture, user authorization, and admin delegations are strictly locked to Central Operations. Your preferences above are saved on this browser and stay after refresh and re-login.',
              'ডাটাবেজ, ইউজার এক্সেস ও অ্যাডমিন ডেলিগেশন শুধুমাত্র সেন্ট্রাল অপারেশন্স থেকে নিয়ন্ত্রিত হয়। উপরের পছন্দগুলো এই ব্রাউজারে সেভ থাকে — রিফ্রেশ ও আবার লগইনের পরও থাকবে।')}
          </p>
          <div className="mt-3">
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className={`flex cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-bold transition-all hover:-translate-y-px ${isDark ? 'border-white/15 text-slate-200 hover:bg-white/5' : 'border-[#DDE7E2] text-slate-700 hover:bg-[#F4FAF8]'}`}
              >
                <RotateCcw className="h-3.5 w-3.5" />
                {L('Reset all preferences', 'সব পছন্দ রিসেট করুন')}
              </button>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold text-rose-600">{L('Reset everything to default?', 'সবকিছু ডিফল্টে ফিরিয়ে নেবেন?')}</span>
                <button
                  type="button"
                  onClick={() => { updateUserPreferences({ ...defaultUserPreferences }); setSettingsSectionId('dashboard'); setConfirmReset(false); }}
                  className="cursor-pointer rounded-full bg-gradient-to-r from-rose-500 to-red-600 px-3.5 py-2 text-xs font-bold text-white shadow transition-all hover:-translate-y-px"
                >
                  {L('Yes, reset', 'হ্যাঁ, রিসেট করুন')}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className={`cursor-pointer rounded-full border px-3.5 py-2 text-xs font-bold ${isDark ? 'border-white/15 text-slate-200' : 'border-[#DDE7E2] text-slate-700'}`}
                >
                  {L('Cancel', 'বাতিল')}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
