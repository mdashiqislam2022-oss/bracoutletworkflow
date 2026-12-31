import React, { useRef, useState, useEffect } from 'react';
import { Bold, Italic, Strikethrough, Highlighter, Palette } from 'lucide-react';
import { useApp } from '../../context/AppContext';

const COLOR_PALETTE = [
  '#0B3B39', '#0F766E', '#0D9488', '#14B8A6', '#2DD4BF',
  '#5EEAD4', '#134E4A', '#262626', '#4B4B4B', '#5B7A76',
  '#B42318', '#B45309', '#E8F4F1', '#FFFEFA', '#FFFFFF'
];

interface RichTextEditorProps {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
  isDark: boolean;
  minHeight?: string;
}

export const RichTextEditor: React.FC<RichTextEditorProps> = ({
  value,
  onChange,
  placeholder,
  isDark,
  minHeight = '160px'
}) => {
    const { userPreferences } = useApp();
  const isBn = userPreferences.language === 'bn';

  const editorRef = useRef<HTMLDivElement>(null);
  const [showColorPalette, setShowColorPalette] = useState(false);
  const [activeColor, setActiveColor] = useState('#0B3B39');
  const savedRange = useRef<Range | null>(null);

  useEffect(() => {
    if (editorRef.current && editorRef.current.innerHTML !== value) {
      editorRef.current.innerHTML = value || '';
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const saveSelection = () => {
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0) {
      savedRange.current = sel.getRangeAt(0);
    }
  };

  const restoreSelection = () => {
    const sel = window.getSelection();
    if (sel && savedRange.current) {
      sel.removeAllRanges();
      sel.addRange(savedRange.current);
    }
  };

  const handleInput = () => {
    if (editorRef.current) {
      onChange(editorRef.current.innerHTML);
    }
  };

  const applyCommand = (command: string, arg?: string) => {
    editorRef.current?.focus();
    restoreSelection();
    document.execCommand(command, false, arg);
    handleInput();
  };

  const inputBg = isDark
    ? 'bg-[#062B29] border-[#24443F] text-[#E8F4F1]'
    : 'bg-[#FFFEFA] border-[#DCEFEA] text-[#0B2422]';

  const toolbarBtn = `p-1.5 rounded-lg text-xs font-bold transition ${
    isDark ? 'hover:bg-[#24443F] text-[#BFE0D8]' : 'hover:bg-[#DCEFEA] text-[#3F5F5B]'
  }`;

  return (
    <div className={`rounded-xl border ${inputBg}`}>
      {/* Toolbar */}
      <div className={`flex items-center gap-1 px-2 py-1.5 border-b ${isDark ? 'border-[#24443F]' : 'border-[#DCEFEA]'} relative`}>
        <button
          type="button"
          onMouseDown={(e) => { e.preventDefault(); saveSelection(); }}
          onClick={() => applyCommand('bold')}
          className={toolbarBtn}
                   title={isBn ? 'বোল্ড (গাঢ় লেখা)' : 'Bold'}
        >
          <Bold size={14} />
        </button>
        <button
          type="button"
          onMouseDown={(e) => { e.preventDefault(); saveSelection(); }}
          onClick={() => applyCommand('italic')}
          className={toolbarBtn}
                   title={isBn ? 'ইটালিক (বাঁকা লেখা)' : 'Italic'}
        >
          <Italic size={14} />
        </button>
        <button
          type="button"
          onMouseDown={(e) => { e.preventDefault(); saveSelection(); }}
          onClick={() => applyCommand('strikeThrough')}
          className={toolbarBtn}
                  title={isBn ? 'লেখার মাঝখানে দাগ দিন' : 'Cut / Strikethrough'}
        >
          <Strikethrough size={14} />
        </button>
        <button
          type="button"
          onMouseDown={(e) => { e.preventDefault(); saveSelection(); }}
          onClick={() => applyCommand('hiliteColor', '#99F6E4')}
          className={toolbarBtn}
                  title={isBn ? 'লেখা হাইলাইট করুন' : 'Highlight'}
        >
          <Highlighter size={14} />
        </button>

        <div className="w-px h-4 bg-[#7FA8A2]/30 mx-1" />

        {/* Color Picker */}
        <button
          type="button"
          onMouseDown={(e) => { e.preventDefault(); saveSelection(); }}
          onClick={() => setShowColorPalette((v) => !v)}
          className="flex items-center gap-1 p-1 rounded-lg"
                   title={isBn ? 'লেখার রং পরিবর্তন করুন' : 'Text Color'}
        >
          <Palette size={13} className={isDark ? 'text-[#BFE0D8]' : 'text-[#3F5F5B]'} />
          <span
            className="w-4 h-4 rounded border border-[#7FA8A2]"
            style={{ backgroundColor: activeColor }}
          />
        </button>

        {showColorPalette && (
          <div className={`absolute z-30 top-full left-0 mt-1 p-2 rounded-xl border shadow-lg grid grid-cols-5 gap-1.5 ${inputBg}`}>
            {COLOR_PALETTE.map((color) => (
              <button
                key={color}
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  setActiveColor(color);
                  applyCommand('foreColor', color);
                  setShowColorPalette(false);
                }}
                className="w-6 h-6 rounded-full border border-[#7FA8A2]"
                title={isBn ? `রং নির্বাচন করুন: ${color}` : `Select color ${color}`}
                aria-label={isBn ? `রং নির্বাচন করুন: ${color}` : `Select color ${color}`}
                style={{ backgroundColor: color }}
              />
            ))}
          </div>
        )}
      </div>

      {/* Editable Area */}
      <div
        ref={editorRef}
        contentEditable
        onInput={handleInput}
        onMouseUp={saveSelection}
        onKeyUp={saveSelection}
               data-placeholder={placeholder || (isBn ? 'এখানে লিখুন...' : 'Write here...')}
        className="rich-text-editable px-3 py-2 text-sm outline-none overflow-y-auto"
        style={{ minHeight }}
        suppressContentEditableWarning
      />
      <style>{`
        .rich-text-editable:empty:before {
          content: attr(data-placeholder);
          color: #7FA8A2;
          pointer-events: none;
        }
      `}</style>
    </div>
  );
};
