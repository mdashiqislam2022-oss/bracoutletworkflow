import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useApp } from '../../context/AppContext';
import {
  Building2, Mail, Phone, Camera, Save, Upload, Image as ImageIcon, ExternalLink,
  MessageCircle, Instagram, Facebook, ShieldCheck, Award, BadgeCheck, MapPin,
  Droplets, Clock, User, Share2, Landmark, Copy, Check, Sparkles, Briefcase,
  HeartPulse, CalendarDays, IdCard, Cake, Download, Plus, Trash2, Sun, CalendarRange, PartyPopper, Hourglass, X, CalendarPlus, ChevronDown,
  Youtube, Linkedin, Twitter, Send, Github, Globe, AtSign, Music2, Ghost, Pencil
} from 'lucide-react';
import { CustomDatePicker } from '../common/CustomDatePicker';
import { t } from '../../utils/translations';
import { SupabaseService } from '../../services/supabaseService';
import { supabase } from '../../lib/supabase';


// ---- Profile helpers: dates, service duration, BD bank holidays ----
const bnDigits = (v: string | number) => String(v).replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[Number(d)]);
const parseDay = (s?: string) => {
  if (!s) return null;
  const d = new Date(`${String(s).slice(0, 10)}T00:00:00`);
  return isNaN(d.getTime()) ? null : d;
};
const fmtDay = (s: string | undefined, isBn: boolean) => {
  const d = parseDay(s);
  if (!d) return isBn ? 'নির্ধারিত নয়' : 'Not Set';
  return d.toLocaleDateString(isBn ? 'bn-BD' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
};
const durationParts = (from?: string) => {
  const start = parseDay(from);
  if (!start) return null;
  const now = new Date(); now.setHours(0, 0, 0, 0);
  if (start > now) return null;
  let years = now.getFullYear() - start.getFullYear();
  let months = now.getMonth() - start.getMonth();
  let days = now.getDate() - start.getDate();
  if (days < 0) { months -= 1; days += new Date(now.getFullYear(), now.getMonth(), 0).getDate(); }
  if (months < 0) { years -= 1; months += 12; }
  return { years, months, days, totalDays: Math.floor((now.getTime() - start.getTime()) / 86400000) };
};
const durationText = (from: string | undefined, isBn: boolean) => {
  const d = durationParts(from);
  if (!d) return '';
  const n = (v: number) => (isBn ? bnDigits(v) : String(v));
  const parts: string[] = [];
  if (d.years) parts.push(isBn ? `${n(d.years)} বছর` : `${d.years} year${d.years > 1 ? 's' : ''}`);
  if (d.months) parts.push(isBn ? `${n(d.months)} মাস` : `${d.months} month${d.months > 1 ? 's' : ''}`);
  if (!parts.length || d.days) parts.push(isBn ? `${n(d.days)} দিন` : `${d.days} day${d.days === 1 ? '' : 's'}`);
  return parts.join(isBn ? ' ' : ', ');
};
const daysToBirthday = (birthday?: string) => {
  const b = parseDay(birthday);
  if (!b) return null;
  const now = new Date(); now.setHours(0, 0, 0, 0);
  let next = new Date(now.getFullYear(), b.getMonth(), b.getDate());
  if (next < now) next = new Date(now.getFullYear() + 1, b.getMonth(), b.getDate());
  return Math.round((next.getTime() - now.getTime()) / 86400000);
};

// ---- Social platforms (popular chooser) ----
type SocialLink = { id: string; platform: string; value: string };
const SOCIAL_PLATFORMS: { id: string; name: string; icon: any; bg: string; hintEn: string; hintBn: string; base?: string }[] = [
  { id: 'whatsapp', name: 'WhatsApp', icon: MessageCircle, bg: '#25D366', hintEn: 'WhatsApp number, e.g. 01XXXXXXXXX', hintBn: 'WhatsApp নম্বর, যেমন 01XXXXXXXXX' },
  { id: 'facebook', name: 'Facebook', icon: Facebook, bg: '#1877F2', hintEn: 'Profile link or username', hintBn: 'প্রোফাইল লিংক অথবা ব্যবহারকারীর নাম', base: 'https://facebook.com/' },
  { id: 'instagram', name: 'Instagram', icon: Instagram, bg: 'linear-gradient(45deg,#F58529,#DD2A7B,#8134AF)', hintEn: 'Username or profile link', hintBn: 'ব্যবহারকারীর নাম অথবা প্রোফাইল লিংক', base: 'https://instagram.com/' },
  { id: 'messenger', name: 'Messenger', icon: Send, bg: 'linear-gradient(45deg,#00B2FF,#006AFF)', hintEn: 'Messenger username or link', hintBn: 'Messenger ব্যবহারকারীর নাম অথবা লিংক', base: 'https://m.me/' },
  { id: 'telegram', name: 'Telegram', icon: Send, bg: '#229ED9', hintEn: 'Telegram username or link', hintBn: 'Telegram ব্যবহারকারীর নাম অথবা লিংক', base: 'https://t.me/' },
  { id: 'youtube', name: 'YouTube', icon: Youtube, bg: '#FF0000', hintEn: 'Channel link or @handle', hintBn: 'চ্যানেল লিংক অথবা @হ্যান্ডেল', base: 'https://youtube.com/' },
  { id: 'tiktok', name: 'TikTok', icon: Music2, bg: '#111111', hintEn: 'TikTok username or link', hintBn: 'TikTok ব্যবহারকারীর নাম অথবা লিংক', base: 'https://tiktok.com/@' },
  { id: 'x', name: 'X (Twitter)', icon: Twitter, bg: '#111111', hintEn: 'X username or link', hintBn: 'X ব্যবহারকারীর নাম অথবা লিংক', base: 'https://x.com/' },
  { id: 'threads', name: 'Threads', icon: AtSign, bg: '#111111', hintEn: 'Threads username or link', hintBn: 'Threads ব্যবহারকারীর নাম অথবা লিংক', base: 'https://threads.net/@' },
  { id: 'linkedin', name: 'LinkedIn', icon: Linkedin, bg: '#0A66C2', hintEn: 'LinkedIn profile link', hintBn: 'LinkedIn প্রোফাইল লিংক', base: 'https://linkedin.com/in/' },
  { id: 'snapchat', name: 'Snapchat', icon: Ghost, bg: '#E8C400', hintEn: 'Snapchat username', hintBn: 'Snapchat ব্যবহারকারীর নাম', base: 'https://snapchat.com/add/' },
  { id: 'imo', name: 'imo', icon: MessageCircle, bg: '#1B9CE4', hintEn: 'imo number', hintBn: 'imo নম্বর' },
  { id: 'viber', name: 'Viber', icon: Phone, bg: '#7360F2', hintEn: 'Viber number', hintBn: 'Viber নম্বর' },
  { id: 'discord', name: 'Discord', icon: MessageCircle, bg: '#5865F2', hintEn: 'Discord username or invite link', hintBn: 'Discord ব্যবহারকারীর নাম অথবা ইনভাইট লিংক' },
  { id: 'github', name: 'GitHub', icon: Github, bg: '#24292F', hintEn: 'GitHub username or link', hintBn: 'GitHub ব্যবহারকারীর নাম অথবা লিংক', base: 'https://github.com/' },
  { id: 'pinterest', name: 'Pinterest', icon: Globe, bg: '#E60023', hintEn: 'Pinterest username or link', hintBn: 'Pinterest ব্যবহারকারীর নাম অথবা লিংক', base: 'https://pinterest.com/' },
  { id: 'reddit', name: 'Reddit', icon: Globe, bg: '#FF4500', hintEn: 'Reddit username or link', hintBn: 'Reddit ব্যবহারকারীর নাম অথবা লিংক', base: 'https://reddit.com/user/' },
  { id: 'website', name: 'Website', icon: Globe, bg: '#0F766E', hintEn: 'Your website link', hintBn: 'আপনার ওয়েবসাইটের লিংক' },
  { id: 'email', name: 'Email', icon: Mail, bg: '#64748B', hintEn: 'Email address', hintBn: 'ইমেইল ঠিকানা' },
];
const socialPlatform = (id: string) => SOCIAL_PLATFORMS.find((x) => x.id === id) || SOCIAL_PLATFORMS[SOCIAL_PLATFORMS.length - 2];
const socialUrl = (link: SocialLink) => {
  const v = (link.value || '').trim();
  if (!v) return '';
  if (link.platform === 'whatsapp') { const d = v.replace(/[^0-9]/g, ''); return d ? `https://wa.me/${d.startsWith('0') ? '88' + d : d}` : ''; }
  if (link.platform === 'imo' || link.platform === 'viber' || link.platform === 'discord') return v.startsWith('http') ? v : '';
  if (link.platform === 'email') return v.includes('@') ? `mailto:${v}` : '';
  if (v.startsWith('http')) return v;
  const base = socialPlatform(link.platform).base;
  return base ? base + v.replace(/^@/, '') : `https://${v}`;
};

type Holiday = { from: string; to?: string; en: string; bn: string; noteEn?: string; noteBn?: string; weekend?: boolean };
// Bangladesh Bank scheduled-bank holidays 2027 (SDAD Circular 25, 29 Nov 2026; total 31 days).
// Moon-sighting dates may shift by a day. Other years: fixed-date holidays only (full list not announced yet).
const bankHolidays = (year: number): Holiday[] => {
  // Bangladesh Bank scheduled-bank holidays 2026 (DOS Circular Letter No-20, 16 Nov 2025; total 28 days).
  if (year === 2026) return [
    { from: '2026-02-04', en: 'Shab-e-Barat', bn: 'শব-ই-বরাত', noteEn: 'Moon sighting', noteBn: 'চাঁদ দেখার উপর নির্ভরশীল' },
    { from: '2026-02-21', en: 'Shahid Day & International Mother Language Day', bn: 'শহিদ দিবস ও আন্তর্জাতিক মাতৃভাষা দিবস' },
    { from: '2026-03-17', en: 'Shab-e-Qadr', bn: 'শব-ই-কদর', noteEn: 'Moon sighting', noteBn: 'চাঁদ দেখার উপর নির্ভরশীল' },
    { from: '2026-03-19', to: '2026-03-23', en: 'Eid-ul-Fitr & Jumat-ul-Wida', bn: 'ঈদুল ফিতর ও জুমাতুল বিদা', noteEn: 'Moon sighting', noteBn: 'চাঁদ দেখার উপর নির্ভরশীল' },
    { from: '2026-03-26', en: 'Independence & National Day', bn: 'স্বাধীনতা ও জাতীয় দিবস' },
    { from: '2026-04-13', en: 'Chaitra Sankranti', bn: 'চৈত্র সংক্রান্তি', noteEn: 'Hill districts only', noteBn: 'শুধু পার্বত্য জেলায়' },
    { from: '2026-04-14', en: 'Bengali New Year (Pahela Baishakh)', bn: 'পহেলা বৈশাখ' },
    { from: '2026-05-01', en: 'May Day & Buddha Purnima', bn: 'মে দিবস ও বুদ্ধ পূর্ণিমা', noteEn: 'Moon sighting', noteBn: 'চাঁদ দেখার উপর নির্ভরশীল' },
    { from: '2026-05-26', to: '2026-05-31', en: 'Eid-ul-Azha', bn: 'ঈদুল আজহা', noteEn: 'Moon sighting', noteBn: 'চাঁদ দেখার উপর নির্ভরশীল' },
    { from: '2026-06-26', en: 'Ashura', bn: 'আশুরা', noteEn: 'Moon sighting', noteBn: 'চাঁদ দেখার উপর নির্ভরশীল' },
    { from: '2026-07-01', en: 'Bank Holiday', bn: 'ব্যাংক হলিডে' },
    { from: '2026-08-05', en: 'July Mass Uprising Day', bn: 'জুলাই গণঅভ্যুত্থান দিবস' },
    { from: '2026-08-26', en: 'Eid-e-Milad-un-Nabi (S)', bn: 'ঈদে মিলাদুন্নবী (সা.)', noteEn: 'Moon sighting', noteBn: 'চাঁদ দেখার উপর নির্ভরশীল' },
    { from: '2026-09-04', en: 'Janmashtami', bn: 'জন্মাষ্টমী' },
    { from: '2026-10-20', to: '2026-10-21', en: 'Durga Puja (Nabami & Bijoya Dashami)', bn: 'দুর্গাপূজা (নবমী ও বিজয়া দশমী)' },
    { from: '2026-12-16', en: 'Victory Day', bn: 'বিজয় দিবস' },
    { from: '2026-12-25', en: 'Christmas Day', bn: 'বড়দিন' },
    { from: '2026-12-31', en: 'Bank Holiday', bn: 'ব্যাংক হলিডে' },
  ];
  if (year === 2027) return [
    { from: '2027-01-24', en: 'Shab-e-Barat', bn: 'শব-ই-বরাত', noteEn: 'Moon sighting', noteBn: 'চাঁদ দেখার উপর নির্ভরশীল' },
    { from: '2027-02-21', en: 'Shahid Day & International Mother Language Day', bn: 'শহিদ দিবস ও আন্তর্জাতিক মাতৃভাষা দিবস' },
    { from: '2027-03-05', en: 'Jumat-ul-Wida', bn: 'জুমাতুল বিদা' },
    { from: '2027-03-07', en: 'Shab-e-Qadr', bn: 'শব-ই-কদর', noteEn: 'Moon sighting', noteBn: 'চাঁদ দেখার উপর নির্ভরশীল' },
    { from: '2027-03-08', to: '2027-03-12', en: 'Eid-ul-Fitr', bn: 'ঈদুল ফিতর', noteEn: 'Moon sighting', noteBn: 'চাঁদ দেখার উপর নির্ভরশীল' },
    { from: '2027-03-26', en: 'Independence & National Day', bn: 'স্বাধীনতা ও জাতীয় দিবস' },
    { from: '2027-04-13', en: 'Chaitra Sankranti', bn: 'চৈত্র সংক্রান্তি', noteEn: 'Hill districts only', noteBn: 'শুধু পার্বত্য জেলায়' },
    { from: '2027-04-14', en: 'Bengali New Year (Pahela Baishakh)', bn: 'পহেলা বৈশাখ' },
    { from: '2027-05-01', en: 'May Day', bn: 'মে দিবস' },
    { from: '2027-05-15', to: '2027-05-20', en: 'Eid-ul-Azha', bn: 'ঈদুল আজহা', noteEn: 'Moon sighting', noteBn: 'চাঁদ দেখার উপর নির্ভরশীল' },
    { from: '2027-05-20', en: 'Buddha Purnima', bn: 'বুদ্ধ পূর্ণিমা', noteEn: 'Moon sighting', noteBn: 'চাঁদ দেখার উপর নির্ভরশীল' },
    { from: '2027-06-16', en: 'Ashura', bn: 'আশুরা', noteEn: 'Moon sighting', noteBn: 'চাঁদ দেখার উপর নির্ভরশীল' },
    { from: '2027-07-01', en: 'Bank Holiday', bn: 'ব্যাংক হলিডে' },
    { from: '2027-08-05', en: 'July Mass Uprising Day', bn: 'জুলাই গণঅভ্যুত্থান দিবস' },
    { from: '2027-08-15', en: 'Eid-e-Milad-un-Nabi (S)', bn: 'ঈদে মিলাদুন্নবী (সা.)', noteEn: 'Moon sighting', noteBn: 'চাঁদ দেখার উপর নির্ভরশীল' },
    { from: '2027-08-25', en: 'Janmashtami', bn: 'জন্মাষ্টমী' },
    { from: '2027-10-09', to: '2027-10-10', en: 'Durga Puja (Nabami & Bijoya Dashami)', bn: 'দুর্গাপূজা (নবমী ও বিজয়া দশমী)' },
    { from: '2027-11-07', en: 'National Revolution & Solidarity Day', bn: 'জাতীয় বিপ্লব ও সংহতি দিবস' },
    { from: '2027-12-16', en: 'Victory Day', bn: 'বিজয় দিবস' },
    { from: '2027-12-25', en: 'Christmas Day', bn: 'বড়দিন' },
    { from: '2027-12-31', en: 'Bank Holiday', bn: 'ব্যাংক হলিডে' },
  ];
  // 2028-2031: official list not announced yet - fixed-date holidays are certain,
  // Islamic (moon-sighting) and Hindu festival dates are estimated and may shift.
  if (year >= 2028 && year <= 2031) {
    const moon = { noteEn: 'Estimated - Moon sighting', noteBn: 'আনুমানিক - চাঁদ দেখার উপর নির্ভরশীল' };
    const est = { noteEn: 'Estimated', noteBn: 'আনুমানিক' };
    const fixedH: Holiday[] = [
      { from: `${year}-02-21`, en: 'Shahid Day & International Mother Language Day', bn: 'শহিদ দিবস ও আন্তর্জাতিক মাতৃভাষা দিবস' },
      { from: `${year}-03-26`, en: 'Independence & National Day', bn: 'স্বাধীনতা ও জাতীয় দিবস' },
      { from: `${year}-04-13`, en: 'Chaitra Sankranti', bn: 'চৈত্র সংক্রান্তি', noteEn: 'Hill districts only', noteBn: 'শুধু পার্বত্য জেলায়' },
      { from: `${year}-04-14`, en: 'Bengali New Year (Pahela Baishakh)', bn: 'পহেলা বৈশাখ' },
      { from: `${year}-05-01`, en: 'May Day', bn: 'মে দিবস' },
      { from: `${year}-07-01`, en: 'Bank Holiday', bn: 'ব্যাংক হলিডে' },
      { from: `${year}-08-05`, en: 'July Mass Uprising Day', bn: 'জুলাই গণঅভ্যুত্থান দিবস' },
      { from: `${year}-11-07`, en: 'National Revolution & Solidarity Day', bn: 'জাতীয় বিপ্লব ও সংহতি দিবস' },
      { from: `${year}-12-16`, en: 'Victory Day', bn: 'বিজয় দিবস' },
      { from: `${year}-12-25`, en: 'Christmas Day', bn: 'বড়দিন' },
      { from: `${year}-12-31`, en: 'Bank Holiday', bn: 'ব্যাংক হলিডে' },
    ];
    const variable: Record<number, Holiday[]> = {
      2028: [
        { from: '2028-01-13', en: 'Shab-e-Barat', bn: 'শব-ই-বরাত', ...moon },
        { from: '2028-02-24', en: 'Shab-e-Qadr', bn: 'শব-ই-কদর', ...moon },
        { from: '2028-02-25', to: '2028-03-01', en: 'Eid-ul-Fitr & Jumat-ul-Wida', bn: 'ঈদুল ফিতর ও জুমাতুল বিদা', ...moon },
        { from: '2028-05-04', to: '2028-05-09', en: 'Eid-ul-Azha', bn: 'ঈদুল আজহা', ...moon },
        { from: '2028-05-08', en: 'Buddha Purnima', bn: 'বুদ্ধ পূর্ণিমা', ...est },
        { from: '2028-06-04', en: 'Ashura', bn: 'আশুরা', ...moon },
        { from: '2028-08-04', en: 'Eid-e-Milad-un-Nabi (S)', bn: 'ঈদে মিলাদুন্নবী (সা.)', ...moon },
        { from: '2028-08-13', en: 'Janmashtami', bn: 'জন্মাষ্টমী', ...est },
        { from: '2028-09-26', to: '2028-09-27', en: 'Durga Puja (Nabami & Bijoya Dashami)', bn: 'দুর্গাপূজা (নবমী ও বিজয়া দশমী)', ...est },
      ],
      2029: [
        { from: '2029-01-01', en: 'Shab-e-Barat', bn: 'শব-ই-বরাত', ...moon },
        { from: '2029-02-09', en: 'Jumat-ul-Wida', bn: 'জুমাতুল বিদা', ...moon },
        { from: '2029-02-12', en: 'Shab-e-Qadr', bn: 'শব-ই-কদর', ...moon },
        { from: '2029-02-13', to: '2029-02-17', en: 'Eid-ul-Fitr', bn: 'ঈদুল ফিতর', ...moon },
        { from: '2029-04-23', to: '2029-04-28', en: 'Eid-ul-Azha', bn: 'ঈদুল আজহা', ...moon },
        { from: '2029-04-28', en: 'Buddha Purnima', bn: 'বুদ্ধ পূর্ণিমা', ...est },
        { from: '2029-05-24', en: 'Ashura', bn: 'আশুরা', ...moon },
        { from: '2029-07-24', en: 'Eid-e-Milad-un-Nabi (S)', bn: 'ঈদে মিলাদুন্নবী (সা.)', ...moon },
        { from: '2029-09-01', en: 'Janmashtami', bn: 'জন্মাষ্টমী', ...est },
        { from: '2029-10-15', to: '2029-10-16', en: 'Durga Puja (Nabami & Bijoya Dashami)', bn: 'দুর্গাপূজা (নবমী ও বিজয়া দশমী)', ...est },
        { from: '2029-12-21', en: 'Shab-e-Barat', bn: 'শব-ই-বরাত', ...moon },
      ],
      2030: [
        { from: '2030-02-01', en: 'Jumat-ul-Wida', bn: 'জুমাতুল বিদা', ...moon },
        { from: '2030-02-02', en: 'Shab-e-Qadr', bn: 'শব-ই-কদর', ...moon },
        { from: '2030-02-03', to: '2030-02-07', en: 'Eid-ul-Fitr', bn: 'ঈদুল ফিতর', ...moon },
        { from: '2030-04-12', to: '2030-04-17', en: 'Eid-ul-Azha', bn: 'ঈদুল আজহা', ...moon },
        { from: '2030-04-16', en: 'Buddha Purnima', bn: 'বুদ্ধ পূর্ণিমা', ...est },
        { from: '2030-05-13', en: 'Ashura', bn: 'আশুরা', ...moon },
        { from: '2030-07-13', en: 'Eid-e-Milad-un-Nabi (S)', bn: 'ঈদে মিলাদুন্নবী (সা.)', ...moon },
        { from: '2030-08-21', en: 'Janmashtami', bn: 'জন্মাষ্টমী', ...est },
        { from: '2030-10-04', to: '2030-10-05', en: 'Durga Puja (Nabami & Bijoya Dashami)', bn: 'দুর্গাপূজা (নবমী ও বিজয়া দশমী)', ...est },
        { from: '2030-12-10', en: 'Shab-e-Barat', bn: 'শব-ই-বরাত', ...moon },
      ],
      2031: [
        { from: '2031-01-22', en: 'Shab-e-Qadr', bn: 'শব-ই-কদর', ...moon },
        { from: '2031-01-23', to: '2031-01-27', en: 'Eid-ul-Fitr & Jumat-ul-Wida', bn: 'ঈদুল ফিতর ও জুমাতুল বিদা', ...moon },
        { from: '2031-04-01', to: '2031-04-06', en: 'Eid-ul-Azha', bn: 'ঈদুল আজহা', ...moon },
        { from: '2031-05-03', en: 'Ashura', bn: 'আশুরা', ...moon },
        { from: '2031-05-05', en: 'Buddha Purnima', bn: 'বুদ্ধ পূর্ণিমা', ...est },
        { from: '2031-07-02', en: 'Eid-e-Milad-un-Nabi (S)', bn: 'ঈদে মিলাদুন্নবী (সা.)', ...moon },
        { from: '2031-08-10', en: 'Janmashtami', bn: 'জন্মাষ্টমী', ...est },
        { from: '2031-09-23', to: '2031-09-24', en: 'Durga Puja (Nabami & Bijoya Dashami)', bn: 'দুর্গাপূজা (নবমী ও বিজয়া দশমী)', ...est },
        { from: '2031-11-29', en: 'Shab-e-Barat', bn: 'শব-ই-বরাত', ...moon },
      ],
    };
    return [...fixedH, ...(variable[year] || [])].sort((a, b) => a.from.localeCompare(b.from));
  }
  const fixed: [string, string, string][] = [
    ['02-21', 'Shahid Day & International Mother Language Day', 'শহিদ দিবস ও আন্তর্জাতিক মাতৃভাষা দিবস'],
    ['03-26', 'Independence & National Day', 'স্বাধীনতা ও জাতীয় দিবস'],
    ['04-14', 'Bengali New Year (Pahela Baishakh)', 'পহেলা বৈশাখ'],
    ['05-01', 'May Day', 'মে দিবস'],
    ['07-01', 'Bank Holiday', 'ব্যাংক হলিডে'],
    ['08-05', 'July Mass Uprising Day', 'জুলাই গণঅভ্যুত্থান দিবস'],
    ['11-07', 'National Revolution & Solidarity Day', 'জাতীয় বিপ্লব ও সংহতি দিবস'],
    ['12-16', 'Victory Day', 'বিজয় দিবস'],
    ['12-25', 'Christmas Day', 'বড়দিন'],
    ['12-31', 'Bank Holiday', 'ব্যাংক হলিডে'],
  ];
  return fixed.map(([md, en, bn]) => ({ from: `${year}-${md}`, en, bn }));
};
const holidayDays = (h: Holiday) => {
  const a = parseDay(h.from); const b = parseDay(h.to || h.from);
  if (!a || !b) return 1;
  return Math.round((b.getTime() - a.getTime()) / 86400000) + 1;
};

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
    whatsapp: currentUser?.whatsapp || currentUser?.phone || '',
    birthday: currentUser?.birthday || '',
    joiningDate: currentUser?.joiningDate || ''
  });
  const [personalLeaves, setPersonalLeaves] = useState<{ id: string; date: string; reason?: string }[]>(currentUser?.personalLeaves || []);
  // Extra leaves live in their own database table (extra_leaves) so they
  // are saved permanently and never lost on refresh. Any leaves still
  // only in the old profile JSON are merged in and copied to the table.
  useEffect(() => {
    if (!currentUser?.id || !supabase) return;
    let cancelled = false;
    (async () => {
      const { data, error } = await supabase
        .from('extra_leaves')
        .select('id, leave_date, reason')
        .eq('user_id', currentUser.id)
        .order('leave_date', { ascending: false });
      if (cancelled || error || !data) return;
      const fromTable = data.map((r: any) => ({ id: r.id, date: String(r.leave_date).slice(0, 10), reason: r.reason || undefined }));
      const tableDates = new Set(fromTable.map((l) => l.date));
      const onlyInProfile = (currentUser.personalLeaves || []).filter((l) => l?.date && !tableDates.has(l.date));
      if (onlyInProfile.length) {
        await supabase.from('extra_leaves').upsert(
          onlyInProfile.map((l) => ({ id: l.id || `leave-${currentUser.id}-${l.date}`, user_id: currentUser.id, outlet_id: currentUser.outletId || null, leave_date: l.date, reason: l.reason || null })),
          { onConflict: 'user_id,leave_date', ignoreDuplicates: true }
        );
      }
      if (!cancelled) {
        setPersonalLeaves([...fromTable, ...onlyInProfile].sort((a, b) => b.date.localeCompare(a.date)));
      }
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser?.id]);
  const [socialLinks, setSocialLinks] = useState<SocialLink[]>(() => {
    const saved = (currentUser?.socialLinks || []).filter((l) => l && l.platform && l.value);
    if (saved.length) return saved;
    const legacy: SocialLink[] = [];
    if (currentUser?.whatsapp) legacy.push({ id: 'legacy-whatsapp', platform: 'whatsapp', value: currentUser.whatsapp });
    if (currentUser?.facebook) legacy.push({ id: 'legacy-facebook', platform: 'facebook', value: currentUser.facebook });
    if (currentUser?.instagram) legacy.push({ id: 'legacy-instagram', platform: 'instagram', value: currentUser.instagram });
    return legacy;
  });
  const [showSocialChooser, setShowSocialChooser] = useState(false);
  const [socialDraft, setSocialDraft] = useState<{ id?: string; platform: string; value: string } | null>(null);
  const [savingSocial, setSavingSocial] = useState(false);
  const persistSocial = async (next: SocialLink[], toastEn: string, toastBn: string) => {
    if (!supabase || savingSocial) return false;
    setSavingSocial(true);
    const legacy = {
      whatsapp: next.find((l) => l.platform === 'whatsapp')?.value || '',
      facebook: next.find((l) => l.platform === 'facebook')?.value || '',
      instagram: next.find((l) => l.platform === 'instagram')?.value || '',
    };
    const { error } = await supabase.from('user_profiles')
      .update({ social_links: next, ...legacy }).eq('id', currentUser!.id);
    setSavingSocial(false);
    if (error) {
      showToast({ message: isBn ? 'সেভ করা যায়নি, আবার চেষ্টা করুন' : 'Could not save, please try again', type: 'error' });
      return false;
    }
    setSocialLinks(next);
    setFormData((prev) => ({ ...prev, ...legacy }));
    updateCurrentUserProfile({ socialLinks: next, ...legacy }, { toastMessage: isBn ? toastBn : toastEn });
    return true;
  };
  const saveSocialDraft = async () => {
    if (!socialDraft || !socialDraft.value.trim()) {
      showToast({ message: isBn ? 'লিংক / ব্যবহারকারীর নাম দিন' : 'Enter the link / username', type: 'error' });
      return;
    }
    const value = socialDraft.value.trim();
    const next = socialDraft.id
      ? socialLinks.map((l) => (l.id === socialDraft.id ? { ...l, value } : l))
      : [...socialLinks, { id: `social-${socialDraft.platform}-${Date.now()}`, platform: socialDraft.platform, value }];
    if (await persistSocial(next, socialDraft.id ? 'Social link updated' : 'Social link added', socialDraft.id ? 'সোশ্যাল লিংক আপডেট হয়েছে' : 'সোশ্যাল লিংক যোগ হয়েছে')) {
      setSocialDraft(null); setShowSocialChooser(false);
    }
  };
  const deleteSocial = async (link: SocialLink) => {
    if (await persistSocial(socialLinks.filter((l) => l.id !== link.id), 'Social link deleted', 'সোশ্যাল লিংক মুছে গেছে')) {
      if (socialDraft?.id === link.id) setSocialDraft(null);
    }
  };
  const [newLeaveDate, setNewLeaveDate] = useState(new Date().toISOString().slice(0, 10));
  const [newLeaveReason, setNewLeaveReason] = useState('');
  const [showLeavePopup, setShowLeavePopup] = useState(false);
  const [closingLeavePopup, setClosingLeavePopup] = useState(false);
  const [holidayMonth, setHolidayMonth] = useState(0); // 0 = all months
  const [holidayYear, setHolidayYear] = useState(() => new Date().getFullYear());
  const [openHolidayDropdown, setOpenHolidayDropdown] = useState<'month' | 'year' | null>(null);
  const [deletingLeaveId, setDeletingLeaveId] = useState<string | null>(null);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);

  if (!currentUser) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateCurrentUserProfile({ ...formData, socialLinks,
      whatsapp: socialLinks.find((l) => l.platform === 'whatsapp')?.value || formData.whatsapp,
      facebook: socialLinks.find((l) => l.platform === 'facebook')?.value || formData.facebook,
      instagram: socialLinks.find((l) => l.platform === 'instagram')?.value || formData.instagram });
  };

  // Personal & Official section: save only that one field, then lock it again.
  const saveSingleField = (field: 'fullName' | 'phone' | 'emergencyContact' | 'bloodGroup' | 'yearsOfService' | 'birthday' | 'joiningDate') => {
    const value = formData[field];
    if ((field === 'fullName' || field === 'phone') && !String(value).trim()) {
      showToast({ message: isBn ? 'এই ঘরটি খালি রাখা যাবে না' : 'This field cannot be empty', type: 'error' });
      return;
    }
    if ((field === 'birthday' || field === 'joiningDate') && value) {
      const d = parseDay(String(value));
      if (!d || d > new Date()) {
        showToast({ message: isBn ? 'সঠিক তারিখ দিন (ভবিষ্যতের তারিখ হবে না)' : 'Enter a valid date (not in the future)', type: 'error' });
        return;
      }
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

  const completionFields = [formData.fullName, formData.phone, formData.avatarUrl, formData.bio, formData.designation, formData.bloodGroup, formData.emergencyContact, formData.whatsapp, formData.facebook, currentUser.email, formData.birthday, formData.joiningDate];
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
        <button type="button" onClick={() => saveSingleField(field as 'fullName' | 'phone' | 'emergencyContact' | 'bloodGroup' | 'yearsOfService' | 'birthday' | 'joiningDate')}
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
    { icon: CalendarDays, label: isBn ? 'চাকরির বয়স' : 'Service Duration', value: durationText(formData.joiningDate, isBn) || String(formData.yearsOfService ?? notSet), color: 'from-amber-500 to-orange-500' },
    { icon: Droplets, label: isBn ? 'রক্তের গ্রুপ' : 'Blood Group', value: formData.bloodGroup || notSet, color: 'from-rose-500 to-pink-500' },
    { icon: ShieldCheck, label: isBn ? 'অবস্থা' : 'Status', value: isBn ? 'সক্রিয় দায়িত্বে' : 'Active On-Duty', color: 'from-emerald-600 to-green-500' },
  ];

  // ---- Leave info (real BD bank-holiday calendar + own extra leaves) ----
  const thisYear = new Date().getFullYear();
  const holidays = bankHolidays(thisYear);
  const todayStart = new Date(); todayStart.setHours(0, 0, 0, 0);
  const nextHoliday = holidays.find((h) => { const b = parseDay(h.to || h.from); return b && b >= todayStart; });
  const weekendDays = (() => { let c = 0; const d = new Date(thisYear, 0, 1); while (d.getFullYear() === thisYear) { if (d.getDay() === 5 || d.getDay() === 6) c++; d.setDate(d.getDate() + 1); } return c; })();
  const num = (v: number) => (isBn ? bnDigits(v) : String(v));
  // Holiday list month/year selector; the 4 stat boxes follow this selection.
  const holidayYearOptions = [2026, 2027, 2028, 2029, 2030, 2031];
  const monthName = (m: number) => new Date(holidayYear, m - 1, 1).toLocaleDateString(isBn ? 'bn-BD' : 'en-GB', { month: 'long' });
  // Every Friday & Saturday is a bank holiday in Bangladesh - list and count them too.
  // Days already covered by an official holiday are not duplicated.
  const officialHolidays = bankHolidays(holidayYear);
  const weekendHolidays: Holiday[] = (() => {
    const list: Holiday[] = [];
    const d = new Date(holidayYear, 0, 1);
    while (d.getFullYear() === holidayYear) {
      if (d.getDay() === 5 || d.getDay() === 6) {
        const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        const covered = officialHolidays.some((h) => iso >= h.from && iso <= (h.to || h.from));
        if (!covered) {
          list.push(d.getDay() === 5
            ? { from: iso, en: 'Friday - Weekly Bank Holiday', bn: 'শুক্রবার - সাপ্তাহিক ব্যাংক ছুটি', weekend: true }
            : { from: iso, en: 'Saturday - Weekly Bank Holiday', bn: 'শনিবার - সাপ্তাহিক ব্যাংক ছুটি', weekend: true });
        }
      }
      d.setDate(d.getDate() + 1);
    }
    return list;
  })();
  const filteredHolidays = [...officialHolidays, ...weekendHolidays].sort((a, b) => a.from.localeCompare(b.from)).filter((h) => {
    if (!holidayMonth) return true;
    const a = parseDay(h.from); const b = parseDay(h.to || h.from);
    if (!a || !b) return false;
    const monthStart = new Date(holidayYear, holidayMonth - 1, 1);
    const monthEnd = new Date(holidayYear, holidayMonth, 0);
    return a <= monthEnd && b >= monthStart;
  });
  // Own extra leaves inside the selected month/year add to the official count
  // (a date already covered by an official/weekend holiday is not double-counted).
  const extraLeavesInSelection = personalLeaves.filter((l) => {
    const d = parseDay(l.date);
    if (!d || d.getFullYear() !== holidayYear) return false;
    if (holidayMonth && d.getMonth() + 1 !== holidayMonth) return false;
    return !filteredHolidays.some((h) => l.date >= h.from && l.date <= (h.to || h.from));
  });
  const filteredHolidayDays = filteredHolidays.reduce((sum, h) => {
    if (!holidayMonth) return sum + holidayDays(h);
    const a = parseDay(h.from); const b = parseDay(h.to || h.from);
    if (!a || !b) return sum;
    const start = a > new Date(holidayYear, holidayMonth - 1, 1) ? a : new Date(holidayYear, holidayMonth - 1, 1);
    const end = b < new Date(holidayYear, holidayMonth, 0) ? b : new Date(holidayYear, holidayMonth, 0);
    return sum + Math.max(0, Math.round((end.getTime() - start.getTime()) / 86400000) + 1);
  }, 0);
  // 4 stat boxes, calculated for the selected month/year (all months = whole
  // selected year): official holidays + every Fri/Sat + own extra leaves,
  // each calendar date counted once. A day counts as passed only once it is
  // over (before today); today and future days count as remaining, so
  // total = passed + remaining always.
  const selectionHolidayDates = (() => {
    const dates = new Set<string>();
    const scopeStart = holidayMonth ? new Date(holidayYear, holidayMonth - 1, 1) : new Date(holidayYear, 0, 1);
    const scopeEnd = holidayMonth ? new Date(holidayYear, holidayMonth, 0) : new Date(holidayYear, 11, 31);
    filteredHolidays.forEach((h) => {
      const a = parseDay(h.from); const b = parseDay(h.to || h.from);
      if (!a || !b) return;
      const d = new Date(Math.max(a.getTime(), scopeStart.getTime()));
      const end = new Date(Math.min(b.getTime(), scopeEnd.getTime()));
      while (d <= end) {
        dates.add(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`);
        d.setDate(d.getDate() + 1);
      }
    });
    extraLeavesInSelection.forEach((l) => dates.add(l.date));
    return dates;
  })();
  const statTotalDays = selectionHolidayDates.size;
  const statPassedDays = [...selectionHolidayDates].filter((iso) => { const d = parseDay(iso); return d && d < todayStart; }).length;
  const statRemainingDays = statTotalDays - statPassedDays;
  // My extra leaves in the selection (all of them, even on a Fri/Sat/official
  // day - those are only excluded from the total above to avoid double count).
  const statExtraLeaves = personalLeaves.filter((l) => {
    const d = parseDay(l.date);
    return d && d.getFullYear() === holidayYear && (!holidayMonth || d.getMonth() + 1 === holidayMonth);
  }).length;
  const selectionLabel = holidayMonth ? `${monthName(holidayMonth)} ${num(holidayYear)}` : num(holidayYear);
  // When a specific month is selected, the Next Holiday bar follows that month:
  // its next upcoming holiday (Fri/Sat + official), or its first holiday if all passed.
  const selectedMonthNextHoliday = holidayMonth
    ? (filteredHolidays.find((h) => { const b = parseDay(h.to || h.from); return b && b >= todayStart; }) || filteredHolidays[0])
    : undefined;
  const barHoliday = holidayMonth ? selectedMonthNextHoliday : nextHoliday;
  const barHolidayStart = barHoliday ? parseDay(barHoliday.from) : null;
  const barHolidayEnd = barHoliday ? parseDay(barHoliday.to || barHoliday.from) : null;
  const barHolidayOngoing = !!(barHolidayStart && barHolidayEnd && barHolidayStart <= todayStart && barHolidayEnd >= todayStart);
  const barHolidayIn = barHolidayStart
    ? (barHolidayOngoing ? 0 : Math.round((barHolidayStart.getTime() - todayStart.getTime()) / 86400000))
    : null;

  const addLeave = async () => {
    if (!parseDay(newLeaveDate)) {
      showToast({ message: isBn ? 'ছুটির তারিখ বেছে নিন' : 'Pick a leave date', type: 'error' });
      return;
    }
    if (personalLeaves.some((l) => l.date === newLeaveDate)) {
      showToast({ message: isBn ? 'এই তারিখের ছুটি আগেই যোগ করা আছে' : 'Leave for this date is already added', type: 'error' });
      return;
    }
    const leave = { id: `leave-${Date.now()}`, date: newLeaveDate, reason: newLeaveReason.trim() || undefined };
    // Save to the extra_leaves table first; only show it once the
    // database has accepted it, so a saved leave is never lost.
    if (supabase) {
      const { error } = await supabase.from('extra_leaves').insert({
        id: leave.id, user_id: currentUser.id, outlet_id: currentUser.outletId || null,
        leave_date: leave.date, reason: leave.reason || null,
      });
      if (error) {
        showToast({ message: isBn ? 'ছুটি সেভ করা যায়নি, আবার চেষ্টা করুন' : 'Could not save the leave, please try again', type: 'error' });
        return;
      }
    }
    setPersonalLeaves([...personalLeaves, leave].sort((a, b) => b.date.localeCompare(a.date)));
    showToast({ message: isBn ? 'অতিরিক্ত ছুটি যোগ হয়েছে' : 'Extra leave added', type: 'success' });
    setNewLeaveReason('');
    closeLeavePopup();
  };
  const openLeavePopup = () => {
    setNewLeaveDate(new Date().toISOString().slice(0, 10));
    setNewLeaveReason('');
    setClosingLeavePopup(false);
    setShowLeavePopup(true);
  };
  const closeLeavePopup = () => {
    setClosingLeavePopup(true);
    window.setTimeout(() => { setShowLeavePopup(false); setClosingLeavePopup(false); }, 210);
  };
  const removeLeave = (id: string) => {
    if (deletingLeaveId) return;
    const finish = async () => {
      if (supabase) {
        const { error } = await supabase.from('extra_leaves').delete().eq('id', id).eq('user_id', currentUser.id);
        if (error) {
          setDeletingLeaveId(null);
          showToast({ message: isBn ? 'ছুটি মুছা যায়নি, আবার চেষ্টা করুন' : 'Could not delete the leave, please try again', type: 'error' });
          return;
        }
      }
      setDeletingLeaveId(null);
      setPersonalLeaves(personalLeaves.filter((l) => l.id !== id));
      showToast({ message: isBn ? 'অতিরিক্ত ছুটি মুছে ফেলা হয়েছে' : 'Extra leave deleted', type: 'success' });
    };
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { finish(); return; }
    setDeletingLeaveId(id);
    window.setTimeout(finish, 1250);
  };

  // ---- Profile ID card download (PNG image / PDF) ----
  const drawIdCard = async (): Promise<HTMLCanvasElement> => {
    const W = 1050, H = 660;
    const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H;
    const ctx = canvas.getContext('2d')!;
    const grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, '#0E4A45'); grad.addColorStop(0.5, '#0B6B5E'); grad.addColorStop(1, '#0F766E');
    ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.beginPath(); ctx.arc(W - 60, -40, 260, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(W - 260, H + 60, 220, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 3;
    ctx.strokeRect(24, 24, W - 48, H - 48);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 34px Manrope, Arial, sans-serif';
    ctx.fillText('BRAC Bank — Agent Banking', 60, 92);
    ctx.font = '600 24px Manrope, Arial, sans-serif'; ctx.fillStyle = '#BFE8DD';
    ctx.fillText(isBn ? 'আউটলেট কর্মী পরিচয় কার্ড' : 'Outlet Employee ID Card', 60, 130);
    // photo
    const cx = 190, cy = 330, r = 118;
    ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.clip();
    ctx.fillStyle = '#0B3B39'; ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    let drewPhoto = false;
    if (formData.avatarUrl) {
      try {
        const img = new Image(); img.crossOrigin = 'anonymous';
        await new Promise<void>((resolve, reject) => { img.onload = () => resolve(); img.onerror = () => reject(new Error('img')); img.src = formData.avatarUrl; });
        const scale = Math.max((r * 2) / img.width, (r * 2) / img.height);
        ctx.drawImage(img, cx - (img.width * scale) / 2, cy - (img.height * scale) / 2, img.width * scale, img.height * scale);
        drewPhoto = true;
      } catch { drewPhoto = false; }
    }
    if (!drewPhoto) {
      ctx.fillStyle = '#FFFFFF'; ctx.font = '800 92px Manrope, Arial, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText((formData.fullName || 'A').trim().charAt(0).toUpperCase(), cx, cy + 34); ctx.textAlign = 'left';
    }
    ctx.restore();
    ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
    // details
    const x = 370; let y = 252;
    ctx.fillStyle = '#FFFFFF'; ctx.font = '800 46px Manrope, Arial, sans-serif';
    ctx.fillText(formData.fullName || '', x, y); y += 46;
    ctx.font = '600 28px Manrope, Arial, sans-serif'; ctx.fillStyle = '#D7F2EA';
    ctx.fillText(formData.designation || 'Assistant Field Officer (AFO)', x, y); y += 62;
    const rows: [string, string][] = [
      [isBn ? 'কর্মী আইডি' : 'Employee ID', currentUser.employeeId || '-'],
      [isBn ? 'আউটলেট' : 'Outlet', `${currentUser.outletName}${currentUser.outletCode ? ` (${currentUser.outletCode})` : ''}`],
      [isBn ? 'মোবাইল' : 'Mobile', formData.phone || '-'],
      [isBn ? 'রক্তের গ্রুপ' : 'Blood Group', formData.bloodGroup || '-'],
      ...(formData.joiningDate ? [[isBn ? 'যোগদান' : 'Joined', fmtDay(formData.joiningDate, isBn)] as [string, string]] : []),
    ];
    rows.forEach(([k, v]) => {
      ctx.font = '700 24px Manrope, Arial, sans-serif'; ctx.fillStyle = '#9AD8C8';
      ctx.fillText(k, x, y);
      ctx.font = '700 27px Manrope, Arial, sans-serif'; ctx.fillStyle = '#FFFFFF';
      ctx.fillText(v, x + 210, y); y += 50;
    });
    ctx.font = '600 22px Manrope, Arial, sans-serif'; ctx.fillStyle = '#BFE8DD';
    ctx.fillText('Outlet Workflow • BRAC Bank Agent Banking', 60, H - 56);
    return canvas;
  };
  const downloadIdPng = async () => {
    const canvas = await drawIdCard();
    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = `profile-card-${currentUser.employeeId || 'id'}.png`;
    a.click();
    showToast({ message: isBn ? 'প্রোফাইল কার্ড ডাউনলোড হয়েছে' : 'Profile card downloaded', type: 'success' });
  };
  const downloadIdPdf = async () => {
    const canvas = await drawIdCard();
    const jpegB64 = canvas.toDataURL('image/jpeg', 0.92).split(',')[1];
    const jpeg = atob(jpegB64);
    const pageW = 595, pageH = 374; // A5-ish landscape points, card ratio 1050x660
    const objects: string[] = [];
    objects[1] = '<< /Type /Catalog /Pages 2 0 R >>';
    objects[2] = '<< /Type /Pages /Kids [3 0 R] /Count 1 >>';
    objects[3] = `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW} ${pageH}] /Resources << /XObject << /Im1 4 0 R >> >> /Contents 5 0 R >>`;
    objects[4] = `<< /Type /XObject /Subtype /Image /Width ${canvas.width} /Height ${canvas.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n${jpeg}\nendstream`;
    const content = `q ${pageW} 0 0 ${pageH} 0 0 cm /Im1 Do Q`;
    objects[5] = `<< /Length ${content.length} >>\nstream\n${content}\nendstream`;
    let pdf = '%PDF-1.4\n'; const offsets: number[] = [0];
    for (let i = 1; i <= 5; i++) { offsets[i] = pdf.length; pdf += `${i} 0 obj\n${objects[i]}\nendobj\n`; }
    const xref = pdf.length;
    pdf += `xref\n0 6\n0000000000 65535 f \n`;
    for (let i = 1; i <= 5; i++) pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
    pdf += `trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
    const bytes = new Uint8Array(pdf.length);
    for (let i = 0; i < pdf.length; i++) bytes[i] = pdf.charCodeAt(i) & 0xff;
    const url = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
    const a = document.createElement('a');
    a.href = url; a.download = `profile-card-${currentUser.employeeId || 'id'}.pdf`; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    showToast({ message: isBn ? 'প্রোফাইল কার্ড PDF ডাউনলোড হয়েছে' : 'Profile card PDF downloaded', type: 'success' });
  };

  const birthdayIn = daysToBirthday(formData.birthday);
  const serviceText = durationText(formData.joiningDate, isBn);


  return (
    <div className="max-w-5xl mx-auto space-y-5 pb-4">
      <input type="file" ref={fileInputRef} onChange={onFileInputChange} accept="image/*" className="hidden" />

      {/* Hero */}
      <div data-font-area="profile-hero" className="wooden-hero-surface relative overflow-hidden rounded-[30px] text-white shadow-lg" style={{ background: 'linear-gradient(120deg,#0E4A45 0%,#0B5E52 45%,#0B6B5E 75%,#0F766E 100%)' }}>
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
                {socialLinks.map((link) => {
                  const pf = socialPlatform(link.platform); const Icon = pf.icon; const url = socialUrl(link);
                  const cls = "flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold text-white shadow hover:brightness-110 hover:-translate-y-px transition";
                  return url ? (
                    <a key={link.id} href={url} target="_blank" rel="noopener noreferrer" className={cls} style={{ background: pf.bg }}>
                      <Icon className="w-3.5 h-3.5" />{pf.name}<ExternalLink className="w-3 h-3 opacity-80" />
                    </a>
                  ) : (
                    <span key={link.id} className={cls} style={{ background: pf.bg }}><Icon className="w-3.5 h-3.5" />{pf.name}</span>
                  );
                })}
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
      <div data-font-area="profile-quick" className="grid grid-cols-2 lg:grid-cols-3 gap-3">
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

      <form onSubmit={handleSave} data-font-area="profile-form" className="space-y-5">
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
            <div>
              <div className="flex items-center justify-between mb-1.5"><label className={`${labelCls} flex items-center gap-1.5`}><Cake className="w-3.5 h-3.5 text-pink-500" />{isBn ? 'জন্মতারিখ' : 'Date of Birth'}</label><ChangeBtn field="birthday" savable /></div>
              {unlockedFields.birthday ? (
                <CustomDatePicker value={formData.birthday} isDark={isDark} label="" onChange={(d) => setFormData({ ...formData, birthday: d })} />
              ) : (
                <input type="text" disabled value={formData.birthday ? fmtDay(formData.birthday, isBn) : ''} placeholder={isBn ? 'জন্মতারিখ দেওয়া হয়নি' : 'Birthday not set'} className={inputCls(true)} />
              )}
              <span className="text-[10px] text-slate-400 mt-1 block">
                {formData.birthday
                  ? birthdayIn === 0
                    ? (isBn ? '🎂 আজই তোমার জন্মদিন! পান্ডা শুভেচ্ছা বলবে।' : '🎂 Today is your birthday! The panda will wish you.')
                    : (isBn ? `🎂 জন্মদিনের আর ${num(birthdayIn || 0)} দিন বাকি — ঐদিন পান্ডা শুভেচ্ছা বলবে।` : `🎂 ${birthdayIn} days to your birthday — the panda will wish you that day.`)
                  : (isBn ? 'জন্মতারিখ দিলে ড্যাশবোর্ড পান্ডা জন্মদিনে শুভেচ্ছা বলবে।' : 'Add it and the dashboard panda will wish you on your birthday.')}
              </span>
            </div>
            <div>
              <div className="flex items-center justify-between mb-1.5"><label className={`${labelCls} flex items-center gap-1.5`}><Briefcase className="w-3.5 h-3.5 text-violet-500" />{isBn ? 'যোগদানের তারিখ' : 'Joining Date'}</label><ChangeBtn field="joiningDate" savable /></div>
              {unlockedFields.joiningDate ? (
                <CustomDatePicker value={formData.joiningDate} isDark={isDark} label="" onChange={(d) => setFormData({ ...formData, joiningDate: d })} />
              ) : (
                <input type="text" disabled value={formData.joiningDate ? fmtDay(formData.joiningDate, isBn) : ''} placeholder={isBn ? 'যোগদানের তারিখ দেওয়া হয়নি' : 'Joining date not set'} className={inputCls(true)} />
              )}
              <span className="text-[10px] text-slate-400 mt-1 block">
                {serviceText
                  ? (isBn ? `⏳ চাকরির বয়স: ${serviceText} (অটো হিসাব)` : `⏳ Service duration: ${serviceText} (auto-calculated)`)
                  : (isBn ? 'তারিখ দিলে চাকরির বয়স অটো হিসাব হয়ে দেখাবে।' : 'Add the date and service duration is calculated automatically.')}
              </span>
            </div>
          </div>
        </section>

        {/* Social */}
        <section data-font-area="profile-social" className={`${card} p-6 sm:p-7`}>
          <div className="flex items-start justify-between gap-3">
            <SectionHead icon={Share2} color="from-sky-600 to-cyan-500"
              title={isBn ? 'সামাজিক ও তাৎক্ষণিক যোগাযোগের মাধ্যম' : 'Social & Instant Communication Channels'}
              sub={isBn ? 'প্রশাসক ও কেন্দ্রীয় প্রধান কার্যালয় সহজে যোগাযোগ করতে পারবে।' : 'So administrators and central headquarters can easily connect with you.'} />
            <span className="text-[10px] font-bold text-teal-700 bg-teal-600/10 border border-teal-600/20 px-2.5 py-1 rounded-full shrink-0">{isBn ? 'অ্যাডমিনের কাছে দৃশ্যমান' : 'Visible to Admin'}</span>
          </div>
          <div className="flex flex-wrap items-center gap-2 mb-4">
            <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full ${isDark ? 'bg-white/10 text-slate-200' : 'bg-teal-600/10 text-teal-800'}`}>
              {isBn ? `যোগ করা আছে: ${bnDigits(socialLinks.length)}টি` : `Added: ${socialLinks.length}`}
            </span>
            <span className="text-[11px] text-slate-400">{isBn ? 'যোগ করলেই উপরের প্রোফাইলে দেখাবে।' : 'Added links appear at the top of your profile.'}</span>
            <button type="button" onClick={() => { setShowSocialChooser(!showSocialChooser); setSocialDraft(null); }}
              className="ml-auto px-4 py-2 rounded-full text-xs font-extrabold text-white bg-gradient-to-r from-[#0B3B39] to-[#0F766E] shadow hover:brightness-110 hover:-translate-y-px active:scale-95 transition flex items-center gap-1.5 cursor-pointer">
              <Plus className="w-3.5 h-3.5" />{isBn ? 'সোশ্যাল প্ল্যাটফর্ম যোগ করুন' : 'Add Social Platform'}
            </button>
          </div>

          {showSocialChooser && !socialDraft && (
            <div className={`mb-4 p-4 rounded-3xl border ${isDark ? 'bg-[#1C3A37]/70 border-[#2C4A47]' : 'bg-[#F4FAF8] border-[#DDE7E2]'}`}>
              <p className={`text-xs font-extrabold mb-3 ${isDark ? 'text-white' : 'text-slate-800'}`}>{isBn ? 'পছন্দের প্ল্যাটফর্ম বেছে নিন' : 'Choose a platform'}</p>
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                {SOCIAL_PLATFORMS.map((pf) => {
                  const added = socialLinks.some((l) => l.platform === pf.id); const Icon = pf.icon;
                  return (
                    <button key={pf.id} type="button" disabled={added}
                      onClick={() => setSocialDraft({ platform: pf.id, value: '' })}
                      className={`flex flex-col items-center gap-1.5 p-3 rounded-2xl border text-[11px] font-bold transition ${added ? 'opacity-45 cursor-not-allowed' : 'cursor-pointer hover:-translate-y-0.5 hover:shadow-md'} ${isDark ? 'bg-[#173B37] border-[#2C4A47] text-slate-100' : 'bg-white border-[#E3EFEA] text-slate-700'}`}>
                      <span className="w-9 h-9 rounded-xl flex items-center justify-center text-white shadow-sm" style={{ background: pf.bg }}><Icon className="w-4.5 h-4.5" /></span>
                      {pf.name}
                      {added && <span className="text-[9px] font-extrabold text-emerald-600 flex items-center gap-0.5"><Check className="w-3 h-3" />{isBn ? 'যোগ করা আছে' : 'Added'}</span>}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {socialDraft && (() => { const pf = socialPlatform(socialDraft.platform); const Icon = pf.icon; return (
            <div className={`mb-4 p-4 rounded-3xl border ${isDark ? 'bg-[#1C3A37]/70 border-[#2C4A47]' : 'bg-[#F4FAF8] border-[#DDE7E2]'}`}>
              <div className="flex items-center gap-2.5 mb-3">
                <span className="w-9 h-9 rounded-xl flex items-center justify-center text-white shadow-sm" style={{ background: pf.bg }}><Icon className="w-4.5 h-4.5" /></span>
                <p className={`text-xs font-extrabold ${isDark ? 'text-white' : 'text-slate-800'}`}>{socialDraft.id ? (isBn ? `${pf.name} পরিবর্তন করুন` : `Edit ${pf.name}`) : (isBn ? `${pf.name} যোগ করুন` : `Add ${pf.name}`)}</p>
              </div>
              <input type="text" autoFocus value={socialDraft.value}
                onChange={(e) => setSocialDraft({ ...socialDraft, value: e.target.value })}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); saveSocialDraft(); } }}
                placeholder={isBn ? pf.hintBn : pf.hintEn} className={inputCls()} />
              <div className="flex gap-2 mt-3">
                <button type="button" disabled={savingSocial} onClick={saveSocialDraft}
                  className="px-4 py-2 rounded-full text-xs font-extrabold text-white bg-gradient-to-r from-[#0B3B39] to-[#0F766E] shadow hover:brightness-110 active:scale-95 transition flex items-center gap-1.5 cursor-pointer disabled:opacity-60">
                  <Save className="w-3.5 h-3.5" />{savingSocial ? (isBn ? 'সেভ হচ্ছে…' : 'Saving…') : (isBn ? 'সেভ করুন' : 'Save')}
                </button>
                <button type="button" onClick={() => setSocialDraft(null)}
                  className={`px-4 py-2 rounded-full text-xs font-bold border cursor-pointer transition ${isDark ? 'border-[#2C4A47] text-slate-200 hover:bg-white/10' : 'border-slate-200 text-slate-600 hover:bg-slate-50'}`}>{isBn ? 'বাতিল' : 'Cancel'}</button>
              </div>
            </div>
          ); })()}

          {socialLinks.length === 0 ? (
            <div className={`text-center py-8 rounded-3xl border border-dashed ${isDark ? 'border-[#2C4A47] text-slate-400' : 'border-[#DDE7E2] text-slate-400'}`}>
              <Share2 className="w-8 h-8 mx-auto mb-2 opacity-50" />
              <p className="text-xs font-bold">{isBn ? 'এখনো কোনো সোশ্যাল লিংক যোগ করা হয়নি' : 'No social links added yet'}</p>
              <p className="text-[11px] mt-1">{isBn ? 'উপরের বাটন থেকে পছন্দের প্ল্যাটফর্ম যোগ করুন।' : 'Use the button above to add your favourite platforms.'}</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {socialLinks.map((link) => { const pf = socialPlatform(link.platform); const Icon = pf.icon; const url = socialUrl(link); return (
                <div key={link.id} className={`flex items-center gap-3 p-3.5 rounded-3xl border transition hover:shadow-md hover:-translate-y-px ${isDark ? 'bg-[#1C3A37]/70 border-[#2C4A47]' : 'bg-[#F9FCFB] border-[#E3EFEA]'}`}>
                  <span className="w-11 h-11 rounded-2xl flex items-center justify-center text-white shadow shrink-0" style={{ background: pf.bg }}><Icon className="w-5 h-5" /></span>
                  <div className="flex-1 min-w-0">
                    <p className={`text-xs font-extrabold ${isDark ? 'text-white' : 'text-slate-800'}`}>{pf.name}</p>
                    <p className="text-[11px] text-slate-400 truncate">{link.value}</p>
                  </div>
                  {url && <a href={url} target="_blank" rel="noopener noreferrer" title={isBn ? 'খুলুন' : 'Open'}
                    className={`p-2 rounded-full transition hover:scale-110 ${isDark ? 'bg-white/10 text-slate-200' : 'bg-teal-600/10 text-teal-700'}`}><ExternalLink className="w-3.5 h-3.5" /></a>}
                  <button type="button" title={isBn ? 'পরিবর্তন করুন' : 'Edit'}
                    onClick={() => { setSocialDraft({ id: link.id, platform: link.platform, value: link.value }); setShowSocialChooser(false); }}
                    className={`p-2 rounded-full transition hover:scale-110 cursor-pointer ${isDark ? 'bg-white/10 text-slate-200' : 'bg-sky-600/10 text-sky-700'}`}><Pencil className="w-3.5 h-3.5" /></button>
                  <button type="button" title={isBn ? 'মুছে ফেলুন' : 'Delete'} disabled={savingSocial} onClick={() => deleteSocial(link)}
                    className={`p-2 rounded-full transition hover:scale-110 cursor-pointer disabled:opacity-50 ${isDark ? 'bg-rose-500/15 text-rose-300' : 'bg-rose-600/10 text-rose-600'}`}><Trash2 className="w-3.5 h-3.5" /></button>
                </div>
              ); })}
            </div>
          )}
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

      {/* Profile ID card download */}
      <section className={`${card} p-6 sm:p-7`}>
        <SectionHead icon={IdCard} color="from-teal-600 to-emerald-500"
          title={isBn ? 'প্রোফাইল কার্ড ডাউনলোড' : 'Profile Card Download'}
          sub={isBn ? 'নিজের তথ্যসহ সুন্দর ID কার্ড ছবি (PNG) বা PDF হিসেবে ডাউনলোড করুন।' : 'Download your ID-style profile card as an image (PNG) or PDF.'} />
        <div className="flex flex-col lg:flex-row gap-5 items-stretch">
          <div className="wooden-hero-surface relative overflow-hidden rounded-[24px] text-white shadow-lg flex-1 min-w-0" style={{ background: 'linear-gradient(120deg,#0E4A45 0%,#0B6B5E 55%,#0F766E 100%)' }}>
            <div className="absolute -right-14 -top-16 w-52 h-52 rounded-full bg-white/10" />
            <div className="absolute right-32 -bottom-24 w-44 h-44 rounded-full bg-teal-300/15" />
            <div className="relative z-10 p-5 sm:p-6">
              <p className="text-sm font-extrabold">BRAC Bank — Agent Banking</p>
              <p className="text-[11px] text-teal-100 font-semibold">{isBn ? 'আউটলেট কর্মী পরিচয় কার্ড' : 'Outlet Employee ID Card'}</p>
              <div className="mt-4 flex items-center gap-4">
                <img src={formData.avatarUrl} alt={formData.fullName} referrerPolicy="no-referrer" className="w-20 h-20 rounded-full object-cover ring-4 ring-white/70 shadow-lg shrink-0" />
                <div className="min-w-0">
                  <p className="text-xl font-extrabold truncate">{formData.fullName}</p>
                  <p className="text-xs text-teal-100 font-semibold truncate">{formData.designation}</p>
                  <div className="mt-2 grid grid-cols-2 gap-x-5 gap-y-1 text-[11px]">
                    <span className="text-teal-200 font-bold">{isBn ? 'কর্মী আইডি' : 'Employee ID'}</span><span className="font-bold truncate">{currentUser.employeeId || '-'}</span>
                    <span className="text-teal-200 font-bold">{isBn ? 'আউটলেট' : 'Outlet'}</span><span className="font-bold truncate">{currentUser.outletName}{currentUser.outletCode ? ` (${currentUser.outletCode})` : ''}</span>
                    <span className="text-teal-200 font-bold">{isBn ? 'মোবাইল' : 'Mobile'}</span><span className="font-bold truncate">{formData.phone || '-'}</span>
                    <span className="text-teal-200 font-bold">{isBn ? 'রক্তের গ্রুপ' : 'Blood Group'}</span><span className="font-bold">{formData.bloodGroup || '-'}</span>
                    {formData.joiningDate && (<><span className="text-teal-200 font-bold">{isBn ? 'যোগদান' : 'Joined'}</span><span className="font-bold truncate">{fmtDay(formData.joiningDate, isBn)}</span></>)}
                  </div>
                </div>
              </div>
              <p className="mt-4 text-[10px] text-teal-100 font-semibold">Outlet Workflow • BRAC Bank Agent Banking</p>
            </div>
          </div>
          <div className="flex lg:flex-col gap-3 justify-center shrink-0">
            <button type="button" onClick={downloadIdPng}
              className="flex-1 lg:flex-none px-6 py-3.5 rounded-full font-extrabold text-xs shadow-lg flex items-center justify-center gap-2 cursor-pointer transition hover:brightness-110 hover:-translate-y-0.5 active:scale-95 bg-gradient-to-r from-[#0B3B39] to-[#0F766E] text-white">
              <Download className="w-4 h-4" />{isBn ? 'ছবি ডাউনলোড (PNG)' : 'Download Image (PNG)'}
            </button>
            <button type="button" onClick={downloadIdPdf}
              className="flex-1 lg:flex-none px-6 py-3.5 rounded-full font-extrabold text-xs shadow-lg flex items-center justify-center gap-2 cursor-pointer transition hover:brightness-110 hover:-translate-y-0.5 active:scale-95 bg-gradient-to-r from-rose-600 to-red-500 text-white">
              <Download className="w-4 h-4" />{isBn ? 'PDF ডাউনলোড' : 'Download PDF'}
            </button>
            <span className="hidden lg:block text-[10px] text-slate-400 text-center max-w-[190px]">{isBn ? 'কার্ডে ছবি, নাম, আইডি, আউটলেট, মোবাইল ও রক্তের গ্রুপ থাকবে।' : 'The card carries photo, name, ID, outlet, mobile and blood group.'}</span>
          </div>
        </div>
      </section>

      {/* Leave info */}
      <section data-font-area="profile-leave" className={`${card} p-6 sm:p-7`}>
        <SectionHead icon={Sun} color="from-amber-500 to-orange-500"
          title={isBn ? `ছুটির তথ্য — ${selectionLabel}` : `Leave Information — ${selectionLabel}`}
          sub={isBn ? 'বাংলাদেশ ব্যাংক/সরকারি ছুটির আসল ক্যালেন্ডার অনুযায়ী হিসাব, সাথে নিজের অতিরিক্ত ছুটি যোগ করার অপশন।' : 'Counted from the real Bangladesh Bank / government holiday calendar, plus your own extra leaves.'} />

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            { name: isBn ? 'মোট ছুটি' : 'Total Holidays', label: isBn ? `ব্যাংক/সরকারি + শুক্র–শনি + অতিরিক্ত (${selectionLabel})` : `Bank/Govt + Fri–Sat + extra (${selectionLabel})`, value: num(statTotalDays), sub: isBn ? 'দিন' : 'days', color: 'from-teal-600 to-emerald-500', icon: CalendarRange },
            { name: isBn ? 'পার হওয়া ছুটি' : 'Holidays Passed', label: isBn ? 'আজকের আগের ছুটির দিন' : 'Holiday days before today', value: num(statPassedDays), sub: isBn ? 'দিন' : 'days', color: 'from-sky-600 to-cyan-500', icon: Hourglass },
            { name: isBn ? 'বাকি ছুটি' : 'Holidays Remaining', label: isBn ? 'আজ ও সামনের ছুটির দিন' : 'Today & upcoming holiday days', value: num(statRemainingDays), sub: isBn ? 'দিন' : 'days', color: 'from-violet-600 to-purple-500', icon: PartyPopper },
            { name: isBn ? 'আমার অতিরিক্ত ছুটি' : 'My Extra Leaves', label: isBn ? `নিজে যোগ করা ছুটি (${selectionLabel})` : `Leaves added by me (${selectionLabel})`, value: num(statExtraLeaves), sub: isBn ? 'দিন' : 'days', color: 'from-rose-500 to-pink-500', icon: Sun },
          ].map((s) => (
            <div key={s.name} className={`rounded-[22px] border p-4 transition hover:-translate-y-0.5 ${isDark ? 'bg-[#1C3A37] border-[#2C4A47]' : 'bg-[#F4FAF8] border-[#DDE7E2]'}`}>
              <div className="flex items-center gap-2.5 min-w-0">
                <span className={`w-9 h-9 shrink-0 rounded-2xl bg-gradient-to-br ${s.color} text-white flex items-center justify-center shadow-sm`}><s.icon className="w-4.5 h-4.5" /></span>
                <p className={`min-w-0 text-[13px] font-extrabold leading-tight ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>{s.name}</p>
              </div>
              <p className="mt-2.5 text-2xl font-extrabold tabular-nums leading-none">{s.value} <span className="text-[11px] font-bold text-slate-400">{s.sub}</span></p>
              <p className="mt-1.5 text-[10px] font-extrabold uppercase tracking-wider leading-relaxed text-slate-400">{s.label}</p>
            </div>
          ))}
        </div>

        {barHoliday && (
          <div className="wooden-hero-surface mt-4 rounded-[22px] px-5 py-4 text-white shadow-md flex flex-wrap items-center gap-3" style={{ background: 'linear-gradient(120deg,#0E4A45,#0F766E)' }}>
            <PartyPopper className="w-6 h-6 text-amber-300 shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-teal-200">
                {holidayMonth
                  ? (isBn
                    ? `${monthName(holidayMonth)} ${num(holidayYear)} — ${barHolidayIn !== null && barHolidayIn < 0 ? 'মাসের প্রথম ছুটি' : 'পরের ছুটি'}`
                    : `${monthName(holidayMonth)} ${holidayYear} — ${barHolidayIn !== null && barHolidayIn < 0 ? 'First Holiday' : 'Next Holiday'}`)
                  : (isBn ? 'পরের ছুটি' : 'Next Holiday')}
              </p>
              <p className="text-sm font-extrabold truncate">{isBn ? barHoliday.bn : barHoliday.en} • {fmtDay(barHoliday.from, isBn)}{barHoliday.to ? ` — ${fmtDay(barHoliday.to, isBn)}` : ''}</p>
            </div>
            <span className="px-3.5 py-1.5 rounded-full bg-white text-teal-900 text-xs font-extrabold shadow">
              {barHolidayIn === 0
                ? (isBn ? 'আজই ছুটি 🎉' : 'Holiday today 🎉')
                : barHolidayIn !== null && barHolidayIn < 0
                  ? (isBn ? `${num(Math.abs(barHolidayIn))} দিন আগে ছিল` : `${Math.abs(barHolidayIn)} days ago`)
                  : (isBn ? `আর ${num(barHolidayIn || 0)} দিন বাকি` : `${barHolidayIn} days to go`)}
            </span>
          </div>
        )}
        <p className="mt-3 text-[11px] text-slate-400">
          {isBn
            ? `এছাড়া প্রতি শুক্র–শনিবার সাপ্তাহিক ছুটি (${num(thisYear)} সালে মোট ${num(weekendDays)} দিন)। চাঁদ দেখার উপর নির্ভরশীল ছুটির তারিখ একদিন এদিক-ওদিক হতে পারে।`
            : `Plus weekly Fri–Sat weekends (${weekendDays} days in ${thisYear}). Moon-sighting holiday dates may shift by a day.`}
        </p>

        <div className="mt-5 grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Holiday list */}
          <div>
            <h4 className={`text-xs font-extrabold uppercase tracking-wider mb-2.5 ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>{isBn ? 'ব্যাংক/সরকারি ছুটির তালিকা' : 'Bank/Govt Holiday List'}</h4>
            {/* Month + year selector */}
            <div className={`relative rounded-[22px] border p-3.5 mb-3 shadow-sm ${isDark ? 'bg-[#1C3A37]/70 border-[#2C4A47]' : 'bg-gradient-to-br from-[#EFF8F5] to-white border-[#DDE7E2]'}`}>
              <style>{`
                @keyframes holidayDropdownPop { from { opacity: 0; transform: translateY(-6px) scale(.97); } to { opacity: 1; transform: translateY(0) scale(1); } }
                .holiday-dropdown-pop { animation: holidayDropdownPop .22s cubic-bezier(.22,1,.36,1); transform-origin: top center; }
                @media (prefers-reduced-motion: reduce) { .holiday-dropdown-pop { animation: none; } }
              `}</style>
              {openHolidayDropdown && (
                <button type="button" aria-hidden="true" tabIndex={-1} onClick={() => setOpenHolidayDropdown(null)} className="fixed inset-0 z-[5] cursor-default" />
              )}
              <div className="relative z-10 flex items-end gap-2.5">
                <div className="flex-1 min-w-0 relative">
                  <span className={`flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider mb-1.5 ${isDark ? 'text-teal-200' : 'text-teal-700'}`}>
                    <CalendarDays className="w-3.5 h-3.5" />{isBn ? 'মাস বেছে নিন' : 'Select Month'}
                  </span>
                  <button type="button" onClick={() => setOpenHolidayDropdown(openHolidayDropdown === 'month' ? null : 'month')}
                    aria-haspopup="listbox" aria-expanded={openHolidayDropdown === 'month'}
                    className="w-full flex items-center gap-2.5 pl-2 pr-3 py-2 rounded-2xl text-white text-xs font-extrabold cursor-pointer shadow-md shadow-teal-900/15 transition hover:brightness-110 hover:-translate-y-px active:scale-[.98] focus:outline-none focus:ring-2 focus:ring-teal-400/60 bg-gradient-to-r from-[#0B3B39] via-[#0E5A52] to-[#0F766E]">
                    <span className="w-7 h-7 rounded-xl bg-white/20 border border-white/25 flex items-center justify-center shrink-0"><CalendarDays className="w-4 h-4" /></span>
                    <span className="flex-1 text-left truncate">{holidayMonth ? monthName(holidayMonth) : (isBn ? 'সব মাস' : 'All Months')}</span>
                    <ChevronDown className={`w-4 h-4 shrink-0 transition-transform duration-300 ${openHolidayDropdown === 'month' ? 'rotate-180' : ''}`} />
                  </button>
                  {openHolidayDropdown === 'month' && (
                    <div role="listbox" className={`holiday-dropdown-pop absolute left-0 top-[calc(100%+8px)] z-20 w-[272px] max-w-[82vw] rounded-[20px] border p-2 shadow-2xl ${isDark ? 'bg-[#173B37] border-[#2C4A47] shadow-black/40' : 'bg-white border-teal-100 shadow-teal-900/15'}`}>
                      <button type="button" onClick={() => { setHolidayMonth(0); setOpenHolidayDropdown(null); }}
                        className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-2xl text-xs font-extrabold cursor-pointer transition active:scale-[.98] ${holidayMonth === 0 ? 'bg-gradient-to-r from-[#0B3B39] to-[#0F766E] text-white shadow-md' : isDark ? 'text-slate-200 hover:bg-white/10' : 'text-slate-700 hover:bg-teal-50'}`}>
                        <span>{isBn ? 'সব মাস' : 'All Months'}</span>
                        {holidayMonth === 0 && <Check className="w-4 h-4" />}
                      </button>
                      <div className="mt-1.5 grid grid-cols-2 gap-1.5">
                        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((m) => (
                          <button key={m} type="button" onClick={() => { setHolidayMonth(m); setOpenHolidayDropdown(null); }}
                            className={`flex items-center justify-between gap-1 px-3 py-2.5 rounded-2xl text-xs font-extrabold cursor-pointer transition hover:-translate-y-px active:scale-[.97] ${holidayMonth === m ? 'bg-gradient-to-r from-[#0B3B39] to-[#0F766E] text-white shadow-md' : isDark ? 'bg-white/5 text-slate-200 hover:bg-white/10' : 'bg-[#F4FAF8] text-slate-700 hover:bg-teal-50 hover:text-teal-800'}`}>
                            <span className="truncate">{monthName(m)}</span>
                            {holidayMonth === m && <Check className="w-3.5 h-3.5 shrink-0" />}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
                <div className="w-[128px] shrink-0 relative">
                  <span className={`flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider mb-1.5 ${isDark ? 'text-teal-200' : 'text-teal-700'}`}>
                    <CalendarRange className="w-3.5 h-3.5" />{isBn ? 'বছর বেছে নিন' : 'Select Year'}
                  </span>
                  <button type="button" onClick={() => setOpenHolidayDropdown(openHolidayDropdown === 'year' ? null : 'year')}
                    aria-haspopup="listbox" aria-expanded={openHolidayDropdown === 'year'}
                    className="w-full flex items-center gap-2 pl-2 pr-3 py-2 rounded-2xl text-white text-xs font-extrabold cursor-pointer shadow-md shadow-teal-900/15 transition hover:brightness-110 hover:-translate-y-px active:scale-[.98] focus:outline-none focus:ring-2 focus:ring-teal-400/60 bg-gradient-to-r from-[#0B3B39] via-[#0E5A52] to-[#0F766E]">
                    <span className="w-7 h-7 rounded-xl bg-white/20 border border-white/25 flex items-center justify-center shrink-0"><CalendarRange className="w-4 h-4" /></span>
                    <span className="flex-1 text-left tabular-nums">{num(holidayYear)}</span>
                    <ChevronDown className={`w-4 h-4 shrink-0 transition-transform duration-300 ${openHolidayDropdown === 'year' ? 'rotate-180' : ''}`} />
                  </button>
                  {openHolidayDropdown === 'year' && (
                    <div role="listbox" className={`holiday-dropdown-pop absolute right-0 top-[calc(100%+8px)] z-20 w-[228px] max-w-[82vw] rounded-[20px] border p-2 shadow-2xl ${isDark ? 'bg-[#173B37] border-[#2C4A47] shadow-black/40' : 'bg-white border-teal-100 shadow-teal-900/15'}`}>
                      <div className="grid grid-cols-3 gap-1.5">
                        {holidayYearOptions.map((y) => (
                          <button key={y} type="button" onClick={() => { setHolidayYear(y); setOpenHolidayDropdown(null); }}
                            className={`px-2 py-2.5 rounded-2xl cursor-pointer transition hover:-translate-y-px active:scale-[.97] ${holidayYear === y ? 'bg-gradient-to-r from-[#0B3B39] to-[#0F766E] text-white shadow-md' : isDark ? 'bg-white/5 text-slate-200 hover:bg-white/10' : 'bg-[#F4FAF8] text-slate-700 hover:bg-teal-50 hover:text-teal-800'}`}>
                            <span className="block text-xs font-extrabold tabular-nums leading-none">{num(y)}</span>
                            <span className={`block mt-1 text-[8px] font-bold leading-none ${holidayYear === y ? 'text-white/85' : 'text-slate-400'}`}>{y <= 2027 ? (isBn ? 'অফিসিয়াল' : 'Official') : (isBn ? 'আনুমানিক' : 'Estimated')}</span>
                          </button>
                        ))}
                      </div>
                      <p className="mt-2 px-1 text-[9px] font-semibold leading-relaxed text-slate-400">{isBn ? '২০২৮-২০৩১ সালের চাঁদ-নির্ভর ছুটি আনুমানিক, অফিসিয়াল ঘোষণায় বদলাতে পারে।' : '2028-2031 moon-sighting holidays are estimated and may change on official announcement.'}</p>
                    </div>
                  )}
                </div>
              </div>
              <div className="relative z-[1] mt-3 flex flex-wrap items-center gap-2">
                <span className="px-3 py-1.5 rounded-full bg-gradient-to-r from-[#0B3B39] to-[#0F766E] text-white text-[10px] font-extrabold shadow-sm">
                  {holidayMonth ? `${monthName(holidayMonth)} ${num(holidayYear)}` : (isBn ? `${num(holidayYear)} সালের সব ছুটি` : `All holidays of ${holidayYear}`)}
                  {' • '}{isBn ? `${num(filteredHolidays.length + extraLeavesInSelection.length)}টি ছুটি, মোট ${num(filteredHolidayDays + extraLeavesInSelection.length)} দিন` : `${filteredHolidays.length + extraLeavesInSelection.length} holidays, ${filteredHolidayDays + extraLeavesInSelection.length} days`}
                  {extraLeavesInSelection.length > 0 && (isBn ? ` (অতিরিক্ত ${num(extraLeavesInSelection.length)} দিনসহ)` : ` (incl. ${extraLeavesInSelection.length} extra)`)}
                </span>
                {(holidayMonth !== 0 || holidayYear !== thisYear) && (
                  <button type="button" onClick={() => { setHolidayMonth(0); setHolidayYear(thisYear); setOpenHolidayDropdown(null); }}
                    className={`px-3 py-1.5 rounded-full text-[10px] font-extrabold border cursor-pointer transition hover:-translate-y-px active:scale-95 ${isDark ? 'border-[#2C4A47] text-teal-300 hover:border-teal-400' : 'border-teal-200 bg-white text-teal-700 hover:border-teal-400'}`}>
                    {isBn ? 'সব দেখুন' : 'Show All'}
                  </button>
                )}
                {holidayMonth !== 0 && (
                  <span className="ml-auto w-[128px] shrink-0 px-2 py-1.5 rounded-full bg-gradient-to-r from-[#C026D3] via-[#DB2777] to-[#F43F5E] text-white text-[10px] font-extrabold shadow-md shadow-pink-500/25 text-center tabular-nums"
                    title={isBn ? 'শুক্র-শনিবার ও অফিসিয়াল ছুটিসহ' : 'Including Fri-Sat and official holidays'}>
                    {isBn ? `মোট ${num(filteredHolidayDays + extraLeavesInSelection.length)} দিনের ছুটি` : `Total ${filteredHolidayDays + extraLeavesInSelection.length} holiday days`}
                  </span>
                )}
              </div>
              {holidayYear >= 2028 && (
                <p className="relative z-[1] mt-2 text-[10px] font-semibold text-slate-400">{isBn ? 'এই বছরের অফিসিয়াল তালিকা এখনো ঘোষণা হয়নি - নির্দিষ্ট তারিখের ছুটি নিশ্চিত, চাঁদ-নির্ভর ও উৎসবের ছুটি আনুমানিক।' : 'The official list for this year is not announced yet - fixed-date holidays are certain, moon-sighting and festival holidays are estimated.'}</p>
              )}
            </div>
            <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
              {filteredHolidays.length === 0 && (
                <div className={`rounded-2xl border border-dashed px-4 py-6 text-center ${isDark ? 'border-[#2C4A47]' : 'border-[#DDE7E2]'}`}>
                  <Sun className="w-6 h-6 mx-auto text-amber-500" />
                  <p className="mt-2 text-xs font-extrabold">{isBn ? `${monthName(holidayMonth)} ${num(holidayYear)} — এই মাসে কোনো সরকারি ছুটি নেই` : `No government holiday in ${monthName(holidayMonth)} ${holidayYear}`}</p>
                  <p className="mt-1 text-[10px] font-semibold text-slate-400">{isBn ? 'শুধু শুক্র–শনিবার সাপ্তাহিক ছুটি থাকবে। অন্য মাস বেছে দেখুন।' : 'Only the weekly Fri–Sat weekend applies. Try another month.'}</p>
                </div>
              )}
              {filteredHolidays.map((h) => {
                const end = parseDay(h.to || h.from);
                const passed = end ? end < todayStart : false;
                const ongoing = !passed && (parseDay(h.from) || todayStart) <= todayStart;
                return (
                  <div key={`${h.from}-${h.en}`} className={`flex items-center gap-3 rounded-2xl border px-3.5 py-2.5 ${ongoing ? 'border-emerald-400 bg-emerald-500/10' : h.weekend ? (isDark ? 'bg-violet-500/10 border-violet-400/25' : 'bg-violet-50/80 border-violet-100') : isDark ? 'bg-[#1C3A37]/70 border-[#2C4A47]' : 'bg-[#F4FAF8] border-[#DDE7E2]/70'} ${passed ? 'opacity-55' : ''}`}>
                    <span className={`w-11 h-11 rounded-2xl flex flex-col items-center justify-center shrink-0 text-white shadow-sm bg-gradient-to-br ${passed ? 'from-slate-400 to-slate-500' : h.weekend ? 'from-[#4338CA] via-[#6D28D9] to-[#9333EA] shadow-md shadow-violet-600/30 ring-1 ring-white/40' : 'from-teal-600 to-emerald-500'}`}>
                      <span className="text-[15px] font-extrabold leading-none drop-shadow-sm">{num(Number(h.from.slice(8, 10)))}</span>
                      <span className="mt-0.5 text-[9px] font-extrabold uppercase tracking-wider drop-shadow-sm">{parseDay(h.from)?.toLocaleDateString(isBn ? 'bn-BD' : 'en-GB', { month: 'short' })}</span>
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-extrabold truncate">{isBn ? h.bn : h.en}</p>
                      <p className="text-[10px] text-slate-400 font-semibold">
                        {fmtDay(h.from, isBn)}{h.to ? ` — ${fmtDay(h.to, isBn)}` : ''} • {isBn ? `${num(holidayDays(h))} দিন` : `${holidayDays(h)} day${holidayDays(h) > 1 ? 's' : ''}`}
                        {(isBn ? h.noteBn : h.noteEn) ? ` • ${isBn ? h.noteBn : h.noteEn}` : ''}
                      </p>
                    </div>
                    {passed
                      ? <span className="text-[10px] font-bold text-slate-400 flex items-center gap-0.5 shrink-0"><Check className="w-3.5 h-3.5" />{isBn ? 'শেষ' : 'Done'}</span>
                      : ongoing
                        ? <span className="text-[10px] font-extrabold text-emerald-600 shrink-0">{isBn ? 'চলছে 🎉' : 'Now 🎉'}</span>
                        : <span className="text-[10px] font-bold text-teal-600 shrink-0">{isBn ? `আর ${num(Math.round(((parseDay(h.from)?.getTime() || 0) - todayStart.getTime()) / 86400000))} দিন` : `in ${Math.round(((parseDay(h.from)?.getTime() || 0) - todayStart.getTime()) / 86400000)}d`}</span>}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Own extra leaves */}
          <div>
            <h4 className={`text-xs font-extrabold uppercase tracking-wider mb-2.5 ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>{isBn ? 'আমার অতিরিক্ত ছুটি যোগ করুন' : 'Add My Extra Leave'}</h4>
            <div className={`rounded-[22px] border p-4 ${isDark ? 'bg-[#1C3A37]/70 border-[#2C4A47]' : 'bg-amber-50/70 border-amber-100'}`}>
              <div className="flex items-center gap-3">
                <span className="w-11 h-11 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-500 text-white flex items-center justify-center shadow-md shrink-0"><CalendarPlus className="w-5 h-5" /></span>
                <div className="min-w-0">
                  <p className={`text-sm font-extrabold leading-snug ${isDark ? 'text-white' : 'text-slate-900'}`}>{isBn ? 'নিজের অতিরিক্ত ছুটি এখানে যোগ করুন' : 'Add your extra leave here'}</p>
                  <p className="text-[11px] text-slate-400 font-semibold mt-0.5">{isBn ? 'বাটনে ক্লিক করলে তারিখ ও কারণ দিয়ে ছুটি সেভ করতে পারবেন।' : 'Tap the button to save a leave with its date and reason.'}</p>
                </div>
              </div>
              <button type="button" onClick={openLeavePopup}
                className="mt-4 w-full px-5 py-3 rounded-full font-extrabold text-xs shadow-md flex items-center justify-center gap-2 cursor-pointer transition hover:brightness-110 hover:-translate-y-0.5 active:scale-95 bg-gradient-to-r from-amber-500 to-orange-500 text-white">
                <Plus className="w-4 h-4" />{isBn ? 'ছুটি যোগ করুন' : 'Add Leave'}
              </button>
            </div>
            {personalLeaves.length > 0 && (
              <div className="mt-3 flex items-center gap-2">
                <span className="px-3 py-1.5 rounded-full bg-gradient-to-r from-violet-600 via-purple-500 to-fuchsia-500 text-white text-[10px] font-extrabold shadow-md shadow-violet-500/30 tabular-nums">
                  {isBn ? `মোট অতিরিক্ত ছুটি: ${num(personalLeaves.length)} দিন` : `Total extra leaves: ${personalLeaves.length} days`}
                </span>
              </div>
            )}
            <style>{`
              /* Delete choreography (~1.25s), one smooth path, no shake:
                 the row lifts with a soft rose sweep and a strike line draws
                 across the text, then the content is gently pulled and
                 funnelled into the trash icon (shrinking toward it), the
                 trash gulps with a bounce + ring pulse + tiny particle
                 burst, a "Deleted" badge confirms, and finally the empty
                 space folds away so rows below glide up. */
              @keyframes extra-leave-collapse {
                0%, 80% { max-height: 64px; opacity: 1; }
                100% { max-height: 0; opacity: 0; padding-top: 0; padding-bottom: 0; margin-top: 0; border-width: 0; }
              }
              .extra-leave-deleting { position: relative; animation: extra-leave-collapse 1.25s cubic-bezier(.22,1,.36,1) both; overflow: hidden; pointer-events: none; border-color: rgba(244,63,94,.5) !important; box-shadow: 0 12px 30px -12px rgba(244,63,94,.5); }
              .extra-leave-deleting::before { content: ''; position: absolute; inset: 0; background: linear-gradient(90deg, rgba(244,63,94,.26), rgba(244,63,94,.08) 60%, rgba(244,63,94,0)); transform-origin: left center; animation: extra-leave-sweep 1.25s cubic-bezier(.22,1,.36,1) both; }
              @keyframes extra-leave-sweep { 0% { transform: scaleX(0); opacity: 1; } 26% { transform: scaleX(1); opacity: 1; } 76% { opacity: .5; } 100% { transform: scaleX(1); opacity: 0; } }
              @keyframes extra-leave-content {
                0% { opacity: 1; transform: translate(0,0) scale(1,1) rotate(0deg); filter: blur(0); }
                16% { opacity: 1; transform: translate(0,-2px) scale(1.012,1.012) rotate(0deg); }
                32% { opacity: 1; transform: translate(12px,0) scale(.965,.93) rotate(.6deg); filter: blur(0); }
                58% { opacity: .92; transform: translate(42px,1px) scale(.52,.6) rotate(2deg); filter: blur(.5px); }
                76%, 100% { opacity: 0; transform: translate(68px,2px) scale(.1,.26) rotate(4.5deg); filter: blur(2.5px); }
              }
              .extra-leave-deleting .extra-leave-content { position: relative; transform-origin: calc(100% + 30px) center; animation: extra-leave-content 1.25s cubic-bezier(.45,0,.25,1) both; }
              .extra-leave-deleting .extra-leave-content::after { content: ''; position: absolute; left: 46px; right: 6px; top: 50%; height: 2px; border-radius: 999px; background: linear-gradient(90deg, rgba(225,29,72,.9), rgba(244,63,94,.55)); transform-origin: left center; animation: extra-leave-strike 1.25s cubic-bezier(.22,1,.36,1) both; }
              @keyframes extra-leave-strike { 0% { transform: scaleX(0); opacity: 0; } 8% { opacity: 1; } 30%, 70% { transform: scaleX(1); opacity: 1; } 82%, 100% { transform: scaleX(1); opacity: 0; } }
              @keyframes extra-leave-trash {
                0%, 56% { transform: scale(1) rotate(0deg); opacity: 1; }
                68% { transform: scale(1.42) rotate(-9deg); opacity: 1; }
                79% { transform: scale(.9) rotate(3deg); opacity: 1; }
                88% { transform: scale(1.16) rotate(0deg); opacity: 1; }
                94% { transform: scale(1) rotate(0deg); opacity: 1; }
                100% { transform: scale(.8) rotate(0deg); opacity: 0; }
              }
              .extra-leave-deleting .extra-leave-trash { position: relative; z-index: 20; animation: extra-leave-trash 1.25s cubic-bezier(.22,1,.36,1) both; background: rgba(244,63,94,.16); }
              .extra-leave-deleting .extra-leave-trash::after { content: ''; position: absolute; inset: 0; border-radius: 999px; border: 2px solid rgba(244,63,94,.65); animation: extra-leave-ring 1.25s cubic-bezier(.22,1,.36,1) both; }
              @keyframes extra-leave-ring { 0%, 60% { transform: scale(.75); opacity: 0; } 70% { opacity: .75; } 94%, 100% { transform: scale(2.15); opacity: 0; } }
              @keyframes extra-leave-particle {
                0%, 62% { opacity: 0; transform: translate(0,0) scale(.4); }
                72% { opacity: 1; }
                90% { opacity: .9; transform: translate(var(--dx), var(--dy)) scale(1); }
                100% { opacity: 0; transform: translate(var(--dx), calc(var(--dy) - 5px)) scale(.7); }
              }
              .extra-leave-particle { position: absolute; right: 27px; top: 50%; width: 6px; height: 6px; margin-top: -3px; border-radius: 999px; z-index: 20; pointer-events: none; animation: extra-leave-particle 1.25s cubic-bezier(.22,1,.36,1) both; }
              @keyframes extra-leave-badge-in {
                0% { opacity: 0; transform: translateY(5px) scale(.85); }
                14%, 60% { opacity: 1; transform: translateY(0) scale(1); }
                72%, 100% { opacity: 0; transform: translateY(-4px) scale(.9); }
              }
              @keyframes extra-leave-badge-done {
                0%, 66% { opacity: 0; transform: translateY(5px) scale(.85); }
                80%, 92% { opacity: 1; transform: translateY(0) scale(1); }
                100% { opacity: 0; transform: translateY(-4px) scale(.92); }
              }
              .extra-leave-badge-in { animation: extra-leave-badge-in 1.25s cubic-bezier(.22,1,.36,1) both; }
              .extra-leave-badge-done { animation: extra-leave-badge-done 1.25s cubic-bezier(.22,1,.36,1) both; }
              @media (prefers-reduced-motion: reduce) { .extra-leave-deleting, .extra-leave-deleting::before, .extra-leave-deleting .extra-leave-content, .extra-leave-deleting .extra-leave-content::after, .extra-leave-deleting .extra-leave-trash, .extra-leave-deleting .extra-leave-trash::after, .extra-leave-particle, .extra-leave-badge-in, .extra-leave-badge-done { animation-duration: .01s; } }
            `}</style>
            <div className="mt-3 space-y-2 max-h-[240px] overflow-y-auto pr-1">
              {personalLeaves.length === 0 && (
                <p className="text-[11px] text-slate-400 text-center py-4">{isBn ? 'এখনো কোনো অতিরিক্ত ছুটি যোগ করা হয়নি।' : 'No extra leave added yet.'}</p>
              )}
              {[...personalLeaves].sort((a, b) => b.date.localeCompare(a.date)).map((l) => (
                <div key={l.id} className={`relative flex items-center gap-3 rounded-2xl border px-3.5 py-2.5 ${deletingLeaveId === l.id ? 'extra-leave-deleting' : ''} ${isDark ? 'bg-[#1C3A37]/70 border-[#2C4A47]' : 'bg-[#F4FAF8] border-[#DDE7E2]/70'}`}>
                  <div className="extra-leave-content flex items-center gap-3 min-w-0 flex-1">
                    <span className="w-9 h-9 rounded-2xl bg-gradient-to-br from-rose-500 to-pink-500 text-white flex items-center justify-center shadow-sm shrink-0"><Sun className="w-4 h-4" /></span>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-extrabold">{fmtDay(l.date, isBn)}</p>
                      {l.reason && <p className="text-[10px] text-slate-400 font-semibold truncate">{l.reason}</p>}
                    </div>
                  </div>
                  {deletingLeaveId === l.id && (
                    <>
                      <span className="absolute right-12 top-1/2 -translate-y-1/2 z-20 grid">
                        <span className="extra-leave-badge-in col-start-1 row-start-1 px-2.5 py-1 rounded-full bg-gradient-to-r from-rose-600 to-red-500 text-white text-[10px] font-extrabold shadow-md shadow-rose-500/30 whitespace-nowrap">{isBn ? 'মুছে ফেলা হচ্ছে…' : 'Deleting…'}</span>
                        <span className="extra-leave-badge-done col-start-1 row-start-1 px-2.5 py-1 rounded-full bg-gradient-to-r from-emerald-600 to-teal-500 text-white text-[10px] font-extrabold shadow-md shadow-emerald-500/30 whitespace-nowrap text-center">{isBn ? 'মুছে গেছে ✓' : 'Deleted ✓'}</span>
                      </span>
                      {[
                        ['-34px', '-20px', '#F43F5E'], ['-22px', '-30px', '#F59E0B'], ['-6px', '-34px', '#14B8A6'], ['14px', '-28px', '#EC4899'],
                        ['24px', '-12px', '#F43F5E'], ['22px', '14px', '#14B8A6'], ['2px', '26px', '#F59E0B'], ['-26px', '20px', '#EC4899'],
                      ].map(([dx, dy, color], i) => (
                        <span key={i} className="extra-leave-particle" style={{ '--dx': dx, '--dy': dy, background: color } as React.CSSProperties} />
                      ))}
                    </>
                  )}
                  <button type="button" onClick={() => removeLeave(l.id)} title={isBn ? 'মুছে ফেলুন' : 'Remove'}
                    className="extra-leave-trash p-2 rounded-full text-rose-500 hover:bg-rose-500/10 hover:scale-110 active:scale-90 transition cursor-pointer shrink-0">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Add Leave popup */}
      {showLeavePopup && createPortal(
        <div className={`fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-6 bg-slate-950/55 backdrop-blur-sm ${closingLeavePopup ? 'leave-backdrop-closing' : 'leave-backdrop'}`}
          onClick={closeLeavePopup}>
          <style>{`
            @keyframes leave-backdrop-in { from { opacity: 0; } to { opacity: 1; } }
            @keyframes leave-backdrop-out { from { opacity: 1; } to { opacity: 0; } }
            @keyframes leave-panel-in { 0% { opacity: 0; transform: translateY(18px) scale(0.96); } 60% { opacity: 1; transform: translateY(-2px) scale(1.005); } 100% { opacity: 1; transform: translateY(0) scale(1); } }
            @keyframes leave-panel-out { from { opacity: 1; transform: translateY(0) scale(1); } to { opacity: 0; transform: translateY(14px) scale(0.96); } }
            .leave-backdrop { animation: leave-backdrop-in 0.22s ease-out both; }
            .leave-backdrop-closing { animation: leave-backdrop-out 0.21s ease-in both; }
            .leave-panel { animation: leave-panel-in 0.32s cubic-bezier(0.22, 1, 0.36, 1) both; }
            .leave-panel-closing { animation: leave-panel-out 0.21s ease-in both; }
            @media (prefers-reduced-motion: reduce) { .leave-backdrop, .leave-backdrop-closing, .leave-panel, .leave-panel-closing { animation-duration: 0.01s; } }
          `}</style>
          <div className={`w-full max-w-md rounded-[26px] shadow-2xl ${closingLeavePopup ? 'leave-panel-closing' : 'leave-panel'} ${isDark ? 'bg-[#173B37] text-white' : 'bg-white text-slate-900'}`}
            onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label={isBn ? 'ছুটি যোগ করুন' : 'Add Leave'}>
            <div className="wooden-hero-surface relative overflow-hidden rounded-t-[26px] px-6 py-5 text-white" style={{ background: 'linear-gradient(120deg,#B45309 0%,#F59E0B 55%,#F97316 100%)' }}>
              <div className="absolute -right-10 -top-14 w-40 h-40 rounded-full bg-white/15" />
              <div className="absolute right-24 -bottom-20 w-32 h-32 rounded-full bg-white/10" />
              <div className="relative z-10 flex items-start gap-3.5">
                <span className="w-12 h-12 rounded-2xl bg-white/20 border border-white/30 backdrop-blur-sm flex items-center justify-center shrink-0 shadow"><Sun className="w-6 h-6" /></span>
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-amber-100">{isBn ? 'ছুটির তথ্য' : 'Leave Information'}</p>
                  <h3 className="text-lg font-extrabold leading-tight">{isBn ? 'অতিরিক্ত ছুটি যোগ করুন' : 'Add Extra Leave'}</h3>
                  <p className="text-[11px] text-amber-50/90 font-semibold mt-0.5">{isBn ? 'তারিখ বেছে নিন, কারণ লিখুন, তারপর সেভ করুন।' : 'Pick the date, write the reason, then save.'}</p>
                </div>
                <button type="button" onClick={closeLeavePopup} aria-label={isBn ? 'বন্ধ করুন' : 'Close'}
                  className="p-2 rounded-full bg-white/20 border border-white/30 backdrop-blur-sm hover:bg-white/30 transition cursor-pointer shrink-0">
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="px-6 py-5 space-y-4">
              <div>
                <label className={`${labelCls} block mb-1.5`}>{isBn ? 'ছুটির তারিখ' : 'Leave Date'}</label>
                <CustomDatePicker value={newLeaveDate} isDark={isDark} label="" onChange={setNewLeaveDate} />
              </div>
              <div>
                <label className={`${labelCls} block mb-1.5`}>{isBn ? 'কারণ / বিবরণ (ঐচ্ছিক)' : 'Reason / Details (optional)'}</label>
                <textarea rows={3} value={newLeaveReason} onChange={(e) => setNewLeaveReason(e.target.value)}
                  placeholder={isBn ? 'যেমন: ব্যক্তিগত কাজ, অসুস্থতা, পারিবারিক কারণ…' : 'e.g. Personal work, sickness, family reason…'}
                  className={`${inputCls()} resize-none leading-relaxed ${isDark ? '' : '!bg-amber-50/80'}`} />
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {(isBn ? ['ব্যক্তিগত কাজ', 'অসুস্থতা', 'পারিবারিক কারণ', 'ভ্রমণ'] : ['Personal work', 'Sickness', 'Family reason', 'Travel']).map((r) => (
                    <button key={r} type="button" onClick={() => setNewLeaveReason(r)}
                      className={`px-2.5 py-1 rounded-full text-[10px] font-bold border transition cursor-pointer ${newLeaveReason === r ? 'bg-amber-500 border-amber-500 text-white shadow-sm' : isDark ? 'border-[#2C4A47] text-slate-300 hover:border-amber-400 hover:text-amber-300' : 'border-amber-200 bg-amber-50 text-amber-700 hover:border-amber-400'}`}>
                      {r}
                    </button>
                  ))}
                </div>
              </div>
              {newLeaveDate && (
                <div className={`rounded-2xl border px-4 py-3 flex items-center gap-3 ${isDark ? 'bg-[#1C3A37] border-[#2C4A47]' : 'bg-[#F4FAF8] border-[#DDE7E2]'}`}>
                  <CalendarDays className="w-5 h-5 text-amber-500 shrink-0" />
                  <p className="text-xs font-extrabold">{fmtDay(newLeaveDate, isBn)}{newLeaveReason.trim() ? <span className="block text-[11px] font-semibold text-slate-400 mt-0.5">{newLeaveReason.trim()}</span> : null}</p>
                </div>
              )}
            </div>
            <div className={`px-6 py-4 flex items-center justify-end gap-2.5 border-t rounded-b-[26px] ${isDark ? 'border-[#2C4A47] bg-[#1C3A37]/50' : 'border-slate-100 bg-slate-50/70'}`}>
              <button type="button" onClick={closeLeavePopup}
                className={`px-5 py-2.5 rounded-full text-xs font-extrabold border transition cursor-pointer hover:-translate-y-px active:scale-95 ${isDark ? 'border-[#2C4A47] text-slate-200 hover:bg-[#1C3A37]' : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'}`}>
                {isBn ? 'বাতিল' : 'Cancel'}
              </button>
              <button type="button" onClick={addLeave}
                className="px-6 py-2.5 rounded-full text-xs font-extrabold shadow-md flex items-center gap-2 cursor-pointer transition hover:brightness-110 hover:-translate-y-px active:scale-95 bg-gradient-to-r from-amber-500 to-orange-500 text-white">
                <Save className="w-4 h-4" />{isBn ? 'ছুটি সেভ করুন' : 'Save Leave'}
              </button>
            </div>
          </div>
        </div>, document.body)}
    </div>
  );
};
