import React, { useState, useEffect } from 'react';
import { 
  CaseProduct,
  Review,
  StoreSettings
} from '../types/store';
import { 
  X, 
  ShoppingBag, 
  Sparkles, 
  Clock, 
  Users, 
  Star, 
  ShieldCheck, 
  Truck, 
  FileCheck2, 
  Check, 
  CheckCircle2,
  Package,
  Layers,
  MessageSquarePlus,
  Share2,
  ChevronLeft,
  ChevronRight,
  Barcode,
  Download
} from 'lucide-react';
import { getEffectiveProductPrice, getProductBadgeMeta, formatPlayersLabel } from '../utils/productHelpers';
import { PriceDisplay } from './OmaniRialSymbol';
import { StarRatingEmojiInput, getEmojiForRating } from './StarRatingEmojiInput';
import { RichTextViewer } from './RichTextViewer';

interface ProductModalProps {
  product: CaseProduct;
  allProducts?: CaseProduct[];
  reviews?: Review[];
  settings?: StoreSettings;
  onSelectProduct?: (product: CaseProduct) => void;
  onSubmitReview?: (review: Review) => Promise<void> | void;
  onClose: () => void;
  onAddToCart: (product: CaseProduct, quantity: number) => void;
  onBuyNow: (product: CaseProduct, quantity: number) => void;
}

const DEFAULT_HOW_TO_PLAY_STEPS = [
  { title: 'افتح الملف وافحص الأدلة', subtitle: 'اقرأ تقرير مسرح الجريمة والطب الشرعي' },
  { title: 'استجوب المشتبه بهم', subtitle: 'استمع للتسجيلات واكشف تناقض الأقوال' },
  { title: 'قارن البصمات والأوقات', subtitle: 'استبعد الأبرياء وحدد الدافع والسلاح' },
  { title: 'أعلن القاتل وافتح الظرف', subtitle: 'اكسر الشمع الأحمر واقرأ الحل الكامل' }
];

export const ProductModal: React.FC<ProductModalProps> = ({
  product,
  allProducts = [],
  reviews = [],
  settings,
  onSelectProduct,
  onSubmitReview,
  onClose,
  onAddToCart,
  onBuyNow
}) => {
  const galleryList = Array.from(
    new Set([product.imageUrl, ...(product.galleryImages || [])].filter(Boolean))
  );
  const minQty = Math.max(1, product.minPurchaseQty || 1);
  const maxQty = product.maxPurchaseQty && product.maxPurchaseQty > 0 ? product.maxPurchaseQty : undefined;
  const priceInfo = getEffectiveProductPrice(product);
  const badgeMeta = getProductBadgeMeta(product);
  const isOutOfStock = product.stock <= 0;
  const relatedProducts = (product.relatedProductIds || [])
    .map((rid) => allProducts.find((p) => p.id === rid))
    .filter((p): p is CaseProduct => Boolean(p && p.id !== product.id));

  const caseReviews = reviews.filter(
    (r) => r.isVisible !== false && (r.productId === product.id || r.caseTitle === product.title)
  );
  const displayRating =
    caseReviews.length > 0
      ? Number(
          (caseReviews.reduce((sum, r) => sum + (r.rating || 5), 0) / caseReviews.length).toFixed(1)
        )
      : product.rating;
  const displayReviewsCount = Math.max(product.reviewsCount || 0, caseReviews.length);

  const [selectedImage, setSelectedImage] = useState<string>(galleryList[0] || product.imageUrl);
  const [quantity, setQuantity] = useState<number>(minQty);
  const [copiedLink, setCopiedLink] = useState(false);
  const [showCaseReviewForm, setShowCaseReviewForm] = useState(false);

  useEffect(() => {
    setSelectedImage(galleryList[0] || product.imageUrl);
    setQuantity(Math.max(1, product.minPurchaseQty || 1));
    setShowCaseReviewForm(false);
  }, [product.id, product.imageUrl]);

  const currentImgIndex = Math.max(0, galleryList.indexOf(selectedImage));
  const goToPrevImage = () => {
    const prevIdx = (currentImgIndex - 1 + galleryList.length) % galleryList.length;
    setSelectedImage(galleryList[prevIdx]);
  };
  const goToNextImage = () => {
    const nextIdx = (currentImgIndex + 1) % galleryList.length;
    setSelectedImage(galleryList[nextIdx]);
  };

  const handleShare = () => {
    navigator.clipboard?.writeText(window.location.href);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-200">
      
      {/* Container */}
      <div className="relative w-full max-w-4xl bg-white border border-stone-200 rounded-3xl overflow-hidden shadow-2xl text-stone-900 max-h-[92vh] flex flex-col">
        
        {/* Modal Top Bar */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-stone-200 bg-stone-50 shrink-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-mono text-red-800 font-bold uppercase tracking-wider">
              {product.sku}
            </span>
            {product.barcode && (
              <>
                <span className="text-stone-300">·</span>
                <span className="text-[11px] font-mono text-stone-500 flex items-center gap-1">
                  <Barcode className="w-3.5 h-3.5" />
                  {product.barcode}
                </span>
              </>
            )}
            <span className="text-stone-300">·</span>
            <span className="text-xs text-stone-600 font-medium">
              {product.type === 'physical' ? 'صندوق أدلة ورقي واقعي' : 'ملف تحقيق رقمي فوري'}
            </span>
            {badgeMeta && (
              <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${badgeMeta.className}`}>
                {badgeMeta.label}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleShare}
              className="p-2 rounded-xl bg-white hover:bg-stone-100 text-stone-600 hover:text-stone-900 border border-stone-200 transition-colors shadow-xs"
              title="مشاركة رابط القضية"
            >
              {copiedLink ? <Check className="w-4 h-4 text-emerald-600" /> : <Share2 className="w-4 h-4" />}
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-xl bg-white hover:bg-stone-100 text-stone-600 hover:text-stone-900 border border-stone-200 transition-colors shadow-xs"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Body: Scrollable */}
        <div className="overflow-y-auto p-6 space-y-8 flex-1">
          
          {/* Main Grid: Gallery & Purchase Info */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
            
            {/* Gallery Column */}
            <div className="md:col-span-6 space-y-4">
              <div className="aspect-[4/3.6] rounded-2xl overflow-hidden bg-stone-100 border border-stone-200 relative group shadow-sm">
                <img
                  src={selectedImage}
                  alt={product.title}
                  className={`w-full h-full object-cover ${isOutOfStock ? 'opacity-40 grayscale' : ''}`}
                />
                {isOutOfStock && (
                  <div className="absolute inset-0 flex items-center justify-center bg-black/15 pointer-events-none z-10">
                    <span className="px-5 py-2 rounded-lg border-2 border-red-600 bg-red-600/95 text-white text-base sm:text-lg font-black tracking-wide shadow-xl -rotate-12 select-none">
                      نفذت الكمية
                    </span>
                  </div>
                )}
                <div className="absolute top-3 right-3 bg-stone-900/80 px-2.5 py-1 rounded text-xs font-bold text-white border border-stone-700 z-10">
                  مستوى: {product.difficulty}
                </div>

                {galleryList.length > 1 && (
                  <>
                    <div className="absolute top-3 left-3 bg-stone-900/80 px-2.5 py-1 rounded text-xs font-mono font-bold text-white border border-stone-700">
                      {currentImgIndex + 1} / {galleryList.length}
                    </div>
                    <button
                      type="button"
                      onClick={goToPrevImage}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/90 hover:bg-white text-stone-900 flex items-center justify-center shadow-md transition-all cursor-pointer"
                      aria-label="الصورة السابقة"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={goToNextImage}
                      className="absolute left-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/90 hover:bg-white text-stone-900 flex items-center justify-center shadow-md transition-all cursor-pointer"
                      aria-label="الصورة التالية"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                  </>
                )}
              </div>

              {/* Thumbnail strip */}
              {galleryList.length > 1 && (
                <div className="flex items-center gap-2 overflow-x-auto pb-1">
                  {galleryList.map((img, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setSelectedImage(img)}
                      className={`relative w-20 h-20 rounded-xl overflow-hidden border-2 shrink-0 transition-all cursor-pointer ${
                        selectedImage === img
                          ? 'border-red-800 scale-95 shadow-md'
                          : 'border-stone-200 opacity-70 hover:opacity-100'
                      }`}
                    >
                      <img src={img} alt={`صورة ${idx + 1}`} className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              )}

            </div>

            {/* Info & Purchase Column */}
            <div className="md:col-span-6 space-y-6">
              
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-xs">
                  <div className="flex items-center text-amber-500">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} className="w-3.5 h-3.5 fill-amber-500" />
                    ))}
                  </div>
                  <span className="font-bold text-stone-900">{displayRating}</span>
                  <span className="text-stone-300">·</span>
                  <span className="text-stone-500">({displayReviewsCount} تقييم)</span>
                </div>

                <h2 className="text-2xl font-black text-stone-900 leading-snug">
                  {product.title}
                </h2>
                <p className="text-sm text-red-800 font-bold">
                  {product.subtitle}
                </p>
              </div>

              {/* Game Key Specs */}
              <div className="grid grid-cols-3 gap-2 p-3 rounded-xl bg-stone-50 border border-stone-200 text-center">
                <div>
                  <div className="text-[11px] text-stone-500 flex items-center justify-center gap-1">
                    <Clock className="w-3 h-3 text-red-800" />
                    <span>وقت اللعب</span>
                  </div>
                  <div className="text-xs font-bold text-stone-900 mt-1">{product.playtime}</div>
                </div>
                <div className="border-x border-stone-200">
                  <div className="text-[11px] text-stone-500 flex items-center justify-center gap-1">
                    <Users className="w-3 h-3 text-red-800" />
                    <span>اللاعبين</span>
                  </div>
                  <div className="text-xs font-bold text-stone-900 mt-1">{formatPlayersLabel(product.playersCount)}</div>
                </div>
                <div>
                  <div className="text-[11px] text-stone-500 flex items-center justify-center gap-1">
                    <ShieldCheck className="w-3 h-3 text-red-800" />
                    <span>الفئة العمرية</span>
                  </div>
                  <div className="text-xs font-bold text-stone-900 mt-1">{product.ageRating}</div>
                </div>
              </div>

              {/* Price */}
              <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200 space-y-1.5">
                <div className="flex items-baseline gap-2 flex-wrap">
                  <PriceDisplay
                    amount={priceInfo.currentPrice}
                    compact={true}
                    currencySymbol={settings?.currencySymbol || 'ر.ع'}
                    useNewSymbol={settings?.useNewOmaniRialSymbol !== false}
                    amountClassName="text-3xl font-black text-red-800"
                    symbolClassName="w-6 h-6 text-red-900"
                  />
                  {priceInfo.originalPrice && priceInfo.originalPrice > priceInfo.currentPrice && (
                    <span className="mr-2 line-through decoration-stone-400/80 text-stone-400/75 font-normal">
                      <PriceDisplay
                        amount={priceInfo.originalPrice}
                        compact={true}
                        currencySymbol={settings?.currencySymbol || 'ر.ع'}
                        useNewSymbol={settings?.useNewOmaniRialSymbol !== false}
                        amountClassName="text-sm text-stone-400/75 font-normal"
                        symbolClassName="w-3.5 h-3.5 text-stone-400/75"
                      />
                    </span>
                  )}
                  {priceInfo.hasActiveDiscount && priceInfo.discountLabel && (
                    <span className="px-2 py-0.5 rounded-md bg-emerald-600 text-white text-[10px] font-black">
                      {priceInfo.discountLabel}
                    </span>
                  )}
                </div>
                {priceInfo.hasActiveDiscount && (product.discountStartDate || product.discountEndDate) && (
                  <p className="text-[11px] text-emerald-700 font-bold">
                    فترة العرض: {product.discountStartDate || 'الآن'} إلى {product.discountEndDate || 'حتى نفاد الكمية'}
                  </p>
                )}
                {product.type === 'digital' && (product.digitalFileName || product.downloadFileSize) && (
                  <p className="text-[11px] text-red-800 font-bold flex items-center gap-1.5">
                    <Download className="w-3.5 h-3.5" />
                    <span>الملف الرقمي: {product.digitalFileName || 'حزمة أدلة PDF + صوتيات'} {product.downloadFileSize ? `(${product.downloadFileSize})` : ''}</span>
                  </p>
                )}
                <p className="text-[11px] text-stone-600">
                  السعر شامل ضريبة القيمة المضافة 5% · {product.type === 'physical' ? 'توصيل سريع لكافة محافظات سلطنة عُمان' : 'تسليم فوري عبر الإيميل والواتساب'}
                </p>
              </div>

              {/* Quantity and Actions */}
              <div className="space-y-3 pt-2">
                {(minQty > 1 || maxQty) && (
                  <p className="text-[11px] text-stone-500 font-medium">
                    حدود الشراء لهذه القضية: {minQty > 1 ? `الحد الأدنى ${minQty}` : ''} {maxQty ? `· الحد الأقصى ${maxQty}` : ''}
                  </p>
                )}
                <div className="flex items-center gap-3">
                  <div className={`flex items-center border border-stone-300 bg-white rounded-xl overflow-hidden shadow-xs ${isOutOfStock ? 'opacity-50' : ''}`}>
                    <button
                      type="button"
                      disabled={isOutOfStock}
                      onClick={() => setQuantity(Math.max(minQty, quantity - 1))}
                      className="px-3.5 py-2 hover:bg-stone-100 text-stone-800 font-bold transition-colors disabled:cursor-not-allowed"
                    >
                      -
                    </button>
                    <span className="px-4 py-2 font-bold text-stone-900 tabular-nums text-sm">
                      {isOutOfStock ? 0 : quantity}
                    </span>
                    <button
                      type="button"
                      disabled={isOutOfStock}
                      onClick={() => setQuantity(maxQty ? Math.min(maxQty, quantity + 1) : quantity + 1)}
                      className="px-3.5 py-2 hover:bg-stone-100 text-stone-800 font-bold transition-colors disabled:cursor-not-allowed"
                    >
                      +
                    </button>
                  </div>

                  <button
                    type="button"
                    disabled={isOutOfStock}
                    onClick={() => onAddToCart(product, quantity)}
                    className={`flex-1 py-3 px-4 rounded-xl font-bold text-sm border-2 transition-all flex items-center justify-center gap-2 shadow-xs ${
                      isOutOfStock
                        ? 'bg-stone-200 border-stone-300 text-stone-500 cursor-not-allowed'
                        : 'bg-white hover:bg-stone-50 text-red-800 border-red-800 cursor-pointer'
                    }`}
                  >
                    <ShoppingBag className={`w-4 h-4 ${isOutOfStock ? 'text-stone-400' : 'text-red-800'}`} />
                    <span>{isOutOfStock ? 'نفذت الكمية حالياً' : 'إضافة إلى السلة'}</span>
                  </button>
                </div>

                {!isOutOfStock && (
                  <button
                    type="button"
                    onClick={() => onBuyNow(product, quantity)}
                    className="w-full py-3.5 px-4 rounded-xl bg-red-800 hover:bg-red-900 text-white font-black text-sm shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <span>شراء فوري الآن (إتمام سريع)</span>
                  </button>
                )}
              </div>

            </div>

          </div>

          {/* Short & Detailed Descriptions */}
          {product.summary && (
            <div className="border-t border-stone-200 pt-6 space-y-2">
              <h3 className="text-base font-bold text-stone-900 flex items-center gap-2">
                <FileCheck2 className="w-4 h-4 text-red-800" />
                <span>وصف مختصر</span>
              </h3>
              <p className="text-sm text-stone-700 leading-relaxed bg-[#faf8f6] p-4 rounded-2xl border border-stone-200">
                {product.summary}
              </p>
            </div>
          )}

          <div className="border-t border-stone-200 pt-6 space-y-4">
            <h3 className="text-lg font-bold text-stone-900 flex items-center gap-2">
              <FileCheck2 className="w-5 h-5 text-red-800" />
              <span>وصف تفصيلي</span>
            </h3>
            <div className="bg-[#faf8f6] p-4 rounded-2xl border border-stone-200">
              <RichTextViewer text={product.crimeDescription || ''} />
            </div>
          </div>

          {/* How to Play Step by Step (Optional / Deletable) */}
          {product.showHowToPlay !== false && (
            <div className="border-t border-stone-200 pt-6 space-y-4">
              <h3 className="text-lg font-bold text-stone-900 flex items-center gap-2">
                <Layers className="w-5 h-5 text-red-800" />
                <span>{product.howToPlayTitle?.trim() || 'كيف تبدأ التحقيق؟'}</span>
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-center">
                {(product.howToPlaySteps && product.howToPlaySteps.length > 0
                  ? product.howToPlaySteps
                  : DEFAULT_HOW_TO_PLAY_STEPS
                ).map((stepItem, idx) => (
                  <div key={idx} className="p-3.5 rounded-xl bg-[#faf8f6] border border-stone-200 space-y-1.5 shadow-xs">
                    <div className="w-7 h-7 rounded-full bg-red-800 text-white font-bold text-xs flex items-center justify-center mx-auto">
                      {idx + 1}
                    </div>
                    <div className="text-xs font-bold text-stone-900">{stepItem.title}</div>
                    <div className="text-[11px] text-stone-600">{stepItem.subtitle}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Custom Product Sections (e.g., مميزات التجربة) */}
          {(product.customSections || [])
            .filter((sec) => sec && sec.title?.trim())
            .map((sec, sIdx) => (
              <div key={sIdx} className="border-t border-stone-200 pt-6 space-y-3">
                <h3 className="text-lg font-bold text-stone-900 flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-red-800" />
                  <span>{sec.title}</span>
                </h3>
                <div className="bg-[#faf8f6] p-4 rounded-2xl border border-stone-200">
                  <RichTextViewer text={sec.content || ''} />
                </div>
              </div>
            ))}

          {/* Case Reviews & Star+Emoji Feedback Form */}
          <div className="border-t border-stone-200 pt-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-lg font-bold text-stone-900 flex items-center gap-2">
                  <Star className="w-5 h-5 text-amber-500 fill-amber-400" />
                  <span>آراء العملاء ({caseReviews.length})</span>
                </h3>
                <p className="text-xs text-stone-500 mt-0.5">
                  تقييمات حقيقية وتجارب وصفية للعملاء حول «{product.title}»
                </p>
              </div>
              {onSubmitReview && (
                <button
                  type="button"
                  onClick={() => setShowCaseReviewForm((prev) => !prev)}
                  className="px-3.5 py-2 rounded-xl bg-red-800 hover:bg-red-900 text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <MessageSquarePlus className="w-4 h-4" />
                  <span>{showCaseReviewForm ? 'إخفاء نموذج التقييم' : 'قيّم هذه القضية ⭐'}</span>
                </button>
              )}
            </div>

            {showCaseReviewForm && onSubmitReview && (
              <StarRatingEmojiInput
                fixedProduct={product}
                onSubmitReview={onSubmitReview}
                onCancel={() => setShowCaseReviewForm(false)}
                compact
                tone="light"
              />
            )}

            {caseReviews.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {caseReviews.map((rev) => {
                  const mood = rev.moodEmoji || getEmojiForRating(rev.rating).emoji;
                  return (
                    <div
                      key={rev.id}
                      className="p-4 rounded-2xl bg-[#faf8f6] border border-stone-200 space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-lg leading-none" aria-hidden="true">
                            {mood}
                          </span>
                          <div className="flex items-center gap-0.5 text-amber-400">
                            {[...Array(Math.min(5, Math.max(1, rev.rating || 5)))].map((_, i) => (
                              <Star key={i} className="w-3.5 h-3.5 fill-amber-400" />
                            ))}
                          </div>
                        </div>
                        <span className="text-[11px] font-mono text-stone-400">{rev.date}</span>
                      </div>

                      <p className="text-xs text-stone-700 leading-relaxed">"{rev.comment}"</p>

                      {rev.feedbackTags && rev.feedbackTags.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {rev.feedbackTags.slice(0, 4).map((tag) => (
                            <span
                              key={tag}
                              className="px-2 py-0.5 rounded-md bg-white border border-stone-200 text-[10px] font-semibold text-stone-600"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}

                      <div className="pt-2 border-t border-stone-200/70 flex items-center justify-between text-[11px] text-stone-500">
                        <span className="font-bold text-stone-800 flex items-center gap-1">
                          <span>{rev.author}</span>
                          {rev.verifiedBuyer && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />}
                        </span>
                        <span>{rev.city}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              !showCaseReviewForm && (
                <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200 text-xs text-stone-500 text-center">
                  لا توجد تقييمات مضافة لهذه القضية بعد — كن أول من يشارك تجربته بالنجوم والإيموجي!
                </div>
              )
            )}
          </div>

          {/* Related Products (المنتجات المشابهة) */}
          {relatedProducts.length > 0 && (
            <div className="border-t border-stone-200 pt-6 space-y-4">
              <h3 className="text-lg font-bold text-stone-900 flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-red-800" />
                <span>قضايا ومنتجات مشابهة قد تهمك ({relatedProducts.length})</span>
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {relatedProducts.map((rel) => {
                  const relPrice = getEffectiveProductPrice(rel);
                  return (
                    <button
                      key={rel.id}
                      type="button"
                      onClick={() => onSelectProduct && onSelectProduct(rel)}
                      className="text-right p-3 rounded-2xl bg-[#faf8f6] hover:bg-red-50 border border-stone-200 hover:border-red-800/40 transition-all flex items-center gap-3 cursor-pointer"
                    >
                      <img src={rel.imageUrl} alt={rel.title} className="w-14 h-14 rounded-xl object-cover shrink-0 border border-stone-200" />
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-bold text-stone-900 truncate">{rel.title}</div>
                        <div className="text-[11px] font-black text-red-800 tabular-nums mt-1">
                          <PriceDisplay
                            amount={relPrice.currentPrice}
                            decimals={settings?.currencyDecimals ?? 3}
                            currencySymbol={settings?.currencySymbol || 'ر.ع'}
                            useNewSymbol={settings?.useNewOmaniRialSymbol !== false}
                            amountClassName="text-[11px] font-black text-red-800"
                            symbolClassName="w-3.5 h-3.5 text-red-800"
                          />
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

        </div>

      </div>
    </div>
  );
};
