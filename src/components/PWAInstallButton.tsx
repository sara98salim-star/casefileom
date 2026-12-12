import React, { useState } from 'react';
import { Download, Smartphone, Share, X, CheckCircle2 } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'primary' | 'secondary' | 'dark';
  fullWidth?: boolean;
  showFallbackGuide?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'primary',
  fullWidth = false,
  showFallbackGuide = false,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);

  if (isInstalled) {
    return null;
  }

  const buttonClasses = (() => {
    const widthCls = fullWidth ? 'w-full justify-center' : '';
    if (variant === 'dark') {
      return `inline-flex items-center gap-2 rounded-lg bg-white text-stone-900 hover:bg-stone-100 px-3.5 py-2 text-xs font-bold shadow-xs transition-colors cursor-pointer whitespace-nowrap ${widthCls}`;
    }
    if (variant === 'secondary') {
      return `inline-flex items-center gap-2 rounded-lg bg-[#F7F7F7] hover:bg-[#E9EDF3] border border-[#E9EDF3] text-[#0B1220] px-3.5 py-2 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${widthCls}`;
    }
    return `inline-flex items-center gap-2 rounded-lg bg-[#b51a00] hover:bg-[#831100] text-white px-3.5 py-2 text-xs font-bold shadow-xs transition-colors cursor-pointer whitespace-nowrap ${widthCls}`;
  })();

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={buttonClasses}
      >
        <Download className="w-3.5 h-3.5 shrink-0" />
        <span>تثبيت لوحة التحكم كتطبيق</span>
      </button>
    );
  }

  if (isIOS || showFallbackGuide) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowGuideModal(true)}
          className={buttonClasses}
        >
          <Smartphone className="w-3.5 h-3.5 shrink-0" />
          <span>{isIOS ? 'تثبيت التطبيق على الآيفون' : 'تثبيت التطبيق على الجوال'}</span>
        </button>

        {showGuideModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs" dir="rtl">
            <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl border border-stone-200 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-xl bg-[#b51a00] flex items-center justify-center text-white shrink-0">
                    <Smartphone className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-black text-stone-900">تثبيت لوحة التحكم كتطبيق</h3>
                    <p className="text-[11px] text-stone-500">ملف قضية | دخول مباشر من الشاشة الرئيسية</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowGuideModal(false)}
                  className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {isIOS ? (
                <div className="p-4 rounded-xl bg-stone-50 border border-stone-200 space-y-2.5 text-xs text-stone-800 leading-relaxed">
                  <div className="font-bold text-stone-900 flex items-center gap-1.5">
                    <Share className="w-4 h-4 text-[#b51a00]" />
                    <span>خطوات التثبيت على الآيفون / الآيباد (Safari):</span>
                  </div>
                  <p>1. افتحي رابط لوحة التحكم (<span className="font-mono font-bold text-[#b51a00]" dir="ltr">/admin</span>) في متصفح <strong>Safari</strong>.</p>
                  <p>2. اضغطي على زر <strong>المشاركة (Share)</strong> أسفل المتصفح.</p>
                  <p>3. مرري للأسفل واضغطي <strong>إضافة إلى الشاشة الرئيسية (Add to Home Screen)</strong>.</p>
                  <p>4. اضغطي <strong>إضافة (Add)</strong>، وسيظهر التطبيق مباشرة على شاشة جوالك.</p>
                </div>
              ) : (
                <div className="p-4 rounded-xl bg-stone-50 border border-stone-200 space-y-2.5 text-xs text-stone-800 leading-relaxed">
                  <div className="font-bold text-stone-900 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-[#b51a00]" />
                    <span>خطوات التثبيت على الأندرويد أو المتصفح:</span>
                  </div>
                  <p>1. افتحي رابط لوحة التحكم (<span className="font-mono font-bold text-[#b51a00]" dir="ltr">/admin</span>) في متصفح <strong>Chrome</strong>.</p>
                  <p>2. اضغطي على قائمة المتصفح (النقاط الثلاث أعلى الشاشة).</p>
                  <p>3. اختاري <strong>تثبيت التطبيق</strong> أو <strong>الإضافة إلى الشاشة الرئيسية</strong>.</p>
                </div>
              )}

              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                className="w-full py-2.5 rounded-xl bg-[#b51a00] hover:bg-[#831100] text-white text-xs font-bold transition-colors cursor-pointer"
              >
                فهمت، إغلاق
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
