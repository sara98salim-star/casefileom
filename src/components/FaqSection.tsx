import React, { useState } from 'react';
import { ChevronDown, HelpCircle, Edit3, Plus, Sparkles } from 'lucide-react';
import { FaqItem, StoreSettings } from '../types/store';

interface FaqSectionProps {
  faqs: FaqItem[];
  settings: StoreSettings;
  isQuickEdit?: boolean;
  onOpenQuickEditFaq?: () => void;
}

export const FaqSection: React.FC<FaqSectionProps> = ({
  faqs,
  settings,
  isQuickEdit,
  onOpenQuickEditFaq
}) => {
  const [openId, setOpenId] = useState<string | null>(faqs[0]?.id || null);

  const visibleFaqs = faqs.filter(f => f.isVisible !== false);

  if (visibleFaqs.length === 0) return null;

  return (
    <section id="faq-section" className="max-w-7xl mx-auto px-4 sm:px-6 scroll-mt-28">
      <div className="space-y-6">
        {/* Section Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[var(--kshk-border)] pb-4">
          <div className="space-y-1">
            <h2 className="font-heading text-xl sm:text-2xl font-bold tracking-tight text-[var(--kshk-fg)]">
              الأسئلة الشائعة حول {settings.storeName || 'ملف قضية'}
            </h2>
            <p className="text-xs sm:text-sm text-[var(--kshk-muted)]">
              كل ما تود معرفته عن طريقة اللعب، الشحن والتوصيل في عُمان، والملفات الرقمية الفورية
            </p>
          </div>

          {isQuickEdit && onOpenQuickEditFaq && (
            <button
              type="button"
              onClick={onOpenQuickEditFaq}
              className="px-3 py-1.5 rounded-lg bg-[var(--kshk-primary)] text-white font-bold text-xs flex items-center gap-1.5 hover:bg-[var(--kshk-primary-hover)] cursor-pointer self-start"
              title="تعديل أو إضافة أسئلة شائعة"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>تعديل الأسئلة الشائعة</span>
            </button>
          )}
        </div>

        {/* Accordion List */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 space-y-3">
            {visibleFaqs.map((faq, index) => {
              const isOpen = openId === faq.id;
              return (
                <div
                  key={faq.id}
                  className={`rounded-xl border transition-colors bg-[var(--kshk-bg)] overflow-hidden ${
                    isOpen ? 'border-[var(--kshk-primary)]' : 'border-[var(--kshk-border)] hover:border-[var(--kshk-primary)]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setOpenId(isOpen ? null : faq.id)}
                    className="w-full p-4 sm:p-5 text-right flex items-center justify-between gap-4 cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-7 h-7 rounded-lg bg-[var(--kshk-surface)] text-[var(--kshk-primary)] font-mono font-bold text-xs flex items-center justify-center shrink-0 tabular-nums">
                        {String(index + 1).padStart(2, '0')}
                      </span>
                      <h3 className="font-heading font-bold text-sm sm:text-base text-[var(--kshk-fg)]">
                        {faq.question}
                      </h3>
                    </div>
                    <ChevronDown
                      className={`w-5 h-5 shrink-0 transition-transform duration-200 ${
                        isOpen ? 'rotate-180 text-[var(--kshk-primary)]' : 'text-[var(--kshk-muted)]'
                      }`}
                    />
                  </button>

                  {isOpen && (
                    <div className="px-5 pb-5 pt-3 text-xs sm:text-sm text-[var(--kshk-muted)] leading-relaxed border-t border-[var(--kshk-border)] bg-[var(--kshk-surface)]">
                      {faq.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Support Card */}
          <div className="lg:col-span-4 p-5 rounded-xl bg-[var(--kshk-surface)] border border-[var(--kshk-border)] space-y-3">
            <div className="flex items-center gap-2 text-[var(--kshk-fg)]">
              <HelpCircle className="w-5 h-5 text-[var(--kshk-primary)] shrink-0" />
              <h4 className="font-heading font-bold text-sm sm:text-base">هل لديك استفسار آخر؟</h4>
            </div>
            <p className="text-xs text-[var(--kshk-muted)] leading-relaxed">
              فريق خدمة العملاء متواجد يومياً ({settings.supportHours || '9 صباحاً - 11 مساءً'}) للإجابة عن جميع الأسئلة.
            </p>
            <a
              href={`https://wa.me/${(settings.whatsapp || '').replace(/[^0-9]/g, '')}`}
              target="_blank"
              rel="noreferrer"
              className="w-full py-2.5 px-4 rounded-lg bg-[var(--kshk-primary)] hover:bg-[var(--kshk-primary-hover)] text-white font-semibold text-xs flex items-center justify-center gap-2 transition-colors"
            >
              <span>تواصل معنا عبر الواتساب</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
};
