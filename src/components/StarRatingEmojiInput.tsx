import React, { useState } from 'react';
import { Star, Send, CheckCircle2, AlertCircle } from 'lucide-react';
import { CaseProduct, Review } from '../types/store';

export interface StarRatingMeta {
  value: 1 | 2 | 3 | 4 | 5;
  emoji: string;
  label: string;
  hint: string;
}

export const RATING_EMOJI_SCALE: StarRatingMeta[] = [
  { value: 1, emoji: '😞', label: 'مخيبة للآمال', hint: 'لم تلبِّ التوقعات' },
  { value: 2, emoji: '😐', label: 'أقل من المتوقع', hint: 'مقبولة لكن فيها ملاحظات' },
  { value: 3, emoji: '🙂', label: 'جيدة وممتعة', hint: 'تجربة لطيفة وتستحق التجربة' },
  { value: 4, emoji: '😄', label: 'تجربة رائعة جداً', hint: 'حبكة قوية وأدلة متقنة' },
  { value: 5, emoji: '🤩', label: 'تجربة استثنائية ومشوّقة', hint: 'كأننا في مسرح جريمة حقيقي!' },
];

export const CASE_FEEDBACK_ASPECTS: string[] = [
  'حبكة القصة مشوّقة',
  'جودة الأدلة والطباعة',
  'تحدي وغموض ممتاز',
  'مناسبة للأصدقاء والعائلة',
  'توصيل / تسليم سريع',
  'ألغاز ذكية ومحيرة',
];

export function getEmojiForRating(rating: number): StarRatingMeta {
  const clamped = Math.min(5, Math.max(1, Math.round(rating || 5))) as 1 | 2 | 3 | 4 | 5;
  return RATING_EMOJI_SCALE.find((r) => r.value === clamped) || RATING_EMOJI_SCALE[4];
}

interface StarRatingEmojiInputProps {
  products?: CaseProduct[];
  fixedProduct?: CaseProduct;
  onSubmitReview: (review: Review) => Promise<void> | void;
  onCancel?: () => void;
  compact?: boolean;
  tone?: 'theme' | 'light';
}

export const StarRatingEmojiInput: React.FC<StarRatingEmojiInputProps> = ({
  products = [],
  fixedProduct,
  onSubmitReview,
  onCancel,
  compact = false,
  tone = 'theme',
}) => {
  const [rating, setRating] = useState<number>(5);
  const [hoverRating, setHoverRating] = useState<number | null>(null);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [selectedProductId, setSelectedProductId] = useState<string>(
    fixedProduct?.id || products[0]?.id || ''
  );
  const [author, setAuthor] = useState('');
  const [city, setCity] = useState('مسقط');
  const [comment, setComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submittedOk, setSubmittedOk] = useState(false);

  const activeRating = hoverRating ?? rating;
  const activeMeta = getEmojiForRating(activeRating);

  const isLightMode = tone === 'light';
  const surfaceClass = isLightMode
    ? 'bg-stone-50 border-stone-200 text-stone-900'
    : 'bg-[var(--kshk-surface)] border-[var(--kshk-border)] text-[var(--kshk-fg)]';
  const inputClass = isLightMode
    ? 'bg-white border-stone-300 text-stone-900 placeholder:text-stone-400 focus:border-red-800'
    : 'bg-[var(--kshk-bg)] border-[var(--kshk-border)] text-[var(--kshk-fg)] placeholder:text-[var(--kshk-muted)] focus:border-[var(--kshk-primary)]';
  const mutedTextClass = isLightMode ? 'text-stone-600' : 'text-[var(--kshk-muted)]';
  const headingTextClass = isLightMode ? 'text-stone-900' : 'text-[var(--kshk-fg)]';

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : prev.length < 6 ? [...prev, tag] : prev
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (author.trim().length < 2) {
      setErrorMsg('يرجى كتابة اسمك أو لقبك (حرفين على الأقل).');
      return;
    }
    if (comment.trim().length < 8) {
      setErrorMsg('يرجى كتابة وصف قصير لتجربتك مع القضية (8 أحرف على الأقل).');
      return;
    }

    const chosenProduct =
      fixedProduct || products.find((p) => p.id === selectedProductId) || products[0];

    const newReview: Review = {
      id: `rev-${Date.now()}-${Math.floor(Math.random() * 900 + 100)}`,
      author: author.trim(),
      city: city.trim() || 'مسقط',
      caseTitle: chosenProduct?.title || 'تجربة متجر ملف قضية',
      productId: chosenProduct?.id,
      rating,
      moodEmoji: getEmojiForRating(rating).emoji,
      feedbackTags: selectedTags,
      date: new Date().toISOString().split('T')[0],
      comment: comment.trim(),
      verifiedBuyer: false,
      isVisible: true,
    };

    setIsSubmitting(true);
    try {
      await onSubmitReview(newReview);
      setSubmittedOk(true);
      setAuthor('');
      setComment('');
      setSelectedTags([]);
      setRating(5);
      setTimeout(() => {
        setSubmittedOk(false);
        if (onCancel) onCancel();
      }, 2200);
    } catch {
      setErrorMsg('تعذر إرسال التقييم حالياً. تأكد من اتصالك بالإنترنت وحاول مجدداً.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (submittedOk) {
    return (
      <div
        className={`rounded-2xl border p-6 text-center space-y-2 ${surfaceClass}`}
      >
        <div className="text-4xl" aria-hidden="true">
          {activeMeta.emoji}
        </div>
        <div className="flex items-center justify-center gap-2 font-bold text-sm text-emerald-600">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>شكراً لك! تم نشر تقييمك وتجربتك بنجاح.</span>
        </div>
        <p className={`text-xs ${mutedTextClass}`}>
          رأيك يساعد المحققين الجدد على اختيار قضيتهم القادمة.
        </p>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className={`rounded-2xl border ${compact ? 'p-4 sm:p-5 space-y-4' : 'p-5 sm:p-6 space-y-5'} ${surfaceClass}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className={`font-heading text-sm sm:text-base font-bold ${headingTextClass}`}>
            شاركنا تقييمك وتجربتك في التحقيق
          </h3>
          <p className={`text-xs mt-0.5 ${mutedTextClass}`}>
            اختر التقييم بالنجوم والانطباع ثم اكتب وصفك للقضية
          </p>
        </div>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className={`text-xs font-semibold hover:underline cursor-pointer ${mutedTextClass}`}
          >
            إغلاق
          </button>
        )}
      </div>

      {/* Interactive Star Rating + Live Emoji Mood Scale */}
      <div className={`rounded-xl border p-4 space-y-3 ${isLightMode ? 'bg-white border-stone-200' : 'bg-[var(--kshk-bg)] border-[var(--kshk-border)]'}`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-1.5" role="radiogroup" aria-label="التقييم بالنجوم">
            {RATING_EMOJI_SCALE.map((item) => {
              const isFilled = item.value <= activeRating;
              const isSelected = item.value === rating;
              return (
                <button
                  key={item.value}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  aria-label={`${item.value} نجوم - ${item.label}`}
                  onMouseEnter={() => setHoverRating(item.value)}
                  onMouseLeave={() => setHoverRating(null)}
                  onClick={() => setRating(item.value)}
                  className={`group flex flex-col items-center gap-1 px-2.5 py-2 rounded-xl border transition-all cursor-pointer ${
                    isSelected
                      ? isLightMode
                        ? 'bg-amber-50 border-amber-400 shadow-xs'
                        : 'bg-[var(--kshk-surface)] border-[var(--kshk-primary)] shadow-xs'
                      : 'border-transparent hover:border-amber-300/60'
                  }`}
                >
                  <Star
                    className={`w-6 h-6 sm:w-7 sm:h-7 transition-transform group-hover:scale-110 ${
                      isFilled ? 'text-amber-400 fill-amber-400' : 'text-stone-300'
                    }`}
                  />
                  <span className="text-base leading-none" aria-hidden="true">
                    {item.emoji}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-3 px-3.5 py-2 rounded-xl bg-amber-500/10 border border-amber-500/20">
            <span className="text-2xl sm:text-3xl leading-none" aria-hidden="true">
              {activeMeta.emoji}
            </span>
            <div className="text-right">
              <div className={`text-xs sm:text-sm font-bold ${headingTextClass}`}>
                {activeMeta.value}/5 · {activeMeta.label}
              </div>
              <div className={`text-[11px] ${mutedTextClass}`}>{activeMeta.hint}</div>
            </div>
          </div>
        </div>

        {/* Descriptive Case Aspect Chips */}
        <div className="space-y-2 pt-2 border-t border-black/5">
          <span className={`text-[11px] font-semibold block ${mutedTextClass}`}>
            ما الذي أعجبك في القضية؟ (اختياري — يمكنك اختيار أكثر من وصف)
          </span>
          <div className="flex flex-wrap gap-1.5">
            {CASE_FEEDBACK_ASPECTS.map((aspect) => {
              const active = selectedTags.includes(aspect);
              return (
                <button
                  key={aspect}
                  type="button"
                  onClick={() => toggleTag(aspect)}
                  className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold border transition-all cursor-pointer ${
                    active
                      ? isLightMode
                        ? 'bg-red-800 border-red-800 text-white'
                        : 'bg-[var(--kshk-primary)] border-[var(--kshk-primary)] text-white'
                      : isLightMode
                      ? 'bg-stone-50 border-stone-200 text-stone-700 hover:border-red-800/40'
                      : 'bg-[var(--kshk-surface)] border-[var(--kshk-border)] text-[var(--kshk-fg)] hover:border-[var(--kshk-primary)]'
                  }`}
                >
                  {active ? `✓ ${aspect}` : aspect}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Reviewer Info + Case Selector */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
        <div>
          <label className={`block font-bold mb-1 ${headingTextClass}`}>اسم المحقق *</label>
          <input
            type="text"
            value={author}
            onChange={(e) => setAuthor(e.target.value)}
            placeholder="مثال: خالد العامري"
            className={`w-full border rounded-xl px-3 py-2.5 text-xs focus:outline-none ${inputClass}`}
            required
          />
        </div>

        <div>
          <label className={`block font-bold mb-1 ${headingTextClass}`}>المدينة / الولاية</label>
          <input
            type="text"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="مسقط / صلالة / صحار"
            className={`w-full border rounded-xl px-3 py-2.5 text-xs focus:outline-none ${inputClass}`}
          />
        </div>

        {!fixedProduct && products.length > 0 && (
          <div>
            <label className={`block font-bold mb-1 ${headingTextClass}`}>القضية</label>
            <select
              value={selectedProductId}
              onChange={(e) => setSelectedProductId(e.target.value)}
              className={`w-full border rounded-xl px-3 py-2.5 text-xs focus:outline-none ${inputClass}`}
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Descriptive Comment */}
      <div className="text-xs">
        <label className={`block font-bold mb-1 ${headingTextClass}`}>
          صف تجربتك مع القضية (الألغاز، جودة الأدلة، مدة الحل) *
        </label>
        <textarea
          rows={3}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="اكتب انطباعك التفصيلي بدون حرق القاتل! كيف كانت أجواء التحقيق؟"
          className={`w-full border rounded-xl p-3 text-xs leading-relaxed focus:outline-none ${inputClass}`}
          required
        />
      </div>

      {errorMsg && (
        <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-600 text-xs font-bold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="flex items-center justify-end gap-2">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className={`px-4 py-2.5 rounded-xl border text-xs font-bold cursor-pointer ${
              isLightMode
                ? 'bg-white border-stone-300 text-stone-700 hover:bg-stone-100'
                : 'bg-[var(--kshk-bg)] border-[var(--kshk-border)] text-[var(--kshk-fg)]'
            }`}
          >
            إلغاء
          </button>
        )}
        <button
          type="submit"
          disabled={isSubmitting}
          style={{
            backgroundColor: isLightMode ? '#991b1b' : 'var(--kshk-primary)',
          }}
          className="px-5 py-2.5 rounded-xl text-white font-bold text-xs flex items-center gap-2 hover:opacity-90 disabled:opacity-60 transition-opacity cursor-pointer"
        >
          <Send className="w-3.5 h-3.5" />
          <span>{isSubmitting ? 'جاري النشر...' : 'نشر التقييم الآن'}</span>
        </button>
      </div>
    </form>
  );
};
