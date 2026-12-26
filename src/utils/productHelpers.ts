import { CaseProduct, Order, StoreSettings } from '../types/store';

export interface EffectivePriceInfo {
  currentPrice: number;
  originalPrice?: number;
  hasActiveDiscount: boolean;
  isExpired?: boolean;
  discountLabel?: string;
}

export function isProductDiscountExpired(product: CaseProduct): boolean {
  if (!product.discountEnabled || !product.discountEndDate) return false;
  const today = new Date().toISOString().split('T')[0];
  return today > product.discountEndDate;
}

export function getEffectiveProductPrice(product: CaseProduct): EffectivePriceInfo {
  const basePrice = Math.max(0, Number(product.price) || 0);

  if (!product.discountEnabled || !product.discountValue || product.discountValue <= 0) {
    return {
      currentPrice: basePrice,
      originalPrice: product.originalPrice && product.originalPrice > basePrice ? product.originalPrice : undefined,
      hasActiveDiscount: Boolean(product.originalPrice && product.originalPrice > basePrice),
      isExpired: false,
    };
  }

  const today = new Date().toISOString().split('T')[0];
  if (product.discountStartDate && today < product.discountStartDate) {
    return {
      currentPrice: basePrice,
      originalPrice: undefined,
      hasActiveDiscount: false,
      isExpired: false,
    };
  }
  if (product.discountEndDate && today > product.discountEndDate) {
    return {
      currentPrice: basePrice,
      originalPrice: undefined,
      hasActiveDiscount: false,
      isExpired: true,
    };
  }

  let discounted = basePrice;
  let label = '';
  if (product.discountType === 'fixed') {
    discounted = Math.max(0, basePrice - product.discountValue);
    label = `خصم ${product.discountValue.toFixed(1)} ر.ع`;
  } else {
    const pct = Math.min(99, Math.max(0, product.discountValue));
    discounted = Math.max(0, basePrice * (1 - pct / 100));
    label = `خصم ${pct}%`;
  }

  return {
    currentPrice: Number(discounted.toFixed(3)),
    originalPrice: discounted < basePrice ? basePrice : undefined,
    hasActiveDiscount: discounted < basePrice,
    isExpired: false,
    discountLabel: label,
  };
}

export function formatPlayersLabel(raw?: string): string {
  const text = String(raw || '').trim();
  if (!text) return '1 - 4 لاعبين';
  return text
    .replace(/المحققين/g, 'اللاعبين')
    .replace(/محققين/g, 'لاعبين')
    .replace(/المحققون/g, 'اللاعبون')
    .replace(/محققون/g, 'لاعبون')
    .replace(/محقق/g, 'لاعب');
}

export function getProductBadgeMeta(product: CaseProduct): { label: string; className: string } | null {
  const badge = product.productBadge;
  if (badge === 'none') {
    return null;
  }
  if (badge === 'sale') {
    return { label: 'تخفيض', className: 'bg-rose-700 text-white' };
  }
  if (badge === 'new') {
    return { label: 'جديد ✨', className: 'bg-emerald-700 text-white' };
  }
  if (badge === 'featured') {
    return { label: 'مميز ⭐', className: 'bg-amber-600 text-white' };
  }
  if (badge === 'hot') {
    return { label: 'عرض ساخن 🔥', className: 'bg-red-700 text-white' };
  }
  if (badge === 'limited') {
    return { label: 'إصدار محدود', className: 'bg-purple-800 text-white' };
  }
  if (badge === 'exclusive') {
    return { label: 'حصري', className: 'bg-stone-900 text-white' };
  }
  if (badge === 'custom') {
    const label = (product.customBadgeLabel || '').trim();
    if (!label) return null;
    return { label, className: 'bg-indigo-700 text-white' };
  }
  if (badge === 'bestseller' || (!badge && product.isBestSeller)) {
    return { label: 'الأكثر مبيعاً', className: 'bg-red-900 text-white' };
  }
  return null;
}

export const CLOUD_HOST_ORIGIN = 'https://ais-pre-nnytjrurahey77eokcbqn4-208376106644.europe-west1.run.app';
export const PUBLIC_CASEFILE_URL = `${CLOUD_HOST_ORIGIN}/casefileom`;
export const PUBLIC_STORE_ORIGIN = 'https://casefileom.com';
export const DEFAULT_SHORT_STORE_URL = PUBLIC_CASEFILE_URL;

export function getDirectCasefileUrl(): string {
  if (typeof window !== 'undefined') {
    const origin = window.location.origin;
    if (
      origin &&
      !origin.includes('localhost') &&
      !origin.includes('127.0.0.1') &&
      !origin.includes('ais-dev-')
    ) {
      return `${origin}/casefileom`;
    }
  }
  return PUBLIC_CASEFILE_URL;
}

export function getShortStoreUrl(shortStoreUrl?: string): string {
  const raw = (shortStoreUrl || '').trim();
  if (
    raw &&
    raw !== 'https://is.gd/CCW6SP' &&
    raw !== 'https://tinyurl.com/25r7sey9' &&
    raw !== 'https://is.gd/casefile' &&
    raw !== 'https://tinyurl.com/casefileom' &&
    (raw.startsWith('https://') || raw.startsWith('http://'))
  ) {
    return raw;
  }
  return getDirectCasefileUrl();
}

export function playOrderChime(): void {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.frequency.setValueAtTime(587.33, now);
    gain1.gain.setValueAtTime(0.18, now);
    gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    osc1.connect(gain1);
    gain1.connect(ctx.destination);
    osc1.start(now);
    osc1.stop(now + 0.3);

    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    osc2.frequency.setValueAtTime(880, now + 0.12);
    gain2.gain.setValueAtTime(0.22, now + 0.12);
    gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
    osc2.connect(gain2);
    gain2.connect(ctx.destination);
    osc2.start(now + 0.12);
    osc2.stop(now + 0.5);
  } catch {
    // Audio chime not supported or muted
  }
}

export function getCustomerStoreOrigin(customDomain?: string): string {
  const raw = (customDomain || '').trim();
  if (!raw) return PUBLIC_STORE_ORIGIN;
  const normalized = raw.replace(/^https?:\/\//i, '').replace(/\/+$/, '');
  return normalized ? `https://${normalized}` : PUBLIC_STORE_ORIGIN;
}

export function buildInvoiceLink(orderId: string, customDomain?: string): string {
  const clean = encodeURIComponent(orderId.replace('#', '').trim());
  return `${getCustomerStoreOrigin(customDomain)}/?invoice=${clean}`;
}

export function normalizeOmanWhatsappPhone(rawPhone?: string): string {
  const digits = String(rawPhone || '').replace(/[^0-9]/g, '');
  if (!digits) return '';
  if (digits.startsWith('00')) return digits.slice(2);
  if (digits.length === 8 && (digits.startsWith('9') || digits.startsWith('7'))) {
    return `968${digits}`;
  }
  return digits;
}

const ARABIC_TO_WESTERN_DIGITS: Record<string, string> = {
  '٠': '0', '١': '1', '٢': '2', '٣': '3', '٤': '4',
  '٥': '5', '٦': '6', '٧': '7', '٨': '8', '٩': '9',
  '۰': '0', '۱': '1', '۲': '2', '۳': '3', '۴': '4',
  '۵': '5', '۶': '6', '۷': '7', '۸': '8', '۹': '9',
};

export function normalizeBankAccountDigits(raw?: string): string {
  const converted = String(raw || '').replace(/[٠-٩۰-۹]/g, (ch) => ARABIC_TO_WESTERN_DIGITS[ch] ?? ch);
  return converted.replace(/\D/g, '').slice(0, 16);
}

export function formatBankAccountNumberInput(raw?: string): string {
  const digits = normalizeBankAccountDigits(raw);
  if (!digits) return '';
  return digits.replace(/(.{4})/g, '$1 ').trim();
}

export function formatBankAccountDisplay(raw?: string): string {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return '';
  const digits = normalizeBankAccountDigits(trimmed);
  if (digits.length === 16) {
    return digits.replace(/(.{4})/g, '$1 ').trim();
  }
  return trimmed;
}

export function formatBankIban(raw?: string): string {
  const converted = String(raw || '').replace(/[٠-٩۰-۹]/g, (ch) => ARABIC_TO_WESTERN_DIGITS[ch] ?? ch);
  return converted.replace(/\s+/g, '').toUpperCase().trim();
}

export function formatPaymentMethodAr(
  method: Order['paymentMethod'],
  settings?: Partial<StoreSettings>
): string {
  switch (method) {
    case 'applepay':
      return 'أبل باي (Apple Pay)';
    case 'card':
      return 'فيزا / بطاقة البنك';
    case 'bank_transfer':
      return `تحويل بنكي (${settings?.bankName || 'بنك مسقط'})`;
    case 'cod':
      return 'الدفع عند الاستلام';
    case 'omannet':
      return 'بطاقة البنك (عمان نت)';
    case 'thawani':
    default:
      return 'الدفع الإلكتروني (ثواني)';
  }
}

export function buildWhatsappInvoiceMessage(order: Order, settings: StoreSettings): string {
  const storeName = settings.storeName || 'ملف قضية';
  const currency = settings.currencySymbol || 'ر.ع';
  const paymentLabel = formatPaymentMethodAr(order.paymentMethod, settings);
  const paymentStatusLabel =
    order.paymentStatus === 'paid'
      ? 'مدفوع بالكامل ✓'
      : order.paymentMethod === 'cod'
      ? 'الدفع عند الاستلام'
      : 'بانتظار تأكيد الدفع';

  const itemsLines = order.items
    .map((item, idx) => {
      const baseLine = `${idx + 1}. ${item.productTitle} × ${item.quantity} — ${(item.price * item.quantity).toFixed(3)} ${currency}`;
      if (item.type === 'digital') {
        const fileNote = item.digitalFileName ? ` (📁 ${item.digitalFileName})` : ' (ملف رقمي)';
        const linkNote = item.digitalDeliveryUrl ? `\n   ⬇️ رابط تحميل الملف: ${item.digitalDeliveryUrl}` : '';
        return `${baseLine}${fileNote}${linkNote}`;
      }
      return baseLine;
    })
    .join('\n');

  const lines: string[] = [
    `مرحباً ${order.customer.fullName}،`,
    `شكراً لطلبك من متجر *${storeName}* 🔍`,
    ``,
    `🧾 *تفاصيل الفاتورة والطلب:*`,
    `• الرقم المرجعي للطلب: #${order.id}`,
    `• التاريخ: ${order.createdAt}`,
    `• وسيلة الدفع: ${paymentLabel}${order.bankReferenceNumber ? ` (${order.bankReferenceNumber})` : ''}`,
    `• حالة الدفع: ${paymentStatusLabel}`,
    ``,
    `📦 *المنتجات المطلوبة:*`,
    itemsLines,
    ``,
    `• المجموع الفرعي: ${order.subtotal.toFixed(3)} ${currency}`,
  ];

  if (order.discount > 0) {
    lines.push(`• الخصم: -${order.discount.toFixed(3)} ${currency}`);
  }
  lines.push(
    `• الشحن والتوصيل: ${order.shippingCost > 0 ? `${order.shippingCost.toFixed(3)} ${currency}` : 'مجاني'}`
  );
  if (order.giftWrapFee && order.giftWrapFee > 0) {
    lines.push(`• تغليف الهدية: ${order.giftWrapFee.toFixed(3)} ${currency}`);
  }
  lines.push(`💰 *الإجمالي النهائي: ${order.total.toFixed(3)} ${currency}*`);

  if (order.trackingNumber) {
    lines.push(`🚚 *رقم التتبع (${order.customer.shippingCompany || 'الشحن'}):* ${order.trackingNumber}`);
  }
  if (order.isGift && order.giftRecipientName) {
    lines.push(`🎁 *إهداء إلى:* ${order.giftRecipientName}`);
  }
  if (order.isGift && order.giftRecipientPhone) {
    lines.push(`📱 *رقم المهدى إليه:* ${order.giftRecipientPhone}`);
  }
  if (order.orderNotes) {
    lines.push(`📝 *ملاحظاتك:* ${order.orderNotes}`);
  }

  lines.push(``);
  lines.push(`📄 *رابط الفاتورة الرسمية وتتبع الطلب:*`);
  lines.push(buildInvoiceLink(order.id, settings.customDomain));

  return lines.join('\n');
}

export function buildCustomerWhatsappUrl(order: Order, settings: StoreSettings): string {
  const phone = normalizeOmanWhatsappPhone(order.customer.phone);
  const message = buildWhatsappInvoiceMessage(order, settings);
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}

