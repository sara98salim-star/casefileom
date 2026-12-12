import React, { useState, useRef, useEffect } from 'react';
import { CaseProduct, StoreTemplateId } from '../types/store';
import { Star, Plus, Edit3, Heart, Check } from 'lucide-react';
import { getEffectiveProductPrice, getProductBadgeMeta, formatPlayersLabel } from '../utils/productHelpers';
import { PriceDisplay } from './OmaniRialSymbol';

interface ProductCardProps {
  product: CaseProduct;
  themeId?: StoreTemplateId;
  onAddToCart: (product: CaseProduct) => void;
  onSelectProduct: (product: CaseProduct) => void;
  isQuickEdit?: boolean;
  onQuickEditProduct?: (product: CaseProduct) => void;
  isFavorite?: boolean;
  onToggleFavorite?: (productId: string) => void;
  currencySymbol?: string;
  useNewOmaniRialSymbol?: boolean;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  themeId = 'kushk_classic',
  onAddToCart,
  onSelectProduct,
  isQuickEdit,
  onQuickEditProduct,
  isFavorite = false,
  onToggleFavorite,
  currencySymbol = 'ر.ع',
  useNewOmaniRialSymbol = true
}) => {
  const [justAdded, setJustAdded] = useState(false);
  const addedTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (addedTimerRef.current !== null) {
        window.clearTimeout(addedTimerRef.current);
      }
    };
  }, []);

  const handleAddClick = () => {
    if (product.stock <= 0) return;
    onAddToCart(product);
    setJustAdded(true);
    if (addedTimerRef.current !== null) {
      window.clearTimeout(addedTimerRef.current);
    }
    addedTimerRef.current = window.setTimeout(() => {
      setJustAdded(false);
      addedTimerRef.current = null;
    }, 1400);
  };

  const priceInfo = getEffectiveProductPrice(product);
  const badgeMeta = getProductBadgeMeta(product);
  const isOutOfStock = product.stock <= 0;

  const categoryLabel =
    product.type === 'physical' ? 'صناديق ورقية فاخرة' : 'ملفات رقمية فورية';

  const isNoir = themeId === 'noir_luxury';
  const isEditorial = themeId === 'editorial_calm';
  const isHeritage = themeId === 'oman_heritage';
  const isModern = themeId === 'modern_bright';

  const cardRadiusClass = isNoir
    ? 'rounded-none'
    : isHeritage
    ? 'rounded-3xl'
    : isModern
    ? 'rounded-xl'
    : isEditorial
    ? 'rounded-sm'
    : 'rounded-xl';

  const mediaAspectClass = isNoir
    ? 'aspect-[4/3.4]'
    : isEditorial
    ? 'aspect-square sm:aspect-auto sm:w-48 md:w-56 sm:min-h-[215px] shrink-0'
    : 'aspect-square';

  return (
    <article
      className={`kshk-pcard group bg-[var(--kshk-bg)] border border-[var(--kshk-border)] ${cardRadiusClass} overflow-hidden flex ${
        isEditorial ? 'flex-col sm:flex-row' : 'flex-col'
      } ${isHeritage ? 'p-2 bg-[var(--kshk-surface)]' : ''}`}
    >
      {/* Product Media */}
      <div
        onClick={() => onSelectProduct(product)}
        className={`relative ${mediaAspectClass} overflow-hidden bg-[var(--kshk-surface)] cursor-pointer ${
          isHeritage ? 'rounded-2xl' : ''
        }`}
      >
        <img
          src={product.imageUrl}
          alt={product.title}
          referrerPolicy="no-referrer"
          className={`w-full h-full object-cover transition-transform duration-300 ${
            isOutOfStock ? 'opacity-40 grayscale' : 'group-hover:scale-[1.03]'
          }`}
          onError={(e) => {
            (e.target as HTMLElement).style.display = 'none';
          }}
        />

        {/* Red Out of Stock Stamp */}
        {isOutOfStock && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/15 pointer-events-none z-10">
            <span className="px-3.5 py-1.5 rounded-md border-2 border-red-600 bg-red-600/95 text-white text-xs sm:text-sm font-black tracking-wide shadow-lg -rotate-12 select-none">
              نفذت الكمية
            </span>
          </div>
        )}

        {/* Single Clean Discount / Featured Tag */}
        <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5 pointer-events-none z-10">
          {priceInfo.hasActiveDiscount && priceInfo.discountLabel ? (
            <span
              className={`px-2 py-0.5 ${
                isNoir ? 'rounded-none' : 'rounded-md'
              } bg-[var(--kshk-primary)] text-white text-[10px] sm:text-xs font-bold tabular-nums`}
            >
              {priceInfo.discountLabel}
            </span>
          ) : badgeMeta ? (
            <span
              className={`px-2 py-0.5 ${
                isNoir ? 'rounded-none' : 'rounded-md'
              } text-[10px] sm:text-[11px] font-bold shadow-xs ${badgeMeta.className}`}
            >
              {badgeMeta.label}
            </span>
          ) : null}
        </div>

        {/* Wishlist Heart Button */}
        {onToggleFavorite && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleFavorite(product.id);
            }}
            aria-label={isFavorite ? 'إزالة من المفضلة' : 'إضافة إلى المفضلة'}
            className={`absolute top-2.5 left-2.5 z-10 w-8 h-8 ${
              isNoir ? 'rounded-none' : 'rounded-full'
            } flex items-center justify-center transition-all cursor-pointer border ${
              isFavorite
                ? 'bg-[var(--kshk-primary)] border-[var(--kshk-primary)] text-white'
                : 'bg-[var(--kshk-bg)]/95 border-[var(--kshk-border)] text-[var(--kshk-muted)] hover:text-[var(--kshk-primary)]'
            }`}
          >
            <Heart className={`w-4 h-4 ${isFavorite ? 'fill-white' : ''}`} />
          </button>
        )}

        {/* Quick Edit Button */}
        {isQuickEdit && onQuickEditProduct && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onQuickEditProduct(product);
            }}
            className="absolute bottom-2.5 left-2.5 px-2.5 py-1 rounded-lg bg-[var(--kshk-primary)] hover:bg-[var(--kshk-primary-hover)] text-white text-[11px] font-bold flex items-center gap-1 z-20 cursor-pointer"
          >
            <Edit3 className="w-3 h-3" />
            <span>تعديل</span>
          </button>
        )}
      </div>

      {/* Product Body */}
      <div
        className={`flex-1 flex flex-col justify-between gap-3 ${
          isModern ? 'p-3' : isHeritage ? 'px-2.5 pt-3 pb-1.5 text-center' : 'p-3.5 sm:p-4'
        }`}
      >
        <div className="space-y-1.5">
          {/* Unboxed Clean Metadata Line */}
          <div
            className={`flex items-center justify-between gap-2 text-[11px] text-[var(--kshk-muted)] ${
              isHeritage ? 'px-1' : ''
            }`}
          >
            <span className="truncate">{categoryLabel}</span>
            <span className="inline-flex items-center gap-1 shrink-0 tabular-nums font-medium text-[var(--kshk-fg)]">
              <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
              <span>{product.rating.toFixed(1)}</span>
              <span className="text-[var(--kshk-muted)]">({product.reviewsCount})</span>
            </span>
          </div>

          {/* Title */}
          <h3
            onClick={() => onSelectProduct(product)}
            className={`font-heading font-bold text-[var(--kshk-fg)] group-hover:text-[var(--kshk-primary)] transition-colors cursor-pointer line-clamp-2 leading-snug ${
              isModern ? 'text-xs sm:text-sm' : 'text-sm sm:text-base'
            }`}
          >
            {product.title}
          </h3>

          {/* Summary line in Editorial list cards */}
          {isEditorial && product.summary && (
            <p className="text-xs text-[var(--kshk-muted)] line-clamp-2 leading-relaxed">
              {product.summary}
            </p>
          )}

          {/* Metadata */}
          <p className="hidden sm:block text-xs text-[var(--kshk-muted)] line-clamp-1">
            {product.difficulty} · {formatPlayersLabel(product.playersCount)} · {product.playtime}
          </p>
        </div>

        {/* Price + Primary CTA Button — Inline row for Noir, Editorial, Modern; Stacked for Classic & Heritage */}
        {isNoir || isEditorial || isModern ? (
          <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--kshk-border)]/70">
            <div className="flex items-baseline gap-1.5 flex-wrap">
              <PriceDisplay
                amount={priceInfo.currentPrice}
                compact={true}
                currencySymbol={currencySymbol}
                useNewSymbol={useNewOmaniRialSymbol}
                amountClassName={`${isModern ? 'text-sm sm:text-base' : 'text-base sm:text-lg'} font-bold text-[var(--kshk-fg)] tabular-nums`}
                symbolClassName="w-3.5 h-3.5 text-[var(--kshk-fg)]"
              />
              {priceInfo.originalPrice && priceInfo.originalPrice > priceInfo.currentPrice && (
                <span className="text-[11px] text-[var(--kshk-muted)]/60 line-through decoration-[var(--kshk-muted)]/70 tabular-nums font-normal">
                  {priceInfo.originalPrice.toFixed(3)}
                </span>
              )}
            </div>

            <button
              type="button"
              disabled={isOutOfStock}
              onClick={handleAddClick}
              aria-label={isOutOfStock ? `${product.title} نفذت الكمية` : `أضف ${product.title} إلى السلة`}
              className={`${
                isModern ? 'px-2.5 py-2 rounded-lg text-[11px]' : 'px-3.5 py-2 text-xs'
              } ${
                isNoir ? 'rounded-none' : 'rounded-lg'
              } ${
                isOutOfStock
                  ? 'bg-stone-200 text-stone-500 cursor-not-allowed'
                  : justAdded
                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer'
                  : 'bg-[var(--kshk-primary)] hover:bg-[var(--kshk-primary-hover)] text-white cursor-pointer'
              } active:scale-[0.98] font-semibold flex items-center justify-center gap-1 transition-colors whitespace-nowrap shrink-0`}
            >
              {isOutOfStock ? (
                <span>نفذت الكمية</span>
              ) : justAdded ? (
                <>
                  <Check className="w-3.5 h-3.5 shrink-0" />
                  <span>تمت الإضافة</span>
                </>
              ) : (
                <>
                  <Plus className="w-3.5 h-3.5 shrink-0" />
                  <span>{isModern ? 'أضف' : 'أضف للسلة'}</span>
                </>
              )}
            </button>
          </div>
        ) : (
          <div className="space-y-2.5 pt-1">
            <div className={`flex items-baseline gap-2 flex-wrap ${isHeritage ? 'justify-center' : ''}`}>
              <PriceDisplay
                amount={priceInfo.currentPrice}
                compact={true}
                currencySymbol={currencySymbol}
                useNewSymbol={useNewOmaniRialSymbol}
                amountClassName="text-base sm:text-lg font-bold text-[var(--kshk-fg)] tabular-nums"
                symbolClassName="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[var(--kshk-fg)]"
              />
              {priceInfo.originalPrice && priceInfo.originalPrice > priceInfo.currentPrice && (
                <span className="text-xs text-[var(--kshk-muted)]/60 line-through decoration-[var(--kshk-muted)]/70 tabular-nums font-normal">
                  <PriceDisplay
                    amount={priceInfo.originalPrice}
                    compact={true}
                    currencySymbol={currencySymbol}
                    useNewSymbol={useNewOmaniRialSymbol}
                    amountClassName="text-xs text-[var(--kshk-muted)]/60 font-normal"
                    symbolClassName="w-3 h-3 text-[var(--kshk-muted)]/60"
                  />
                </span>
              )}
            </div>

            <button
              type="button"
              disabled={isOutOfStock}
              onClick={handleAddClick}
              aria-label={isOutOfStock ? `${product.title} نفذت الكمية` : `أضف ${product.title} إلى السلة`}
              className={`w-full py-2.5 px-3 ${
                isHeritage ? 'rounded-2xl' : 'rounded-lg'
              } ${
                isOutOfStock
                  ? 'bg-stone-200 text-stone-500 cursor-not-allowed'
                  : justAdded
                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer'
                  : 'bg-[var(--kshk-primary)] hover:bg-[var(--kshk-primary-hover)] text-white cursor-pointer'
              } active:scale-[0.98] text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap`}
            >
              {isOutOfStock ? (
                <span>نفذت الكمية</span>
              ) : justAdded ? (
                <>
                  <Check className="w-4 h-4 shrink-0" />
                  <span>تمت الإضافة للسلة</span>
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4 shrink-0" />
                  <span>إضافة إلى السلة</span>
                </>
              )}
            </button>
          </div>
        )}
      </div>
    </article>
  );
};

