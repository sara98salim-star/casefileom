import React, { useState } from 'react';
import { 
  CartItem, 
  Coupon, 
  StoreSettings 
} from '../types/store';
import { 
  X, 
  Trash2, 
  ShoppingBag, 
  Tag, 
  ArrowLeft, 
  Sparkles, 
  Check, 
  Truck, 
  AlertCircle
} from 'lucide-react';
import { getEffectiveProductPrice } from '../utils/productHelpers';
import { PriceDisplay } from './OmaniRialSymbol';

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  items: CartItem[];
  onUpdateQuantity: (productId: string, quantity: number) => void;
  onRemoveItem: (productId: string) => void;
  onProceedToCheckout: () => void;
  settings: StoreSettings;
  appliedCoupon: Coupon | null;
  onApplyCoupon: (code: string) => Promise<{ success: boolean; message: string }> | { success: boolean; message: string };
  onRemoveCoupon: () => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  isOpen,
  onClose,
  items,
  onUpdateQuantity,
  onRemoveItem,
  onProceedToCheckout,
  settings,
  appliedCoupon,
  onApplyCoupon,
  onRemoveCoupon
}) => {
  const [couponInput, setCouponInput] = useState('');
  const [couponError, setCouponError] = useState('');
  const [couponSuccess, setCouponSuccess] = useState('');
  const [useLoyalty, setUseLoyalty] = useState(false);
  const [isApplyingCoupon, setIsApplyingCoupon] = useState(false);

  if (!isOpen) return null;

  // Calculations (using effective discounted prices)
  const subtotal = items.reduce((sum, item) => sum + getEffectiveProductPrice(item.product).currentPrice * item.quantity, 0);
  const totalQuantity = items.reduce((sum, item) => sum + item.quantity, 0);
  
  // 1. Coupon discount
  let couponDiscount = 0;
  if (appliedCoupon) {
    if (appliedCoupon.discountPercent) {
      couponDiscount = (subtotal * appliedCoupon.discountPercent) / 100;
    } else if (appliedCoupon.discountAmount) {
      couponDiscount = Math.min(subtotal, appliedCoupon.discountAmount);
    }
  }

  // 2. Storewide direct discount
  let storewideDiscount = 0;
  if (settings.storewideDiscountActive && settings.storewideDiscountPercent > 0) {
    storewideDiscount = (subtotal * settings.storewideDiscountPercent) / 100;
  }

  // 3. BOGO Offer: اشتري قضية واحصل على الثانية مجاناً أو بخصم
  let bogoDiscount = 0;
  if (settings.enableBogo && totalQuantity >= (settings.bogoMinQuantity || 2)) {
    const allItemPrices: number[] = [];
    items.forEach(item => {
      const unitPrice = getEffectiveProductPrice(item.product).currentPrice;
      for (let i = 0; i < item.quantity; i++) {
        allItemPrices.push(unitPrice);
      }
    });
    allItemPrices.sort((a, b) => a - b);
    const freeItemPrice = allItemPrices[0] || 0;
    bogoDiscount = settings.bogoType === 'half_price' ? freeItemPrice * 0.5 : freeItemPrice;
  }

  // 4. Loyalty points discount
  let loyaltyDiscount = 0;
  const availablePoints = settings.customerLoyaltyPoints || 150;
  const pointsWorthOmr = (availablePoints / 100) * (settings.omrPer100Points || 1.0);
  if (settings.enableLoyalty && useLoyalty && availablePoints >= (settings.minPointsToRedeem || 50)) {
    loyaltyDiscount = Math.min(subtotal, pointsWorthOmr);
  }

  // Combined discounts
  const totalDiscount = couponDiscount + storewideDiscount + bogoDiscount + loyaltyDiscount;

  // Check if any physical items exist
  const hasPhysical = items.some(i => i.product.type === 'physical');
  const isFreeShipping = !hasPhysical || subtotal >= settings.freeShippingThreshold;
  const shippingFee = isFreeShipping ? 0 : settings.standardShippingFee;

  const vatEnabled = settings.vatEnabled !== false;
  const vatRate = typeof settings.vatRate === 'number' ? settings.vatRate : 0.05;
  const vatIncluded = settings.vatIncludedInPrices !== false;
  const preTaxTotal = Math.max(0, subtotal - totalDiscount + shippingFee);
  const addedVat = vatEnabled && !vatIncluded ? preTaxTotal * vatRate : 0;
  
  // Total
  const total = Math.max(0, preTaxTotal + addedVat);
  
  // Progress towards free shipping
  const shippingRemaining = Math.max(0, settings.freeShippingThreshold - subtotal);
  const shippingProgress = Math.min(100, (subtotal / settings.freeShippingThreshold) * 100);

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponInput.trim() || isApplyingCoupon) return;

    setCouponError('');
    setCouponSuccess('');
    setIsApplyingCoupon(true);
    try {
      const res = await onApplyCoupon(couponInput.trim());
      if (res.success) {
        setCouponSuccess(res.message);
        setCouponInput('');
      } else {
        setCouponError(res.message);
      }
    } catch {
      setCouponError('تعذر التحقق من كود الخصم حالياً');
    } finally {
      setIsApplyingCoupon(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="absolute inset-y-0 left-0 max-w-full flex pl-0 sm:pl-10">
        
        <div className="w-screen max-w-md bg-white border-r border-stone-200 text-stone-900 flex flex-col shadow-2xl">
          
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b border-stone-200 bg-stone-50 shrink-0">
            <div className="flex items-center gap-2">
              <ShoppingBag className="w-5 h-5 text-red-800" />
              <h2 className="font-black text-base text-stone-900">سلة المشتريات</h2>
              <span className="text-xs px-2 py-0.5 rounded-full bg-red-100 text-red-900 font-bold tabular-nums">
                {items.length}
              </span>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Free Shipping Progress (Salla Signature Feature) */}
          {hasPhysical && (
            <div className="p-3 bg-stone-50 border-b border-stone-200 shrink-0">
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="flex items-center gap-1.5 text-stone-700">
                  <Truck className="w-4 h-4 text-red-800" />
                  {isFreeShipping ? (
                    <span className="text-emerald-700 font-bold">تهانينا! حصلت على توصيل مجاني لكافة محافظات سلطنة عُمان</span>
                  ) : (
                    <span>أضف بـ <strong className="text-red-800 font-bold tabular-nums"><PriceDisplay amount={shippingRemaining} decimals={3} currencySymbol={settings.currencySymbol || 'ر.ع'} useNewSymbol={settings.useNewOmaniRialSymbol !== false} amountClassName="text-red-800 font-bold" symbolClassName="w-3.5 h-3.5 text-red-800" /></strong> إضافية للشحن المجاني</span>
                  )}
                </span>
                <span className="text-[11px] text-stone-500 font-mono tabular-nums">{shippingProgress.toFixed(0)}%</span>
              </div>
              <div className="w-full h-1.5 bg-stone-200 rounded-full overflow-hidden">
                <div 
                  className={`h-full transition-all duration-300 ${isFreeShipping ? 'bg-emerald-600' : 'bg-red-800'}`}
                  style={{ width: `${shippingProgress}%` }}
                />
              </div>
            </div>
          )}

          {/* Cart Items List */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#faf8f6]">
            {items.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-4">
                <div className="w-16 h-16 rounded-2xl bg-white border border-stone-200 flex items-center justify-center text-stone-400 shadow-xs">
                  <ShoppingBag className="w-8 h-8 text-stone-300" />
                </div>
                <div className="space-y-1">
                  <h3 className="font-black text-stone-900 text-base">سلة المشتريات فارغة</h3>
                  <p className="text-xs text-stone-600 max-w-xs">
                    لم تختر أي قضية بعد للتحقيق فيها. استكشف ملفات القضايا وابدأ المغامرة الآن!
                  </p>
                </div>
                <button
                  onClick={onClose}
                  className="px-5 py-2.5 rounded-xl bg-red-800 hover:bg-red-900 text-white font-bold text-xs shadow-sm transition-all"
                >
                  تصفح القضايا الآن
                </button>
              </div>
            ) : (
              items.map((item) => (
                <div 
                  key={item.product.id}
                  className="flex items-start gap-3 p-3 rounded-2xl bg-white border border-stone-200 hover:border-red-800/40 shadow-xs transition-colors"
                >
                  <img
                    src={item.product.imageUrl}
                    alt={item.product.title}
                    className="w-16 h-16 rounded-xl object-cover bg-stone-100 shrink-0 border border-stone-200"
                  />

                  <div className="flex-1 min-w-0 space-y-1">
                    <h4 className="font-bold text-xs text-stone-900 truncate">
                      {item.product.title}
                    </h4>
                    <div className="text-[11px] text-red-800 font-bold">
                      {item.product.type === 'physical' ? 'صندوق ورقي فاخر' : 'ملف رقمي فوري'}
                    </div>

                    <div className="flex items-center justify-between pt-1">
                      {/* Price */}
                      <span className="text-xs font-black text-red-800 tabular-nums">
                        <PriceDisplay
                          amount={getEffectiveProductPrice(item.product).currentPrice * item.quantity}
                          decimals={settings.currencyDecimals ?? 3}
                          currencySymbol={settings.currencySymbol || 'ر.ع'}
                          useNewSymbol={settings.useNewOmaniRialSymbol !== false}
                          amountClassName="text-xs font-black text-red-800"
                          symbolClassName="w-3.5 h-3.5 text-red-800"
                        />
                      </span>

                      {/* Quantity Stepper */}
                      <div className="flex items-center border border-stone-300 bg-white rounded-lg overflow-hidden shadow-xs">
                        <button
                          onClick={() => onUpdateQuantity(item.product.id, item.quantity - 1)}
                          className="px-2 py-0.5 text-xs text-stone-600 hover:text-stone-900 hover:bg-stone-100 font-bold"
                        >
                          -
                        </button>
                        <span className="px-2 text-xs font-bold tabular-nums text-stone-900">
                          {item.quantity}
                        </span>
                        <button
                          onClick={() => {
                            const maxQ = item.product.maxPurchaseQty && item.product.maxPurchaseQty > 0 ? item.product.maxPurchaseQty : 99;
                            if (item.quantity < maxQ) {
                              onUpdateQuantity(item.product.id, item.quantity + 1);
                            }
                          }}
                          className="px-2 py-0.5 text-xs text-stone-600 hover:text-stone-900 hover:bg-stone-100 font-bold"
                        >
                          +
                        </button>
                      </div>

                      {/* Remove Button */}
                      <button
                        onClick={() => onRemoveItem(item.product.id)}
                        className="text-stone-400 hover:text-red-700 p-1 transition-colors"
                        title="حذف القضية"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Footer & Checkout Area */}
          {items.length > 0 && (
            <div className="p-4 border-t border-stone-200 bg-white space-y-4 shrink-0">
              
              {/* BOGO Offer Banner */}
              {bogoDiscount > 0 && (
                <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-xs flex items-center justify-between text-red-900 font-bold shadow-xs">
                  <div className="flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-red-800 shrink-0" />
                    <span>{settings.bogoText || 'عرض خاص: اشتري قضية واحصل على الثانية مجاناً!'}</span>
                  </div>
                  <span className="text-red-800 tabular-nums font-black shrink-0 inline-flex items-center gap-0.5">
                    - <PriceDisplay amount={bogoDiscount} decimals={3} currencySymbol={settings.currencySymbol || 'ر.ع'} useNewSymbol={settings.useNewOmaniRialSymbol !== false} symbolClassName="w-3.5 h-3.5 text-red-800" />
                  </span>
                </div>
              )}

              {/* Loyalty Points Redemption Box */}
              {settings.enableLoyalty && availablePoints > 0 && (
                <div className="p-2.5 rounded-xl bg-amber-50/80 border border-amber-200 text-xs flex items-center justify-between shadow-xs">
                  <div>
                    <span className="font-bold text-amber-950 block">مكافآت المحققين (نقاط الولاء)</span>
                    <span className="text-[11px] text-amber-800">
                      لديك {availablePoints} نقطة (تساوي {pointsWorthOmr.toFixed(3)} ر.ع خصم)
                    </span>
                  </div>
                  <label className="flex items-center gap-1.5 cursor-pointer bg-white px-2.5 py-1 rounded-lg border border-amber-300 text-[11px] font-black text-amber-900 shadow-xs">
                    <input 
                      type="checkbox" 
                      checked={useLoyalty} 
                      onChange={(e) => setUseLoyalty(e.target.checked)} 
                      className="accent-red-800 w-3.5 h-3.5"
                    />
                    <span>استبدال النقاط</span>
                  </label>
                </div>
              )}

              {/* Coupon Applicator */}
              <div>
                {appliedCoupon ? (
                  <div className="flex items-center justify-between p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs">
                    <div className="flex items-center gap-2 text-emerald-800 font-bold">
                      <Tag className="w-3.5 h-3.5" />
                      <span>تم تطبيق كود: {appliedCoupon.code}</span>
                      <span className="text-emerald-700">
                        ({appliedCoupon.discountPercent ? `${appliedCoupon.discountPercent}%` : `${appliedCoupon.discountAmount} ر.ع`})
                      </span>
                    </div>
                    <button
                      onClick={onRemoveCoupon}
                      className="text-stone-500 hover:text-red-700 text-xs underline font-medium"
                    >
                      إلغاء الكود
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleApplyCoupon} className="space-y-1">
                    <div className="flex items-center gap-2">
                      <div className="relative flex-1">
                        <Tag className="w-3.5 h-3.5 absolute right-3 top-1/2 -translate-y-1/2 text-stone-400" />
                        <input
                          type="text"
                          placeholder="كود الخصم (جرب OMAN15)"
                          value={couponInput}
                          onChange={(e) => setCouponInput(e.target.value)}
                          className="w-full bg-white border border-stone-300 rounded-xl pr-9 pl-3 py-1.5 text-xs text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-red-800 uppercase"
                        />
                      </div>
                      <button
                        type="submit"
                        disabled={isApplyingCoupon}
                        className="px-3.5 py-1.5 rounded-xl bg-stone-100 hover:bg-stone-200 disabled:opacity-60 text-stone-800 text-xs font-bold transition-colors border border-stone-300 cursor-pointer"
                      >
                        {isApplyingCoupon ? '...' : 'تطبيق'}
                      </button>
                    </div>
                    {couponError && (
                      <p className="text-[11px] text-red-600 flex items-center gap-1">
                        <AlertCircle className="w-3 h-3" />
                        <span>{couponError}</span>
                      </p>
                    )}
                  </form>
                )}
              </div>

              {/* Price Breakdown */}
              <div className="space-y-1.5 text-xs text-stone-600">
                <div className="flex justify-between">
                  <span>المجموع الفرعي ({totalQuantity} قضايا)</span>
                  <span className="text-stone-900 font-bold tabular-nums">
                    <PriceDisplay amount={subtotal} decimals={3} currencySymbol={settings.currencySymbol || 'ر.ع'} useNewSymbol={settings.useNewOmaniRialSymbol !== false} symbolClassName="w-3.5 h-3.5 text-stone-700" />
                  </span>
                </div>
                {bogoDiscount > 0 && (
                  <div className="flex justify-between text-red-800 font-bold">
                    <span>عرض القضية الثانية مجاناً (BOGO)</span>
                    <span className="tabular-nums">- <PriceDisplay amount={bogoDiscount} decimals={3} currencySymbol={settings.currencySymbol || 'ر.ع'} useNewSymbol={settings.useNewOmaniRialSymbol !== false} symbolClassName="w-3.5 h-3.5 text-red-800" /></span>
                  </div>
                )}
                {storewideDiscount > 0 && (
                  <div className="flex justify-between text-red-800 font-bold">
                    <span>خصم المتجر المباشر ({settings.storewideDiscountPercent}%)</span>
                    <span className="tabular-nums">- <PriceDisplay amount={storewideDiscount} decimals={3} currencySymbol={settings.currencySymbol || 'ر.ع'} useNewSymbol={settings.useNewOmaniRialSymbol !== false} symbolClassName="w-3.5 h-3.5 text-red-800" /></span>
                  </div>
                )}
                {couponDiscount > 0 && (
                  <div className="flex justify-between text-emerald-700 font-bold">
                    <span>خصم كود القسيمة</span>
                    <span className="tabular-nums">- <PriceDisplay amount={couponDiscount} decimals={3} currencySymbol={settings.currencySymbol || 'ر.ع'} useNewSymbol={settings.useNewOmaniRialSymbol !== false} symbolClassName="w-3.5 h-3.5 text-emerald-700" /></span>
                  </div>
                )}
                {loyaltyDiscount > 0 && (
                  <div className="flex justify-between text-amber-800 font-bold">
                    <span>خصم استبدال نقاط الولاء</span>
                    <span className="tabular-nums">- <PriceDisplay amount={loyaltyDiscount} decimals={3} currencySymbol={settings.currencySymbol || 'ر.ع'} useNewSymbol={settings.useNewOmaniRialSymbol !== false} symbolClassName="w-3.5 h-3.5 text-amber-800" /></span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>تكلفة التوصيل (داخل عُمان)</span>
                  <span className="font-bold tabular-nums">
                    {shippingFee === 0 ? (
                      <span className="text-emerald-700 font-bold">مجاني</span>
                    ) : (
                      <PriceDisplay amount={shippingFee} decimals={3} currencySymbol={settings.currencySymbol || 'ر.ع'} useNewSymbol={settings.useNewOmaniRialSymbol !== false} symbolClassName="w-3.5 h-3.5 text-stone-700" />
                    )}
                  </span>
                </div>
                {vatEnabled && (
                  <div className="flex justify-between text-[11px] text-stone-400">
                    <span>ضريبة القيمة المضافة ({Math.round(vatRate * 100)}%)</span>
                    <span>
                      {vatIncluded ? 'مشمولة في الأسعار' : <>+ <PriceDisplay amount={addedVat} decimals={3} currencySymbol={settings.currencySymbol || 'ر.ع'} useNewSymbol={settings.useNewOmaniRialSymbol !== false} symbolClassName="w-3 h-3 text-stone-400" /></>}
                    </span>
                  </div>
                )}

                <div className="border-t border-stone-200 pt-2 flex justify-between text-base font-black text-stone-900">
                  <span>المجموع النهائي</span>
                  <div className="flex items-baseline gap-1 text-red-800">
                    <PriceDisplay
                      amount={total}
                      decimals={3}
                      currencySymbol={settings.currencySymbol || 'ر.ع'}
                      useNewSymbol={settings.useNewOmaniRialSymbol !== false}
                      amountClassName="text-base font-black text-red-800"
                      symbolClassName="w-4 h-4 text-red-900"
                    />
                  </div>
                </div>
              </div>

              {/* Checkout Trigger Button */}
              <button
                onClick={onProceedToCheckout}
                className="w-full py-3.5 px-4 rounded-xl bg-red-800 hover:bg-red-900 text-white font-black text-sm shadow-md transition-all flex items-center justify-center gap-2 group"
              >
                <span>متابعة إتمام الطلب</span>
                <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
              </button>

            </div>
          )}

        </div>

      </div>
    </div>
  );
};
