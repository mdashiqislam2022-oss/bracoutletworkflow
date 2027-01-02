import DOMPurify from 'dompurify';
import React, { useState, useMemo, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useApp } from '../../context/AppContext';
import { RichTextEditor } from '../common/RichTextEditor';
import { CustomDatePicker } from '../common/CustomDatePicker';
import {
  StickyNote, ShieldCheck, Plus, Trash2, X, Calendar, Copy, Pencil,
  Search, Pin, Archive, LayoutGrid, List, Files, RotateCcw, Eye,
  Sparkles, Hash, Check, Undo2
} from 'lucide-react';

type ColorKey = 'teal' | 'amber' | 'rose' | 'sky' | 'violet' | 'mint';
const COLORS: Record<ColorKey, { dot: string; bar: string; chip: string; bn: string; en: string }> = {
  teal:   { dot: 'bg-teal-500',    bar: 'from-teal-500 to-emerald-400',   chip: 'bg-teal-500/10 text-teal-700 dark:text-teal-300',       bn: 'টিল',    en: 'Teal' },
  amber:  { dot: 'bg-amber-400',   bar: 'from-amber-400 to-yellow-300',   chip: 'bg-amber-400/15 text-amber-700 dark:text-amber-300',    bn: 'হলুদ',   en: 'Amber' },
  rose:   { dot: 'bg-rose-400',    bar: 'from-rose-400 to-pink-300',      chip: 'bg-rose-400/10 text-rose-600 dark:text-rose-300',       bn: 'গোলাপি', en: 'Rose' },
  sky:    { dot: 'bg-sky-400',     bar: 'from-sky-400 to-cyan-300',       chip: 'bg-sky-400/10 text-sky-700 dark:text-sky-300',          bn: 'আকাশি',  en: 'Sky' },
  violet: { dot: 'bg-violet-400',  bar: 'from-violet-400 to-purple-300',  chip: 'bg-violet-400/10 text-violet-700 dark:text-violet-300', bn: 'বেগুনি', en: 'Violet' },
  mint:   { dot: 'bg-emerald-400', bar: 'from-emerald-400 to-lime-300',   chip: 'bg-emerald-400/10 text-emerald-700 dark:text-emerald-300', bn: 'সবুজ', en: 'Mint' },
};
const COLOR_KEYS = Object.keys(COLORS) as ColorKey[];

interface Prefs { pinned: string[]; archived: string[]; colors: Record<string, ColorKey>; view: 'grid' | 'list'; sort: 'newest' | 'oldest' | 'title'; }

const stripHtml = (html: string) => {
  const el = document.createElement('div');
  el.innerHTML = DOMPurify.sanitize(html || '');
  return (el.textContent || '').replace(/\s+/g, ' ').trim();
};
const wordCount = (html: string) => { const t = stripHtml(html); return t ? t.split(' ').length : 0; };

export const NoteAndRuleView: React.FC = () => {
  const { currentUser, notes, rules, addNote, updateNote, deleteNote, showToast, userPreferences } = useApp();
  const isDark = (userPreferences.theme === 'dark' || userPreferences.theme === 'sapphire');
  const isBn = userPreferences.language === 'bn';
  const L = (bn: string, en: string) => (isBn ? bn : en);

  const cardBg = isDark ? 'bg-[#122E2B] border-[#1E3A37]' : 'bg-white border-[#DDE7E2]';
  const inputBg = isDark ? 'bg-[#0A2422] border-[#2C4A47] text-slate-100' : 'bg-white border-[#DDE7E2] text-slate-900';
  const muted = isDark ? 'text-slate-400' : 'text-slate-500';

  const storageKey = `note-prefs-${currentUser?.id || 'guest'}`;
  const [prefs, setPrefs] = useState<Prefs>(() => {
    try { const raw = localStorage.getItem(storageKey); if (raw) return { pinned: [], archived: [], colors: {}, view: 'grid', sort: 'newest', ...JSON.parse(raw) }; } catch { /* ignore */ }
    return { pinned: [], archived: [], colors: {}, view: 'grid', sort: 'newest' };
  });
  useEffect(() => { try { localStorage.setItem(storageKey, JSON.stringify(prefs)); } catch { /* ignore */ } }, [prefs, storageKey]);

  const [activeTab, setActiveTab] = useState<'NOTE' | 'RULES'>('NOTE');
  const [showAddForm, setShowAddForm] = useState(false);
  const [title, setTitle] = useState('');
  const [contentHtml, setContentHtml] = useState('');
  const [noteDate, setNoteDate] = useState(new Date().toISOString().slice(0, 10));
  const [formColor, setFormColor] = useState<ColorKey>('teal');
  // Dashboard Add Entry launcher: auto-open the New Note editor on arrival.
  useEffect(() => {
    if (sessionStorage.getItem('pending-entry-action') === 'note') {
      sessionStorage.removeItem('pending-entry-action');
      setActiveTab('NOTE');
      setEditingNoteId(null);
      setTitle('');
      setContentHtml('');
      setNoteDate(new Date().toISOString().slice(0, 10));
      setFormColor('teal');
      setShowAddForm(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [viewNoteId, setViewNoteId] = useState<string | null>(null);
  const [closingPreview, setClosingPreview] = useState(false);
  const closePreview = () => { setClosingPreview(true); window.setTimeout(() => { setViewNoteId(null); setClosingPreview(false); }, 210); };
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [closingForm, setClosingForm] = useState(false);
  const closeForm = () => {
    setClosingForm(true);
    window.setTimeout(() => {
      setShowAddForm(false); setClosingForm(false); setEditingNoteId(null);
      setTitle(''); setContentHtml(''); setNoteDate(new Date().toISOString().slice(0, 10)); setFormColor('teal');
    }, 210);
  };
  const [undoNote, setUndoNote] = useState<(typeof notes)[number] | null>(null);
  const [undoSeconds, setUndoSeconds] = useState(10);
  const undoTimerRef = useRef<number | null>(null);
  useEffect(() => {
    if (!undoNote) return;
    const interval = window.setInterval(() => setUndoSeconds((prev) => Math.max(0, prev - 1)), 1000);
    return () => window.clearInterval(interval);
  }, [undoNote]);
  const handleDeleteNote = (id: string) => {
    const deleted = notes.find((n) => n.id === id);
    deleteNote(id);
    setDeleteTargetId(null); setViewNoteId(null);
    if (deleted) {
      setUndoNote(deleted); setUndoSeconds(10);
      if (undoTimerRef.current) window.clearTimeout(undoTimerRef.current);
      undoTimerRef.current = window.setTimeout(() => setUndoNote(null), 10000);
    }
  };
  const handleUndoDelete = () => {
    if (!undoNote) return;
    const deleted = undoNote;
    setUndoNote(null);
    if (undoTimerRef.current) window.clearTimeout(undoTimerRef.current);
    const rec = addNote({ title: deleted.title, contentHtml: deleted.contentHtml, noteDate: deleted.noteDate });
    if (rec?.id) {
      // Carry pin/archive/color prefs over to the restored note's new id.
      setPrefs((p) => ({
        ...p,
        pinned: p.pinned.includes(deleted.id) ? [...p.pinned.filter((x) => x !== deleted.id), rec.id] : p.pinned,
        archived: p.archived.includes(deleted.id) ? [...p.archived.filter((x) => x !== deleted.id), rec.id] : p.archived,
        colors: { ...p.colors, [rec.id]: p.colors[deleted.id] || 'teal' },
      }));
    }
    showToast({ message: L('নোটটি ফিরিয়ে আনা হয়েছে', 'Note restored'), type: 'success' });
  };
  const [query, setQuery] = useState('');
  const [colorFilter, setColorFilter] = useState<ColorKey | 'all' | 'pinned'>('all');
  const [showArchived, setShowArchived] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);

  const scrollToList = () => {
    // Wait a tick so the tab/filter change has rendered before scrolling.
    window.setTimeout(() => listRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
  };

  const colorOf = (id: string): ColorKey => prefs.colors[id] || 'teal';

  const myNotes = useMemo(() => notes.filter((n) => !currentUser || n.userId === currentUser.id), [notes, currentUser]);

  const visibleNotes = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = myNotes.filter((n) => (showArchived ? prefs.archived.includes(n.id) : !prefs.archived.includes(n.id)));
    if (colorFilter === 'pinned') list = list.filter((n) => prefs.pinned.includes(n.id));
    else if (colorFilter !== 'all') list = list.filter((n) => colorOf(n.id) === colorFilter);
    if (q) list = list.filter((n) => n.title.toLowerCase().includes(q) || stripHtml(n.contentHtml).toLowerCase().includes(q));
    const sorted = [...list].sort((a, b) => {
      if (prefs.sort === 'title') return a.title.localeCompare(b.title);
      const d = new Date(a.noteDate).getTime() - new Date(b.noteDate).getTime();
      return prefs.sort === 'oldest' ? d : -d;
    });
    // pinned first (stable)
    return [...sorted.filter((n) => prefs.pinned.includes(n.id)), ...sorted.filter((n) => !prefs.pinned.includes(n.id))];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [myNotes, query, colorFilter, showArchived, prefs]);

  const myRules = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rules
      .filter((r) => currentUser && r.outletIds.includes(currentUser.outletId))
      .filter((r) => !q || r.title.toLowerCase().includes(q) || stripHtml(r.contentHtml).toLowerCase().includes(q))
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [rules, currentUser, query]);

  const toggleIn = (key: 'pinned' | 'archived', id: string) =>
    setPrefs((p) => ({ ...p, [key]: p[key].includes(id) ? p[key].filter((x) => x !== id) : [...p[key], id] }));

  const handleSaveNote = () => {
    if (!title.trim() || !contentHtml.trim()) return;
    if (editingNoteId) {
      updateNote(editingNoteId, { title: title.trim(), contentHtml, noteDate });
      setPrefs((p) => ({ ...p, colors: { ...p.colors, [editingNoteId]: formColor } }));
    } else {
      const rec = addNote({ title: title.trim(), contentHtml, noteDate });
      if (rec?.id) setPrefs((p) => ({ ...p, colors: { ...p.colors, [rec.id]: formColor } }));
    }
    closeForm();
  };

  const handleEditNote = (n: (typeof myNotes)[number]) => {
    setEditingNoteId(n.id); setTitle(n.title); setContentHtml(n.contentHtml);
    setNoteDate(n.noteDate); setFormColor(colorOf(n.id)); setShowAddForm(true);
  };

  const handleCopyNote = async (n: (typeof myNotes)[number]) => {
    try { await navigator.clipboard.writeText(`${n.title}\n\n${stripHtml(n.contentHtml)}`); showToast({ message: L('নোট কপি হয়েছে!', 'Note copied!'), type: 'success' }); }
    catch { showToast({ message: L('কপি করা যায়নি', 'Copy failed'), type: 'error' }); }
  };

  const handleDuplicate = (n: (typeof myNotes)[number]) => {
    const rec = addNote({ title: `${n.title} (${L('কপি', 'Copy')})`, contentHtml: n.contentHtml, noteDate: n.noteDate });
    if (rec?.id) setPrefs((p) => ({ ...p, colors: { ...p.colors, [rec.id]: colorOf(n.id) } }));
    showToast({ message: L('নোটের কপি তৈরি হয়েছে', 'Note duplicated'), type: 'success' });
  };

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString(isBn ? 'bn-BD' : 'en-US', { day: 'numeric', month: 'long', year: 'numeric' });
  };

  const stats = [
    {
      id: 'total', tint: 'linear-gradient(135deg,rgba(45,212,191,0.38),rgba(16,185,129,0.18))', accent: '#5EEAD4', chip: 'bg-teal-400',
      label: L('মোট নোট', 'Total Notes'),
      value: myNotes.filter((n) => !prefs.archived.includes(n.id)).length,
      active: activeTab === 'NOTE' && !showArchived && colorFilter === 'all',
      onClick: () => { setActiveTab('NOTE'); setColorFilter('all'); setShowArchived(false); setQuery(''); scrollToList(); },
    },
    {
      id: 'pinned', tint: 'linear-gradient(135deg,rgba(251,191,36,0.42),rgba(245,158,11,0.18))', accent: '#FCD34D', chip: 'bg-amber-400',
      label: L('পিন করা', 'Pinned'),
      value: myNotes.filter((n) => prefs.pinned.includes(n.id) && !prefs.archived.includes(n.id)).length,
      active: activeTab === 'NOTE' && !showArchived && colorFilter === 'pinned',
      onClick: () => { setActiveTab('NOTE'); setColorFilter('pinned'); setShowArchived(false); setQuery(''); scrollToList(); },
    },
    {
      id: 'archived', tint: 'linear-gradient(135deg,rgba(56,189,248,0.40),rgba(14,165,233,0.18))', accent: '#7DD3FC', chip: 'bg-sky-400',
      label: L('আর্কাইভ', 'Archived'),
      value: myNotes.filter((n) => prefs.archived.includes(n.id)).length,
      active: activeTab === 'NOTE' && showArchived,
      onClick: () => { setActiveTab('NOTE'); setColorFilter('all'); setShowArchived(true); setQuery(''); scrollToList(); },
    },
    {
      id: 'rules', tint: 'linear-gradient(135deg,rgba(167,139,250,0.42),rgba(139,92,246,0.20))', accent: '#C4B5FD', chip: 'bg-violet-400',
      label: L('নিয়মাবলি', 'Rules'),
      value: myRules.length,
      active: activeTab === 'RULES',
      onClick: () => { setActiveTab('RULES'); setQuery(''); scrollToList(); },
    },
  ];

  const iconBtn = 'p-1.5 rounded-lg text-slate-400 hover:text-teal-600 hover:bg-teal-500/10 transition';

  return (
    <div className="space-y-4 md:space-y-5 animate-tab-fade" style={{ fontFamily: "'Manrope','Hind Siliguri','Noto Sans Bengali',sans-serif" }}>
      {/* Hero header */}
      <div data-font-area="note-rule-hero" className="relative overflow-hidden rounded-3xl p-5 md:p-6 text-white shadow-lg shadow-teal-900/20"
        style={{ background: 'linear-gradient(120deg,#0E4A45 0%,#0B5E52 45%,#0F766E 100%)' }}>
        <div className="pointer-events-none absolute -right-10 -top-16 h-48 w-48 rounded-full bg-teal-300/20 blur-2xl" />
        <div className="pointer-events-none absolute -left-8 -bottom-20 h-44 w-44 rounded-full bg-emerald-300/15 blur-2xl" />
        <div className="relative flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.18em] text-teal-100/80">
              <Sparkles size={13} /> {L('আউটলেট নোটবুক', 'Outlet Notebook')}
            </div>
            <h2 className="mt-1.5 text-2xl font-extrabold tracking-tight" style={{ fontFamily: "'Sora','Hind Siliguri',sans-serif" }}>
              {activeTab === 'NOTE' ? L('আমার নোটসমূহ', 'My Notes') : L('আউটলেটের নিয়মাবলি', 'Outlet Rules')}
            </h2>
            <p className="mt-1 text-sm text-teal-50/85">{L('গুরুত্বপূর্ণ তথ্য, কন্টাক্ট আর নিয়ম — সব এক জায়গায়।', 'Important info, contacts and rules — all in one place.')}</p>
          </div>
          <div className="flex items-center gap-1 p-1 rounded-2xl bg-white/15 backdrop-blur border border-white/20">
            {(['NOTE', 'RULES'] as const).map((t) => (
              <button key={t} onClick={() => setActiveTab(t)}
                className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-extrabold transition-all ${activeTab === t ? 'bg-white text-[#0B3B39] shadow' : 'text-white/85 hover:bg-white/10'}`}>
                {t === 'NOTE' ? <StickyNote size={14} /> : <ShieldCheck size={14} />}
                {t === 'NOTE' ? L('নোট', 'Notes') : L('নিয়মাবলি', 'Rules')}
              </button>
            ))}
          </div>
        </div>
        <div className="relative mt-5 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {stats.map((s) => (
            <button key={s.id} type="button" onClick={s.onClick} aria-pressed={s.active}
              title={s.label}
              className={`relative overflow-hidden rounded-2xl backdrop-blur border px-4 py-3 text-left cursor-pointer transition-all duration-300 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 ${s.active ? 'border-white ring-2 ring-white shadow-xl shadow-teal-950/30 scale-[1.02]' : 'border-white/25 hover:border-white/60 shadow-md shadow-teal-950/10'}`}
              style={{ background: s.active ? 'linear-gradient(135deg,#FFFFFF 0%,#F0FDF9 100%)' : s.tint }}>
              <span className={`absolute right-3 top-3 flex h-5 w-5 items-center justify-center rounded-full transition-all duration-300 ${s.active ? `${s.chip} text-white shadow` : 'bg-white/20'}`} aria-hidden="true">
                {s.active ? <Check size={12} strokeWidth={3.5} /> : <span className="h-1.5 w-1.5 rounded-full" style={{ background: s.accent }} />}
              </span>
              <div className={`text-xl font-extrabold tabular-nums ${s.active ? 'text-[#0B3B39]' : 'text-white'}`}>{s.value}</div>
              <div className={`text-[11px] font-bold ${s.active ? 'text-teal-700' : 'text-white/90'}`}>{s.label}</div>
              <span className="absolute inset-x-0 bottom-0 h-1" style={{ background: s.accent, opacity: s.active ? 1 : 0.55 }} aria-hidden="true" />
            </button>
          ))}
        </div>
      </div>

      {/* Toolbar */}
      <div ref={listRef} data-font-area="note-rule-toolbar" className={`scroll-mt-24 rounded-3xl border p-3.5 md:p-4 ${cardBg} shadow-sm`}>
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[200px]">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input value={query} onChange={(e) => setQuery(e.target.value)}
              placeholder={activeTab === 'NOTE' ? L('নোট খুঁজুন… (শিরোনাম বা লেখা)', 'Search notes… (title or text)') : L('নিয়ম খুঁজুন…', 'Search rules…')}
              className={`w-full rounded-2xl border py-2.5 pl-10 pr-9 text-sm outline-none focus:ring-2 focus:ring-teal-500/40 focus:border-teal-500 transition ${inputBg}`} />
            {query && <button onClick={() => setQuery('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600" aria-label={L('মুছুন', 'Clear')}><X size={15} /></button>}
          </div>
          {activeTab === 'NOTE' && (
            <>
              <select value={prefs.sort} onChange={(e) => setPrefs((p) => ({ ...p, sort: e.target.value as Prefs['sort'] }))}
                className={`rounded-2xl border px-3 py-2.5 text-xs font-bold outline-none cursor-pointer ${inputBg}`} aria-label={L('সাজান', 'Sort')}>
                <option value="newest">{L('নতুন আগে', 'Newest first')}</option>
                <option value="oldest">{L('পুরনো আগে', 'Oldest first')}</option>
                <option value="title">{L('শিরোনাম (A–Z)', 'Title (A–Z)')}</option>
              </select>
              <div className={`flex p-1 rounded-2xl border ${inputBg}`}>
                <button onClick={() => setPrefs((p) => ({ ...p, view: 'grid' }))} aria-label={L('গ্রিড ভিউ', 'Grid view')}
                  className={`p-2 rounded-xl transition ${prefs.view === 'grid' ? 'bg-gradient-to-r from-[#0B3B39] to-[#0F766E] text-white shadow' : 'text-slate-400'}`}><LayoutGrid size={15} /></button>
                <button onClick={() => setPrefs((p) => ({ ...p, view: 'list' }))} aria-label={L('লিস্ট ভিউ', 'List view')}
                  className={`p-2 rounded-xl transition ${prefs.view === 'list' ? 'bg-gradient-to-r from-[#0B3B39] to-[#0F766E] text-white shadow' : 'text-slate-400'}`}><List size={15} /></button>
              </div>
              <button onClick={() => { setEditingNoteId(null); setTitle(''); setContentHtml(''); setNoteDate(new Date().toISOString().slice(0, 10)); setFormColor('teal'); setShowAddForm(true); }}
                className="flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-gradient-to-r from-[#0B3B39] to-[#0F766E] text-white text-xs font-extrabold shadow-md shadow-teal-900/25 hover:shadow-lg hover:-translate-y-px transition-all">
                <Plus size={15} /> {L('নতুন নোট', 'Add Note')}
              </button>
            </>
          )}
        </div>
        {activeTab === 'NOTE' && (
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            <button onClick={() => { setColorFilter('all'); setShowArchived(false); }}
              className={`px-3 py-1.5 rounded-full text-[11px] font-extrabold transition ${colorFilter === 'all' && !showArchived ? 'bg-[#0B3B39] text-white' : `${isDark ? 'bg-white/5' : 'bg-slate-100'} ${muted}`}`}>{L('সব', 'All')}</button>
            <button onClick={() => { setColorFilter('pinned'); setShowArchived(false); }}
              className={`flex items-center gap-1 px-3 py-1.5 rounded-full text-[11px] font-extrabold transition ${colorFilter === 'pinned' && !showArchived ? 'bg-[#0B3B39] text-white' : `${isDark ? 'bg-white/5' : 'bg-slate-100'} ${muted}`}`}><Pin size={11} /> {L('পিন করা', 'Pinned')}</button>
            {COLOR_KEYS.map((c) => (
              <button key={c} onClick={() => { setColorFilter(c); setShowArchived(false); }}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-extrabold transition ${colorFilter === c && !showArchived ? 'bg-[#0B3B39] text-white' : `${isDark ? 'bg-white/5' : 'bg-slate-100'} ${muted}`}`}>
                <span className={`h-2.5 w-2.5 rounded-full ${COLORS[c].dot}`} /> {L(COLORS[c].bn, COLORS[c].en)}
              </button>
            ))}
            <button onClick={() => setShowArchived((v) => !v)}
              className={`ml-auto flex items-center gap-1 px-3 py-1.5 rounded-full text-[11px] font-extrabold transition ${showArchived ? 'bg-amber-500 text-white' : `${isDark ? 'bg-white/5' : 'bg-slate-100'} ${muted}`}`}>
              <Archive size={11} /> {L('আর্কাইভ', 'Archived')} ({myNotes.filter((n) => prefs.archived.includes(n.id)).length})
            </button>
          </div>
        )}
      </div>

      {/* Editor popup — portal to body, full-viewport backdrop like Courier */}
      {activeTab === 'NOTE' && showAddForm && createPortal(
        <div className={`fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-6 bg-slate-950/55 backdrop-blur-sm ${closingForm ? 'note-backdrop-closing' : 'note-backdrop'}`}
          onClick={(e) => { if (e.target === e.currentTarget) closeForm(); }}>
        <div className={`w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-[26px] border p-4 md:p-5 space-y-3.5 shadow-2xl ${closingForm ? 'note-panel-closing' : 'note-panel'} ${cardBg}`}>
          <div className="flex items-center justify-between">
            <span className={`text-sm font-extrabold flex items-center gap-2 ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>
              <span className={`h-3 w-3 rounded-full ${COLORS[formColor].dot}`} />
              {editingNoteId ? L('নোট সম্পাদনা করুন', 'Edit Note') : L('নতুন নোট', 'New Note')}
            </span>
            <button onClick={closeForm} className={iconBtn} aria-label={L('বন্ধ করুন', 'Close')}><X size={16} /></button>
          </div>
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder={L('নোটের শিরোনাম', 'Note title')}
            className={`w-full rounded-2xl border px-4 py-3 text-sm font-bold outline-none focus:ring-2 focus:ring-teal-500/40 focus:border-teal-500 transition ${inputBg}`} />
          <div className="flex flex-wrap items-end gap-4">
            <div className="w-[220px]"><CustomDatePicker value={noteDate} onChange={setNoteDate} label={L('নোটের তারিখ', 'Note Date')} isDark={isDark} /></div>
            <div>
              <div className={`text-[11px] font-extrabold mb-1.5 ${muted}`}>{L('রঙের ট্যাগ', 'Color tag')}</div>
              <div className="flex gap-1.5">
                {COLOR_KEYS.map((c) => (
                  <button key={c} onClick={() => setFormColor(c)} title={L(COLORS[c].bn, COLORS[c].en)} aria-label={L(COLORS[c].bn, COLORS[c].en)}
                    className={`h-7 w-7 rounded-full ${COLORS[c].dot} flex items-center justify-center text-white transition-transform hover:scale-110 ${formColor === c ? 'ring-2 ring-offset-2 ring-teal-600 scale-110' : ''}`}>
                    {formColor === c && <Check size={13} />}
                  </button>
                ))}
              </div>
            </div>
            <div className={`ml-auto text-[11px] font-bold ${muted} flex items-center gap-1`}><Hash size={12} /> {wordCount(contentHtml)} {L('শব্দ', 'words')}</div>
          </div>
          <RichTextEditor value={contentHtml} onChange={setContentHtml} placeholder={L('এখানে আপনার নোট লিখুন...', 'Write your note here...')} isDark={isDark} />
          <button onClick={handleSaveNote} disabled={!title.trim() || !contentHtml.trim()}
            className="w-full py-3 rounded-2xl bg-gradient-to-r from-[#0B3B39] to-[#0F766E] text-white text-sm font-extrabold shadow-md shadow-teal-900/25 disabled:opacity-40 hover:shadow-lg transition">
            {editingNoteId ? L('নোট আপডেট করুন', 'Update Note') : L('নোট সংরক্ষণ করুন', 'Save Note')}
          </button>
        </div>
        </div>,
        document.body
      )}

      {/* Notes */}
      {activeTab === 'NOTE' && (
        visibleNotes.length === 0 ? (
          <div className={`rounded-3xl border border-dashed p-12 text-center ${cardBg}`}>
            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-500/10 text-teal-600"><StickyNote size={26} /></div>
            <div className={`font-extrabold ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>
              {showArchived ? L('আর্কাইভ খালি', 'Archive is empty') : query ? L('কোনো নোট মেলেনি', 'No matching notes') : L('এখনো কোনো নোট নেই', 'No notes yet')}
            </div>
            <p className={`mt-1 text-sm ${muted}`}>{query ? L('অন্য শব্দ দিয়ে খুঁজে দেখুন।', 'Try a different search.') : L('উপরের “নতুন নোট” বাটনে প্রথম নোটটি যোগ করুন।', 'Add your first note with the button above.')}</p>
          </div>
        ) : (
          <div data-font-area="note-rule-notes" className={prefs.view === 'grid' ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4' : 'space-y-3'}>
            {visibleNotes.map((n, idx) => {
              const c = COLORS[colorOf(n.id)];
              const pinned = prefs.pinned.includes(n.id);
              return (
                <article key={n.id} onClick={() => setViewNoteId(n.id)}
                  className={`group relative overflow-hidden rounded-3xl border cursor-pointer transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-teal-900/10 animate-dashboard-card ${cardBg} ${prefs.view === 'list' ? 'flex' : ''}`}
                  style={{ animationDelay: `${Math.min(idx, 8) * 60}ms` }}>
                  <div className={`bg-gradient-to-r ${c.bar} ${prefs.view === 'list' ? 'w-1.5 shrink-0' : 'h-1.5'}`} style={prefs.view === 'list' ? { backgroundImage: undefined } : undefined} />
                  <div className="flex-1 min-w-0 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className={`font-extrabold truncate flex items-center gap-1.5 ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>
                          {pinned && <Pin size={13} className="text-teal-600 shrink-0 fill-teal-600" />}{n.title}
                        </h3>
                        <div className={`text-[11px] flex items-center gap-1 mt-1 ${muted}`}><Calendar size={11} /> {formatDate(n.noteDate)}</div>
                      </div>
                      <div className="flex items-center shrink-0 opacity-70 group-hover:opacity-100 transition" onClick={(e) => e.stopPropagation()}>
                        <button onClick={() => toggleIn('pinned', n.id)} className={`${iconBtn} ${pinned ? 'text-teal-600' : ''}`} title={pinned ? L('পিন খুলুন', 'Unpin') : L('পিন করুন', 'Pin')}><Pin size={14} className={pinned ? 'fill-teal-600' : ''} /></button>
                        <button onClick={() => handleCopyNote(n)} className={iconBtn} title={L('কপি করুন', 'Copy')}><Copy size={14} /></button>
                        <button onClick={() => handleDuplicate(n)} className={iconBtn} title={L('ডুপ্লিকেট করুন', 'Duplicate')}><Files size={14} /></button>
                        <button onClick={() => handleEditNote(n)} className={iconBtn} title={L('সম্পাদনা করুন', 'Edit')}><Pencil size={14} /></button>
                        <button onClick={() => toggleIn('archived', n.id)} className={iconBtn} title={showArchived ? L('ফিরিয়ে আনুন', 'Restore') : L('আর্কাইভ করুন', 'Archive')}>
                          {showArchived ? <RotateCcw size={14} /> : <Archive size={14} />}
                        </button>
                        <button onClick={() => setDeleteTargetId(n.id)} className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 transition" title={L('মুছে ফেলুন', 'Delete')}><Trash2 size={14} /></button>
                      </div>
                    </div>
                    <div className={`text-sm mt-2.5 leading-relaxed break-words ${prefs.view === 'grid' ? 'line-clamp-4' : 'line-clamp-2'} ${isDark ? 'text-slate-300' : 'text-slate-700'}`}
                      dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(n.contentHtml || '') }} />
                    <div className="mt-3 flex items-center gap-2">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${c.chip}`}>{L(c.bn, c.en)}</span>
                      <span className={`text-[11px] font-bold ${muted} flex items-center gap-1`}><Hash size={11} /> {wordCount(n.contentHtml)} {L('শব্দ', 'words')}</span>
                      <span className="ml-auto text-[11px] font-extrabold text-teal-600 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition"><Eye size={12} /> {L('দেখুন', 'View')}</span>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )
      )}

      {/* Rules */}
      {activeTab === 'RULES' && (
        myRules.length === 0 ? (
          <div className={`rounded-3xl border border-dashed p-12 text-center ${cardBg}`}>
            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-500/10 text-teal-600"><ShieldCheck size={26} /></div>
            <div className={`font-extrabold ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>{L('কোনো নিয়ম পাওয়া যায়নি', 'No rules found')}</div>
            <p className={`mt-1 text-sm ${muted}`}>{L('আপনার আউটলেটের জন্য এখনো কোনো নিয়ম নির্ধারণ করা হয়নি।', 'No rules have been set for your outlet yet.')}</p>
          </div>
        ) : (
          <div className="space-y-3">
            {myRules.map((r, idx) => (
              <article key={r.id} className={`relative overflow-hidden rounded-3xl border p-4 md:p-5 shadow-sm animate-dashboard-card ${cardBg}`} style={{ animationDelay: `${Math.min(idx, 8) * 60}ms` }}>
                <div className="absolute left-0 top-0 h-full w-1.5 bg-gradient-to-b from-teal-500 to-emerald-400" />
                <div className="flex items-center justify-between flex-wrap gap-2 pl-2">
                  <h3 className={`font-extrabold ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>{r.title}</h3>
                  <span className="text-[10px] font-extrabold px-2.5 py-1 rounded-full bg-teal-600/10 text-teal-700 dark:text-teal-300">{r.sector}</span>
                </div>
                <div className={`text-[11px] flex items-center gap-1 mt-1 pl-2 ${muted}`}><Calendar size={11} /> {formatDate(r.ruleDate)}</div>
                <div className={`text-sm mt-2.5 leading-relaxed break-words pl-2 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}
                  dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(r.contentHtml || '') }} />
              </article>
            ))}
          </div>
        )
      )}

      {/* Preview modal — same style as Courier Section view popup */}
      <style>{`
        @keyframes note-backdrop-in { from { opacity: 0; } to { opacity: 1; } }
        @keyframes note-backdrop-out { from { opacity: 1; } to { opacity: 0; } }
        @keyframes note-panel-in { 0% { opacity: 0; transform: translateY(18px) scale(0.96); } 60% { opacity: 1; transform: translateY(-2px) scale(1.005); } 100% { opacity: 1; transform: translateY(0) scale(1); } }
        @keyframes note-panel-out { from { opacity: 1; transform: translateY(0) scale(1); } to { opacity: 0; transform: translateY(14px) scale(0.96); } }
        .note-backdrop { animation: note-backdrop-in 0.22s ease-out both; }
        .note-backdrop-closing { animation: note-backdrop-out 0.21s ease-in both; }
        .note-panel { animation: note-panel-in 0.32s cubic-bezier(0.22, 1, 0.36, 1) both; }
        .note-panel-closing { animation: note-panel-out 0.21s ease-in both; }
        @media (prefers-reduced-motion: reduce) { .note-backdrop, .note-backdrop-closing, .note-panel, .note-panel-closing { animation-duration: 0.01s; } }
      `}</style>
      {viewNoteId && (() => {
        const n = myNotes.find((x) => x.id === viewNoteId);
        if (!n) return null;
        const c = COLORS[colorOf(n.id)];
        const pinned = prefs.pinned.includes(n.id);
        return createPortal(
          <div className={`fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-6 bg-slate-950/55 backdrop-blur-sm ${closingPreview ? 'note-backdrop-closing' : 'note-backdrop'}`}
            onClick={(e) => { if (e.target === e.currentTarget) closePreview(); }}>
            <div className={`w-full max-w-2xl rounded-[26px] border shadow-2xl max-h-[92vh] overflow-y-auto ${closingPreview ? 'note-panel-closing' : 'note-panel'} ${isDark ? 'bg-[#16202F] border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-900'}`}>
              <div className="relative overflow-hidden px-6 pt-6 pb-5 bg-gradient-to-br from-emerald-600 via-emerald-700 to-teal-800 text-white rounded-t-[26px]">
                <div className="absolute -right-8 -top-10 w-40 h-40 rounded-full bg-white/10" />
                <div className="absolute -right-2 top-14 w-24 h-24 rounded-full bg-white/10" />
                <div className="relative flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-12 h-12 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0 backdrop-blur-sm"><StickyNote className="w-6 h-6" /></div>
                    <div className="min-w-0">
                      <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-emerald-100/90">{L('নোট বিস্তারিত', 'Note Details')}</p>
                      <h2 className="text-lg sm:text-xl font-extrabold leading-tight truncate">{n.title}</h2>
                      <p className="text-xs text-emerald-50/90 mt-0.5">{formatDate(n.noteDate)}</p>
                    </div>
                  </div>
                  <button type="button" onClick={closePreview} aria-label={L('বন্ধ করুন', 'Close')} className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 border border-white/25 flex items-center justify-center cursor-pointer shrink-0 transition-colors"><X className="w-4 h-4" /></button>
                </div>
                <div className="relative flex items-center gap-2 mt-4 flex-wrap">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white text-emerald-800 text-[11px] font-extrabold shadow-sm"><span className={`w-2 h-2 rounded-full ${c.dot}`} />{L(c.bn, c.en)}</span>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/15 border border-white/25 text-[11px] font-bold backdrop-blur-sm"><Calendar className="w-3.5 h-3.5" />{formatDate(n.noteDate)}</span>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/15 border border-white/25 text-[11px] font-bold backdrop-blur-sm"><Hash className="w-3.5 h-3.5" />{wordCount(n.contentHtml)} {L('শব্দ', 'words')}</span>
                  {pinned && <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-100 text-amber-800 text-[11px] font-extrabold shadow-sm"><Pin className="w-3.5 h-3.5" />{L('পিন করা', 'Pinned')}</span>}
                </div>
              </div>
              <div className="px-5 sm:px-6 py-5">
                <div className={`rounded-2xl border px-4 py-3.5 ${isDark ? 'border-amber-500/20 bg-amber-500/5' : 'border-amber-200/80 bg-amber-50/70'}`}>
                  <p className={`flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider ${isDark ? 'text-amber-400/80' : 'text-amber-600'}`}><StickyNote className="w-3.5 h-3.5" />{L('নোট', 'Note')}</p>
                  <div className="mt-1.5 text-sm font-medium break-words leading-relaxed" dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(n.contentHtml || '') }} />
                </div>
              </div>
              <div className={`flex items-center justify-end gap-2 px-5 sm:px-6 py-4 border-t sticky bottom-0 flex-wrap ${isDark ? 'border-slate-800 bg-[#16202F]' : 'border-slate-100 bg-white'}`}>
                <button type="button" onClick={() => handleCopyNote(n)} className={`flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-bold border cursor-pointer ${isDark ? 'border-slate-700 text-slate-200 hover:bg-slate-800' : 'border-slate-200 text-slate-700 hover:bg-slate-50'}`}><Copy className="w-3.5 h-3.5" />{L('কপি', 'Copy')}</button>
                <button type="button" onClick={() => toggleIn('pinned', n.id)} className={`flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-bold border cursor-pointer ${isDark ? 'border-slate-700 text-slate-200 hover:bg-slate-800' : 'border-slate-200 text-slate-700 hover:bg-slate-50'}`}><Pin className="w-3.5 h-3.5" />{pinned ? L('পিন খুলুন', 'Unpin') : L('পিন করুন', 'Pin')}</button>
                <button type="button" onClick={() => { setViewNoteId(null); handleEditNote(n); }} className={`flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-bold border cursor-pointer ${isDark ? 'border-slate-700 text-slate-200 hover:bg-slate-800' : 'border-slate-200 text-slate-700 hover:bg-slate-50'}`}><Pencil className="w-3.5 h-3.5" />{L('সম্পাদনা', 'Edit')}</button>
                <button type="button" onClick={closePreview} className="px-5 py-2.5 rounded-full text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white shadow-md cursor-pointer">{L('বন্ধ করুন', 'Close')}</button>
              </div>
            </div>
          </div>,
          document.body
        );
      })()}

      {/* Undo delete bar — same style as Courier Section */}
      {undoNote && createPortal(
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-[9999] w-[calc(100%-2rem)] max-w-md note-panel">
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600 text-white shadow-2xl shadow-teal-600/40 border border-white/25">
            <div className="flex items-center gap-3 px-4 py-3">
              <span className="shrink-0 w-10 h-10 rounded-full bg-white text-teal-700 flex items-center justify-center text-sm font-black shadow-inner">{undoSeconds}s</span>
              <span className="flex-1 min-w-0 text-sm font-extrabold leading-snug drop-shadow-sm truncate">
                {L('নোটটি মুছে ফেলা হয়েছে', 'Note deleted')} — {undoNote.title}
              </span>
              <button type="button" onClick={() => setUndoNote(null)} className="shrink-0 p-1.5 rounded-full text-white/90 hover:bg-white/20 cursor-pointer" title={L('বন্ধ করুন', 'Dismiss')}><X className="w-4 h-4" /></button>
              <button type="button" onClick={handleUndoDelete}
                className="shrink-0 flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-black text-teal-800 bg-white hover:bg-teal-50 shadow-md cursor-pointer transition-all active:scale-[0.98] whitespace-nowrap">
                <Undo2 className="w-4 h-4" />{L('ফিরিয়ে আনুন', 'Undo')}
              </button>
            </div>
            <div className="h-1 bg-white/25">
              <div className="h-full bg-white transition-all duration-1000 ease-linear" style={{ width: `${(undoSeconds / 10) * 100}%` }} />
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Delete confirm */}
      {deleteTargetId && createPortal(
        <div className={`fixed inset-0 z-[9999] flex items-center justify-center px-4 bg-slate-950/55 backdrop-blur-sm note-backdrop`} onClick={() => setDeleteTargetId(null)}>
          <div className={`rounded-3xl border p-6 max-w-sm w-full shadow-[0_24px_60px_-24px_rgba(244,63,94,0.30)] ring-1 ring-white/60 animate-tab-fade ${cardBg}`} onClick={(e) => e.stopPropagation()}>
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-500/10 text-rose-500"><Trash2 size={22} /></div>
            <h3 className={`font-extrabold text-center ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>{L('এই নোটটি মুছে ফেলবেন?', 'Delete this note?')}</h3>
            <p className={`text-xs text-center mt-1.5 mb-5 ${muted}`}>{L('মুছে ফেলার পর ১০ সেকেন্ডের মধ্যে ফিরিয়ে আনা যাবে।', 'You can undo within 10 seconds after deleting.')}</p>
            <div className="flex gap-2">
              <button onClick={() => setDeleteTargetId(null)} className={`flex-1 py-2.5 rounded-2xl border text-xs font-extrabold ${inputBg}`}>{L('না, রেখে দিন', 'No, Keep it')}</button>
              <button onClick={() => handleDeleteNote(deleteTargetId)}
                className="flex-1 py-2.5 rounded-2xl bg-rose-500 hover:bg-rose-600 text-white text-xs font-extrabold shadow transition">{L('হ্যাঁ, মুছে ফেলুন', 'Yes, Delete')}</button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};
