import React, { useRef, useState } from 'react';
import {
  Heading,
  Bold,
  Strikethrough,
  List,
  Plus,
  Minus,
  CornerDownLeft,
  Eye,
  Edit3
} from 'lucide-react';
import { RichTextViewer } from './RichTextViewer';

interface RichTextEditorProps {
  value: string;
  onChange: (nextValue: string) => void;
  placeholder?: string;
  rows?: number;
}

export const RichTextEditor: React.FC<RichTextEditorProps> = ({
  value,
  onChange,
  placeholder = 'اكتب الوصف التفصيلي هنا... يمكنك إضافة عناوين ونقاط وتكبير الخط.',
  rows = 6,
}) => {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const [showPreview, setShowPreview] = useState(false);

  const applyWrap = (before: string, after: string, fallbackText: string) => {
    const el = textareaRef.current;
    if (!el) {
      onChange(`${value}${before}${fallbackText}${after}`);
      return;
    }
    const start = el.selectionStart ?? value.length;
    const end = el.selectionEnd ?? value.length;
    const selected = value.slice(start, end) || fallbackText;
    const updated = `${value.slice(0, start)}${before}${selected}${after}${value.slice(end)}`;
    onChange(updated);
    window.requestAnimationFrame(() => {
      el.focus();
      const cursorStart = start + before.length;
      el.setSelectionRange(cursorStart, cursorStart + selected.length);
    });
  };

  const applyLinePrefix = (prefix: string, fallbackText: string) => {
    const el = textareaRef.current;
    if (!el) {
      const sep = value.length > 0 && !value.endsWith('\n') ? '\n' : '';
      onChange(`${value}${sep}${prefix}${fallbackText}`);
      return;
    }
    const start = el.selectionStart ?? value.length;
    const end = el.selectionEnd ?? value.length;
    if (start === end) {
      const lineStart = value.lastIndexOf('\n', start - 1) + 1;
      const lineEndIdx = value.indexOf('\n', start);
      const lineEnd = lineEndIdx === -1 ? value.length : lineEndIdx;
      const currentLine = value.slice(lineStart, lineEnd);
      if (currentLine.trim().length === 0) {
        const updated = `${value.slice(0, lineStart)}${prefix}${fallbackText}${value.slice(lineEnd)}`;
        onChange(updated);
        window.requestAnimationFrame(() => {
          el.focus();
          el.setSelectionRange(lineStart + prefix.length, lineStart + prefix.length + fallbackText.length);
        });
      } else {
        const updated = `${value.slice(0, lineStart)}${prefix}${currentLine}${value.slice(lineEnd)}`;
        onChange(updated);
        window.requestAnimationFrame(() => {
          el.focus();
          el.setSelectionRange(lineStart + prefix.length, lineEnd + prefix.length);
        });
      }
      return;
    }

    const selected = value.slice(start, end);
    const prefixed = selected
      .split('\n')
      .map((line) => (line.trim().length > 0 ? `${prefix}${line}` : line))
      .join('\n');
    const updated = `${value.slice(0, start)}${prefixed}${value.slice(end)}`;
    onChange(updated);
    window.requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start, start + prefixed.length);
    });
  };

  const insertSpacing = () => {
    const el = textareaRef.current;
    if (!el) {
      onChange(`${value}\n\n`);
      return;
    }
    const start = el.selectionStart ?? value.length;
    const end = el.selectionEnd ?? value.length;
    const updated = `${value.slice(0, start)}\n\n${value.slice(end)}`;
    onChange(updated);
    window.requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + 2, start + 2);
    });
  };

  const btnCls =
    'px-2 py-1.5 rounded-lg bg-white hover:bg-stone-100 border border-stone-200 text-stone-800 text-[11px] font-bold flex items-center gap-1 transition-colors cursor-pointer';

  return (
    <div className="rounded-xl border border-stone-300 bg-white overflow-hidden focus-within:border-red-800">
      {/* Word-like Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-1.5 px-2.5 py-2 bg-stone-50 border-b border-stone-200">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => applyLinePrefix('## ', 'عنوان رئيسي')}
            className={btnCls}
            title="إضافة عنوان"
          >
            <Heading className="w-3.5 h-3.5 text-red-800" />
            <span>عنوان</span>
          </button>
          <button
            type="button"
            onClick={() => applyLinePrefix('- ', 'نقطة جديدة')}
            className={btnCls}
            title="إضافة نقاط"
          >
            <List className="w-3.5 h-3.5 text-red-800" />
            <span>نقاط</span>
          </button>
          <button
            type="button"
            onClick={() => applyWrap('**', '**', 'نص عريض')}
            className={btnCls}
            title="خط عريض"
          >
            <Bold className="w-3.5 h-3.5 text-stone-900" />
            <span>عريض</span>
          </button>
          <button
            type="button"
            onClick={() => applyWrap('~~', '~~', 'نص مشطوب')}
            className={btnCls}
            title="خط في منتصف الكلام"
          >
            <Strikethrough className="w-3.5 h-3.5 text-stone-700" />
            <span>خط وسط النص</span>
          </button>
          <button
            type="button"
            onClick={() => applyWrap('<lg>', '</lg>', 'نص كبير')}
            className={btnCls}
            title="تكبير الخط"
          >
            <Plus className="w-3 h-3 text-red-800" />
            <span>تكبير</span>
          </button>
          <button
            type="button"
            onClick={() => applyWrap('<sm>', '</sm>', 'نص صغير')}
            className={btnCls}
            title="تصغير الخط"
          >
            <Minus className="w-3 h-3 text-stone-600" />
            <span>تصغير</span>
          </button>
          <button
            type="button"
            onClick={insertSpacing}
            className={btnCls}
            title="إضافة فراغ / فقرة جديدة"
          >
            <CornerDownLeft className="w-3.5 h-3.5 text-stone-700" />
            <span>فراغ</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => setShowPreview((v) => !v)}
          className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-colors ${
            showPreview
              ? 'bg-red-800 text-white'
              : 'bg-stone-200/80 hover:bg-stone-300/70 text-stone-800'
          }`}
        >
          {showPreview ? <Edit3 className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
          <span>{showPreview ? 'تحرير' : 'معاينة'}</span>
        </button>
      </div>

      {showPreview ? (
        <div className="p-3.5 min-h-[120px] bg-[#faf8f6]">
          {value.trim() ? (
            <RichTextViewer text={value} />
          ) : (
            <p className="text-xs text-stone-400">لا يوجد نص للمعاينة بعد...</p>
          )}
        </div>
      ) : (
        <textarea
          ref={textareaRef}
          rows={rows}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-full p-3 text-xs text-stone-900 leading-relaxed focus:outline-none resize-y"
        />
      )}
    </div>
  );
};
