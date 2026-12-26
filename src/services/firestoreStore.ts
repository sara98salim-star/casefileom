import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  deleteDoc,
  writeBatch,
  serverTimestamp
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import {
  CaseProduct,
  Coupon,
  Expense,
  Order,
  OrderStatus,
  Review,
  StoreSettings
} from '../types/store';

export function stripNullishDeep<T>(val: T): T {
  if (Array.isArray(val)) {
    return val
      .filter((item) => item !== undefined && item !== null)
      .map((item) => stripNullishDeep(item)) as unknown as T;
  }
  if (val !== null && typeof val === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
      if (v !== undefined && v !== null) {
        out[k] = stripNullishDeep(v);
      }
    }
    return out as T;
  }
  return val;
}

function isPlainObject(val: unknown): val is Record<string, unknown> {
  return Boolean(val) && typeof val === 'object' && !Array.isArray(val);
}

function isPermissionDeniedError(error: unknown): boolean {
  const msg = (error instanceof Error ? error.message : String(error || '')).toLowerCase();
  const code =
    error && typeof error === 'object' && 'code' in error
      ? String((error as { code?: unknown }).code || '').toLowerCase()
      : '';
  return (
    code.includes('permission-denied') ||
    msg.includes('permission-denied') ||
    msg.includes('missing or insufficient permissions')
  );
}

async function runWithAdminTokenRetry<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (error) {
    if (isPermissionDeniedError(error) && auth.currentUser) {
      try {
        await auth.currentUser.getIdToken(true);
      } catch {
        // ignore token refresh error and surface original failure on retry
      }
      return await fn();
    }
    throw error;
  }
}

const ALLOWED_STORE_CONFIG_KEYS = new Set([
  'storeName', 'tagline', 'ownerName', 'email', 'phone', 'whatsapp',
  'city', 'country', 'currency', 'currencySymbol', 'currencyDecimals',
  'storeLogoUrl', 'storeBannerUrl', 'storeBannerSize', 'storeBio', 'commercialRegister',
  'riyadaNumber', 'vatNumber', 'vatRate', 'vatEnabled', 'vatIncludedInPrices',
  'freeShippingThreshold', 'standardShippingFee', 'themeColor', 'announcementText', 'showAnnouncement',
  'announcementScrolling', 'announcementMotion', 'subBannerEnabled', 'subBannerText', 'subBannerBgColor', 'subBannerTextColor',
  'storeLanguage', 'maintenancePin', 'emailOrderAlerts',
  'monthlySalesGoal', 'annualSalesGoal', 'monthlyOrdersGoal', 'annualOrdersGoal',
  'enableGiftOptions', 'giftWrapEnabled', 'giftWrapFee', 'giftMessageEnabled', 'giftSectionLabel',
  'enableBankTransfer', 'bankName', 'bankAccountName', 'bankAccountNumber', 'bankTransferPhone',
  'bankIban', 'bankBranch', 'bankTransferInstructions',
  'enableBank2', 'bank2Name', 'bank2AccountName', 'bank2AccountNumber', 'bank2Iban',
  'enableThawani', 'enableOmanNet', 'enableApplePay', 'enableCards',
  'enableCod', 'codFee',
  'storewideDiscountActive', 'storewideDiscountPercent', 'storewideDiscountLabel',
  'enableBogo', 'bogoType', 'bogoText', 'bogoMinQuantity',
  'enableLoyalty', 'pointsPerOmr', 'omrPer100Points', 'minPointsToRedeem', 'customerLoyaltyPoints',
  'primaryColor', 'primaryDark', 'accentColor', 'headerBgColor', 'footerBgColor',
  'badge1Title', 'badge1Subtitle', 'badge1Enabled',
  'badge2Title', 'badge2Subtitle', 'badge2Enabled',
  'badge3Title', 'badge3Subtitle', 'badge3Enabled',
  'badge4Title', 'badge4Subtitle', 'badge4Enabled',
  'roomTitle', 'roomSubtitle', 'roomDescription', 'roomBadge',
  'roomStatNumber', 'roomStatLabel', 'roomStatSub', 'roomCtaText', 'roomEnabled',
  'supportPhone', 'supportEmail', 'supportWhatsapp', 'supportHours',
  'supportAddress', 'supportResponseTime',
  'footerAboutText', 'footerCopyrightText', 'showFooterLegalBadge', 'showFooterSocial',
  'categories', 'faqs',
  'enableAsyad', 'enableDalilee', 'enableOtolocker',
  'asyadFee', 'dalileeFee', 'otolockerFee', 'deliveryDaysMuscat', 'deliveryDaysOther',
  'customShippingMethods', 'shippingZones',
  'heroBadgeText', 'heroTitle', 'heroSubtitle', 'heroCtaText',
  'instagramUrl', 'tiktokUrl', 'twitterUrl',
  'instagramBioTitle', 'instagramBioDesc', 'instagramHandle', 'instagramButtonText',
  'customDomain', 'shortStoreUrl', 'maintenanceMode', 'maintenanceMessage',
  'useNewOmaniRialSymbol', 'customBadges',
  'gccShippingEnabled', 'gccShippingFee', 'gccFreeShippingThreshold', 'gccCarrierName', 'gccDeliveryDays',
  'internationalShippingEnabled', 'internationalShippingFee', 'internationalCarrierName', 'internationalDeliveryDays',
  'footerPadding', 'showFooterBrandCol', 'showFooterQuickLinks', 'showFooterPoliciesCol',
  'showFooterContactCol', 'showFooterPaymentBar', 'footerCustomNote',
  'footerHelpTitle', 'showFooterShippingLink', 'footerShippingTitle', 'footerShippingText',
  'showFooterReturnPrivacyLink', 'footerReturnPrivacyTitle', 'footerReturnPrivacyText',
  'orderSuccessTitle', 'orderSuccessMessage',
  'activeThemeId', 'headingFont', 'bodyFont', 'businessType', 'tradeName', 'businessRegion',
  'stories', 'sallaApps', 'invoices', 'sections', 'notifications', 'welcomeOffer'
]);

function sanitizeNonNegativeNumber(val: unknown, fallback: number = 0): number {
  const num = Number(val);
  if (!Number.isFinite(num) || num < 0) return fallback;
  return num;
}

const OPTIONAL_STRING_LIMITS: Record<string, number> = {
  storeBannerUrl: 600000,
  customDomain: 200,
  shortStoreUrl: 200,
  tagline: 500,
  ownerName: 200,
  email: 160,
  phone: 60,
  whatsapp: 60,
  bankName: 200,
  bankAccountName: 200,
  bankAccountNumber: 64,
  bankTransferPhone: 60,
  bankIban: 64,
  bankBranch: 200,
  bankTransferInstructions: 1000,
  bank2Name: 200,
  bank2AccountName: 200,
  bank2AccountNumber: 64,
  bank2Iban: 64,
  announcementText: 1000,
  subBannerText: 800,
  subBannerBgColor: 32,
  subBannerTextColor: 32,
  maintenanceMessage: 1000,
  maintenancePin: 32,
  giftSectionLabel: 300,
  footerCustomNote: 600,
  footerHelpTitle: 120,
  footerShippingTitle: 160,
  footerShippingText: 1500,
  footerReturnPrivacyTitle: 160,
  footerReturnPrivacyText: 1500,
  orderSuccessTitle: 240,
  orderSuccessMessage: 1500,
  gccCarrierName: 200,
  gccDeliveryDays: 200,
  internationalCarrierName: 200,
  internationalDeliveryDays: 200,
  activeThemeId: 40,
  headingFont: 80,
  bodyFont: 80,
  businessType: 200,
  tradeName: 200,
  businessRegion: 160,
};

function getUtf8ByteLength(obj: unknown): number {
  const json = typeof obj === 'string' ? obj : JSON.stringify(obj);
  if (typeof TextEncoder !== 'undefined') {
    return new TextEncoder().encode(json).length;
  }
  return json.length * 2;
}

function truncateUtf8(raw: unknown, maxBytes: number): string {
  const str = String(raw ?? '');
  if (!str || maxBytes <= 0) return '';
  if (typeof TextEncoder === 'undefined') {
    return str.slice(0, maxBytes);
  }
  const encoder = new TextEncoder();
  if (encoder.encode(str).length <= maxBytes) {
    return str;
  }
  let usedBytes = 0;
  let result = '';
  for (const ch of str) {
    const chBytes = encoder.encode(ch).length;
    if (usedBytes + chBytes > maxBytes) break;
    result += ch;
    usedBytes += chBytes;
  }
  return result;
}

export function sanitizeCouponCode(raw: string): string {
  return String(raw || '')
    .trim()
    .toUpperCase()
    .replace(/[^a-zA-Z0-9_\-]/g, '')
    .slice(0, 40);
}

export function formatReadableFirestoreError(error: unknown, fallback = 'تعذر حفظ التغييرات في السحابة.'): string {
  const rawMessage = error instanceof Error ? error.message : String(error || '');
  let innerError = rawMessage;
  let path = '';
  let authInfo: { userId?: string | null; email?: string | null; emailVerified?: boolean | null } | undefined;
  try {
    const parsed = JSON.parse(rawMessage) as {
      error?: string;
      path?: string;
      authInfo?: { userId?: string | null; email?: string | null; emailVerified?: boolean | null };
    };
    if (parsed?.error) innerError = parsed.error;
    if (parsed?.path) path = parsed.path;
    if (parsed?.authInfo) authInfo = parsed.authInfo;
  } catch {
    // not JSON-wrapped
  }

  const lower = innerError.toLowerCase();
  if (
    rawMessage.includes('يتجاوز') ||
    rawMessage.includes('حجم') ||
    rawMessage.includes('كود الخصم') ||
    rawMessage.includes('نسبة الخصم')
  ) {
    return rawMessage;
  }
  if (lower.includes('maximum allowed size') || lower.includes('exceeds the maximum size') || lower.includes('resource-exhausted')) {
    return 'حجم الصور أو البيانات في الإعدادات تجاوز الحد الأقصى للسحابة (1 ميغابايت). يرجى تصغير صورة الشعار أو البنر ثم المحاولة مرة أخرى.';
  }
  if (lower.includes('permission-denied') || lower.includes('missing or insufficient permissions')) {
    if (authInfo && !authInfo.userId) {
      return 'انتهت جلسة تسجيل الدخول أو لم يتم تسجيل الدخول بحساب التاجر. يرجى تسجيل الدخول عبر جوجل بحساب sara98salim@gmail.com ثم إعادة الحفظ.';
    }
    if (authInfo?.email && authInfo.email.toLowerCase() !== 'sara98salim@gmail.com') {
      return `الحساب المسجل حالياً (${authInfo.email}) غير مصرح له بالتعديل. يرجى تسجيل الخروج والدخول بحساب التاجر المعتمد (sara98salim@gmail.com).`;
    }
    if (authInfo && authInfo.emailVerified === false) {
      return 'البريد الإلكتروني لحساب جوجل غير موثق. يرجى توثيق الحساب أو تسجيل الدخول بحساب التاجر المعتمد.';
    }
    if (path.startsWith('storeConfig')) {
      const diag = authInfo?.email
        ? ` (${authInfo.email} | موثق: ${authInfo.emailVerified ? 'نعم' : 'لا'})`
        : '';
      return `تم رفض الحفظ من السحابة بسبب صلاحيات التاجر أو وجود حقل/صورة غير صالحة${diag}. اضغطي على "تحديث جلسة الدخول" أو أعيدي تسجيل الدخول بحساب التاجر المعتمد (sara98salim@gmail.com).`;
    }
    return 'صلاحية التعديل مرفوضة. تأكدي من تسجيل الدخول بحساب التاجر المعتمد (sara98salim@gmail.com).';
  }
  if (lower.includes('offline') || lower.includes('network') || lower.includes('unavailable')) {
    return 'تعذر الاتصال بالسحابة حالياً. تأكدي من اتصال الإنترنت ثم أعيدي المحاولة.';
  }
  return innerError ? `${fallback} (${innerError})` : fallback;
}

function assertStoreConfigMatchesRules(payload: Record<string, unknown>): void {
  for (const reqKey of ['storeName', 'currency', 'storeLogoUrl']) {
    if (!(reqKey in payload) || typeof payload[reqKey] !== 'string') {
      throw new Error(`حقل إعدادات المتجر (${reqKey}) مفقود أو غير صالح.`);
    }
  }
  if ((payload.storeName as string).length === 0 || (payload.storeName as string).length > 200) {
    throw new Error('اسم المتجر يجب أن يكون بين 1 و 200 حرف.');
  }
  if ((payload.currency as string).length === 0 || (payload.currency as string).length > 32) {
    throw new Error('رمز العملة غير صالح.');
  }
  if ((payload.storeLogoUrl as string).length > 500000) {
    throw new Error('حجم صورة شعار المتجر كبير جداً (أكبر من 500 كيلوبايت).');
  }
  if ('storeBannerUrl' in payload && (typeof payload.storeBannerUrl !== 'string' || payload.storeBannerUrl.length > 600000)) {
    throw new Error('حجم صورة البنر الرئيسي كبير جداً (أكبر من 600 كيلوبايت).');
  }
  for (const key of Object.keys(payload)) {
    if (!ALLOWED_STORE_CONFIG_KEYS.has(key)) {
      throw new Error(`يوجد حقل غير معتمد في الإعدادات (${key}).`);
    }
  }
  if ('shippingZones' in payload) {
    const zones = payload.shippingZones;
    if (!Array.isArray(zones) || zones.length > 60) {
      throw new Error('قائمة مناطق التوصيل غير صالحة أو تتجاوز 60 منطقة.');
    }
    if (zones.length > 0) {
      const z0 = zones[0] as Record<string, unknown>;
      if (
        !isPlainObject(z0) ||
        typeof z0.countryName !== 'string' ||
        z0.countryName.length === 0 ||
        z0.countryName.length > 200 ||
        typeof z0.fee !== 'number' ||
        !Number.isFinite(z0.fee) ||
        z0.fee < 0 ||
        !Array.isArray(z0.governorates) ||
        z0.governorates.length > 50
      ) {
        throw new Error('بيانات منطقة التوصيل الأولى غير مكتملة (تأكدي من اسم الدولة والرسوم والمحافظات).');
      }
    }
  }
  if ('welcomeOffer' in payload) {
    const wo = payload.welcomeOffer;
    if (!isPlainObject(wo)) {
      throw new Error('بيانات بطاقة العرض الترحيبي غير صالحة.');
    }
    if (typeof wo.imageUrl === 'string' && wo.imageUrl.length > 350000) {
      throw new Error('حجم صورة بطاقة العرض الترحيبي كبير جداً (أكبر من 350 كيلوبايت).');
    }
  }
}

function serializeStoreConfig(settings: StoreSettings): Record<string, unknown> {
  const cleaned = stripNullishDeep(settings) as unknown as Record<string, unknown>;
  const payload: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(cleaned)) {
    if (ALLOWED_STORE_CONFIG_KEYS.has(k) && v !== undefined && v !== null) {
      payload[k] = v;
    }
  }

  payload.storeName = truncateUtf8(String(payload.storeName || 'ملف قضية').trim(), 200) || 'ملف قضية';
  payload.currency = truncateUtf8(String(payload.currency || 'ر.ع').trim(), 32) || 'ر.ع';

  const rawLogoUrl = payload.storeLogoUrl == null ? '' : String(payload.storeLogoUrl);
  if (getUtf8ByteLength(rawLogoUrl) > 500000) {
    throw new Error('حجم صورة شعار المتجر كبير جداً (أكبر من 500 كيلوبايت). يرجى اختيار صورة شعار أصغر حجماً ثم الحفظ.');
  }
  payload.storeLogoUrl = rawLogoUrl;

  if ('storeBannerUrl' in payload) {
    const rawBannerUrl = payload.storeBannerUrl == null ? '' : String(payload.storeBannerUrl);
    if (getUtf8ByteLength(rawBannerUrl) > 600000) {
      throw new Error('حجم صورة البنر الرئيسي كبير جداً (أكبر من 600 كيلوبايت). يرجى رفع صورة أصغر حجماً ثم الحفظ.');
    }
    payload.storeBannerUrl = rawBannerUrl;
  }

  for (const [field, maxLen] of Object.entries(OPTIONAL_STRING_LIMITS)) {
    if (field === 'storeBannerUrl') continue;
    if (field in payload) {
      if (payload[field] === null || payload[field] === undefined) {
        delete payload[field];
      } else {
        payload[field] = truncateUtf8(payload[field], maxLen);
      }
    }
  }

  if ('storeBannerSize' in payload && !['small', 'normal', 'large'].includes(String(payload.storeBannerSize))) {
    payload.storeBannerSize = 'small';
  }
  if ('footerPadding' in payload && !['compact', 'normal', 'spacious'].includes(String(payload.footerPadding))) {
    payload.footerPadding = 'normal';
  }
  if ('storeLanguage' in payload && !['ar', 'both'].includes(String(payload.storeLanguage))) {
    payload.storeLanguage = 'ar';
  }
  if ('bogoType' in payload && !['free', 'half_price'].includes(String(payload.bogoType))) {
    payload.bogoType = 'free';
  }
  if ('announcementMotion' in payload && !['marquee', 'static'].includes(String(payload.announcementMotion))) {
    payload.announcementMotion = 'marquee';
  }
  if (typeof payload.bankAccountNumber === 'string') {
    payload.bankAccountNumber = truncateUtf8(payload.bankAccountNumber.trim(), 64);
  }
  if (typeof payload.bank2AccountNumber === 'string') {
    payload.bank2AccountNumber = truncateUtf8(payload.bank2AccountNumber.trim(), 64);
  }
  if (typeof payload.bankIban === 'string') {
    payload.bankIban = truncateUtf8(payload.bankIban.trim().toUpperCase().replace(/\s+/g, ''), 64);
  }
  if (typeof payload.bank2Iban === 'string') {
    payload.bank2Iban = truncateUtf8(payload.bank2Iban.trim().toUpperCase().replace(/\s+/g, ''), 64);
  }

  for (const boolField of [
    'useNewOmaniRialSymbol', 'showFooterBrandCol', 'showFooterQuickLinks',
    'showFooterPoliciesCol', 'showFooterContactCol', 'showFooterPaymentBar',
    'showFooterLegalBadge', 'showFooterSocial',
    'showFooterShippingLink', 'showFooterReturnPrivacyLink',
    'gccShippingEnabled', 'internationalShippingEnabled',
    'storewideDiscountActive', 'enableBogo', 'enableLoyalty',
    'enableBankTransfer', 'enableBank2', 'enableThawani', 'enableOmanNet',
    'enableApplePay', 'enableCards', 'enableCod', 'maintenanceMode',
    'showAnnouncement', 'announcementScrolling', 'subBannerEnabled',
    'vatEnabled', 'vatIncludedInPrices', 'emailOrderAlerts',
    'enableGiftOptions', 'giftWrapEnabled', 'giftMessageEnabled',
    'enableAsyad', 'enableDalilee', 'enableOtolocker',
    'badge1Enabled', 'badge2Enabled', 'badge3Enabled', 'badge4Enabled', 'roomEnabled'
  ]) {
    if (boolField in payload) {
      payload[boolField] = Boolean(payload[boolField]);
    }
  }

  for (const numField of [
    'currencyDecimals', 'vatRate', 'freeShippingThreshold', 'standardShippingFee',
    'codFee', 'storewideDiscountPercent', 'bogoMinQuantity', 'pointsPerOmr',
    'omrPer100Points', 'minPointsToRedeem', 'customerLoyaltyPoints',
    'asyadFee', 'dalileeFee', 'otolockerFee', 'monthlySalesGoal',
    'annualSalesGoal', 'monthlyOrdersGoal', 'annualOrdersGoal', 'giftWrapFee',
    'gccShippingFee', 'gccFreeShippingThreshold', 'internationalShippingFee'
  ]) {
    if (numField in payload) {
      payload[numField] = sanitizeNonNegativeNumber(payload[numField], 0);
    }
  }

  if ('customShippingMethods' in payload) {
    if (Array.isArray(payload.customShippingMethods)) {
      payload.customShippingMethods = payload.customShippingMethods
        .filter((m) => isPlainObject(m))
        .slice(0, 20);
    } else {
      delete payload.customShippingMethods;
    }
  }

  if ('shippingZones' in payload) {
    if (Array.isArray(payload.shippingZones)) {
      payload.shippingZones = payload.shippingZones
        .filter((z): z is Record<string, unknown> => isPlainObject(z))
        .slice(0, 60)
        .map((z, idx) => ({
          id: String(z.id || `zone-${idx + 1}`).replace(/[^a-zA-Z0-9_\-]/g, '-').slice(0, 64) || `zone-${idx + 1}`,
          countryName: truncateUtf8(String(z.countryName || 'دولة').trim(), 200) || 'دولة',
          fee: sanitizeNonNegativeNumber(z.fee, 0),
          governorates: Array.isArray(z.governorates)
            ? z.governorates
                .filter((g): g is string => typeof g === 'string' && g.trim().length > 0)
                .map((g) => truncateUtf8(g.trim(), 160))
                .slice(0, 50)
            : [],
          estimatedDays: typeof z.estimatedDays === 'string' ? truncateUtf8(z.estimatedDays, 160) : '',
          carrierName: typeof z.carrierName === 'string' ? truncateUtf8(z.carrierName, 200) : '',
          freeShippingThreshold: sanitizeNonNegativeNumber(z.freeShippingThreshold, 0),
          isActive: z.isActive !== false,
        }));
    } else {
      delete payload.shippingZones;
    }
  }

  if ('customBadges' in payload) {
    if (Array.isArray(payload.customBadges)) {
      payload.customBadges = payload.customBadges
        .filter((b) => isPlainObject(b))
        .slice(0, 20);
    } else {
      delete payload.customBadges;
    }
  }

  for (const arrField of ['categories', 'faqs', 'stories', 'sallaApps']) {
    if (arrField in payload && !Array.isArray(payload[arrField])) {
      delete payload[arrField];
    }
  }

  for (const mapField of ['invoices', 'sections', 'notifications']) {
    if (mapField in payload && !isPlainObject(payload[mapField])) {
      delete payload[mapField];
    }
  }

  if ('welcomeOffer' in payload) {
    if (isPlainObject(payload.welcomeOffer)) {
      const w = payload.welcomeOffer;
      const wImg = w.imageUrl == null ? '' : String(w.imageUrl);
      if (getUtf8ByteLength(wImg) > 350000) {
        throw new Error('حجم صورة بطاقة العرض الترحيبي كبير جداً (أكبر من 350 كيلوبايت). يرجى رفع صورة أصغر حجماً ثم الحفظ.');
      }
      payload.welcomeOffer = {
        enabled: w.enabled !== false,
        imageUrl: wImg,
        badgeText: truncateUtf8(w.badgeText ?? '', 160),
        title: truncateUtf8(w.title ?? '', 300),
        subtitle: truncateUtf8(w.subtitle ?? '', 400),
        ctaText: truncateUtf8(w.ctaText ?? '', 200),
        disclaimerText: truncateUtf8(w.disclaimerText ?? '', 800),
        couponCode: truncateUtf8(w.couponCode ?? '', 40),
        floatingButtonText: truncateUtf8(w.floatingButtonText || 'عرض المحقق', 120),
        deliveryMode: w.deliveryMode === 'direct' ? 'direct' : 'whatsapp',
        whatsappMessage: truncateUtf8(w.whatsappMessage ?? '', 800),
      };
    } else {
      delete payload.welcomeOffer;
    }
  }

  const approxSize = getUtf8ByteLength(payload);
  if (approxSize > 940000) {
    throw new Error('إجمالي حجم الصور المرفوعة في الإعدادات (الشعار، البنر، بطاقة العرض) يتجاوز سعة السحابة (1 ميغابايت). يرجى استبدال الصور الكبيرة بصور أصغر ثم الحفظ.');
  }

  assertStoreConfigMatchesRules(payload);
  payload.updatedAt = serverTimestamp();
  return payload;
}

function serializeProduct(product: CaseProduct): Record<string, unknown> {
  const gallery = (product.galleryImages || [])
    .filter((u): u is string => typeof u === 'string' && u.length > 0)
    .slice(0, 8);
  for (const img of gallery) {
    if (img.length > 350000) {
      throw new Error('إحدى صور المنتج كبيرة جداً (تتجاوز 350 كيلوبايت). يرجى رفع صورة أصغر حجماً.');
    }
  }
  const cover = product.imageUrl || gallery[0] || '/src/assets/images/product_case_box_deluxe_1793955872923.jpg';
  if (cover.length > 350000) {
    throw new Error('صورة غلاف المنتج كبيرة جداً (تتجاوز 350 كيلوبايت). يرجى رفع صورة أصغر حجماً.');
  }
  const finalGallery = gallery.length > 0 ? gallery : [cover];

  const payload: Record<string, unknown> = {
    id: String(product.id).replace(/[^a-zA-Z0-9_\-]/g, '-').slice(0, 128),
    sku: truncateUtf8(product.sku || 'MQ-CASE-01', 64) || 'MQ-CASE-01',
    title: truncateUtf8(product.title || 'قضية جديدة', 400) || 'قضية جديدة',
    subtitle: truncateUtf8(product.subtitle || '', 600),
    type: product.type === 'digital' ? 'digital' : 'physical',
    price: Math.max(0, Number(product.price) || 0),
    difficulty: truncateUtf8(product.difficulty || 'متوسط', 80) || 'متوسط',
    playtime: truncateUtf8(product.playtime || '90 دقيقة', 160) || '90 دقيقة',
    playersCount: truncateUtf8(product.playersCount || '1 - 4 لاعبين', 160) || '1 - 4 لاعبين',
    ageRating: truncateUtf8(product.ageRating || '+16', 32) || '+16',
    rating: Math.min(5, Math.max(0, Number(product.rating) || 5)),
    reviewsCount: Math.max(0, Math.round(Number(product.reviewsCount) || 0)),
    stock: Math.max(0, Math.round(Number(product.stock) || 0)),
    isFeatured: Boolean(product.isFeatured),
    isBestSeller: Boolean(product.isBestSeller),
    imageUrl: finalGallery[0],
    galleryImages: finalGallery,
    summary: truncateUtf8(product.summary || 'ملف تحقيق جنائي', 4000) || 'ملف تحقيق جنائي',
    crimeDescription: truncateUtf8(product.crimeDescription || '', 10000),
    contents: (product.contents || []).filter((c) => typeof c === 'string').slice(0, 30),
    evidenceList: stripNullishDeep((product.evidenceList || []).slice(0, 30)),
    suspects: stripNullishDeep((product.suspects || []).slice(0, 20)),
    solutionExplanation: truncateUtf8(product.solutionExplanation || '', 10000),
    tags: (product.tags || []).filter((t) => typeof t === 'string').slice(0, 20),
    updatedAt: serverTimestamp(),
  };

  if (typeof product.originalPrice === 'number' && !Number.isNaN(product.originalPrice) && product.originalPrice >= 0) {
    payload.originalPrice = product.originalPrice;
  }
  if (typeof product.downloadFileSize === 'string' && product.downloadFileSize.trim()) {
    payload.downloadFileSize = truncateUtf8(product.downloadFileSize.trim(), 160);
  }
  if (typeof product.barcode === 'string' && product.barcode.trim()) {
    payload.barcode = truncateUtf8(product.barcode.trim(), 64);
  }
  if (Array.isArray(product.relatedProductIds)) {
    payload.relatedProductIds = product.relatedProductIds.filter((x): x is string => typeof x === 'string' && x.length > 0).slice(0, 20);
  }
  if (typeof product.discountEnabled === 'boolean') {
    payload.discountEnabled = product.discountEnabled;
  }
  if (product.discountType === 'percent' || product.discountType === 'fixed') {
    payload.discountType = product.discountType;
  }
  if (typeof product.discountValue === 'number' && !Number.isNaN(product.discountValue) && product.discountValue >= 0) {
    payload.discountValue = product.discountValue;
  }
  if (typeof product.discountStartDate === 'string' && product.discountStartDate.trim()) {
    payload.discountStartDate = truncateUtf8(product.discountStartDate.trim(), 32);
  }
  if (typeof product.discountEndDate === 'string' && product.discountEndDate.trim()) {
    payload.discountEndDate = truncateUtf8(product.discountEndDate.trim(), 32);
  }
  if (typeof product.minPurchaseQty === 'number' && !Number.isNaN(product.minPurchaseQty)) {
    payload.minPurchaseQty = Math.max(1, Math.round(product.minPurchaseQty));
  }
  if (typeof product.maxPurchaseQty === 'number' && !Number.isNaN(product.maxPurchaseQty)) {
    payload.maxPurchaseQty = Math.max(0, Math.round(product.maxPurchaseQty));
  }
  if (
    product.productBadge &&
    ['none', 'sale', 'featured', 'bestseller', 'limited', 'exclusive', 'hot', 'new', 'custom'].includes(product.productBadge)
  ) {
    payload.productBadge = product.productBadge;
  }
  if (typeof product.customBadgeLabel === 'string' && product.customBadgeLabel.trim()) {
    payload.customBadgeLabel = truncateUtf8(product.customBadgeLabel.trim(), 60);
  }
  if (typeof product.isHidden === 'boolean') {
    payload.isHidden = product.isHidden;
  }
  if (typeof product.digitalDeliveryUrl === 'string' && product.digitalDeliveryUrl.trim()) {
    payload.digitalDeliveryUrl = truncateUtf8(product.digitalDeliveryUrl.trim(), 1000);
  }
  if (typeof product.digitalFileName === 'string' && product.digitalFileName.trim()) {
    payload.digitalFileName = truncateUtf8(product.digitalFileName.trim(), 300);
  }
  if (typeof product.showHowToPlay === 'boolean') {
    payload.showHowToPlay = product.showHowToPlay;
  }
  if (typeof product.howToPlayTitle === 'string' && product.howToPlayTitle.trim()) {
    payload.howToPlayTitle = truncateUtf8(product.howToPlayTitle.trim(), 160);
  }
  if (Array.isArray(product.howToPlaySteps)) {
    payload.howToPlaySteps = stripNullishDeep(
      product.howToPlaySteps
        .filter((s) => s && typeof s.title === 'string' && s.title.trim())
        .slice(0, 10)
        .map((s) => ({
          title: truncateUtf8(s.title, 200),
          subtitle: truncateUtf8(s.subtitle || '', 400),
        }))
    );
  }
  if (Array.isArray(product.customSections)) {
    payload.customSections = stripNullishDeep(
      product.customSections
        .filter((sec) => sec && typeof sec.title === 'string' && sec.title.trim())
        .slice(0, 10)
        .map((sec) => ({
          title: truncateUtf8(sec.title.trim(), 160),
          content: truncateUtf8(sec.content || '', 6000),
        }))
    );
  }
  if (Array.isArray(product.categoryIds)) {
    payload.categoryIds = product.categoryIds
      .filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
      .map((x) => truncateUtf8(x.trim(), 64))
      .slice(0, 20);
  }
  if (getUtf8ByteLength(payload) > 940000) {
    throw new Error('إجمالي حجم صور المنتج يتجاوز الحد الأقصى للسحابة (1 ميغابايت). يرجى تقليل عدد الصور أو استخدام صور أصغر.');
  }
  return payload;
}

function serializeReview(review: Review): Record<string, unknown> {
  const id = String(review.id).replace(/[^a-zA-Z0-9_\-]/g, '-').slice(0, 64);
  const payload: Record<string, unknown> = {
    id,
    author: truncateUtf8(review.author || 'محقق', 240) || 'محقق',
    city: truncateUtf8(review.city || 'مسقط', 160) || 'مسقط',
    caseTitle: truncateUtf8(review.caseTitle || 'قضية جنائية', 400) || 'قضية جنائية',
    rating: Math.min(5, Math.max(1, Math.round(Number(review.rating) || 5))),
    date: truncateUtf8(review.date || new Date().toISOString().split('T')[0], 80),
    comment: truncateUtf8(review.comment || 'تجربة رائعة', 2000) || 'تجربة رائعة',
    verifiedBuyer: Boolean(review.verifiedBuyer),
    isVisible: review.isVisible !== false,
  };
  if (review.productId && review.productId.trim()) {
    payload.productId = truncateUtf8(review.productId.trim(), 128);
  }
  if (review.moodEmoji && review.moodEmoji.trim()) {
    payload.moodEmoji = truncateUtf8(review.moodEmoji.trim(), 16);
  }
  if (Array.isArray(review.feedbackTags) && review.feedbackTags.length > 0) {
    const cleanTags = review.feedbackTags
      .filter((t): t is string => typeof t === 'string' && t.trim().length > 0)
      .map((t) => truncateUtf8(t.trim(), 80))
      .slice(0, 8);
    if (cleanTags.length > 0) {
      payload.feedbackTags = cleanTags;
    }
  }
  return payload;
}

export async function saveStoreConfigToCloud(settings: StoreSettings): Promise<void> {
  const path = 'storeConfig/public';
  try {
    await runWithAdminTokenRetry(async () => {
      await setDoc(doc(db, 'storeConfig', 'public'), serializeStoreConfig(settings));
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveProductToCloud(product: CaseProduct): Promise<void> {
  const serialized = serializeProduct(product);
  const id = String(serialized.id);
  const path = `products/${id}`;
  try {
    await runWithAdminTokenRetry(async () => {
      await setDoc(doc(db, 'products', id), serialized);
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteProductFromCloud(productId: string): Promise<void> {
  const path = `products/${productId}`;
  try {
    await runWithAdminTokenRetry(async () => {
      await deleteDoc(doc(db, 'products', productId));
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function deleteAllProductsFromCloud(productIds: string[]): Promise<void> {
  if (!productIds.length) return;
  const path = 'products';
  try {
    await runWithAdminTokenRetry(async () => {
      const batch = writeBatch(db);
      for (const id of productIds) {
        batch.delete(doc(db, 'products', id));
      }
      await batch.commit();
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createOrderInCloud(order: Order): Promise<void> {
  const orderId = String(order.id).replace(/[^a-zA-Z0-9_\-]/g, '-').slice(0, 64);
  const path = `orders/${orderId}`;
  try {
    const initialStatus: 'new' | 'processing' =
      order.status === 'processing' ? 'processing' : 'new';

    const customerPayload: Record<string, unknown> = {
      fullName: truncateUtf8(order.customer.fullName || 'عميل', 240) || 'عميل',
      phone: truncateUtf8(order.customer.phone || '', 40),
      email: truncateUtf8(order.customer.email || '', 160),
      city: truncateUtf8(order.customer.city || 'مسقط', 160) || 'مسقط',
    };
    if (order.customer.country) {
      customerPayload.country = truncateUtf8(order.customer.country, 160);
    }
    if (order.customer.address) {
      customerPayload.address = truncateUtf8(order.customer.address, 600);
    }
    if (order.customer.shippingCompany) {
      customerPayload.shippingCompany = truncateUtf8(order.customer.shippingCompany, 160);
    }

    const orderPayload: Record<string, unknown> = {
      id: orderId,
      createdAt: truncateUtf8(order.createdAt || new Date().toISOString().slice(0, 16), 40),
      submittedAt: serverTimestamp(),
      customer: customerPayload,
      items: (order.items || []).slice(0, 50).map((i) => {
        const mappedItem: Record<string, unknown> = {
          productId: String(i.productId),
          productTitle: String(i.productTitle),
          quantity: Math.max(1, Math.round(Number(i.quantity) || 1)),
          price: Number(i.price) || 0,
          type: i.type === 'digital' ? 'digital' : 'physical',
        };
        if (i.type === 'digital') {
          if (i.digitalDeliveryUrl && String(i.digitalDeliveryUrl).trim()) {
            mappedItem.digitalDeliveryUrl = truncateUtf8(String(i.digitalDeliveryUrl).trim(), 1000);
          }
          if (i.digitalFileName && String(i.digitalFileName).trim()) {
            mappedItem.digitalFileName = truncateUtf8(String(i.digitalFileName).trim(), 300);
          }
          if (i.downloadFileSize && String(i.downloadFileSize).trim()) {
            mappedItem.downloadFileSize = truncateUtf8(String(i.downloadFileSize).trim(), 160);
          }
        }
        return mappedItem;
      }),
      subtotal: Math.max(0, Number(order.subtotal) || 0),
      discount: Math.max(0, Number(order.discount) || 0),
      shippingCost: Math.max(0, Number(order.shippingCost) || 0),
      vat: Math.max(0, Number(order.vat) || 0),
      total: Math.max(0.001, Number(order.total) || 0.001),
      paymentMethod: order.paymentMethod,
      paymentStatus: order.paymentStatus === 'paid' ? 'paid' : 'pending',
      status: initialStatus,
    };

    if (order.trackingNumber) {
      orderPayload.trackingNumber = truncateUtf8(order.trackingNumber, 120);
    }
    if (order.bankReferenceNumber) {
      orderPayload.bankReferenceNumber = truncateUtf8(order.bankReferenceNumber, 200);
    }
    if (order.thawaniSessionId) {
      orderPayload.thawaniSessionId = truncateUtf8(order.thawaniSessionId, 128);
    }
    if (order.thawaniInvoiceId) {
      orderPayload.thawaniInvoiceId = truncateUtf8(order.thawaniInvoiceId, 120);
    }
    if (order.digitalDownloadTokens && order.digitalDownloadTokens.length > 0) {
      orderPayload.digitalDownloadTokens = order.digitalDownloadTokens.slice(0, 50);
    }
    if (typeof order.isGift === 'boolean') {
      orderPayload.isGift = order.isGift;
    }
    if (order.giftRecipientName && order.giftRecipientName.trim()) {
      orderPayload.giftRecipientName = truncateUtf8(order.giftRecipientName.trim(), 240);
    }
    if (order.giftRecipientPhone && order.giftRecipientPhone.trim()) {
      orderPayload.giftRecipientPhone = truncateUtf8(order.giftRecipientPhone.trim(), 40);
    }
    if (order.giftMessage && order.giftMessage.trim()) {
      orderPayload.giftMessage = truncateUtf8(order.giftMessage.trim(), 1000);
    }
    if (typeof order.giftWrapFee === 'number' && !Number.isNaN(order.giftWrapFee) && order.giftWrapFee >= 0) {
      orderPayload.giftWrapFee = Number(order.giftWrapFee);
    }
    if (order.orderNotes && order.orderNotes.trim()) {
      orderPayload.orderNotes = truncateUtf8(order.orderNotes.trim(), 1000);
    }

    const trackingPayload: Record<string, unknown> = {
      orderId,
      status: initialStatus,
      city: truncateUtf8(order.customer.city || 'مسقط', 160) || 'مسقط',
      total: Math.max(0.001, Number(order.total) || 0.001),
      createdAt: truncateUtf8(order.createdAt || new Date().toISOString().slice(0, 16), 40),
      submittedAt: serverTimestamp(),
    };
    if (order.trackingNumber) {
      trackingPayload.trackingNumber = truncateUtf8(order.trackingNumber, 120);
    }

    const batch = writeBatch(db);
    batch.set(doc(db, 'orders', orderId), orderPayload);
    batch.set(doc(db, 'orderTracking', orderId), trackingPayload);
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateOrderStatusInCloud(
  orderId: string,
  newStatus: OrderStatus,
  trackingNumber?: string,
  fallbackMeta?: { city?: string; total?: number; createdAt?: string }
): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await runWithAdminTokenRetry(async () => {
      const orderRef = doc(db, 'orders', orderId);
      const trackingRef = doc(db, 'orderTracking', orderId);
      const trackingSnap = await getDoc(trackingRef);

      const batch = writeBatch(db);
      const orderUpdate: Record<string, unknown> = {
        status: newStatus,
        updatedAt: serverTimestamp(),
      };
      if (trackingNumber) {
        orderUpdate.trackingNumber = trackingNumber.slice(0, 100);
      }
      batch.update(orderRef, orderUpdate);

      if (trackingSnap.exists()) {
        const trackingUpdate: Record<string, unknown> = {
          status: newStatus,
          updatedAt: serverTimestamp(),
        };
        if (trackingNumber) {
          trackingUpdate.trackingNumber = trackingNumber.slice(0, 100);
        }
        batch.update(trackingRef, trackingUpdate);
      } else {
        const trackingPayload: Record<string, unknown> = {
          orderId,
          status: newStatus,
          city: truncateUtf8(fallbackMeta?.city || 'مسقط', 160) || 'مسقط',
          total: Math.max(0.001, Number(fallbackMeta?.total) || 0.001),
          createdAt: truncateUtf8(fallbackMeta?.createdAt || new Date().toISOString().slice(0, 16), 40),
          submittedAt: serverTimestamp(),
        };
        if (trackingNumber) {
          trackingPayload.trackingNumber = trackingNumber.slice(0, 100);
        }
        batch.set(trackingRef, trackingPayload);
      }

      await batch.commit();
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateOrderPaymentInCloud(
  orderId: string,
  paymentStatus: 'paid' | 'pending' | 'failed',
  newStatus?: OrderStatus,
  thawaniInvoiceId?: string
): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await runWithAdminTokenRetry(async () => {
      const orderRef = doc(db, 'orders', orderId);
      const trackingRef = doc(db, 'orderTracking', orderId);
      const trackingSnap = newStatus ? await getDoc(trackingRef) : null;

      const batch = writeBatch(db);
      const orderUpdate: Record<string, unknown> = {
        paymentStatus,
        updatedAt: serverTimestamp(),
      };
      if (newStatus) {
        orderUpdate.status = newStatus;
      }
      if (thawaniInvoiceId) {
        orderUpdate.thawaniInvoiceId = thawaniInvoiceId.slice(0, 100);
      }

      batch.update(orderRef, orderUpdate);
      if (newStatus && trackingSnap?.exists()) {
        batch.update(trackingRef, {
          status: newStatus,
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function lookupOrderTrackingFromCloud(orderId: string): Promise<{
  orderId: string;
  status: OrderStatus;
  city: string;
  total: number;
  trackingNumber?: string;
  createdAt: string;
} | null> {
  const cleanId = orderId.trim().replace('#', '').toUpperCase().replace(/[^a-zA-Z0-9_\-]/g, '');
  if (!cleanId) return null;
  const path = `orderTracking/${cleanId}`;
  try {
    const snap = await getDoc(doc(db, 'orderTracking', cleanId));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      orderId: String(d.orderId || cleanId),
      status: (d.status || 'new') as OrderStatus,
      city: String(d.city || 'عُمان'),
      total: Number(d.total) || 0,
      trackingNumber: d.trackingNumber ? String(d.trackingNumber) : undefined,
      createdAt: String(d.createdAt || ''),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function lookupCouponFromCloud(code: string): Promise<Coupon | null> {
  const cleanCode = code.trim().toUpperCase().replace(/[^a-zA-Z0-9_\-]/g, '');
  if (!cleanCode) return null;
  const path = `coupons/${cleanCode}`;
  try {
    const snap = await getDoc(doc(db, 'coupons', cleanCode));
    if (!snap.exists()) return null;
    return snap.data() as Coupon;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveCouponToCloud(coupon: Coupon): Promise<void> {
  const code = sanitizeCouponCode(coupon.code);
  if (!code) {
    throw new Error('كود الخصم يجب أن يحتوي على حروف إنجليزية أو أرقام (مثال: SARA25).');
  }
  const path = `coupons/${code}`;
  try {
    const payload: Record<string, unknown> = {
      code,
      minPurchase: Math.max(0, Number(coupon.minPurchase) || 0),
      isActive: Boolean(coupon.isActive),
      usageCount: Math.max(0, Math.round(Number(coupon.usageCount) || 0)),
      expiryDate: String(coupon.expiryDate || '2026-12-31').slice(0, 32),
    };
    if (typeof coupon.discountPercent === 'number' && Number.isFinite(coupon.discountPercent) && coupon.discountPercent > 0) {
      payload.discountPercent = Math.min(100, Math.max(0, coupon.discountPercent));
    }
    if (typeof coupon.discountAmount === 'number' && Number.isFinite(coupon.discountAmount) && coupon.discountAmount > 0) {
      payload.discountAmount = Math.max(0, coupon.discountAmount);
    }
    if (typeof coupon.freeShipping === 'boolean') {
      payload.freeShipping = coupon.freeShipping;
    }
    await runWithAdminTokenRetry(async () => {
      await setDoc(doc(db, 'coupons', code), payload);
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteCouponFromCloud(code: string): Promise<void> {
  const rawTrimmed = String(code || '').trim();
  const normalized = sanitizeCouponCode(rawTrimmed);
  const candidates = Array.from(
    new Set(
      [rawTrimmed, normalized].filter((id) => /^[a-zA-Z0-9_\-]{1,40}$/.test(id))
    )
  );
  if (candidates.length === 0) {
    throw new Error('معرّف كود الخصم غير صالح للحذف من السحابة.');
  }
  const path = `coupons/${candidates[0]}`;
  try {
    await runWithAdminTokenRetry(async () => {
      for (const id of candidates) {
        await deleteDoc(doc(db, 'coupons', id));
      }
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveExpenseToCloud(expense: Expense): Promise<void> {
  const id = String(expense.id).replace(/[^a-zA-Z0-9_\-]/g, '-').slice(0, 64);
  const path = `expenses/${id}`;
  try {
    const payload: Record<string, unknown> = {
      id,
      title: truncateUtf8(expense.title || 'مصروف', 400) || 'مصروف',
      category: truncateUtf8(expense.category || 'أخرى', 120) || 'أخرى',
      amount: Math.max(0.01, Number(expense.amount) || 0.01),
      date: truncateUtf8(expense.date || new Date().toISOString().split('T')[0], 32),
    };
    if (expense.notes && expense.notes.trim()) {
      payload.notes = truncateUtf8(expense.notes.trim(), 1000);
    }
    await runWithAdminTokenRetry(async () => {
      await setDoc(doc(db, 'expenses', id), payload);
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteExpenseFromCloud(expenseId: string): Promise<void> {
  const path = `expenses/${expenseId}`;
  try {
    await runWithAdminTokenRetry(async () => {
      await deleteDoc(doc(db, 'expenses', expenseId));
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveReviewToCloud(review: Review): Promise<void> {
  const serialized = serializeReview(review);
  const id = String(serialized.id);
  const path = `reviews/${id}`;
  try {
    await runWithAdminTokenRetry(async () => {
      await setDoc(doc(db, 'reviews', id), serialized);
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function submitPublicReviewToCloud(review: Review): Promise<void> {
  const publicSafeReview: Review = {
    ...review,
    verifiedBuyer: false,
    isVisible: true,
  };
  const serialized = serializeReview(publicSafeReview);
  const id = String(serialized.id);
  const path = `reviews/${id}`;
  try {
    await setDoc(doc(db, 'reviews', id), serialized);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteReviewFromCloud(reviewId: string): Promise<void> {
  const path = `reviews/${reviewId}`;
  try {
    await runWithAdminTokenRetry(async () => {
      await deleteDoc(doc(db, 'reviews', reviewId));
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function seedStoreToCloudIfEmpty(
  products: CaseProduct[],
  settings: StoreSettings,
  coupons: Coupon[],
  expenses: Expense[],
  reviews?: Review[]
): Promise<boolean> {
  const path = 'storeConfig/public';
  try {
    const configSnap = await getDoc(doc(db, 'storeConfig', 'public'));
    if (configSnap.exists()) {
      return false;
    }

    await publishFullStoreSnapshotToCloud(products, settings, coupons, expenses, reviews);
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function publishFullStoreSnapshotToCloud(
  products: CaseProduct[],
  settings: StoreSettings,
  coupons: Coupon[],
  expenses: Expense[],
  reviews?: Review[]
): Promise<void> {
  const path = 'storeConfig/public';
  try {
    await runWithAdminTokenRetry(async () => {
      const batch = writeBatch(db);
      batch.set(doc(db, 'storeConfig', 'public'), serializeStoreConfig(settings));

      // Delete any stale products in cloud not present locally
      const existingProductsSnap = await getDocs(collection(db, 'products'));
      const localIds = new Set(products.map((p) => p.id));
      existingProductsSnap.forEach((docSnap) => {
        if (!localIds.has(docSnap.id)) {
          batch.delete(docSnap.ref);
        }
      });

      for (const p of products) {
        const serialized = serializeProduct(p);
        batch.set(doc(db, 'products', String(serialized.id)), serialized);
      }

      for (const c of coupons) {
        const code = c.code.trim().toUpperCase().replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, 40);
        const couponPayload: Record<string, unknown> = {
          code,
          minPurchase: Math.max(0, Number(c.minPurchase) || 0),
          isActive: Boolean(c.isActive),
          usageCount: Math.max(0, Math.round(Number(c.usageCount) || 0)),
          expiryDate: String(c.expiryDate || '2026-12-31').slice(0, 32),
        };
        if (typeof c.discountPercent === 'number') couponPayload.discountPercent = c.discountPercent;
        if (typeof c.discountAmount === 'number') couponPayload.discountAmount = c.discountAmount;
        batch.set(doc(db, 'coupons', code), couponPayload);
      }

      for (const e of expenses) {
        const eid = String(e.id).replace(/[^a-zA-Z0-9_\-]/g, '-').slice(0, 64);
        const expPayload: Record<string, unknown> = {
          id: eid,
          title: String(e.title).slice(0, 200),
          category: String(e.category).slice(0, 60),
          amount: Math.max(0.01, Number(e.amount) || 0.01),
          date: String(e.date).slice(0, 32),
        };
        if (e.notes) expPayload.notes = String(e.notes).slice(0, 500);
        batch.set(doc(db, 'expenses', eid), expPayload);
      }

      if (reviews && reviews.length > 0) {
        for (const r of reviews) {
          const serializedRev = serializeReview(r);
          batch.set(doc(db, 'reviews', String(serializedRev.id)), serializedRev);
        }
      }

      await batch.commit();
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
