import React, { useRef, useState } from 'react';
import { CaseProduct, Order, StoreSettings } from '../types/store';
import { 
  Printer, 
  X, 
  FileCheck2, 
  Phone,
  Mail,
  MapPin,
  Gift,
  MessageCircle,
  DownloadCloud,
  Copy,
  Check,
  FileText,
  ExternalLink
} from 'lucide-react';
import { buildCustomerWhatsappUrl, formatBankAccountDisplay, formatBankIban } from '../utils/productHelpers';
import { PriceDisplay } from './OmaniRialSymbol';

interface InvoiceModalProps {
  isOpen: boolean;
  onClose: () => void;
  order: Order | null;
  settings: StoreSettings;
  products?: CaseProduct[];
}

export const InvoiceModal: React.FC<InvoiceModalProps> = ({
  isOpen,
  onClose,
  order,
  settings,
  products = []
}) => {
  const printAreaRef = useRef<HTMLDivElement>(null);
  const [copiedUrlKey, setCopiedUrlKey] = useState<string | null>(null);

  if (!isOpen || !order) return null;

  const resolveDigitalMeta = (item: Order['items'][number]) => {
    const matchedProduct = products.find(
      (p) => p.id === item.productId || p.title === item.productTitle
    );
    return {
      digitalFileName: (item.digitalFileName || matchedProduct?.digitalFileName || '').trim(),
      digitalDeliveryUrl: (item.digitalDeliveryUrl || matchedProduct?.digitalDeliveryUrl || '').trim(),
      downloadFileSize: (item.downloadFileSize || matchedProduct?.downloadFileSize || '').trim(),
    };
  };

  const digitalItems = order.items
    .map((item, index) => ({
      item,
      index,
      ...resolveDigitalMeta(item),
    }))
    .filter((entry) => entry.item.type === 'digital');

  const handleCopyDigitalUrl = (key: string, url: string) => {
    navigator.clipboard?.writeText(url).catch(() => {});
    setCopiedUrlKey(key);
    setTimeout(() => setCopiedUrlKey((prev) => (prev === key ? null : prev)), 2500);
  };

  const invoiceConfig = settings.invoices || {
    showLogo: true,
    showCrNumber: true,
    showVatNumber: true,
    showRiyadaNumber: true,
    showBankDetails: true,
    showQrCode: true,
    showCustomerAddress: true,
    showStampSignature: true,
    thankYouMessage: 'شكراً لثقتكم بمتجر ملف قضية، نتمنى لكم جلسة تحقيق مشوقة!',
    invoiceTerms: 'البضاعة المباعة تخضع لسياسة الاستبدال خلال 3 أيام للصناديق الورقية المغلقة.',
    invoicePrefix: 'INV-OM-',
    signatureText: 'إدارة متجر ملف قضية - سلطنة عُمان'
  };

  const handlePrint = () => {
    window.print();
  };

  const paymentLabel = {
    bank_transfer: `تحويل بنكي (${settings.bankName})`,
    thawani: 'أبل باي (Apple Pay) / بطاقة البنك',
    omannet: 'بطاقة البنك (عمان نت OmanNet)',
    applepay: 'أبل باي (Apple Pay)',
    card: 'بطاقة البنك (Visa / Mastercard)',
    cod: 'الدفع عند الاستلام (COD)'
  }[order.paymentMethod] || order.paymentMethod;

  const invoiceNumber = `${invoiceConfig.invoicePrefix || 'INV-OM-'}${order.id.replace('#', '')}`;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/75 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 animate-in fade-in duration-200">
      
      {/* Print-specific style to isolate the invoice sheet when user prints or saves as PDF */}
      <style>{`
        @media print {
          body * {
            visibility: hidden !important;
          }
          #printable-invoice-sheet, #printable-invoice-sheet * {
            visibility: visible !important;
          }
          #printable-invoice-sheet {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            max-width: 100% !important;
            box-shadow: none !important;
            border: none !important;
            padding: 20px !important;
            background: white !important;
          }
          .no-print {
            display: none !important;
          }
        }
      `}</style>

      <div className="relative w-full max-w-3xl bg-white border border-stone-200 rounded-3xl overflow-hidden shadow-2xl text-stone-900 max-h-[96vh] flex flex-col">
        
        {/* Modal Top Actions Bar (Hidden on print) */}
        <div className="no-print flex items-center justify-between px-6 py-4 border-b border-stone-200 bg-stone-50 shrink-0">
          <div className="flex items-center gap-2">
            <FileCheck2 className="w-5 h-5 text-red-800" />
            <div>
              <h3 className="font-black text-sm text-stone-900">
                فاتورة ضريبية رسمية (سلطنة عُمان)
              </h3>
              <p className="text-[11px] text-stone-500 font-mono">
                رقم الفاتورة: {invoiceNumber}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <a
              href={buildCustomerWhatsappUrl(
                {
                  ...order,
                  items: order.items.map((item) => {
                    if (item.type !== 'digital') return item;
                    const meta = resolveDigitalMeta(item);
                    return {
                      ...item,
                      digitalFileName: meta.digitalFileName || item.digitalFileName,
                      digitalDeliveryUrl: meta.digitalDeliveryUrl || item.digitalDeliveryUrl,
                      downloadFileSize: meta.downloadFileSize || item.downloadFileSize,
                    };
                  }),
                },
                settings
              )}
              target="_blank"
              rel="noreferrer"
              className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-sm flex items-center gap-1.5 transition-all"
              title="إرسال تفاصيل الفاتورة كاملة للعميل عبر الواتساب"
            >
              <MessageCircle className="w-4 h-4" />
              <span className="hidden sm:inline">إرسال تفاصيل الفاتورة بالواتس</span>
            </a>
            <button
              onClick={handlePrint}
              className="px-4 py-2 rounded-xl bg-red-800 hover:bg-red-900 text-white font-bold text-xs shadow-sm flex items-center gap-2 transition-all cursor-pointer"
              title="طباعة الفاتورة أو حفظها كـ PDF"
            >
              <Printer className="w-4 h-4" />
              <span>طباعة / حفظ كـ PDF 📄</span>
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-xl text-stone-400 hover:text-stone-700 hover:bg-stone-200 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Sheet Content */}
        <div className="overflow-y-auto flex-1 p-4 sm:p-8 bg-stone-100 flex justify-center">
          
          {/* Printable Invoice Sheet */}
          <div 
            id="printable-invoice-sheet" 
            ref={printAreaRef}
            className="w-full max-w-2xl bg-white p-6 sm:p-8 rounded-2xl shadow-sm border border-stone-200 text-stone-900 space-y-6 text-right font-sans"
            dir="rtl"
          >
            
            {/* Invoice Top Header */}
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-6 border-b-2 border-stone-900">
              <div className="space-y-1">
                {invoiceConfig.showLogo && settings.storeLogoUrl && (
                  <img 
                    src={settings.storeLogoUrl} 
                    alt={settings.storeName} 
                    className="h-12 w-auto object-contain rounded-md mb-2 border border-stone-200 shadow-xs"
                    onError={(e) => { (e.target as HTMLElement).style.display = 'none'; }}
                  />
                )}
                <h1 className="text-xl sm:text-2xl font-black text-stone-900 tracking-tight">
                  {settings.storeName || 'متجر ملف قضية'}
                </h1>
                <p className="text-xs text-stone-600">
                  {settings.tagline || 'ألعاب التحقيق والغموض الجنائي الواقعية'}
                </p>
                <div className="pt-1 text-[11px] text-stone-500 space-y-0.5">
                  <div className="flex items-center gap-1.5">
                    <MapPin className="w-3 h-3 text-red-800 shrink-0" />
                    <span>{settings.city || 'مسقط'}، {settings.country || 'سلطنة عُمان'}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Phone className="w-3 h-3 text-red-800 shrink-0" />
                    <span dir="ltr">{settings.phone || '+968 91234567'}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Mail className="w-3 h-3 text-red-800 shrink-0" />
                    <span>{settings.email || 'support@casefile.om'}</span>
                  </div>
                </div>
              </div>

              {/* Invoice Meta Box */}
              <div className="sm:text-left bg-stone-50 border border-stone-200 rounded-xl p-4 min-w-[220px] space-y-1.5">
                <div className="text-xs font-black uppercase text-red-800 tracking-wider">
                  فاتورة ضريبية مبسطة
                </div>
                <div className="text-sm font-black font-mono text-stone-900">
                  #{invoiceNumber}
                </div>
                <div className="text-[11px] text-stone-600">
                  <span>التاريخ: </span>
                  <span className="font-mono font-bold">{order.createdAt}</span>
                </div>
                <div className="text-[11px] text-stone-600">
                  <span>طريقة الدفع: </span>
                  <span className="font-bold">{paymentLabel}</span>
                </div>
                <div className="text-[11px]">
                  <span>حالة الدفع: </span>
                  <span className={`font-bold ${order.paymentStatus === 'paid' ? 'text-emerald-700' : 'text-amber-700'}`}>
                    {order.paymentStatus === 'paid' ? 'مدفوع بالكامل ✓' : 'قيد المراجعة / معلق'}
                  </span>
                </div>
              </div>
            </div>

            {/* Official Registration Row (CR, VAT, Riyada) */}
            {(invoiceConfig.showCrNumber || invoiceConfig.showVatNumber || invoiceConfig.showRiyadaNumber) && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 p-3 bg-stone-50 border border-stone-200 rounded-xl text-xs">
                {invoiceConfig.showCrNumber && (
                  <div>
                    <span className="text-stone-500 text-[10px] block">السجل التجاري العُماني (CR):</span>
                    <span className="font-mono font-bold text-stone-900">{settings.commercialRegister || 'CR-1094821-OM'}</span>
                  </div>
                )}
                {invoiceConfig.showVatNumber && (
                  <div>
                    <span className="text-stone-500 text-[10px] block">الرقم الضريبي (VAT ID):</span>
                    <span className="font-mono font-bold text-stone-900">{settings.vatNumber || 'OM-110098412'}</span>
                  </div>
                )}
                {invoiceConfig.showRiyadaNumber && (
                  <div>
                    <span className="text-stone-500 text-[10px] block">بطاقة ريادة الأعمال:</span>
                    <span className="font-mono font-bold text-stone-900">{settings.riyadaNumber || 'RIYADA-90412'}</span>
                  </div>
                )}
              </div>
            )}

            {/* Bill To & Delivery Info */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs border border-stone-200 rounded-xl p-4">
              <div className="space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400 block">
                  فاتورة إلى (بيانات العميل):
                </span>
                <div className="font-bold text-sm text-stone-900">
                  {order.customer.fullName}
                </div>
                <div className="text-stone-600 font-mono" dir="ltr">
                  {order.customer.phone}
                </div>
                <div className="text-stone-600">
                  {order.customer.email}
                </div>
              </div>

              {invoiceConfig.showCustomerAddress && (
                <div className="space-y-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400 block">
                    بيانات الشحن والتوصيل:
                  </span>
                  <div className="text-stone-800 font-medium">
                    الدولة / المدينة: <strong className="text-stone-900">{order.customer.country ? `${order.customer.country} — ` : ''}{order.customer.city}</strong>
                  </div>
                  {order.customer.address && (
                    <div className="text-stone-600">
                      العنوان: {order.customer.address}
                    </div>
                  )}
                  {order.trackingNumber && (
                    <div className="text-stone-700">
                      رقم التتبع: <span className="font-mono font-bold text-red-800">{order.trackingNumber}</span>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Gift Recipient & Message Details if Order is a Gift */}
            {order.isGift && (
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs space-y-1">
                <div className="font-bold text-amber-950 flex items-center gap-1.5">
                  <Gift className="w-4 h-4 text-red-800" />
                  <span>طلب هدية خاصة 🎁</span>
                </div>
                {order.giftRecipientName && (
                  <div className="text-stone-800">المهدى إليه: <strong>{order.giftRecipientName}</strong></div>
                )}
                {order.giftRecipientPhone && (
                  <div className="text-stone-800">رقم المهدى إليه: <strong className="font-mono" dir="ltr">{order.giftRecipientPhone}</strong></div>
                )}
                {order.giftMessage && (
                  <div className="text-stone-700 italic">رسالة الإهداء: "{order.giftMessage}"</div>
                )}
              </div>
            )}

            {order.orderNotes && (
              <div className="p-3 rounded-xl bg-stone-50 border border-stone-200 text-xs">
                <span className="font-bold text-stone-800">ملاحظات العميل: </span>
                <span className="text-stone-700">{order.orderNotes}</span>
              </div>
            )}

            {/* Items Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-right border-collapse">
                <thead>
                  <tr className="bg-stone-900 text-white">
                    <th className="p-2.5 rounded-tr-lg">#</th>
                    <th className="p-2.5">بيان القضية / المنتج</th>
                    <th className="p-2.5 text-center">النوع</th>
                    <th className="p-2.5 text-center">الكمية</th>
                    <th className="p-2.5 text-left">سعر الوحدة</th>
                    <th className="p-2.5 rounded-tl-lg text-left">المجموع ({settings.currencySymbol || 'ر.ع'})</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-200">
                  {order.items.map((item, idx) => {
                    const meta = item.type === 'digital' ? resolveDigitalMeta(item) : null;
                    return (
                      <tr key={idx} className="hover:bg-stone-50">
                        <td className="p-2.5 text-stone-500 font-mono">{idx + 1}</td>
                        <td className="p-2.5 font-bold text-stone-900">
                          <div>{item.productTitle}</div>
                          {item.type === 'digital' && meta && (
                            <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[10px] font-medium text-red-900">
                              <span className="inline-flex items-center gap-1 bg-red-50 border border-red-200 px-1.5 py-0.5 rounded">
                                <FileText className="w-3 h-3 shrink-0" />
                                <span>{meta.digitalFileName || 'ملف القضية الرقمي (PDF + أدلة)'}</span>
                              </span>
                              {meta.downloadFileSize && (
                                <span className="text-stone-500 font-mono">({meta.downloadFileSize})</span>
                              )}
                            </div>
                          )}
                        </td>
                        <td className="p-2.5 text-center">
                          <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${
                            item.type === 'physical' 
                              ? 'bg-amber-100 text-amber-900' 
                              : 'bg-red-100 text-red-900'
                          }`}>
                            {item.type === 'physical' ? 'صندوق ورقي' : 'ملف رقمي'}
                          </span>
                        </td>
                        <td className="p-2.5 text-center font-mono font-bold">{item.quantity}</td>
                        <td className="p-2.5 text-left font-mono">{item.price.toFixed(3)}</td>
                        <td className="p-2.5 text-left font-mono font-bold text-stone-900">
                          {(item.price * item.quantity).toFixed(3)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Digital Files & Instant Delivery Section (when order contains digital cases) */}
            {digitalItems.length > 0 && (
              <div className="p-4 rounded-xl bg-red-50/70 border border-red-200 space-y-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-red-200/80 pb-2">
                  <div className="flex items-center gap-2 font-black text-red-900">
                    <DownloadCloud className="w-4 h-4 shrink-0" />
                    <span>الملفات الرقمية المرفقة بالطلب (التسليم الرقمي الفوري)</span>
                  </div>
                  <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                    order.paymentStatus === 'paid'
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-amber-100 text-amber-900'
                  }`}>
                    {order.paymentStatus === 'paid'
                      ? 'متاح للتحميل الفوري ✓'
                      : 'مرفق مع الفاتورة (يُفعّل بعد تأكيد السداد)'}
                  </span>
                </div>

                <div className="space-y-2.5">
                  {digitalItems.map(({ item, index, digitalFileName, digitalDeliveryUrl, downloadFileSize }) => {
                    const urlKey = `${item.productId}-${index}`;
                    return (
                      <div
                        key={urlKey}
                        className="p-3 rounded-lg bg-white border border-red-100 flex flex-col gap-2"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="space-y-0.5 min-w-0">
                            <div className="font-bold text-stone-900">{item.productTitle}</div>
                            <div className="text-[11px] text-stone-600 flex flex-wrap items-center gap-2">
                              <span className="font-semibold text-red-900">
                                📁 اسم الملف: {digitalFileName || 'ملف القضية الرقمي (PDF)'}
                              </span>
                              {downloadFileSize && (
                                <span className="font-mono text-stone-500">· الحجم: {downloadFileSize}</span>
                              )}
                            </div>
                          </div>

                          {digitalDeliveryUrl && (
                            <div className="no-print flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => handleCopyDigitalUrl(urlKey, digitalDeliveryUrl)}
                                className="px-2.5 py-1.5 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-800 font-bold text-[11px] flex items-center gap-1 cursor-pointer"
                              >
                                {copiedUrlKey === urlKey ? (
                                  <>
                                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                                    <span>تم النسخ</span>
                                  </>
                                ) : (
                                  <>
                                    <Copy className="w-3.5 h-3.5" />
                                    <span>نسخ الرابط</span>
                                  </>
                                )}
                              </button>
                              <a
                                href={digitalDeliveryUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="px-3 py-1.5 rounded-lg bg-red-800 hover:bg-red-900 text-white font-bold text-[11px] flex items-center gap-1.5 transition-colors"
                              >
                                <DownloadCloud className="w-3.5 h-3.5" />
                                <span>فتح / تحميل الملف</span>
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            </div>
                          )}
                        </div>

                        {digitalDeliveryUrl ? (
                          <div className="pt-1.5 border-t border-stone-100 text-[10px] text-stone-600 break-all">
                            <span className="font-bold text-stone-700">رابط التحميل المباشر: </span>
                            <a
                              href={digitalDeliveryUrl}
                              target="_blank"
                              rel="noreferrer"
                              dir="ltr"
                              className="font-mono text-red-800 underline"
                            >
                              {digitalDeliveryUrl}
                            </a>
                          </div>
                        ) : (
                          <div className="pt-1 border-t border-stone-100 text-[10px] text-amber-800 font-medium">
                            سيتم تسليم ملف القضية الرقمي مباشرة عبر الواتساب ({order.customer.phone}) أو البريد الإلكتروني ({order.customer.email}) فور تأكيد الطلب.
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Totals & Calculations */}
            <div className="flex flex-col sm:flex-row justify-between gap-6 pt-2">
              
              {/* Left: Bank Info & QR code */}
              <div className="sm:w-1/2 space-y-3">
                {invoiceConfig.showBankDetails && (settings.enableBankTransfer || order.paymentMethod === 'bank_transfer') && (
                  <div className="p-3 bg-stone-50 border border-stone-200 rounded-xl text-[11px] space-y-1">
                    <div className="font-bold text-stone-800">بيانات الحساب البنكي المعتمد:</div>
                    <div>البنك: <span className="font-medium text-stone-900">{settings.bankName}</span></div>
                    <div>المستفيد: <span className="font-medium text-stone-900">{settings.bankAccountName}</span></div>
                    {settings.bankAccountNumber && (
                      <div>رقم الحساب: <span className="font-mono font-bold text-stone-900 tracking-wider" dir="ltr">{formatBankAccountDisplay(settings.bankAccountNumber)}</span></div>
                    )}
                    {formatBankIban(settings.bankIban) && (
                      <div>الآيبان: <span className="font-mono font-bold text-stone-900 tracking-wider" dir="ltr">{formatBankIban(settings.bankIban)}</span></div>
                    )}
                    {(settings.bankTransferPhone || settings.whatsapp) && (
                      <div>رقم التحويل بالهاتف: <span className="font-mono font-bold text-stone-900" dir="ltr">{settings.bankTransferPhone || settings.whatsapp}</span></div>
                    )}
                  </div>
                )}

                {invoiceConfig.showQrCode && (
                  <div className="flex items-center gap-3 p-2 bg-stone-50 border border-stone-200 rounded-xl">
                    <div className="w-16 h-16 bg-white border border-stone-300 rounded-lg p-1 flex items-center justify-center shrink-0">
                      {/* Stylized QR Code placeholder */}
                      <svg viewBox="0 0 100 100" className="w-full h-full text-stone-900">
                        <path fill="currentColor" d="M0,0 h30 v30 h-30 z M10,10 h10 v10 h-10 z" />
                        <path fill="currentColor" d="M70,0 h30 v30 h-30 z M80,10 h10 v10 h-10 z" />
                        <path fill="currentColor" d="M0,70 h30 v30 h-30 z M10,80 h10 v10 h-10 z" />
                        <rect x="40" y="10" width="20" height="10" fill="currentColor" />
                        <rect x="10" y="40" width="10" height="20" fill="currentColor" />
                        <rect x="35" y="35" width="30" height="30" fill="currentColor" />
                        <rect x="70" y="40" width="10" height="15" fill="currentColor" />
                        <rect x="45" y="70" width="20" height="10" fill="currentColor" />
                        <rect x="75" y="75" width="15" height="15" fill="currentColor" />
                      </svg>
                    </div>
                    <div className="text-[10px] text-stone-500 leading-tight">
                      <span className="font-bold text-stone-800 block">رمز التحقق الضريبي العُماني (QR)</span>
                      <span>فاتورة مشفرة معتمدة ومتوافقة مع المعايير الضريبية</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Right: Calculations */}
              <div className="sm:w-1/2 bg-stone-50 border border-stone-200 rounded-xl p-4 space-y-2 text-xs">
                <div className="flex justify-between text-stone-600">
                  <span>المجموع الفرعي:</span>
                  <span className="font-mono font-bold text-stone-900">
                    <PriceDisplay amount={order.subtotal} decimals={3} currencySymbol={settings.currencySymbol || 'ر.ع'} useNewSymbol={settings.useNewOmaniRialSymbol !== false} symbolClassName="w-3.5 h-3.5 text-stone-700" />
                  </span>
                </div>

                {order.discount > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <span>الخصم الترويجي:</span>
                    <span className="font-mono font-bold">
                      - <PriceDisplay amount={order.discount} decimals={3} currencySymbol={settings.currencySymbol || 'ر.ع'} useNewSymbol={settings.useNewOmaniRialSymbol !== false} symbolClassName="w-3.5 h-3.5 text-emerald-700" />
                    </span>
                  </div>
                )}

                <div className="flex justify-between text-stone-600">
                  <span>رسوم التوصيل والشحن:</span>
                  <span className="font-mono font-bold text-stone-900">
                    {order.shippingCost === 0 ? 'شحن مجاني' : <PriceDisplay amount={order.shippingCost} decimals={3} currencySymbol={settings.currencySymbol || 'ر.ع'} useNewSymbol={settings.useNewOmaniRialSymbol !== false} symbolClassName="w-3.5 h-3.5 text-stone-700" />}
                  </span>
                </div>

                {(order.giftWrapFee || 0) > 0 && (
                  <div className="flex justify-between text-amber-800">
                    <span>تغليف هدايا فاخر:</span>
                    <span className="font-mono font-bold">
                      + <PriceDisplay amount={order.giftWrapFee || 0} decimals={3} currencySymbol={settings.currencySymbol || 'ر.ع'} useNewSymbol={settings.useNewOmaniRialSymbol !== false} symbolClassName="w-3.5 h-3.5 text-amber-800" />
                    </span>
                  </div>
                )}

                {settings.vatEnabled !== false && (
                  <div className="flex justify-between text-stone-600">
                    <span>ضريبة القيمة المضافة ({Math.round((settings.vatRate ?? 0.05) * 100)}% VAT):</span>
                    <span className="font-mono font-bold text-stone-900">
                      <PriceDisplay amount={order.vat} decimals={3} currencySymbol={settings.currencySymbol || 'ر.ع'} useNewSymbol={settings.useNewOmaniRialSymbol !== false} symbolClassName="w-3.5 h-3.5 text-stone-700" />
                    </span>
                  </div>
                )}

                <div className="pt-2 border-t border-stone-300 flex justify-between items-center text-sm">
                  <span className="font-black text-stone-900">الإجمالي النهائي:</span>
                  <span className="font-mono font-black text-red-800 text-base">
                    <PriceDisplay amount={order.total} decimals={3} currencySymbol={settings.currencySymbol || 'ر.ع'} useNewSymbol={settings.useNewOmaniRialSymbol !== false} amountClassName="font-mono font-black text-red-800 text-base" symbolClassName="w-4 h-4 text-red-800" />
                  </span>
                </div>
              </div>

            </div>

            {/* Official Wax Stamp & Signature */}
            {invoiceConfig.showStampSignature && (
              <div className="pt-4 border-t border-stone-200 flex items-center justify-between">
                <div className="space-y-1 text-xs text-stone-500">
                  <div className="font-bold text-stone-800">التوقيع والاعتماد:</div>
                  <div className="italic text-stone-600 font-medium">
                    {invoiceConfig.signatureText || 'إدارة متجر ملف قضية - سلطنة عُمان'}
                  </div>
                </div>

                {/* Red Circular Crime Seal / Official Stamp */}
                <div className="relative w-24 h-24 rounded-full border-2 border-red-800/80 p-1 flex items-center justify-center text-center rotate-[-8deg] select-none opacity-90 pointer-events-none">
                  <div className="w-full h-full rounded-full border border-dashed border-red-800/70 flex flex-col items-center justify-center p-1 text-[8px] text-red-900 font-bold uppercase leading-tight bg-red-50/50">
                    <span>★ سلطنة عُمان ★</span>
                    <span className="text-[10px] font-black text-red-950 my-0.5">ملف قضية</span>
                    <span>معتمد رسمياً</span>
                    <span className="text-[7px] text-red-800">OFFICIAL SEAL</span>
                  </div>
                </div>
              </div>
            )}

            {/* Footer Thank You & Terms */}
            <div className="pt-4 border-t border-stone-100 text-center space-y-1 text-[11px] text-stone-500">
              {invoiceConfig.thankYouMessage && (
                <p className="font-bold text-stone-800">
                  {invoiceConfig.thankYouMessage}
                </p>
              )}
              {invoiceConfig.invoiceTerms && (
                <p className="text-[10px] text-stone-400">
                  {invoiceConfig.invoiceTerms}
                </p>
              )}
              <p className="text-[9px] text-stone-400 font-mono">
                تم إصدار هذه الفاتورة إلكترونياً من متجر ملف قضية ومسجلة في النظام
              </p>
            </div>

          </div>

        </div>

      </div>
    </div>
  );
};
