import React, { useState, useRef } from 'react';
import { useApp } from '../../context/AppContext';
import {
  Building2, Mail, Phone, Camera, Save, Upload, Image as ImageIcon, ExternalLink,
  MessageCircle, Instagram, Facebook, ShieldCheck, Award, BadgeCheck, MapPin,
  Droplets, Clock, User, Share2, Landmark, Copy, Check, Sparkles, Briefcase,
  HeartPulse, CalendarDays, IdCard
} from 'lucide-react';
import { t } from '../../utils/translations';
import { SupabaseService } from '../../services/supabaseService';

export const UserProfileView: React.FC = () => {
  const { currentUser, updateCurrentUserProfile, userPreferences, outlets, showToast } = useApp();
  const isDark = userPreferences.theme === 'dark';
  const currentLang = userPreferences.language || 'en';
  const isBn = currentLang === 'bn';
  const langText = t[currentLang] || t.en;
  const myOutlet = outlets.find((o) => o.id === currentUser?.outletId);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [showAvatarPicker, setShowAvatarPicker] = useState(false);
  const [customAvatarInput, setCustomAvatarInput] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [unlockedFields, setUnlockedFields] = useState<Record<string, boolean>>({});
  const [copied, setCopied] = useState('');
  const unlockField = (field: string) => setUnlockedFields((prev) => ({ ...prev, [field]: true }));
  const lockField = (field: string) => setUnlockedFields((prev) => ({ ...prev, [field]: false }));

  const [formData, setFormData] = useState({
    fullName: currentUser?.fullName || '',
    phone: currentUser?.phone || '',
    avatarUrl: currentUser?.avatarUrl || '',
    bio: currentUser?.bio || '',
    designation: currentUser?.designation || '',
    yearsOfService: currentUser?.yearsOfService || 0,
    bloodGroup: currentUser?.bloodGroup || 'B+',
    emergencyContact: currentUser?.emergencyContact || '',
    supervisorName: currentUser?.supervisorName || '',
    facebook: currentUser?.facebook || '',
    instagram: currentUser?.instagram || '',
    whatsapp: currentUser?.whatsapp || currentUser?.phone || ''
  });
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);

  if (!currentUser) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateCurrentUserProfile(formData);
  };

  // Personal & Official section: save only that one field, then lock it again.
  const saveSingleField = (field: 'fullName' | 'phone' | 'emergencyContact' | 'bloodGroup' | 'yearsOfService') => {
    const value = formData[field];
    if ((field === 'fullName' || field === 'phone') && !String(value).trim()) {
      showToast({ message: isBn ? 'এই ঘরটি খালি রাখা যাবে না' : 'This field cannot be empty', type: 'error' });
      return;
    }
    updateCurrentUserProfile({ [field]: value } as Partial<typeof formData>);
    lockField(field);
  };

  const handleDeviceFileUpload = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      alert(isBn ? 'অনুগ্রহ করে সঠিক ছবির ফাইল আপলোড করুন (PNG, JPG, JPEG, WEBP)।' : 'Please upload a valid image file (PNG, JPG, JPEG, WEBP).');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      alert(isBn ? 'ছবির আকার 5MB সীমার বেশি। অনুগ্রহ করে ছোট ছবি নির্বাচন করুন।' : 'Image size exceeds 5MB limit. Please choose a smaller photo.');
      return;
    }
    setIsUploadingAvatar(true);
    const uploadedUrl = await SupabaseService.uploadAvatar(file, currentUser.id);
    setIsUploadingAvatar(false);
    if (uploadedUrl) {
      setFormData((prev) => ({ ...prev, avatarUrl: uploadedUrl }));
      updateCurrentUserProfile({ avatarUrl: uploadedUrl });
      setShowAvatarPicker(false);
    } else {
      alert(isBn ? 'ছবি আপলোড ব্যর্থ হয়েছে। অনুগ্রহ করে ইন্টারনেট সংযোগ পরীক্ষা করে আবার চেষ্টা করুন।' : 'Photo upload failed. Please check your internet connection and try again.');
    }
  };

  const onFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleDeviceFileUpload(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleDeviceFileUpload(file);
  };

  const handleCustomAvatarSubmit = () => {
    if (customAvatarInput.trim()) {
      setFormData((prev) => ({ ...prev, avatarUrl: customAvatarInput.trim() }));
      setCustomAvatarInput('');
      setShowAvatarPicker(false);
    }
  };

  const copyText = async (value: string, key: string) => {
    if (!value) return;
    try { await navigator.clipboard.writeText(value); } catch { /* clipboard unavailable */ }
    setCopied(key);
    showToast({ message: isBn ? 'কপি হয়েছে' : 'Copied', type: 'success' });
    setTimeout(() => setCopied(''), 1600);
  };

  const cleanWhatsAppNumber = formData.whatsapp.replace(/[^0-9]/g, '');
  const whatsAppUrl = cleanWhatsAppNumber ? `https://wa.me/${cleanWhatsAppNumber}` : '';
  const facebookUrl = formData.facebook
    ? formData.facebook.startsWith('http') ? formData.facebook : `https://facebook.com/${formData.facebook.replace('@', '')}`
    : '';
  const instagramUrl = formData.instagram
    ? formData.instagram.startsWith('http') ? formData.instagram : `https://instagram.com/${formData.instagram.replace('@', '')}`
    : '';

  const completionFields = [formData.fullName, formData.phone, formData.avatarUrl, formData.bio, formData.designation, formData.bloodGroup, formData.emergencyContact, formData.whatsapp, formData.facebook, currentUser.email];
  const completion = Math.round((completionFields.filter((v) => String(v || '').trim()).length / completionFields.length) * 100);
  const notSet = isBn ? 'নির্ধারিত নয়' : 'Not Set';

  const card = `rounded-[26px] border shadow-sm transition-all hover:shadow-md ${isDark ? 'bg-[#173B37] border-[#1E3A37] text-white' : 'bg-white border-[#E3EFEA] text-slate-900'}`;
  const inputCls = (locked?: boolean) => `w-full px-3.5 py-2.5 rounded-2xl border text-xs font-medium focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500 transition ${locked ? 'opacity-70 cursor-not-allowed' : ''} ${isDark ? 'bg-[#1C3A37] border-[#2C4A47] text-white placeholder-slate-500' : 'bg-[#F4FAF8] border-[#DDE7E2] text-slate-900 placeholder-slate-400'}`;
  const labelCls = `text-[11px] font-bold ${isDark ? 'text-slate-300' : 'text-slate-600'}`;
  const fixedCls = `p-3.5 rounded-2xl border text-xs flex items-center gap-2 font-semibold ${isDark ? 'bg-[#1C3A37]/80 border-[#2C4A47] text-slate-200' : 'bg-[#F4FAF8] border-[#DDE7E2]/60 text-slate-700'}`;

  const ChangeBtn = ({ field, savable }: { field: string; savable?: boolean }) => !unlockedFields[field] ? (
    <button type="button" onClick={() => unlockField(field)} className="text-[10px] font-bold text-teal-600 hover:underline cursor-pointer">{isBn ? 'পরিবর্তন করুন' : 'Change'}</button>
  ) : (
    <span className="flex items-center gap-2">
      {savable && (
        <button type="button" onClick={() => saveSingleField(field as 'fullName' | 'phone' | 'emergencyContact' | 'bloodGroup' | 'yearsOfService')}
          className="px-2.5 py-1 rounded-full bg-gradient-to-r from-[#0B3B39] to-[#0F766E] text-white text-[10px] font-extrabold shadow-sm flex items-center gap-1 cursor-pointer transition hover:brightness-110 hover:-translate-y-px active:scale-95">
          <Save className="w-3 h-3" />{isBn ? 'সেভ করুন' : 'Save'}
        </button>
      )}
      <span className="text-[10px] font-bold text-emerald-600 flex items-center gap-0.5"><Check className="w-3 h-3" />{isBn ? 'খোলা' : 'Editable'}</span>
    </span>
  );

  const SectionHead = ({ icon: Icon, title, sub, color }: any) => (
    <div className="flex items-start gap-3 mb-5">
      <span className={`w-10 h-10 rounded-2xl flex items-center justify-center text-white shadow-sm shrink-0 bg-gradient-to-br ${color}`}><Icon className="w-5 h-5" /></span>
      <div>
        <h3 className={`text-sm font-extrabold ${isDark ? 'text-white' : 'text-slate-900'}`}>{title}</h3>
        <p className="text-[11px] text-slate-400 mt-0.5">{sub}</p>
      </div>
    </div>
  );

  const quickCards = [
    { icon: IdCard, label: isBn ? 'কর্মী আইডি' : 'Employee ID', value: currentUser.employeeId || notSet, color: 'from-teal-600 to-emerald-500', copy: currentUser.employeeId },
    { icon: Building2, label: isBn ? 'আউটলেট' : 'Outlet', value: `${currentUser.outletName}${currentUser.outletCode ? ` • ${currentUser.outletCode}` : ''}`, color: 'from-sky-600 to-cyan-500' },
    { icon: Briefcase, label: isBn ? 'পদবি' : 'Designation', value: formData.designation || notSet, color: 'from-violet-600 to-purple-500' },
    { icon: CalendarDays, label: isBn ? 'চাকরির বছর' : 'Years of Service', value: String(formData.yearsOfService ?? notSet), color: 'from-amber-500 to-orange-500' },
    { icon: Droplets, label: isBn ? 'রক্তের গ্রুপ' : 'Blood Group', value: formData.bloodGroup || notSet, color: 'from-rose-500 to-pink-500' },
    { icon: ShieldCheck, label: isBn ? 'অবস্থা' : 'Status', value: isBn ? 'সক্রিয় দায়িত্বে' : 'Active On-Duty', color: 'from-emerald-600 to-green-500' },
  ];

  return (
    <div className="max-w-5xl mx-auto space-y-5 pb-4">
      <input type="file" ref={fileInputRef} onChange={onFileInputChange} accept="image/*" className="hidden" />

      {/* Hero */}
      <div className="relative overflow-hidden rounded-[30px] text-white shadow-lg" style={{ background: 'linear-gradient(120deg,#0E4A45 0%,#0B5E52 45%,#0B6B5E 75%,#0F766E 100%)' }}>
        <div className="absolute -right-16 -top-20 w-64 h-64 rounded-full bg-teal-300/15" />
        <div className="absolute right-40 -bottom-28 w-56 h-56 rounded-full bg-white/10" />
        <div className="relative z-10 p-6 sm:p-8">
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6">
            <div className="relative group shrink-0">
              <img src={formData.avatarUrl} alt={formData.fullName} referrerPolicy="no-referrer"
                className="w-28 h-28 sm:w-32 sm:h-32 rounded-full object-cover ring-4 ring-white/70 shadow-xl" />
              <span className="absolute bottom-1 left-1 w-5 h-5 rounded-full bg-emerald-400 ring-[3px] ring-[#0B5E52]" />
              <button type="button" onClick={() => fileInputRef.current?.click()}
                className="absolute bottom-0 right-0 p-2.5 rounded-full bg-white text-teal-800 shadow-lg transition-transform hover:scale-110 active:scale-95 cursor-pointer"
                title={isBn ? 'ডিভাইস থেকে ছবি আপলোড করুন' : 'Upload photo from device'}>
                <Camera className="w-4 h-4" />
              </button>
            </div>

            <div className="text-center sm:text-left flex-1 min-w-0">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 mb-2">
                <span className="px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-white text-teal-900 flex items-center gap-1"><BadgeCheck className="w-3 h-3" />{currentUser.employeeId}</span>
                <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-400/25 text-emerald-100 border border-emerald-300/40 flex items-center gap-1.5"><span className="w-1.5 h-1.5 rounded-full bg-emerald-300 animate-pulse" />{isBn ? 'সক্রিয় দায়িত্বে' : 'ACTIVE ON-DUTY'}</span>
                <span className="px-2.5 py-1 rounded-full text-[10px] font-semibold bg-white/15 text-white border border-white/25">BRAC Bank AFO</span>
              </div>
              <h2 className="text-3xl font-extrabold tracking-tight truncate">{formData.fullName}</h2>
              <p className="text-sm text-teal-100 font-medium mt-0.5">{formData.designation}</p>

              <div className="mt-3 flex flex-wrap items-center justify-center sm:justify-start gap-2 text-xs">
                <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/12 border border-white/20"><Building2 className="w-3.5 h-3.5" />{currentUser.outletName}{currentUser.outletCode ? ` (${currentUser.outletCode})` : ''}</span>
                <button type="button" onClick={() => copyText(currentUser.email, 'email')} className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/12 border border-white/20 hover:bg-white/20 transition cursor-pointer" title={isBn ? 'কপি করুন' : 'Copy'}>
                  <Mail className="w-3.5 h-3.5" />{currentUser.email}{copied === 'email' ? <Check className="w-3 h-3 text-emerald-300" /> : <Copy className="w-3 h-3 opacity-70" />}
                </button>
                {formData.phone && (
                  <button type="button" onClick={() => copyText(formData.phone, 'phone')} className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/12 border border-white/20 hover:bg-white/20 transition cursor-pointer font-bold" title={isBn ? 'কপি করুন' : 'Copy'}>
                    <Phone className="w-3.5 h-3.5" />{formData.phone}{copied === 'phone' ? <Check className="w-3 h-3 text-emerald-300" /> : <Copy className="w-3 h-3 opacity-70" />}
                  </button>
                )}
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-center sm:justify-start gap-2">
                {whatsAppUrl && (
                  <a href={whatsAppUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold bg-[#25D366] text-white shadow hover:brightness-110 transition">
                    <MessageCircle className="w-3.5 h-3.5" />WhatsApp<ExternalLink className="w-3 h-3 opacity-80" />
                  </a>
                )}
                {facebookUrl && (
                  <a href={facebookUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold bg-[#1877F2] text-white shadow hover:brightness-110 transition">
                    <Facebook className="w-3.5 h-3.5" />Facebook<ExternalLink className="w-3 h-3 opacity-80" />
                  </a>
                )}
                {instagramUrl && (
                  <a href={instagramUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold text-white shadow hover:brightness-110 transition" style={{ background: 'linear-gradient(45deg,#F58529,#DD2A7B,#8134AF)' }}>
                    <Instagram className="w-3.5 h-3.5" />Instagram<ExternalLink className="w-3 h-3 opacity-80" />
                  </a>
                )}
                <button type="button" onClick={() => setShowAvatarPicker(!showAvatarPicker)}
                  className="px-3.5 py-1.5 rounded-full text-xs font-bold bg-white text-teal-900 shadow flex items-center gap-1.5 cursor-pointer hover:bg-teal-50 transition sm:ml-auto">
                  <Upload className="w-3.5 h-3.5" />{isUploadingAvatar ? (isBn ? 'আপলোড হচ্ছে…' : 'Uploading…') : (isBn ? 'ছবি আপলোড / পরিবর্তন' : 'Upload / Change Photo')}
                </button>
              </div>
            </div>
          </div>

          {/* Completion */}
          <div className="mt-6 rounded-2xl bg-white/12 border border-white/20 backdrop-blur px-4 py-3 flex items-center gap-4">
            <Sparkles className="w-5 h-5 text-amber-300 shrink-0" />
            <div className="flex-1 min-w-0">
              <div className="flex justify-between text-[11px] font-bold"><span>{isBn ? 'প্রোফাইল সম্পূর্ণতা' : 'Profile Completion'}</span><span>{completion}%</span></div>
              <div className="h-2 rounded-full bg-white/25 mt-1.5 overflow-hidden"><div className="h-full rounded-full bg-gradient-to-r from-amber-300 to-emerald-300 transition-all duration-700" style={{ width: `${completion}%` }} /></div>
            </div>
            <span className="text-[11px] text-teal-100 hidden sm:block">{completion >= 100 ? (isBn ? 'সব তথ্য সম্পূর্ণ 🎉' : 'All complete 🎉') : (isBn ? 'বাকি তথ্য পূরণ করুন' : 'Fill remaining info')}</span>
          </div>

          {showAvatarPicker && (
            <div className="mt-5 p-5 rounded-3xl bg-white text-slate-900 shadow-xl relative z-10">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h4 className="text-xs font-extrabold uppercase tracking-wider">{isBn ? 'ডিভাইস থেকে প্রোফাইল ছবি আপলোড করুন' : 'Upload Profile Picture From Device'}</h4>
                  <p className="text-[11px] text-slate-400">{isBn ? 'আপনার ফোনের গ্যালারি বা কম্পিউটার থেকে যেকোনো ছবি নির্বাচন করুন (JPG, PNG, WEBP)।' : 'Select any photo from your phone gallery or computer (JPG, PNG, WEBP).'}</p>
                </div>
                <button type="button" onClick={() => setShowAvatarPicker(false)} className="text-xs font-bold text-slate-400 hover:text-slate-700 cursor-pointer">{isBn ? 'বন্ধ করুন' : 'Close'}</button>
              </div>
              <div
                onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`border-2 border-dashed rounded-3xl p-6 text-center cursor-pointer transition-all ${isDragging ? 'border-teal-600 bg-teal-50 scale-[1.01]' : 'border-teal-200 hover:border-teal-400 bg-teal-50/40 hover:bg-teal-50'}`}
              >
                <div className="w-12 h-12 rounded-full bg-teal-600/10 text-teal-700 mx-auto flex items-center justify-center mb-2.5"><Upload className="w-6 h-6" /></div>
                <p className="text-xs font-bold">{isBn ? 'ডিভাইস থেকে বেছে নিতে ক্লিক করুন অথবা ছবি টেনে এখানে ছাড়ুন' : 'Click to browse device or drag and drop image here'}</p>
                <p className="text-[11px] text-slate-400 mt-1">{isBn ? 'ক্যামেরায় তোলা, গ্যালারি থেকে নির্বাচন এবং উচ্চ রেজোলিউশনের ছবি সমর্থন করে (সর্বোচ্চ 5MB)' : 'Supports camera capture, gallery selection, and high-resolution portraits (Max 5MB)'}</p>
                <span className="mt-3 px-4 py-1.5 rounded-full text-xs font-bold bg-teal-700 text-white shadow-sm inline-flex items-center gap-1.5"><ImageIcon className="w-3.5 h-3.5" />{isBn ? 'ডিভাইস থেকে নির্বাচন করুন' : 'Select From Device'}</span>
              </div>
              <div className="mt-4 flex gap-2">
                <input type="url" value={customAvatarInput} onChange={(e) => setCustomAvatarInput(e.target.value)}
                  placeholder={isBn ? 'অথবা সরাসরি ছবির URL বসান (https://...)' : 'Or paste direct image URL (https://...)'}
                  className="flex-1 px-3.5 py-2.5 rounded-2xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-teal-500/30" />
                <button type="button" onClick={handleCustomAvatarSubmit} className="px-4 py-2.5 rounded-full text-xs font-bold bg-gradient-to-r from-[#0B3B39] to-[#0F766E] text-white cursor-pointer hover:brightness-110 transition">{isBn ? 'URL প্রয়োগ করুন' : 'Apply URL'}</button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Quick info */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
        {quickCards.map((c) => (
          <div key={c.label} className={`${card} p-4 flex items-center gap-3 hover:-translate-y-0.5`}>
            <span className={`w-10 h-10 rounded-2xl bg-gradient-to-br ${c.color} text-white flex items-center justify-center shadow-sm shrink-0`}><c.icon className="w-5 h-5" /></span>
            <div className="min-w-0">
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">{c.label}</p>
              <p className="text-xs font-extrabold truncate mt-0.5">{c.value}</p>
            </div>
            {c.copy && <button type="button" onClick={() => copyText(c.copy!, c.label)} className="ml-auto text-slate-400 hover:text-teal-600 cursor-pointer shrink-0" title={isBn ? 'কপি করুন' : 'Copy'}>{copied === c.label ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}</button>}
          </div>
        ))}
      </div>

      <form onSubmit={handleSave} className="space-y-5">
        {/* Personal */}
        <section className={`${card} p-6 sm:p-7`}>
          <SectionHead icon={User} color="from-teal-600 to-emerald-500"
            title={isBn ? 'ব্যক্তিগত ও অফিসিয়াল যোগাযোগের বিবরণ' : 'Personal & Official Contact Details'}
            sub={isBn ? 'BRAC Bank মানবসম্পদ বিভাগে নিবন্ধিত অফিসিয়াল রেকর্ড।' : 'Official records registered with BRAC Bank Human Resources.'} />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <div className="flex items-center justify-between mb-1.5"><label className={labelCls}>{isBn ? 'পূর্ণ নাম (NID অনুযায়ী) *' : 'Full Name (As per NID) *'}</label><ChangeBtn field="fullName" savable /></div>
              <input type="text" disabled={!unlockedFields.fullName} required value={formData.fullName}
                onChange={(e) => setFormData({ ...formData, fullName: e.target.value })} className={inputCls(!unlockedFields.fullName)} />
            </div>
            <div>
              <label className={`${labelCls} block mb-1.5`}>{isBn ? 'অফিসিয়াল Gmail ঠিকানা (শুধু পড়া যাবে)' : 'Official Gmail Address (Read-only)'}</label>
              <input type="email" disabled value={currentUser.email} className={`${inputCls(true)}`} />
            </div>
            <div>
              <div className="flex items-center justify-between mb-1.5"><label className={labelCls}>{isBn ? 'মোবাইল ফোন নম্বর *' : 'Mobile Phone Number *'}</label><ChangeBtn field="phone" savable /></div>
              <input type="tel" required disabled={!unlockedFields.phone} value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value.replace(/[^\d+]/g, '').slice(0, 14) })}
                className={`${inputCls(!unlockedFields.phone)} font-bold tracking-wide`} />
            </div>
            <div>
              <div className="flex items-center justify-between mb-1.5"><label className={labelCls}>{isBn ? 'জরুরি যোগাযোগ' : 'Emergency Contact'}</label><ChangeBtn field="emergencyContact" savable /></div>
              <input type="text" disabled={!unlockedFields.emergencyContact} value={formData.emergencyContact}
                onChange={(e) => setFormData({ ...formData, emergencyContact: e.target.value })}
                placeholder={isBn ? '+880 18XX-XXXXXX (সম্পর্ক)' : '+880 18XX-XXXXXX (Relation)'} className={inputCls(!unlockedFields.emergencyContact)} />
            </div>
            <div>
              <div className="flex items-center justify-between mb-1.5"><label className={labelCls}>{isBn ? 'রক্তের গ্রুপ' : 'Blood Group'}</label><ChangeBtn field="bloodGroup" savable /></div>
              <select disabled={!unlockedFields.bloodGroup} value={formData.bloodGroup}
                onChange={(e) => setFormData({ ...formData, bloodGroup: e.target.value })} className={`${inputCls(!unlockedFields.bloodGroup)} font-bold`}>
                {['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'].map((g) => (
                  <option key={g} value={g}>{isBn ? `${g.replace('A', 'এ').replace('B', 'বি').replace('O', 'ও').replace('+', ' পজিটিভ').replace('-', ' নেগেটিভ')} (${g})` : `${g.replace('+', ' Positive').replace('-', ' Negative')} (${g})`}</option>
                ))}
              </select>
            </div>
            <div>
              <div className="flex items-center justify-between mb-1.5"><label className={labelCls}>{isBn ? 'আউটলেটে চাকরির বছর' : 'Years of Service at Outlet'}</label><ChangeBtn field="yearsOfService" savable /></div>
              <input type="number" step="0.1" min="0" disabled={!unlockedFields.yearsOfService} value={formData.yearsOfService}
                onChange={(e) => setFormData({ ...formData, yearsOfService: parseFloat(e.target.value) || 0 })}
                className={`${inputCls(!unlockedFields.yearsOfService)} font-bold`} />
            </div>
          </div>
        </section>

        {/* Social */}
        <section className={`${card} p-6 sm:p-7`}>
          <div className="flex items-start justify-between gap-3">
            <SectionHead icon={Share2} color="from-sky-600 to-cyan-500"
              title={isBn ? 'সামাজিক ও তাৎক্ষণিক যোগাযোগের মাধ্যম' : 'Social & Instant Communication Channels'}
              sub={isBn ? 'প্রশাসক ও কেন্দ্রীয় প্রধান কার্যালয় সহজে যোগাযোগ করতে পারবে।' : 'So administrators and central headquarters can easily connect with you.'} />
            <span className="text-[10px] font-bold text-teal-700 bg-teal-600/10 border border-teal-600/20 px-2.5 py-1 rounded-full shrink-0">{isBn ? 'অ্যাডমিনের কাছে দৃশ্যমান' : 'Visible to Admin'}</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className={`${labelCls} flex items-center gap-1.5`}><MessageCircle className="w-3.5 h-3.5 text-emerald-600" />{isBn ? 'WhatsApp নম্বর' : 'WhatsApp Number'}</label><ChangeBtn field="whatsapp" />
              </div>
              <input type="text" disabled={!unlockedFields.whatsapp} value={formData.whatsapp}
                onChange={(e) => setFormData({ ...formData, whatsapp: e.target.value })} placeholder="+880 17XXXXXXXX"
                className={`${inputCls(!unlockedFields.whatsapp)} font-bold`} />
              <span className="text-[10px] text-slate-400 mt-1 block">{isBn ? 'এক ক্লিকে তাৎক্ষণিক WhatsApp বার্তা পাঠানো যাবে।' : 'Enables instant 1-click WhatsApp messaging.'}</span>
            </div>
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className={`${labelCls} flex items-center gap-1.5`}><Facebook className="w-3.5 h-3.5 text-[#1877F2]" />{isBn ? 'Facebook প্রোফাইল / হ্যান্ডেল' : 'Facebook Profile / Handle'}</label><ChangeBtn field="facebook" />
              </div>
              <input type="text" disabled={!unlockedFields.facebook} value={formData.facebook}
                onChange={(e) => setFormData({ ...formData, facebook: e.target.value })}
                placeholder={isBn ? 'https://facebook.com/username অথবা @username' : 'https://facebook.com/username or @username'}
                className={inputCls(!unlockedFields.facebook)} />
              <span className="text-[10px] text-slate-400 mt-1 block">{isBn ? 'প্রোফাইল লিংক অথবা Facebook ব্যবহারকারীর নাম।' : 'Profile link or Facebook username.'}</span>
            </div>
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className={`${labelCls} flex items-center gap-1.5`}><Instagram className="w-3.5 h-3.5 text-pink-500" />{isBn ? 'Instagram প্রোফাইল / হ্যান্ডেল' : 'Instagram Profile / Handle'}</label><ChangeBtn field="instagram" />
              </div>
              <input type="text" disabled={!unlockedFields.instagram} value={formData.instagram}
                onChange={(e) => setFormData({ ...formData, instagram: e.target.value })}
                placeholder={isBn ? 'username অথবা https://instagram.com/...' : 'username or https://instagram.com/...'}
                className={inputCls(!unlockedFields.instagram)} />
              <span className="text-[10px] text-slate-400 mt-1 block">{isBn ? 'Instagram ব্যবহারকারীর নাম অথবা সরাসরি হ্যান্ডেল।' : 'Instagram username or direct handle.'}</span>
            </div>
          </div>
        </section>

        {/* Banking */}
        <section className={`${card} p-6 sm:p-7`}>
          <SectionHead icon={Landmark} color="from-violet-600 to-purple-500"
            title={isBn ? 'ব্যাংকিং পদবি ও পদায়ন' : 'Banking Designation & Placement'}
            sub={isBn ? 'নির্ধারিত আউটলেটের তথ্য ও শাখা সুপারভাইজার।' : 'Assigned outlet credentials and branch supervisor.'} />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={`${labelCls} block mb-1.5`}>{isBn ? 'অফিসিয়াল ব্যাংকিং পদবি' : 'Official Banking Designation'}</label>
              <input type="text" value={formData.designation}
                onChange={(e) => setFormData({ ...formData, designation: e.target.value })} className={inputCls()} />
            </div>
            <div>
              <label className={`${labelCls} block mb-1.5`}>{isBn ? 'নির্ধারিত সুপারভাইজার / ব্যবস্থাপক (স্থির)' : 'Assigned Supervisor / Manager (Fixed)'}</label>
              <div className={fixedCls}><Award className="w-4 h-4 text-violet-500 shrink-0" /><strong>{myOutlet?.managerName || notSet}</strong></div>
            </div>
            <div>
              <label className={`${labelCls} block mb-1.5`}>{isBn ? 'ব্যবস্থাপকের যোগাযোগ নম্বর (স্থির)' : 'Manager Contact Number (Fixed)'}</label>
              <div className={fixedCls}><Phone className="w-4 h-4 text-teal-600 shrink-0" /><strong>{myOutlet?.contactNumber || notSet}</strong></div>
            </div>
            <div>
              <label className={`${labelCls} block mb-1.5`}>{isBn ? 'কার্যক্রমের সময় (স্থির)' : 'Operating Hours (Fixed)'}</label>
              <div className={fixedCls}><Clock className="w-4 h-4 text-amber-500 shrink-0" /><strong>{myOutlet?.operatingHours || notSet}</strong></div>
            </div>
            <div>
              <label className={`${labelCls} block mb-1.5`}>{isBn ? 'প্রতিষ্ঠার বছর (স্থির)' : 'Established Year (Fixed)'}</label>
              <div className={fixedCls}><CalendarDays className="w-4 h-4 text-sky-500 shrink-0" /><strong>{myOutlet?.establishedYear || notSet}</strong></div>
            </div>
            <div>
              <label className={`${labelCls} block mb-1.5`}>{isBn ? 'নির্ধারিত জেলা (স্থির)' : 'Assigned District (Fixed)'}</label>
              <div className={fixedCls}><MapPin className="w-4 h-4 text-rose-500 shrink-0" /><strong>{myOutlet?.district || currentUser.district || notSet}</strong></div>
            </div>
            <div className="sm:col-span-2">
              <label className={`${labelCls} block mb-1.5`}>{isBn ? 'আউটলেটের প্রকৃত ঠিকানা (স্থির)' : 'Outlet Physical Address (Fixed)'}</label>
              <div className={fixedCls}><Building2 className="w-4 h-4 text-teal-600 shrink-0" /><span><strong>{currentUser.outletName}</strong>{currentUser.outletLocation ? ` — ${currentUser.outletLocation}` : ''}</span></div>
            </div>
            <div className="sm:col-span-2">
              <div className="flex items-center justify-between mb-1.5">
                <label className={`${labelCls} flex items-center gap-1.5`}><HeartPulse className="w-3.5 h-3.5 text-rose-500" />{isBn ? 'সংক্ষিপ্ত পরিচিতি ও দায়িত্ব' : 'Bio & Responsibilities'}</label><ChangeBtn field="bio" />
              </div>
              <textarea rows={3} disabled={!unlockedFields.bio} value={formData.bio}
                onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                placeholder={isBn ? 'আপনার দায়িত্ব সম্পর্কে সংক্ষেপে লিখুন…' : 'Write briefly about your responsibilities…'}
                className={`${inputCls(!unlockedFields.bio)} resize-none leading-relaxed`} />
              <span className="text-[10px] text-slate-400 mt-1 block text-right">{formData.bio.length} {isBn ? 'অক্ষর' : 'characters'}</span>
            </div>
          </div>
        </section>

        {/* Save */}
        <div className={`sticky bottom-4 z-20 ${card} px-5 py-3.5 flex items-center justify-between gap-3`}>
          <span className="text-[11px] font-semibold text-slate-400 hidden sm:flex items-center gap-1.5"><ShieldCheck className="w-4 h-4 text-teal-600" />{isBn ? 'পরিবর্তন সেভ করলেই প্রোফাইলে আপডেট হবে' : 'Changes update your profile on save'}</span>
          <button type="submit"
            className="ml-auto px-7 py-3 rounded-full font-extrabold text-xs shadow-lg flex items-center gap-2 cursor-pointer transition hover:brightness-110 hover:-translate-y-0.5 active:scale-95 bg-gradient-to-r from-[#0B3B39] to-[#0F766E] text-white">
            <Save className="w-4 h-4" /><span>{isBn ? 'পরিবর্তন সংরক্ষণ করুন' : 'Save Profile Changes'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};
