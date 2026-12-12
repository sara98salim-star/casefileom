import React, { useState, useEffect } from 'react';
import {
  ShoppingBag,
  Search,
  FolderLock,
  Edit3,
  Heart,
  X
} from 'lucide-react';
import { StoreSettings } from '../types/store';

interface HeaderProps {
  settings: StoreSettings;
  cartCount: number;
  wishlistCount?: number;
  onOpenCart: () => void;
  onOpenWishlist?: () => void;
  currentView: 'store' | 'tracker' | 'admin';
  onChangeView: (view: 'store' | 'tracker' | 'admin') => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  activeCategory: string;
  onSelectCategory: (cat: string) => void;
  isQuickEdit?: boolean;
  onQuickEditDiscount?: () => void;
  onOpenQuickEditCategories?: () => void;
  onQuickEditLogo?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  settings,
  cartCount,
  wishlistCount = 0,
  onOpenCart,
  onOpenWishlist,
  currentView,
  onChangeView,
  searchQuery,
  onSearchChange,
  activeCategory,
  onSelectCategory,
  isQuickEdit,
  onOpenQuickEditCategories,
  onQuickEditLogo
}) => {
  const [logoError, setLogoError] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

  useEffect(() => {
    setLogoError(false);
  }, [settings.storeLogoUrl]);

  const categoriesList =
    settings.categories && settings.categories.length > 0
      ? settings.categories.filter((c) => c.isActive !== false)
      : [
          { id: 'all', label: 'جميع القضايا' },
          { id: 'physical', label: 'صناديق ورقية فاخرة' },
          { id: 'digital', label: 'ملفات رقمية فورية' },
          { id: 'bestseller', label: 'اختيار المحققين الأول' },
          { id: 'expert', label: 'قضايا المحترفين' },
          { id: 'beginner', label: 'قضايا المبتدئين' }
        ];

  return (
    <header
      style={
        {
          '--kshk-fg': '#0B1220',
          '--kshk-muted': '#556070',
          '--kshk-border': '#E9EDF3',
          '--kshk-surface': '#F7F7F7',
        } as React.CSSProperties
      }
      className="relative z-40 bg-white border-b border-[#E9EDF3] text-[#0B1220]"
    >
      {/* Top Announcement Bar — text-only, static or scrolling (colored strip) */}
      {settings.showAnnouncement && settings.announcementText?.trim() && (() => {
        const shouldScroll = settings.announcementMotion
          ? settings.announcementMotion === 'marquee'
          : true;
        return (
          <div
            className="bg-[var(--kshk-primary)] py-2 text-xs text-white font-semibold overflow-hidden select-none"
            dir="ltr"
          >
            {shouldScroll ? (
              <div className="kshk-marquee-track">
                <div className="kshk-marquee-group" dir="rtl">
                  {Array.from({ length: 6 }).map((_, idx) => (
                    <span key={`a-${idx}`} className="inline-flex items-center gap-6 px-6 whitespace-nowrap shrink-0">
                      <span>{settings.announcementText}</span>
                      <span className="opacity-50" aria-hidden="true">✦</span>
                    </span>
                  ))}
                </div>
                <div className="kshk-marquee-group" dir="rtl" aria-hidden="true">
                  {Array.from({ length: 6 }).map((_, idx) => (
                    <span key={`b-${idx}`} className="inline-flex items-center gap-6 px-6 whitespace-nowrap shrink-0">
                      <span>{settings.announcementText}</span>
                      <span className="opacity-50">✦</span>
                    </span>
                  ))}
                </div>
              </div>
            ) : (
              <div className="max-w-7xl mx-auto px-4 text-center" dir="rtl">
                <span className="block truncate">{settings.announcementText}</span>
              </div>
            )}
          </div>
        );
      })()}

      {/* Main Classic White Navbar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 bg-white">
        <div className="flex items-center justify-between gap-4 sm:gap-8 py-3 sm:py-3.5">
          {/* Zone 1: Brand Logo & Wordmark */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => onChangeView('store')}
              className="flex items-center gap-2.5 text-right group focus:outline-none cursor-pointer"
            >
              {settings.storeLogoUrl && !logoError ? (
                <img
                  src={settings.storeLogoUrl}
                  alt={settings.storeName || 'ملف قضية'}
                  onError={() => setLogoError(true)}
                  className="max-h-10 max-w-[10rem] w-auto object-contain shrink-0 rounded-md"
                />
              ) : (
                <div className="w-10 h-10 rounded-lg bg-[var(--kshk-primary)] flex items-center justify-center text-white shrink-0">
                  <FolderLock className="w-5 h-5 text-white" />
                </div>
              )}
              <span className="font-heading font-black text-lg sm:text-xl tracking-tight text-[#0B1220] group-hover:text-[var(--kshk-primary)] transition-colors whitespace-nowrap shrink-0">
                {settings.storeName || 'ملف قضية'}
              </span>
            </button>

            {isQuickEdit && onQuickEditLogo && (
              <button
                type="button"
                onClick={onQuickEditLogo}
                className="px-2 py-1 rounded-lg bg-[#F7F7F7] border border-[#E9EDF3] hover:border-[var(--kshk-primary)] text-[var(--kshk-primary)] text-[10px] font-bold cursor-pointer shrink-0"
              >
                تغيير الشعار
              </button>
            )}
          </div>

          {/* Zone 2: Desktop Search Bar */}
          <div className="hidden lg:flex flex-1 max-w-md">
            <div className="relative w-full">
              <Search className="w-4 h-4 absolute right-3.5 top-1/2 -translate-y-1/2 text-[#556070] pointer-events-none" />
              <input
                type="text"
                placeholder="ابحث عن قضية أو ملف..."
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                className="w-full bg-[#F7F7F7] border border-[#E9EDF3] rounded-lg pr-10 pl-4 py-2 text-sm text-[#0B1220] placeholder:text-[#556070] focus:outline-none focus:bg-white focus:border-[var(--kshk-primary)] transition-all"
              />
            </div>
          </div>

          {/* Zone 3: Action Icons */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setMobileSearchOpen((v) => !v)}
              className="lg:hidden p-2.5 rounded-lg text-[#0B1220] hover:bg-[#F7F7F7] transition-colors cursor-pointer"
              aria-label="بحث"
            >
              {mobileSearchOpen ? <X className="w-5 h-5" /> : <Search className="w-5 h-5" />}
            </button>

            {onOpenWishlist && (
              <button
                type="button"
                onClick={onOpenWishlist}
                className="relative p-2.5 rounded-lg text-[#0B1220] hover:bg-[#F7F7F7] transition-colors focus:outline-none cursor-pointer"
                aria-label="قائمة المفضلة"
                title="المفضلة"
              >
                <Heart
                  className={`w-5 h-5 ${
                    wishlistCount > 0 ? 'text-[var(--kshk-primary)] fill-[var(--kshk-primary)]' : 'text-[#0B1220]'
                  }`}
                />
                {wishlistCount > 0 && (
                  <span className="absolute top-1 left-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[var(--kshk-primary)] text-white text-[10px] font-bold tabular-nums flex items-center justify-center">
                    {wishlistCount}
                  </span>
                )}
              </button>
            )}

            <button
              type="button"
              onClick={onOpenCart}
              className="relative p-2.5 rounded-lg text-[#0B1220] hover:bg-[#F7F7F7] transition-colors focus:outline-none cursor-pointer"
              aria-label="سلة التسوق"
              title="سلة التسوق"
            >
              <ShoppingBag className="w-5 h-5 text-[#0B1220]" />
              {cartCount > 0 && (
                <span className="absolute top-1 left-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[var(--kshk-primary)] text-white text-[10px] font-bold tabular-nums flex items-center justify-center">
                  {cartCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Toggleable Mobile Search Input */}
        {mobileSearchOpen && (
          <div className="lg:hidden pb-3">
            <div className="relative w-full">
              <Search className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-[#556070] pointer-events-none" />
              <input
                type="text"
                placeholder="ابحث عن قضية أو ملف..."
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                className="w-full bg-[#F7F7F7] border border-[#E9EDF3] rounded-lg pr-9 pl-3 py-2 text-xs text-[#0B1220] placeholder:text-[#556070] focus:outline-none focus:bg-white focus:border-[var(--kshk-primary)]"
              />
            </div>
          </div>
        )}

        {/* Underline Category Navigation Row */}
        {currentView === 'store' && (
          <nav
            aria-label="أقسام المتجر"
            className="flex items-center gap-6 overflow-x-auto no-scrollbar border-t border-[#E9EDF3]"
          >
            {categoriesList.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => onSelectCategory(cat.id)}
                className={`kshk-nav-link whitespace-nowrap shrink-0 cursor-pointer ${
                  activeCategory === cat.id ? 'is-active' : ''
                }`}
              >
                {cat.label}
              </button>
            ))}

            {isQuickEdit && onOpenQuickEditCategories && (
              <button
                type="button"
                onClick={onOpenQuickEditCategories}
                className="px-2.5 py-1 rounded-lg bg-[#F7F7F7] text-[var(--kshk-primary)] border border-[#E9EDF3] font-bold text-[11px] whitespace-nowrap flex items-center gap-1 hover:border-[var(--kshk-primary)] cursor-pointer shrink-0 my-1.5"
              >
                <Edit3 className="w-3 h-3" />
                <span>تعديل التصنيفات</span>
              </button>
            )}
          </nav>
        )}
      </div>
    </header>
  );
};


