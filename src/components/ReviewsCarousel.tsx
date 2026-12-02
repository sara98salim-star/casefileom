import React, { useEffect, useRef, useState } from 'react';
import { Star, CheckCircle2, ChevronLeft, ChevronRight, MessageSquarePlus } from 'lucide-react';
import { CaseProduct, Review } from '../types/store';
import { StarRatingEmojiInput, getEmojiForRating } from './StarRatingEmojiInput';

interface ReviewsCarouselProps {
  reviews: Review[];
  products?: CaseProduct[];
  onSubmitReview?: (review: Review) => Promise<void> | void;
}

export const ReviewsCarousel: React.FC<ReviewsCarouselProps> = ({
  reviews,
  products = [],
  onSubmitReview
}) => {
  const visibleReviews = reviews.filter((rev) => rev.isVisible !== false);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [showReviewForm, setShowReviewForm] = useState(false);

  const scrollToCard = (index: number) => {
    const container = trackRef.current;
    if (!container || visibleReviews.length === 0) return;
    const bounded = ((index % visibleReviews.length) + visibleReviews.length) % visibleReviews.length;
    const target = container.children[bounded] as HTMLElement | undefined;
    if (!target) return;

    const containerRect = container.getBoundingClientRect();
    const targetRect = target.getBoundingClientRect();
    const delta = targetRect.right - containerRect.right;
    container.scrollBy({ left: delta, behavior: 'smooth' });
    setActiveIndex(bounded);
  };

  useEffect(() => {
    if (isPaused || visibleReviews.length <= 2) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => {
        const next = prev + 1 >= visibleReviews.length - 1 ? 0 : prev + 1;
        const container = trackRef.current;
        if (container) {
          const target = container.children[next] as HTMLElement | undefined;
          if (target) {
            const containerRect = container.getBoundingClientRect();
            const targetRect = target.getBoundingClientRect();
            const delta = targetRect.right - containerRect.right;
            container.scrollBy({ left: delta, behavior: 'smooth' });
          }
        }
        return next;
      });
    }, 3800);

    return () => window.clearInterval(timer);
  }, [isPaused, visibleReviews.length]);

  if (visibleReviews.length === 0 && !onSubmitReview) return null;

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--kshk-border)] pb-4">
        <div>
          <h2 className="font-heading text-xl sm:text-2xl font-bold tracking-tight text-[var(--kshk-fg)]">
            ماذا يقول الذين حلوا القضايا؟
          </h2>
          <p className="text-xs text-[var(--kshk-muted)] mt-1">
            انطباعات المحققين وتقييماتهم التفصيلية لكل قضية
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {onSubmitReview && (
            <button
              type="button"
              onClick={() => setShowReviewForm((prev) => !prev)}
              className="px-3.5 py-2 rounded-lg bg-[var(--kshk-primary)] hover:bg-[var(--kshk-primary-hover)] text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <MessageSquarePlus className="w-3.5 h-3.5" />
              <span>{showReviewForm ? 'إخفاء نموذج التقييم' : 'أضف تقييمك ⭐'}</span>
            </button>
          )}

          {visibleReviews.length > 1 && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => scrollToCard(activeIndex - 1)}
                className="w-9 h-9 rounded-lg bg-[var(--kshk-bg)] border border-[var(--kshk-border)] hover:border-[var(--kshk-primary)] text-[var(--kshk-fg)] hover:text-[var(--kshk-primary)] flex items-center justify-center transition-colors cursor-pointer"
                aria-label="التقييم السابق"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => scrollToCard(activeIndex + 1)}
                className="w-9 h-9 rounded-lg bg-[var(--kshk-bg)] border border-[var(--kshk-border)] hover:border-[var(--kshk-primary)] text-[var(--kshk-fg)] hover:text-[var(--kshk-primary)] flex items-center justify-center transition-colors cursor-pointer"
                aria-label="التقييم التالي"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>

      {showReviewForm && onSubmitReview && (
        <StarRatingEmojiInput
          products={products}
          onSubmitReview={onSubmitReview}
          onCancel={() => setShowReviewForm(false)}
          tone="theme"
        />
      )}

      {visibleReviews.length > 0 && (
        <div
          ref={trackRef}
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
          onTouchStart={() => setIsPaused(true)}
          onTouchEnd={() => {
            window.setTimeout(() => setIsPaused(false), 3000);
          }}
          className="flex gap-4 overflow-x-auto snap-x snap-mandatory scroll-smooth pb-1 no-scrollbar"
        >
          {visibleReviews.map((rev) => {
            const mood = rev.moodEmoji || getEmojiForRating(rev.rating).emoji;
            return (
              <div
                key={rev.id}
                className="snap-start shrink-0 w-[calc(85%)] sm:w-[calc(46%)] lg:w-[calc(32%)] p-4 sm:p-5 rounded-xl bg-[var(--kshk-surface)] border border-[var(--kshk-border)] hover:border-[var(--kshk-primary)] transition-colors flex flex-col justify-between gap-3"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-lg leading-none" aria-hidden="true" title={getEmojiForRating(rev.rating).label}>
                        {mood}
                      </span>
                      <div className="flex items-center gap-0.5 text-amber-400">
                        {[...Array(Math.min(5, Math.max(1, rev.rating || 5)))].map((_, i) => (
                          <Star key={i} className="w-3.5 h-3.5 fill-amber-400" />
                        ))}
                      </div>
                    </div>
                    <span className="text-[11px] text-[var(--kshk-muted)] font-mono tabular-nums">
                      {rev.date}
                    </span>
                  </div>

                  <p className="text-xs sm:text-sm text-[var(--kshk-fg)] leading-relaxed line-clamp-3">
                    "{rev.comment}"
                  </p>

                  {rev.feedbackTags && rev.feedbackTags.length > 0 && (
                    <div className="flex flex-wrap gap-1 pt-0.5">
                      {rev.feedbackTags.slice(0, 3).map((tag) => (
                        <span
                          key={tag}
                          className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-[var(--kshk-bg)] border border-[var(--kshk-border)] text-[var(--kshk-muted)]"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="pt-2.5 border-t border-[var(--kshk-border)]">
                  <div className="font-bold text-xs text-[var(--kshk-fg)] flex items-center gap-1.5 truncate">
                    <span className="truncate">{rev.author}</span>
                    {rev.verifiedBuyer && (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    )}
                  </div>
                  <span className="text-[11px] text-[var(--kshk-muted)] block truncate mt-0.5">
                    {rev.city} · {rev.caseTitle}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};

