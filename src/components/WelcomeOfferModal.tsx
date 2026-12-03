import React, { useState } from 'react';
import {
  X,
  Gift,
  Copy,
  Check,
  MessageCircle,
  Sparkles,
  Edit3,
  Phone
} from 'lucide-react';
import { StoreSettings, WelcomeOfferConfig } from '../types/store';

interface WelcomeOfferModalProps {
  settings: StoreSettings;
  isPreviewDevice?: boolean;
  forceShowOffer?: boolean;
  isAdminView?: boolean;
  isQuickEdit?: boolean;
  onQuickEdit?: () => void;
  onApplyCoupon?: (code: string) => Promise<{ success: boolean; message: string }>;
}

const DISMISS_STORAGE_KEY = 'case_file_welcome_dismissed';
const LEADS_STORAGE_KEY = 'case_file_whatsapp_leads';

export const DEFAULT_WELCOME_OFFER: WelcomeOfferConfig = {
  enabled: true,
  imageUrl: '/src/assets/images/product_case_box_deluxe_1793955872923.jpg',
  badgeText: 'عرض المحقق الخاص 🔍',
  title: 'يا محقق عرضك ينتظرك',
  subtitle: 'اشتر قضية والثانية مجانا',
  ctaText: 'اضغط هنا وخذ كوبونك على الواتس',
  disclaimerText:
    '*بتعبئة هذا النموذج ستقوم بالتسجيل لتلقي رسائلنا على الواتس ويمكنك الالغاء في اي وقت',
  couponCode: 'CASE2FREE',
  floatingButtonText: 'عرض المحقق',
  deliveryMode: 'whatsapp'
};

export const WelcomeOfferModal: React.FC<WelcomeOfferModalProps> = ({
  settings,
  isPreviewDevice = false,
  forceShowOffer = false,
  isAdminView = false,
  isQuickEdit = false,
  onQuickEdit,
  onApplyCoupon
}) => {
  const offer: WelcomeOfferConfig = {
    ...DEFAULT_WELCOME_OFFER,
    ...(settings.welcomeOffer || {})
  };

  const [isOpen, setIsOpen] = useState<boolean>(() => {
    if (isAdminView) return false;
    if (isPreviewDevice) return forceShowOffer;
    if (offer.enabled === false) return false;
    try {
      return sessionStorage.getItem(DISMISS_STORAGE_KEY) !== '1';
    } catch {
      return true;
    }
  });

  const [phoneInput, setPhoneInput] = useState('');
  const [nameInput, setNameInput] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [couponAppliedNotice, setCouponAppliedNotice] = useState<string | null>(null);

  if (isAdminView || offer.enabled === false) {
    return null;
  }

  if (isPreviewDevice && !forceShowOffer) {
    return null;
  }

  const primaryColor = settings.primaryColor || '#800000';
  const whatsappTarget = (settings.supportWhatsapp || settings.whatsapp || '96891234567').replace(/\D/g, '');
  const cleanCode = (offer.couponCode || 'CASE2FREE').trim().toUpperCase();
  const isWhatsappOnlyMode = offer.deliveryMode !== 'direct';

  const handleDismiss = () => {
    setIsOpen(false);
    try {
      sessionStorage.setItem(DISMISS_STORAGE_KEY, '1');
    } catch {}
  };

  const handleReopen = () => {
    setIsOpen(true);
  };

  const buildWhatsappUrl = (phoneVal: string, nameVal: string) => {
    const msg = isWhatsappOnlyMode
      ? `مرحباً متجر ${settings.storeName} 🔍\n` +
        `أرغب بالحصول على كوبون العرض الترحيبي (${offer.subtitle})\n` +
        `رقمي: ${phoneVal.trim()}` +
        (nameVal.trim() ? `\nالاسم: ${nameVal.trim()}` : '')
      : `مرحباً متجر ${settings.storeName} 🔍\n` +
        `أرغب بالحصول على كود العرض الترحيبي (${offer.subtitle}): ${cleanCode}\n` +
        `رقمي المسجل: ${phoneVal.trim()}` +
        (nameVal.trim() ? `\nالاسم: ${nameVal.trim()}` : '');
    return `https://wa.me/${whatsappTarget}?text=${encodeURIComponent(msg)}`;
  };

  const whatsappUrl = buildWhatsappUrl(phoneInput, nameInput);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedDigits = phoneInput.replace(/\D/g, '');
    if (cleanedDigits.length < 8) {
      setFormError('يرجى إدخال رقم واتساب صحيح (مثال: 91234567 أو 96891234567)');
      return;
    }

    setFormError(null);
    try {
      const existingRaw = localStorage.getItem(LEADS_STORAGE_KEY);
      const existing = existingRaw ? (JSON.parse(existingRaw) as Array<Record<string, string>>) : [];
      const lead = {
        name: nameInput.trim() || 'محقق جديد',
        phone: cleanedDigits,
        couponCode: isWhatsappOnlyMode ? 'WHATSAPP_DELIVERY' : cleanCode,
        createdAt: new Date().toISOString()
      };
      localStorage.setItem(LEADS_STORAGE_KEY, JSON.stringify([lead, ...existing].slice(0, 100)));
    } catch {}

    setSubmitted(true);

    if (isWhatsappOnlyMode) {
      try {
        const link = document.createElement('a');
        link.href = buildWhatsappUrl(phoneInput, nameInput);
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      } catch {}
      return;
    }

    if (onApplyCoupon && cleanCode) {
      try {
        const res = await onApplyCoupon(cleanCode);
        if (res.success) {
          setCouponAppliedNotice(`تم تفعيل الكود ${cleanCode} في سلتك تلقائياً!`);
        }
      } catch {}
    }
  };

  const handleCopyCode = () => {
    try {
      navigator.clipboard.writeText(cleanCode);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    } catch {}
  };

  return (
    <>
      {/* Minimized Compact Floating Left-Side Icon Mark after closing */}
      {!isOpen && (
        <button
          type="button"
          onClick={handleReopen}
          style={{ backgroundColor: primaryColor }}
          className="fixed bottom-4 left-4 z-40 group w-11 h-11 rounded-full text-white shadow-xl border-2 border-white/90 flex items-center justify-center hover:scale-110 active:scale-95 transition-all cursor-pointer animate-in fade-in slide-in-from-left-4 duration-300"
          aria-label={offer.floatingButtonText || 'عرض خاص'}
          title={offer.floatingButtonText || 'عرض خاص'}
        >
          <Gift className="w-5 h-5 text-amber-300" />
          <span className="absolute -top-0.5 -right-0.5 w-3 h-3 rounded-full bg-amber-400 border-2 border-white shadow-xs" />
        </button>
      )}

      {/* Compact Welcome Offer Card Modal */}
      {isOpen && (
        <div
          className="fixed inset-0 z-50 bg-stone-950/65 backdrop-blur-xs flex items-center justify-center p-3 animate-in fade-in duration-200"
          onClick={handleDismiss}
        >
          <div
            className="relative w-full max-w-[335px] sm:max-w-[360px] bg-white rounded-2xl overflow-hidden shadow-2xl border border-stone-200 text-stone-900 animate-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Compact Top Image Section */}
            <div className="relative h-32 sm:h-36 bg-stone-900 overflow-hidden">
              <img
                src={offer.imageUrl || DEFAULT_WELCOME_OFFER.imageUrl}
                alt={offer.title}
                className="w-full h-full object-cover object-center"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-stone-950/85 via-stone-950/20 to-transparent" />

              {/* Close X Button */}
              <button
                type="button"
                onClick={handleDismiss}
                className="absolute top-2.5 left-2.5 z-20 w-8 h-8 rounded-full bg-white/95 hover:bg-white text-stone-900 shadow-md flex items-center justify-center transition-transform hover:scale-105 cursor-pointer"
                aria-label="إغلاق البطاقة"
                title="إغلاق"
              >
                <X className="w-4 h-4" />
              </button>

              {/* Quick Edit Pencil when merchant enabled quick edit */}
              {isQuickEdit && onQuickEdit && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onQuickEdit();
                  }}
                  className="absolute top-2.5 right-2.5 z-20 px-2.5 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-stone-950 font-black text-[10px] flex items-center gap-1 shadow-md cursor-pointer"
                >
                  <Edit3 className="w-3 h-3" />
                  <span>تعديل</span>
                </button>
              )}

              {/* Offer Badge */}
              {offer.badgeText && (
                <div className="absolute bottom-2.5 right-3 z-10 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-400 text-stone-950 text-[10px] font-black shadow">
                  <Sparkles className="w-3 h-3" />
                  <span>{offer.badgeText}</span>
                </div>
              )}
            </div>

            {/* Compact Card Content Body */}
            <div className="p-4 sm:p-5 text-center space-y-3 bg-[#faf8f6]">
              <div className="space-y-1.5">
                <h2 className="text-lg sm:text-xl font-black text-stone-900 leading-snug">
                  {offer.title}
                </h2>
                <div
                  style={{ borderColor: `${primaryColor}33`, color: primaryColor }}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-red-50 border font-black text-xs sm:text-sm"
                >
                  <Gift className="w-3.5 h-3.5 shrink-0" />
                  <span>{offer.subtitle}</span>
                </div>
              </div>

              {!submitted ? (
                <form onSubmit={handleSubmit} className="space-y-2.5 pt-0.5">
                  <div className="space-y-1.5 text-right">
                    <input
                      type="text"
                      value={nameInput}
                      onChange={(e) => setNameInput(e.target.value)}
                      placeholder="اسم المحقق (اختياري)"
                      className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2 text-xs text-stone-900 focus:outline-none focus:border-red-800"
                    />
                    <div className="relative">
                      <Phone className="w-3.5 h-3.5 text-stone-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="tel"
                        required
                        dir="ltr"
                        value={phoneInput}
                        onChange={(e) => setPhoneInput(e.target.value)}
                        placeholder="+968 9XXXXXXX"
                        className="w-full bg-white border border-stone-300 rounded-xl pr-9 pl-3 py-2 text-xs font-mono font-bold text-stone-900 text-right focus:outline-none focus:border-red-800"
                      />
                    </div>
                  </div>

                  {formError && (
                    <div className="text-[11px] font-bold text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-1.5">
                      {formError}
                    </div>
                  )}

                  <button
                    type="submit"
                    style={{ backgroundColor: primaryColor }}
                    className="w-full py-2.5 px-4 rounded-xl text-white font-black text-xs shadow-md hover:opacity-95 active:scale-[0.99] transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <MessageCircle className="w-4 h-4 shrink-0" />
                    <span>{offer.ctaText}</span>
                  </button>

                  {offer.disclaimerText && (
                    <p className="text-[10px] text-stone-500 leading-snug pt-0.5">
                      {offer.disclaimerText}
                    </p>
                  )}
                </form>
              ) : isWhatsappOnlyMode ? (
                <div className="space-y-2.5 pt-1 animate-in fade-in">
                  <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-950 leading-relaxed">
                    تم تسجيل رقمك بنجاح! اضغطي الزر أدناه للانتقال إلى الواتساب واستلام كوبونك من فريق المتجر مباشرة.
                  </div>

                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs shadow-md transition-all flex items-center justify-center gap-2"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>فتح الواتساب واستلام الكوبون 💬</span>
                  </a>

                  <button
                    type="button"
                    onClick={handleDismiss}
                    className="w-full py-2 rounded-xl bg-stone-200/80 hover:bg-stone-200 text-stone-800 font-bold text-xs transition-colors cursor-pointer"
                  >
                    متابعة تصفح المتجر
                  </button>
                </div>
              ) : (
                <div className="space-y-2.5 pt-1 animate-in fade-in">
                  <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 space-y-2">
                    <div className="text-xs font-black text-emerald-900">
                      تم تسجيل رقمك بنجاح! إليك كوبونك الحصري:
                    </div>

                    <div className="flex items-center justify-between gap-2 bg-white border-2 border-dashed border-emerald-400 rounded-xl px-3 py-2">
                      <span className="font-mono font-black text-sm tracking-wider text-stone-900 select-all">
                        {cleanCode}
                      </span>
                      <button
                        type="button"
                        onClick={handleCopyCode}
                        className="px-2.5 py-1 rounded-lg bg-stone-900 hover:bg-black text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                      >
                        {copiedCode ? (
                          <>
                            <Check className="w-3 h-3 text-emerald-400" />
                            <span>تم النسخ</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" />
                            <span>نسخ الكود</span>
                          </>
                        )}
                      </button>
                    </div>

                    {couponAppliedNotice && (
                      <div className="text-[11px] font-bold text-emerald-700">
                        {couponAppliedNotice}
                      </div>
                    )}
                  </div>

                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs shadow-md transition-all flex items-center justify-center gap-2"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>تأكيد الطلب عبر الواتس</span>
                  </a>

                  <button
                    type="button"
                    onClick={handleDismiss}
                    className="w-full py-2 rounded-xl bg-stone-200/80 hover:bg-stone-200 text-stone-800 font-bold text-xs transition-colors cursor-pointer"
                  >
                    متابعة التصفح واختيار القضايا
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
