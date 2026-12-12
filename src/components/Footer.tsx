import React, { useState, useEffect } from 'react';
import { StoreSettings } from '../types/store';
import { FolderLock, PhoneCall, Mail, MapPin } from 'lucide-react';

interface FooterProps {
  settings: StoreSettings;
  onOpenTracker: () => void;
  onOpenContact?: () => void;
  isVerifiedAdmin?: boolean;
  isQuickEdit?: boolean;
  onOpenQuickEditFooter?: () => void;
}

export const Footer: React.FC<FooterProps> = ({
  settings,
  onOpenTracker,
  onOpenContact,
  isVerifiedAdmin = false,
  isQuickEdit,
  onOpenQuickEditFooter
}) => {
  const [logoError, setLogoError] = useState(false);
  const [policyNotice, setPolicyNotice] = useState<string | null>(null);

  useEffect(() => {
    setLogoError(false);
  }, [settings.storeLogoUrl]);

  const showNotice = (msg: string) => {
    setPolicyNotice((prev) => (prev === msg ? null : msg));
  };

  const paddingClasses =
    settings.footerPadding === 'compact'
      ? 'pt-8 pb-6'
      : settings.footerPadding === 'spacious'
      ? 'pt-20 pb-14'
      : 'pt-12 pb-8';

  const showBrandCol = settings.showFooterBrandCol !== false;
  const showQuickLinks = settings.showFooterQuickLinks !== false;
  const showPoliciesCol = settings.showFooterPoliciesCol !== false;
  const showContactCol = settings.showFooterContactCol !== false;
  const showPaymentBar = settings.showFooterPaymentBar !== false;

  const visibleColumnsCount =
    (showBrandCol ? 2 : 0) +
    (showQuickLinks ? 1 : 0) +
    (showPoliciesCol ? 1 : 0) +
    (showContactCol ? 1 : 0);

  const themeId = settings.activeThemeId || 'kushk_classic';
  const resolvedFooterBg =
    !settings.footerBgColor || settings.footerBgColor === '#660e18'
      ? 'var(--kshk-primary)'
      : settings.footerBgColor;

  const footerShapeClass =
    themeId === 'oman_heritage'
      ? 'rounded-t-3xl'
      : themeId === 'noir_luxury'
      ? 'border-t-2 border-t-[var(--kshk-primary)]'
      : '';

  return (
    <footer
      style={{ backgroundColor: resolvedFooterBg }}
      className={`text-white border-t border-white/15 ${paddingClasses} ${footerShapeClass} relative`}
    >
      {isVerifiedAdmin && isQuickEdit && onOpenQuickEditFooter && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 mb-4">
          <button
            type="button"
            onClick={onOpenQuickEditFooter}
            className="px-3.5 py-1.5 rounded-lg bg-white text-[#b51a00] font-bold text-xs flex items-center gap-1.5 shadow cursor-pointer"
          >
            <span>تعديل محتوى التذييل ✏️</span>
          </button>
        </div>
      )}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-10">
        {settings.footerCustomNote && settings.footerCustomNote.trim() && (
          <div className="p-3.5 rounded-xl bg-white/10 border border-white/20 text-center text-xs font-semibold text-white">
            {settings.footerCustomNote}
          </div>
        )}

        {visibleColumnsCount > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8 text-sm">
            {/* Brand Column */}
            {showBrandCol && (
              <div className="lg:col-span-2 space-y-4">
                <div className="flex items-center gap-3">
                  {settings.storeLogoUrl && !logoError ? (
                    <img
                      src={settings.storeLogoUrl}
                      alt={settings.storeName || 'ملف قضية'}
                      onError={() => setLogoError(true)}
                      className="max-h-11 w-auto object-contain bg-white rounded-lg p-1 shrink-0"
                    />
                  ) : (
                    <div className="w-11 h-11 rounded-lg bg-white flex items-center justify-center text-[#b51a00] shrink-0">
                      <FolderLock className="w-5 h-5 text-[#b51a00]" />
                    </div>
                  )}
                  <span className="font-heading font-black text-xl text-white">
                    {settings.storeName || 'ملف قضية'}
                  </span>
                </div>

                <p className="text-white/80 text-xs sm:text-sm leading-relaxed max-w-sm">
                  {settings.footerAboutText ||
                    'اكتشف كونان الذي بداخلك، وكُن مُحققنا البطل — متجر عُماني متخصص في ألعاب التحقيق والغموض الجنائي الواقعية.'}
                </p>

                {settings.showFooterLegalBadge !== false && (
                  <div className="text-[11px] text-white/75 flex flex-wrap gap-x-4 gap-y-1 pt-1">
                    <span>السجل التجاري: <strong className="text-white font-mono">{settings.commercialRegister}</strong></span>
                    <span>بطاقة ريادة: <strong className="text-white font-mono">{settings.riyadaNumber}</strong></span>
                  </div>
                )}
              </div>
            )}

            {/* Quick Links */}
            {showQuickLinks && (
              <div className="space-y-3">
                <h4 className="font-heading text-xs font-bold text-white/75">
                  متجر
                </h4>
                <ul className="space-y-2.5 text-white/80 text-sm">
                  <li>
                    <button
                      type="button"
                      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                      className="hover:text-white transition-colors cursor-pointer"
                    >
                      كل المنتجات
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => {
                        document.getElementById('best-sellers')?.scrollIntoView({ behavior: 'smooth' });
                      }}
                      className="hover:text-white transition-colors cursor-pointer"
                    >
                      اختيار المحققين الأول
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={onOpenTracker}
                      className="hover:text-white transition-colors cursor-pointer"
                    >
                      حالة الطلب وتتبع الشحنة
                    </button>
                  </li>
                  {settings.sections?.showFaq !== false && (
                    <li>
                      <button
                        type="button"
                        onClick={() => {
                          document.getElementById('faq-section')?.scrollIntoView({ behavior: 'smooth' });
                        }}
                        className="hover:text-white transition-colors cursor-pointer"
                      >
                        الأسئلة الشائعة
                      </button>
                    </li>
                  )}
                </ul>
              </div>
            )}

            {/* Policies & Help (Merchant Customizable) */}
            {showPoliciesCol && (
              <div className="space-y-3">
                <h4 className="font-heading text-xs font-bold text-white/75">
                  {settings.footerHelpTitle?.trim() || 'المساعدة'}
                </h4>
                <ul className="space-y-2.5 text-white/80 text-sm">
                  {settings.showFooterShippingLink !== false && (
                    <li>
                      <button
                        type="button"
                        onClick={() =>
                          showNotice(
                            settings.footerShippingText?.trim() ||
                              'نشحن في سلطنة عُمان عبر جيناكم وأسياد إكسبريس (1-3 أيام عمل)، وشحن سريع لدول الخليج.'
                          )
                        }
                        className="hover:text-white transition-colors cursor-pointer text-right"
                      >
                        {settings.footerShippingTitle?.trim() || 'الشحن والتوصيل'}
                      </button>
                    </li>
                  )}
                  {settings.showFooterReturnPrivacyLink !== false && (
                    <li>
                      <button
                        type="button"
                        onClick={() =>
                          showNotice(
                            settings.footerReturnPrivacyText?.trim() ||
                              'سياسة الاسترجاع والخصوصية: نظراً لطبيعة ألعاب الغموض، لا يمكن استرجاع الملفات بعد فتح الختم أو تحميل النسخة الرقمية، وبياناتك محفوظة بسرية تامة.'
                          )
                        }
                        className="hover:text-white transition-colors cursor-pointer text-right"
                      >
                        {settings.footerReturnPrivacyTitle?.trim() || 'المرتجعات والخصوصية'}
                      </button>
                    </li>
                  )}
                  {onOpenContact && (
                    <li>
                      <button
                        type="button"
                        onClick={onOpenContact}
                        className="hover:text-white transition-colors cursor-pointer"
                      >
                        تواصل معنا
                      </button>
                    </li>
                  )}
                </ul>
                {policyNotice && (
                  <div className="p-2.5 rounded-lg bg-white/15 border border-white/25 text-white text-xs leading-relaxed whitespace-pre-line relative">
                    <button
                      type="button"
                      onClick={() => setPolicyNotice(null)}
                      className="float-left text-white/70 hover:text-white font-bold px-1 cursor-pointer"
                      aria-label="إغلاق"
                    >
                      ×
                    </button>
                    {policyNotice}
                  </div>
                )}
              </div>
            )}

            {/* Contact */}
            {showContactCol && (
              <div className="space-y-3">
                <h4 className="font-heading text-xs font-bold text-white/75">
                  تواصل معنا
                </h4>
                <div className="space-y-2.5 text-white/80 text-xs">
                  <div className="flex items-center gap-2">
                    <MapPin className="w-3.5 h-3.5 text-white shrink-0" />
                    <span>{settings.supportAddress || `${settings.city}، ${settings.country}`}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Mail className="w-3.5 h-3.5 text-white shrink-0" />
                    <span className="font-mono">{settings.email}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <PhoneCall className="w-3.5 h-3.5 text-white shrink-0" />
                    <a
                      href={`https://wa.me/${settings.whatsapp}`}
                      target="_blank"
                      rel="noreferrer"
                      className="hover:underline text-white font-semibold"
                    >
                      واتساب مباشر (+968)
                    </a>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Bottom Copyright & Payment / Shipping Marks (matching .kshk-footer-marks) */}
        <div className="pt-6 border-t border-white/15 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="text-xs text-white/80">
            {settings.footerCopyrightText ||
              `© ${new Date().getFullYear()} ${settings.storeName || 'ملف قضية'}. جميع الحقوق محفوظة.`}
          </div>

          {showPaymentBar && (
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex flex-col gap-1.5">
                <span className="text-[10px] font-semibold tracking-wider uppercase text-white/65">
                  طرق الدفع المعتمدة
                </span>
                <div className="flex items-center gap-2 flex-wrap" dir="ltr">
                  {/* Apple Pay Visual Card */}
                  {settings.enableApplePay !== false && (
                    <span
                      title="Apple Pay"
                      className="h-8 px-2.5 rounded-md bg-white border border-stone-200/80 shadow-xs inline-flex items-center justify-center"
                    >
                      <svg viewBox="0 0 64 26" className="h-4.5 w-auto" aria-label="Apple Pay">
                        <path
                          fill="#111827"
                          d="M13.5 6.8c.7-.8 1.1-1.9 1-3-.9.1-2.1.6-2.7 1.4-.6.7-1.1 1.8-.9 2.9 1 .1 2-.5 2.6-1.3zm.9 1.6c-1.5-.1-2.8.8-3.5.8-.7 0-1.8-.8-3-.8-1.5 0-2.9.9-3.7 2.2-1.6 2.8-.4 6.9 1.1 9.1.7 1.1 1.6 2.3 2.8 2.2 1.1 0 1.6-.7 2.9-.7 1.3 0 1.7.7 2.9.7 1.2 0 2-1.1 2.7-2.2.8-1.2 1.2-2.4 1.2-2.5-.1 0-2.3-.9-2.3-3.5 0-2.2 1.8-3.2 1.9-3.3-1-1.6-2.6-1.9-3-2z"
                        />
                        <text
                          x="24"
                          y="19"
                          fill="#111827"
                          fontSize="13.5"
                          fontWeight="700"
                          fontFamily="system-ui, -apple-system, sans-serif"
                        >
                          Pay
                        </text>
                      </svg>
                    </span>
                  )}

                  {/* Visa Visual Card */}
                  {settings.enableCards !== false && (
                    <span
                      title="Visa"
                      className="h-8 px-2.5 rounded-md bg-white border border-stone-200/80 shadow-xs inline-flex items-center justify-center"
                    >
                      <svg viewBox="0 0 60 22" className="h-4 w-auto" aria-label="Visa">
                        <text
                          x="5"
                          y="17.5"
                          fill="#1A1F71"
                          fontSize="17"
                          fontWeight="900"
                          fontStyle="italic"
                          fontFamily="system-ui, -apple-system, sans-serif"
                          letterSpacing="0.5"
                        >
                          VISA
                        </text>
                      </svg>
                    </span>
                  )}

                  {/* Mastercard Visual Card */}
                  {settings.enableCards !== false && (
                    <span
                      title="Mastercard"
                      className="h-8 px-2.5 rounded-md bg-white border border-stone-200/80 shadow-xs inline-flex items-center justify-center"
                    >
                      <svg viewBox="0 0 42 26" className="h-5 w-auto" aria-label="Mastercard">
                        <circle cx="15" cy="13" r="9.5" fill="#EB001B" />
                        <circle cx="27" cy="13" r="9.5" fill="#F79E1B" fillOpacity="0.92" />
                      </svg>
                    </span>
                  )}

                  {/* OmanNet / Thawani Card */}
                  {settings.enableOmanNet !== false && (
                    <span
                      title="OmanNet"
                      className="h-8 px-2.5 rounded-md bg-white border border-stone-200/80 shadow-xs inline-flex items-center justify-center"
                    >
                      <svg viewBox="0 0 82 24" className="h-4.5 w-auto" aria-label="OmanNet">
                        <rect x="2" y="4" width="6" height="16" rx="1.5" fill="#b51a00" />
                        <rect x="10" y="4" width="4" height="16" rx="1.5" fill="#15803d" />
                        <text
                          x="18"
                          y="16.5"
                          fill="#0B1220"
                          fontSize="11.5"
                          fontWeight="800"
                          fontFamily="system-ui, -apple-system, sans-serif"
                        >
                          OmanNet
                        </text>
                      </svg>
                    </span>
                  )}

                  {/* Bank Transfer Visual Badge */}
                  {settings.enableBankTransfer !== false && (
                    <span
                      title="التحويل البنكي"
                      className="h-8 px-2.5 rounded-md bg-white border border-stone-200/80 shadow-xs inline-flex items-center justify-center"
                    >
                      <svg viewBox="0 0 88 24" className="h-4.5 w-auto" aria-label="التحويل البنكي">
                        <path
                          fill="#b51a00"
                          d="M12 3L3 7.5V9h18V7.5L12 3zm-6 7.5v6h2v-6H6zm5 0v6h2v-6h-2zm5 0v6h2v-6h-2zM3 18v2h18v-2H3z"
                        />
                        <text
                          x="26"
                          y="16"
                          fill="#0B1220"
                          fontSize="10.5"
                          fontWeight="800"
                          fontFamily="system-ui, sans-serif"
                        >
                          تحويل بنكي
                        </text>
                      </svg>
                    </span>
                  )}

                  {/* Cash On Delivery Visual Badge */}
                  {settings.enableCod && (
                    <span
                      title="الدفع عند الاستلام"
                      className="h-8 px-2.5 rounded-md bg-white border border-stone-200/80 shadow-xs inline-flex items-center justify-center"
                    >
                      <svg viewBox="0 0 86 24" className="h-4.5 w-auto" aria-label="عند الاستلام">
                        <rect x="3" y="6" width="16" height="12" rx="2" fill="none" stroke="#15803d" strokeWidth="1.8" />
                        <circle cx="11" cy="12" r="2.5" fill="#15803d" />
                        <text
                          x="23"
                          y="16"
                          fill="#0B1220"
                          fontSize="10"
                          fontWeight="800"
                          fontFamily="system-ui, sans-serif"
                        >
                          عند الاستلام
                        </text>
                      </svg>
                    </span>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </footer>
  );
};
