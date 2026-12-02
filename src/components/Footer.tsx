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
    setPolicyNotice(msg);
    setTimeout(() => setPolicyNotice(null), 6000);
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

            {/* Policies & Help */}
            {showPoliciesCol && (
              <div className="space-y-3">
                <h4 className="font-heading text-xs font-bold text-white/75">
                  المساعدة
                </h4>
                <ul className="space-y-2.5 text-white/80 text-sm">
                  <li>
                    <a
                      href="#shipping"
                      onClick={(e) => {
                        e.preventDefault();
                        showNotice('الشحن والتوصيل: نشحن في سلطنة عُمان عبر أسياد إكسبريس ودليلي (1-3 أيام عمل)، وشحن سريع لدول الخليج.');
                      }}
                      className="hover:text-white transition-colors"
                    >
                      الشحن والتوصيل
                    </a>
                  </li>
                  <li>
                    <a
                      href="#refund"
                      onClick={(e) => {
                        e.preventDefault();
                        showNotice('سياسة الاسترجاع: نظراً لطبيعة ألعاب الغموض، لا يمكن استرجاع الملفات بعد فتح الختم أو تحميل النسخة الرقمية.');
                      }}
                      className="hover:text-white transition-colors"
                    >
                      المرتجعات والخصوصية
                    </a>
                  </li>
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
                  <div className="p-2.5 rounded-lg bg-white/15 border border-white/25 text-white text-xs leading-relaxed">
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
            <div className="flex flex-wrap items-center gap-6">
              <div className="flex flex-col gap-1.5">
                <span className="text-[10px] font-semibold tracking-wider uppercase text-white/65">
                  طرق الدفع
                </span>
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="px-2.5 py-1 rounded-md bg-white text-[11px] text-[#0B1220] font-bold">
                    Apple Pay
                  </span>
                  <span className="px-2.5 py-1 rounded-md bg-white text-[11px] text-[#0B1220] font-bold">
                    Visa / Mastercard
                  </span>
                  {settings.enableBankTransfer !== false && (
                    <span className="px-2.5 py-1 rounded-md bg-white text-[11px] text-[#b51a00] font-bold">
                      التحويل البنكي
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
