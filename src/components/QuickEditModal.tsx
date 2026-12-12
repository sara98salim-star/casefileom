import React, { useState, useEffect } from 'react';
import { X, Check, Save, CreditCard, Tag, Sparkles, Building2, Percent, Upload, Images, Trash2, Plus, ArrowUp, ArrowDown } from 'lucide-react';
import { StoreSettings, CaseProduct, TrustBadgeIconName, TrustBadgeItem, HowToPlayStep, CategoryItem } from '../types/store';
import { readAndCompressImage, readMultipleImages } from '../utils/imageUpload';
import { formatBankAccountNumberInput, formatBankIban, normalizeBankAccountDigits } from '../utils/productHelpers';
import { formatReadableFirestoreError } from '../services/firestoreStore';

import { DEFAULT_WELCOME_OFFER } from './WelcomeOfferModal';

export type QuickEditType = 
  | 'discount' 
  | 'bank' 
  | 'product' 
  | 'hero' 
  | 'shipping' 
  | 'contact'
  | 'badges'
  | 'bogo'
  | 'loyalty'
  | 'colors'
  | 'room'
  | 'categories'
  | 'footer'
  | 'banner'
  | 'logo'
  | 'welcome_offer';

interface QuickEditModalProps {
  isOpen: boolean;
  onClose: () => void;
  type: QuickEditType;
  settings: StoreSettings;
  onSaveSettings: (newSettings: StoreSettings) => Promise<void> | void;
  targetProduct?: CaseProduct | null;
  onSaveProduct?: (updatedProduct: CaseProduct) => Promise<void> | void;
}

export const QuickEditModal: React.FC<QuickEditModalProps> = ({
  isOpen,
  onClose,
  type,
  settings,
  onSaveSettings,
  targetProduct,
  onSaveProduct
}) => {
  const [formSettings, setFormSettings] = useState<StoreSettings>({ ...settings });
  const [productForm, setProductForm] = useState<Partial<CaseProduct>>(targetProduct ? { ...targetProduct } : {});
  const [newQuickPhotoUrl, setNewQuickPhotoUrl] = useState('');
  const [newQuickContentItem, setNewQuickContentItem] = useState('');
  const [newBadgeTitle, setNewBadgeTitle] = useState('');
  const [newBadgeSubtitle, setNewBadgeSubtitle] = useState('');
  const [newBadgeIcon, setNewBadgeIcon] = useState<TrustBadgeIconName>('Sparkles');
  const [newCategoryLabel, setNewCategoryLabel] = useState('');
  const [newCategoryIcon, setNewCategoryIcon] = useState('Tag');
  const [copiedIban, setCopiedIban] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const DEFAULT_STEPS: HowToPlayStep[] = [
    { title: 'افتح الملف وافحص الأدلة', subtitle: 'اقرأ تقرير مسرح الجريمة والطب الشرعي' },
    { title: 'استجوب المشتبه بهم', subtitle: 'استمع للتسجيلات واكشف تناقض الأقوال' },
    { title: 'قارن البصمات والأوقات', subtitle: 'استبعد الأبرياء وحدد الدافع والسلاح' },
    { title: 'أعلن القاتل وافتح الظرف', subtitle: 'اكسر الشمع الأحمر واقرأ الحل الكامل' }
  ];

  useEffect(() => {
    if (isOpen) {
      setFormSettings({ ...settings });
      setProductForm(
        targetProduct
          ? {
              ...targetProduct,
              galleryImages:
                targetProduct.galleryImages && targetProduct.galleryImages.length > 0
                  ? targetProduct.galleryImages
                  : [targetProduct.imageUrl],
              contents: targetProduct.contents || [],
              howToPlaySteps:
                targetProduct.howToPlaySteps && targetProduct.howToPlaySteps.length > 0
                  ? targetProduct.howToPlaySteps
                  : DEFAULT_STEPS
            }
          : {}
      );
      setNewQuickPhotoUrl('');
      setNewQuickContentItem('');
      setSaveError(null);
      setIsSaving(false);
    }
  }, [isOpen, settings, targetProduct]);

  if (!isOpen) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaving) return;
    setSaveError(null);
    setIsSaving(true);
    try {
      if (type === 'product' && targetProduct && onSaveProduct) {
        const gallery = (productForm.galleryImages || []).filter(Boolean);
        const cover = productForm.imageUrl || gallery[0] || targetProduct.imageUrl;
        const normalizedGallery = gallery.length > 0 ? gallery : [cover];
        await onSaveProduct({
          ...targetProduct,
          ...productForm,
          imageUrl: normalizedGallery[0],
          galleryImages: normalizedGallery
        } as CaseProduct);
      } else if (type === 'bank') {
        const primaryDigits = normalizeBankAccountDigits(formSettings.bankAccountNumber);
        if (formSettings.enableBankTransfer && primaryDigits.length !== 16) {
          setSaveError(`رقم الحساب البنكي يجب أن يتكون من 16 رقماً (كل 4 أرقام مع بعض). المدخل حالياً: ${primaryDigits.length} رقم.`);
          setIsSaving(false);
          return;
        }
        const bank2Digits = normalizeBankAccountDigits(formSettings.bank2AccountNumber || '');
        if (formSettings.enableBank2 && (formSettings.bank2AccountNumber || '').trim() && bank2Digits.length !== 16) {
          setSaveError(`رقم الحساب البنكي الثاني يجب أن يتكون من 16 رقماً. المدخل حالياً: ${bank2Digits.length} رقم.`);
          setIsSaving(false);
          return;
        }
        const normalizedBankSettings: StoreSettings = {
          ...formSettings,
          bankAccountNumber: primaryDigits.length > 0 ? formatBankAccountNumberInput(primaryDigits) : (formSettings.bankAccountNumber || '').trim(),
          bankIban: formatBankIban(formSettings.bankIban),
          bankTransferPhone: (formSettings.bankTransferPhone || '').trim(),
          bank2AccountNumber: bank2Digits.length > 0 ? formatBankAccountNumberInput(bank2Digits) : (formSettings.bank2AccountNumber || '').trim(),
          bank2Iban: formatBankIban(formSettings.bank2Iban),
        };
        setFormSettings(normalizedBankSettings);
        await onSaveSettings(normalizedBankSettings);
      } else {
        await onSaveSettings(formSettings);
      }
      setSavedSuccess(true);
      setTimeout(() => {
        setSavedSuccess(false);
        onClose();
      }, 650);
    } catch (err) {
      setSaveError(formatReadableFirestoreError(err, 'تعذر حفظ التعديلات في السحابة، يرجى المحاولة مرة أخرى.'));
    } finally {
      setIsSaving(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedIban(true);
    setTimeout(() => setCopiedIban(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-stone-950/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-200">
      <div className="w-full max-w-xl bg-white border border-stone-200 rounded-3xl shadow-2xl overflow-hidden text-stone-900 max-h-[92vh] flex flex-col">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-stone-200 bg-[#faf8f6] shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-red-800 text-white flex items-center justify-center shadow-xs">
              {type === 'discount' && <Tag className="w-4 h-4" />}
              {type === 'bank' && <CreditCard className="w-4 h-4" />}
              {type === 'product' && <Sparkles className="w-4 h-4" />}
              {type === 'hero' && <Building2 className="w-4 h-4" />}
              {type === 'shipping' && <Building2 className="w-4 h-4" />}
              {type === 'contact' && <Building2 className="w-4 h-4" />}
              {type === 'badges' && <Sparkles className="w-4 h-4" />}
              {type === 'bogo' && <Tag className="w-4 h-4" />}
              {type === 'loyalty' && <Percent className="w-4 h-4" />}
              {type === 'colors' && <Building2 className="w-4 h-4" />}
              {type === 'room' && <Sparkles className="w-4 h-4" />}
              {type === 'categories' && <Tag className="w-4 h-4" />}
              {type === 'footer' && <Building2 className="w-4 h-4" />}
              {type === 'banner' && <Images className="w-4 h-4" />}
              {type === 'logo' && <Sparkles className="w-4 h-4" />}
              {type === 'welcome_offer' && <Sparkles className="w-4 h-4" />}
            </div>
            <div>
              <h3 className="font-black text-sm sm:text-base text-stone-900">
                {type === 'discount' && '⚡ تعديل الخصومات وشريط العروض'}
                {type === 'bank' && '⚡ تعديل الحساب البنكي وبطاقات الدفع'}
                {type === 'product' && `⚡ تعديل القضية: ${targetProduct?.title || ''}`}
                {type === 'hero' && '⚡ تعديل نصوص الواجهة الترويجية'}
                {type === 'shipping' && '⚡ تعديل خيارات الشحن في عُمان'}
                {type === 'contact' && '⚡ تعديل بيانات التواصل والتوثيق'}
                {type === 'badges' && '⚡ تعديل المميزات الأربعة (سجل، توصيل، فوري، دفع)'}
                {type === 'bogo' && '⚡ تعديل عرض (اشتري قضية واحصل على الثانية مجاناً)'}
                {type === 'loyalty' && '⚡ تعديل برنامج نقاط الولاء والمكافآت'}
                {type === 'colors' && '⚡ تعديل الألوان والهوية البصرية'}
                {type === 'room' && '⚡ تعديل بانر غرفة التحقيق الرقمية'}
                {type === 'categories' && '⚡ تعديل تصنيفات المتجر'}
                {type === 'footer' && '⚡ تعديل نصوص وروابط التذييل'}
                {type === 'banner' && '⚡ تعديل البنر العلوي للمتجر'}
                {type === 'logo' && '⚡ تغيير شعار المتجر واسم العلامة'}
                {type === 'welcome_offer' && '⚡ تعديل بطاقة العرض الترحيبية وزر اكتشف القضية'}
              </h3>
              <p className="text-[11px] text-stone-500">
                يتم تطبيق التعديلات فوراً على المتجر وحفظها محلياً
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-stone-400 hover:text-stone-700 hover:bg-stone-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <form onSubmit={handleSave} className="p-6 overflow-y-auto space-y-5 flex-1 text-xs">
          
          {/* SECTION: DISCOUNT & PROMO BAR */}
          {type === 'discount' && (
            <div className="space-y-4">
              <div className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-red-900 space-y-1">
                <span className="font-black text-xs block">شريط الخصم والعروض الإعلاني في أعلى المتجر:</span>
                <p className="text-[11px] text-stone-600">هذا النص يظهر لجميع زوار المتجر في أعلى الشاشة.</p>
              </div>

              <div>
                <label className="block font-bold text-stone-700 mb-1">نص شريط الإعلان والخصم العلوي:</label>
                <textarea
                  rows={2}
                  value={formSettings.announcementText}
                  onChange={(e) => setFormSettings({ ...formSettings, announcementText: e.target.value })}
                  className="w-full bg-white border border-stone-300 rounded-xl p-3 text-xs text-stone-900 focus:outline-none focus:border-red-800"
                  placeholder="اكتب العرض الترويجي أو نسبة الخصم هنا..."
                />
              </div>

              <div className="flex items-center justify-between p-3 rounded-xl bg-stone-50 border border-stone-200">
                <div>
                  <span className="font-bold text-stone-900 block">إظهار الشريط الإعلاني في المتجر</span>
                  <span className="text-[11px] text-stone-500">قم بتفعيله أثناء فترات العروض وأوقات التخفيض</span>
                </div>
                <input
                  type="checkbox"
                  checked={formSettings.showAnnouncement}
                  onChange={(e) => setFormSettings({ ...formSettings, showAnnouncement: e.target.checked })}
                  className="w-5 h-5 accent-red-800 rounded cursor-pointer"
                />
              </div>

              <div className="p-3 rounded-xl bg-stone-50 border border-stone-200 space-y-2">
                <span className="font-bold text-stone-900 block">حركة النص في الشريط العلوي:</span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setFormSettings({ ...formSettings, announcementScrolling: false, announcementMotion: 'static' })}
                    className={`py-2 px-3 rounded-xl border font-bold text-xs cursor-pointer ${
                      formSettings.announcementMotion === 'static'
                        ? 'bg-red-800 text-white border-red-800'
                        : 'bg-white text-stone-800 border-stone-200'
                    }`}
                  >
                    نص ثابت (واقف)
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormSettings({ ...formSettings, announcementScrolling: true, announcementMotion: 'marquee' })}
                    className={`py-2 px-3 rounded-xl border font-bold text-xs cursor-pointer ${
                      formSettings.announcementMotion !== 'static'
                        ? 'bg-red-800 text-white border-red-800'
                        : 'bg-white text-stone-800 border-stone-200'
                    }`}
                  >
                    نص متحرك (يمشي)
                  </button>
                </div>
              </div>

              {/* Storewide Direct Discount */}
              <div className="pt-3 border-t border-stone-200 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-black text-stone-900 flex items-center gap-1.5">
                      <Percent className="w-4 h-4 text-red-800" />
                      <span>تفعيل خصم عام مباشر على جميع القضايا</span>
                    </h4>
                    <p className="text-[11px] text-stone-500">يطبق تلقائياً في السلة بدون الحاجة لإدخال كود كوبون</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={formSettings.storewideDiscountActive}
                    onChange={(e) => setFormSettings({ ...formSettings, storewideDiscountActive: e.target.checked })}
                    className="w-5 h-5 accent-red-800 rounded cursor-pointer"
                  />
                </div>

                {formSettings.storewideDiscountActive && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-2xl bg-amber-50/60 border border-amber-200 animate-in fade-in">
                    <div>
                      <label className="block font-bold text-stone-800 mb-1">نسبة الخصم المباشر (%) *</label>
                      <input
                        type="number"
                        min="1"
                        max="90"
                        value={formSettings.storewideDiscountPercent}
                        onChange={(e) => setFormSettings({ ...formSettings, storewideDiscountPercent: Number(e.target.value) })}
                        className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2 text-xs font-mono font-bold text-stone-900 focus:border-red-800"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-stone-800 mb-1">اسم العرض (يظهر بالسلة)</label>
                      <input
                        type="text"
                        value={formSettings.storewideDiscountLabel}
                        onChange={(e) => setFormSettings({ ...formSettings, storewideDiscountLabel: e.target.value })}
                        className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2 text-xs text-stone-900 focus:border-red-800"
                        placeholder="مثال: خصم العيد الوطني"
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* SECTION: BANK ACCOUNTS & CARDS */}
          {type === 'bank' && (
            <div className="space-y-4">
              <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900">
                <span className="font-black text-xs block">💳 إدارة حسابك البنكي للتحويل المباشر وبطاقات الدفع:</span>
                <p className="text-[11px] text-stone-600 mt-0.5">
                  أدخل رقم حسابك وآيبان بنك مسقط أو أي بنك عُماني آخر، وسيتمكن المشترون من تحويل الأموال مباشرة لحسابك.
                </p>
              </div>

              {/* Bank Transfer Enable Toggle */}
              <div className={`flex items-center justify-between p-3.5 rounded-2xl border ${
                formSettings.enableBankTransfer
                  ? 'bg-emerald-50/70 border-emerald-200'
                  : 'bg-amber-50 border-amber-300'
              }`}>
                <div>
                  <span className="font-bold text-stone-900 block text-xs">تفعيل وسيلة التحويل البنكي المباشر</span>
                  <span className="text-[11px] text-stone-600">
                    {formSettings.enableBankTransfer
                      ? 'مُفعّل: يظهر الحساب للعملاء وفي الفواتير'
                      : 'تنبيه: مُعطّل حالياً — فعّليه لإظهار الحساب للعملاء'}
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={formSettings.enableBankTransfer}
                  onChange={(e) => setFormSettings({ ...formSettings, enableBankTransfer: e.target.checked })}
                  className="w-5 h-5 accent-red-800 rounded cursor-pointer"
                />
              </div>

              {/* Primary Bank Card Details */}
              <div className="space-y-3 p-4 rounded-2xl bg-[#faf8f6] border border-stone-200">
                <h4 className="font-black text-stone-900 text-xs text-red-800">بيانات الحساب البنكي الأول (الرئيسي):</h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-stone-700 mb-1">اسم البنك *</label>
                    <input
                      type="text"
                      value={formSettings.bankName}
                      onChange={(e) => setFormSettings({ ...formSettings, bankName: e.target.value })}
                      className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2 text-xs text-stone-900 focus:border-red-800 font-bold"
                      placeholder="مثال: بنك مسقط (Bank Muscat)"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-stone-700 mb-1">اسم صاحب الحساب (المستفيد) *</label>
                    <input
                      type="text"
                      value={formSettings.bankAccountName}
                      onChange={(e) => setFormSettings({ ...formSettings, bankAccountName: e.target.value })}
                      className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2 text-xs text-stone-900 focus:border-red-800"
                      placeholder="مثال: متجر ملف قضية - سارة سالم"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-stone-700 mb-1 flex items-center justify-between gap-2">
                      <span>رقم الحساب البنكي (16 رقم) *</span>
                      <span className={`text-[10px] font-mono font-bold ${normalizeBankAccountDigits(formSettings.bankAccountNumber).length === 16 ? 'text-emerald-700' : 'text-amber-700'}`}>
                        {normalizeBankAccountDigits(formSettings.bankAccountNumber).length} / 16 رقم
                      </span>
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      dir="ltr"
                      maxLength={19}
                      value={formatBankAccountNumberInput(formSettings.bankAccountNumber) || formSettings.bankAccountNumber}
                      onChange={(e) => {
                        setSaveError(null);
                        setFormSettings({ ...formSettings, bankAccountNumber: formatBankAccountNumberInput(e.target.value) });
                      }}
                      className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2 text-xs text-stone-900 focus:border-red-800 font-mono font-bold text-left tracking-wider"
                      placeholder="1234 5678 9012 3456"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-stone-700 mb-1">رقم الآيبان الدولي (IBAN) *</label>
                    <input
                      type="text"
                      dir="ltr"
                      value={formSettings.bankIban}
                      onChange={(e) => setFormSettings({ ...formSettings, bankIban: formatBankIban(e.target.value) })}
                      className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2 text-xs text-stone-900 focus:border-red-800 font-mono font-bold text-left tracking-wider"
                      placeholder="OM72BMAO0000000315098765401"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-stone-700 mb-1">رقم الهاتف للتحويل بالهاتف (بنك مسقط موبايل):</label>
                  <input
                    type="text"
                    dir="ltr"
                    value={formSettings.bankTransferPhone ?? ''}
                    onChange={(e) => setFormSettings({ ...formSettings, bankTransferPhone: e.target.value })}
                    className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2 text-xs text-stone-900 focus:border-red-800 font-mono font-bold text-left"
                    placeholder="مثال: 91234567"
                  />
                </div>

                <div>
                  <label className="block font-bold text-stone-700 mb-1">تعليمات التحويل للعميل:</label>
                  <input
                    type="text"
                    value={formSettings.bankTransferInstructions}
                    onChange={(e) => setFormSettings({ ...formSettings, bankTransferInstructions: e.target.value })}
                    className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2 text-xs text-stone-900 focus:border-red-800"
                    placeholder="يرجى إرسال صورة الإيصال عبر الواتساب لتجهيز الطلب فوراً..."
                  />
                </div>
              </div>

              {/* Second Optional Bank (e.g. Bank Dhofar) */}
              <div className="space-y-3 p-4 rounded-2xl bg-white border border-stone-200">
                <div className="flex items-center justify-between">
                  <h4 className="font-black text-stone-900 text-xs">حساب بنكي إضافي (اختياري مثل بنك ظفار):</h4>
                  <input
                    type="checkbox"
                    checked={formSettings.enableBank2}
                    onChange={(e) => setFormSettings({ ...formSettings, enableBank2: e.target.checked })}
                    className="w-4 h-4 accent-red-800 rounded cursor-pointer"
                  />
                </div>

                {formSettings.enableBank2 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                    <div>
                      <label className="block font-bold text-stone-700 mb-1">اسم البنك الثاني</label>
                      <input
                        type="text"
                        value={formSettings.bank2Name}
                        onChange={(e) => setFormSettings({ ...formSettings, bank2Name: e.target.value })}
                        className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2 text-xs text-stone-900 focus:border-red-800"
                        placeholder="بنك ظفار"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-stone-700 mb-1">اسم المستفيد (للبنك الثاني)</label>
                      <input
                        type="text"
                        value={formSettings.bank2AccountName || ''}
                        onChange={(e) => setFormSettings({ ...formSettings, bank2AccountName: e.target.value })}
                        className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2 text-xs text-stone-900 focus:border-red-800"
                        placeholder="متجر ملف قضية"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-stone-700 mb-1 flex items-center justify-between gap-2">
                        <span>رقم الحساب الثاني (16 رقم)</span>
                        <span className={`text-[10px] font-mono font-bold ${normalizeBankAccountDigits(formSettings.bank2AccountNumber || '').length === 16 ? 'text-emerald-700' : 'text-stone-500'}`}>
                          {normalizeBankAccountDigits(formSettings.bank2AccountNumber || '').length} / 16
                        </span>
                      </label>
                      <input
                        type="text"
                        inputMode="numeric"
                        dir="ltr"
                        maxLength={19}
                        value={formatBankAccountNumberInput(formSettings.bank2AccountNumber || '') || (formSettings.bank2AccountNumber || '')}
                        onChange={(e) => {
                          setSaveError(null);
                          setFormSettings({ ...formSettings, bank2AccountNumber: formatBankAccountNumberInput(e.target.value) });
                        }}
                        className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2 text-xs text-stone-900 focus:border-red-800 font-mono font-bold text-left tracking-wider"
                        placeholder="1234 5678 9012 3456"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-stone-700 mb-1">الآيبان (IBAN)</label>
                      <input
                        type="text"
                        dir="ltr"
                        value={formSettings.bank2Iban}
                        onChange={(e) => setFormSettings({ ...formSettings, bank2Iban: formatBankIban(e.target.value) })}
                        className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2 text-xs text-stone-900 focus:border-red-800 font-mono font-bold text-left tracking-wider"
                        placeholder="OM44BDHO..."
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Payment Gateways Toggles */}
              <div className="space-y-2 pt-2 border-t border-stone-200">
                <h4 className="font-black text-stone-900 text-xs">تفعيل بوابات الدفع الإلكترونية:</h4>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  <label className="flex items-center gap-2 p-2.5 rounded-xl border border-stone-200 bg-stone-50 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formSettings.enableThawani}
                      onChange={(e) => setFormSettings({ ...formSettings, enableThawani: e.target.checked })}
                      className="accent-red-800"
                    />
                    <span className="font-bold text-stone-800 text-[11px]">بوابة ثواني (Thawani)</span>
                  </label>

                  <label className="flex items-center gap-2 p-2.5 rounded-xl border border-stone-200 bg-stone-50 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formSettings.enableOmanNet}
                      onChange={(e) => setFormSettings({ ...formSettings, enableOmanNet: e.target.checked })}
                      className="accent-red-800"
                    />
                    <span className="font-bold text-stone-800 text-[11px]">عمان نت (OmanNet)</span>
                  </label>

                  <label className="flex items-center gap-2 p-2.5 rounded-xl border border-stone-200 bg-stone-50 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formSettings.enableApplePay}
                      onChange={(e) => setFormSettings({ ...formSettings, enableApplePay: e.target.checked })}
                      className="accent-red-800"
                    />
                    <span className="font-bold text-stone-800 text-[11px]">أبل باي (Apple Pay)</span>
                  </label>

                  <label className="flex items-center gap-2 p-2.5 rounded-xl border border-stone-200 bg-stone-50 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formSettings.enableCards}
                      onChange={(e) => setFormSettings({ ...formSettings, enableCards: e.target.checked })}
                      className="accent-red-800"
                    />
                    <span className="font-bold text-stone-800 text-[11px]">فيزا / ماستركارد</span>
                  </label>

                  <label className="flex items-center gap-2 p-2.5 rounded-xl border border-stone-200 bg-stone-50 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formSettings.enableCod}
                      onChange={(e) => setFormSettings({ ...formSettings, enableCod: e.target.checked })}
                      className="accent-red-800"
                    />
                    <span className="font-bold text-stone-800 text-[11px]">الدفع عند الاستلام</span>
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* SECTION: EDIT SPECIFIC PRODUCT */}
          {type === 'product' && targetProduct && (
            <div className="space-y-4">
              <div>
                <label className="block font-bold text-stone-700 mb-1">عنوان القضية *</label>
                <input
                  type="text"
                  required
                  value={productForm.title || ''}
                  onChange={(e) => setProductForm({ ...productForm, title: e.target.value })}
                  className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2 text-xs text-stone-900 focus:border-red-800 font-bold"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-stone-700 mb-1">السعر الحالي (ر.ع) *</label>
                  <input
                    type="number"
                    step="0.1"
                    required
                    value={productForm.price ?? 0}
                    onChange={(e) => setProductForm({ ...productForm, price: Number(e.target.value) })}
                    className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2 text-xs text-stone-900 focus:border-red-800 font-mono font-bold"
                  />
                </div>

                <div>
                  <label className="block font-bold text-stone-700 mb-1">السعر قبل الخصم (ر.ع)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={productForm.originalPrice ?? ''}
                    onChange={(e) => setProductForm({ ...productForm, originalPrice: e.target.value ? Number(e.target.value) : undefined })}
                    className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2 text-xs text-stone-900 focus:border-red-800 font-mono"
                    placeholder="مثال: 22.5"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-stone-700 mb-1">الكمية في المخزون</label>
                  <input
                    type="number"
                    value={productForm.stock ?? 10}
                    onChange={(e) => setProductForm({ ...productForm, stock: Number(e.target.value) })}
                    className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2 text-xs text-stone-900 focus:border-red-800 font-mono"
                  />
                </div>

                <div>
                  <label className="block font-bold text-stone-700 mb-1">درجة الصعوبة</label>
                  <select
                    value={productForm.difficulty}
                    onChange={(e) => setProductForm({ ...productForm, difficulty: e.target.value as any })}
                    className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2 text-xs text-stone-900 focus:border-red-800"
                  >
                    <option value="مبتدئ">مبتدئ</option>
                    <option value="متوسط">متوسط</option>
                    <option value="محترف">محترف</option>
                    <option value="عبقري">عبقري</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-stone-700 mb-1">الملخص التسويقي القصير</label>
                <textarea
                  rows={2}
                  value={productForm.summary || ''}
                  onChange={(e) => setProductForm({ ...productForm, summary: e.target.value })}
                  className="w-full bg-white border border-stone-300 rounded-xl p-3 text-xs text-stone-900 focus:border-red-800"
                />
              </div>

              <div>
                <label className="block font-bold text-stone-700 mb-1">تفاصيل الجريمة وموجز التحقيق الكامل</label>
                <textarea
                  rows={3}
                  value={productForm.crimeDescription || ''}
                  onChange={(e) => setProductForm({ ...productForm, crimeDescription: e.target.value })}
                  className="w-full bg-white border border-stone-300 rounded-xl p-3 text-xs text-stone-900 focus:border-red-800"
                />
              </div>

              {/* Contents Editor */}
              <div className="p-3.5 rounded-2xl bg-stone-50 border border-stone-200 space-y-2.5">
                <div className="font-black text-xs text-stone-900">
                  محتويات ملف القضية ({(productForm.contents || []).length})
                </div>
                <div className="space-y-1.5">
                  {(productForm.contents || []).map((cItem, idx) => (
                    <div key={idx} className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={cItem}
                        onChange={(e) => {
                          const next = [...(productForm.contents || [])];
                          next[idx] = e.target.value;
                          setProductForm({ ...productForm, contents: next });
                        }}
                        className="flex-1 bg-white border border-stone-300 rounded-lg px-2.5 py-1.5 text-xs text-stone-900"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const next = (productForm.contents || []).filter((_, i) => i !== idx);
                          setProductForm({ ...productForm, contents: next });
                        }}
                        className="p-1.5 rounded-lg text-red-700 hover:bg-red-50 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newQuickContentItem}
                    onChange={(e) => setNewQuickContentItem(e.target.value)}
                    placeholder="أضف دليلاً أو محتوى جديداً للملف..."
                    className="flex-1 bg-white border border-stone-300 rounded-lg px-2.5 py-1.5 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!newQuickContentItem.trim()) return;
                      setProductForm({
                        ...productForm,
                        contents: [...(productForm.contents || []), newQuickContentItem.trim()]
                      });
                      setNewQuickContentItem('');
                    }}
                    className="px-3 py-1.5 rounded-lg bg-red-800 text-white text-[11px] font-bold cursor-pointer"
                  >
                    + إضافة
                  </button>
                </div>
              </div>

              {/* How To Play Steps Editor */}
              <div className="p-3.5 rounded-2xl bg-stone-50 border border-stone-200 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-black text-xs text-stone-900">
                    خطوات "كيف تبدأ التحقيق الجنائي؟" ({(productForm.howToPlaySteps || []).length})
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setProductForm({
                        ...productForm,
                        howToPlaySteps: [
                          ...(productForm.howToPlaySteps || []),
                          { title: 'خطوة تحقيق جديدة', subtitle: 'وصف مختصر للخطوة' }
                        ]
                      })
                    }
                    className="px-2.5 py-1 rounded-lg bg-stone-900 text-white text-[10px] font-bold cursor-pointer"
                  >
                    + إضافة خطوة
                  </button>
                </div>
                <div className="space-y-2">
                  {(productForm.howToPlaySteps || []).map((st, idx) => (
                    <div key={idx} className="p-2.5 rounded-xl bg-white border border-stone-200 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-black text-red-800">الخطوة {idx + 1}</span>
                        {(productForm.howToPlaySteps || []).length > 1 && (
                          <button
                            type="button"
                            onClick={() => {
                              const next = (productForm.howToPlaySteps || []).filter((_, i) => i !== idx);
                              setProductForm({ ...productForm, howToPlaySteps: next });
                            }}
                            className="text-red-700 hover:text-red-900 text-[10px] font-bold cursor-pointer"
                          >
                            حذف
                          </button>
                        )}
                      </div>
                      <input
                        type="text"
                        value={st.title}
                        onChange={(e) => {
                          const next = [...(productForm.howToPlaySteps || [])];
                          next[idx] = { ...next[idx], title: e.target.value };
                          setProductForm({ ...productForm, howToPlaySteps: next });
                        }}
                        className="w-full bg-stone-50 border border-stone-300 rounded-lg px-2.5 py-1 text-xs font-bold"
                      />
                      <input
                        type="text"
                        value={st.subtitle}
                        onChange={(e) => {
                          const next = [...(productForm.howToPlaySteps || [])];
                          next[idx] = { ...next[idx], subtitle: e.target.value };
                          setProductForm({ ...productForm, howToPlaySteps: next });
                        }}
                        className="w-full bg-stone-50 border border-stone-300 rounded-lg px-2.5 py-1 text-[11px] text-stone-600"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Product Categories Assignment */}
              {(formSettings.categories || []).filter((c) => c.id !== 'all').length > 0 && (
                <div className="p-3.5 rounded-2xl bg-stone-50 border border-stone-200 space-y-2">
                  <span className="font-black text-xs text-stone-900 block">تصنيفات المنتج في المتجر:</span>
                  <div className="flex flex-wrap gap-1.5">
                    {(formSettings.categories || [])
                      .filter((c) => c.id !== 'all')
                      .map((cat) => {
                        const selected = (productForm.categoryIds || []).includes(cat.id);
                        return (
                          <button
                            key={cat.id}
                            type="button"
                            onClick={() => {
                              const current = productForm.categoryIds || [];
                              const next = selected
                                ? current.filter((id) => id !== cat.id)
                                : [...current, cat.id];
                              setProductForm({ ...productForm, categoryIds: next });
                            }}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                              selected
                                ? 'bg-red-800 text-white border-red-800'
                                : 'bg-white text-stone-700 border-stone-300 hover:border-red-300'
                            }`}
                          >
                            {selected ? '✓ ' : '+ '}
                            {cat.label}
                          </button>
                        );
                      })}
                  </div>
                </div>
              )}

              <div className="flex items-center gap-4">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={productForm.isBestSeller ?? false}
                    onChange={(e) => setProductForm({ ...productForm, isBestSeller: e.target.checked })}
                    className="accent-red-800"
                  />
                  <span className="font-bold text-stone-800 text-[11px]">تمييز كـ (الأكثر مبيعاً)</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={productForm.isFeatured ?? false}
                    onChange={(e) => setProductForm({ ...productForm, isFeatured: e.target.checked })}
                    className="accent-red-800"
                  />
                  <span className="font-bold text-stone-800 text-[11px]">إبراز في الصفحة الأولى</span>
                </label>
              </div>

              {/* Multi-image gallery inside QuickEditModal */}
              <div className="p-3.5 rounded-2xl bg-stone-50 border border-stone-200 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-black text-xs text-stone-800 flex items-center gap-1.5">
                    <Images className="w-4 h-4 text-red-800" />
                    <span>صور القضية ({(productForm.galleryImages || []).length})</span>
                  </span>
                  <label className="px-2.5 py-1.5 rounded-lg bg-red-800 hover:bg-red-900 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>رفع صور من جهازك</span>
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      className="hidden"
                      onChange={async (e) => {
                        if (!e.target.files?.length) return;
                        const imgs = await readMultipleImages(e.target.files);
                        const existing = productForm.galleryImages || [];
                        const merged = [...existing, ...imgs];
                        setProductForm({
                          ...productForm,
                          imageUrl: merged[0] || productForm.imageUrl,
                          galleryImages: merged
                        });
                        e.target.value = '';
                      }}
                    />
                  </label>
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newQuickPhotoUrl}
                    onChange={(e) => setNewQuickPhotoUrl(e.target.value)}
                    placeholder="أو الصق رابط صورة إضافية هنا..."
                    className="flex-1 bg-white border border-stone-300 rounded-xl px-3 py-1.5 text-[11px] font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!newQuickPhotoUrl.trim()) return;
                      const merged = [...(productForm.galleryImages || []), newQuickPhotoUrl.trim()];
                      setProductForm({
                        ...productForm,
                        imageUrl: merged[0],
                        galleryImages: merged
                      });
                      setNewQuickPhotoUrl('');
                    }}
                    className="px-3 py-1.5 rounded-xl bg-stone-900 text-white text-[11px] font-bold cursor-pointer"
                  >
                    + إضافة
                  </button>
                </div>

                <div className="grid grid-cols-4 gap-2">
                  {(productForm.galleryImages || []).map((imgUrl, idx) => (
                    <div key={idx} className="relative group rounded-xl overflow-hidden border border-stone-200 aspect-square bg-white">
                      <img src={imgUrl} alt={`صورة ${idx + 1}`} className="w-full h-full object-cover" />
                      {idx === 0 ? (
                        <span className="absolute top-1 right-1 px-1.5 py-0.5 rounded bg-red-800 text-white text-[9px] font-bold">
                          الغلاف
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            const list = [...(productForm.galleryImages || [])];
                            const [chosen] = list.splice(idx, 1);
                            const reordered = [chosen, ...list];
                            setProductForm({ ...productForm, imageUrl: chosen, galleryImages: reordered });
                          }}
                          className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded bg-stone-900/80 text-white text-[9px] font-bold cursor-pointer"
                        >
                          رئيسية
                        </button>
                      )}
                      {(productForm.galleryImages || []).length > 1 && (
                        <button
                          type="button"
                          onClick={() => {
                            const list = (productForm.galleryImages || []).filter((_, i) => i !== idx);
                            setProductForm({ ...productForm, imageUrl: list[0], galleryImages: list });
                          }}
                          className="absolute top-1 left-1 w-5 h-5 rounded-full bg-red-700 text-white flex items-center justify-center cursor-pointer"
                          title="حذف الصورة"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* SECTION: QUICK STORE LOGO & BRAND EDIT */}
          {type === 'logo' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row items-center gap-4 p-4 rounded-2xl bg-stone-50 border border-stone-200">
                <div className="w-24 h-24 rounded-2xl bg-white border-2 border-red-800/30 overflow-hidden flex items-center justify-center shrink-0 shadow-sm">
                  {formSettings.storeLogoUrl ? (
                    <img
                      src={formSettings.storeLogoUrl}
                      alt={formSettings.storeName}
                      className="w-full h-full object-contain"
                    />
                  ) : (
                    <span className="text-xs text-stone-400">بدون شعار</span>
                  )}
                </div>
                <div className="flex-1 space-y-2.5 w-full">
                  <label className="w-full py-2.5 px-4 rounded-xl bg-red-800 hover:bg-red-900 text-white font-black text-xs flex items-center justify-center gap-2 cursor-pointer shadow-sm">
                    <Upload className="w-4 h-4" />
                    <span>رفع صورة الشعار من جهازك / الألبوم</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const dataUrl = await readAndCompressImage(file, 450, 0.88, true);
                        setFormSettings({ ...formSettings, storeLogoUrl: dataUrl });
                        e.target.value = '';
                      }}
                    />
                  </label>
                  <div>
                    <label className="block text-[11px] font-bold text-stone-600 mb-1">أو رابط الشعار (URL):</label>
                    <input
                      type="text"
                      value={formSettings.storeLogoUrl || ''}
                      onChange={(e) => setFormSettings({ ...formSettings, storeLogoUrl: e.target.value })}
                      className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2 text-xs font-mono text-stone-900 focus:border-red-800"
                      placeholder="https://..."
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block font-bold text-stone-700 mb-1">اسم المتجر</label>
                <input
                  type="text"
                  value={formSettings.storeName}
                  onChange={(e) => setFormSettings({ ...formSettings, storeName: e.target.value })}
                  className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2 text-xs font-bold text-stone-900 focus:border-red-800"
                />
              </div>
            </div>
          )}

          {/* SECTION: HERO & FRONTPAGE COPY */}
          {type === 'hero' && (
            <div className="space-y-4">
              <div>
                <label className="block font-bold text-stone-700 mb-1">الشارة الترويجية أعلى العنوان</label>
                <input
                  type="text"
                  value={formSettings.heroBadgeText}
                  onChange={(e) => setFormSettings({ ...formSettings, heroBadgeText: e.target.value })}
                  className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2 text-xs text-stone-900 focus:border-red-800"
                />
              </div>

              <div>
                <label className="block font-bold text-stone-700 mb-1">العنوان الرئيسي الكبير بالصفحة *</label>
                <input
                  type="text"
                  value={formSettings.heroTitle}
                  onChange={(e) => setFormSettings({ ...formSettings, heroTitle: e.target.value })}
                  className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2 text-xs text-stone-900 focus:border-red-800 font-bold"
                />
              </div>

              <div>
                <label className="block font-bold text-stone-700 mb-1">النص الوصفي الترويجي</label>
                <textarea
                  rows={2}
                  value={formSettings.heroSubtitle}
                  onChange={(e) => setFormSettings({ ...formSettings, heroSubtitle: e.target.value })}
                  className="w-full bg-white border border-stone-300 rounded-xl p-3 text-xs text-stone-900 focus:border-red-800"
                />
              </div>

              <div>
                <label className="block font-bold text-stone-700 mb-1">نص زر الدعوة للطلب (CTA)</label>
                <input
                  type="text"
                  value={formSettings.heroCtaText}
                  onChange={(e) => setFormSettings({ ...formSettings, heroCtaText: e.target.value })}
                  className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2 text-xs text-stone-900 focus:border-red-800 font-bold"
                />
              </div>
            </div>
          )}

          {/* SECTION: SHIPPING & LOGISTICS */}
          {type === 'shipping' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-stone-700 mb-1">الحد الأدنى للشحن المجاني (ر.ع) *</label>
                  <input
                    type="number"
                    value={formSettings.freeShippingThreshold}
                    onChange={(e) => setFormSettings({ ...formSettings, freeShippingThreshold: Number(e.target.value) })}
                    className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2 text-xs text-stone-900 focus:border-red-800 font-mono font-bold"
                  />
                </div>

                <div>
                  <label className="block font-bold text-stone-700 mb-1">تكلفة الشحن القياسية (ر.ع) *</label>
                  <input
                    type="number"
                    value={formSettings.standardShippingFee}
                    onChange={(e) => setFormSettings({ ...formSettings, standardShippingFee: Number(e.target.value) })}
                    className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2 text-xs text-stone-900 focus:border-red-800 font-mono font-bold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-stone-700 mb-1">مدة التوصيل في محافظة مسقط</label>
                  <input
                    type="text"
                    value={formSettings.deliveryDaysMuscat}
                    onChange={(e) => setFormSettings({ ...formSettings, deliveryDaysMuscat: e.target.value })}
                    className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2 text-xs text-stone-900 focus:border-red-800"
                  />
                </div>

                <div>
                  <label className="block font-bold text-stone-700 mb-1">مدة التوصيل لباقي المحافظات</label>
                  <input
                    type="text"
                    value={formSettings.deliveryDaysOther}
                    onChange={(e) => setFormSettings({ ...formSettings, deliveryDaysOther: e.target.value })}
                    className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2 text-xs text-stone-900 focus:border-red-800"
                  />
                </div>
              </div>
            </div>
          )}

          {/* SECTION: CONTACT & OFFICIAL CR */}
          {type === 'contact' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-stone-700 mb-1">رقم الواتساب الرسمي (بدون +) *</label>
                  <input
                    type="text"
                    value={formSettings.whatsapp}
                    onChange={(e) => setFormSettings({ ...formSettings, whatsapp: e.target.value })}
                    className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2 text-xs text-stone-900 focus:border-red-800 font-mono"
                    placeholder="968XXXXXXXX"
                  />
                </div>

                <div>
                  <label className="block font-bold text-stone-700 mb-1">رقم الهاتف الظاهر للعملاء</label>
                  <input
                    type="text"
                    value={formSettings.phone}
                    onChange={(e) => setFormSettings({ ...formSettings, phone: e.target.value })}
                    className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2 text-xs text-stone-900 focus:border-red-800"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-stone-700 mb-1">السجل التجاري</label>
                  <input
                    type="text"
                    value={formSettings.commercialRegister}
                    onChange={(e) => setFormSettings({ ...formSettings, commercialRegister: e.target.value })}
                    className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2 text-xs text-stone-900 focus:border-red-800 font-mono"
                  />
                </div>

                <div>
                  <label className="block font-bold text-stone-700 mb-1">بطاقة ريادة</label>
                  <input
                    type="text"
                    value={formSettings.riyadaNumber}
                    onChange={(e) => setFormSettings({ ...formSettings, riyadaNumber: e.target.value })}
                    className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2 text-xs text-stone-900 focus:border-red-800 font-mono"
                  />
                </div>

                <div>
                  <label className="block font-bold text-stone-700 mb-1">الرقم الضريبي (5%)</label>
                  <input
                    type="text"
                    value={formSettings.vatNumber}
                    onChange={(e) => setFormSettings({ ...formSettings, vatNumber: e.target.value })}
                    className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2 text-xs text-stone-900 focus:border-red-800 font-mono"
                  />
                </div>
              </div>
            </div>
          )}

          {/* SECTION: TRUST BADGES & CUSTOM FEATURES */}
          {type === 'badges' && (
            <div className="space-y-4">
              <label className="flex items-center justify-between p-3 rounded-xl bg-stone-50 border border-stone-200 cursor-pointer">
                <span className="font-bold text-xs text-stone-800">إظهار شريط المميزات الأربعة فوق التذييل</span>
                <input
                  type="checkbox"
                  checked={formSettings.sections?.showTrustBadges !== false}
                  onChange={(e) =>
                    setFormSettings({
                      ...formSettings,
                      sections: { ...formSettings.sections, showTrustBadges: e.target.checked }
                    })
                  }
                  className="w-4 h-4 accent-red-800"
                />
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[
                  { key: 1, title: formSettings.badge1Title, sub: formSettings.badge1Subtitle, enabled: formSettings.badge1Enabled !== false },
                  { key: 2, title: formSettings.badge2Title, sub: formSettings.badge2Subtitle, enabled: formSettings.badge2Enabled !== false },
                  { key: 3, title: formSettings.badge3Title, sub: formSettings.badge3Subtitle, enabled: formSettings.badge3Enabled !== false },
                  { key: 4, title: formSettings.badge4Title, sub: formSettings.badge4Subtitle, enabled: formSettings.badge4Enabled !== false }
                ].map((b) => (
                  <div key={b.key} className="p-3 rounded-xl bg-stone-50 border border-stone-200 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-stone-800">الميزة الأساسية {b.key}</span>
                      <input
                        type="checkbox"
                        checked={b.enabled}
                        onChange={(e) => setFormSettings({ ...formSettings, [`badge${b.key}Enabled`]: e.target.checked } as StoreSettings)}
                        className="accent-red-800"
                      />
                    </div>
                    <input
                      type="text"
                      value={b.title}
                      onChange={(e) => setFormSettings({ ...formSettings, [`badge${b.key}Title`]: e.target.value } as StoreSettings)}
                      className="w-full bg-white border border-stone-300 rounded-lg px-2.5 py-1.5 text-xs font-bold"
                    />
                    <input
                      type="text"
                      value={b.sub}
                      onChange={(e) => setFormSettings({ ...formSettings, [`badge${b.key}Subtitle`]: e.target.value } as StoreSettings)}
                      className="w-full bg-white border border-stone-300 rounded-lg px-2.5 py-1.5 text-[11px] text-stone-600"
                    />
                  </div>
                ))}
              </div>

              <div className="p-4 rounded-2xl bg-red-50/50 border border-red-200 space-y-3">
                <h4 className="font-black text-stone-900 text-xs">مميزات إضافية مخصصة (خدمة 24 ساعة، هدية، صُنع بحب...)</h4>
                {(formSettings.customBadges || []).map((badge, idx) => (
                  <div key={badge.id} className="p-2.5 rounded-xl bg-white border border-stone-200 flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={badge.enabled !== false}
                      onChange={(e) => {
                        const next = [...(formSettings.customBadges || [])];
                        next[idx] = { ...next[idx], enabled: e.target.checked };
                        setFormSettings({ ...formSettings, customBadges: next });
                      }}
                      className="accent-red-800"
                    />
                    <div className="flex-1 grid grid-cols-2 gap-1.5">
                      <input
                        type="text"
                        value={badge.title}
                        onChange={(e) => {
                          const next = [...(formSettings.customBadges || [])];
                          next[idx] = { ...next[idx], title: e.target.value };
                          setFormSettings({ ...formSettings, customBadges: next });
                        }}
                        className="bg-stone-50 border border-stone-300 rounded-lg px-2 py-1 text-xs font-bold"
                      />
                      <input
                        type="text"
                        value={badge.subtitle}
                        onChange={(e) => {
                          const next = [...(formSettings.customBadges || [])];
                          next[idx] = { ...next[idx], subtitle: e.target.value };
                          setFormSettings({ ...formSettings, customBadges: next });
                        }}
                        className="bg-stone-50 border border-stone-300 rounded-lg px-2 py-1 text-[11px]"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setFormSettings({
                          ...formSettings,
                          customBadges: (formSettings.customBadges || []).filter((x) => x.id !== badge.id)
                        })
                      }
                      className="p-1.5 text-red-700 hover:bg-red-50 rounded-lg cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 border-t border-red-200/70">
                  <input
                    type="text"
                    value={newBadgeTitle}
                    onChange={(e) => setNewBadgeTitle(e.target.value)}
                    placeholder="مثال: خدمة طول اليوم"
                    className="bg-white border border-stone-300 rounded-lg px-2.5 py-1.5 text-xs font-bold"
                  />
                  <input
                    type="text"
                    value={newBadgeSubtitle}
                    onChange={(e) => setNewBadgeSubtitle(e.target.value)}
                    placeholder="وصف: دعم وتغليف بحب 24/7"
                    className="bg-white border border-stone-300 rounded-lg px-2.5 py-1.5 text-xs"
                  />
                  <div className="flex gap-1.5">
                    <select
                      value={newBadgeIcon}
                      onChange={(e) => setNewBadgeIcon(e.target.value as TrustBadgeIconName)}
                      className="flex-1 bg-white border border-stone-300 rounded-lg px-2 py-1.5 text-xs font-bold"
                    >
                      <option value="Clock">ساعة (24/7)</option>
                      <option value="Gift">هدية 🎁</option>
                      <option value="Heart">قلب (صُنع بحب)</option>
                      <option value="Sparkles">نجوم / مميز</option>
                      <option value="Award">جودة عالية</option>
                      <option value="ShieldCheck">ثقة وضمان</option>
                      <option value="Truck">توصيل سريع</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => {
                        if (!newBadgeTitle.trim()) return;
                        const created: TrustBadgeItem = {
                          id: `badge-${Date.now()}`,
                          title: newBadgeTitle.trim(),
                          subtitle: newBadgeSubtitle.trim(),
                          icon: newBadgeIcon,
                          enabled: true
                        };
                        setFormSettings({
                          ...formSettings,
                          customBadges: [...(formSettings.customBadges || []), created]
                        });
                        setNewBadgeTitle('');
                        setNewBadgeSubtitle('');
                      }}
                      className="px-3 py-1.5 rounded-lg bg-red-800 text-white text-xs font-bold flex items-center gap-1 cursor-pointer shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>أضف</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* SECTION: FOOTER SIZE, VISIBILITY & COPY */}
          {type === 'footer' && (
            <div className="space-y-4">
              <div>
                <label className="block font-bold text-stone-700 mb-1.5">حجم ومساحة التذييل (Footer Padding)</label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'compact', label: 'مضغوط وصغير' },
                    { id: 'normal', label: 'قياسي متوازن' },
                    { id: 'spacious', label: 'واسع وكبير' }
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setFormSettings({ ...formSettings, footerPadding: opt.id as any })}
                      className={`py-2 px-3 rounded-xl border font-bold text-xs cursor-pointer ${
                        (formSettings.footerPadding || 'normal') === opt.id
                          ? 'bg-red-800 text-white border-red-800'
                          : 'bg-stone-50 text-stone-800 border-stone-200'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-stone-50 border border-stone-200 space-y-2">
                <span className="font-black text-stone-900 block">العناصر والأعمدة الظاهرة في التذييل:</span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {[
                    { key: 'showFooterBrandCol', label: 'عمود الشعار ونبذة المتجر' },
                    { key: 'showFooterLegalBadge', label: 'صندوق السجل التجاري وريادة' },
                    { key: 'showFooterQuickLinks', label: 'عمود روابط المتجر' },
                    { key: 'showFooterPoliciesCol', label: 'عمود خدمة العملاء والسياسات' },
                    { key: 'showFooterContactCol', label: 'عمود تواصل معنا والواتساب' },
                    { key: 'showFooterPaymentBar', label: 'شريط شعارات طرق الدفع' }
                  ].map((item) => (
                    <label key={item.key} className="flex items-center gap-2 p-2 rounded-lg bg-white border border-stone-200 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={(formSettings as any)[item.key] !== false}
                        onChange={(e) => setFormSettings({ ...formSettings, [item.key]: e.target.checked } as StoreSettings)}
                        className="accent-red-800"
                      />
                      <span className="font-bold text-stone-800">{item.label}</span>
                    </label>
                  ))}
                  <label className="flex items-center gap-2 p-2 rounded-lg bg-white border border-stone-200 cursor-pointer sm:col-span-2">
                    <input
                      type="checkbox"
                      checked={formSettings.sections?.showTrustBadges !== false}
                      onChange={(e) =>
                        setFormSettings({
                          ...formSettings,
                          sections: { ...formSettings.sections, showTrustBadges: e.target.checked }
                        })
                      }
                      className="accent-red-800"
                    />
                    <span className="font-bold text-stone-800">شريط المميزات الأربعة (فوق التذييل)</span>
                  </label>
                </div>
              </div>

              <div>
                <label className="block font-bold text-stone-700 mb-1">نبذة المتجر في التذييل</label>
                <textarea
                  rows={2}
                  value={formSettings.footerAboutText || ''}
                  onChange={(e) => setFormSettings({ ...formSettings, footerAboutText: e.target.value })}
                  className="w-full bg-white border border-stone-300 rounded-xl p-2.5 text-xs text-stone-900"
                />
              </div>

              <div>
                <label className="block font-bold text-stone-700 mb-1">رسالة أو تنبيه مخصص أعلى التذييل (اختياري)</label>
                <input
                  type="text"
                  value={formSettings.footerCustomNote || ''}
                  onChange={(e) => setFormSettings({ ...formSettings, footerCustomNote: e.target.value })}
                  placeholder="مثال: توصيل مجاني للطلبات فوق 25 ر.ع داخل سلطنة عُمان!"
                  className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2 text-xs text-stone-900"
                />
              </div>

              <div>
                <label className="block font-bold text-stone-700 mb-1">نص حقوق النشر أسفل التذييل</label>
                <input
                  type="text"
                  value={formSettings.footerCopyrightText || ''}
                  onChange={(e) => setFormSettings({ ...formSettings, footerCopyrightText: e.target.value })}
                  className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2 text-xs text-stone-900"
                />
              </div>

              <div className="p-3.5 rounded-2xl bg-stone-50 border border-stone-200 space-y-2.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-black text-stone-900">التحكم في عمود المساعدة:</span>
                  <input
                    type="text"
                    value={formSettings.footerHelpTitle ?? 'المساعدة'}
                    onChange={(e) => setFormSettings({ ...formSettings, footerHelpTitle: e.target.value })}
                    className="w-36 bg-white border border-stone-300 rounded-lg px-2.5 py-1 font-bold text-stone-900"
                  />
                </div>

                <div className="p-2.5 rounded-xl bg-white border border-stone-200 space-y-1.5">
                  <label className="flex items-center justify-between cursor-pointer">
                    <span className="font-bold text-stone-800">بند الشحن والتوصيل</span>
                    <input
                      type="checkbox"
                      checked={formSettings.showFooterShippingLink !== false}
                      onChange={(e) => setFormSettings({ ...formSettings, showFooterShippingLink: e.target.checked })}
                      className="accent-red-800"
                    />
                  </label>
                  <input
                    type="text"
                    value={formSettings.footerShippingTitle ?? 'الشحن والتوصيل'}
                    onChange={(e) => setFormSettings({ ...formSettings, footerShippingTitle: e.target.value })}
                    className="w-full bg-stone-50 border border-stone-300 rounded-lg px-2.5 py-1 font-bold"
                  />
                  <textarea
                    rows={2}
                    value={formSettings.footerShippingText ?? ''}
                    onChange={(e) => setFormSettings({ ...formSettings, footerShippingText: e.target.value })}
                    className="w-full bg-stone-50 border border-stone-300 rounded-lg p-2"
                  />
                </div>

                <div className="p-2.5 rounded-xl bg-white border border-stone-200 space-y-1.5">
                  <label className="flex items-center justify-between cursor-pointer">
                    <span className="font-bold text-stone-800">بند المرتجعات والخصوصية</span>
                    <input
                      type="checkbox"
                      checked={formSettings.showFooterReturnPrivacyLink !== false}
                      onChange={(e) => setFormSettings({ ...formSettings, showFooterReturnPrivacyLink: e.target.checked })}
                      className="accent-red-800"
                    />
                  </label>
                  <input
                    type="text"
                    value={formSettings.footerReturnPrivacyTitle ?? 'المرتجعات والخصوصية'}
                    onChange={(e) => setFormSettings({ ...formSettings, footerReturnPrivacyTitle: e.target.value })}
                    className="w-full bg-stone-50 border border-stone-300 rounded-lg px-2.5 py-1 font-bold"
                  />
                  <textarea
                    rows={2}
                    value={formSettings.footerReturnPrivacyText ?? ''}
                    onChange={(e) => setFormSettings({ ...formSettings, footerReturnPrivacyText: e.target.value })}
                    className="w-full bg-stone-50 border border-stone-300 rounded-lg p-2"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Quick Form: BANNER */}
          {type === 'banner' && (
            <div className="space-y-4">
              <div className="rounded-2xl overflow-hidden border border-stone-200 bg-stone-900 h-40">
                <img
                  src={formSettings.storeBannerUrl || '/src/assets/images/hero_case_file_desk_1793955870634.jpg'}
                  alt="معاينة البنر"
                  className="w-full h-full object-cover"
                />
              </div>

              <label className="flex items-center justify-between p-3 rounded-xl bg-stone-50 border border-stone-200 cursor-pointer">
                <span className="font-bold text-xs text-stone-800">إظهار البنر أعلى المتجر</span>
                <input
                  type="checkbox"
                  checked={formSettings.sections?.showBanner !== false}
                  onChange={(e) =>
                    setFormSettings({
                      ...formSettings,
                      sections: { ...formSettings.sections, showBanner: e.target.checked }
                    })
                  }
                  className="w-4 h-4 accent-red-800"
                />
              </label>

              <div>
                <label className="block font-bold text-stone-700 mb-1.5">حجم البنر العلوي في المتجر:</label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'small', label: 'صغير ومضغوط' },
                    { id: 'normal', label: 'عادي' },
                    { id: 'large', label: 'كبير وعريض' }
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setFormSettings({ ...formSettings, storeBannerSize: opt.id as 'small' | 'normal' | 'large' })}
                      className={`py-2 px-3 rounded-xl border font-bold text-xs cursor-pointer ${
                        (formSettings.storeBannerSize || 'small') === opt.id
                          ? 'bg-red-800 text-white border-red-800'
                          : 'bg-stone-50 text-stone-800 border-stone-200'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block font-bold text-stone-700 mb-1.5">رفع صورة بنر من جهازك (يُضغط تلقائياً)</label>
                <label className="w-full py-2.5 px-4 rounded-xl bg-stone-900 hover:bg-black text-white font-bold text-xs flex items-center justify-center gap-2 cursor-pointer transition-colors">
                  <Upload className="w-4 h-4" />
                  <span>اختر صورة البنر العريض</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      const dataUrl = await readAndCompressImage(file, 1100, 0.82);
                      setFormSettings({ ...formSettings, storeBannerUrl: dataUrl });
                      e.target.value = '';
                    }}
                  />
                </label>
              </div>

              <div>
                <label className="block font-bold text-stone-700 mb-1">أو رابط صورة البنر المباشر (URL)</label>
                <input
                  type="text"
                  dir="ltr"
                  value={formSettings.storeBannerUrl || ''}
                  onChange={(e) => setFormSettings({ ...formSettings, storeBannerUrl: e.target.value })}
                  placeholder="/src/assets/images/hero_case_file_desk_1793955870634.jpg"
                  className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2 text-xs text-stone-900 font-mono"
                />
              </div>

              {/* Stationary Sub-banner under main banner */}
              <div className="pt-3 border-t border-stone-200 space-y-3">
                <label className="flex items-center justify-between p-3 rounded-xl bg-stone-50 border border-stone-200 cursor-pointer">
                  <span className="font-bold text-xs text-stone-800">إظهار اللافتة النصية الثابتة أسفل البنر (بدون حركة)</span>
                  <input
                    type="checkbox"
                    checked={formSettings.subBannerEnabled !== false}
                    onChange={(e) => setFormSettings({ ...formSettings, subBannerEnabled: e.target.checked })}
                    className="w-4 h-4 accent-red-800"
                  />
                </label>

                <div>
                  <label className="block font-bold text-stone-700 mb-1">نص اللافتة الثابتة أسفل البنر</label>
                  <input
                    type="text"
                    value={formSettings.subBannerText || ''}
                    onChange={(e) => setFormSettings({ ...formSettings, subBannerText: e.target.value })}
                    placeholder="أكتبي أي نص ترحيبي أو عرض هنا..."
                    className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2 text-xs text-stone-900 font-bold"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-stone-700 mb-1">لون الخلفية</label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={formSettings.subBannerBgColor || '#0B1220'}
                        onChange={(e) => setFormSettings({ ...formSettings, subBannerBgColor: e.target.value })}
                        className="w-9 h-9 rounded-lg border border-stone-300 p-0.5 cursor-pointer"
                      />
                      <input
                        type="text"
                        dir="ltr"
                        value={formSettings.subBannerBgColor || '#0B1220'}
                        onChange={(e) => setFormSettings({ ...formSettings, subBannerBgColor: e.target.value })}
                        className="flex-1 bg-white border border-stone-300 rounded-xl px-2.5 py-2 text-xs font-mono text-stone-900"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block font-bold text-stone-700 mb-1">لون النص</label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={formSettings.subBannerTextColor || '#ffffff'}
                        onChange={(e) => setFormSettings({ ...formSettings, subBannerTextColor: e.target.value })}
                        className="w-9 h-9 rounded-lg border border-stone-300 p-0.5 cursor-pointer"
                      />
                      <input
                        type="text"
                        dir="ltr"
                        value={formSettings.subBannerTextColor || '#ffffff'}
                        onChange={(e) => setFormSettings({ ...formSettings, subBannerTextColor: e.target.value })}
                        className="flex-1 bg-white border border-stone-300 rounded-xl px-2.5 py-2 text-xs font-mono text-stone-900"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Quick Form: WELCOME OFFER */}
          {type === 'welcome_offer' && (() => {
            const wOffer = { ...DEFAULT_WELCOME_OFFER, ...(formSettings.welcomeOffer || {}) };
            const updateW = (patch: Partial<typeof wOffer>) =>
              setFormSettings({ ...formSettings, welcomeOffer: { ...wOffer, ...patch } });
            return (
              <div className="space-y-3.5">
                <label className="flex items-center justify-between p-3 rounded-xl bg-stone-50 border border-stone-200 cursor-pointer">
                  <span className="font-bold text-xs text-stone-900">تفعيل بطاقة العرض الترحيبية عند دخول المتجر</span>
                  <input
                    type="checkbox"
                    checked={wOffer.enabled !== false}
                    onChange={(e) => updateW({ enabled: e.target.checked })}
                    className="w-4 h-4 accent-red-800"
                  />
                </label>

                <div className="rounded-2xl overflow-hidden border border-stone-200 bg-stone-900 h-36">
                  <img src={wOffer.imageUrl || DEFAULT_WELCOME_OFFER.imageUrl} alt={wOffer.title} className="w-full h-full object-cover" />
                </div>

                <label className="w-full py-2.5 px-4 rounded-xl bg-stone-900 hover:bg-black text-white font-bold text-xs flex items-center justify-center gap-2 cursor-pointer">
                  <Upload className="w-4 h-4" />
                  <span>رفع صورة البطاقة الترحيبية</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      const dataUrl = await readAndCompressImage(file, 900, 0.82);
                      updateW({ imageUrl: dataUrl });
                      e.target.value = '';
                    }}
                  />
                </label>

                <div>
                  <label className="block font-bold text-stone-700 mb-1">العنوان الرئيسي في البطاقة</label>
                  <input
                    type="text"
                    value={wOffer.title}
                    onChange={(e) => updateW({ title: e.target.value })}
                    className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2 text-xs font-bold"
                  />
                </div>

                <div>
                  <label className="block font-bold text-stone-700 mb-1">نص العرض البارز</label>
                  <input
                    type="text"
                    value={wOffer.subtitle}
                    onChange={(e) => updateW({ subtitle: e.target.value })}
                    className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2 text-xs font-bold"
                  />
                </div>

                <div className="p-3 rounded-xl bg-stone-50 border border-stone-200 space-y-2 text-xs">
                  <label className="block font-bold text-stone-800">طريقة تسليم الكوبون:</label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <label className={`flex items-center gap-2 p-2 rounded-xl border cursor-pointer ${
                      wOffer.deliveryMode !== 'direct'
                        ? 'bg-emerald-50 border-emerald-400 text-emerald-950 font-bold'
                        : 'bg-white border-stone-200 text-stone-700'
                    }`}>
                      <input
                        type="radio"
                        name="quickWelcomeDeliveryMode"
                        checked={wOffer.deliveryMode !== 'direct'}
                        onChange={() => updateW({ deliveryMode: 'whatsapp' })}
                        className="accent-emerald-600"
                      />
                      <span>تحويل للواتساب (أعطيه في الواتس)</span>
                    </label>
                    <label className={`flex items-center gap-2 p-2 rounded-xl border cursor-pointer ${
                      wOffer.deliveryMode === 'direct'
                        ? 'bg-red-50 border-red-400 text-red-950 font-bold'
                        : 'bg-white border-stone-200 text-stone-700'
                    }`}>
                      <input
                        type="radio"
                        name="quickWelcomeDeliveryMode"
                        checked={wOffer.deliveryMode === 'direct'}
                        onChange={() => updateW({ deliveryMode: 'direct' })}
                        className="accent-red-800"
                      />
                      <span>إظهار الكوبون مباشرة بالموقع</span>
                    </label>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-stone-700 mb-1">نص زر الإرسال</label>
                    <input
                      type="text"
                      value={wOffer.ctaText}
                      onChange={(e) => updateW({ ctaText: e.target.value })}
                      className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2 text-xs font-bold"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-stone-700 mb-1">وصف العلامة الصغيرة يسار الشاشة</label>
                    <input
                      type="text"
                      value={wOffer.floatingButtonText}
                      onChange={(e) => updateW({ floatingButtonText: e.target.value })}
                      className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2 text-xs font-bold"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-stone-700 mb-1">
                    كود الكوبون {wOffer.deliveryMode !== 'direct' ? '(يُستخدم فقط لو اخترتِ التسليم المباشر)' : '(يظهر للعميل مباشرة)'}
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    value={wOffer.couponCode}
                    onChange={(e) => updateW({ couponCode: e.target.value.toUpperCase() })}
                    className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2 text-xs font-mono font-bold"
                  />
                </div>

                <div>
                  <label className="block font-bold text-stone-700 mb-1">
                    رسالة الواتساب الجاهزة (لإعداد الرد التلقائي بالكوبون)
                  </label>
                  <textarea
                    rows={2}
                    value={wOffer.whatsappMessage ?? 'مرحباً، أريد كوبون المحقق 🔍\nرقمي: {phone}'}
                    onChange={(e) => updateW({ whatsappMessage: e.target.value })}
                    placeholder="مثال: أريد كوبون المحقق 🔍"
                    className="w-full bg-white border border-stone-300 rounded-xl p-2.5 text-xs font-bold"
                  />
                  <p className="text-[10px] text-stone-500 mt-1">
                    تفتح جاهزة في واتساب العميل ليرسلها لكِ وتردي تلقائياً بالكوبون (يمكنكِ استخدام {'{phone}'} لرقمه).
                  </p>
                </div>

                <div>
                  <label className="block font-bold text-stone-700 mb-1">نص الموافقة وإخلاء المسؤولية أسفل الزر</label>
                  <textarea
                    rows={2}
                    value={wOffer.disclaimerText}
                    onChange={(e) => updateW({ disclaimerText: e.target.value })}
                    className="w-full bg-white border border-stone-300 rounded-xl p-2.5 text-xs"
                  />
                </div>
              </div>
            );
          })()}

          {/* Quick Form: STORE CATEGORIES */}
          {type === 'categories' && (
            <div className="space-y-4">
              <div className="p-3.5 rounded-2xl bg-red-50/70 border border-red-200 text-red-950 space-y-1">
                <span className="font-black text-xs block">إدارة تصنيفات المنتجات الظاهرة للعملاء:</span>
                <p className="text-[11px] text-stone-600">
                  يمكنك تعديل أسماء التصنيفات، ترتيبها، إخفاؤها، أو إضافة تصنيفات جديدة وربط المنتجات بها من لوحة التحكم.
                </p>
              </div>

              <div className="space-y-2 max-h-64 overflow-y-auto pr-0.5">
                {(formSettings.categories || []).map((cat, idx) => (
                  <div key={cat.id} className="p-2.5 rounded-xl bg-stone-50 border border-stone-200 flex items-center gap-2">
                    <div className="flex flex-col gap-0.5 shrink-0">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => {
                          const next = [...(formSettings.categories || [])];
                          if (idx <= 0) return;
                          [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
                          setFormSettings({ ...formSettings, categories: next });
                        }}
                        className="p-0.5 rounded text-stone-500 hover:text-stone-900 disabled:opacity-30 cursor-pointer"
                        title="تحريك للأعلى"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === (formSettings.categories || []).length - 1}
                        onClick={() => {
                          const next = [...(formSettings.categories || [])];
                          if (idx >= next.length - 1) return;
                          [next[idx], next[idx + 1]] = [next[idx + 1], next[idx]];
                          setFormSettings({ ...formSettings, categories: next });
                        }}
                        className="p-0.5 rounded text-stone-500 hover:text-stone-900 disabled:opacity-30 cursor-pointer"
                        title="تحريك للأسفل"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <input
                      type="text"
                      value={cat.label}
                      onChange={(e) => {
                        const next = [...(formSettings.categories || [])];
                        next[idx] = { ...next[idx], label: e.target.value };
                        setFormSettings({ ...formSettings, categories: next });
                      }}
                      className="flex-1 bg-white border border-stone-300 rounded-lg px-2.5 py-1.5 text-xs font-bold text-stone-900"
                    />

                    <label className="flex items-center gap-1 text-[11px] font-bold text-stone-700 cursor-pointer shrink-0">
                      <input
                        type="checkbox"
                        checked={cat.isActive !== false}
                        onChange={(e) => {
                          const next = [...(formSettings.categories || [])];
                          next[idx] = { ...next[idx], isActive: e.target.checked };
                          setFormSettings({ ...formSettings, categories: next });
                        }}
                        className="accent-red-800"
                      />
                      <span>ظاهر</span>
                    </label>

                    {cat.id !== 'all' && (
                      <button
                        type="button"
                        onClick={() =>
                          setFormSettings({
                            ...formSettings,
                            categories: (formSettings.categories || []).filter((c) => c.id !== cat.id)
                          })
                        }
                        className="p-1.5 rounded-lg text-red-700 hover:bg-red-50 cursor-pointer shrink-0"
                        title="حذف التصنيف"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>

              <div className="p-3 rounded-2xl bg-stone-50 border border-stone-200 space-y-2">
                <span className="font-black text-xs text-stone-900 block">+ إضافة تصنيف منتجات جديد</span>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={newCategoryLabel}
                    onChange={(e) => setNewCategoryLabel(e.target.value)}
                    placeholder="مثال: قضايا صوتية / إصدارات رمضان"
                    className="flex-1 bg-white border border-stone-300 rounded-xl px-3 py-2 text-xs font-bold text-stone-900"
                  />
                  <select
                    value={newCategoryIcon}
                    onChange={(e) => setNewCategoryIcon(e.target.value)}
                    className="bg-white border border-stone-300 rounded-xl px-2.5 py-2 text-xs font-bold text-stone-800"
                  >
                    <option value="Tag">تصنيف عام</option>
                    <option value="Flame">عروض / رائج</option>
                    <option value="Box">صناديق ورقية</option>
                    <option value="Download">ملفات رقمية</option>
                    <option value="Sparkles">إصدارات خاصة</option>
                    <option value="Gift">هدايا ومجموعات</option>
                    <option value="Users">عائلية / جماعية</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => {
                      if (!newCategoryLabel.trim()) return;
                      const created: CategoryItem = {
                        id: `cat-${Date.now()}`,
                        label: newCategoryLabel.trim(),
                        iconName: newCategoryIcon,
                        isActive: true
                      };
                      setFormSettings({
                        ...formSettings,
                        categories: [...(formSettings.categories || []), created]
                      });
                      setNewCategoryLabel('');
                    }}
                    className="px-4 py-2 rounded-xl bg-red-800 hover:bg-red-900 text-white text-xs font-bold flex items-center justify-center gap-1 cursor-pointer shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>إضافة</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {saveError && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-300 text-red-900 text-xs font-bold">
              {saveError}
            </div>
          )}

          {/* Footer Submit */}
          <div className="pt-3 border-t border-stone-200 flex items-center gap-3">
            <button
              type="button"
              disabled={isSaving}
              onClick={onClose}
              className="px-4 py-3 rounded-xl bg-stone-100 hover:bg-stone-200 disabled:opacity-60 text-stone-700 font-bold transition-colors cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="flex-1 py-3 rounded-xl bg-red-800 hover:bg-red-900 disabled:opacity-60 text-white font-black text-xs shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              {isSaving ? (
                <span>جاري الحفظ في السحابة...</span>
              ) : savedSuccess ? (
                <>
                  <Check className="w-4 h-4 text-emerald-300" />
                  <span>تم حفظ التعديل وتطبيقه بنجاح!</span>
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  <span>حفظ التعديلات في المتجر فوراً</span>
                </>
              )}
            </button>
          </div>

        </form>

      </div>
    </div>
  );
};
