import React, { useState } from 'react';
import {
  Smartphone,
  Tablet,
  Monitor,
  RotateCw,
  Sparkles,
  ExternalLink
} from 'lucide-react';

type DeviceMode = 'mobile' | 'tablet' | 'desktop';

interface StoreDevicePreviewProps {
  refreshVersion?: number;
}

export const StoreDevicePreview: React.FC<StoreDevicePreviewProps> = ({
  refreshVersion = 0
}) => {
  const [device, setDevice] = useState<DeviceMode>('mobile');
  const [showWelcomeInPreview, setShowWelcomeInPreview] = useState(false);
  const [reloadCount, setReloadCount] = useState(0);

  const previewUrl = `/?preview_device=1${showWelcomeInPreview ? '&preview_welcome=1' : ''}&v=${refreshVersion}_${reloadCount}`;

  return (
    <div className="p-5 sm:p-6 rounded-2xl bg-white border border-stone-200 space-y-5 shadow-xs">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-stone-100 pb-4">
        <div>
          <h3 className="font-black text-base text-stone-900 flex items-center gap-2">
            <Monitor className="w-5 h-5 text-red-800" />
            <span>معاينة حية لشكل المتجر على الأجهزة (الهاتف · الآيباد · الكمبيوتر)</span>
          </h3>
          <p className="text-xs text-stone-500 mt-1">
            شاهد كيف يظهر متجرك أمام العملاء على كل شاشة قبل النشر أو بعد أي تعديل
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Device Switcher */}
          <div className="inline-flex items-center p-1 rounded-xl bg-stone-100 border border-stone-200 gap-1">
            <button
              type="button"
              onClick={() => setDevice('mobile')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                device === 'mobile'
                  ? 'bg-red-800 text-white shadow-xs'
                  : 'text-stone-700 hover:bg-stone-200/70'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span>الهاتف (390px)</span>
            </button>

            <button
              type="button"
              onClick={() => setDevice('tablet')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                device === 'tablet'
                  ? 'bg-red-800 text-white shadow-xs'
                  : 'text-stone-700 hover:bg-stone-200/70'
              }`}
            >
              <Tablet className="w-3.5 h-3.5" />
              <span>الآيباد (768px)</span>
            </button>

            <button
              type="button"
              onClick={() => setDevice('desktop')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                device === 'desktop'
                  ? 'bg-red-800 text-white shadow-xs'
                  : 'text-stone-700 hover:bg-stone-200/70'
              }`}
            >
              <Monitor className="w-3.5 h-3.5" />
              <span>الكمبيوتر (شاشة كاملة)</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowWelcomeInPreview((prev) => !prev)}
            className={`px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${
              showWelcomeInPreview
                ? 'bg-amber-100 border-amber-300 text-amber-900'
                : 'bg-stone-50 border-stone-200 text-stone-700 hover:bg-stone-100'
            }`}
            title="عرض بطاقة الترحيب الترويجية داخل المعاينة"
          >
            <Sparkles className="w-3.5 h-3.5 text-red-800" />
            <span>{showWelcomeInPreview ? 'إخفاء البطاقة الترحيبية' : 'معاينة البطاقة الترحيبية'}</span>
          </button>

          <button
            type="button"
            onClick={() => setReloadCount((c) => c + 1)}
            className="px-3 py-1.5 rounded-xl bg-stone-900 hover:bg-black text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
            title="تحديث المعاينة"
          >
            <RotateCw className="w-3.5 h-3.5" />
            <span>تحديث</span>
          </button>

          <a
            href="/?preview_device=1"
            target="_blank"
            rel="noopener noreferrer"
            className="px-3 py-1.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-bold flex items-center gap-1"
            title="فتح المعاينة في نافذة جديدة"
          >
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>

      {/* Preview Stage */}
      <div className="bg-stone-100/90 border border-stone-200 rounded-2xl p-4 sm:p-6 flex justify-center overflow-x-auto">
        {device === 'mobile' && (
          <div className="w-[390px] max-w-full shrink-0 rounded-[2.5rem] border-[10px] border-stone-900 bg-stone-900 shadow-2xl overflow-hidden">
            <div className="bg-stone-900 text-white text-[10px] font-mono px-5 py-1.5 flex items-center justify-between">
              <span>9:41</span>
              <span className="w-16 h-3.5 rounded-full bg-stone-800 block" />
              <span>5G</span>
            </div>
            <iframe
              key={previewUrl}
              src={previewUrl}
              title="معاينة المتجر على الهاتف"
              className="w-full h-[660px] bg-white border-0 block"
            />
          </div>
        )}

        {device === 'tablet' && (
          <div className="w-[768px] max-w-full shrink-0 rounded-[2rem] border-[12px] border-stone-900 bg-stone-900 shadow-2xl overflow-hidden">
            <div className="bg-stone-900 text-stone-300 text-[10px] font-mono px-4 py-1 flex items-center justify-between">
              <span>iPad View · 768px</span>
              <span className="w-2.5 h-2.5 rounded-full bg-stone-700 block" />
            </div>
            <iframe
              key={previewUrl}
              src={previewUrl}
              title="معاينة المتجر على الآيباد"
              className="w-full h-[720px] bg-white border-0 block"
            />
          </div>
        )}

        {device === 'desktop' && (
          <div className="w-full rounded-2xl border border-stone-300 bg-white shadow-xl overflow-hidden">
            <div className="bg-stone-800 px-4 py-2 flex items-center gap-2">
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-red-500" />
                <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
              </div>
              <div className="flex-1 bg-stone-700/80 text-stone-200 text-[11px] font-mono px-3 py-1 rounded-lg text-center truncate" dir="ltr">
                https://casefileom.com
              </div>
            </div>
            <iframe
              key={previewUrl}
              src={previewUrl}
              title="معاينة المتجر على الكمبيوتر"
              className="w-full h-[740px] bg-white border-0 block"
            />
          </div>
        )}
      </div>
    </div>
  );
};
