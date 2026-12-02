import React from 'react';
import { Edit3, ArrowLeft, Sparkles } from 'lucide-react';
import { CaseProduct, StoreSettings } from '../types/store';
import { getEffectiveProductPrice } from '../utils/productHelpers';
import { PriceDisplay } from './OmaniRialSymbol';

interface StoreBannerProps {
  settings: StoreSettings;
  bestSellerProduct?: CaseProduct;
  onSelectProduct?: (product: CaseProduct) => void;
  isQuickEdit?: boolean;
  onQuickEdit?: () => void;
  onExploreCases?: () => void;
}

export const StoreBanner: React.FC<StoreBannerProps> = ({
  settings,
  bestSellerProduct,
  onSelectProduct,
  isQuickEdit,
  onQuickEdit,
  onExploreCases
}) => {
  const bannerUrl =
    settings.storeBannerUrl?.trim() ||
    '/src/assets/images/hero_case_file_desk_1793955870634.jpg';

  const bannerSize = settings.storeBannerSize || 'normal';
  const themeId = settings.activeThemeId || 'kushk_classic';

  const wrapperWidthClass =
    bannerSize === 'small' ? 'max-w-4xl mx-auto' : 'w-full';

  const imageHeightClass =
    bannerSize === 'small'
      ? 'h-32 sm:h-44 md:h-52'
      : bannerSize === 'normal'
      ? 'h-44 sm:h-64 md:h-80'
      : 'h-52 sm:h-72 md:h-96 lg:h-[420px]';

  const QuickEditButton = () =>
    isQuickEdit && onQuickEdit ? (
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onQuickEdit();
        }}
        className="absolute top-3 left-3 z-20 px-3 py-1.5 rounded-lg bg-[var(--kshk-primary)] hover:bg-[var(--kshk-primary-hover)] text-white font-bold text-xs flex items-center gap-1.5 shadow cursor-pointer"
      >
        <Edit3 className="w-3.5 h-3.5" />
        <span>تغيير البنر والحجم ✏️</span>
      </button>
    ) : null;

  const SubBannerBar = () =>
    settings.subBannerEnabled !== false && settings.subBannerText?.trim() ? (
      <div
        className={`${wrapperWidthClass} mt-3 ${
          themeId === 'noir_luxury'
            ? 'rounded-none'
            : themeId === 'oman_heritage'
            ? 'rounded-2xl'
            : 'rounded-xl'
        } px-4 py-3 text-center text-xs sm:text-sm font-bold border border-black/5`}
        style={{
          backgroundColor: settings.subBannerBgColor || '#0B1220',
          color: settings.subBannerTextColor || '#ffffff',
        }}
      >
        {settings.subBannerText}
      </div>
    ) : null;

  /* 1. NOIR LUXURY: Split Cinematic Dossier Showcase */
  if (themeId === 'noir_luxury') {
    return (
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-5 sm:pt-8">
        <div
          className={`${wrapperWidthClass} relative grid grid-cols-1 lg:grid-cols-12 border border-[var(--kshk-border)] bg-[var(--kshk-surface)] overflow-hidden`}
        >
          <QuickEditButton />
          <div className="lg:col-span-5 p-6 sm:p-8 lg:p-10 flex flex-col justify-between gap-6 border-b lg:border-b-0 lg:border-l border-[var(--kshk-border)]">
            <div className="space-y-4">
              {settings.heroBadgeText && (
                <span className="inline-block text-[11px] font-bold tracking-wider text-[var(--kshk-primary)] border-b border-[var(--kshk-primary)] pb-1">
                  {settings.heroBadgeText}
                </span>
              )}
              <h1 className="font-heading text-2xl sm:text-3xl lg:text-4xl font-black leading-tight text-[var(--kshk-fg)]">
                {settings.heroTitle || settings.storeName}
              </h1>
              <p className="text-xs sm:text-sm text-[var(--kshk-muted)] leading-relaxed">
                {settings.heroSubtitle}
              </p>
            </div>
            <div>
              <button
                type="button"
                onClick={onExploreCases}
                className="px-6 py-3 bg-[var(--kshk-primary)] hover:bg-[var(--kshk-primary-hover)] text-white text-xs sm:text-sm font-bold flex items-center gap-2 transition-colors cursor-pointer"
              >
                <span>{settings.heroCtaText || 'استكشف القضايا'}</span>
                <ArrowLeft className="w-4 h-4" />
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={onExploreCases}
            className="lg:col-span-7 relative block w-full text-right focus:outline-none cursor-pointer group overflow-hidden"
            aria-label={`بنر ${settings.storeName}`}
          >
            <img
              src={bannerUrl}
              alt={`بنر ${settings.storeName}`}
              referrerPolicy="no-referrer"
              className="w-full h-56 sm:h-72 lg:h-full lg:min-h-[360px] object-cover object-center group-hover:scale-[1.02] transition-transform duration-500"
              loading="eager"
            />
          </button>
        </div>
        <SubBannerBar />
      </section>
    );
  }

  /* 2. EDITORIAL CALM: Newspaper / Broadsheet Framed Split */
  if (themeId === 'editorial_calm') {
    return (
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-5 sm:pt-7">
        <div
          className={`${wrapperWidthClass} relative p-3 sm:p-4 bg-[var(--kshk-surface)] border border-[var(--kshk-border)]`}
        >
          <QuickEditButton />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center border border-[var(--kshk-border)] p-3 sm:p-5 bg-[var(--kshk-bg)]">
            <button
              type="button"
              onClick={onExploreCases}
              className="lg:col-span-7 block w-full overflow-hidden border border-[var(--kshk-border)] cursor-pointer group"
              aria-label={`بنر ${settings.storeName}`}
            >
              <img
                src={bannerUrl}
                alt={`بنر ${settings.storeName}`}
                referrerPolicy="no-referrer"
                className={`w-full ${imageHeightClass} object-cover object-center group-hover:opacity-95 transition-opacity`}
                loading="eager"
              />
            </button>

            <div className="lg:col-span-5 space-y-4 px-1">
              <div className="text-[11px] font-bold text-[var(--kshk-primary)] border-b border-[var(--kshk-border)] pb-2">
                {settings.heroBadgeText || 'نشرة التحقيق الجنائي'}
              </div>
              <h1 className="font-heading text-2xl sm:text-3xl font-bold leading-snug text-[var(--kshk-fg)]">
                {settings.heroTitle || settings.storeName}
              </h1>
              <p className="text-xs sm:text-sm text-[var(--kshk-muted)] leading-relaxed">
                {settings.heroSubtitle}
              </p>
              <button
                type="button"
                onClick={onExploreCases}
                className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-[var(--kshk-primary)] hover:underline cursor-pointer pt-1"
              >
                <span>{settings.heroCtaText || 'تصفح ملفات التحقيق'}</span>
                <ArrowLeft className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
        <SubBannerBar />
      </section>
    );
  }

  /* 3. OMAN HERITAGE: Double-Framed Boutique Arch Banner with Caption Strip */
  if (themeId === 'oman_heritage') {
    return (
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-5 sm:pt-7">
        <div
          className={`${wrapperWidthClass} relative rounded-3xl p-2 sm:p-2.5 bg-[var(--kshk-surface)] border-2 border-[var(--kshk-primary)]/25 shadow-sm`}
        >
          <QuickEditButton />
          <div className="relative rounded-2xl overflow-hidden group">
            <button
              type="button"
              onClick={onExploreCases}
              className="block w-full text-right focus:outline-none cursor-pointer"
              aria-label={`بنر ${settings.storeName}`}
            >
              <img
                src={bannerUrl}
                alt={`بنر ${settings.storeName}`}
                referrerPolicy="no-referrer"
                className={`w-full ${imageHeightClass} object-cover object-center transition-transform duration-500 group-hover:scale-[1.02]`}
                loading="eager"
              />
            </button>
            <div className="bg-[var(--kshk-bg)]/95 border-t border-[var(--kshk-border)] px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="font-heading font-bold text-sm sm:text-base text-[var(--kshk-fg)]">
                  {settings.heroTitle || settings.storeName}
                </div>
                <p className="text-[11px] sm:text-xs text-[var(--kshk-muted)] line-clamp-1">
                  {settings.heroSubtitle}
                </p>
              </div>
              <button
                type="button"
                onClick={onExploreCases}
                className="px-4 py-2 rounded-full bg-[var(--kshk-primary)] hover:bg-[var(--kshk-primary-hover)] text-white text-xs font-bold shrink-0 cursor-pointer self-start sm:self-auto"
              >
                {settings.heroCtaText || 'استكشف القضايا'}
              </button>
            </div>
          </div>
        </div>
        <SubBannerBar />
      </section>
    );
  }

  /* 4. MODERN BRIGHT: Commerce Bento Hero (Banner + Spotlight Quick-Shop Card) */
  if (themeId === 'modern_bright') {
    const spotlightPrice = bestSellerProduct ? getEffectiveProductPrice(bestSellerProduct) : null;
    return (
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-5 sm:pt-7">
        <div className={`${wrapperWidthClass} grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch`}>
          <div className="lg:col-span-8 relative rounded-2xl overflow-hidden border border-[var(--kshk-border)] bg-[var(--kshk-surface)] group">
            <QuickEditButton />
            <button
              type="button"
              onClick={onExploreCases}
              className="block w-full h-full text-right focus:outline-none cursor-pointer"
              aria-label={`بنر ${settings.storeName}`}
            >
              <img
                src={bannerUrl}
                alt={`بنر ${settings.storeName}`}
                referrerPolicy="no-referrer"
                className={`w-full ${imageHeightClass} lg:h-full lg:min-h-[330px] object-cover object-center group-hover:opacity-95 transition-opacity`}
                loading="eager"
              />
            </button>
          </div>

          <div className="lg:col-span-4 rounded-2xl border border-[var(--kshk-border)] bg-[var(--kshk-surface)] p-5 flex flex-col justify-between gap-4">
            {bestSellerProduct && spotlightPrice ? (
              <>
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2 text-xs font-bold text-[var(--kshk-primary)]">
                    <span className="flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4" />
                      <span>قضية اليوم المختارة</span>
                    </span>
                  </div>
                  <div
                    onClick={() => onSelectProduct && onSelectProduct(bestSellerProduct)}
                    className="aspect-16/10 rounded-xl overflow-hidden border border-[var(--kshk-border)] bg-[var(--kshk-bg)] cursor-pointer"
                  >
                    <img
                      src={bestSellerProduct.imageUrl}
                      alt={bestSellerProduct.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div>
                    <h2 className="font-heading font-bold text-base text-[var(--kshk-fg)] line-clamp-1">
                      {bestSellerProduct.title}
                    </h2>
                    <p className="text-xs text-[var(--kshk-muted)] line-clamp-2 mt-1">
                      {bestSellerProduct.summary}
                    </p>
                  </div>
                </div>
                <div className="flex items-center justify-between gap-3 pt-2 border-t border-[var(--kshk-border)]">
                  <PriceDisplay
                    amount={spotlightPrice.currentPrice}
                    compact
                    currencySymbol={settings.currencySymbol || 'ر.ع'}
                    useNewSymbol={settings.useNewOmaniRialSymbol !== false}
                    amountClassName="text-lg font-black text-[var(--kshk-fg)]"
                    symbolClassName="w-4 h-4 text-[var(--kshk-fg)]"
                  />
                  <button
                    type="button"
                    onClick={() => onSelectProduct && onSelectProduct(bestSellerProduct)}
                    className="px-4 py-2 rounded-xl bg-[var(--kshk-primary)] hover:bg-[var(--kshk-primary-hover)] text-white text-xs font-bold cursor-pointer"
                  >
                    استعراض القضية
                  </button>
                </div>
              </>
            ) : (
              <div className="flex flex-col justify-between h-full gap-4">
                <div className="space-y-2">
                  <h2 className="font-heading text-xl font-bold text-[var(--kshk-fg)]">
                    {settings.heroTitle || settings.storeName}
                  </h2>
                  <p className="text-xs text-[var(--kshk-muted)] leading-relaxed">
                    {settings.heroSubtitle}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onExploreCases}
                  className="w-full py-2.5 rounded-xl bg-[var(--kshk-primary)] text-white text-xs font-bold cursor-pointer"
                >
                  {settings.heroCtaText || 'استكشف القضايا'}
                </button>
              </div>
            )}
          </div>
        </div>
        <SubBannerBar />
      </section>
    );
  }

  /* 5. KUSHK CLASSIC (Default) */
  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-4 sm:pt-7">
      <div
        className={`${wrapperWidthClass} relative rounded-xl overflow-hidden border border-[var(--kshk-border)] bg-[var(--kshk-surface)] group`}
      >
        <QuickEditButton />

        <button
          type="button"
          onClick={onExploreCases}
          className="block w-full text-right focus:outline-none cursor-pointer"
          aria-label={`بنر ${settings.storeName}`}
        >
          <img
            src={bannerUrl}
            alt={`بنر ${settings.storeName}`}
            referrerPolicy="no-referrer"
            className={`w-full ${imageHeightClass} object-cover object-center transition-opacity duration-200 group-hover:opacity-95`}
            loading="eager"
          />
        </button>
      </div>

      <SubBannerBar />
    </section>
  );
};

