import React, { useState } from 'react';
import { 
  X, 
  Copy, 
  Check, 
  ExternalLink, 
  Share2, 
  Instagram, 
  MessageCircle, 
  QrCode, 
  Sparkles, 
  Smartphone, 
  ShoppingBag, 
  ShieldCheck,
  Flame,
  ArrowLeft,
  Link2,
  RefreshCw
} from 'lucide-react';
import { StoreSettings } from '../types/store';
import { PUBLIC_CASEFILE_URL, getShortStoreUrl } from '../utils/productHelpers';

interface InstagramBioModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: StoreSettings;
  onUpdateSettings?: (newSettings: StoreSettings) => void;
}

export const InstagramBioModal: React.FC<InstagramBioModalProps> = ({
  isOpen,
  onClose,
  settings,
  onUpdateSettings
}) => {
  const [copied, setCopied] = useState(false);
  const [copiedMsg, setCopiedMsg] = useState(false);
  const [isShortening, setIsShortening] = useState(false);
  const [shortenMsg, setShortenMsg] = useState<string | null>(null);
  
  if (!isOpen) return null;

  const storeUrl = getShortStoreUrl(settings.shortStoreUrl);

  const handleCopyLink = () => {
    navigator.clipboard.writeText(storeUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 3000);
  };

  const handleGenerateShortUrl = async () => {
    setIsShortening(true);
    setShortenMsg(null);
    try {
      const res = await fetch('/api/shorten-url', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: PUBLIC_CASEFILE_URL, alias: 'casefile' }),
      });
      const data = await res.json();
      if (!res.ok || !data?.shortUrl) {
        throw new Error(data?.error || 'تعذر توليد رابط قصير');
      }
      if (onUpdateSettings) {
        onUpdateSettings({ ...settings, shortStoreUrl: data.shortUrl });
      }
      navigator.clipboard?.writeText(data.shortUrl).catch(() => {});
      setShortenMsg(`تم تحديث ونسخ الرابط القصير: ${data.shortUrl}`);
      setTimeout(() => setShortenMsg(null), 4000);
    } catch {
      setShortenMsg('تعذر الاتصال بخدمة التقصير حالياً، يمكنك استخدام الرابط الحالي.');
      setTimeout(() => setShortenMsg(null), 4000);
    } finally {
      setIsShortening(false);
    }
  };

  const handleCopyBioText = () => {
    const bioText = `🔍 متجر ملف قضية | أقوى ألعاب الغموض والتحقيق في عُمان 🇴🇲\n📦 صناديق ورقية شحن + ملفات رقمية فورية\n👇 اطلب قضيتك وتحدى أصحابك:\n${storeUrl}`;
    navigator.clipboard.writeText(bioText);
    setCopiedMsg(true);
    setTimeout(() => setCopiedMsg(false), 3000);
  };

  const whatsappShareUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(
    `🔥 تبي سهرة تحقيق جنائي لا تُنسى؟ تصفح متجر ملف قضية في سلطنة عُمان واطلب قضيتك الآن: ${storeUrl}`
  )}`;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-stone-950/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 text-stone-900">
      <div className="w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-stone-200 overflow-hidden my-6">
        
        {/* Header */}
        <div className="bg-[#800000] text-white p-6 relative">
          <button 
            onClick={onClose}
            className="absolute top-5 left-5 w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-2.5 text-xs font-bold text-red-200 uppercase tracking-widest mb-1.5">
            <Instagram className="w-4 h-4" />
            <span>رابط المتجر القصير للإنستقرام والواتساب</span>
          </div>
          <h3 className="text-xl sm:text-2xl font-black">
            انسخي الرابط القصير وضعيه في البايو (Bio Link)
          </h3>
          <p className="text-xs text-red-100 mt-1 max-w-lg leading-relaxed">
            رابط قصير ومباشر يفتح المتجر فوراً للعملاء في الإنستقرام وتيك توك والواتساب، وأي تعديل تقومين به في متجرك يظهر أمامهم مباشرة!
          </p>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6 max-h-[75vh] overflow-y-auto">
          
          {/* Main Link Box */}
          <div className="p-4 rounded-2xl bg-stone-50 border-2 border-dashed border-red-800/30 space-y-3">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <span className="text-xs font-black text-stone-900 flex items-center gap-1.5">
                <Link2 className="w-4 h-4 text-red-800" />
                <span>رابط المتجر القصير الجاهز للمشاركة:</span>
              </span>
              <span className="text-[11px] text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full font-bold">
                ✓ قصير ({storeUrl.length} حرف) ويفتح مباشرة
              </span>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch gap-2">
              <div className="flex-1 bg-white border border-stone-300 rounded-xl px-3.5 py-2.5 text-sm font-mono font-black text-red-900 break-all select-all flex items-center" dir="ltr">
                {storeUrl}
              </div>
              <button
                onClick={handleCopyLink}
                className="px-5 py-2.5 rounded-xl bg-red-800 hover:bg-red-900 text-white font-black text-xs flex items-center justify-center gap-2 shadow-md transition-all cursor-pointer shrink-0"
              >
                {copied ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-300" />
                    <span>تم النسخ بنجاح!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    <span>نسخ الرابط القصير</span>
                  </>
                )}
              </button>
              <a
                href={storeUrl}
                target="_blank"
                rel="noreferrer"
                className="px-3.5 py-2.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-900 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors shrink-0"
                title="تجربة فتح الرابط القصير"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>تجربة</span>
              </a>
              {onUpdateSettings && (
                <button
                  type="button"
                  disabled={isShortening}
                  onClick={handleGenerateShortUrl}
                  className="px-3.5 py-2.5 rounded-xl bg-stone-200 hover:bg-stone-300 disabled:opacity-60 text-stone-900 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer shrink-0"
                  title="توليد رابط قصير جديد"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isShortening ? 'animate-spin' : ''}`} />
                  <span>{isShortening ? 'جاري التوليد...' : 'رابط جديد'}</span>
                </button>
              )}
            </div>

            {shortenMsg && (
              <div className="text-[11px] font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-1.5">
                {shortenMsg}
              </div>
            )}

            <div className="pt-2 border-t border-stone-200 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-[11px]">
              <span className="text-stone-500 font-semibold">رابط مباشر للصفحة (بدون أي إخطار إعادة توجيه أو دخول لوحة التحكم):</span>
              <span dir="ltr" className="font-mono text-stone-600 truncate max-w-xs select-all">
                {PUBLIC_CASEFILE_URL}
              </span>
            </div>
            <div className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 leading-relaxed">
              💡 <strong>لفتح المتجر على طول بدون أي إخطار إعادة توجيه:</strong> استخدمي الرابط المباشر أعلاه (أو انشري التطبيق عبر Deploy واستخدمي رابط النشر مع <span dir="ltr" className="font-mono font-bold">/casefile</span>)، وتجنبي روابط الاختصار الخارجية لأن المتصفحات تعرض معها إخطار إعادة التوجيه.
            </div>
          </div>

          {/* Quick Bio Text for Instagram Profile */}
          <div className="p-4 rounded-2xl bg-white border border-stone-200 space-y-3 shadow-xs">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="font-bold text-xs text-stone-900">نص مقترح جاهز لوضعه في بايو الإنستقرام (Bio Profile)</h4>
                <p className="text-[11px] text-stone-500">انسخيه والصقيه مباشرة في وصف حسابك @casefile.om</p>
              </div>
              <button
                onClick={handleCopyBioText}
                className="px-3 py-1.5 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-800 font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                {copiedMsg ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5 text-red-800" />}
                <span>{copiedMsg ? 'تم النسخ!' : 'نسخ النص'}</span>
              </button>
            </div>

            <div className="p-3 rounded-xl bg-[#faf8f6] border border-stone-200 text-xs text-stone-700 font-medium space-y-1 leading-relaxed">
              <p>🔍 متجر ملف قضية | أقوى ألعاب الغموض والتحقيق في عُمان 🇴🇲</p>
              <p>📦 صناديق ورقية شحن + ملفات رقمية فورية</p>
              <p>👇 اطلب قضيتك وتحدى أصحابك:</p>
              <p className="font-mono text-red-800 font-bold">{storeUrl}</p>
            </div>
          </div>

          {/* Mobile Preview & Sharing */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
            
            {/* Mobile View Simulator */}
            <div className="p-4 rounded-2xl bg-stone-900 text-white space-y-3 shadow-lg">
              <div className="flex items-center gap-2 text-stone-400 text-xs font-mono pb-2 border-b border-stone-800">
                <Smartphone className="w-4 h-4 text-red-400" />
                <span>كيف يظهر للمتابع عند الضغط من الإنستقرام:</span>
              </div>

              <div className="bg-stone-950 p-3 rounded-xl border border-stone-800 space-y-2 text-center">
                <div className="w-10 h-10 rounded-full bg-red-800 mx-auto flex items-center justify-center text-white font-black text-sm">
                  MQ
                </div>
                <div className="font-bold text-xs text-white">متجر ملف قضية 🇴🇲</div>
                <div className="text-[10px] text-stone-400">سلطنة عُمان · الدفع بالريال العُماني</div>
                
                {settings.storewideDiscountActive && (
                  <div className="bg-red-900/60 text-red-200 text-[10px] py-1 px-2 rounded-lg font-bold border border-red-700/50">
                    🔥 خصم خاص للمتابعين {settings.storewideDiscountPercent}%
                  </div>
                )}

                <div className="pt-2 space-y-1.5">
                  <a
                    href={storeUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="w-full py-2 px-3 rounded-lg bg-red-800 hover:bg-red-700 text-white font-black text-xs block transition-colors"
                  >
                    تصفح القضايا واطلب الآن ←
                  </a>
                  <a
                    href={`https://wa.me/${settings.whatsapp}`}
                    target="_blank"
                    rel="noreferrer"
                    className="w-full py-1.5 px-3 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-200 font-bold text-[11px] block transition-colors"
                  >
                    طلب مخصص عبر الواتساب
                  </a>
                </div>
              </div>
            </div>

            {/* Quick Share Buttons */}
            <div className="space-y-3">
              <h4 className="font-bold text-xs text-stone-900">مشاركة سريعة عبر التطبيقات:</h4>
              
              <a
                href={whatsappShareUrl}
                target="_blank"
                rel="noreferrer"
                className="w-full p-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-between shadow-xs transition-colors"
              >
                <div className="flex items-center gap-2">
                  <MessageCircle className="w-4 h-4" />
                  <span>نشر في ستوري وحالات الواتساب</span>
                </div>
                <ArrowLeft className="w-4 h-4" />
              </a>

              <a
                href={`https://instagram.com`}
                target="_blank"
                rel="noreferrer"
                className="w-full p-3 rounded-xl bg-gradient-to-r from-purple-600 via-pink-600 to-amber-600 hover:opacity-90 text-white font-bold text-xs flex items-center justify-between shadow-xs transition-opacity"
              >
                <div className="flex items-center gap-2">
                  <Instagram className="w-4 h-4" />
                  <span>فتح إنستقرام لتعديل الـ Bio</span>
                </div>
                <ArrowLeft className="w-4 h-4" />
              </a>

              <div className="p-3 rounded-xl bg-stone-50 border border-stone-200 text-[11px] text-stone-600 leading-relaxed">
                💡 <strong>ملاحظة للمالك سارة:</strong> لا تحتاجين لتغيير الرابط في الإنستقرام أبداً عندما تغيرين أسعارك أو تضيفين قضايا جديدة؛ الرابط نفسه يتحدث تلقائياً ومباشرة!
              </div>
            </div>

          </div>

        </div>

        {/* Footer */}
        <div className="p-4 bg-stone-50 border-t border-stone-200 flex items-center justify-between">
          <span className="text-xs text-stone-500 font-medium">
            متجر ملف قضية - رابط المبيعات المعتمد
          </span>
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-stone-200 hover:bg-stone-300 text-stone-800 font-bold text-xs transition-colors cursor-pointer"
          >
            إغلاق النافذة
          </button>
        </div>

      </div>
    </div>
  );
};
