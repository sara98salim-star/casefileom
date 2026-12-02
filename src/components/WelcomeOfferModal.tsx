import React, { useState } from 'react';
import {
  X,
  SearchCode,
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
  floatingButtonText: 'اكتشف القضية'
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

  const handleDismiss = () => {
    setIsOpen(false);
    try {
      sessionStorage.setItem(DISMISS_STORAGE_KEY, '1');
    } catch {}
  };

  const handleReopen = () => {
    setIsOpen(true);
  };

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
        couponCode: cleanCode,
        createdAt: new Date().toISOString()
      };
      localStorage.setItem(LEADS_STORAGE_KEY, JSON.stringify([lead, ...existing].slice(0, 100)));
    } catch {}

    setSubmitted(true);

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

  const whatsappClaimMessage = encodeURIComponent(
    `مرحباً متجر ${settings.storeName} 🔍\n` +
      `أرغب بالحصول على كود العرض الترحيبي (${offer.subtitle}): ${cleanCode}\n` +
      `رقمي المسجل: ${phoneInput.trim()}` +
      (nameInput.trim() ? `\nالاسم: ${nameInput.trim()}` : '')
  );
  const whatsappUrl = `https://wa.me/${whatsappTarget}?text=${whatsappClaimMessage}`;

  return (
    <>
      {/* Minimized Floating Right-Side Button ("اكتشف القضية") after closing */}
      {!isOpen && (
        <button
          type="button"
          onClick={handleReopen}
          style={{ backgroundColor: primaryColor }}
          className="fixed bottom-6 right-4 z-40 group flex items-center gap-2.5 pl-4 pr-3.5 py-3 rounded-full text-white font-black text-xs sm:text-sm shadow-2xl border-2 border-white/80 hover:scale-105 active:scale-95 transition-all cursor-pointer animate-in fade-in slide-in-from-right-4 duration-300"
          aria-label={offer.floatingButtonText || 'اكتشف القضية'}
        >
          <span className="w-7 h-7 rounded-full bg-white/15 flex items-center justify-center shrink-0">
            <SearchCode className="w-4 h-4 text-amber-300" />
          </span>
          <span>{offer.floatingButtonText || 'اكتشف القضية'}</span>
          <span className="w-2 h-2 rounded-full bg-amber-300 animate-ping" />
        </button>
      )}

      {/* Welcome Offer Card Modal */}
      {isOpen && (
        <div
          className="fixed inset-0 z-50 bg-stone-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-200"
          onClick={handleDismiss}
        >
          <div
            className="relative w-full max-w-md bg-white rounded-3xl overflow-hidden shadow-2xl border border-stone-200 text-stone-900 animate-in zoom-in-95 duration-200 max-h-[92vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Top Image Section */}
            <div className="relative h-48 sm:h-56 bg-stone-900 overflow-hidden">
              <img
                src={offer.imageUrl || DEFAULT_WELCOME_OFFER.imageUrl}
                alt={offer.title}
                className="w-full h-full object-cover object-center"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-stone-950/85 via-stone-950/25 to-transparent" />

              {/* Close X Button */}
              <button
                type="button"
                onClick={handleDismiss}
                className="absolute top-3 left-3 z-20 w-9 h-9 rounded-full bg-white/95 hover:bg-white text-stone-900 shadow-lg flex items-center justify-center transition-transform hover:scale-105 cursor-pointer"
                aria-label="إغلاق البطاقة"
                title="إغلاق"
              >
                <X className="w-5 h-5" />
              </button>

              {/* Quick Edit Pencil when merchant enabled quick edit */}
              {isQuickEdit && onQuickEdit && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onQuickEdit();
                  }}
                  className="absolute top-3 right-3 z-20 px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-black text-[11px] flex items-center gap-1 shadow-lg cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>تعديل البطاقة ✏️</span>
                </button>
              )}

              {/* Offer Badge */}
              {offer.badgeText && (
                <div className="absolute bottom-3 right-4 z-10 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400 text-stone-950 text-[11px] font-black shadow-md">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{offer.badgeText}</span>
                </div>
              )}
            </div>

            {/* Card Content Body */}
            <div className="p-6 text-center space-y-4 bg-[#faf8f6]">
              <div className="space-y-2">
                <h2 className="text-2xl sm:text-[26px] font-black text-stone-900 leading-snug">
                  {offer.title}
                </h2>
                <div
                  style={{ borderColor: `${primaryColor}33`, color: primaryColor }}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-red-50 border font-black text-sm sm:text-base shadow-2xs"
                >
                  <Gift className="w-4 h-4 shrink-0" />
                  <span>{offer.subtitle}</span>
                </div>
              </div>

              {!submitted ? (
                <form onSubmit={handleSubmit} className="space-y-3 pt-1">
                  <div className="space-y-2 text-right">
                    <input
                      type="text"
                      value={nameInput}
                      onChange={(e) => setNameInput(e.target.value)}
                      placeholder="اسم المحقق (اختياري)"
                      className="w-full bg-white border border-stone-300 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-stone-900 focus:outline-none focus:border-red-800"
                    />
                    <div className="relative">
                      <Phone className="w-4 h-4 text-stone-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="tel"
                        required
                        dir="ltr"
                        value={phoneInput}
                        onChange={(e) => setPhoneInput(e.target.value)}
                        placeholder="+968 9XXXXXXX"
                        className="w-full bg-white border border-stone-300 rounded-xl pr-10 pl-3.5 py-3 text-xs sm:text-sm font-mono font-bold text-stone-900 text-right focus:outline-none focus:border-red-800"
                      />
                    </div>
                  </div>

                  {formError && (
                    <div className="text-[11px] font-bold text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
                      {formError}
                    </div>
                  )}

                  <button
                    type="submit"
                    style={{ backgroundColor: primaryColor }}
                    className="w-full py-3.5 px-4 rounded-2xl text-white font-black text-xs sm:text-sm shadow-lg hover:opacity-95 active:scale-[0.99] transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <MessageCircle className="w-4 h-4 shrink-0" />
                    <span>{offer.ctaText}</span>
                  </button>

                  {offer.disclaimerText && (
                    <p className="text-[11px] text-stone-500 leading-relaxed pt-1">
                      {offer.disclaimerText}
                    </p>
                  )}
                </form>
              ) : (
                <div className="space-y-3.5 pt-1 animate-in fade-in">
                  <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-2.5">
                    <div className="text-xs font-black text-emerald-900">
                      تم تسجيل رقمك بنجاح! إليك كوبونك الحصري:
                    </div>

                    <div className="flex items-center justify-between gap-2 bg-white border-2 border-dashed border-emerald-400 rounded-xl px-3.5 py-2.5">
                      <span className="font-mono font-black text-base tracking-wider text-stone-900 select-all">
                        {cleanCode}
                      </span>
                      <button
                        type="button"
                        onClick={handleCopyCode}
                        className="px-3 py-1.5 rounded-lg bg-stone-900 hover:bg-black text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                      >
                        {copiedCode ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-400" />
                            <span>تم النسخ</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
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
                    className="w-full py-3.5 px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs sm:text-sm shadow-md transition-all flex items-center justify-center gap-2"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>استلام وتأكيد الكوبون عبر الواتس الآن</span>
                  </a>

                  <button
                    type="button"
                    onClick={handleDismiss}
                    className="w-full py-2.5 rounded-xl bg-stone-200/80 hover:bg-stone-200 text-stone-800 font-bold text-xs transition-colors cursor-pointer"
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
