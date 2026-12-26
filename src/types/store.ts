/**
 * Type definitions for "ملف قضية" (Case File) Salla E-Commerce Platform
 * Localized for the Sultanate of Oman (سلطنة عُمان) & Omani Rial (ر.ع)
 */

export type CaseType = 'physical' | 'digital';
export type DifficultyLevel = 'مبتدئ' | 'متوسط' | 'محترف' | 'عبقري';

export interface EvidenceItem {
  id: string;
  title: string;
  category: 'وثيقة' | 'صورة' | 'تسجيل' | 'بصمة' | 'تقرير_طبي';
  description: string;
  previewUrl?: string;
  isClassified?: boolean;
}

export interface Suspect {
  id: string;
  name: string;
  role: string;
  age: number;
  alibi: string;
  motive: string;
  isCulprit: boolean;
  avatarUrl?: string;
  statement: string;
}

export type ProductBadgeType =
  | 'none'
  | 'sale'
  | 'featured'
  | 'bestseller'
  | 'limited'
  | 'exclusive'
  | 'hot'
  | 'new'
  | 'custom';

export type TrustBadgeIconName =
  | 'ShieldCheck'
  | 'Truck'
  | 'DownloadCloud'
  | 'CreditCard'
  | 'Clock'
  | 'Gift'
  | 'Heart'
  | 'Sparkles'
  | 'Award';

export interface TrustBadgeItem {
  id: string;
  title: string;
  subtitle: string;
  icon: TrustBadgeIconName;
  enabled: boolean;
}

export interface HowToPlayStep {
  title: string;
  subtitle: string;
}

export interface ProductCustomSection {
  title: string;
  content: string;
}

export interface CaseProduct {
  id: string;
  title: string;
  subtitle: string;
  type: CaseType; // 'physical' = صندوق شحن, 'digital' = ملف فوري
  price: number; // in OMR (e.g. 18.5)
  originalPrice?: number;
  difficulty: DifficultyLevel;
  playtime: string; // e.g. "90 - 150 دقيقة"
  playersCount: string; // e.g. "1 - 6 محققين"
  ageRating: string; // e.g. "+16"
  rating: number;
  reviewsCount: number;
  stock: number;
  isFeatured?: boolean;
  isBestSeller?: boolean;
  imageUrl: string;
  galleryImages: string[];
  summary: string;
  crimeDescription: string;
  contents: string[];
  howToPlaySteps?: HowToPlayStep[];
  showHowToPlay?: boolean;
  howToPlayTitle?: string;
  customSections?: ProductCustomSection[];
  evidenceList: EvidenceItem[];
  suspects: Suspect[];
  solutionExplanation: string;
  downloadFileSize?: string; // For digital files e.g. "48 MB PDF + Audio"
  sku: string;
  tags: string[];
  barcode?: string;
  relatedProductIds?: string[];
  discountEnabled?: boolean;
  discountType?: 'percent' | 'fixed';
  discountValue?: number;
  discountStartDate?: string;
  discountEndDate?: string;
  minPurchaseQty?: number;
  maxPurchaseQty?: number;
  productBadge?: ProductBadgeType;
  customBadgeLabel?: string;
  isHidden?: boolean;
  digitalDeliveryUrl?: string;
  digitalFileName?: string;
  categoryIds?: string[];
}

export interface CartItem {
  product: CaseProduct;
  quantity: number;
}

export type OrderStatus = 'new' | 'processing' | 'shipped' | 'delivered' | 'cancelled';

export interface OrderCustomer {
  fullName: string;
  phone: string;
  email: string;
  country?: string;
  city: string;
  address?: string;
  shippingCompany?: string;
}

export interface Order {
  id: string; // e.g. OM-9042
  createdAt: string;
  customer: OrderCustomer;
  items: {
    productId: string;
    productTitle: string;
    quantity: number;
    price: number;
    type: CaseType;
    digitalDeliveryUrl?: string;
    digitalFileName?: string;
    downloadFileSize?: string;
  }[];
  subtotal: number;
  discount: number;
  shippingCost: number;
  vat: number;
  total: number;
  paymentMethod: 'thawani' | 'omannet' | 'applepay' | 'card' | 'cod' | 'bank_transfer';
  paymentStatus: 'paid' | 'pending' | 'failed';
  status: OrderStatus;
  trackingNumber?: string;
  digitalDownloadTokens?: string[];
  bankReferenceNumber?: string;
  thawaniSessionId?: string;
  thawaniInvoiceId?: string;
  isGift?: boolean;
  giftRecipientName?: string;
  giftRecipientPhone?: string;
  giftMessage?: string;
  giftWrapFee?: number;
  orderNotes?: string;
}

export interface Coupon {
  code: string;
  discountPercent?: number;
  discountAmount?: number;
  freeShipping?: boolean;
  minPurchase: number;
  isActive: boolean;
  usageCount: number;
  expiryDate: string;
}

export interface Review {
  id: string;
  author: string;
  city: string;
  caseTitle: string;
  productId?: string;
  rating: number;
  moodEmoji?: string;
  feedbackTags?: string[];
  date: string;
  comment: string;
  verifiedBuyer: boolean;
  isVisible?: boolean;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
  category?: string;
  isVisible: boolean;
}

export interface CategoryItem {
  id: string;
  label: string;
  iconName: string;
  isActive: boolean;
}

export interface Expense {
  id: string;
  title: string;
  category: 'طباعة_وتغليف' | 'شحن_وتوصيل' | 'إعلانات_وتسويق' | 'أدوات_وخامات' | 'رواتب_وعمالة' | 'أخرى';
  amount: number; // in OMR
  date: string;
  notes?: string;
}

export interface InvoiceSettings {
  showLogo: boolean;
  showCrNumber: boolean;
  showVatNumber: boolean;
  showRiyadaNumber: boolean;
  showBankDetails: boolean;
  showQrCode: boolean;
  showCustomerAddress: boolean;
  showStampSignature: boolean;
  thankYouMessage: string;
  invoiceTerms: string;
  invoicePrefix: string; // e.g. "INV-OM-"
  signatureText: string;
}

export interface SectionVisibility {
  showBanner?: boolean;
  showBestSellers?: boolean;
  showHero: boolean;
  showStories?: boolean;
  showTrustBadges: boolean;
  showCatalog: boolean;
  showRoom: boolean;
  showReviews: boolean;
  showFaq: boolean;
  showContact: boolean;
  showBio: boolean;
}

export interface WelcomeOfferConfig {
  enabled: boolean;
  imageUrl: string;
  badgeText: string;
  title: string;
  subtitle: string;
  ctaText: string;
  disclaimerText: string;
  couponCode: string;
  floatingButtonText: string;
  deliveryMode?: 'whatsapp' | 'direct';
  whatsappMessage?: string;
}

export interface NotificationSettings {
  autoNotifyWhatsapp: boolean;
  soundAlertsEnabled: boolean;
  orderReceivedTemplate: string;
  orderShippedTemplate: string;
  orderDeliveredTemplate: string;
}

export interface AbandonedCart {
  id: string;
  customerName: string;
  phone: string;
  city: string;
  items: {
    productId: string;
    productTitle: string;
    quantity: number;
    price: number;
  }[];
  total: number;
  abandonedAt: string;
  recoverySent: boolean;
  recoveryDiscountCode: string;
}

export interface CustomerRecord {
  id: string;
  name: string;
  phone: string;
  email: string;
  city: string;
  totalOrders: number;
  totalSpent: number; // in OMR
  lastOrderDate: string;
  isVip: boolean;
  notes?: string;
}

export interface SallaApp {
  id: string;
  name: string;
  category: 'المحادثات' | 'التسويق' | 'التحليلات' | 'الدفع' | 'المحاسبة';
  icon: string;
  description: string;
  isInstalled: boolean;
  badge?: string;
  rating: number;
  developer: string;
}

export interface SallaStory {
  id: string;
  title: string;
  tag: string;
  imageUrl: string;
  description: string;
  badgeText?: string;
  actionText?: string;
  actionCaseId?: string;
}

export interface ShippingCountryZone {
  id: string;
  countryName: string;
  fee: number;
  governorates: string[];
  estimatedDays?: string;
  carrierName?: string;
  freeShippingThreshold?: number;
  isActive: boolean;
}

export interface CustomShippingMethod {
  id: string;
  name: string;
  fee: number;
  estimatedDays: string;
  regions: string;
  freeAboveThreshold: boolean;
  isActive: boolean;
}

export type StoreTemplateId =
  | 'kushk_classic'
  | 'noir_luxury'
  | 'editorial_calm'
  | 'oman_heritage'
  | 'modern_bright';

export interface StoreTemplateOption {
  id: StoreTemplateId;
  name: string;
  badge: string;
  description: string;
  layoutSummary?: string;
  primaryColor: string;
  primaryDark: string;
  bgColor: string;
  fgColor: string;
  mutedColor: string;
  borderColor: string;
  surfaceColor: string;
  footerBgColor: string;
  subBannerBgColor: string;
  subBannerTextColor: string;
  headingFont: string;
  bodyFont: string;
}

export interface StoreSettings {
  storeName: string;
  tagline: string;
  ownerName: string;
  email: string;
  phone: string;
  whatsapp: string;
  city: string;
  country: string;
  currency: string; // "ر.ع"
  currencySymbol: string; // "ر.ع" or "OMR"
  currencyDecimals: number; // e.g. 3 for OMR (0.000)
  storeLogoUrl: string;
  storeBannerUrl?: string;
  storeBannerSize?: 'small' | 'normal' | 'large';
  storeBio: string;
  commercialRegister: string; // السجل التجاري العماني
  riyadaNumber: string; // بطاقة ريادة الأعمال
  vatNumber: string; // الرقم الضريبي العماني
  vatRate: number; // 5% in Oman
  vatEnabled?: boolean;
  vatIncludedInPrices?: boolean;
  businessType?: string; // نوع النشاط التجاري
  tradeName?: string; // الاسم التجاري
  businessRegion?: string; // المنطقة / المحافظة التجارية
  freeShippingThreshold: number; // e.g. 15 OMR
  standardShippingFee: number; // e.g. 2 OMR
  themeColor: string;
  announcementText: string;
  showAnnouncement: boolean;
  announcementScrolling?: boolean;
  announcementMotion?: 'marquee' | 'static';
  subBannerEnabled?: boolean;
  subBannerText?: string;
  subBannerBgColor?: string;
  subBannerTextColor?: string;
  storeLanguage?: 'ar' | 'both';
  maintenancePin?: string;
  emailOrderAlerts?: boolean;
  monthlySalesGoal?: number;
  annualSalesGoal?: number;
  monthlyOrdersGoal?: number;
  annualOrdersGoal?: number;
  enableGiftOptions?: boolean;
  giftWrapEnabled?: boolean;
  giftWrapFee?: number;
  giftMessageEnabled?: boolean;
  giftSectionLabel?: string;
  
  // Bank Account & Payment Cards (الحسابات البنكية وبطاقات الدفع)
  enableBankTransfer: boolean;
  bankName: string; // e.g. بنك مسقط (Bank Muscat)
  bankAccountName: string; // اسم المستفيد
  bankAccountNumber: string; // رقم الحساب
  bankTransferPhone?: string; // رقم الهاتف للتحويل السريع (مثل بنك مسقط موبايل)
  bankIban: string; // رقم الآيبان العماني OM...
  bankBranch: string; // اسم الفرع
  bankTransferInstructions: string; // تعليمات التحويل للعميل
  
  // Second Bank (اختياري مثل بنك ظفار)
  enableBank2: boolean;
  bank2Name: string;
  bank2AccountName: string;
  bank2AccountNumber: string;
  bank2Iban: string;

  // Payment Gateways (بوابات الدفع الإلكتروني)
  enableThawani: boolean;
  enableOmanNet: boolean;
  enableApplePay: boolean;
  enableCards: boolean;
  enableCod: boolean;
  codFee: number; // رسوم الدفع عند الاستلام

  // Discounts & Promotional Offers (العروض والخصومات العامة)
  storewideDiscountActive: boolean;
  storewideDiscountPercent: number; // e.g. 10%
  storewideDiscountLabel: string; // e.g. "تخفيضات أسبوع التحقيق العماني"

  // BOGO: اشتري قضية واحصل على الثانية مجاناً أو بخصم
  enableBogo: boolean;
  bogoType: 'free' | 'half_price';
  bogoText: string;
  bogoMinQuantity: number;

  // Loyalty Points (نقاط الولاء والمكافآت)
  enableLoyalty: boolean;
  pointsPerOmr: number; // e.g. 10 points per 1 OMR
  omrPer100Points: number; // e.g. 1 OMR per 100 points
  minPointsToRedeem: number; // e.g. 50 points
  customerLoyaltyPoints: number; // Current customer balance

  // Theme, Templates, Colors & Typography
  activeThemeId?: StoreTemplateId;
  headingFont?: string;
  bodyFont?: string;
  primaryColor: string; // Default #b51a00
  primaryDark: string; // Default #831100
  accentColor: string; // Default #991b1b
  headerBgColor: string; // Default #ffffff
  footerBgColor: string; // Default #b51a00

  // Currencies & Symbol
  useNewOmaniRialSymbol?: boolean;

  // The 4 Trust Badges in the Middle (سجل مرخص، توصيل، تسليم فوري، دفع آمن) + Custom Badges
  badge1Title: string;
  badge1Subtitle: string;
  badge1Enabled: boolean;
  badge2Title: string;
  badge2Subtitle: string;
  badge2Enabled: boolean;
  badge3Title: string;
  badge3Subtitle: string;
  badge3Enabled: boolean;
  badge4Title: string;
  badge4Subtitle: string;
  badge4Enabled: boolean;
  customBadges?: TrustBadgeItem[];

  // Digital Investigation Room Teaser (غرفة التحقيق الرقمية)
  roomTitle: string;
  roomSubtitle: string;
  roomDescription: string;
  roomBadge: string;
  roomStatNumber: string;
  roomStatLabel: string;
  roomStatSub: string;
  roomCtaText: string;
  roomEnabled: boolean;

  // Customer Service & Contact Us (خدمة العملاء وتواصل معنا)
  supportPhone: string;
  supportEmail: string;
  supportWhatsapp: string;
  supportHours: string;
  supportAddress: string;
  supportResponseTime: string;

  // Footer (التذييل)
  footerAboutText: string;
  footerCopyrightText: string;
  showFooterLegalBadge: boolean;
  showFooterSocial: boolean;
  footerPadding?: 'compact' | 'normal' | 'spacious';
  showFooterBrandCol?: boolean;
  showFooterQuickLinks?: boolean;
  showFooterPoliciesCol?: boolean;
  showFooterContactCol?: boolean;
  showFooterPaymentBar?: boolean;
  footerCustomNote?: string;
  footerHelpTitle?: string;
  showFooterShippingLink?: boolean;
  footerShippingTitle?: string;
  footerShippingText?: string;
  showFooterReturnPrivacyLink?: boolean;
  footerReturnPrivacyTitle?: string;
  footerReturnPrivacyText?: string;
  orderSuccessTitle?: string;
  orderSuccessMessage?: string;

  // Categories (التصنيفات)
  categories: CategoryItem[];

  // FAQs (الأسئلة الشائعة)
  faqs: FaqItem[];

  // Shipping & Logistics (الشحن والتوصيل محلياً ودول الخليج)
  enableAsyad?: boolean;
  enableDalilee?: boolean;
  enableOtolocker?: boolean;
  asyadFee: number;
  dalileeFee: number;
  otolockerFee: number;
  deliveryDaysMuscat: string;
  deliveryDaysOther: string;
  customShippingMethods?: CustomShippingMethod[];
  shippingZones?: ShippingCountryZone[];
  gccShippingEnabled?: boolean;
  gccShippingFee?: number;
  gccFreeShippingThreshold?: number;
  gccCarrierName?: string;
  gccDeliveryDays?: string;
  internationalShippingEnabled?: boolean;
  internationalShippingFee?: number;
  internationalCarrierName?: string;
  internationalDeliveryDays?: string;

  // Hero & Frontpage Copy (تخصيص نصوص الواجهة الرئيسية)
  heroBadgeText: string;
  heroTitle: string;
  heroSubtitle: string;
  heroCtaText: string;

  // Social Links
  instagramUrl: string;
  tiktokUrl: string;
  twitterUrl: string;

  // Instagram Bio Link App Tool (تطبيق ورابط الإنستقرام)
  instagramBioTitle: string;
  instagramBioDesc: string;
  instagramHandle: string;
  instagramButtonText: string;

  // Salla Advanced System Settings (نظام سلة المتطور)
  customDomain?: string;
  shortStoreUrl?: string;
  maintenanceMode?: boolean;
  maintenanceMessage?: string;
  stories?: SallaStory[];
  sallaApps?: SallaApp[];

  // New modules: Invoices, Sections, Notifications, Welcome Offer
  invoices: InvoiceSettings;
  sections: SectionVisibility;
  notifications: NotificationSettings;
  welcomeOffer?: WelcomeOfferConfig;
}

