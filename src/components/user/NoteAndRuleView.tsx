import DOMPurify from 'dompurify';
import React, { useState, useMemo } from 'react';
import { useApp } from '../../context/AppContext';
import { RichTextEditor } from '../common/RichTextEditor';
import { CustomDatePicker } from '../common/CustomDatePicker';
import {
  StickyNote,
  ShieldCheck,
  Plus,
  Trash2,
  X,
  Calendar,
  Copy,
  Pencil
} from 'lucide-react';

export const NoteAndRuleView: React.FC = () => {
  const { currentUser, notes, rules, addNote, updateNote, deleteNote, showToast, userPreferences } = useApp();
    const isDark = userPreferences.theme === 'dark';
  const isBn = userPreferences.language === 'bn';

  const cardBg = isDark ? 'bg-[#122E2B] border-[#1E3A37]' : 'bg-white border-[#DDE7E2]';
  const inputBg = isDark
    ? 'bg-[#0A2422] border-[#2C4A47] text-slate-100'
    : 'bg-white border-[#DDE7E2] text-slate-900';

  const [activeTab, setActiveTab] = useState<'NOTE' | 'RULES'>('NOTE');
  const [showAddForm, setShowAddForm] = useState(false);
  const [title, setTitle] = useState('');
  const [contentHtml, setContentHtml] = useState('');
  const [noteDate, setNoteDate] = useState(new Date().toISOString().slice(0, 10));
      const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [viewNoteId, setViewNoteId] = useState<string | null>(null);
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);

  const myNotes = useMemo(() => {
    return notes
      .filter((n) => !currentUser || n.userId === currentUser.id)
      .sort((a, b) => new Date(b.noteDate).getTime() - new Date(a.noteDate).getTime());
  }, [notes, currentUser]);

  const myRules = useMemo(() => {
    return rules
      .filter((r) => currentUser && r.outletIds.includes(currentUser.outletId))
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [rules, currentUser]);

    const handleSaveNote = () => {
    if (!title.trim() || !contentHtml.trim()) return;
    if (editingNoteId) {
      updateNote(editingNoteId, { title: title.trim(), contentHtml, noteDate });
    } else {
      addNote({ title: title.trim(), contentHtml, noteDate });
    }
    setTitle('');
    setContentHtml('');
    setNoteDate(new Date().toISOString().slice(0, 10));
    setShowAddForm(false);
    setEditingNoteId(null);
  };

  const handleEditNote = (n: (typeof myNotes)[number]) => {
    setEditingNoteId(n.id);
    setTitle(n.title);
    setContentHtml(n.contentHtml);
    setNoteDate(n.noteDate);
    setShowAddForm(true);
  };

  const handleCopyNote = (n: (typeof myNotes)[number]) => {
    const plainText = n.contentHtml.replace(/<[^>]*>/g, '');
    navigator.clipboard.writeText(`${n.title}\n\n${plainText}`);
        showToast({
      message: isBn
        ? 'নোট ক্লিপবোর্ডে কপি হয়েছে!'
        : 'Note copied to clipboard!',
      type: 'success'
    });
  };

   const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);

    if (isNaN(d.getTime())) return dateStr;

    return d.toLocaleDateString(
      isBn ? 'bn-BD' : 'en-US',
      {
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      }
    );
  };

  return (
    <div className="space-y-4 md:space-y-6">
      <div className={`rounded-2xl border p-4 md:p-5 ${cardBg}`}>
        {/* Header with Tab Switcher */}
        <div className="flex items-center justify-between flex-wrap gap-2 mb-4">
          <h2 className={`font-bold text-lg flex items-center gap-2 ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>
            {activeTab === 'NOTE' ? <StickyNote size={20} className="text-teal-600" /> : <ShieldCheck size={20} className="text-teal-600" />}
                       {activeTab === 'NOTE'
              ? (isBn ? 'আমার নোটসমূহ' : 'My Notes')
              : (isBn ? 'আউটলেটের নিয়মাবলি' : 'Outlet Rules')}
          </h2>

          <div className={`flex items-center gap-1 p-1 rounded-xl ${isDark ? 'bg-[#0A2422]' : 'bg-[#E8F4F1]'}`}>
            <button
              onClick={() => setActiveTab('NOTE')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                activeTab === 'NOTE'
                  ? `${isDark ? 'bg-[#122E2B] text-slate-100' : 'bg-white text-slate-900'} shadow-sm`
                  : 'text-slate-400'
              }`}
            >
                            {isBn ? 'নোট' : 'Note'}
            </button>
            <button
              onClick={() => setActiveTab('RULES')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                activeTab === 'RULES'
                  ? `${isDark ? 'bg-[#122E2B] text-slate-100' : 'bg-white text-slate-900'} shadow-sm`
                  : 'text-slate-400'
              }`}
            >
                             {isBn ? 'নিয়মাবলি' : 'Rules'}
            </button>
          </div>
        </div>

        {/* ===================== NOTE TAB ===================== */}
        {activeTab === 'NOTE' && (
          <>
            {!showAddForm && (
              <button
                onClick={() => setShowAddForm(true)}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-gradient-to-r from-[#0B3B39] to-[#0F766E] text-white text-xs font-bold mb-4"
              >
                               <Plus size={14} />
                {isBn ? 'নতুন নোট যোগ করুন' : 'Add Note'}
              </button>
            )}

                        {showAddForm && (
              <div className={`rounded-xl border p-3 mb-4 space-y-3 ${inputBg}`}>
                <div className="flex items-center justify-between">
                                   <span className="text-xs font-bold">
                    {editingNoteId
                      ? (isBn ? 'নোট সম্পাদনা করুন' : 'Edit Note')
                      : (isBn ? 'নতুন নোট' : 'New Note')}
                  </span>
                  <button
                    onClick={() => {
                      setShowAddForm(false);
                      setEditingNoteId(null);
                      setTitle('');
                      setContentHtml('');
                    }}
                    className="text-slate-400"
                    title={isBn ? 'বন্ধ করুন' : 'Close'}
                    aria-label={isBn ? 'বন্ধ করুন' : 'Close'}
                  >
                    <X size={15} />
                  </button>
                </div>
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                                   placeholder={isBn ? 'নোটের শিরোনাম' : 'Note title'}
                  className={`w-full rounded-lg border px-3 py-2 text-sm ${inputBg}`}
                />
                               <div className="max-w-[220px]">
                                  <CustomDatePicker
                    value={noteDate}
                    onChange={setNoteDate}
                    label={isBn ? 'নোটের তারিখ' : 'Note Date'}
                    isDark={isDark}
                  />
                </div>
                <RichTextEditor
                  value={contentHtml}
                  onChange={setContentHtml}
                                   placeholder={
                    isBn
                      ? 'এখানে আপনার নোট লিখুন...'
                      : 'Write your note here...'
                  }
                  isDark={isDark}
                />
                               <button
                  onClick={handleSaveNote}
                  disabled={!title.trim() || !contentHtml.trim()}
                  className="w-full py-2 rounded-xl bg-gradient-to-r from-[#0B3B39] to-[#0F766E] text-white text-sm font-bold disabled:opacity-40"
                >
                                    {editingNoteId
                    ? (isBn ? 'নোট আপডেট করুন' : 'Update Note')
                    : (isBn ? 'নোট সংরক্ষণ করুন' : 'Save Note')}
                </button>
              </div>
            )}

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {myNotes.length === 0 && (
                               <div className="col-span-full text-sm text-slate-500 text-center py-10">
                  {isBn
                    ? 'এখনো কোনো নোট নেই। প্রথম নোটটি যোগ করুন।'
                    : 'No notes yet. Add your first note above.'}
                </div>
              )}
              {myNotes.map((n) => (
                <div
                  key={n.id}
                  onClick={() => setViewNoteId(n.id)}
                  className={`rounded-xl border p-3 cursor-pointer transition-all duration-200 hover:scale-[1.03] hover:shadow-lg ${inputBg}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-sm font-bold truncate">{n.title}</div>
                      <div className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                        <Calendar size={11} /> {formatDate(n.noteDate)}
                      </div>
                    </div>
                                       <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={(e) => { e.stopPropagation(); handleCopyNote(n); }}
                        className="text-slate-400 hover:text-teal-600"
                                              title={isBn ? 'নোট কপি করুন' : 'Copy note'}
                      >
                        <Copy size={14} />
                      </button>
                      <button
                        onClick={(e) => { e.stopPropagation(); handleEditNote(n); }}
                        className="text-slate-400 hover:text-teal-700"
                                               title={isBn ? 'নোট সম্পাদনা করুন' : 'Edit note'}
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        onClick={(e) => { e.stopPropagation(); setDeleteTargetId(n.id); }}
                        className="text-rose-500"
                                               title={isBn ? 'নোট মুছে ফেলুন' : 'Delete note'}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                  <div
                    className="text-sm mt-2 leading-relaxed break-words line-clamp-4"
                    dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(n.contentHtml || '') }}
                  />
                </div>
              ))}
            </div>
          </>
        )}

        {/* ===================== RULES TAB (Read-only) ===================== */}
        {activeTab === 'RULES' && (
          <div className="space-y-3">
            {myRules.length === 0 && (
                           <div className="text-sm text-slate-500 text-center py-10">
                {isBn
                  ? 'আপনার আউটলেটের জন্য এখনো কোনো নিয়ম নির্ধারণ করা হয়নি।'
                  : 'No rules have been set for your outlet yet.'}
              </div>
            )}
            {myRules.map((r) => (
              <div key={r.id} className={`rounded-xl border p-3 ${inputBg}`}>
                <div className="flex items-center justify-between flex-wrap gap-1">
                  <div className="text-sm font-bold">{r.title}</div>
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-teal-600/10 text-teal-700">
                    {r.sector}
                  </span>
                </div>
                <div className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                  <Calendar size={11} /> {formatDate(r.ruleDate)}
                </div>
                <div
                  className="text-sm mt-2 leading-relaxed break-words"
                  dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(r.contentHtml || '') }}
                />
              </div>
            ))}
          </div>
        )}
      </div>

            {/* View Note Modal */}
      {viewNoteId && (() => {
        const n = myNotes.find((x) => x.id === viewNoteId);
        if (!n) return null;
        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
            <div className={`rounded-2xl border p-5 max-w-lg w-full max-h-[80vh] overflow-y-auto ${cardBg}`}>
              <div className="flex items-start justify-between gap-2 mb-2">
                <div>
                  <h3 className={`font-bold text-base ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>{n.title}</h3>
                  <div className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                    <Calendar size={11} /> {formatDate(n.noteDate)}
                  </div>
                </div>
                <button onClick={() => setViewNoteId(null)} className="text-slate-400" title={isBn ? 'বন্ধ করুন' : 'Close'} aria-label={isBn ? 'বন্ধ করুন' : 'Close'}>
                  <X size={18} />
                </button>
              </div>
              <div
                className="text-sm leading-relaxed break-words mt-3"
                dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(n.contentHtml || '') }}
              />
            </div>
          </div>
        );
      })()}

      {/* Delete Confirmation Popup */}
      {deleteTargetId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className={`rounded-2xl border p-5 max-w-sm w-full ${cardBg}`}>
                     <h3 className={`font-bold text-sm mb-2 ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>
              {isBn ? 'এই নোটটি মুছে ফেলবেন?' : 'Delete this note?'}
            </h3>
                       <p className="text-xs text-slate-500 mb-4">
              {isBn
                ? 'এই কাজটি পূর্বাবস্থায় ফেরানো যাবে না। আপনি কি নিশ্চিত যে নোটটি মুছে ফেলতে চান?'
                : 'This action cannot be undone. Are you sure you want to delete this note?'}
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setDeleteTargetId(null)}
                className={`flex-1 py-2 rounded-xl text-xs font-bold ${inputBg}`}
              >
                                {isBn ? 'না, রেখে দিন' : 'No, Keep it'}
              </button>
              <button
                onClick={() => {
                  deleteNote(deleteTargetId);
                  setDeleteTargetId(null);
                }}
                className="flex-1 py-2 rounded-xl bg-rose-500 text-white text-xs font-bold"
              >
                               {isBn ? 'হ্যাঁ, মুছে ফেলুন' : 'Yes, Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
