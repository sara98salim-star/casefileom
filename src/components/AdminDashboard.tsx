import React, { useState, useEffect } from 'react';
import { 
  CaseProduct, 
  Order, 
  Coupon, 
  Review, 
  StoreSettings, 
  OrderStatus,
  CaseType,
  DifficultyLevel,
  Expense,
  AbandonedCart,
  CustomerRecord,
  SallaApp,
  ProductBadgeType,
  CustomShippingMethod,
  TrustBadgeIconName,
  TrustBadgeItem,
  HowToPlayStep,
  CategoryItem,
  ShippingCountryZone
} from '../types/store';
import { DEFAULT_SHIPPING_ZONES, FONT_OPTIONS } from '../data/initialData';
import { PWAInstallButton } from './PWAInstallButton';
import { 
  LayoutDashboard, 
  Package, 
  ShoppingBag, 
  Tag, 
  Star, 
  Settings, 
  Plus, 
  Trash2, 
  Edit3, 
  TrendingUp, 
  DollarSign, 
  Users, 
  Truck, 
  ArrowRight, 
  Check, 
  ExternalLink,
  Printer,
  Search,
  SlidersHorizontal,
  X,
  Sparkles,
  ShieldCheck,
  FileText,
  CreditCard,
  Landmark,
  Banknote,
  Copy,
  Download,
  Upload,
  RotateCcw,
  Percent,
  Award,
  Palette,
  Layers,
  HelpCircle,
  MessageCircle,
  Instagram,
  Share2,
  Smartphone,
  CheckCircle2,
  Compass,
  Box,
  Boxes,
  Bell,
  Receipt,
  Wallet,
  Globe,
  Coins,
  Volume2,
  QrCode,
  AlertTriangle,
  ShoppingCart,
  UserCheck,
  Power,
  Store,
  AppWindow,
  Images,
  Cloud,
  LogIn,
  LogOut,
  RefreshCw,
  Lock,
  Target,
  Gift,
  Barcode,
  Calendar,
  Link2,
  Eye,
  EyeOff,
  ArrowUp,
  ArrowDown,
  LayoutTemplate,
  Building2,
  MapPin,
  Send
} from 'lucide-react';
import { auth } from '../firebase';
import { readAndCompressImage, readMultipleImages } from '../utils/imageUpload';
import {
  buildCustomerWhatsappUrl,
  buildInvoiceLink,
  buildWhatsappInvoiceMessage,
  CLOUD_HOST_ORIGIN,
  PUBLIC_CASEFILE_URL,
  formatBankAccountDisplay,
  formatBankAccountNumberInput,
  formatBankIban,
  getCustomerStoreOrigin,
  getEffectiveProductPrice,
  getProductBadgeMeta,
  getShortStoreUrl,
  isProductDiscountExpired,
  normalizeBankAccountDigits,
  playOrderChime
} from '../utils/productHelpers';
import { OmaniRialSymbol, PriceDisplay } from './OmaniRialSymbol';
import { StoreDevicePreview } from './StoreDevicePreview';
import { DEFAULT_WELCOME_OFFER } from './WelcomeOfferModal';
import { RichTextEditor } from './RichTextEditor';
import { formatReadableFirestoreError, sanitizeCouponCode } from '../services/firestoreStore';

export type AdminTabType = 
  | 'overview' 
  | 'orders' 
  | 'abandoned_carts'
  | 'customers'
  | 'products'
  | 'coupons'
  | 'payments'
  | 'shipping'
  | 'expenses'
  | 'templates'
  | 'store_settings'
  | 'faqs'
  | 'settings';

interface AdminDashboardProps {
  products: CaseProduct[];
  orders: Order[];
  coupons: Coupon[];
  reviews: Review[];
  settings: StoreSettings;
  expenses?: Expense[];
  abandonedCarts?: AbandonedCart[];
  customers?: CustomerRecord[];
  sallaApps?: SallaApp[];
  onUpdateSettings: (newSettings: StoreSettings) => Promise<void> | void;
  onAddProduct: (product: CaseProduct) => Promise<void> | void;
  onUpdateProduct?: (product: CaseProduct) => Promise<void> | void;
  onDeleteProduct: (id: string) => Promise<void> | void;
  onDeleteAllProducts?: () => Promise<void> | void;
  onUpdateOrderStatus: (orderId: string, newStatus: OrderStatus, trackingNumber?: string) => Promise<void> | void;
  onAddCoupon: (coupon: Coupon) => Promise<void> | void;
  onDeleteCoupon: (code: string) => Promise<void> | void;
  onReturnToStore: () => void;
  onResetAllData?: () => Promise<void> | void;
  onImportData?: (importedData: any) => Promise<void> | void;
  onAddReview?: (review: Review) => Promise<void> | void;
  onUpdateReview?: (review: Review) => Promise<void> | void;
  onDeleteReview?: (id: string) => Promise<void> | void;
  onAddExpense?: (expense: Expense) => Promise<void> | void;
  onDeleteExpense?: (id: string) => Promise<void> | void;
  onViewInvoice?: (order: Order) => void;
  onRecoverAbandonedCart?: (cartId: string) => void;
  onToggleSallaApp?: (appId: string) => void;
  authReady?: boolean;
  merchantEmail?: string | null;
  isVerifiedAdmin?: boolean;
  onSignInMerchant?: () => Promise<unknown> | void;
  onSignOutMerchant?: () => Promise<unknown> | void;
  onSyncAllToCloud?: () => Promise<void>;
  isCloudSyncing?: boolean;
  cloudSyncNotice?: string | null;
  cloudHasStoreConfig?: boolean;
  onVerifyThawaniOrder?: (order: Order) => Promise<{ paid: boolean; message: string }>;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  products,
  orders,
  coupons,
  reviews,
  settings,
  expenses = [],
  abandonedCarts = [],
  customers = [],
  sallaApps = [],
  onUpdateSettings,
  onAddProduct,
  onUpdateProduct,
  onDeleteProduct,
  onDeleteAllProducts,
  onUpdateOrderStatus,
  onAddCoupon,
  onDeleteCoupon,
  onReturnToStore,
  onResetAllData,
  onImportData,
  onAddReview,
  onUpdateReview,
  onDeleteReview,
  onAddExpense,
  onDeleteExpense,
  onViewInvoice,
  onRecoverAbandonedCart,
  onToggleSallaApp,
  authReady = true,
  merchantEmail = null,
  isVerifiedAdmin = false,
  onSignInMerchant,
  onSignOutMerchant,
  onSyncAllToCloud,
  isCloudSyncing = false,
  cloudSyncNotice = null,
  cloudHasStoreConfig = false,
  onVerifyThawaniOrder
}) => {
  const [activeTab, setActiveTab] = useState<AdminTabType>('overview');
  const [isEditingGoals, setIsEditingGoals] = useState(false);

  // Product state: Add & Edit (starting with type physical/digital, SKU, barcode, related, discount scheduling, qty limits, badge, digital file/url)
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<CaseProduct | null>(null);
  const [newType, setNewType] = useState<CaseType>('physical');
  const [newTitle, setNewTitle] = useState('');
  const [newSubtitle, setNewSubtitle] = useState('');
  const [newSku, setNewSku] = useState('');
  const [newBarcode, setNewBarcode] = useState('');
  const [newPrice, setNewPrice] = useState<number>(14.5);
  const [newDiscountEnabled, setNewDiscountEnabled] = useState(false);
  const [newDiscountType, setNewDiscountType] = useState<'percent' | 'fixed'>('percent');
  const [newDiscountValue, setNewDiscountValue] = useState<number>(15);
  const [newDiscountStartDate, setNewDiscountStartDate] = useState('');
  const [newDiscountEndDate, setNewDiscountEndDate] = useState('');
  const [newStock, setNewStock] = useState<number>(30);
  const [newMinPurchaseQty, setNewMinPurchaseQty] = useState<number>(1);
  const [newMaxPurchaseQty, setNewMaxPurchaseQty] = useState<number>(0);
  const [newProductBadge, setNewProductBadge] = useState<ProductBadgeType>('new');
  const [newCustomBadgeLabel, setNewCustomBadgeLabel] = useState('');
  const [newIsHidden, setNewIsHidden] = useState(false);
  const [newRelatedProductIds, setNewRelatedProductIds] = useState<string[]>([]);
  const [newCategoryIds, setNewCategoryIds] = useState<string[]>([]);
  const [newDigitalDeliveryUrl, setNewDigitalDeliveryUrl] = useState('');
  const [newDigitalFileName, setNewDigitalFileName] = useState('');
  const [newDownloadFileSize, setNewDownloadFileSize] = useState('42 MB PDF + Audio');
  const [newDifficulty, setNewDifficulty] = useState<DifficultyLevel>('متوسط');
  const [newPlaytime, setNewPlaytime] = useState('90 - 120 دقيقة');
  const [newPlayers, setNewPlayers] = useState('1 - 4 لاعبين');
  const [newSummary, setNewSummary] = useState('');
  const [newCrimeDesc, setNewCrimeDesc] = useState('');
  const [newSolution, setNewSolution] = useState('');
  const [newContents, setNewContents] = useState<string[]>([
    'ملف القضية الرسمي مع الأختام المعتمدة',
    'مجموعة الأدلة المادية وصور مسرح الجريمة',
    'استجوابات المشتبه بهم وسجلات المكالمات',
    'ظرف الحل النهائي المختوم بالشمع الأحمر'
  ]);
  const [newContentItemInput, setNewContentItemInput] = useState('');
  const [editContentItemInput, setEditContentItemInput] = useState('');
  const [newHowToPlaySteps, setNewHowToPlaySteps] = useState<HowToPlayStep[]>([
    { title: 'افتح الملف وافحص الأدلة', subtitle: 'اقرأ تقرير مسرح الجريمة والطب الشرعي' },
    { title: 'استجوب المشتبه بهم', subtitle: 'استمع للتسجيلات واكشف تناقض الأقوال' },
    { title: 'قارن البصمات والأوقات', subtitle: 'استبعد الأبرياء وحدد الدافع والسلاح' },
    { title: 'أعلن القاتل وافتح الظرف', subtitle: 'اكسر الشمع الأحمر واقرأ الحل الكامل' }
  ]);
  const [customBadgeTitle, setCustomBadgeTitle] = useState('');
  const [customBadgeSubtitle, setCustomBadgeSubtitle] = useState('');
  const [customBadgeIcon, setCustomBadgeIcon] = useState<TrustBadgeIconName>('Clock');
  const [newImageUrl, setNewImageUrl] = useState('/src/assets/images/product_case_box_deluxe_1793955872923.jpg');
  const [newGalleryImages, setNewGalleryImages] = useState<string[]>([
    '/src/assets/images/product_case_box_deluxe_1793955872923.jpg'
  ]);
  const [newGalleryUrlInput, setNewGalleryUrlInput] = useState('');
  const [editGalleryUrlInput, setEditGalleryUrlInput] = useState('');
  const [confirmDeleteProductId, setConfirmDeleteProductId] = useState<string | null>(null);
  const [confirmDeleteAllProducts, setConfirmDeleteAllProducts] = useState(false);
  const [confirmDeleteExpenseId, setConfirmDeleteExpenseId] = useState<string | null>(null);
  const [confirmFactoryReset, setConfirmFactoryReset] = useState(false);
  const [formErrorNotice, setFormErrorNotice] = useState<string | null>(null);
  const [expenseErrorNotice, setExpenseErrorNotice] = useState<string | null>(null);
  const [backupNotice, setBackupNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [logoPreviewError, setLogoPreviewError] = useState(false);
  const [categoryLabelInput, setCategoryLabelInput] = useState('');
  const [categoryIconInput, setCategoryIconInput] = useState('Tag');
  const [selectedCategoryAssignId, setSelectedCategoryAssignId] = useState<string>(
    () => settings.categories?.find((c) => c.id !== 'all')?.id || ''
  );
  const [categoriesSavedNotice, setCategoriesSavedNotice] = useState(false);
  const [copiedInvoiceOrderId, setCopiedInvoiceOrderId] = useState<string | null>(null);

  // Coupon state: Add & Edit
  const [showAddCouponModal, setShowAddCouponModal] = useState(false);
  const [couponCode, setCouponCode] = useState('');
  const [couponPercent, setCouponPercent] = useState<number>(15);
  const [couponMinPurchase, setCouponMinPurchase] = useState<number>(10);

  // Store Settings state (synced with settings prop) + 8-section Salla sub-navigation
  const [settingsForm, setSettingsForm] = useState<StoreSettings>({ ...settings });
  const publicStoreUrl = getCustomerStoreOrigin(settingsForm.customDomain || settings.customDomain);
  const shortStoreUrl = getShortStoreUrl(settingsForm.shortStoreUrl || settings.shortStoreUrl);
  const directAdminUrl = `${CLOUD_HOST_ORIGIN}/admin`;
  const customAdminUrl = `${publicStoreUrl}/admin`;
  const [settingsSubTab, setSettingsSubTab] = useState<
    'gifts' | 'whatsapp_invoices' | 'maintenance' | 'backup'
  >('gifts');
  const [productSubTab, setProductSubTab] = useState<'list' | 'categories' | 'inventory'>('list');
  const [showInvoiceCustomizer, setShowInvoiceCustomizer] = useState(false);
  const [settingsSavedNotice, setSettingsSavedNotice] = useState(false);
  const [adminActionFeedback, setAdminActionFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [isSavingSettings, setIsSavingSettings] = useState(false);
  const [isMutatingAction, setIsMutatingAction] = useState(false);
  const [editProductError, setEditProductError] = useState<string | null>(null);
  const [couponFormError, setCouponFormError] = useState<string | null>(null);
  const [previewRefreshTick, setPreviewRefreshTick] = useState(0);
  const [bankSavedNotice, setBankSavedNotice] = useState(false);
  const [bankSaveError, setBankSaveError] = useState<string | null>(null);
  const [isSavingBank, setIsSavingBank] = useState(false);
  const [copiedIbanNotice, setCopiedIbanNotice] = useState(false);
  const [thawaniGatewayStatus, setThawaniGatewayStatus] = useState<{
    configured: boolean;
    provider?: 'kushkpay' | 'thawani';
    hasSecretKey: boolean;
    hasPublishableKey: boolean;
    mode: 'live' | 'uat';
  } | null>(null);
  const [copiedWebhookNotice, setCopiedWebhookNotice] = useState(false);
  const [verifyingOrderId, setVerifyingOrderId] = useState<string | null>(null);
  const [thawaniVerifyFeedback, setThawaniVerifyFeedback] = useState<{ type: 'success' | 'info'; text: string } | null>(null);
  const [trackingDrafts, setTrackingDrafts] = useState<Record<string, string>>({});

  // Custom shipping method form state
  const [showAddShippingForm, setShowAddShippingForm] = useState(false);
  const [newShipName, setNewShipName] = useState('');
  const [newShipFee, setNewShipFee] = useState<number>(2.5);
  const [newShipDays, setNewShipDays] = useState('1 - 3 أيام عمل');
  const [newShipRegions, setNewShipRegions] = useState('جميع محافظات السلطنة');
  const [newShipFreeThreshold, setNewShipFreeThreshold] = useState(true);

  // Country-specific shipping zones (Country + Fee + Governorates)
  const [showAddCountryZoneForm, setShowAddCountryZoneForm] = useState(false);
  const [newZoneCountry, setNewZoneCountry] = useState('');
  const [newZoneFee, setNewZoneFee] = useState<number>(3.0);
  const [newZoneGovernorates, setNewZoneGovernorates] = useState('');
  const [newZoneDays, setNewZoneDays] = useState('3 - 5 أيام عمل');
  const [newZoneCarrier, setNewZoneCarrier] = useState('الشحن السريع');
  const [newZoneFreeThreshold, setNewZoneFreeThreshold] = useState<number>(0);

  // Customers CRM & Reviews sub-tab state
  const [customerSubTab, setCustomerSubTab] = useState<'crm' | 'reviews'>('crm');
  const [reviewAuthor, setReviewAuthor] = useState('');
  const [reviewCity, setReviewCity] = useState('مسقط');
  const [reviewProductId, setReviewProductId] = useState(products[0]?.id || '');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewVerified, setReviewVerified] = useState(true);
  const [confirmDeleteReviewId, setConfirmDeleteReviewId] = useState<string | null>(null);

  // Expenses management state
  const [expenseTitle, setExpenseTitle] = useState('');
  const [expenseCategory, setExpenseCategory] = useState<Expense['category']>('طباعة_وتغليف');
  const [expenseAmount, setExpenseAmount] = useState<number>(25.0);
  const [expenseDate, setExpenseDate] = useState(new Date().toISOString().split('T')[0]);
  const [expenseNotes, setExpenseNotes] = useState('');
  const [showAddExpenseModal, setShowAddExpenseModal] = useState(false);

  // Inventory & Stock quick adjustments
  const [inventorySearch, setInventorySearch] = useState('');
  const [inventoryNotice, setInventoryNotice] = useState(false);

  // Portal URL & Notifications
  const [copiedPortalUrl, setCopiedPortalUrl] = useState(false);
  const [copiedKishkLink, setCopiedKishkLink] = useState(false);
  const [copiedShortUrl, setCopiedShortUrl] = useState(false);
  const [isShorteningUrl, setIsShorteningUrl] = useState(false);
  const [targetUrlToShorten, setTargetUrlToShorten] = useState(PUBLIC_CASEFILE_URL);
  const [shortenFeedback, setShortenFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [copiedAdminUrl, setCopiedAdminUrl] = useState(false);
  const [copiedCname, setCopiedCname] = useState(false);
  const [simulatedAlert, setSimulatedAlert] = useState<string | null>(null);
  const [testWhatsappNumber, setTestWhatsappNumber] = useState(settings.whatsapp || '96891234567');
  const [notificationPermission, setNotificationPermission] = useState<NotificationPermission | 'unsupported'>(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
    return Notification.permission;
  });
  const [telegramStatus, setTelegramStatus] = useState<{ loading: boolean; configured: boolean; chatCount: number }>({
    loading: false,
    configured: false,
    chatCount: 0,
  });
  const [telegramTesting, setTelegramTesting] = useState(false);
  const [telegramFeedback, setTelegramFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    if (!isVerifiedAdmin) return;
    let cancelled = false;
    const checkStatus = async () => {
      try {
        const token = await auth.currentUser?.getIdToken();
        if (!token) return;
        setTelegramStatus((prev) => ({ ...prev, loading: true }));
        const res = await fetch('/api/telegram/status', {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = (await res.json().catch(() => null)) as { configured?: boolean; chatCount?: number } | null;
        if (!cancelled && res.ok && data) {
          setTelegramStatus({
            loading: false,
            configured: Boolean(data.configured),
            chatCount: Number(data.chatCount) || 0,
          });
        } else if (!cancelled) {
          setTelegramStatus({ loading: false, configured: false, chatCount: 0 });
        }
      } catch {
        if (!cancelled) setTelegramStatus({ loading: false, configured: false, chatCount: 0 });
      }
    };
    void checkStatus();
    return () => {
      cancelled = true;
    };
  }, [isVerifiedAdmin, activeTab, settingsSubTab]);

  const handleSendTestTelegram = async () => {
    setTelegramTesting(true);
    setTelegramFeedback(null);
    try {
      const token = await auth.currentUser?.getIdToken();
      if (!token) {
        setTelegramFeedback({ type: 'error', text: 'يرجى تسجيل الدخول بحساب التاجر أولاً.' });
        return;
      }
      const res = await fetch('/api/telegram/notify', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ type: 'test' }),
      });
      const data = (await res.json().catch(() => null)) as { ok?: boolean; message?: string } | null;
      if (res.ok && data?.ok) {
        setTelegramFeedback({ type: 'success', text: data.message || 'تم إرسال رسالة التجربة إلى تلغرام بنجاح!' });
        setTelegramStatus((prev) => ({ ...prev, configured: true }));
      } else {
        setTelegramFeedback({
          type: 'error',
          text: data?.message || 'تأكدي من إضافة TELEGRAM_BOT_TOKEN و TELEGRAM_CHAT_ID في Netlify.',
        });
      }
    } catch {
      setTelegramFeedback({ type: 'error', text: 'تعذر الاتصال بخدمة تلغرام حالياً.' });
    } finally {
      setTelegramTesting(false);
    }
  };

  const handleEnableBrowserNotifications = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setSimulatedAlert('متصفحك الحالي لا يدعم إشعارات النظام المباشرة.');
      setTimeout(() => setSimulatedAlert(null), 3500);
      return;
    }
    try {
      const result = await Notification.requestPermission();
      setNotificationPermission(result);
      if (result === 'granted') {
        playOrderChime();
        setSimulatedAlert('تم تفعيل إشعارات الطلبات الفورية بنجاح على هذا الجهاز!');
        if ('serviceWorker' in navigator) {
          navigator.serviceWorker.ready
            .then((reg) =>
              reg.showNotification('ملف قضية | لوحة التحكم', {
                body: 'تم تفعيل تنبيهات الطلبات الجديدة على جهازك بنجاح.',
                icon: '/pwa-192x192.png',
                badge: '/pwa-192x192.png',
              })
            )
            .catch(() => {});
        }
      } else {
        setSimulatedAlert('تم رفض إذن الإشعارات من المتصفح، يمكنك السماح به من إعدادات الموقع.');
      }
      setTimeout(() => setSimulatedAlert(null), 4000);
    } catch {
      setSimulatedAlert('تعذر طلب إذن الإشعارات حالياً.');
      setTimeout(() => setSimulatedAlert(null), 3500);
    }
  };

  const handleGenerateShortStoreUrl = async (targetUrl?: string) => {
    setIsShorteningUrl(true);
    setShortenFeedback(null);
    try {
      const target = (targetUrl || targetUrlToShorten || PUBLIC_CASEFILE_URL).trim();
      const res = await fetch('/api/shorten-url', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: target, alias: 'casefile' }),
      });
      const data = await res.json();
      if (!res.ok || !data?.shortUrl) {
        throw new Error(data?.error || 'تعذر توليد رابط قصير');
      }
      const nextSettings: StoreSettings = {
        ...settingsForm,
        shortStoreUrl: data.shortUrl,
      };
      const savedOk = await persistSettings(nextSettings, `تم توليد وحفظ الرابط القصير: ${data.shortUrl}`);
      if (!savedOk) {
        throw new Error('تعذر حفظ الرابط القصير في قاعدة البيانات السحابية.');
      }
      navigator.clipboard?.writeText(data.shortUrl).catch(() => {});
      setCopiedShortUrl(true);
      setTimeout(() => setCopiedShortUrl(false), 3000);
      setShortenFeedback({
        type: 'success',
        text: `تم توليد وحفظ ونسخ الرابط القصير بنجاح: ${data.shortUrl}`,
      });
      setTimeout(() => setShortenFeedback(null), 5000);
    } catch (err: any) {
      setShortenFeedback({
        type: 'error',
        text: err?.message || 'تعذر الاتصال بخدمة التقصير حالياً، يمكنكِ لصق رابط قصير يدوياً أو استخدام الرابط الحالي.',
      });
      setTimeout(() => setShortenFeedback(null), 5000);
    } finally {
      setIsShorteningUrl(false);
    }
  };

  // Salla Abandoned Carts, Customers, and Apps state
  const [localAbandonedCarts, setLocalAbandonedCarts] = useState<AbandonedCart[]>(abandonedCarts);
  const [localCustomers, setLocalCustomers] = useState<CustomerRecord[]>(customers);
  const [customerSearch, setCustomerSearch] = useState('');
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const handleMerchantSignIn = async () => {
    if (!onSignInMerchant) return;
    setAuthError(null);
    setIsSigningIn(true);
    try {
      await onSignInMerchant();
    } catch (err: any) {
      const code = err?.code || '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setAuthError('تم إغلاق نافذة تسجيل الدخول قبل إتمام المصادقة. حاولي مرة أخرى.');
      } else if (code === 'auth/popup-blocked') {
        setAuthError('المتصفح حظر النافذة المنبثقة. يرجى السماح بالنوافذ المنبثقة ثم المحاولة مرة أخرى.');
      } else {
        setAuthError('تعذر تسجيل الدخول عبر جوجل. يرجى المحاولة مرة أخرى.');
      }
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleMerchantSignOut = async () => {
    if (!onSignOutMerchant) return;
    setAuthError(null);
    try {
      await onSignOutMerchant();
    } catch {
      setAuthError('حدث خطأ أثناء تسجيل الخروج.');
    }
  };

  React.useEffect(() => {
    setLocalAbandonedCarts(abandonedCarts || []);
  }, [abandonedCarts]);

  React.useEffect(() => {
    setLocalCustomers(customers || []);
  }, [customers]);

  // Keep settingsForm in sync if settings changes externally (without overwriting unsaved typing)
  const lastSyncedSettingsJsonRef = React.useRef<string>(JSON.stringify(settings));
  React.useEffect(() => {
    const incomingJson = JSON.stringify(settings);
    if (incomingJson === lastSyncedSettingsJsonRef.current) return;
    const isLocalDirty = JSON.stringify(settingsForm) !== lastSyncedSettingsJsonRef.current;
    lastSyncedSettingsJsonRef.current = incomingJson;
    if (!isLocalDirty) {
      setSettingsForm({ ...settings });
      setLogoPreviewError(false);
    }
  }, [settings]);

  const persistSettings = React.useCallback(
    async (
      nextSettings: StoreSettings,
      successMsg = 'تم حفظ التغييرات في السحابة بنجاح!'
    ): Promise<boolean> => {
      setSettingsForm(nextSettings);
      setAdminActionFeedback(null);
      setIsSavingSettings(true);
      try {
        await onUpdateSettings(nextSettings);
        // Mark synced ONLY AFTER Firestore write succeeds so failed writes never silently revert edits
        lastSyncedSettingsJsonRef.current = JSON.stringify(nextSettings);
        setSettingsSavedNotice(true);
        setTimeout(() => setSettingsSavedNotice(false), 2800);
        setAdminActionFeedback({ type: 'success', text: successMsg });
        setTimeout(() => {
          setAdminActionFeedback((prev) => (prev?.type === 'success' && prev.text === successMsg ? null : prev));
        }, 3500);
        return true;
      } catch (err) {
        const readable = formatReadableFirestoreError(err, 'تعذر حفظ التغييرات في السحابة.');
        console.error('Settings save failed:', err);
        setAdminActionFeedback({ type: 'error', text: readable });
        return false;
      } finally {
        setIsSavingSettings(false);
      }
    },
    [onUpdateSettings]
  );

  const runCloudAction = React.useCallback(
    async (action: () => Promise<void> | void, successMsg?: string): Promise<boolean> => {
      setAdminActionFeedback(null);
      setIsMutatingAction(true);
      try {
        await action();
        if (successMsg) {
          setAdminActionFeedback({ type: 'success', text: successMsg });
          setTimeout(() => {
            setAdminActionFeedback((prev) => (prev?.type === 'success' && prev.text === successMsg ? null : prev));
          }, 3200);
        }
        return true;
      } catch (err) {
        const readable = formatReadableFirestoreError(err, 'تعذر تنفيذ العملية وحفظها في السحابة.');
        console.error('Admin cloud action failed:', err);
        setAdminActionFeedback({ type: 'error', text: readable });
        return false;
      } finally {
        setIsMutatingAction(false);
      }
    },
    []
  );

  const [isCheckingThawani, setIsCheckingThawani] = useState(false);

  const refreshThawaniStatus = React.useCallback(() => {
    setIsCheckingThawani(true);
    fetch('/api/thawani/status')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data && typeof data.configured === 'boolean') {
          setThawaniGatewayStatus({
            configured: data.configured,
            provider: data.provider === 'kushkpay' ? 'kushkpay' : 'thawani',
            hasSecretKey: Boolean(data.hasSecretKey),
            hasPublishableKey: Boolean(data.hasPublishableKey),
            mode: data.mode === 'uat' ? 'uat' : 'live',
          });
        }
      })
      .catch(() => {})
      .finally(() => setIsCheckingThawani(false));
  }, []);

  // Check Thawani Pay / Kashk Pay server secret configuration status
  React.useEffect(() => {
    refreshThawaniStatus();
  }, [activeTab, refreshThawaniStatus]);

  // Financial calculations
  const totalExpenses = (expenses || []).reduce((sum, e) => sum + e.amount, 0);
  const totalSales = orders.reduce((sum, o) => sum + o.total, 0);
  const netProfit = totalSales - totalExpenses;
  const profitMargin = totalSales > 0 ? ((netProfit / totalSales) * 100).toFixed(1) : '0.0';

  // Calculate high-level KPIs
  const totalOrdersCount = orders.length;
  const avgOrderValue = totalOrdersCount > 0 ? (totalSales / totalOrdersCount) : 0;
  const pendingOrders = orders.filter(o => o.status === 'processing' || o.status === 'new').length;
  const uniqueCustomersCount = Math.max(
    customers.length,
    new Set(orders.map((o) => (o.customer.phone || o.customer.email || o.customer.fullName).trim()).filter(Boolean)).size
  );

  const TAB_LABELS: Record<AdminTabType, string> = {
    overview: 'الرئيسية والتقارير',
    orders: 'إدارة الطلبات',
    abandoned_carts: 'السلات المتروكة',
    customers: 'العملاء والتقييمات',
    products: 'المنتجات والمخزون',
    coupons: 'العروض والولاء',
    payments: 'الدفع والعملة',
    shipping: 'الشحن والتوصيل',
    expenses: 'المصروفات والأرباح',
    templates: 'التصميم والمظهر',
    store_settings: 'إعدادات المتجر',
    faqs: 'الأسئلة الشائعة',
    settings: 'الإعدادات والصيانة'
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newSummary.trim()) {
      setFormErrorNotice('يرجى كتابة اسم القضية والملخص القصير');
      return;
    }
    setFormErrorNotice(null);

    const galleryList = newGalleryImages.length > 0 ? newGalleryImages : [newImageUrl];
    const mainCover = galleryList[0] || newImageUrl;
    const generatedSku = newSku.trim() || `MQ-${newType === 'physical' ? 'BOX' : 'DIG'}-${Math.floor(100 + Math.random() * 900)}`;

    const newCase: CaseProduct = {
      id: `case-${Date.now()}`,
      sku: generatedSku,
      barcode: newBarcode.trim() || undefined,
      title: newTitle.trim(),
      subtitle: newSubtitle.trim() || (newType === 'physical' ? 'صندوق أدلة شحن فاخر' : 'ملف رقمي فوري'),
      type: newType,
      price: Math.max(0, Number(newPrice) || 0),
      discountEnabled: newDiscountEnabled,
      discountType: newDiscountType,
      discountValue: newDiscountEnabled ? Math.max(0, Number(newDiscountValue) || 0) : 0,
      discountStartDate: newDiscountEnabled && newDiscountStartDate ? newDiscountStartDate : undefined,
      discountEndDate: newDiscountEnabled && newDiscountEndDate ? newDiscountEndDate : undefined,
      minPurchaseQty: Math.max(1, Math.round(Number(newMinPurchaseQty) || 1)),
      maxPurchaseQty: Math.max(0, Math.round(Number(newMaxPurchaseQty) || 0)),
      productBadge: newProductBadge,
      customBadgeLabel: newProductBadge === 'custom' && newCustomBadgeLabel.trim() ? newCustomBadgeLabel.trim() : undefined,
      isHidden: newIsHidden,
      relatedProductIds: newRelatedProductIds,
      categoryIds: newCategoryIds,
      digitalDeliveryUrl: newType === 'digital' && newDigitalDeliveryUrl.trim() ? newDigitalDeliveryUrl.trim() : undefined,
      digitalFileName: newType === 'digital' && newDigitalFileName.trim() ? newDigitalFileName.trim() : undefined,
      downloadFileSize: newType === 'digital' && newDownloadFileSize.trim() ? newDownloadFileSize.trim() : undefined,
      difficulty: newDifficulty,
      playtime: newPlaytime,
      playersCount: newPlayers,
      ageRating: '+16',
      rating: 5.0,
      reviewsCount: 1,
      stock: newType === 'physical' ? Math.max(0, Math.round(Number(newStock) || 0)) : 999,
      isFeatured: newProductBadge === 'featured',
      isBestSeller: newProductBadge === 'bestseller',
      imageUrl: mainCover,
      galleryImages: galleryList,
      summary: newSummary.trim(),
      crimeDescription: newCrimeDesc.trim() || newSummary.trim(),
      contents: [],
      howToPlaySteps: newHowToPlaySteps.filter((st) => st.title.trim().length > 0),
      evidenceList: [
        {
          id: 'ev-auto-1',
          title: 'تقرير فحص مسرح الحادثة الأولي',
          category: 'وثيقة',
          description: 'تم رصد آثار دماء جزئية وأدوات مشبوهة بموقع الحادث.'
        }
      ],
      suspects: [
        {
          id: 'susp-auto-1',
          name: 'المشتبه به الأول',
          role: 'شخص ذو صلة مباشرة بالضحية',
          age: 36,
          alibi: 'يدعي تواجده بمكان آخر وقت وقوع الجريمة.',
          motive: 'خلافات مالية وشخصية قديمة.',
          isCulprit: true,
          statement: 'لم أكن موجوداً وقت الحادثة ولا أعلم شيئاً.'
        }
      ],
      solutionExplanation: newSolution.trim() || 'تم كشف تناقض حجة الغياب عبر كاميرات المراقبة وتطابق البصمات.',
      tags: ['قضية جديدة', newType === 'physical' ? 'شحن ورقي' : 'ملف رقمي']
    };

    try {
      await onAddProduct(newCase);
    } catch (err) {
      setFormErrorNotice(formatReadableFirestoreError(err, 'تعذر حفظ المنتج الجديد في السحابة.'));
      return;
    }

    setAdminActionFeedback({ type: 'success', text: `تم إضافة وحفظ "${newCase.title}" في المتجر!` });
    setShowAddModal(false);
    // Reset form
    setNewType('physical');
    setNewTitle('');
    setNewSubtitle('');
    setNewSku('');
    setNewBarcode('');
    setNewDiscountEnabled(false);
    setNewDiscountStartDate('');
    setNewDiscountEndDate('');
    setNewMinPurchaseQty(1);
    setNewMaxPurchaseQty(0);
    setNewProductBadge('new');
    setNewCustomBadgeLabel('');
    setNewIsHidden(false);
    setNewRelatedProductIds([]);
    setNewCategoryIds([]);
    setNewDigitalDeliveryUrl('');
    setNewDigitalFileName('');
    setNewSummary('');
    setNewCrimeDesc('');
    setNewSolution('');
    setNewContents([
      'ملف القضية الرسمي مع الأختام المعتمدة',
      'مجموعة الأدلة المادية وصور مسرح الجريمة',
      'استجوابات المشتبه بهم وسجلات المكالمات',
      'ظرف الحل النهائي المختوم بالشمع الأحمر'
    ]);
    setNewContentItemInput('');
    setNewHowToPlaySteps([
      { title: 'افتح الملف وافحص الأدلة', subtitle: 'اقرأ تقرير مسرح الجريمة والطب الشرعي' },
      { title: 'استجوب المشتبه بهم', subtitle: 'استمع للتسجيلات واكشف تناقض الأقوال' },
      { title: 'قارن البصمات والأوقات', subtitle: 'استبعد الأبرياء وحدد الدافع والسلاح' },
      { title: 'أعلن القاتل وافتح الظرف', subtitle: 'اكسر الشمع الأحمر واقرأ الحل الكامل' }
    ]);
    setNewGalleryImages(['/src/assets/images/product_case_box_deluxe_1793955872923.jpg']);
    setNewGalleryUrlInput('');
  };

  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    setCouponFormError(null);
    const cleanedCode = sanitizeCouponCode(couponCode);
    if (!cleanedCode || cleanedCode.length < 2) {
      setCouponFormError('يرجى كتابة كود خصم بالحروف الإنجليزية والأرقام فقط بدون مسافات أو رموز (مثال: OMAN20).');
      return;
    }

    const newCoupon: Coupon = {
      code: cleanedCode,
      discountPercent: Math.max(1, Math.min(95, Number(couponPercent) || 10)),
      minPurchase: Math.max(0, Number(couponMinPurchase) || 0),
      isActive: true,
      usageCount: 0,
      expiryDate: '2026-12-31'
    };

    try {
      await onAddCoupon(newCoupon);
      setShowAddCouponModal(false);
      setCouponCode('');
      setCouponFormError(null);
      setAdminActionFeedback({ type: 'success', text: `تم إنشاء وتفعيل كود الخصم (${newCoupon.code}) بنجاح!` });
    } catch (err) {
      setCouponFormError(formatReadableFirestoreError(err, 'تعذر حفظ كود الخصم في السحابة.'));
    }
  };

  const handleSaveBankSettings = async () => {
    setBankSaveError(null);
    setBankSavedNotice(false);
    setAdminActionFeedback(null);

    const primaryDigits = normalizeBankAccountDigits(settingsForm.bankAccountNumber);
    if (settingsForm.enableBankTransfer && primaryDigits.length !== 16) {
      const msg = `رقم الحساب البنكي يجب أن يتكون من 16 رقماً (كل 4 أرقام مع بعض، مثال: 0315 0987 6540 1001). المدخل حالياً: ${primaryDigits.length} رقم.`;
      setBankSaveError(msg);
      return;
    }

    const bank2Digits = normalizeBankAccountDigits(settingsForm.bank2AccountNumber || '');
    if (settingsForm.enableBank2 && (settingsForm.bank2AccountNumber || '').trim() && bank2Digits.length !== 16) {
      const msg = `رقم الحساب البنكي الثاني يجب أن يتكون من 16 رقماً (كل 4 أرقام مع بعض). المدخل حالياً: ${bank2Digits.length} رقم.`;
      setBankSaveError(msg);
      return;
    }

    const formattedPrimary = primaryDigits.length > 0
      ? formatBankAccountNumberInput(primaryDigits)
      : (settingsForm.bankAccountNumber || '').trim();
    const formattedBank2 = bank2Digits.length > 0
      ? formatBankAccountNumberInput(bank2Digits)
      : (settingsForm.bank2AccountNumber || '').trim();

    const normalizedPrimaryIban = formatBankIban(settingsForm.bankIban);
    const normalizedBank2Iban = formatBankIban(settingsForm.bank2Iban);
    const normalizedPhone = (settingsForm.bankTransferPhone || '').trim();

    const normalizedSettings: StoreSettings = {
      ...settingsForm,
      bankAccountNumber: formattedPrimary,
      bankIban: normalizedPrimaryIban,
      bankTransferPhone: normalizedPhone,
      bank2AccountNumber: formattedBank2,
      bank2Iban: normalizedBank2Iban,
    };

    setSettingsForm(normalizedSettings);
    setIsSavingBank(true);
    try {
      await onUpdateSettings(normalizedSettings);
      lastSyncedSettingsJsonRef.current = JSON.stringify(normalizedSettings);
      setBankSavedNotice(true);
      setTimeout(() => setBankSavedNotice(false), 3500);
      setAdminActionFeedback({ type: 'success', text: 'تم حفظ بيانات الحساب البنكي وطرق الدفع بنجاح!' });
    } catch (err: any) {
      console.error('Bank settings save failed:', err);
      const readable = formatReadableFirestoreError(
        err,
        'تعذر حفظ بيانات البنك في السحابة. تأكدي من تسجيل الدخول بحساب التاجر المعتمد واتصال الإنترنت ثم حاولي مرة أخرى.'
      );
      setBankSaveError(readable);
      setAdminActionFeedback({ type: 'error', text: readable });
    } finally {
      setIsSavingBank(false);
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F7F7F7] flex items-center justify-center p-6">
        <div className="bg-white border border-[#E9EDF3] rounded-2xl p-8 max-w-md w-full text-center shadow-sm space-y-4">
          <div className="w-12 h-12 rounded-xl bg-[#b51a00]/10 text-[#b51a00] flex items-center justify-center mx-auto">
            <Cloud className="w-6 h-6" />
          </div>
          <h2 className="font-heading text-lg font-bold text-[#0B1220]">جاري التحقق من جلسة التاجر...</h2>
          <p className="text-xs text-[#556070]">يتم الآن الاتصال بسحابة متجر {settings.storeName}</p>
        </div>
      </div>
    );
  }

  if (onSignInMerchant && !isVerifiedAdmin) {
    return (
      <div className="min-h-screen bg-[#F7F7F7] flex items-center justify-center p-4 sm:p-6">
        <div className="bg-white border border-[#E9EDF3] rounded-2xl p-6 sm:p-8 max-w-lg w-full shadow-sm space-y-6 text-center">
          <div className="flex flex-col items-center gap-3">
            {settings.storeLogoUrl ? (
              <div className="w-16 h-16 rounded-xl border border-[#E9EDF3] overflow-hidden bg-white">
                <img src={settings.storeLogoUrl} alt={settings.storeName} className="w-full h-full object-cover" />
              </div>
            ) : (
              <div className="w-16 h-16 rounded-xl bg-[#b51a00] text-white flex items-center justify-center font-black text-xl">
                ملف
              </div>
            )}
            <div className="inline-flex items-center gap-1.5 text-[#b51a00] text-xs font-bold">
              <Lock className="w-3.5 h-3.5" />
              <span>لوحة تحكم التاجر المحمية</span>
            </div>
          </div>

          <div className="space-y-2">
            <h1 className="font-heading text-xl font-bold text-[#0B1220]">تسجيل دخول تاجر {settings.storeName}</h1>
            <p className="text-xs text-[#556070] leading-relaxed">
              سجّلي الدخول بحساب المتجر المعتمد (<span className="font-mono font-bold text-[#b51a00]" dir="ltr">sara98salim@gmail.com</span>) لإدارة المنتجات والطلبات والشعار ونشر التحديثات مباشرة للزبائن.
            </p>
          </div>

          {merchantEmail && (
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-right space-y-2">
              <div className="text-xs font-bold text-amber-900 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                <span>هذا الحساب غير مصرح له بإدارة متجر ملف قضية</span>
              </div>
              <p className="text-[11px] text-amber-800">
                أنتِ مسجلة حالياً بحساب: <strong className="font-mono" dir="ltr">{merchantEmail}</strong>
              </p>
              <button
                type="button"
                onClick={handleMerchantSignOut}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-amber-300 text-amber-900 hover:bg-amber-100 text-xs font-bold transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>تسجيل الخروج والتبديل لحساب آخر</span>
              </button>
            </div>
          )}

          {authError && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold">
              {authError}
            </div>
          )}

          <div className="space-y-3 pt-1">
            <button
              type="button"
              disabled={isSigningIn}
              onClick={handleMerchantSignIn}
              className="w-full py-3.5 px-5 rounded-xl bg-[#b51a00] hover:bg-[#831100] disabled:opacity-60 text-white font-bold text-sm flex items-center justify-center gap-2.5 transition-colors cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              <span>{isSigningIn ? 'جاري فتح نافذة جوجل...' : 'تسجيل الدخول بحساب جوجل (للتاجر)'}</span>
            </button>

            <button
              type="button"
              onClick={onReturnToStore}
              className="w-full py-3 px-4 rounded-xl bg-[#F7F7F7] hover:bg-[#E9EDF3] text-[#0B1220] font-semibold text-xs flex items-center justify-center gap-2 transition-colors border border-[#E9EDF3] cursor-pointer"
            >
              <span>العودة إلى واجهة المتجر</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <PWAInstallButton variant="secondary" fullWidth showFallbackGuide />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F7F7F7] text-[#0B1220] flex flex-col md:flex-row">
      
      {/* Kushk-Style Merchant Sidebar */}
      <aside className="w-full md:w-64 bg-white border-b md:border-b-0 md:border-l border-[#E9EDF3] p-4 space-y-5 shrink-0 flex flex-col">
        
        {/* Brand identity */}
        <div className="flex items-center justify-between pb-4 border-b border-[#E9EDF3]">
          <div className="flex items-center gap-2.5 min-w-0">
            {settings.storeLogoUrl ? (
              <div className="w-9 h-9 rounded-lg bg-white border border-[#E9EDF3] overflow-hidden flex items-center justify-center shrink-0">
                <img src={settings.storeLogoUrl} alt={settings.storeName} className="w-full h-full object-cover" />
              </div>
            ) : (
              <div className="w-9 h-9 rounded-lg bg-[#b51a00] flex items-center justify-center text-white font-black text-sm shrink-0">
                ملف
              </div>
            )}
            <div className="min-w-0">
              <div className="font-heading text-sm font-bold text-[#0B1220] truncate">{settings.storeName}</div>
              <div className="text-[11px] text-[#b51a00] font-semibold">إدارة المتجر</div>
            </div>
          </div>
          <button
            type="button"
            onClick={onReturnToStore}
            className="p-2 rounded-lg bg-[#F7F7F7] text-[#556070] hover:text-[#0B1220] hover:bg-[#E9EDF3] transition-colors cursor-pointer shrink-0"
            title="معاينة المتجر"
          >
            <ExternalLink className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation items */}
        <nav className="space-y-5 text-xs font-semibold flex-1">

          {/* Group 1: المبيعات والطلبات */}
          <div className="space-y-1">
            <div className="px-2.5 py-1 text-[11px] font-bold text-[#556070]">
              المبيعات والطلبات
            </div>

            <button
              type="button"
              onClick={() => setActiveTab('overview')}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg transition-colors cursor-pointer ${
                activeTab === 'overview'
                  ? 'bg-[#b51a00] text-white font-bold'
                  : 'text-[#556070] hover:text-[#0B1220] hover:bg-[#F7F7F7]'
              }`}
            >
              <LayoutDashboard className="w-4 h-4 shrink-0" />
              <span>الرئيسية والتقارير</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('orders')}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg transition-colors cursor-pointer ${
                activeTab === 'orders'
                  ? 'bg-[#b51a00] text-white font-bold'
                  : 'text-[#556070] hover:text-[#0B1220] hover:bg-[#F7F7F7]'
              }`}
            >
              <ShoppingBag className="w-4 h-4 shrink-0" />
              <div className="flex-1 flex justify-between items-center">
                <span>الطلبات</span>
                <span className={`text-[11px] px-1.5 py-0.5 rounded tabular-nums font-bold ${
                  activeTab === 'orders' ? 'bg-white/20 text-white' : pendingOrders > 0 ? 'bg-[#b51a00]/10 text-[#b51a00]' : 'text-[#556070]'
                }`}>
                  {orders.length}
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('abandoned_carts')}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg transition-colors cursor-pointer ${
                activeTab === 'abandoned_carts'
                  ? 'bg-[#b51a00] text-white font-bold'
                  : 'text-[#556070] hover:text-[#0B1220] hover:bg-[#F7F7F7]'
              }`}
            >
              <ShoppingCart className="w-4 h-4 shrink-0" />
              <div className="flex-1 flex justify-between items-center">
                <span>السلات المتروكة</span>
                <span className={`text-[11px] tabular-nums ${
                  activeTab === 'abandoned_carts' ? 'text-white/90' : 'text-[#556070]'
                }`}>
                  {localAbandonedCarts.length}
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('customers')}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg transition-colors cursor-pointer ${
                activeTab === 'customers'
                  ? 'bg-[#b51a00] text-white font-bold'
                  : 'text-[#556070] hover:text-[#0B1220] hover:bg-[#F7F7F7]'
              }`}
            >
              <Users className="w-4 h-4 shrink-0" />
              <div className="flex-1 flex justify-between items-center">
                <span>العملاء والتقييمات</span>
                <span className={`text-[11px] tabular-nums ${
                  activeTab === 'customers' ? 'text-white/90' : 'text-[#556070]'
                }`}>
                  {localCustomers.length}
                </span>
              </div>
            </button>
          </div>

          {/* Group 2: المتجر والعمليات */}
          <div className="space-y-1">
            <div className="px-2.5 py-1 text-[11px] font-bold text-[#556070]">
              المتجر والعمليات
            </div>

            <button
              type="button"
              onClick={() => setActiveTab('products')}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg transition-colors cursor-pointer ${
                activeTab === 'products'
                  ? 'bg-[#b51a00] text-white font-bold'
                  : 'text-[#556070] hover:text-[#0B1220] hover:bg-[#F7F7F7]'
              }`}
            >
              <Package className="w-4 h-4 shrink-0" />
              <div className="flex-1 flex justify-between items-center">
                <span>المنتجات والمخزون</span>
                <span className={`text-[11px] tabular-nums ${
                  activeTab === 'products' ? 'text-white/90' : 'text-[#556070]'
                }`}>
                  {products.length}
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('coupons')}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg transition-colors cursor-pointer ${
                activeTab === 'coupons'
                  ? 'bg-[#b51a00] text-white font-bold'
                  : 'text-[#556070] hover:text-[#0B1220] hover:bg-[#F7F7F7]'
              }`}
            >
              <Tag className="w-4 h-4 shrink-0" />
              <div className="flex-1 flex justify-between items-center">
                <span>العروض والولاء</span>
                <span className={`text-[11px] tabular-nums ${
                  activeTab === 'coupons' ? 'text-white/90' : 'text-[#556070]'
                }`}>
                  {coupons.length}
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('payments')}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg transition-colors cursor-pointer ${
                activeTab === 'payments'
                  ? 'bg-[#b51a00] text-white font-bold'
                  : 'text-[#556070] hover:text-[#0B1220] hover:bg-[#F7F7F7]'
              }`}
            >
              <CreditCard className="w-4 h-4 shrink-0" />
              <span>الدفع والعملة</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('shipping')}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg transition-colors cursor-pointer ${
                activeTab === 'shipping'
                  ? 'bg-[#b51a00] text-white font-bold'
                  : 'text-[#556070] hover:text-[#0B1220] hover:bg-[#F7F7F7]'
              }`}
            >
              <Truck className="w-4 h-4 shrink-0" />
              <span>الشحن والتوصيل</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('expenses')}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg transition-colors cursor-pointer ${
                activeTab === 'expenses'
                  ? 'bg-[#b51a00] text-white font-bold'
                  : 'text-[#556070] hover:text-[#0B1220] hover:bg-[#F7F7F7]'
              }`}
            >
              <Wallet className="w-4 h-4 shrink-0" />
              <div className="flex-1 flex justify-between items-center">
                <span>المصروفات والأرباح</span>
                <span className={`text-[11px] font-mono tabular-nums ${
                  activeTab === 'expenses' ? 'text-white/90' : 'text-emerald-700'
                }`}>
                  {netProfit.toFixed(1)}
                </span>
              </div>
            </button>
          </div>

          {/* Group 3: المظهر والمحتوى */}
          <div className="space-y-1">
            <div className="px-2.5 py-1 text-[11px] font-bold text-[#556070]">
              المظهر والمحتوى
            </div>

            <button
              type="button"
              onClick={() => setActiveTab('templates')}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg transition-colors cursor-pointer ${
                activeTab === 'templates'
                  ? 'bg-[#b51a00] text-white font-bold'
                  : 'text-[#556070] hover:text-[#0B1220] hover:bg-[#F7F7F7]'
              }`}
            >
              <LayoutTemplate className="w-4 h-4 shrink-0" />
              <span>التصميم والمظهر</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('faqs')}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg transition-colors cursor-pointer ${
                activeTab === 'faqs'
                  ? 'bg-[#b51a00] text-white font-bold'
                  : 'text-[#556070] hover:text-[#0B1220] hover:bg-[#F7F7F7]'
              }`}
            >
              <HelpCircle className="w-4 h-4 shrink-0" />
              <span>الأسئلة الشائعة</span>
            </button>
          </div>

          {/* Group 4: إعدادات المتجر */}
          <div className="space-y-1">
            <div className="px-2.5 py-1 text-[11px] font-bold text-[#556070]">
              إدارة المتجر
            </div>

            <button
              type="button"
              onClick={() => setActiveTab('store_settings')}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg transition-colors cursor-pointer ${
                activeTab === 'store_settings'
                  ? 'bg-[#b51a00] text-white font-bold'
                  : 'text-[#556070] hover:text-[#0B1220] hover:bg-[#F7F7F7]'
              }`}
            >
              <Store className="w-4 h-4 shrink-0" />
              <span>إعدادات المتجر</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('settings')}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg transition-colors cursor-pointer ${
                activeTab === 'settings'
                  ? 'bg-[#b51a00] text-white font-bold'
                  : 'text-[#556070] hover:text-[#0B1220] hover:bg-[#F7F7F7]'
              }`}
            >
              <Settings className="w-4 h-4 shrink-0" />
              <div className="flex-1 flex justify-between items-center">
                <span>الإعدادات والصيانة</span>
                {settingsForm.maintenanceMode && (
                  <span className="text-[10px] font-bold text-amber-600">صيانة</span>
                )}
              </div>
            </button>
          </div>

        </nav>

        {/* Fast Return to Front Store & Sign out */}
        <div className="pt-4 border-t border-[#E9EDF3] space-y-2">
          <button
            type="button"
            onClick={onReturnToStore}
            className="w-full py-2.5 px-3 rounded-lg bg-[#F7F7F7] hover:bg-[#E9EDF3] text-[#0B1220] font-bold text-xs flex items-center justify-center gap-2 transition-colors border border-[#E9EDF3] cursor-pointer"
          >
            <span>معاينة واجهة المتجر</span>
            <ArrowRight className="w-4 h-4" />
          </button>
          {isVerifiedAdmin && onSignOutMerchant && (
            <button
              type="button"
              onClick={handleMerchantSignOut}
              className="w-full py-2 px-3 rounded-lg bg-white hover:bg-red-50 text-[#556070] hover:text-[#b51a00] font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors border border-[#E9EDF3] cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>تسجيل خروج</span>
            </button>
          )}
        </div>

      </aside>

      {/* Main Admin Area */}
      <main className="flex-1 overflow-y-auto">
        {/* Clean Kushk Top Workspace Bar (Breadcrumb + Sync + Primary Actions) */}
        <header className="sticky top-0 z-20 bg-white border-b border-[#E9EDF3] px-4 sm:px-8 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="text-xs text-[#556070] flex items-center gap-1.5 truncate">
              <span className="font-semibold text-[#0B1220]">{settings.storeName}</span>
              <span aria-hidden="true">/</span>
              <span className="font-bold text-[#b51a00]">{TAB_LABELS[activeTab]}</span>
            </div>
            {isVerifiedAdmin && (
              <span className="hidden sm:inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>متزامن مع السحابة</span>
                {merchantEmail && (
                  <span className="text-[#556070] font-mono" dir="ltr">· {merchantEmail}</span>
                )}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            <PWAInstallButton variant="secondary" />
            {onSyncAllToCloud && isVerifiedAdmin && (
              <button
                type="button"
                disabled={isCloudSyncing}
                onClick={() => onSyncAllToCloud()}
                className="px-3.5 py-2 rounded-lg bg-[#b51a00] hover:bg-[#831100] disabled:opacity-60 text-white font-semibold text-xs flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isCloudSyncing ? 'animate-spin' : ''}`} />
                <span>{isCloudSyncing ? 'جاري النشر...' : 'نشر ومزامنة المتجر'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onReturnToStore}
              className="px-3.5 py-2 rounded-lg bg-[#F7F7F7] hover:bg-[#E9EDF3] border border-[#E9EDF3] text-[#0B1220] font-semibold text-xs flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>زيارة المتجر</span>
            </button>
          </div>
        </header>

        <div className="p-4 sm:p-8 max-w-7xl mx-auto space-y-6">

        {cloudSyncNotice && (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-xl px-4 py-3 text-xs font-semibold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{cloudSyncNotice}</span>
          </div>
        )}

        {adminActionFeedback && (
          <div
            className={`rounded-xl px-4 py-3 text-xs font-bold flex flex-wrap items-center justify-between gap-3 border ${
              adminActionFeedback.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-red-50 border-red-300 text-red-900'
            }`}
          >
            <div className="flex items-center gap-2 min-w-0 flex-1">
              {adminActionFeedback.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-red-700 shrink-0" />
              )}
              <span>{adminActionFeedback.text}</span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {adminActionFeedback.type === 'error' &&
                onSignInMerchant &&
                (adminActionFeedback.text.includes('صلاحيات') ||
                  adminActionFeedback.text.includes('تسجيل الدخول') ||
                  adminActionFeedback.text.includes('تم رفض الحفظ')) && (
                  <button
                    type="button"
                    disabled={isSigningIn}
                    onClick={async () => {
                      await handleMerchantSignIn();
                      setAdminActionFeedback(null);
                    }}
                    className="px-3 py-1.5 rounded-lg bg-red-800 hover:bg-red-900 text-white text-[11px] font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                  >
                    <RefreshCw className={`w-3 h-3 ${isSigningIn ? 'animate-spin' : ''}`} />
                    <span>{isSigningIn ? 'جاري التحديث...' : 'تحديث جلسة التاجر'}</span>
                  </button>
                )}
              <button
                type="button"
                onClick={() => setAdminActionFeedback(null)}
                className="text-current opacity-70 hover:opacity-100 cursor-pointer p-1"
                aria-label="إغلاق التنبيه"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
        
        {/* TAB 1: OVERVIEW & REPORTS */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="font-heading text-2xl font-bold text-[#0B1220]">لوحة تحكم المتجر</h2>
                <p className="text-xs text-[#556070] mt-1">مبيعاتك، طلباتك، مخزونك، وتخصيص متجرك في مكان واحد.</p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('products');
                    setShowAddModal(true);
                  }}
                  className="px-4 py-2 rounded-lg bg-[#b51a00] hover:bg-[#831100] text-white font-semibold text-xs flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-4 h-4" />
                  <span>إضافة قضية جديدة</span>
                </button>
              </div>
            </div>

            {/* Quick Short Store Link Bar */}
            <div className="p-4 rounded-xl bg-white border border-[#E9EDF3] flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-[#b51a00]/10 text-[#b51a00] flex items-center justify-center shrink-0">
                  <Link2 className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs font-bold text-[#0B1220]">رابط المتجر المباشر للعملاء (يفتح على طول بدون إعادة توجيه أو لوحة تحكم)</div>
                  <p className="text-[11px] text-[#556070] mt-0.5">
                    انسخي الرابط وشاركيه في الإنستقرام والواتساب — يفتح صفحة المتجر مباشرة
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span
                  dir="ltr"
                  className="px-3 py-2 rounded-lg bg-[#F7F7F7] border border-[#E9EDF3] font-mono font-bold text-xs text-[#b51a00] select-all"
                >
                  {shortStoreUrl}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(shortStoreUrl);
                    setCopiedShortUrl(true);
                    setTimeout(() => setCopiedShortUrl(false), 2500);
                  }}
                  className="px-4 py-2 rounded-lg bg-[#b51a00] hover:bg-[#831100] text-white font-semibold text-xs flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                >
                  {copiedShortUrl ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedShortUrl ? 'تم النسخ' : 'نسخ الرابط'}</span>
                </button>
                <a
                  href={shortStoreUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-2 rounded-lg bg-[#0B1220] hover:bg-[#1e293b] text-white font-semibold text-xs flex items-center gap-1.5 transition-colors whitespace-nowrap"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>فتح</span>
                </a>
                <button
                  type="button"
                  onClick={() => setActiveTab('store_settings')}
                  className="px-3 py-2 rounded-lg bg-[#F7F7F7] hover:bg-[#E9EDF3] border border-[#E9EDF3] text-[#0B1220] font-semibold text-xs transition-colors cursor-pointer whitespace-nowrap"
                >
                  إدارة الرابط
                </button>
              </div>
            </div>

            {/* KPI Metric Cards (Real Computed Figures + Tabular Numerals) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              
              <div className="p-5 rounded-xl bg-white border border-[#E9EDF3] space-y-2">
                <div className="flex items-center justify-between text-[#556070] text-xs font-semibold">
                  <span>إجمالي المبيعات</span>
                  <DollarSign className="w-4 h-4 text-emerald-600" />
                </div>
                <div className="text-2xl font-bold text-[#0B1220] tabular-nums">
                  {totalSales.toFixed(3)} <span className="text-xs text-[#b51a00] font-bold">ر.ع</span>
                </div>
                <div className="text-[11px] text-[#556070] tabular-nums">
                  صافي الأرباح: <strong className="text-emerald-700">{netProfit.toFixed(3)} ر.ع</strong> ({profitMargin}%)
                </div>
              </div>

              <div className="p-5 rounded-xl bg-white border border-[#E9EDF3] space-y-2">
                <div className="flex items-center justify-between text-[#556070] text-xs font-semibold">
                  <span>الطلبات المسجلة</span>
                  <ShoppingBag className="w-4 h-4 text-[#b51a00]" />
                </div>
                <div className="text-2xl font-bold text-[#0B1220] tabular-nums">
                  {totalOrdersCount} <span className="text-xs text-[#556070] font-medium">طلب</span>
                </div>
                <div className="text-[11px] text-[#556070] tabular-nums">
                  {pendingOrders} طلب قيد التجهيز والمراجعة
                </div>
              </div>

              <div className="p-5 rounded-xl bg-white border border-[#E9EDF3] space-y-2">
                <div className="flex items-center justify-between text-[#556070] text-xs font-semibold">
                  <span>متوسط قيمة الطلب</span>
                  <SlidersHorizontal className="w-4 h-4 text-[#0B1220]" />
                </div>
                <div className="text-2xl font-bold text-[#0B1220] tabular-nums">
                  {avgOrderValue.toFixed(3)} <span className="text-xs text-[#b51a00] font-bold">ر.ع</span>
                </div>
                <div className="text-[11px] text-[#556070] tabular-nums">
                  من إجمالي {products.length} منتج وقضية
                </div>
              </div>

              <div className="p-5 rounded-xl bg-white border border-[#E9EDF3] space-y-2">
                <div className="flex items-center justify-between text-[#556070] text-xs font-semibold">
                  <span>العملاء والتقييمات</span>
                  <Users className="w-4 h-4 text-[#0B1220]" />
                </div>
                <div className="text-2xl font-bold text-[#0B1220] tabular-nums">
                  {uniqueCustomersCount} <span className="text-xs text-[#556070] font-medium">عميل</span>
                </div>
                <div className="text-[11px] text-[#556070] tabular-nums">
                  {reviews.length} تقييم منشور بالمتجر
                </div>
              </div>

            </div>

            {/* Kushk Quick Control Strip — Fast Jump to Core Store Operations */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {[
                { tab: 'products' as AdminTabType, title: 'المنتجات والقضايا', desc: `${products.length} منتج نشط`, icon: Package },
                { tab: 'payments' as AdminTabType, title: 'بوابات الدفع', desc: 'Apple Pay · البطاقة · التحويل', icon: Wallet },
                { tab: 'shipping' as AdminTabType, title: 'الشحن والتوصيل', desc: 'الولايات والتكلفة', icon: Truck },
                { tab: 'templates' as AdminTabType, title: 'التصميم والمظهر', desc: 'الألوان والخطوط والبنر والتذييل', icon: Palette },
                { tab: 'coupons' as AdminTabType, title: 'أكواد الخصم', desc: `${coupons.length} كوبون فعال`, icon: Tag }
              ].map((shortcut) => {
                const IconComp = shortcut.icon;
                return (
                  <button
                    key={shortcut.tab}
                    type="button"
                    onClick={() => setActiveTab(shortcut.tab)}
                    className="p-3.5 rounded-xl bg-white hover:border-[#b51a00] border border-[#E9EDF3] text-right transition-colors cursor-pointer group"
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <IconComp className="w-4 h-4 text-[#556070] group-hover:text-[#b51a00] transition-colors" />
                      <ArrowRight className="w-3.5 h-3.5 text-[#556070]/50 group-hover:text-[#b51a00] rotate-180 transition-colors" />
                    </div>
                    <div className="text-xs font-bold text-[#0B1220]">{shortcut.title}</div>
                    <div className="text-[11px] text-[#556070] truncate mt-0.5">{shortcut.desc}</div>
                  </button>
                );
              })}
            </div>

            {/* Monthly & Annual Goals Tracking + Top Selling Products */}
            {(() => {
              const now = new Date();
              const monthPrefix = now.toISOString().slice(0, 7);
              const yearPrefix = now.toISOString().slice(0, 4);
              const activeOrders = orders.filter((o) => o.status !== 'cancelled');
              const monthlyOrders = activeOrders.filter((o) => {
                const d = o.createdAt || '';
                if (d.startsWith(monthPrefix)) return true;
                const parsed = new Date(d);
                return !isNaN(parsed.getTime()) && parsed.getFullYear() === now.getFullYear() && parsed.getMonth() === now.getMonth();
              });
              const annualOrders = activeOrders.filter((o) => {
                const d = o.createdAt || '';
                if (d.startsWith(yearPrefix)) return true;
                const parsed = new Date(d);
                return !isNaN(parsed.getTime()) && parsed.getFullYear() === now.getFullYear();
              });

              const monthlySales = monthlyOrders.reduce((s, o) => s + o.total, 0);
              const annualSales = annualOrders.reduce((s, o) => s + o.total, 0);
              const monthlySalesGoal = Math.max(1, Number(settingsForm.monthlySalesGoal) || 500);
              const annualSalesGoal = Math.max(1, Number(settingsForm.annualSalesGoal) || 6000);
              const monthlyOrdersGoal = Math.max(1, Number(settingsForm.monthlyOrdersGoal) || 35);
              const annualOrdersGoal = Math.max(1, Number(settingsForm.annualOrdersGoal) || 420);

              const pct = (val: number, goal: number) => Math.min(100, Math.round((val / goal) * 100));

              // Top selling products/cases aggregated from real orders
              const productSalesMap = new Map<string, { id: string; title: string; units: number; revenue: number; type: CaseType }>();
              activeOrders.forEach((order) => {
                order.items.forEach((it) => {
                  const key = it.productId || it.productTitle;
                  const existing = productSalesMap.get(key);
                  if (existing) {
                    existing.units += it.quantity;
                    existing.revenue += it.price * it.quantity;
                  } else {
                    productSalesMap.set(key, {
                      id: it.productId,
                      title: it.productTitle,
                      units: it.quantity,
                      revenue: it.price * it.quantity,
                      type: it.type
                    });
                  }
                });
              });

              const topSellingCases = Array.from(productSalesMap.values())
                .sort((a, b) => b.units - a.units || b.revenue - a.revenue)
                .slice(0, 5);

              return (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Goals Tracking Panel */}
                  <div className="p-6 rounded-xl bg-white border border-[#E9EDF3] space-y-5">
                    <div className="flex items-center justify-between gap-2 border-b border-[#E9EDF3] pb-3">
                      <div className="flex items-center gap-2.5">
                        <div className="p-2 rounded-lg bg-[#b51a00]/10 text-[#b51a00]">
                          <Target className="w-4 h-4" />
                        </div>
                        <div>
                          <h3 className="font-heading text-sm font-bold text-[#0B1220]">تتبع الأهداف (شهري وسنوي)</h3>
                          <p className="text-[11px] text-[#556070]">قياس إنجاز أهداف المبيعات والطلبات لعام {now.getFullYear()}</p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => setIsEditingGoals(!isEditingGoals)}
                        className="px-3 py-1.5 rounded-lg bg-[#F7F7F7] hover:bg-[#E9EDF3] border border-[#E9EDF3] text-[#0B1220] text-[11px] font-semibold transition-colors cursor-pointer"
                      >
                        {isEditingGoals ? 'إغلاق التعديل' : 'تعديل الأهداف'}
                      </button>
                    </div>

                    {isEditingGoals && (
                      <div className="p-4 rounded-xl bg-stone-50 border border-stone-200 space-y-3">
                        <div className="grid grid-cols-2 gap-3 text-xs">
                          <div>
                            <label className="block text-[11px] font-bold text-stone-700 mb-1">هدف المبيعات الشهري (ر.ع)</label>
                            <input
                              type="number"
                              min="1"
                              value={settingsForm.monthlySalesGoal ?? 500}
                              onChange={(e) => setSettingsForm({ ...settingsForm, monthlySalesGoal: Number(e.target.value) })}
                              className="w-full bg-white border border-stone-300 rounded-lg px-2.5 py-1.5 text-xs font-mono font-bold"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold text-stone-700 mb-1">هدف الطلبات الشهري</label>
                            <input
                              type="number"
                              min="1"
                              value={settingsForm.monthlyOrdersGoal ?? 35}
                              onChange={(e) => setSettingsForm({ ...settingsForm, monthlyOrdersGoal: Number(e.target.value) })}
                              className="w-full bg-white border border-stone-300 rounded-lg px-2.5 py-1.5 text-xs font-mono font-bold"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold text-stone-700 mb-1">هدف المبيعات السنوي (ر.ع)</label>
                            <input
                              type="number"
                              min="1"
                              value={settingsForm.annualSalesGoal ?? 6000}
                              onChange={(e) => setSettingsForm({ ...settingsForm, annualSalesGoal: Number(e.target.value) })}
                              className="w-full bg-white border border-stone-300 rounded-lg px-2.5 py-1.5 text-xs font-mono font-bold"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold text-stone-700 mb-1">هدف الطلبات السنوي</label>
                            <input
                              type="number"
                              min="1"
                              value={settingsForm.annualOrdersGoal ?? 420}
                              onChange={(e) => setSettingsForm({ ...settingsForm, annualOrdersGoal: Number(e.target.value) })}
                              className="w-full bg-white border border-stone-300 rounded-lg px-2.5 py-1.5 text-xs font-mono font-bold"
                            />
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            void persistSettings(settingsForm, 'تم حفظ الأهداف الجديدة بنجاح!');
                            setIsEditingGoals(false);
                          }}
                          className="w-full py-2 rounded-lg bg-red-800 hover:bg-red-900 text-white text-xs font-bold cursor-pointer"
                        >
                          حفظ الأهداف الجديدة
                        </button>
                      </div>
                    )}

                    <div className="space-y-4 text-xs">
                      {/* Monthly Sales */}
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-stone-800">هدف المبيعات الشهري</span>
                          <span className="font-mono font-black text-red-800">
                            {monthlySales.toFixed(3)} / {monthlySalesGoal.toFixed(0)} ر.ع ({pct(monthlySales, monthlySalesGoal)}%)
                          </span>
                        </div>
                        <div className="h-2.5 rounded-full bg-stone-100 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-red-800 transition-all duration-500"
                            style={{ width: `${pct(monthlySales, monthlySalesGoal)}%` }}
                          />
                        </div>
                      </div>

                      {/* Monthly Orders */}
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-stone-800">هدف الطلبات الشهري</span>
                          <span className="font-mono font-black text-emerald-700">
                            {monthlyOrders.length} / {monthlyOrdersGoal} طلب ({pct(monthlyOrders.length, monthlyOrdersGoal)}%)
                          </span>
                        </div>
                        <div className="h-2.5 rounded-full bg-stone-100 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-emerald-600 transition-all duration-500"
                            style={{ width: `${pct(monthlyOrders.length, monthlyOrdersGoal)}%` }}
                          />
                        </div>
                      </div>

                      {/* Annual Sales */}
                      <div className="space-y-1.5 pt-2 border-t border-stone-100">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-stone-800">هدف المبيعات السنوي ({now.getFullYear()})</span>
                          <span className="font-mono font-black text-stone-900">
                            {annualSales.toFixed(3)} / {annualSalesGoal.toFixed(0)} ر.ع ({pct(annualSales, annualSalesGoal)}%)
                          </span>
                        </div>
                        <div className="h-2.5 rounded-full bg-stone-100 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-stone-900 transition-all duration-500"
                            style={{ width: `${pct(annualSales, annualSalesGoal)}%` }}
                          />
                        </div>
                      </div>

                      {/* Annual Orders */}
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-stone-800">هدف الطلبات السنوي</span>
                          <span className="font-mono font-black text-amber-700">
                            {annualOrders.length} / {annualOrdersGoal} طلب ({pct(annualOrders.length, annualOrdersGoal)}%)
                          </span>
                        </div>
                        <div className="h-2.5 rounded-full bg-stone-100 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-amber-600 transition-all duration-500"
                            style={{ width: `${pct(annualOrders.length, annualOrdersGoal)}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Top Selling Products & Orders Leaderboard */}
                  <div className="p-6 rounded-xl bg-white border border-[#E9EDF3] space-y-4">
                    <div className="flex items-center justify-between border-b border-[#E9EDF3] pb-3">
                      <div className="flex items-center gap-2.5">
                        <div className="p-2 rounded-lg bg-[#F7F7F7] text-[#b51a00]">
                          <TrendingUp className="w-4 h-4" />
                        </div>
                        <div>
                          <h3 className="font-heading text-sm font-bold text-[#0B1220]">القضايا والطلبات الأكثر مبيعاً</h3>
                          <p className="text-[11px] text-[#556070]">ترتيب المنتجات الأعلى طلباً وإيراداً من سجل الطلبات</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveTab('products')}
                        className="text-[11px] text-[#b51a00] hover:text-[#831100] font-semibold cursor-pointer"
                      >
                        إدارة القضايا ←
                      </button>
                    </div>

                    {topSellingCases.length === 0 ? (
                      <div className="py-10 text-center text-xs text-stone-400">
                        ستظهر هنا المنتجات الأكثر مبيعاً فور تسجيل أول طلب في المتجر.
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {topSellingCases.map((entry, idx) => {
                          const matchedProduct = products.find((p) => p.id === entry.id || p.title === entry.title);
                          return (
                            <div
                              key={`${entry.id}-${idx}`}
                              className="flex items-center justify-between gap-3 p-3 rounded-xl bg-stone-50 border border-stone-100 hover:border-red-200 transition-colors"
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <span className={`w-6 h-6 rounded-lg flex items-center justify-center text-[11px] font-black shrink-0 ${
                                  idx === 0 ? 'bg-amber-500 text-white' :
                                  idx === 1 ? 'bg-stone-700 text-white' :
                                  'bg-stone-200 text-stone-700'
                                }`}>
                                  {idx + 1}
                                </span>
                                {matchedProduct?.imageUrl ? (
                                  <img
                                    src={matchedProduct.imageUrl}
                                    alt={entry.title}
                                    className="w-10 h-10 rounded-lg object-cover border border-stone-200 shrink-0"
                                  />
                                ) : (
                                  <div className="w-10 h-10 rounded-lg bg-red-50 text-red-800 flex items-center justify-center shrink-0">
                                    <Package className="w-4 h-4" />
                                  </div>
                                )}
                                <div className="min-w-0">
                                  <div className="text-xs font-bold text-stone-900 truncate">{entry.title}</div>
                                  <div className="text-[10px] text-stone-500">
                                    {entry.type === 'physical' ? 'صندوق مادي شحن' : 'ملف رقمي فوري'}
                                    {matchedProduct?.sku ? ` · ${matchedProduct.sku}` : ''}
                                  </div>
                                </div>
                              </div>

                              <div className="text-left shrink-0">
                                <div className="text-xs font-black text-red-800 tabular-nums">
                                  {entry.revenue.toFixed(3)} ر.ع
                                </div>
                                <div className="text-[10px] font-bold text-emerald-700">
                                  {entry.units} مبيعة
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              );
            })()}

            {/* Recent Orders */}
            <div className="p-6 rounded-xl bg-white border border-[#E9EDF3] space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-heading text-base font-bold text-[#0B1220]">أحدث طلبات الزبائن</h3>
                <button
                  type="button"
                  onClick={() => setActiveTab('orders')}
                  className="text-xs text-[#b51a00] hover:text-[#831100] font-semibold cursor-pointer"
                >
                  عرض جميع الطلبات ({orders.length}) ←
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-right text-xs">
                  <thead>
                    <tr className="border-b border-[#E9EDF3] text-[#556070] pb-2">
                      <th className="py-2 font-semibold">رقم الطلب</th>
                      <th className="py-2 font-semibold">العميل</th>
                      <th className="py-2 font-semibold">القضية</th>
                      <th className="py-2 font-semibold">المبلغ</th>
                      <th className="py-2 font-semibold">الدفع</th>
                      <th className="py-2 font-semibold">الحالة</th>
                      <th className="py-2 font-semibold text-center">إرسال الفاتورة</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E9EDF3] text-[#0B1220]">
                    {orders.slice(0, 4).map((order) => (
                      <tr key={order.id} className="hover:bg-[#F7F7F7]">
                        <td className="py-3 font-mono font-bold text-[#b51a00]">#{order.id}</td>
                        <td className="py-3 font-semibold">{order.customer.fullName} ({order.customer.city})</td>
                        <td className="py-3 text-[#556070] max-w-xs truncate">{order.items[0]?.productTitle}</td>
                        <td className="py-3 font-bold text-[#0B1220] tabular-nums">{order.total.toFixed(3)} ر.ع</td>
                        <td className="py-3 text-[11px] font-semibold text-[#0B1220]">
                          {order.paymentMethod === 'applepay'
                            ? 'Apple Pay'
                            : order.paymentMethod === 'card'
                            ? `فيزا / بطاقة${order.bankReferenceNumber ? ` (${order.bankReferenceNumber})` : ''}`
                            : order.paymentMethod === 'bank_transfer'
                            ? 'تحويل بنكي'
                            : order.paymentMethod === 'cod'
                            ? 'عند الاستلام'
                            : 'بوابة ثواني'}
                        </td>
                        <td className="py-3">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                            order.status === 'delivered' ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' :
                            order.status === 'shipped' ? 'bg-sky-50 text-sky-800 border border-sky-200' :
                            'bg-red-50 text-[#b51a00] border border-red-200'
                          }`}>
                            {order.status === 'delivered' ? 'تم التوصيل' :
                             order.status === 'shipped' ? 'تم الشحن' : 'قيد التجهيز'}
                          </span>
                        </td>
                        <td className="py-3">
                          <div className="flex items-center justify-center gap-1.5">
                            <a
                              href={buildCustomerWhatsappUrl(order, settingsForm)}
                              target="_blank"
                              rel="noreferrer"
                              className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 font-bold text-[10px] flex items-center gap-1 transition-colors whitespace-nowrap"
                              title="إرسال تفاصيل الفاتورة للعميل بالواتساب"
                            >
                              <MessageCircle className="w-3 h-3 text-emerald-600" />
                              <span>واتساب الفاتورة</span>
                            </a>
                            {onViewInvoice && (
                              <button
                                type="button"
                                onClick={() => onViewInvoice(order)}
                                className="p-1.5 rounded-lg bg-[#F7F7F7] hover:bg-[#E9EDF3] text-[#0B1220] border border-[#E9EDF3] cursor-pointer"
                                title="عرض فاتورة PDF"
                              >
                                <Printer className="w-3.5 h-3.5 text-[#b51a00]" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

          </div>
        )}

        {/* TAB 2: PRODUCTS, CATEGORIES & INVENTORY */}
        {activeTab === 'products' && (
          <div className="space-y-6">
            {/* Sub-tab switcher for Products, Categories & Inventory */}
            <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-2 rounded-2xl border border-stone-200 shadow-xs">
              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { id: 'list' as const, label: `قائمة المنتجات (${products.length})`, icon: Package },
                  { id: 'categories' as const, label: `التصنيفات (${(settingsForm.categories || []).length})`, icon: Compass },
                  { id: 'inventory' as const, label: 'المخزون والكميات', icon: Boxes }
                ].map((sub) => {
                  const IconComp = sub.icon;
                  const active = productSubTab === sub.id;
                  return (
                    <button
                      key={sub.id}
                      type="button"
                      onClick={() => setProductSubTab(sub.id)}
                      className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                        active
                          ? 'bg-[#b51a00] text-white shadow-xs'
                          : 'bg-stone-50 text-stone-700 hover:bg-stone-100'
                      }`}
                    >
                      <IconComp className="w-4 h-4 shrink-0" />
                      <span>{sub.label}</span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => setShowAddModal(true)}
                className="px-4 py-2 rounded-xl bg-red-800 hover:bg-red-900 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>إضافة قضية جنائية جديدة</span>
              </button>
            </div>

            {productSubTab === 'list' && (
              <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-black text-stone-900">إدارة قضايا وملفات التحقيق ({products.length})</h2>
                <p className="text-xs text-stone-600 mt-1">
                  حذف القضايا الجاهزة، إضافة قضاياك الخاصة مع عدة صور، تعديل الأسعار، وتحديث المخزون
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
                {products.length > 0 && (
                  confirmDeleteAllProducts ? (
                    <div className="flex items-center gap-1.5 bg-red-50 border border-red-300 px-3 py-1.5 rounded-xl">
                      <span className="text-[11px] font-bold text-red-900">حذف الكل ({products.length})؟</span>
                      <button
                        type="button"
                        onClick={() => {
                          void runCloudAction(async () => {
                            if (onDeleteAllProducts) {
                              await onDeleteAllProducts();
                            } else {
                              for (const item of products) {
                                await onDeleteProduct(item.id);
                              }
                            }
                            setConfirmDeleteAllProducts(false);
                          }, 'تم حذف جميع القضايا من المتجر.');
                        }}
                        className="px-2.5 py-1 rounded-lg bg-red-800 hover:bg-red-900 text-white text-[11px] font-black cursor-pointer"
                      >
                        نعم، احذف الكل
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteAllProducts(false)}
                        className="px-2 py-1 rounded-lg bg-white border border-stone-300 text-stone-700 text-[11px] font-bold cursor-pointer"
                      >
                        إلغاء
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteAllProducts(true)}
                      className="px-3.5 py-2.5 rounded-xl bg-red-50 hover:bg-red-100 border border-red-200 text-red-900 font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                      <span>حذف جميع القضايا الحالية</span>
                    </button>
                  )
                )}

                <button
                  type="button"
                  onClick={() => setProductSubTab('categories')}
                  className="px-3.5 py-2.5 rounded-xl bg-stone-100 hover:bg-stone-200 border border-stone-200 text-stone-800 font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer"
                >
                  <Compass className="w-4 h-4 text-red-800" />
                  <span>تصنيفات المنتجات</span>
                </button>
              </div>
            </div>

            {/* Homepage Product Sections Visibility */}
            <div className="p-4 rounded-2xl bg-white border border-stone-200 shadow-xs space-y-2.5">
              <div className="text-xs font-black text-stone-900 flex items-center gap-1.5">
                <Eye className="w-4 h-4 text-red-800" />
                <span>ظهور أقسام المنتجات في الصفحة الرئيسية</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <label className="flex items-center justify-between p-3 rounded-xl bg-amber-50/70 border border-amber-200 cursor-pointer hover:bg-amber-100/60">
                  <div>
                    <span className="font-bold text-stone-900 block">قسم الأكثر مبيعاً (تحت البنر مباشرة)</span>
                    <span className="text-[11px] text-stone-600">عرض القضايا الأكثر طلباً ومبيعاً أسفل البنر</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={settingsForm.sections?.showBestSellers !== false}
                    onChange={(e) => {
                      const updated: StoreSettings = {
                        ...settingsForm,
                        sections: { ...settingsForm.sections, showBestSellers: e.target.checked }
                      };
                      setSettingsForm(updated);
                      void persistSettings(updated, 'تم تحديث ظهور قسم الأكثر مبيعاً في المتجر!');
                    }}
                    className="w-4 h-4 accent-red-800 shrink-0"
                  />
                </label>

                <label className="flex items-center justify-between p-3 rounded-xl bg-stone-50 border border-stone-200 cursor-pointer hover:bg-stone-100">
                  <div>
                    <span className="font-bold text-stone-900 block">كتالوج وشبكة القضايا الجنائية</span>
                    <span className="text-[11px] text-stone-500">عرض جميع الصناديق والملفات والأسعار في الرئيسية</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={settingsForm.sections?.showCatalog !== false}
                    onChange={(e) => {
                      const updated: StoreSettings = {
                        ...settingsForm,
                        sections: { ...settingsForm.sections, showCatalog: e.target.checked }
                      };
                      setSettingsForm(updated);
                      void persistSettings(updated, 'تم تحديث ظهور كتالوج القضايا في المتجر!');
                    }}
                    className="w-4 h-4 accent-red-800 shrink-0"
                  />
                </label>
              </div>
            </div>

            {/* Products Table */}
            <div className="p-6 rounded-2xl bg-white border border-stone-200 space-y-4 shadow-xs">
              {products.length === 0 ? (
                <div className="py-12 text-center space-y-3">
                  <Package className="w-10 h-10 text-stone-300 mx-auto" />
                  <p className="text-sm font-black text-stone-800">لا توجد قضايا في المتجر حالياً</p>
                  <p className="text-xs text-stone-500">يمكنك الآن إضافة قضاياك الخاصة بصورها وأسعارها بالضغط على الزر أدناه.</p>
                  <button
                    type="button"
                    onClick={() => setShowAddModal(true)}
                    className="px-5 py-2.5 rounded-xl bg-red-800 hover:bg-red-900 text-white font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>إضافة قضيتك الأولى</span>
                  </button>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-right text-xs">
                    <thead>
                      <tr className="border-b border-stone-200 text-stone-500 pb-3">
                        <th className="py-2 font-bold">القضية</th>
                        <th className="py-2 font-bold">الرمز SKU</th>
                        <th className="py-2 font-bold">النوع</th>
                        <th className="py-2 font-bold">الصعوبة</th>
                        <th className="py-2 font-bold">السعر</th>
                        <th className="py-2 font-bold">المخزون</th>
                        <th className="py-2 font-bold">التقييم</th>
                        <th className="py-2 text-center font-bold">إجراءات</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100 text-stone-800">
                      {products.map((p) => {
                        const rowBadge = getProductBadgeMeta(p);
                        const isOut = p.stock <= 0;
                        const isHidden = Boolean(p.isHidden);
                        return (
                        <tr key={p.id} className={`hover:bg-stone-50 ${isHidden ? 'opacity-65 bg-stone-50/70' : ''}`}>
                          <td className="py-3 flex items-center gap-3">
                            <div className="relative w-12 h-12 rounded-xl overflow-hidden bg-stone-100 shrink-0 border border-stone-200">
                              <img
                                src={p.imageUrl}
                                alt={p.title}
                                className={`w-full h-full object-cover ${isOut || isHidden ? 'opacity-45 grayscale' : ''}`}
                              />
                              {isOut && (
                                <span className="absolute inset-0 flex items-center justify-center bg-red-600/80 text-white text-[8px] font-black text-center leading-tight">
                                  نفذت الكمية
                                </span>
                              )}
                            </div>
                            <div>
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="font-bold text-stone-900 text-xs">{p.title}</span>
                                {isHidden && (
                                  <span className="px-1.5 py-0.5 rounded bg-stone-200 text-stone-700 text-[9px] font-bold">
                                    مخفي من الموقع
                                  </span>
                                )}
                                {rowBadge && (
                                  <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${rowBadge.className}`}>
                                    {rowBadge.label}
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-stone-500 truncate max-w-xs">{p.subtitle}</div>
                              <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                                {(p.galleryImages?.length || 0) > 1 && (
                                  <span className="inline-flex items-center gap-1 text-[10px] font-bold text-red-800">
                                    <Images className="w-3 h-3" />
                                    <span>{p.galleryImages.length} صور مرفقة</span>
                                  </span>
                                )}
                                {(p.categoryIds || []).map((cid) => {
                                  const catObj = (settingsForm.categories || []).find((c) => c.id === cid);
                                  if (!catObj) return null;
                                  return (
                                    <span
                                      key={`${p.id}-cat-${cid}`}
                                      className="inline-flex items-center px-1.5 py-0.5 rounded bg-stone-100 border border-stone-200 text-[9px] font-bold text-stone-700"
                                    >
                                      {catObj.label}
                                    </span>
                                  );
                                })}
                              </div>
                            </div>
                          </td>
                          <td className="py-3 font-mono font-bold text-stone-500">{p.sku}</td>
                          <td className="py-3">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              p.type === 'physical' ? 'bg-red-100 text-red-900' : 'bg-stone-100 text-stone-800'
                            }`}>
                              {p.type === 'physical' ? 'ورقي شحن' : 'رقمي فوري'}
                            </span>
                          </td>
                          <td className="py-3 font-bold text-stone-700">{p.difficulty}</td>
                          <td className="py-3 font-black text-red-800 tabular-nums">{p.price.toFixed(p.price % 1 === 0 ? 0 : 3)} ر.ع</td>
                          <td className="py-3 font-mono font-bold tabular-nums">
                            {isOut ? (
                              <span className="text-red-700 font-black text-[10px]">نفذت (0)</span>
                            ) : (
                              <span className="text-stone-800">{p.stock}</span>
                            )}
                          </td>
                          <td className="py-3 text-amber-500 font-bold">★ {p.rating}</td>
                          <td className="py-3 text-center">
                            {confirmDeleteProductId === p.id ? (
                              <div className="flex items-center justify-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => {
                                    void runCloudAction(async () => {
                                      await onDeleteProduct(p.id);
                                      setConfirmDeleteProductId(null);
                                    }, `تم حذف "${p.title}" بنجاح.`);
                                  }}
                                  className="px-2 py-1 rounded-lg bg-red-800 hover:bg-red-900 text-white text-[10px] font-black cursor-pointer"
                                >
                                  تأكيد الحذف
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteProductId(null)}
                                  className="px-2 py-1 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-700 text-[10px] font-bold cursor-pointer"
                                >
                                  إلغاء
                                </button>
                              </div>
                            ) : (
                              <div className="flex items-center justify-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (!onUpdateProduct) return;
                                    void runCloudAction(async () => {
                                      await onUpdateProduct({
                                        ...p,
                                        isHidden: !p.isHidden
                                      });
                                    }, p.isHidden ? `تم إظهار "${p.title}" في الموقع.` : `تم إخفاء "${p.title}" من الموقع.`);
                                  }}
                                  className={`px-2 py-1 rounded-lg border text-[10px] font-bold inline-flex items-center gap-1 transition-colors cursor-pointer ${
                                    isHidden
                                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800 hover:bg-emerald-100'
                                      : 'bg-stone-50 border-stone-200 text-stone-600 hover:bg-stone-100'
                                  }`}
                                  title={isHidden ? 'إظهار المنتج في الموقع' : 'إخفاء المنتج من الموقع'}
                                >
                                  {isHidden ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                                  <span>{isHidden ? 'إظهار' : 'إخفاء'}</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditGalleryUrlInput('');
                                    setEditContentItemInput('');
                                    setEditingProduct({
                                      ...p,
                                      categoryIds: p.categoryIds || [],
                                      galleryImages: p.galleryImages && p.galleryImages.length > 0 ? p.galleryImages : [p.imageUrl],
                                      contents: p.contents || [],
                                      howToPlaySteps:
                                        p.howToPlaySteps && p.howToPlaySteps.length > 0
                                          ? p.howToPlaySteps
                                          : [
                                              { title: 'افتح الملف وافحص الأدلة', subtitle: 'اقرأ تقرير مسرح الجريمة والطب الشرعي' },
                                              { title: 'استجوب المشتبه بهم', subtitle: 'استمع للتسجيلات واكشف تناقض الأقوال' },
                                              { title: 'قارن البصمات والأوقات', subtitle: 'استبعد الأبرياء وحدد الدافع والسلاح' },
                                              { title: 'أعلن القاتل وافتح الظرف', subtitle: 'اكسر الشمع الأحمر واقرأ الحل الكامل' }
                                            ]
                                    });
                                  }}
                                  className="p-1.5 rounded-lg text-stone-500 hover:text-stone-900 hover:bg-stone-100 transition-colors cursor-pointer"
                                  title="تعديل تفاصيل وصور وسعر القضية"
                                >
                                  <Edit3 className="w-4 h-4 text-red-800" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteProductId(p.id)}
                                  className="p-1.5 rounded-lg text-stone-400 hover:text-red-700 hover:bg-red-50 transition-colors cursor-pointer"
                                  title="حذف القضية"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
              </div>
            )}

        {/* SUB-TAB: PRODUCT CATEGORIES MANAGEMENT & ASSIGNMENT */}
        {productSubTab === 'categories' && (() => {
          const allCats = settingsForm.categories || [];
          const assignableCats = allCats.filter((c) => c.id !== 'all');
          const activeAssignCatId =
            assignableCats.some((c) => c.id === selectedCategoryAssignId)
              ? selectedCategoryAssignId
              : assignableCats[0]?.id || '';

          const countMatchesForCategory = (catId: string) => {
            if (catId === 'all') return products.length;
            return products.filter((p) => {
              const explicit = Boolean(p.categoryIds?.includes(catId));
              if (catId === 'physical') return p.type === 'physical' || explicit;
              if (catId === 'digital') return p.type === 'digital' || explicit;
              if (catId === 'bestseller') return Boolean(p.isBestSeller) || explicit;
              if (catId === 'expert') return p.difficulty === 'محترف' || p.difficulty === 'عبقري' || explicit;
              if (catId === 'beginner') return p.difficulty === 'مبتدئ' || p.difficulty === 'متوسط' || explicit;
              return explicit;
            }).length;
          };

          const commitCategories = (nextCats: CategoryItem[]) => {
            const nextSettings = { ...settingsForm, categories: nextCats };
            void persistSettings(nextSettings, 'تم حفظ تحديثات التصنيفات في المتجر!').then((ok) => {
              if (ok) {
                setCategoriesSavedNotice(true);
                setTimeout(() => setCategoriesSavedNotice(false), 2200);
              }
            });
          };

          return (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-2xl font-black text-stone-900">تصنيفات المنتجات ({allCats.length})</h2>
                  <p className="text-xs text-stone-600 mt-1">
                    أضف تصنيفات جديدة لمتجرك، عدّل أسماءها وترتيبها، واربط القضايا والمنتجات بكل تصنيف لتصفية سهلة للعملاء
                  </p>
                </div>

                {categoriesSavedNotice && (
                  <div className="px-3.5 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-1.5 self-start sm:self-auto">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>تم حفظ تحديثات التصنيفات في المتجر!</span>
                  </div>
                )}
              </div>

              {/* 1. Create New Category Card */}
              <div className="p-6 rounded-2xl bg-white border border-stone-200 space-y-4 shadow-xs">
                <h3 className="font-black text-base text-stone-900 flex items-center gap-2 border-b border-stone-100 pb-3">
                  <Plus className="w-5 h-5 text-red-800" />
                  <span>إضافة تصنيف منتجات جديد</span>
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 text-xs">
                  <div className="sm:col-span-6">
                    <label className="block font-bold text-stone-700 mb-1">اسم التصنيف الظاهر للعملاء *</label>
                    <input
                      type="text"
                      value={categoryLabelInput}
                      onChange={(e) => setCategoryLabelInput(e.target.value)}
                      placeholder="مثال: قضايا صوتية / إصدارات رمضان / ألعاب جماعية"
                      className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2.5 text-stone-900 font-bold focus:outline-none focus:border-red-800"
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <label className="block font-bold text-stone-700 mb-1">أيقونة التصنيف</label>
                    <select
                      value={categoryIconInput}
                      onChange={(e) => setCategoryIconInput(e.target.value)}
                      className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2.5 text-stone-900 font-bold"
                    >
                      <option value="Tag">تصنيف عام</option>
                      <option value="Box">صناديق ورقية</option>
                      <option value="Download">ملفات رقمية</option>
                      <option value="Flame">عروض ورائج</option>
                      <option value="ShieldAlert">للمحترفين</option>
                      <option value="Users">عائلية وجماعية</option>
                      <option value="Gift">هدايا ومناسبات</option>
                      <option value="Sparkles">إصدارات حصرية</option>
                    </select>
                  </div>
                  <div className="sm:col-span-3 flex items-end">
                    <button
                      type="button"
                      onClick={() => {
                        if (!categoryLabelInput.trim()) return;
                        const newCat: CategoryItem = {
                          id: `cat-${Date.now()}`,
                          label: categoryLabelInput.trim(),
                          iconName: categoryIconInput,
                          isActive: true
                        };
                        const nextCats = [...allCats, newCat];
                        commitCategories(nextCats);
                        setCategoryLabelInput('');
                        setSelectedCategoryAssignId(newCat.id);
                      }}
                      className="w-full py-2.5 px-4 rounded-xl bg-red-800 hover:bg-red-900 text-white font-black text-xs flex items-center justify-center gap-1.5 shadow-sm cursor-pointer transition-colors"
                    >
                      <Plus className="w-4 h-4" />
                      <span>إضافة وحفظ التصنيف</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* 2. Categories List & Sorting */}
              <div className="p-6 rounded-2xl bg-white border border-stone-200 space-y-4 shadow-xs">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-100 pb-3">
                  <div>
                    <h3 className="font-black text-base text-stone-900 flex items-center gap-2">
                      <Compass className="w-5 h-5 text-red-800" />
                      <span>قائمة تصنيفات المتجر الحالية ({allCats.length})</span>
                    </h3>
                    <p className="text-[11px] text-stone-500 mt-0.5">
                      يمكنك إعادة تسمية أي تصنيف، ترتيب ظهوره، إخفاؤه مؤقتاً، أو حذف التصنيفات الإضافية
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => commitCategories(allCats)}
                    className="px-4 py-2 rounded-xl bg-stone-900 hover:bg-black text-white text-xs font-black flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
                  >
                    <Check className="w-4 h-4 text-emerald-400" />
                    <span>حفظ جميع تغييرات التصنيفات</span>
                  </button>
                </div>

                <div className="space-y-2.5">
                  {allCats.map((cat, idx) => (
                    <div
                      key={cat.id}
                      className="p-3 rounded-xl bg-stone-50 border border-stone-200 flex flex-wrap sm:flex-nowrap items-center gap-2.5"
                    >
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => {
                            if (idx <= 0) return;
                            const next = [...allCats];
                            [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
                            commitCategories(next);
                          }}
                          className="p-1 rounded-lg bg-white border border-stone-200 text-stone-600 hover:text-stone-900 disabled:opacity-30 cursor-pointer"
                          title="تحريك للأعلى"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === allCats.length - 1}
                          onClick={() => {
                            if (idx >= allCats.length - 1) return;
                            const next = [...allCats];
                            [next[idx], next[idx + 1]] = [next[idx + 1], next[idx]];
                            commitCategories(next);
                          }}
                          className="p-1 rounded-lg bg-white border border-stone-200 text-stone-600 hover:text-stone-900 disabled:opacity-30 cursor-pointer"
                          title="تحريك للأسفل"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <input
                        type="text"
                        value={cat.label}
                        onChange={(e) => {
                          const updated = allCats.map((c, i) =>
                            i === idx ? { ...c, label: e.target.value } : c
                          );
                          setSettingsForm({ ...settingsForm, categories: updated });
                        }}
                        className="flex-1 min-w-[160px] bg-white border border-stone-300 rounded-xl px-3 py-2 text-xs text-stone-900 font-bold"
                      />

                      <span className="px-2.5 py-1 rounded-lg bg-white border border-stone-200 text-[11px] font-bold text-stone-600 shrink-0">
                        {countMatchesForCategory(cat.id)} منتج
                      </span>

                      <label className="flex items-center gap-1.5 cursor-pointer text-xs font-bold text-stone-800 shrink-0 px-2">
                        <input
                          type="checkbox"
                          checked={cat.isActive !== false}
                          onChange={(e) => {
                            const updated = allCats.map((c, i) =>
                              i === idx ? { ...c, isActive: e.target.checked } : c
                            );
                            commitCategories(updated);
                          }}
                          className="accent-red-800"
                        />
                        <span>ظاهر بالمتجر</span>
                      </label>

                      {cat.id !== 'all' ? (
                        <button
                          type="button"
                          onClick={() => commitCategories(allCats.filter((c) => c.id !== cat.id))}
                          className="p-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-800 border border-red-200 cursor-pointer shrink-0"
                          title="حذف التصنيف"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      ) : (
                        <span className="px-2 py-1 rounded-lg bg-stone-200/70 text-[10px] font-bold text-stone-600 shrink-0">
                          أساسي
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* 3. Assign Products to Categories */}
              {assignableCats.length > 0 && (
                <div className="p-6 rounded-2xl bg-white border border-stone-200 space-y-4 shadow-xs">
                  <div className="border-b border-stone-100 pb-3">
                    <h3 className="font-black text-base text-stone-900 flex items-center gap-2">
                      <Package className="w-5 h-5 text-red-800" />
                      <span>ربط وتوزيع المنتجات على التصنيفات</span>
                    </h3>
                    <p className="text-[11px] text-stone-500 mt-0.5">
                      اختر التصنيف أدناه ثم حدد القضايا والمنتجات التي ترغب بظهورها بداخله (يتم الحفظ مباشرة)
                    </p>
                  </div>

                  {/* Category Picker Tabs */}
                  <div className="flex flex-wrap gap-2">
                    {assignableCats.map((cat) => (
                      <button
                        key={`assign-tab-${cat.id}`}
                        type="button"
                        onClick={() => setSelectedCategoryAssignId(cat.id)}
                        className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                          activeAssignCatId === cat.id
                            ? 'bg-red-800 text-white border-red-800 shadow-xs'
                            : 'bg-stone-50 text-stone-700 border-stone-200 hover:border-red-300'
                        }`}
                      >
                        {cat.label} ({countMatchesForCategory(cat.id)})
                      </button>
                    ))}
                  </div>

                  {products.length === 0 ? (
                    <div className="py-8 text-center text-xs text-stone-500">
                      لا توجد منتجات حالياً لربطها بالتصنيفات.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {products.map((p) => {
                        const isAssigned = Boolean(p.categoryIds?.includes(activeAssignCatId));
                        const isAutoMatched =
                          (activeAssignCatId === 'physical' && p.type === 'physical') ||
                          (activeAssignCatId === 'digital' && p.type === 'digital') ||
                          (activeAssignCatId === 'bestseller' && p.isBestSeller) ||
                          (activeAssignCatId === 'expert' && (p.difficulty === 'محترف' || p.difficulty === 'عبقري')) ||
                          (activeAssignCatId === 'beginner' && (p.difficulty === 'مبتدئ' || p.difficulty === 'متوسط'));

                        return (
                          <button
                            key={`assign-prod-${p.id}`}
                            type="button"
                            onClick={() => {
                              if (!onUpdateProduct || !activeAssignCatId) return;
                              const currentIds = p.categoryIds || [];
                              const nextIds = isAssigned
                                ? currentIds.filter((id) => id !== activeAssignCatId)
                                : [...currentIds, activeAssignCatId];
                              void runCloudAction(() => onUpdateProduct({ ...p, categoryIds: nextIds }), 'تم تحديث تصنيف المنتج.');
                            }}
                            className={`p-3 rounded-2xl border text-right flex items-center gap-3 transition-all cursor-pointer ${
                              isAssigned || isAutoMatched
                                ? 'bg-red-50/70 border-red-300 shadow-2xs'
                                : 'bg-stone-50 border-stone-200 hover:border-stone-300'
                            }`}
                          >
                            <img
                              src={p.imageUrl}
                              alt={p.title}
                              className="w-12 h-12 rounded-xl object-cover shrink-0 border border-stone-200 bg-white"
                            />
                            <div className="flex-1 min-w-0">
                              <div className="font-bold text-xs text-stone-900 truncate">{p.title}</div>
                              <div className="text-[11px] text-stone-500 mt-0.5 flex items-center gap-2">
                                <span>{p.price.toFixed(p.price % 1 === 0 ? 0 : 3)} ر.ع</span>
                                <span>·</span>
                                <span>{p.type === 'physical' ? 'ورقي شحن' : 'رقمي فوري'}</span>
                              </div>
                            </div>
                            <div className="shrink-0">
                              {isAssigned ? (
                                <span className="px-2.5 py-1 rounded-lg bg-red-800 text-white text-[10px] font-black">
                                  ✓ مُضاف
                                </span>
                              ) : isAutoMatched ? (
                                <span className="px-2.5 py-1 rounded-lg bg-amber-100 text-amber-900 border border-amber-300 text-[10px] font-bold">
                                  تلقائي
                                </span>
                              ) : (
                                <span className="px-2.5 py-1 rounded-lg bg-white text-stone-600 border border-stone-300 text-[10px] font-bold">
                                  + إضافة
                                </span>
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })()}

            {/* SUB-TAB: INVENTORY & STOCK MANAGEMENT (المخزون) */}
            {productSubTab === 'inventory' && (
              <div className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h2 className="text-2xl font-black text-stone-900">إدارة المخزون وتوفر القضايا</h2>
                    <p className="text-xs text-stone-600 mt-1">
                      تحديث عدد الصناديق المتوفرة بالمستودع، تنبيهات المخزون المنخفض، وإيقاف أو تفعيل البيع فوراً
                    </p>
                  </div>

                  {inventoryNotice && (
                    <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2">
                      <Check className="w-4 h-4 text-emerald-600" />
                      <span>تم تحديث المخزون بنجاح!</span>
                    </div>
                  )}
                </div>

                {/* Inventory KPI Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="p-5 rounded-2xl bg-white border border-stone-200 shadow-xs space-y-1">
                    <div className="flex items-center justify-between text-stone-500 text-xs font-bold">
                      <span>إجمالي الصناديق بالمستودع</span>
                      <Boxes className="w-4 h-4 text-amber-600" />
                    </div>
                    <div className="text-2xl font-black text-stone-900">
                      {products.reduce((s, p) => s + (p.stock || 0), 0)} قطعة
                    </div>
                    <div className="text-[11px] text-stone-500">جاهزة للشحن السريع في مسقط وعُمان</div>
                  </div>

                  <div className="p-5 rounded-2xl bg-white border border-stone-200 shadow-xs space-y-1">
                    <div className="flex items-center justify-between text-stone-500 text-xs font-bold">
                      <span>قضايا منخفضة المخزون (&lt; 5)</span>
                      <AlertTriangle className="w-4 h-4 text-red-600" />
                    </div>
                    <div className="text-2xl font-black text-red-800">
                      {products.filter(p => (p.stock || 0) < 5 && (p.stock || 0) > 0).length} قضايا
                    </div>
                    <div className="text-[11px] text-red-700 font-medium">تحتاج إعادة طباعة وتجهيز كراتين</div>
                  </div>

                  <div className="p-5 rounded-2xl bg-white border border-stone-200 shadow-xs space-y-1">
                    <div className="flex items-center justify-between text-stone-500 text-xs font-bold">
                      <span>قضايا نفدت بالكامل (0)</span>
                      <X className="w-4 h-4 text-stone-400" />
                    </div>
                    <div className="text-2xl font-black text-stone-700">
                      {products.filter(p => (p.stock || 0) === 0).length} قضايا
                    </div>
                    <div className="text-[11px] text-stone-500">تظهر للعملاء بعبارة "نفد من المخزون"</div>
                  </div>
                </div>

                {/* Products Stock Adjustment Table */}
                <div className="p-6 rounded-2xl bg-white border border-stone-200 space-y-4 shadow-xs">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-stone-100">
                    <h3 className="font-black text-sm text-stone-900 flex items-center gap-2">
                      <Boxes className="w-4 h-4 text-red-800" />
                      <span>تعديل سريع لكميات المخزون لجميع القضايا</span>
                    </h3>

                    <div className="relative min-w-[240px]">
                      <Search className="w-3.5 h-3.5 absolute right-3 top-1/2 -translate-y-1/2 text-stone-400" />
                      <input
                        type="text"
                        value={inventorySearch}
                        onChange={(e) => setInventorySearch(e.target.value)}
                        placeholder="ابحث بالاسم أو رمز SKU..."
                        className="w-full bg-stone-50 border border-stone-200 rounded-xl pr-9 pl-3 py-1.5 text-xs text-stone-900 focus:outline-none focus:border-red-800"
                      />
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-right text-xs">
                      <thead>
                        <tr className="border-b border-stone-200 text-stone-500 pb-3">
                          <th className="py-2 font-bold">القضية</th>
                          <th className="py-2 font-bold">رمز SKU</th>
                          <th className="py-2 font-bold">النوع</th>
                          <th className="py-2 font-bold">السعر</th>
                          <th className="py-2 font-bold text-center">الكمية بالمخزن</th>
                          <th className="py-2 font-bold text-center">أزرار سريعة (+ / -)</th>
                          <th className="py-2 font-bold text-center">حالة التوفر</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-stone-100 text-stone-800">
                        {products
                          .filter(p => !inventorySearch.trim() || p.title.toLowerCase().includes(inventorySearch.toLowerCase()) || p.sku.toLowerCase().includes(inventorySearch.toLowerCase()))
                          .map((p) => {
                            const stockVal = p.stock || 0;
                            const isLow = stockVal > 0 && stockVal < 5;
                            const isOut = stockVal === 0;

                            const updateStockDirect = (newVal: number) => {
                              const updated = { ...p, stock: Math.max(0, newVal) };
                              if (onUpdateProduct) {
                                void runCloudAction(async () => {
                                  await onUpdateProduct(updated);
                                  setInventoryNotice(true);
                                  setTimeout(() => setInventoryNotice(false), 2000);
                                });
                              }
                            };

                            return (
                              <tr key={p.id} className="hover:bg-stone-50">
                                <td className="py-3 font-bold text-stone-900 flex items-center gap-2.5">
                                  <img
                                    src={p.imageUrl}
                                    alt={p.title}
                                    className="w-10 h-10 object-cover rounded-lg border border-stone-200 shrink-0"
                                    onError={(e) => { (e.target as HTMLElement).style.display = 'none'; }}
                                  />
                                  <div>
                                    <span className="block">{p.title}</span>
                                    <span className="text-[10px] text-stone-400 font-normal">{p.subtitle}</span>
                                  </div>
                                </td>
                                <td className="py-3 font-mono font-bold text-stone-600">{p.sku}</td>
                                <td className="py-3">
                                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                    p.type === 'physical' ? 'bg-amber-50 text-amber-900 border border-amber-200' : 'bg-red-50 text-red-900 border border-red-200'
                                  }`}>
                                    {p.type === 'physical' ? 'صندوق ورقي' : 'ملف رقمي'}
                                  </span>
                                </td>
                                <td className="py-3 font-black text-red-800 tabular-nums">{p.price.toFixed(3)} ر.ع</td>
                                <td className="py-3 text-center">
                                  <input
                                    type="number"
                                    min="0"
                                    value={stockVal}
                                    onChange={(e) => updateStockDirect(Number(e.target.value))}
                                    className={`w-20 px-2 py-1 rounded-lg border text-center font-mono font-black text-sm focus:outline-none focus:border-red-800 ${
                                      isOut ? 'border-red-400 bg-red-50 text-red-900' : isLow ? 'border-amber-400 bg-amber-50 text-amber-900' : 'border-stone-300 bg-white text-stone-900'
                                    }`}
                                  />
                                </td>
                                <td className="py-3 text-center">
                                  <div className="flex items-center justify-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() => updateStockDirect(stockVal - 5)}
                                      className="px-2 py-1 rounded bg-stone-100 hover:bg-stone-200 text-stone-700 font-mono font-bold text-xs cursor-pointer"
                                      title="خصم 5 قطع"
                                    >
                                      -5
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => updateStockDirect(stockVal - 1)}
                                      className="px-2 py-1 rounded bg-stone-100 hover:bg-stone-200 text-stone-700 font-mono font-bold text-xs cursor-pointer"
                                      title="خصم قطعة"
                                    >
                                      -1
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => updateStockDirect(stockVal + 1)}
                                      className="px-2 py-1 rounded bg-stone-100 hover:bg-stone-200 text-stone-700 font-mono font-bold text-xs cursor-pointer"
                                      title="إضافة قطعة"
                                    >
                                      +1
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => updateStockDirect(stockVal + 5)}
                                      className="px-2 py-1 rounded bg-red-800 hover:bg-red-900 text-white font-mono font-bold text-xs cursor-pointer"
                                      title="إضافة 5 قطع"
                                    >
                                      +5
                                    </button>
                                  </div>
                                </td>
                                <td className="py-3 text-center">
                                  {isOut ? (
                                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-red-100 text-red-900 text-[10px] font-bold">
                                      ❌ نفد المخزون
                                    </span>
                                  ) : isLow ? (
                                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-bold">
                                      ⚠️ مخزون قليل ({stockVal})
                                    </span>
                                  ) : (
                                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-900 text-[10px] font-bold">
                                      ✓ متوفر ({stockVal})
                                    </span>
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB: ORDERS MANAGEMENT & LIVE PORTAL */}
        {activeTab === 'orders' && (
          <div className="space-y-6">
            
            {/* Top Bar with Portal URL & Notification Chime */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-black text-stone-900">إدارة طلبات المتجر</h2>
                <p className="text-xs text-stone-600 mt-1">
                  تحديث حالات الطلبات، طباعة الفواتير الضريبية PDF، وإرسال تفاصيل الشحن للعميل عبر الواتساب مباشرة
                </p>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => {
                    playOrderChime();
                    setSimulatedAlert('🔔 وصلك طلب جديد تجريبي (#OM-9921) بقيمة 18.500 ر.ع!');
                    setTimeout(() => setSimulatedAlert(null), 4000);
                  }}
                  className="px-3.5 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 font-bold text-xs flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
                  title="سماع نغمة وصول طلب جديد"
                >
                  <Volume2 className="w-4 h-4 text-amber-700" />
                  <span>تجربة صوت إشعار الطلب 🔔</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(directAdminUrl);
                    setCopiedPortalUrl(true);
                    setTimeout(() => setCopiedPortalUrl(false), 2500);
                  }}
                  className="px-3.5 py-2 rounded-xl bg-red-800 hover:bg-red-900 text-white font-bold text-xs flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
                  title="نسخ رابط لوحة التحكم لمتابعة الطلبات على جوالك"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>{copiedPortalUrl ? 'تم نسخ رابط الإدارة ✓' : 'نسخ رابط لوحة التحكم للجوال 📱'}</span>
                </button>
              </div>
            </div>

            {/* Notification alert banner if simulated */}
            {simulatedAlert && (
              <div className="p-4 rounded-2xl bg-emerald-50 border-2 border-emerald-500 text-emerald-900 text-xs font-bold flex items-center justify-between animate-in slide-in-from-top-2 shadow-md">
                <div className="flex items-center gap-2">
                  <Bell className="w-5 h-5 text-emerald-700 animate-bounce" />
                  <span>{simulatedAlert}</span>
                </div>
                <button onClick={() => setSimulatedAlert(null)} className="text-emerald-700 hover:text-emerald-900">
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            {/* 24/7 Mobile Checking Card */}
            <div className="p-4 rounded-2xl bg-linear-to-r from-stone-900 to-red-950 text-white border border-stone-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-red-300 text-xs font-bold">
                  <Smartphone className="w-4 h-4" />
                  <span>رابط دخول لوحة التحكم 24/7 من الهاتف المحمول (والرابط القصير للزباين: <span dir="ltr" className="font-mono text-white">{shortStoreUrl}</span>):</span>
                </div>
                <div className="text-xs font-mono text-amber-300 select-all break-all" dir="ltr">
                  {directAdminUrl}
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0 flex-wrap">
                <PWAInstallButton variant="dark" showFallbackGuide />
                {notificationPermission !== 'unsupported' && (
                  <button
                    type="button"
                    onClick={handleEnableBrowserNotifications}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
                      notificationPermission === 'granted'
                        ? 'bg-emerald-600/20 text-emerald-200 border border-emerald-400/40'
                        : 'bg-amber-400 hover:bg-amber-300 text-stone-950'
                    }`}
                  >
                    <Bell className="w-3.5 h-3.5" />
                    <span>{notificationPermission === 'granted' ? 'إشعارات الجوال مفعّلة ✓' : 'تفعيل إشعارات الجوال 🔔'}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowInvoiceCustomizer((v) => !v)}
                  className="px-3 py-1.5 rounded-lg bg-white text-stone-900 hover:bg-stone-100 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Receipt className="w-3.5 h-3.5 text-red-800" />
                  <span>{showInvoiceCustomizer ? 'إخفاء تخصيص الفاتورة' : 'تخصيص الفاتورة PDF'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('settings');
                    setSettingsSubTab('whatsapp_invoices');
                  }}
                  className="px-3 py-1.5 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 text-sky-100 text-xs font-bold border border-sky-400/40 transition-colors cursor-pointer flex items-center gap-1.5"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{telegramStatus.configured ? 'تلغرام متصل ✓' : 'ربط إشعارات تلغرام'}</span>
                </button>
              </div>
            </div>

            {showInvoiceCustomizer && (
              <div className="p-6 rounded-2xl bg-white border border-stone-200 space-y-5 shadow-xs">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-100 pb-3">
                  <div>
                    <h3 className="font-black text-sm text-stone-900 flex items-center gap-2">
                      <Receipt className="w-4 h-4 text-red-800" />
                      <span>تهيئة وتخصيص الفواتير الضريبية (PDF)</span>
                    </h3>
                    <p className="text-[11px] text-stone-500 mt-0.5">
                      اختر العناصر الظاهرة في الفاتورة ونص الشكر وشروط الاستبدال
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {onViewInvoice && orders[0] && (
                      <button
                        type="button"
                        onClick={() => onViewInvoice(orders[0])}
                        className="px-3 py-1.5 rounded-lg bg-stone-900 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                      >
                        <Printer className="w-3.5 h-3.5 text-red-400" />
                        <span>معاينة فاتورة PDF</span>
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={isSavingSettings}
                      onClick={() => {
                        void persistSettings(settingsForm, 'تم حفظ تهيئة الفواتير بنجاح!');
                      }}
                      className="px-4 py-1.5 rounded-lg bg-red-800 hover:bg-red-900 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>حفظ الفواتير</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
                  {[
                    { key: 'showLogo' as const, title: 'شعار المتجر (Logo)' },
                    { key: 'showCrNumber' as const, title: 'السجل التجاري (CR)' },
                    { key: 'showVatNumber' as const, title: 'الرقم الضريبي (VAT ID)' },
                    { key: 'showRiyadaNumber' as const, title: 'بطاقة ريادة الأعمال' },
                    { key: 'showBankDetails' as const, title: 'بيانات البنك والآيبان' },
                    { key: 'showQrCode' as const, title: 'رمز الاستجابة السريعة (QR)' },
                    { key: 'showCustomerAddress' as const, title: 'عنوان العميل والشحن' },
                    { key: 'showStampSignature' as const, title: 'الختم والتوقيع' }
                  ].map((item) => (
                    <label key={item.key} className="flex items-center gap-2 p-2.5 rounded-xl bg-stone-50 border border-stone-200 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={settingsForm.invoices?.[item.key] !== false}
                        onChange={(e) => setSettingsForm({
                          ...settingsForm,
                          invoices: { ...settingsForm.invoices, [item.key]: e.target.checked }
                        })}
                        className="w-4 h-4 accent-red-800"
                      />
                      <span className="font-bold text-stone-900">{item.title}</span>
                    </label>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="block font-bold text-stone-800 mb-1">بادئة رقم الفاتورة</label>
                    <input
                      type="text"
                      value={settingsForm.invoices?.invoicePrefix || 'INV-OM-'}
                      onChange={(e) => setSettingsForm({
                        ...settingsForm,
                        invoices: { ...settingsForm.invoices, invoicePrefix: e.target.value }
                      })}
                      className="w-full bg-stone-50 border border-stone-300 rounded-xl px-3 py-2 font-mono font-bold"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-stone-800 mb-1">نص التوقيع والاعتماد</label>
                    <input
                      type="text"
                      value={settingsForm.invoices?.signatureText || ''}
                      onChange={(e) => setSettingsForm({
                        ...settingsForm,
                        invoices: { ...settingsForm.invoices, signatureText: e.target.value }
                      })}
                      className="w-full bg-stone-50 border border-stone-300 rounded-xl px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-stone-800 mb-1">رسالة الشكر أسفل الفاتورة</label>
                    <input
                      type="text"
                      value={settingsForm.invoices?.thankYouMessage || ''}
                      onChange={(e) => setSettingsForm({
                        ...settingsForm,
                        invoices: { ...settingsForm.invoices, thankYouMessage: e.target.value }
                      })}
                      className="w-full bg-stone-50 border border-stone-300 rounded-xl px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-stone-800 mb-1">شروط الفاتورة وسياسة الاستبدال</label>
                    <input
                      type="text"
                      value={settingsForm.invoices?.invoiceTerms || ''}
                      onChange={(e) => setSettingsForm({
                        ...settingsForm,
                        invoices: { ...settingsForm.invoices, invoiceTerms: e.target.value }
                      })}
                      className="w-full bg-stone-50 border border-stone-300 rounded-xl px-3 py-2"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Orders Table */}
            <div className="p-6 rounded-2xl bg-white border border-stone-200 space-y-4 shadow-xs">
              {thawaniVerifyFeedback && (
                <div
                  className={`p-3 rounded-xl text-xs font-bold border ${
                    thawaniVerifyFeedback.type === 'success'
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                      : 'bg-amber-50 border-amber-200 text-amber-900'
                  }`}
                >
                  {thawaniVerifyFeedback.text}
                </div>
              )}
              <div className="overflow-x-auto">
                <table className="w-full text-right text-xs">
                  <thead>
                    <tr className="border-b border-stone-200 text-stone-500 pb-3">
                      <th className="py-2 font-bold">رقم الطلب</th>
                      <th className="py-2 font-bold">العميل والجوال</th>
                      <th className="py-2 font-bold">المدينة والعنوان</th>
                      <th className="py-2 font-bold">القضايا المطلوبة</th>
                      <th className="py-2 font-bold">المبلغ</th>
                      <th className="py-2 font-bold">طريقة وحالة الدفع</th>
                      <th className="py-2 font-bold">حالة الطلب</th>
                      <th className="py-2 font-bold text-center">الفاتورة والتواصل</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100 text-stone-800">
                    {orders.map((o) => (
                      <tr key={o.id} className="hover:bg-stone-50">
                        <td className="py-3 font-mono font-bold text-red-800">
                          #{o.id}
                          <div className="text-[10px] text-stone-500 font-sans">{o.createdAt}</div>
                        </td>
                        <td className="py-3">
                          <div className="font-bold text-stone-900">{o.customer.fullName}</div>
                          <div className="text-[10px] text-stone-500 font-mono" dir="ltr">{o.customer.phone}</div>
                        </td>
                        <td className="py-3">
                          <div className="font-bold text-stone-900">{o.customer.city}</div>
                          <div className="text-[10px] text-stone-500 truncate max-w-xs">{o.customer.address || 'توصيل عبر شركة الشحن'}</div>
                        </td>
                        <td className="py-3">
                          {o.items.map((it, i) => (
                            <div key={i} className="text-stone-700 font-medium truncate max-w-xs">
                              {it.productTitle} ×{it.quantity}
                            </div>
                          ))}
                          {o.isGift && (
                            <div className="text-[10px] text-amber-800 font-bold mt-0.5">
                              🎁 هدية {o.giftRecipientName ? `لـ ${o.giftRecipientName}` : ''}
                            </div>
                          )}
                          {o.orderNotes && (
                            <div className="text-[10px] text-stone-600 mt-0.5 max-w-xs break-words">
                              📝 ملاحظة: {o.orderNotes}
                            </div>
                          )}
                        </td>
                        <td className="py-3 font-black text-red-800 tabular-nums">{o.total.toFixed(3)} ر.ع</td>
                        <td className="py-3 space-y-1">
                          <div className="text-[11px] font-bold text-[#0B1220]">
                            {o.paymentMethod === 'applepay'
                              ? 'أبل باي (Apple Pay)'
                              : o.paymentMethod === 'card'
                              ? 'فيزا / بطاقة البنك'
                              : o.paymentMethod === 'bank_transfer'
                              ? 'تحويل بنكي'
                              : o.paymentMethod === 'cod'
                              ? 'عند الاستلام'
                              : 'بوابة ثواني'}
                          </div>
                          {o.bankReferenceNumber && (
                            <div className="text-[10px] font-mono text-stone-500" dir="ltr">
                              {o.bankReferenceNumber}
                            </div>
                          )}
                          <span
                            className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                              o.paymentStatus === 'paid'
                                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                : o.paymentStatus === 'failed'
                                ? 'bg-red-50 text-red-800 border-red-200'
                                : 'bg-amber-50 text-amber-800 border-amber-200'
                            }`}
                          >
                            {o.paymentStatus === 'paid' ? 'مدفوع ✓' : o.paymentStatus === 'failed' ? 'فشل السداد' : 'بانتظار السداد'}
                          </span>
                          {o.thawaniSessionId && o.paymentStatus !== 'paid' && onVerifyThawaniOrder && (
                            <div>
                              <button
                                type="button"
                                disabled={verifyingOrderId === o.id}
                                onClick={async () => {
                                  setVerifyingOrderId(o.id);
                                  setThawaniVerifyFeedback(null);
                                  try {
                                    const result = await onVerifyThawaniOrder(o);
                                    setThawaniVerifyFeedback({
                                      type: result.paid ? 'success' : 'info',
                                      text: result.message,
                                    });
                                  } finally {
                                    setVerifyingOrderId(null);
                                  }
                                }}
                                className="mt-1 px-2 py-0.5 rounded bg-sky-50 hover:bg-sky-100 text-sky-900 border border-sky-200 text-[10px] font-bold cursor-pointer disabled:opacity-50"
                              >
                                {verifyingOrderId === o.id ? 'جاري التحقق...' : 'تحقق من ثواني 🔄'}
                              </button>
                            </div>
                          )}
                        </td>
                        <td className="py-3 space-y-1.5">
                          <select
                            value={o.status}
                            onChange={(e) => {
                              const nextStatus = e.target.value as OrderStatus;
                              void runCloudAction(() => onUpdateOrderStatus(o.id, nextStatus), 'تم تحديث حالة الطلب.');
                            }}
                            className="w-full bg-white border border-stone-300 rounded-lg px-2.5 py-1 text-xs text-stone-900 focus:outline-none focus:border-red-800 font-bold shadow-xs cursor-pointer"
                          >
                            <option value="new">طلب جديد</option>
                            <option value="processing">جاري التجهيز</option>
                            <option value="shipped">تم الشحن</option>
                            <option value="delivered">تم التوصيل</option>
                            <option value="cancelled">ملغي</option>
                          </select>

                          {/* Waybill / Courier Tracking Number Input (e.g. Jeenakom) */}
                          <div className="flex items-center gap-1">
                            <input
                              type="text"
                              dir="ltr"
                              value={trackingDrafts[o.id] ?? o.trackingNumber ?? ''}
                              onChange={(e) =>
                                setTrackingDrafts((prev) => ({ ...prev, [o.id]: e.target.value }))
                              }
                              placeholder="رقم بوليصة جيناكم..."
                              className="w-28 bg-stone-50 border border-stone-300 rounded-md px-2 py-1 text-[10px] font-mono text-stone-900 focus:outline-none focus:border-red-800"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                const val = (trackingDrafts[o.id] ?? o.trackingNumber ?? '').trim();
                                if (!val) return;
                                void runCloudAction(
                                  () => onUpdateOrderStatus(o.id, o.status, val),
                                  `تم حفظ رقم بوليصة التتبع (${val}) للطلب #${o.id}`
                                );
                              }}
                              className="px-2 py-1 rounded-md bg-stone-800 hover:bg-red-800 text-white text-[10px] font-bold cursor-pointer shrink-0"
                              title="حفظ رقم بوليصة شركة الشحن في صفحة تتبع الطلب"
                            >
                              حفظ
                            </button>
                          </div>
                        </td>
                        <td className="py-3 text-center">
                          <div className="flex flex-wrap items-center justify-center gap-1.5">
                            {/* Invoice PDF Trigger */}
                            <button
                              type="button"
                              onClick={() => {
                                if (onViewInvoice) onViewInvoice(o);
                              }}
                              className="px-2.5 py-1 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-800 font-bold text-[11px] flex items-center gap-1 transition-colors cursor-pointer"
                              title="عرض وطباعة الفاتورة الضريبية الرسمية كـ PDF"
                            >
                              <Printer className="w-3.5 h-3.5 text-red-800" />
                              <span>فاتورة PDF</span>
                            </button>

                            {/* Direct WhatsApp Full Invoice Details for Any Payment Method (Apple Pay / Visa / Bank Transfer) */}
                            <a
                              href={buildCustomerWhatsappUrl(o, settingsForm)}
                              target="_blank"
                              rel="noreferrer"
                              className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] flex items-center gap-1 transition-colors shadow-xs"
                              title="إرسال تفاصيل الفاتورة الكاملة للعميل عبر الواتساب (لأي طلب: أبل باي، فيزا، أو تحويل)"
                            >
                              <MessageCircle className="w-3.5 h-3.5" />
                              <span>إرسال الفاتورة واتس</span>
                            </a>

                            {/* Quick Copy Invoice Text */}
                            <button
                              type="button"
                              onClick={() => {
                                navigator.clipboard.writeText(buildWhatsappInvoiceMessage(o, settingsForm));
                                setCopiedInvoiceOrderId(o.id);
                                setTimeout(() => setCopiedInvoiceOrderId(null), 2000);
                              }}
                              className="px-2 py-1 rounded-lg bg-stone-50 hover:bg-stone-100 text-stone-700 border border-stone-200 text-[10px] font-bold flex items-center gap-1 cursor-pointer"
                              title="نسخ نص تفاصيل الفاتورة"
                            >
                              {copiedInvoiceOrderId === o.id ? (
                                <Check className="w-3 h-3 text-emerald-600" />
                              ) : (
                                <Copy className="w-3 h-3" />
                              )}
                              <span>{copiedInvoiceOrderId === o.id ? 'نُسخ' : 'نسخ'}</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

          </div>
        )}

        {/* TAB: SALLA ABANDONED CARTS (السلات المتروكة) */}
        {activeTab === 'abandoned_carts' && (
          <div className="space-y-6 animate-fadeIn">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-900 font-bold text-[10px]">
                    ميزة سلة الحصرية ⭐
                  </span>
                  <h2 className="text-2xl font-black text-stone-900">السلات المتروكة (Abandoned Carts)</h2>
                </div>
                <p className="text-xs text-stone-600 mt-1">
                  استرجع العملاء الذين وضعوا قضايا في سلة المشتريات ولم يكملوا الدفع، وأرسل لهم كوبون خصم تحفيزي بالواتساب بنقرة واحدة!
                </p>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-stone-600">
                  كود الاسترجاع الافتراضي:
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-stone-900 text-amber-400 font-mono font-black text-xs">
                  COMEBACK15 (خصم 15%)
                </span>
              </div>
            </div>

            {/* KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="p-5 rounded-2xl bg-white border border-stone-200 shadow-xs space-y-1">
                <div className="flex items-center justify-between text-stone-500 text-xs font-bold">
                  <span>السلات المتروكة حالياً</span>
                  <ShoppingCart className="w-4 h-4 text-amber-500" />
                </div>
                <div className="text-2xl font-black text-stone-900">
                  {localAbandonedCarts.length} سلات
                </div>
                <div className="text-[11px] text-stone-500">عملاء بانتظار رسالة تذكير</div>
              </div>

              <div className="p-5 rounded-2xl bg-white border border-stone-200 shadow-xs space-y-1">
                <div className="flex items-center justify-between text-stone-500 text-xs font-bold">
                  <span>القيمة المالية المعلقة</span>
                  <Coins className="w-4 h-4 text-red-800" />
                </div>
                <div className="text-2xl font-black text-red-800 tabular-nums">
                  {localAbandonedCarts.reduce((sum, c) => sum + c.total, 0).toFixed(3)} ر.ع
                </div>
                <div className="text-[11px] text-emerald-600 font-bold">يمكن استرجاع ما يصل إلى 40% منها</div>
              </div>

              <div className="p-5 rounded-2xl bg-white border border-stone-200 shadow-xs space-y-1">
                <div className="flex items-center justify-between text-stone-500 text-xs font-bold">
                  <span>السلات المسترجعة بنجاح</span>
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                </div>
                <div className="text-2xl font-black text-emerald-700">
                  {localAbandonedCarts.filter(c => c.recoverySent).length} عملاء
                </div>
                <div className="text-[11px] text-stone-500">تمت مراسلتهم بالواتساب</div>
              </div>
            </div>

            {/* Abandoned Carts Table */}
            <div className="bg-white rounded-3xl border border-stone-200 p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-stone-900 text-sm">قائمة السلات غير المكتملة</h3>
                <span className="text-xs text-stone-500">
                  تحديث فوري لكل عميل يغادر صفحة الدفع
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-right text-xs">
                  <thead>
                    <tr className="border-b border-stone-200 text-stone-500 pb-3">
                      <th className="py-2.5 font-bold">العميل والجوال</th>
                      <th className="py-2.5 font-bold">الولاية</th>
                      <th className="py-2.5 font-bold">محتويات السلة</th>
                      <th className="py-2.5 font-bold">المبلغ</th>
                      <th className="py-2.5 font-bold">وقت الترك</th>
                      <th className="py-2.5 font-bold text-center">حالة الاسترجاع</th>
                      <th className="py-2.5 font-bold text-center">إجراء سلة</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100 text-stone-800">
                    {localAbandonedCarts.map((cart) => {
                      const msg = `مرحباً ${cart.customerName}! 🔍\nلاحظنا في متجر (ملف قضية) أنك تركت قضاياك في السلة.\nلإكمال طلبك وحل القضية الجنائية اليوم، يسرنا إهداؤك كود خصم خاص 15%:\nكود الخصم: ${cart.recoveryDiscountCode}\nرابط إكمال السلة مباشرة: ${shortStoreUrl}`;
                      const waLink = `https://wa.me/${cart.phone}?text=${encodeURIComponent(msg)}`;

                      return (
                        <tr key={cart.id} className="hover:bg-stone-50">
                          <td className="py-3">
                            <div className="font-bold text-stone-900">{cart.customerName}</div>
                            <div className="text-[10px] text-stone-500 font-mono" dir="ltr">{cart.phone}</div>
                          </td>
                          <td className="py-3 font-medium text-stone-700">
                            {cart.city}
                          </td>
                          <td className="py-3">
                            {cart.items.map((it, idx) => (
                              <div key={idx} className="text-stone-700 font-medium truncate max-w-xs">
                                {it.productTitle} ×{it.quantity}
                              </div>
                            ))}
                          </td>
                          <td className="py-3 font-black text-red-800 tabular-nums">
                            {cart.total.toFixed(3)} ر.ع
                          </td>
                          <td className="py-3 text-[11px] text-stone-500">
                            {cart.abandonedAt}
                          </td>
                          <td className="py-3 text-center">
                            {cart.recoverySent ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                                <Check className="w-3 h-3" />
                                <span>تم إرسال الكوبون</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">
                                <span>بانتظار المراسلة</span>
                              </span>
                            )}
                          </td>
                          <td className="py-3 text-center">
                            <a
                              href={waLink}
                              target="_blank"
                              rel="noreferrer"
                              onClick={() => {
                                setLocalAbandonedCarts(prev =>
                                  prev.map(c => c.id === cart.id ? { ...c, recoverySent: true } : c)
                                );
                                if (onRecoverAbandonedCart) onRecoverAbandonedCart(cart.id);
                              }}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs transition-colors cursor-pointer"
                              title="إرسال رسالة تذكير بالواتساب مع كود الخصم"
                            >
                              <MessageCircle className="w-3.5 h-3.5" />
                              <span>استرجاع بالواتساب 💬</span>
                            </a>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB: SALLA CUSTOMER CRM & REVIEWS (إدارة العملاء والتقييمات) */}
        {activeTab === 'customers' && (
          <div className="space-y-6 animate-fadeIn">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded bg-sky-100 text-sky-900 font-bold text-[10px]">
                    نظام سلة CRM 👥
                  </span>
                  <h2 className="text-2xl font-black text-stone-900">العملاء والتقييمات</h2>
                </div>
                <p className="text-xs text-stone-600 mt-1">
                  سجل كامل للمشترين والمحققين في عُمان مع إدارة آراء وتقييمات العملاء الظاهرة في المتجر
                </p>
              </div>

              {/* Sub-tab toggle: CRM vs Reviews */}
              <div className="flex items-center gap-2 bg-white p-1.5 rounded-2xl border border-stone-200 shadow-xs self-start sm:self-auto">
                <button
                  type="button"
                  onClick={() => setCustomerSubTab('crm')}
                  className={`px-4 py-2 rounded-xl text-xs font-black transition-colors cursor-pointer flex items-center gap-1.5 ${
                    customerSubTab === 'crm'
                      ? 'bg-red-800 text-white shadow-xs'
                      : 'text-stone-700 hover:bg-stone-100'
                  }`}
                >
                  <Users className="w-3.5 h-3.5" />
                  <span>سجل العملاء ({localCustomers.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setCustomerSubTab('reviews')}
                  className={`px-4 py-2 rounded-xl text-xs font-black transition-colors cursor-pointer flex items-center gap-1.5 ${
                    customerSubTab === 'reviews'
                      ? 'bg-red-800 text-white shadow-xs'
                      : 'text-stone-700 hover:bg-stone-100'
                  }`}
                >
                  <Star className="w-3.5 h-3.5" />
                  <span>التقييمات وآراء المحققين ({reviews.length})</span>
                </button>
              </div>
            </div>

            {customerSubTab === 'crm' && (
              <>
                {/* Customer Search */}
                <div className="relative w-full sm:w-80">
                  <Search className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 pointer-events-none" />
                  <input
                    type="text"
                    placeholder="بحث باسم العميل، الهاتف، أو المدينة..."
                    value={customerSearch}
                    onChange={(e) => setCustomerSearch(e.target.value)}
                    className="w-full bg-white border border-stone-200 rounded-xl pr-9 pl-3 py-2 text-xs text-stone-900 focus:outline-none focus:border-red-800 shadow-xs"
                  />
                </div>

                {/* KPI Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="p-5 rounded-2xl bg-white border border-stone-200 shadow-xs space-y-1">
                    <div className="flex items-center justify-between text-stone-500 text-xs font-bold">
                      <span>إجمالي العملاء</span>
                      <Users className="w-4 h-4 text-sky-600" />
                    </div>
                    <div className="text-2xl font-black text-stone-900">
                      {localCustomers.length} عملاء
                    </div>
                    <div className="text-[11px] text-stone-500">من مختلف ولايات السلطنة</div>
                  </div>

                  <div className="p-5 rounded-2xl bg-white border border-stone-200 shadow-xs space-y-1">
                    <div className="flex items-center justify-between text-stone-500 text-xs font-bold">
                      <span>العملاء المميزون (VIP)</span>
                      <Award className="w-4 h-4 text-amber-500" />
                    </div>
                    <div className="text-2xl font-black text-amber-600">
                      {localCustomers.filter(c => c.isVip).length} محققين VIP
                    </div>
                    <div className="text-[11px] text-stone-500">أكثر من طلبين لكل عميل</div>
                  </div>

                  <div className="p-5 rounded-2xl bg-white border border-stone-200 shadow-xs space-y-1">
                    <div className="flex items-center justify-between text-stone-500 text-xs font-bold">
                      <span>متوسط إنفاق العميل</span>
                      <Coins className="w-4 h-4 text-emerald-600" />
                    </div>
                    <div className="text-2xl font-black text-emerald-700 tabular-nums">
                      {(localCustomers.reduce((s, c) => s + c.totalSpent, 0) / (localCustomers.length || 1)).toFixed(3)} ر.ع
                    </div>
                    <div className="text-[11px] text-stone-500">القيمة التراكمية لكل محقق</div>
                  </div>
                </div>

                {/* Customer Table */}
                <div className="bg-white rounded-3xl border border-stone-200 p-6 shadow-sm space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-stone-900 text-sm">سجل بيانات العملاء</h3>
                    <span className="text-xs text-stone-500">
                      عرض {localCustomers.length} عميل
                    </span>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-right text-xs">
                      <thead>
                        <tr className="border-b border-stone-200 text-stone-500 pb-3">
                          <th className="py-2.5 font-bold">العميل</th>
                          <th className="py-2.5 font-bold">رقم الجوال والبريد</th>
                          <th className="py-2.5 font-bold">المدينة / الولاية</th>
                          <th className="py-2.5 font-bold text-center">الطلبات المكتملة</th>
                          <th className="py-2.5 font-bold">إجمالي الإنفاق</th>
                          <th className="py-2.5 font-bold">آخر طلب</th>
                          <th className="py-2.5 font-bold text-center">ملاحظات والتواصل</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-stone-100 text-stone-800">
                        {localCustomers
                          .filter(c => 
                            !customerSearch || 
                            c.name.toLowerCase().includes(customerSearch.toLowerCase()) ||
                            c.phone.includes(customerSearch) ||
                            c.city.toLowerCase().includes(customerSearch.toLowerCase())
                          )
                          .map((cust) => {
                            const waChat = `https://wa.me/${cust.phone}?text=${encodeURIComponent(`مرحباً أستاذ ${cust.name}! معكم إدارة متجر ملف قضية، نتمنى أنك استمتعت بالقضايا الجنائية.`)}`;

                            return (
                              <tr key={cust.id} className="hover:bg-stone-50">
                                <td className="py-3">
                                  <div className="flex items-center gap-2">
                                    <div className="w-7 h-7 rounded-full bg-stone-100 text-stone-700 font-bold flex items-center justify-center text-[11px]">
                                      {cust.name.slice(0, 1)}
                                    </div>
                                    <div>
                                      <div className="font-bold text-stone-900 flex items-center gap-1.5">
                                        <span>{cust.name}</span>
                                        {cust.isVip && (
                                          <span className="bg-amber-100 text-amber-900 text-[9px] font-black px-1.5 py-0.2 rounded border border-amber-300">
                                            VIP ⭐
                                          </span>
                                        )}
                                      </div>
                                    </div>
                                  </div>
                                </td>
                                <td className="py-3">
                                  <div className="font-mono text-stone-900" dir="ltr">{cust.phone}</div>
                                  <div className="text-[10px] text-stone-400 font-sans">{cust.email}</div>
                                </td>
                                <td className="py-3 font-medium text-stone-700">
                                  {cust.city}
                                </td>
                                <td className="py-3 text-center">
                                  <span className="px-2 py-0.5 rounded-full bg-stone-100 text-stone-800 font-mono font-bold text-xs">
                                    {cust.totalOrders} طلبات
                                  </span>
                                </td>
                                <td className="py-3 font-black text-red-800 tabular-nums">
                                  {cust.totalSpent.toFixed(3)} ر.ع
                                </td>
                                <td className="py-3 font-mono text-[11px] text-stone-500">
                                  {cust.lastOrderDate}
                                </td>
                                <td className="py-3 text-center">
                                  <div className="flex items-center justify-center gap-1.5">
                                    <a
                                      href={waChat}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-bold text-[11px] flex items-center gap-1 border border-emerald-200 transition-colors"
                                      title="مراسلة عبر واتساب"
                                    >
                                      <MessageCircle className="w-3 h-3 text-emerald-600" />
                                      <span>واتساب</span>
                                    </a>

                                    <button
                                      onClick={() => {
                                        setLocalCustomers(prev =>
                                          prev.map(c => c.id === cust.id ? { ...c, isVip: !c.isVip } : c)
                                        );
                                      }}
                                      className={`px-2 py-1 rounded-lg text-[10px] font-bold border transition-colors cursor-pointer ${
                                        cust.isVip
                                          ? 'bg-amber-100 text-amber-900 border-amber-300'
                                          : 'bg-stone-50 text-stone-600 border-stone-200 hover:bg-stone-100'
                                      }`}
                                      title="تغيير شارة VIP"
                                    >
                                      {cust.isVip ? 'إلغاء VIP' : '+ ترقية VIP'}
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            )}

            {customerSubTab === 'reviews' && (
              <div className="space-y-6">
                {/* Reviews Section Visibility Toggle */}
                <label className="flex items-center justify-between p-4 rounded-2xl bg-white border border-stone-200 shadow-xs cursor-pointer hover:bg-stone-50 text-xs">
                  <div className="flex items-center gap-2.5">
                    <Eye className="w-4 h-4 text-red-800 shrink-0" />
                    <div>
                      <span className="font-black text-stone-900 block">إظهار قسم «آراء العملاء» في الصفحة الرئيسية</span>
                      <span className="text-[11px] text-stone-500">تفعيل أو إخفاء قسم آراء وتقييمات المشترين أمام الزوار</span>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={settingsForm.sections?.showReviews !== false}
                    onChange={(e) => {
                      const updated: StoreSettings = {
                        ...settingsForm,
                        sections: { ...settingsForm.sections, showReviews: e.target.checked }
                      };
                      setSettingsForm(updated);
                      void persistSettings(updated, 'تم تحديث ظهور قسم التقييمات في المتجر!');
                    }}
                    className="w-4 h-4 accent-red-800 shrink-0"
                  />
                </label>

                {/* Reviews KPIs */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="p-5 rounded-2xl bg-white border border-stone-200 shadow-xs space-y-1">
                    <div className="flex items-center justify-between text-stone-500 text-xs font-bold">
                      <span>إجمالي التقييمات</span>
                      <Star className="w-4 h-4 text-amber-500" />
                    </div>
                    <div className="text-2xl font-black text-stone-900">{reviews.length} تقييم</div>
                    <div className="text-[11px] text-stone-500">محفوظة ومزامنة مع المتجر</div>
                  </div>

                  <div className="p-5 rounded-2xl bg-white border border-stone-200 shadow-xs space-y-1">
                    <div className="flex items-center justify-between text-stone-500 text-xs font-bold">
                      <span>متوسط التقييم العام</span>
                      <Sparkles className="w-4 h-4 text-amber-500" />
                    </div>
                    <div className="text-2xl font-black text-amber-600 tabular-nums">
                      ★ {reviews.length > 0 ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1) : '5.0'}
                    </div>
                    <div className="text-[11px] text-stone-500">من أصل 5 نجوم</div>
                  </div>

                  <div className="p-5 rounded-2xl bg-white border border-stone-200 shadow-xs space-y-1">
                    <div className="flex items-center justify-between text-stone-500 text-xs font-bold">
                      <span>التقييمات المنشورة للزوار</span>
                      <Eye className="w-4 h-4 text-emerald-600" />
                    </div>
                    <div className="text-2xl font-black text-emerald-700">
                      {reviews.filter(r => r.isVisible !== false).length} تقييم ظاهر
                    </div>
                    <div className="text-[11px] text-stone-500">تظهر في الواجهة الرئيسية للمتجر</div>
                  </div>
                </div>

                {/* Add New Review Form */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!reviewAuthor.trim() || !reviewComment.trim() || !onAddReview) return;
                    const chosenProduct = products.find((p) => p.id === reviewProductId) || products[0];
                    const newRev: Review = {
                      id: `rev-${Date.now()}`,
                      author: reviewAuthor.trim(),
                      city: reviewCity.trim() || 'مسقط',
                      productId: chosenProduct?.id,
                      caseTitle: chosenProduct?.title || 'تجربة ملف قضية',
                      rating: reviewRating,
                      date: new Date().toISOString().split('T')[0],
                      comment: reviewComment.trim(),
                      verifiedBuyer: reviewVerified,
                      isVisible: true
                    };
                    void runCloudAction(async () => {
                      await onAddReview(newRev);
                      setReviewAuthor('');
                      setReviewComment('');
                      setReviewRating(5);
                    }, 'تم نشر تقييم العميل في المتجر.');
                  }}
                  className="bg-white rounded-3xl border border-stone-200 p-6 shadow-xs space-y-4"
                >
                  <h3 className="font-black text-sm text-stone-900 flex items-center gap-2">
                    <Plus className="w-4 h-4 text-red-800" />
                    <span>إضافة تقييم عميل جديد</span>
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
                    <div>
                      <label className="block font-bold text-stone-700 mb-1">اسم العميل *</label>
                      <input
                        type="text"
                        required
                        value={reviewAuthor}
                        onChange={(e) => setReviewAuthor(e.target.value)}
                        placeholder="مثال: أميرة السيابية"
                        className="w-full bg-stone-50 border border-stone-300 rounded-xl px-3 py-2 text-xs text-stone-900"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-stone-700 mb-1">الولاية / المدينة</label>
                      <input
                        type="text"
                        value={reviewCity}
                        onChange={(e) => setReviewCity(e.target.value)}
                        placeholder="مسقط"
                        className="w-full bg-stone-50 border border-stone-300 rounded-xl px-3 py-2 text-xs text-stone-900"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-stone-700 mb-1">القضية المقيّمة</label>
                      <select
                        value={reviewProductId}
                        onChange={(e) => setReviewProductId(e.target.value)}
                        className="w-full bg-stone-50 border border-stone-300 rounded-xl px-3 py-2 text-xs text-stone-900"
                      >
                        {products.map((prod) => (
                          <option key={prod.id} value={prod.id}>{prod.title}</option>
                        ))}
                        {products.length === 0 && <option value="">تجربة ملف قضية</option>}
                      </select>
                    </div>
                    <div>
                      <label className="block font-bold text-stone-700 mb-1">التقييم (نجوم)</label>
                      <select
                        value={reviewRating}
                        onChange={(e) => setReviewRating(Number(e.target.value))}
                        className="w-full bg-stone-50 border border-stone-300 rounded-xl px-3 py-2 text-xs text-amber-600 font-bold"
                      >
                        <option value={5}>★★★★★ (5/5)</option>
                        <option value={4}>★★★★☆ (4/5)</option>
                        <option value={3}>★★★☆☆ (3/5)</option>
                        <option value={2}>★★☆☆☆ (2/5)</option>
                        <option value={1}>★☆☆☆☆ (1/5)</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-stone-700 mb-1">نص رأي العميل *</label>
                    <textarea
                      rows={2}
                      required
                      value={reviewComment}
                      onChange={(e) => setReviewComment(e.target.value)}
                      placeholder="اكتب تعليق العميل حول القضية وجودة التغليف..."
                      className="w-full bg-stone-50 border border-stone-300 rounded-xl p-3 text-xs text-stone-900"
                    />
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <label className="flex items-center gap-2 text-xs font-bold text-stone-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={reviewVerified}
                        onChange={(e) => setReviewVerified(e.target.checked)}
                        className="w-4 h-4 accent-red-800"
                      />
                      <span>توثيق الشارة كـ "مشتري موثق" ✓</span>
                    </label>

                    <button
                      type="submit"
                      className="px-5 py-2.5 rounded-xl bg-red-800 hover:bg-red-900 text-white text-xs font-black shadow-xs cursor-pointer"
                    >
                      نشر التقييم في المتجر
                    </button>
                  </div>
                </form>

                {/* Existing Reviews List */}
                <div className="bg-white rounded-3xl border border-stone-200 p-6 shadow-xs space-y-4">
                  <h3 className="font-black text-sm text-stone-900">قائمة تقييمات المحققين ({reviews.length})</h3>
                  {reviews.length === 0 ? (
                    <p className="text-xs text-stone-400 text-center py-6">لا توجد تقييمات مضافة بعد.</p>
                  ) : (
                    <div className="space-y-3">
                      {reviews.map((rev) => (
                        <div
                          key={rev.id}
                          className={`p-4 rounded-2xl border transition-colors ${
                            rev.isVisible === false ? 'bg-stone-50 border-stone-200 opacity-75' : 'bg-[#faf8f6] border-stone-200'
                          }`}
                        >
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-stone-200/70">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-black text-xs text-stone-900">{rev.author}</span>
                              <span className="text-[11px] text-stone-500">({rev.city})</span>
                              <span className="text-amber-500 text-xs font-bold">
                                {'★'.repeat(rev.rating)}{'☆'.repeat(Math.max(0, 5 - rev.rating))}
                              </span>
                              {rev.verifiedBuyer && (
                                <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                                  مشتري موثق ✓
                                </span>
                              )}
                              {rev.isVisible === false && (
                                <span className="px-2 py-0.5 rounded bg-stone-200 text-stone-700 text-[10px] font-bold">
                                  مخفي عن الزوار
                                </span>
                              )}
                            </div>

                            <div className="flex items-center gap-1.5">
                              {onUpdateReview && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => void runCloudAction(() => onUpdateReview({ ...rev, verifiedBuyer: !rev.verifiedBuyer }), 'تم تحديث حالة توثيق التقييم.')}
                                    className="px-2 py-1 rounded-lg bg-white border border-stone-300 text-[10px] font-bold text-stone-700 hover:bg-stone-100 cursor-pointer"
                                  >
                                    {rev.verifiedBuyer ? 'إلغاء التوثيق' : 'توثيق المشتري'}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => void runCloudAction(() => onUpdateReview({ ...rev, isVisible: rev.isVisible === false }), 'تم تحديث ظهور التقييم.')}
                                    className="px-2.5 py-1 rounded-lg bg-white border border-stone-300 text-[10px] font-bold text-stone-800 hover:bg-stone-100 flex items-center gap-1 cursor-pointer"
                                  >
                                    {rev.isVisible === false ? <Eye className="w-3 h-3 text-emerald-700" /> : <EyeOff className="w-3 h-3 text-stone-500" />}
                                    <span>{rev.isVisible === false ? 'إظهار' : 'إخفاء'}</span>
                                  </button>
                                </>
                              )}
                              {onDeleteReview && (
                                confirmDeleteReviewId === rev.id ? (
                                  <div className="flex items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        void runCloudAction(async () => {
                                          await onDeleteReview(rev.id);
                                          setConfirmDeleteReviewId(null);
                                        }, 'تم حذف التقييم.');
                                      }}
                                      className="px-2 py-1 rounded-lg bg-red-800 text-white text-[10px] font-black cursor-pointer"
                                    >
                                      تأكيد
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteReviewId(null)}
                                      className="px-2 py-1 rounded-lg bg-white border border-stone-300 text-[10px] font-bold text-stone-700 cursor-pointer"
                                    >
                                      إلغاء
                                    </button>
                                  </div>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteReviewId(rev.id)}
                                    className="p-1.5 rounded-lg text-stone-400 hover:text-red-700 hover:bg-red-50 cursor-pointer"
                                    title="حذف التقييم"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )
                              )}
                            </div>
                          </div>

                          <p className="text-xs text-stone-700 mt-2 leading-relaxed">{rev.comment}</p>
                          <div className="flex items-center justify-between text-[10px] text-stone-500 mt-2">
                            <span className="font-bold text-red-800">القضية: {rev.caseTitle}</span>
                            <span className="font-mono">{rev.date}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}



        {/* TAB: EXPENSES & NET PROFIT (المصروفات وصافي الأرباح) */}
        {activeTab === 'expenses' && (
          <div className="space-y-6">
            
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-black text-stone-900">المصروفات وصافي الأرباح</h2>
                <p className="text-xs text-stone-600 mt-1">
                  تسجيل تكاليف طباعة الصناديق، الشحن، التغليف، والإعلانات، وحساب صافي الربح الفعلي لمشروعك تلقائياً
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowAddExpenseModal(true)}
                className="px-4 py-2.5 rounded-xl bg-red-800 hover:bg-red-900 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>تسجيل مصروف جديد</span>
              </button>
            </div>

            {/* Financial Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
              <div className="p-5 rounded-2xl bg-white border border-stone-200 shadow-xs space-y-1">
                <span className="text-xs font-bold text-stone-500 block">إجمالي مبيعات المتجر</span>
                <div className="text-2xl font-black text-stone-900 font-mono">
                  {totalSales.toFixed(3)} ر.ع
                </div>
                <div className="text-[11px] text-emerald-700 font-bold">من واقع {orders.length} طلبات</div>
              </div>

              <div className="p-5 rounded-2xl bg-white border border-stone-200 shadow-xs space-y-1">
                <span className="text-xs font-bold text-stone-500 block">إجمالي المصروفات التشغيلية</span>
                <div className="text-2xl font-black text-red-800 font-mono">
                  {totalExpenses.toFixed(3)} ر.ع
                </div>
                <div className="text-[11px] text-stone-500">{expenses.length} بنود مصروفة مسجلة</div>
              </div>

              <div className="p-5 rounded-2xl bg-linear-to-br from-emerald-900 to-stone-900 text-white shadow-xs space-y-1">
                <span className="text-xs font-bold text-emerald-200 block">صافي الأرباح (Net Profit)</span>
                <div className="text-2xl font-black text-emerald-300 font-mono">
                  {netProfit.toFixed(3)} ر.ع
                </div>
                <div className="text-[11px] text-stone-300 font-medium">المبيعات ناقص المصروفات</div>
              </div>

              <div className="p-5 rounded-2xl bg-white border border-stone-200 shadow-xs space-y-1">
                <span className="text-xs font-bold text-stone-500 block">هامش الربح الصافي</span>
                <div className="text-2xl font-black text-stone-900 font-mono">
                  {profitMargin}%
                </div>
                <div className="text-[11px] text-stone-500">نسبة الربح من إجمالي الدخل</div>
              </div>
            </div>

            {/* Add Expense Modal */}
            {showAddExpenseModal && (
              <div className="fixed inset-0 z-50 overflow-y-auto bg-black/75 backdrop-blur-md flex items-center justify-center p-3 animate-in fade-in duration-200">
                <div className="relative w-full max-w-lg bg-white rounded-3xl p-6 text-stone-900 space-y-4 shadow-2xl text-right">
                  <div className="flex items-center justify-between border-b border-stone-100 pb-3">
                    <h3 className="font-black text-sm text-stone-900 flex items-center gap-2">
                      <Wallet className="w-4 h-4 text-red-800" />
                      <span>تسجيل قيد مصروف تشغيلي جديد</span>
                    </h3>
                    <button onClick={() => setShowAddExpenseModal(false)} className="text-stone-400 hover:text-stone-700">
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  <form onSubmit={(e) => {
                    e.preventDefault();
                    if (!expenseTitle.trim() || expenseAmount <= 0) {
                      setExpenseErrorNotice('يرجى إدخال اسم المصروف وقيمة المبلغ بالريال العماني');
                      return;
                    }
                    setExpenseErrorNotice(null);
                    const newExp: Expense = {
                      id: `exp-${Date.now()}`,
                      title: expenseTitle.trim(),
                      category: expenseCategory,
                      amount: Number(expenseAmount),
                      date: expenseDate,
                      notes: expenseNotes.trim() || undefined
                    };
                    if (onAddExpense) {
                      void runCloudAction(async () => {
                        await onAddExpense(newExp);
                        setShowAddExpenseModal(false);
                        setExpenseTitle('');
                        setExpenseNotes('');
                      }, 'تم تسجيل المصروف وحفظه.');
                    }
                  }} className="space-y-4">
                    {expenseErrorNotice && (
                      <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs font-bold">
                        {expenseErrorNotice}
                      </div>
                    )}
                    <div>
                      <label className="block text-xs font-bold text-stone-800 mb-1">بيان المصروف *</label>
                      <input
                        type="text"
                        value={expenseTitle}
                        onChange={(e) => setExpenseTitle(e.target.value)}
                        placeholder="مثال: طباعة 50 صندوق جنائي، شراء أختام شمعية، إعلان إنستا"
                        className="w-full bg-stone-50 border border-stone-300 rounded-xl px-3.5 py-2 text-xs text-stone-900 font-bold focus:border-red-800"
                        required
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-bold text-stone-800 mb-1">المبلغ بالريال العماني (ر.ع) *</label>
                        <input
                          type="number"
                          step="0.1"
                          min="0.1"
                          value={expenseAmount}
                          onChange={(e) => setExpenseAmount(Number(e.target.value))}
                          className="w-full bg-stone-50 border border-stone-300 rounded-xl px-3.5 py-2 text-xs font-mono font-bold text-stone-900 focus:border-red-800"
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-stone-800 mb-1">التصنيف *</label>
                        <select
                          value={expenseCategory}
                          onChange={(e) => setExpenseCategory(e.target.value as any)}
                          className="w-full bg-stone-50 border border-stone-300 rounded-xl px-3 py-2 text-xs font-bold text-stone-900 focus:border-red-800"
                        >
                          <option value="طباعة_وتغليف">طباعة وتغليف صناديق</option>
                          <option value="شحن_وتوصيل">شحن وتوصيل</option>
                          <option value="إعلانات_وتسويق">إعلانات وتسويق</option>
                          <option value="أدوات_وخامات">أدوات وخامات ومستلزمات</option>
                          <option value="رواتب_وعمالة">رواتب وعمالة</option>
                          <option value="أخرى">مصروفات أخرى</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-bold text-stone-800 mb-1">التاريخ *</label>
                        <input
                          type="date"
                          value={expenseDate}
                          onChange={(e) => setExpenseDate(e.target.value)}
                          className="w-full bg-stone-50 border border-stone-300 rounded-xl px-3 py-2 text-xs font-mono text-stone-900 focus:border-red-800"
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-stone-800 mb-1">ملاحظات إضافية (اختياري)</label>
                        <input
                          type="text"
                          value={expenseNotes}
                          onChange={(e) => setExpenseNotes(e.target.value)}
                          placeholder="مثال: فاتورة مطبعة عمان، تم الدفع بنك مسقط"
                          className="w-full bg-stone-50 border border-stone-300 rounded-xl px-3 py-2 text-xs text-stone-900 focus:border-red-800"
                        />
                      </div>
                    </div>

                    <div className="pt-2 flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setShowAddExpenseModal(false)}
                        className="px-4 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 font-bold text-xs"
                      >
                        إلغاء
                      </button>
                      <button
                        type="submit"
                        className="px-5 py-2 rounded-xl bg-red-800 hover:bg-red-900 text-white font-bold text-xs shadow-xs"
                      >
                        حفظ المصروف فوراً
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}

            {/* Expenses Recorded Table */}
            <div className="p-6 rounded-2xl bg-white border border-stone-200 space-y-4 shadow-xs">
              <h3 className="font-black text-sm text-stone-900 flex items-center justify-between">
                <span>سجل المصروفات التشغيلية المقيدة</span>
                <span className="text-xs text-stone-500 font-normal">المجموع: {totalExpenses.toFixed(3)} ر.ع</span>
              </h3>

              {expenses.length === 0 ? (
                <div className="py-8 text-center text-xs text-stone-500">لا توجد مصروفات مسجلة بعد. اضغط على "تسجيل مصروف جديد" لتبدأ تتبع أرباحك بدقة.</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-right text-xs">
                    <thead>
                      <tr className="border-b border-stone-200 text-stone-500 pb-3">
                        <th className="py-2 font-bold">التاريخ</th>
                        <th className="py-2 font-bold">بيان المصروف</th>
                        <th className="py-2 font-bold">التصنيف</th>
                        <th className="py-2 font-bold">المبلغ ({settingsForm.currencySymbol || 'ر.ع'})</th>
                        <th className="py-2 font-bold">ملاحظات</th>
                        <th className="py-2 font-bold text-center">إجراءات</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100 text-stone-800">
                      {expenses.map((exp) => (
                        <tr key={exp.id} className="hover:bg-stone-50">
                          <td className="py-3 font-mono font-bold text-stone-600">{exp.date}</td>
                          <td className="py-3 font-bold text-stone-900">{exp.title}</td>
                          <td className="py-3">
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-stone-100 text-stone-800">
                              {exp.category.replace('_', ' ')}
                            </span>
                          </td>
                          <td className="py-3 font-mono font-black text-red-800 tabular-nums">
                            {exp.amount.toFixed(3)} ر.ع
                          </td>
                          <td className="py-3 text-stone-500">{exp.notes || '-'}</td>
                          <td className="py-3 text-center">
                            {onDeleteExpense && (
                              confirmDeleteExpenseId === exp.id ? (
                                <div className="flex items-center justify-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      void runCloudAction(async () => {
                                        await onDeleteExpense(exp.id);
                                        setConfirmDeleteExpenseId(null);
                                      }, 'تم حذف قيد المصروف.');
                                    }}
                                    className="px-2 py-1 rounded-lg bg-red-800 hover:bg-red-900 text-white text-[10px] font-black cursor-pointer"
                                  >
                                    تأكيد
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteExpenseId(null)}
                                    className="px-2 py-1 rounded-lg bg-stone-100 text-stone-700 text-[10px] font-bold cursor-pointer"
                                  >
                                    إلغاء
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteExpenseId(exp.id)}
                                  className="p-1.5 rounded-lg text-stone-400 hover:text-red-700 hover:bg-stone-100 transition-colors cursor-pointer"
                                  title="حذف المصروف"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              )
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

          </div>
        )}



        {/* TAB 4: BANK ACCOUNTS, PAYMENT GATEWAYS, CURRENCY & VAT */}
        {activeTab === 'payments' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-black text-stone-900">الدفع والعملة والضريبة</h2>
                <p className="text-xs text-stone-600 mt-1">
                  تعديل بيانات البنك للتحويل المباشر، بوابات الدفع، العملة والريال العُماني، وإعدادات ضريبة القيمة المضافة
                </p>
              </div>

              <button
                type="button"
                disabled={isSavingBank}
                onClick={handleSaveBankSettings}
                className="px-5 py-2.5 rounded-xl bg-red-800 hover:bg-red-900 disabled:opacity-60 text-white font-bold text-xs flex items-center gap-1.5 shadow-md transition-all self-start cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <span>{isSavingBank ? 'جاري الحفظ...' : 'حفظ بيانات البنك والدفع فوراً'}</span>
              </button>
            </div>

            {bankSaveError && (
              <div className="p-4 rounded-xl bg-red-50 border border-red-300 text-red-900 text-xs font-bold flex items-center gap-2 animate-in fade-in duration-200 shadow-xs">
                <AlertTriangle className="w-5 h-5 text-red-700 shrink-0" />
                <span>{bankSaveError}</span>
              </div>
            )}

            {bankSavedNotice && (
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2 animate-in fade-in duration-200 shadow-xs">
                <Check className="w-5 h-5 text-emerald-600" />
                <span>تم حفظ وتحديث بيانات حسابك البنكي وبوابات الدفع بنجاح في متجرك!</span>
              </div>
            )}

            {/* Live Interactive Bank Card Preview */}
            <div className="p-6 rounded-3xl bg-linear-to-br from-red-900 via-red-800 to-stone-900 text-white shadow-xl relative overflow-hidden">
              <div className="absolute top-0 left-0 w-64 h-64 bg-white/5 rounded-full blur-2xl pointer-events-none" />
              
              <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/15 pb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-white/10 backdrop-blur-md flex items-center justify-center border border-white/20">
                    <Landmark className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <span className="text-[11px] text-red-200 font-medium block">معاينة بطاقة البنك كما تظهر للعملاء:</span>
                    <h3 className="font-black text-base text-white">{settingsForm.bankName}</h3>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className={`px-3 py-1 rounded-full text-xs font-bold border ${
                    settingsForm.enableBankTransfer 
                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/30' 
                      : 'bg-red-500/20 text-red-300 border-red-400/30'
                  }`}>
                    {settingsForm.enableBankTransfer ? '✓ التحويل البنكي مُفعّل' : '✕ التحويل البنكي مُعطّل'}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-4 text-xs">
                <div>
                  <span className="text-red-200 text-[10px] block">اسم المستفيد / الاسم:</span>
                  <strong className="text-white text-sm font-bold block mt-0.5">{settingsForm.bankAccountName}</strong>
                </div>

                <div>
                  <span className="text-red-200 text-[10px] block">رقم الحساب (16 رقم):</span>
                  <strong className="text-white text-sm font-mono font-bold block mt-0.5 tracking-wider" dir="ltr">
                    {formatBankAccountDisplay(settingsForm.bankAccountNumber) || '---- ---- ---- ----'}
                  </strong>
                </div>

                <div>
                  <span className="text-red-200 text-[10px] block">رقم الهاتف للتحويل السريع:</span>
                  <strong className="text-white text-sm font-mono font-bold block mt-0.5" dir="ltr">
                    {settingsForm.bankTransferPhone || settingsForm.whatsapp || settingsForm.phone}
                  </strong>
                </div>

                <div>
                  <span className="text-red-200 text-[10px] block">رقم الآيبان الدولي (IBAN):</span>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-white font-mono text-xs font-bold select-all tracking-wider break-all" dir="ltr">
                      {formatBankIban(settingsForm.bankIban) || '---'}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(formatBankIban(settingsForm.bankIban));
                        setCopiedIbanNotice(true);
                        setTimeout(() => setCopiedIbanNotice(false), 2000);
                      }}
                      className="px-2 py-0.5 rounded bg-white/20 hover:bg-white/30 text-white text-[10px] font-bold cursor-pointer shrink-0"
                    >
                      {copiedIbanNotice ? 'تم النسخ ✓' : 'نسخ'}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Bank Account Edit Form */}
            <div className="p-6 rounded-2xl bg-white border border-stone-200 space-y-6 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-3">
                <h3 className="font-black text-sm text-stone-900 flex items-center gap-2">
                  <Landmark className="w-4 h-4 text-red-800" />
                  <span>تعديل بيانات الحساب البنكي الأول (الرئيسي)</span>
                </h3>
                <label className={`flex items-center gap-2 cursor-pointer text-xs font-bold px-3 py-1.5 rounded-xl border ${
                  settingsForm.enableBankTransfer
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                    : 'bg-amber-50 border-amber-300 text-amber-950'
                }`}>
                  <input
                    type="checkbox"
                    checked={settingsForm.enableBankTransfer}
                    onChange={(e) => setSettingsForm({ ...settingsForm, enableBankTransfer: e.target.checked })}
                    className="w-4 h-4 accent-red-800"
                  />
                  <span>تفعيل خيار التحويل البنكي للمشترين</span>
                </label>
              </div>

              {!settingsForm.enableBankTransfer && (
                <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-300 flex flex-wrap items-center justify-between gap-3 text-xs text-amber-950">
                  <span className="font-bold">
                    ⚠️ تنبيه: خيار التحويل البنكي مُعطّل حالياً، لذلك قد لا يظهر في الفواتير أو عند تأكيد الدفع للعملاء.
                  </span>
                  <button
                    type="button"
                    onClick={() => setSettingsForm({ ...settingsForm, enableBankTransfer: true })}
                    className="px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-[11px] cursor-pointer shrink-0"
                  >
                    تفعيل التحويل البنكي الآن ✓
                  </button>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">اسم البنك العُماني *</label>
                  <select
                    value={settingsForm.bankName}
                    onChange={(e) => setSettingsForm({ ...settingsForm, bankName: e.target.value })}
                    className="w-full bg-white border border-stone-300 rounded-xl px-3.5 py-2 text-xs text-stone-900 font-bold focus:border-red-800"
                  >
                    <option value="بنك مسقط (Bank Muscat)">بنك مسقط (Bank Muscat)</option>
                    <option value="ميثاق للصيرفة الإسلامية (Meethaq)">ميثاق للصيرفة الإسلامية (Meethaq)</option>
                    <option value="بنك ظفار (Bank Dhofar)">بنك ظفار (Bank Dhofar)</option>
                    <option value="صحار الدولي (Sohar International)">صحار الدولي (Sohar International)</option>
                    <option value="البنك الوطني العُماني (NBO)">البنك الوطني العُماني (NBO)</option>
                    <option value="بنك نزوى (Bank Nizwa)">بنك نزوى (Bank Nizwa)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">اسم صاحب الحساب (المستفيد) *</label>
                  <input
                    type="text"
                    value={settingsForm.bankAccountName}
                    onChange={(e) => setSettingsForm({ ...settingsForm, bankAccountName: e.target.value })}
                    className="w-full bg-white border border-stone-300 rounded-xl px-3.5 py-2 text-xs text-stone-900 focus:border-red-800"
                    placeholder="مثال: متجر ملف قضية - سارة سالم"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1 flex items-center justify-between gap-2">
                    <span>رقم الحساب البنكي (16 رقماً — كل 4 أرقام مع بعض) *</span>
                    <span
                      className={`text-[10px] font-mono font-black ${
                        normalizeBankAccountDigits(settingsForm.bankAccountNumber).length === 16
                          ? 'text-emerald-700'
                          : 'text-amber-700'
                      }`}
                    >
                      {normalizeBankAccountDigits(settingsForm.bankAccountNumber).length} / 16 رقم
                    </span>
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    dir="ltr"
                    maxLength={19}
                    value={settingsForm.bankAccountNumber}
                    onChange={(e) => {
                      setBankSaveError(null);
                      setSettingsForm({
                        ...settingsForm,
                        bankAccountNumber: formatBankAccountNumberInput(e.target.value),
                      });
                    }}
                    className="w-full bg-white border border-stone-300 rounded-xl px-3.5 py-2 text-xs text-stone-900 font-mono font-bold focus:border-red-800 text-left tracking-wider"
                    placeholder="1234 5678 9012 3456"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">رقم الآيبان الدولي (IBAN) *</label>
                  <input
                    type="text"
                    dir="ltr"
                    value={settingsForm.bankIban}
                    onChange={(e) => setSettingsForm({ ...settingsForm, bankIban: formatBankIban(e.target.value) })}
                    className="w-full bg-white border border-stone-300 rounded-xl px-3.5 py-2 text-xs text-stone-900 font-mono font-bold focus:border-red-800 text-left tracking-wider"
                    placeholder="OM72BMAO0000000315098765401"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    رقم الهاتف للتحويل بالهاتف (بنك مسقط موبايل) *
                  </label>
                  <input
                    type="text"
                    value={settingsForm.bankTransferPhone ?? ''}
                    onChange={(e) => setSettingsForm({ ...settingsForm, bankTransferPhone: e.target.value })}
                    className="w-full bg-white border border-stone-300 rounded-xl px-3.5 py-2 text-xs text-stone-900 font-mono font-bold focus:border-red-800"
                    placeholder="مثال: 91234567"
                    dir="ltr"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    رقم واتساب البزنس (لاستلام إيصالات التحويل) *
                  </label>
                  <input
                    type="text"
                    value={settingsForm.whatsapp}
                    onChange={(e) => setSettingsForm({ ...settingsForm, whatsapp: e.target.value })}
                    className="w-full bg-white border border-stone-300 rounded-xl px-3.5 py-2 text-xs text-stone-900 font-mono font-bold focus:border-red-800"
                    placeholder="مثال: 96891234567"
                    dir="ltr"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">تعليمات التحويل للعميل (تظهر في صفحة الدفع):</label>
                <textarea
                  rows={2}
                  value={settingsForm.bankTransferInstructions}
                  onChange={(e) => setSettingsForm({ ...settingsForm, bankTransferInstructions: e.target.value })}
                  className="w-full bg-white border border-stone-300 rounded-xl p-3 text-xs text-stone-900 focus:border-red-800"
                  placeholder="يرجى تحويل قيمة الطلب ثم إرسال صورة إشعار التحويل عبر الواتساب لتجهيز الطلب وشحنه فوراً..."
                />
              </div>

              {/* Second Bank Account Settings (Optional) */}
              <div className="pt-4 border-t border-stone-100 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="font-black text-xs text-stone-900">حساب بنكي إضافي (اختياري مثل بنك ظفار):</h4>
                  <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-stone-700">
                    <input
                      type="checkbox"
                      checked={settingsForm.enableBank2}
                      onChange={(e) => setSettingsForm({ ...settingsForm, enableBank2: e.target.checked })}
                      className="accent-red-800"
                    />
                    <span>تفعيل الحساب البنكي الثاني</span>
                  </label>
                </div>

                {settingsForm.enableBank2 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                    <div>
                      <label className="block text-xs font-semibold text-stone-700 mb-1">اسم البنك الثاني</label>
                      <input
                        type="text"
                        value={settingsForm.bank2Name}
                        onChange={(e) => setSettingsForm({ ...settingsForm, bank2Name: e.target.value })}
                        className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2 text-xs text-stone-900 focus:border-red-800"
                        placeholder="بنك ظفار (Bank Dhofar)"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-stone-700 mb-1">اسم المستفيد (للبنك الثاني)</label>
                      <input
                        type="text"
                        value={settingsForm.bank2AccountName || ''}
                        onChange={(e) => setSettingsForm({ ...settingsForm, bank2AccountName: e.target.value })}
                        className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2 text-xs text-stone-900 focus:border-red-800"
                        placeholder="متجر ملف قضية"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-stone-700 mb-1 flex items-center justify-between gap-2">
                        <span>رقم الحساب للبنك الثاني (16 رقم)</span>
                        <span
                          className={`text-[10px] font-mono font-black ${
                            normalizeBankAccountDigits(settingsForm.bank2AccountNumber || '').length === 16
                              ? 'text-emerald-700'
                              : 'text-stone-500'
                          }`}
                        >
                          {normalizeBankAccountDigits(settingsForm.bank2AccountNumber || '').length} / 16
                        </span>
                      </label>
                      <input
                        type="text"
                        inputMode="numeric"
                        dir="ltr"
                        maxLength={19}
                        value={settingsForm.bank2AccountNumber || ''}
                        onChange={(e) => {
                          setBankSaveError(null);
                          setSettingsForm({
                            ...settingsForm,
                            bank2AccountNumber: formatBankAccountNumberInput(e.target.value),
                          });
                        }}
                        className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2 text-xs text-stone-900 font-mono font-bold focus:border-red-800 text-left tracking-wider"
                        placeholder="1234 5678 9012 3456"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-stone-700 mb-1">الآيبان (IBAN)</label>
                      <input
                        type="text"
                        dir="ltr"
                        value={settingsForm.bank2Iban}
                        onChange={(e) => setSettingsForm({ ...settingsForm, bank2Iban: formatBankIban(e.target.value) })}
                        className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2 text-xs text-stone-900 font-mono font-bold focus:border-red-800 text-left tracking-wider"
                        placeholder="OM44BDHO0000000108112233401"
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Thawani / Kashk Pay Live Server Integration Card */}
            <div className="p-6 rounded-2xl bg-white border border-stone-200 space-y-4 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 pb-3">
                <div>
                  <h3 className="font-black text-sm text-stone-900 flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-emerald-700" />
                    <span>حالة ربط الدفع الإلكتروني — كشك باي / ثواني (API Keys)</span>
                  </h3>
                  <p className="text-[11px] text-stone-500 mt-0.5">
                    لحماية متجرك وأموالك، تُضاف مفاتيح الدفع (Publishable Key و Secret Key) في إعدادات الأسرار (Secrets) على الخادم وليس داخل المتصفح
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={refreshThawaniStatus}
                    disabled={isCheckingThawani}
                    className="px-3 py-1 rounded-full text-[11px] font-bold bg-stone-100 hover:bg-stone-200 text-stone-800 border border-stone-300 flex items-center gap-1 cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3 h-3 ${isCheckingThawani ? 'animate-spin' : ''}`} />
                    <span>فحص الاتصال</span>
                  </button>
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-black border ${
                      thawaniGatewayStatus?.configured
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                        : 'bg-amber-50 text-amber-800 border-amber-200'
                    }`}
                  >
                    {thawaniGatewayStatus?.configured
                      ? `✓ متصل بـ ${thawaniGatewayStatus.provider === 'kushkpay' ? 'كشك باي KushkPay' : 'ثواني Thawani'} (${thawaniGatewayStatus.mode === 'uat' ? 'وضع التجربة UAT' : 'الوضع الفعلي Live'})`
                      : 'بانتظار إضافة المفاتيح في Secrets'}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-[#faf8f6] border border-stone-200 space-y-1">
                  <div className="font-mono font-black text-stone-900 text-[11px]" dir="ltr">THAWANI_PUBLISHABLE_KEY</div>
                  <div className={`text-[11px] font-bold ${thawaniGatewayStatus?.hasPublishableKey ? 'text-emerald-700' : 'text-amber-700'}`}>
                    {thawaniGatewayStatus?.hasPublishableKey ? '✓ مضاف في الخادم' : 'أضيفي هنا: Publishable Key'}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-[#faf8f6] border border-stone-200 space-y-1">
                  <div className="font-mono font-black text-stone-900 text-[11px]" dir="ltr">THAWANI_SECRET_KEY</div>
                  <div className={`text-[11px] font-bold ${thawaniGatewayStatus?.hasSecretKey ? 'text-emerald-700' : 'text-amber-700'}`}>
                    {thawaniGatewayStatus?.hasSecretKey ? '✓ مضاف في الخادم' : 'أضيفي هنا: Secret Key'}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-[#faf8f6] border border-stone-200 space-y-1">
                  <div className="font-mono font-black text-stone-900 text-[11px]" dir="ltr">THAWANI_MODE</div>
                  <div className="text-[11px] font-bold text-stone-700">
                    {thawaniGatewayStatus?.mode === 'uat' ? 'uat (بيئة الاختبار)' : 'live (الدفع الفعلي - الافتراضي)'}
                  </div>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200 text-[11px] text-stone-800 space-y-1.5 leading-relaxed">
                <div className="font-black text-amber-900">كيف يتم خصم بطاقة الفيزا و Apple Pay وتحويل المبلغ لحسابك تلقائياً:</div>
                <ol className="list-decimal list-inside space-y-1">
                  <li>افتحي أيقونة الإعدادات (<strong>Settings ⚙️</strong>) في زاوية المنصة ثم ادخلي إلى قسم <strong>Secrets / الأسرار</strong>.</li>
                  <li>أضيفي السر الأول باسم <code className="font-mono font-bold bg-white px-1.5 py-0.5 rounded border border-amber-200" dir="ltr">THAWANI_PUBLISHABLE_KEY</code> والصقي فيه قيمة الـ <strong>Publishable Key</strong> من حساب التاجر (ثواني / كشك باي).</li>
                  <li>أضيفي السر الثاني باسم <code className="font-mono font-bold bg-white px-1.5 py-0.5 rounded border border-amber-200" dir="ltr">THAWANI_SECRET_KEY</code> والصقي فيه قيمة الـ <strong>Secret Key</strong>، وبمجرد تفعيلهما يتم الخصم المباشر من بطاقات فيزا وماستركارد و Apple Pay وتوجيه المبلغ لحسابك البنكي المربوط بالبوابة.</li>
                  <li>اختياري: أضيفي <code className="font-mono font-bold bg-white px-1.5 py-0.5 rounded border border-amber-200" dir="ltr">THAWANI_MODE</code> بقيمة <code className="font-mono font-bold">live</code> (للدفع الحقيقي) أو <code className="font-mono font-bold">uat</code> (للتجربة).</li>
                </ol>
              </div>

              <div className="p-3.5 rounded-xl bg-stone-50 border border-stone-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                <div className="space-y-0.5">
                  <span className="font-bold text-stone-800 block">رابط الـ Webhook المخصص لبوابة الدفع (اختياري في لوحة البوابة):</span>
                  <span className="font-mono text-[11px] text-stone-600 select-all break-all" dir="ltr">
                    {`${CLOUD_HOST_ORIGIN}/api/thawani/webhook`}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(`${CLOUD_HOST_ORIGIN}/api/thawani/webhook`);
                    setCopiedWebhookNotice(true);
                    setTimeout(() => setCopiedWebhookNotice(false), 2000);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-stone-900 hover:bg-black text-white text-[11px] font-bold shrink-0 cursor-pointer"
                >
                  {copiedWebhookNotice ? 'تم النسخ ✓' : 'نسخ رابط Webhook'}
                </button>
              </div>
            </div>

            {/* Payment Gateways Toggles */}
            <div className="p-6 rounded-2xl bg-white border border-stone-200 space-y-4 shadow-xs">
              <div className="flex items-center justify-between border-b border-stone-100 pb-3">
                <h3 className="font-black text-sm text-stone-900 flex items-center gap-2">
                  <CreditCard className="w-4 h-4 text-red-800" />
                  <span>تفعيل وتعطيل بوابات الدفع الإلكتروني</span>
                </h3>
                <span className="text-xs text-stone-500">اختر الوسائل التي ترغب باستقبال المدفوعات من خلالها</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Thawani */}
                <div className="p-4 rounded-xl border border-stone-200 bg-[#faf8f6] flex items-center justify-between">
                  <div>
                    <h4 className="font-bold text-xs text-stone-900">بوابة ثواني (Thawani Pay)</h4>
                    <p className="text-[11px] text-stone-500">الدفع برقم الهاتف، المحفظة، أو بطاقة الخصم</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={settingsForm.enableThawani}
                    onChange={(e) => setSettingsForm({ ...settingsForm, enableThawani: e.target.checked })}
                    className="w-5 h-5 accent-red-800 rounded cursor-pointer"
                  />
                </div>

                {/* OmanNet */}
                <div className="p-4 rounded-xl border border-stone-200 bg-[#faf8f6] flex items-center justify-between">
                  <div>
                    <h4 className="font-bold text-xs text-stone-900">شبكة عمان نت (OmanNet)</h4>
                    <p className="text-[11px] text-stone-500">بطاقات الخصم المباشر للبنوك العُمانية</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={settingsForm.enableOmanNet}
                    onChange={(e) => setSettingsForm({ ...settingsForm, enableOmanNet: e.target.checked })}
                    className="w-5 h-5 accent-red-800 rounded cursor-pointer"
                  />
                </div>

                {/* Apple Pay */}
                <div className="p-4 rounded-xl border border-stone-200 bg-[#faf8f6] flex items-center justify-between">
                  <div>
                    <h4 className="font-bold text-xs text-stone-900">Apple Pay</h4>
                    <p className="text-[11px] text-stone-500">دفع سريع بلمسة واحدة على أجهزة Apple</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={settingsForm.enableApplePay}
                    onChange={(e) => setSettingsForm({ ...settingsForm, enableApplePay: e.target.checked })}
                    className="w-5 h-5 accent-red-800 rounded cursor-pointer"
                  />
                </div>

                {/* Credit Cards */}
                <div className="p-4 rounded-xl border border-stone-200 bg-[#faf8f6] flex items-center justify-between">
                  <div>
                    <h4 className="font-bold text-xs text-stone-900">البطاقات الائتمانية (Visa / MC)</h4>
                    <p className="text-[11px] text-stone-500">فيزا وماستركارد الدولية بنظام 3D Secure</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={settingsForm.enableCards}
                    onChange={(e) => setSettingsForm({ ...settingsForm, enableCards: e.target.checked })}
                    className="w-5 h-5 accent-red-800 rounded cursor-pointer"
                  />
                </div>

                {/* Cash on Delivery */}
                <div className="p-4 rounded-xl border border-stone-200 bg-[#faf8f6] flex items-center justify-between sm:col-span-2">
                  <div>
                    <h4 className="font-bold text-xs text-stone-900">الدفع عند الاستلام (COD)</h4>
                    <p className="text-[11px] text-stone-500">إتاحة الدفع للمندوب عند استلام الصندوق الورقي</p>
                  </div>
                  <div className="flex items-center gap-3">
                    {settingsForm.enableCod && (
                      <div className="flex items-center gap-1.5 text-xs">
                        <span className="text-stone-500">رسوم إضافية:</span>
                        <input
                          type="number"
                          step="0.5"
                          value={settingsForm.codFee}
                          onChange={(e) => setSettingsForm({ ...settingsForm, codFee: Number(e.target.value) })}
                          className="w-16 bg-white border border-stone-300 rounded px-2 py-1 text-xs font-mono text-center"
                        />
                        <span>ر.ع</span>
                      </div>
                    )}
                    <input
                      type="checkbox"
                      checked={settingsForm.enableCod}
                      onChange={(e) => setSettingsForm({ ...settingsForm, enableCod: e.target.checked })}
                      className="w-5 h-5 accent-red-800 rounded cursor-pointer"
                    />
                  </div>
                </div>
              </div>

              {bankSaveError && (
                <div className="p-3.5 rounded-xl bg-red-50 border border-red-300 text-red-900 text-xs font-bold flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-red-700 shrink-0" />
                  <span>{bankSaveError}</span>
                </div>
              )}

              {bankSavedNotice && (
                <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>تم حفظ وتحديث بيانات حسابك البنكي وبوابات الدفع بنجاح في متجرك!</span>
                </div>
              )}

              <button
                type="button"
                disabled={isSavingBank}
                onClick={handleSaveBankSettings}
                className="w-full py-3.5 rounded-xl bg-red-800 hover:bg-red-900 disabled:opacity-60 text-white font-extrabold text-sm shadow-md transition-all cursor-pointer"
              >
                {isSavingBank ? 'جاري حفظ بيانات البنك...' : 'حفظ كافة إعدادات البنك والدفع'}
              </button>
            </div>

            {/* Currency & Omani Rial Settings */}
            <div className="p-6 rounded-2xl bg-white border border-stone-200 space-y-5 shadow-xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-100 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-xl bg-red-50 text-red-800">
                    <Coins className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-black text-sm text-stone-900">العملة والريال العُماني</h3>
                    <p className="text-[11px] text-stone-500">تخصيص رمز العملة، الكسور العشرية، والرمز الرسمي للريال العُماني</p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={isSavingSettings}
                  onClick={() => {
                    void persistSettings(settingsForm, 'تم حفظ إعدادات العملة والضريبة بنجاح!');
                  }}
                  className="px-4 py-2 rounded-xl bg-red-800 hover:bg-red-900 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
                >
                  <Check className="w-4 h-4" />
                  <span>حفظ العملة والضريبة</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-stone-800 mb-1">رمز العملة الرئيسي المعروض بالمتجر</label>
                  <select
                    value={settingsForm.currencySymbol || 'ر.ع'}
                    onChange={(e) => setSettingsForm({ ...settingsForm, currencySymbol: e.target.value, currency: e.target.value })}
                    className="w-full bg-stone-50 border border-stone-300 rounded-xl px-3.5 py-2 text-xs font-bold text-stone-900 focus:border-red-800 cursor-pointer"
                  >
                    <option value="ر.ع">الريال العُماني الرسمي (ر.ع)</option>
                    <option value="OMR">رمز الأيزو الدولي (OMR)</option>
                    <option value="درهم">الدرهم الإماراتي (AED / د.إ)</option>
                    <option value="ر.س">الريال السعودي (SAR / ر.س)</option>
                    <option value="$">الدولار الأمريكي (USD / $)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-800 mb-1">عدد الخانات العشرية المعتمدة</label>
                  <select
                    value={settingsForm.currencyDecimals ?? 3}
                    onChange={(e) => setSettingsForm({ ...settingsForm, currencyDecimals: Number(e.target.value) })}
                    className="w-full bg-stone-50 border border-stone-300 rounded-xl px-3.5 py-2 text-xs font-bold text-stone-900 focus:border-red-800 cursor-pointer"
                  >
                    <option value={3}>3 خانات عشرية (0.000 ر.ع - النظام الرسمي العُماني المعتمد)</option>
                    <option value={2}>خانتان عشريتان (0.00)</option>
                    <option value={0}>بدون كسور (أرقام صحيحة)</option>
                  </select>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-red-50/70 border border-red-200 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl bg-white border border-red-200 flex items-center justify-center shadow-xs shrink-0">
                    <OmaniRialSymbol className="w-7 h-7 text-red-800" />
                  </div>
                  <div>
                    <span className="font-black text-xs text-stone-900 block">تفعيل الرمز الرسمي الجديد للريال العُماني (البنك المركزي العُماني)</span>
                    <span className="text-[11px] text-stone-600">يظهر بجانب الأسعار في البطاقات والسلة وصفحة الدفع والفواتير</span>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={settingsForm.useNewOmaniRialSymbol !== false}
                  onChange={(e) => setSettingsForm({ ...settingsForm, useNewOmaniRialSymbol: e.target.checked })}
                  className="w-5 h-5 accent-red-800 rounded cursor-pointer shrink-0"
                />
              </div>

              <div className="p-4 rounded-xl bg-stone-50 border border-stone-200 flex items-center justify-between">
                <div>
                  <span className="text-xs text-stone-500 block">معاينة عرض السعر في المتجر:</span>
                  <div className="mt-1">
                    <PriceDisplay
                      amount={18.5}
                      decimals={settingsForm.currencyDecimals ?? 3}
                      currencySymbol={settingsForm.currencySymbol || 'ر.ع'}
                      useNewSymbol={settingsForm.useNewOmaniRialSymbol !== false}
                      amountClassName="text-xl font-black text-red-800 font-mono"
                      symbolClassName="w-6 h-6 text-red-800"
                    />
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-[11px] text-stone-500 block">الهوية المالية:</span>
                  <span className="text-xs font-bold text-stone-800">
                    {settingsForm.useNewOmaniRialSymbol !== false ? 'رمز الريال العُماني الرسمي المعتمد' : 'نص العملة التقليدي'}
                  </span>
                </div>
              </div>
            </div>

            {/* VAT / Tax Settings */}
            <div className="p-6 rounded-2xl bg-white border border-stone-200 space-y-5 shadow-xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-100 pb-3">
                <h3 className="font-black text-sm text-stone-900 flex items-center gap-2">
                  <Percent className="w-4 h-4 text-red-800" />
                  <span>إعدادات ضريبة القيمة المضافة (سلطنة عُمان 5%)</span>
                </h3>
              </div>

              <label className="flex items-center justify-between p-4 rounded-xl bg-stone-50 border border-stone-200 cursor-pointer text-xs">
                <div>
                  <span className="font-black text-stone-900 block">تفعيل احتساب الضريبة في السلة والفاتورة</span>
                  <span className="text-[11px] text-stone-500">عند الإيقاف، تصبح الضريبة 0.000 ر.ع للمشاريع المعفاة</span>
                </div>
                <input
                  type="checkbox"
                  checked={settingsForm.vatEnabled !== false}
                  onChange={(e) => setSettingsForm({ ...settingsForm, vatEnabled: e.target.checked })}
                  className="w-5 h-5 accent-red-800"
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block font-bold text-stone-700 mb-1">نسبة الضريبة المطبقة (%)</label>
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    max="100"
                    value={settingsForm.vatRate ?? 5}
                    onChange={(e) => setSettingsForm({ ...settingsForm, vatRate: Number(e.target.value) })}
                    className="w-full bg-stone-50 border border-stone-300 rounded-xl px-3.5 py-2 font-mono font-bold text-stone-900"
                  />
                </div>
                <div>
                  <label className="block font-bold text-stone-700 mb-1">الرقم الضريبي (Tax Card / VAT ID)</label>
                  <input
                    type="text"
                    value={settingsForm.vatNumber || ''}
                    onChange={(e) => setSettingsForm({ ...settingsForm, vatNumber: e.target.value })}
                    className="w-full bg-stone-50 border border-stone-300 rounded-xl px-3.5 py-2 font-mono font-bold text-stone-900"
                    placeholder="OM1100099887"
                  />
                </div>
              </div>

              <label className="flex items-center justify-between p-4 rounded-xl bg-[#faf8f6] border border-stone-200 cursor-pointer text-xs">
                <div>
                  <span className="font-bold text-stone-900 block">الأسعار المعروضة بالمتجر شاملة للضريبة</span>
                  <span className="text-[11px] text-stone-500">إذا تم تفعيلها لا تُضاف الضريبة فوق السعر عند الدفع بل تُستخرج كبيان تفصيلي</span>
                </div>
                <input
                  type="checkbox"
                  checked={Boolean(settingsForm.vatIncludedInPrices)}
                  onChange={(e) => setSettingsForm({ ...settingsForm, vatIncludedInPrices: e.target.checked })}
                  className="w-5 h-5 accent-red-800"
                />
              </label>

              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={isSavingSettings}
                  onClick={() => {
                    void persistSettings(settingsForm, 'تم حفظ إعدادات العملة والضريبة بنجاح!');
                  }}
                  className="px-6 py-2.5 rounded-xl bg-red-800 hover:bg-red-900 text-white font-black text-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  <span>حفظ إعدادات العملة والضريبة</span>
                </button>
              </div>
            </div>

          </div>
        )}

        {/* TAB 5: COUPONS & PROMOTIONS */}
        {activeTab === 'coupons' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-black text-stone-900">الخصومات، العروض، وقسائم التخفيض</h2>
                <p className="text-xs text-stone-600 mt-1">التحكم في نسبة الخصم المباشر للمتجر، الشريط الإعلاني، وأكواد القسائم</p>
              </div>

              <button
                onClick={() => setShowAddCouponModal(true)}
                className="px-4 py-2.5 rounded-xl bg-red-800 hover:bg-red-900 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm transition-all self-start cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>إنشاء كود قسيمة جديد</span>
              </button>
            </div>

            {/* Direct Storewide Discount Manager (الخصم التلقائي لكافة الزوار) */}
            <div className="p-6 rounded-2xl bg-white border border-stone-200 space-y-5 shadow-xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-100 pb-4">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-red-50 text-red-800">
                    <Percent className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="font-black text-base text-stone-900">الخصم التلقائي المباشر (Storewide Instant Discount)</h3>
                    <p className="text-xs text-stone-500">
                      تطبيق تخفيض مباشر على جميع المنتجات في حقيبة التسوق والشريط العلوي تلقائياً دون الحاجة لإدخال كود
                    </p>
                  </div>
                </div>

                <label className="flex items-center gap-2.5 cursor-pointer bg-[#faf8f6] px-4 py-2 rounded-xl border border-stone-200">
                  <input
                    type="checkbox"
                    checked={settingsForm.storewideDiscountActive}
                    onChange={(e) => setSettingsForm({ ...settingsForm, storewideDiscountActive: e.target.checked })}
                    className="w-5 h-5 accent-red-800 rounded cursor-pointer"
                  />
                  <span className="text-xs font-black text-stone-900">
                    {settingsForm.storewideDiscountActive ? 'الخصم مُفعّل حالياً' : 'الخصم مُعطّل'}
                  </span>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">نسبة الخصم (%) *</label>
                  <div className="relative">
                    <input
                      type="number"
                      min="1"
                      max="90"
                      value={settingsForm.storewideDiscountPercent}
                      onChange={(e) => setSettingsForm({ ...settingsForm, storewideDiscountPercent: Number(e.target.value) })}
                      className="w-full bg-white border border-stone-300 rounded-xl px-3.5 py-2.5 text-xs text-stone-900 font-bold focus:border-red-800"
                    />
                    <span className="absolute left-3 top-2.5 text-xs text-stone-400 font-bold">%</span>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">شعار الخصم في الشريط العلوي *</label>
                  <input
                    type="text"
                    value={settingsForm.storewideDiscountLabel}
                    onChange={(e) => setSettingsForm({ ...settingsForm, storewideDiscountLabel: e.target.value })}
                    placeholder="مثال: خصم 10% بمناسبة إطلاق ملف قضية"
                    className="w-full bg-white border border-stone-300 rounded-xl px-3.5 py-2.5 text-xs text-stone-900 focus:border-red-800"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">نص الشريط الإعلاني العلوي (فوق اللافتة)</label>
                  <input
                    type="text"
                    value={settingsForm.announcementText}
                    onChange={(e) => setSettingsForm({ ...settingsForm, announcementText: e.target.value })}
                    placeholder="خصومات اليوم الوطني"
                    className="w-full bg-white border border-stone-300 rounded-xl px-3.5 py-2.5 text-xs text-stone-900 focus:border-red-800"
                  />
                  <div className="flex items-center gap-2 mt-2">
                    <button
                      type="button"
                      onClick={() => setSettingsForm({ ...settingsForm, announcementScrolling: false, announcementMotion: 'static' })}
                      className={`flex-1 py-1.5 px-2.5 rounded-lg border text-[11px] font-bold cursor-pointer ${
                        settingsForm.announcementMotion === 'static'
                          ? 'bg-red-800 text-white border-red-800'
                          : 'bg-stone-50 text-stone-800 border-stone-200'
                      }`}
                    >
                      ثابت (واقف)
                    </button>
                    <button
                      type="button"
                      onClick={() => setSettingsForm({ ...settingsForm, announcementScrolling: true, announcementMotion: 'marquee' })}
                      className={`flex-1 py-1.5 px-2.5 rounded-lg border text-[11px] font-bold cursor-pointer ${
                        settingsForm.announcementMotion !== 'static'
                          ? 'bg-red-800 text-white border-red-800'
                          : 'bg-stone-50 text-stone-800 border-stone-200'
                      }`}
                    >
                      متحرك (يمشي)
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  disabled={isSavingSettings}
                  onClick={() => {
                    void persistSettings(settingsForm, 'تم تحديث وحفظ إعدادات الخصم والشريط العلوي!');
                  }}
                  className="px-6 py-2.5 rounded-xl bg-red-800 hover:bg-red-900 text-white font-black text-xs shadow-md transition-all cursor-pointer flex items-center gap-2"
                >
                  <Check className="w-4 h-4" />
                  <span>تحديث وحفظ نسبة الخصم في المتجر</span>
                </button>
              </div>
            </div>

            {/* BOGO Offer: اشتري قضية واحصل على الثانية مجاناً */}
            <div className="p-6 rounded-2xl bg-white border border-stone-200 space-y-5 shadow-xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-100 pb-4">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-amber-50 text-amber-700">
                    <Sparkles className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="font-black text-base text-stone-900">عرض "اشتري قضية واحصل على الثانية مجاناً" (BOGO)</h3>
                    <p className="text-xs text-stone-500">
                      عند إضافة قضيتين أو أكثر للطلب، يحصل العميل على القضية الثانية مجاناً (أو بخصم 50%) تلقائياً
                    </p>
                  </div>
                </div>

                <label className="flex items-center gap-2.5 cursor-pointer bg-[#faf8f6] px-4 py-2 rounded-xl border border-stone-200">
                  <input
                    type="checkbox"
                    checked={settingsForm.enableBogo}
                    onChange={(e) => setSettingsForm({ ...settingsForm, enableBogo: e.target.checked })}
                    className="w-5 h-5 accent-red-800 rounded cursor-pointer"
                  />
                  <span className="text-xs font-black text-stone-900">
                    {settingsForm.enableBogo ? 'العرض مُفعّل حالياً' : 'العرض مُعطّل'}
                  </span>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">نوع العرض للقطعة الثانية *</label>
                  <select
                    value={settingsForm.bogoType}
                    onChange={(e) => setSettingsForm({ ...settingsForm, bogoType: e.target.value as any })}
                    className="w-full bg-white border border-stone-300 rounded-xl px-3.5 py-2.5 text-xs text-stone-900 font-bold focus:border-red-800"
                  >
                    <option value="free">مجاناً 100% (اشتري 1 واحصل على 1 مجاناً)</option>
                    <option value="half_price">بنصف السعر 50% (اشتري 1 واحصل على الثانية بـ 50%)</option>
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-stone-700 mb-1">نص العرض الترويجي للعملاء *</label>
                  <input
                    type="text"
                    value={settingsForm.bogoText}
                    onChange={(e) => setSettingsForm({ ...settingsForm, bogoText: e.target.value })}
                    placeholder="عرض خاص: اشتري قضية جنائية واحصل على الثانية مجاناً! 🔥"
                    className="w-full bg-white border border-stone-300 rounded-xl px-3.5 py-2.5 text-xs text-stone-900 focus:border-red-800"
                  />
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={() => {
                    void persistSettings(settingsForm, 'تم حفظ إعدادات عرض القضية المجانية!');
                  }}
                  className="px-6 py-2.5 rounded-xl bg-red-800 hover:bg-red-900 text-white font-black text-xs shadow-md transition-all cursor-pointer flex items-center gap-2"
                >
                  <Check className="w-4 h-4" />
                  <span>تحديث وحفظ إعدادات عرض القضية المجانية</span>
                </button>
              </div>
            </div>

            {/* Coupons List */}
            <div className="space-y-3">
              <h3 className="text-sm font-black text-stone-900">أكواد القسائم الترويجية النشطة ({coupons.length})</h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {coupons.map((c) => (
                  <div key={c.code} className="p-5 rounded-2xl bg-white border border-stone-200 space-y-3 shadow-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-base font-black text-red-800 bg-red-50 px-3 py-1 rounded-lg border border-red-200 uppercase tracking-wider">
                        {c.code}
                      </span>
                      <button
                        type="button"
                        disabled={isMutatingAction}
                        onClick={() => {
                          void runCloudAction(() => onDeleteCoupon(c.code), `تم حذف القسيمة (${c.code}) بنجاح.`);
                        }}
                        className="text-stone-400 hover:text-red-700 disabled:opacity-50 p-1 cursor-pointer transition-colors"
                        title="حذف القسيمة"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="text-xs text-stone-700">
                      قيمة الخصم: <strong className="text-stone-900">{c.discountPercent ? `${c.discountPercent}%` : `${c.discountAmount} ر.ع`}</strong>
                    </div>
                    <div className="text-[11px] text-stone-500">
                      الحد الأدنى للطلب: {c.minPurchase} ر.ع
                    </div>
                    <div className="text-[11px] text-stone-500 flex justify-between pt-2 border-t border-stone-100">
                      <span>عدد الاستخدامات: {c.usageCount}</span>
                      <span>صالحة حتى: {c.expiryDate}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Loyalty Points & Rewards (merged into العروض والولاء) */}
            <div className="p-6 rounded-2xl bg-white border border-stone-200 space-y-5 shadow-xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-100 pb-4">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-amber-50 text-amber-600">
                    <Award className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="font-black text-base text-stone-900">برنامج نقاط الولاء ومكافآت المحققين</h3>
                    <p className="text-xs text-stone-500">
                      تشجيع المحققين على طلب قضايا أكثر عبر تجميع النقاط واستبدالها بخصم عند الدفع
                    </p>
                  </div>
                </div>

                <label className="flex items-center gap-2.5 cursor-pointer bg-[#faf8f6] px-4 py-2 rounded-xl border border-stone-200">
                  <input
                    type="checkbox"
                    checked={settingsForm.enableLoyalty}
                    onChange={(e) => setSettingsForm({ ...settingsForm, enableLoyalty: e.target.checked })}
                    className="w-5 h-5 accent-red-800 rounded cursor-pointer"
                  />
                  <span className="text-xs font-black text-stone-900">
                    {settingsForm.enableLoyalty ? 'البرنامج مُفعّل' : 'البرنامج مُعطّل'}
                  </span>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">النقاط المكتسبة لكل 1 ر.ع شراء *</label>
                  <div className="relative">
                    <input
                      type="number"
                      min="1"
                      value={settingsForm.pointsPerOmr || 10}
                      onChange={(e) => setSettingsForm({ ...settingsForm, pointsPerOmr: Number(e.target.value) })}
                      className="w-full bg-white border border-stone-300 rounded-xl px-3.5 py-2.5 text-xs text-stone-900 font-bold focus:border-red-800"
                    />
                    <span className="absolute left-3 top-2.5 text-xs text-stone-400 font-bold">نقاط</span>
                  </div>
                  <span className="text-[10px] text-stone-400 mt-1 block">مثال: طلب بـ 15 ر.ع يمنح 150 نقطة</span>
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">قيمة الخصم لكل 100 نقطة (ر.ع) *</label>
                  <div className="relative">
                    <input
                      type="number"
                      step="0.1"
                      min="0.1"
                      value={settingsForm.omrPer100Points || 1.0}
                      onChange={(e) => setSettingsForm({ ...settingsForm, omrPer100Points: Number(e.target.value) })}
                      className="w-full bg-white border border-stone-300 rounded-xl px-3.5 py-2.5 text-xs text-stone-900 font-bold focus:border-red-800"
                    />
                    <span className="absolute left-3 top-2.5 text-xs text-stone-400 font-bold">ر.ع</span>
                  </div>
                  <span className="text-[10px] text-stone-400 mt-1 block">مثال: 100 نقطة = 1.000 ر.ع خصم</span>
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">الحد الأدنى للنقاط للاستبدال *</label>
                  <div className="relative">
                    <input
                      type="number"
                      min="10"
                      value={settingsForm.minPointsToRedeem || 50}
                      onChange={(e) => setSettingsForm({ ...settingsForm, minPointsToRedeem: Number(e.target.value) })}
                      className="w-full bg-white border border-stone-300 rounded-xl px-3.5 py-2.5 text-xs text-stone-900 font-bold focus:border-red-800"
                    />
                    <span className="absolute left-3 top-2.5 text-xs text-stone-400 font-bold">نقطة</span>
                  </div>
                  <span className="text-[10px] text-stone-400 mt-1 block">يجب تجميعها قبل التمكن من الخصم</span>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-200 flex flex-col sm:flex-row items-center justify-between gap-3">
                <div className="space-y-0.5 text-right w-full sm:w-auto">
                  <h4 className="font-bold text-xs text-amber-950">رصيد نقاط العميل التجريبي الحالي في المتصفح</h4>
                  <p className="text-[11px] text-amber-800">يمكنك تعديل رصيد النقاط المحفوظ لاختباره فوراً في صفحة الدفع والشراء</p>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    value={settingsForm.customerLoyaltyPoints || 150}
                    onChange={(e) => setSettingsForm({ ...settingsForm, customerLoyaltyPoints: Number(e.target.value) })}
                    className="w-24 bg-white border border-amber-300 rounded-lg px-2 py-1 text-xs text-center font-bold text-stone-900"
                  />
                  <span className="text-xs font-bold text-amber-900">نقطة</span>
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  disabled={isSavingSettings}
                  onClick={() => {
                    void persistSettings(settingsForm, 'تم حفظ إعدادات برنامج نقاط الولاء!');
                  }}
                  className="px-6 py-2.5 rounded-xl bg-red-800 hover:bg-red-900 text-white font-black text-xs shadow-md transition-all cursor-pointer flex items-center gap-2"
                >
                  <Check className="w-4 h-4" />
                  <span>حفظ إعدادات برنامج نقاط الولاء</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* TAB: DESIGN & APPEARANCE */}
        {activeTab === 'templates' && (
          <div className="space-y-6 max-w-5xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-black text-stone-900">التصميم والمظهر</h2>
                <p className="text-xs text-stone-600 mt-1">
                  تعديل الخطوط والألوان، الشريط الإعلاني، البنر العلوي، بطاقة العرض الترحيبية، والتذييل وشريط المميزات
                </p>
              </div>

              <button
                type="button"
                disabled={isSavingSettings}
                onClick={() => {
                  void persistSettings(settingsForm, 'تم حفظ كافة إعدادات التصميم والمظهر بنجاح!').then((ok) => {
                    if (ok) setPreviewRefreshTick((t) => t + 1);
                  });
                }}
                className="px-4 py-2.5 rounded-xl bg-red-800 hover:bg-red-900 disabled:opacity-60 text-white font-black text-xs flex items-center gap-1.5 shadow-sm transition-all cursor-pointer shrink-0 self-start sm:self-auto"
              >
                <Check className="w-4 h-4" />
                <span>{isSavingSettings ? 'جاري الحفظ...' : 'حفظ كافة إعدادات التصميم'}</span>
              </button>
            </div>

            {settingsSavedNotice && (
              <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2">
                <Check className="w-4 h-4 text-emerald-600" />
                <span>تم حفظ إعدادات التصميم وتحديث المتجر بنجاح!</span>
              </div>
            )}

            <StoreDevicePreview refreshVersion={previewRefreshTick} />

            {/* 2. TYPOGRAPHY & COLORS */}
            <div className="p-6 rounded-2xl bg-white border border-stone-200 space-y-6 shadow-xs">
              <h3 className="font-black text-base text-stone-900 flex items-center gap-2 border-b border-stone-100 pb-3">
                <Palette className="w-5 h-5 text-red-800" />
                <span>الخطوط والألوان وتنسيق الهوية</span>
              </h3>

              {/* Fonts */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block font-bold text-stone-800 mb-1.5">خط العناوين الرئيسية (Heading Font)</label>
                  <select
                    value={settingsForm.headingFont || 'Thmanyah Serif Text'}
                    onChange={(e) => setSettingsForm({ ...settingsForm, headingFont: e.target.value })}
                    className="w-full bg-stone-50 border border-stone-300 rounded-xl px-3.5 py-2.5 font-bold text-stone-900 focus:outline-none focus:border-red-800"
                  >
                    {FONT_OPTIONS.map((f) => (
                      <option key={f.id} value={f.id}>{f.label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-stone-800 mb-1.5">خط النصوص والوصف (Body Font)</label>
                  <select
                    value={settingsForm.bodyFont || 'Thmanyah Sans'}
                    onChange={(e) => setSettingsForm({ ...settingsForm, bodyFont: e.target.value })}
                    className="w-full bg-stone-50 border border-stone-300 rounded-xl px-3.5 py-2.5 font-bold text-stone-900 focus:outline-none focus:border-red-800"
                  >
                    {FONT_OPTIONS.map((f) => (
                      <option key={f.id} value={f.id}>{f.label}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Font Preview */}
              <div className="p-4 rounded-xl bg-stone-50 border border-stone-200 space-y-1">
                <div className="text-[11px] font-bold text-stone-500">معاينة الخطوط المختارة:</div>
                <div
                  className="text-lg font-bold text-stone-900"
                  style={{ fontFamily: FONT_OPTIONS.find((f) => f.id === (settingsForm.headingFont || 'Thmanyah Serif Text'))?.stack }}
                >
                  {settingsForm.storeName || 'ملف قضية'} — عيش دور المحقق في قضايا واقعية مشوّقة
                </div>
                <div
                  className="text-xs text-stone-600"
                  style={{ fontFamily: FONT_OPTIONS.find((f) => f.id === (settingsForm.bodyFont || 'Thmanyah Sans'))?.stack }}
                >
                  تصفح أحدث ملفات التحقيق والأدلة المادية مع شحن سريع لجميع محافظات سلطنة عُمان والخليج.
                </div>
              </div>

              {/* Color Palettes & Custom Hex */}
              <div className="space-y-3 pt-2 border-t border-stone-100">
                <label className="block text-xs font-bold text-stone-900">تعديل ألوان القالب الحالي (اختياري):</label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {[
                    { name: 'أحمر كُشك القرمزي (الافتراضي)', hex: '#b51a00', dark: '#831100' },
                    { name: 'عنابي عُماني ملكي', hex: '#800000', dark: '#5b0909' },
                    { name: 'أسود كربوني فخم', hex: '#18181b', dark: '#09090b' },
                    { name: 'كحلي تحريري هادئ', hex: '#1e3a5f', dark: '#122640' }
                  ].map((theme) => (
                    <button
                      key={theme.hex}
                      type="button"
                      onClick={() => setSettingsForm({
                        ...settingsForm,
                        primaryColor: theme.hex,
                        primaryDark: theme.dark,
                        footerBgColor: theme.hex
                      })}
                      className={`p-3 rounded-xl border text-right transition-all cursor-pointer ${
                        settingsForm.primaryColor === theme.hex
                          ? 'border-stone-900 ring-2 ring-stone-900 bg-stone-50'
                          : 'border-stone-200 hover:border-stone-300'
                      }`}
                    >
                      <div className="w-full h-7 rounded-lg mb-2 shadow-xs" style={{ backgroundColor: theme.hex }} />
                      <div className="font-bold text-xs text-stone-900">{theme.name}</div>
                      <div className="text-[10px] font-mono text-stone-500">{theme.hex}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">اللون الأساسي المخصص (Primary Hex)</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={settingsForm.primaryColor || '#b51a00'}
                      onChange={(e) => setSettingsForm({ ...settingsForm, primaryColor: e.target.value })}
                      className="w-10 h-10 rounded-xl cursor-pointer border border-stone-300 p-1"
                    />
                    <input
                      type="text"
                      dir="ltr"
                      value={settingsForm.primaryColor || '#b51a00'}
                      onChange={(e) => setSettingsForm({ ...settingsForm, primaryColor: e.target.value })}
                      className="flex-1 bg-white border border-stone-300 rounded-xl px-3 py-2 text-xs font-mono font-bold text-stone-900"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">لون خلفية التذييل (Footer Bg)</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={settingsForm.footerBgColor || '#b51a00'}
                      onChange={(e) => setSettingsForm({ ...settingsForm, footerBgColor: e.target.value })}
                      className="w-10 h-10 rounded-xl cursor-pointer border border-stone-300 p-1"
                    />
                    <input
                      type="text"
                      dir="ltr"
                      value={settingsForm.footerBgColor || '#b51a00'}
                      onChange={(e) => setSettingsForm({ ...settingsForm, footerBgColor: e.target.value })}
                      className="flex-1 bg-white border border-stone-300 rounded-xl px-3 py-2 text-xs font-mono font-bold text-stone-900"
                    />
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between p-4 rounded-xl bg-stone-50 border border-stone-200">
                <div className="flex items-center gap-3">
                  <div
                    style={{ backgroundColor: settingsForm.primaryColor || '#b51a00' }}
                    className="px-4 py-2 rounded-xl text-white font-black text-xs shadow-xs"
                  >
                    معاينة زر الشراء
                  </div>
                  <span className="text-xs text-stone-600">تُطبّق الخطوط والألوان مباشرة على المتجر بعد الحفظ</span>
                </div>
                <button
                  type="button"
                  disabled={isSavingSettings}
                  onClick={() => {
                    void persistSettings(settingsForm, 'تم حفظ الخطوط وألوان المتجر بنجاح!').then((ok) => {
                      if (ok) setPreviewRefreshTick((t) => t + 1);
                    });
                  }}
                  className="px-5 py-2.5 rounded-xl bg-red-800 hover:bg-red-900 disabled:opacity-60 text-white font-black text-xs shadow-sm transition-all cursor-pointer flex items-center gap-1.5"
                >
                  <Check className="w-4 h-4" />
                  <span>حفظ الخطوط والألوان</span>
                </button>
              </div>
            </div>


            {/* Top Bar Text Only + Scroll/Stop Control */}
            <div className="p-6 rounded-2xl bg-white border border-stone-200 space-y-4 shadow-xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-100 pb-3">
                <div>
                  <h3 className="font-black text-base text-stone-900">
                    الشريط الإعلاني العلوي (فوق اللافتة — نص فقط وحركة اختيارية)
                  </h3>
                  <p className="text-xs text-stone-500 mt-0.5">
                    يظهر فيه النص الذي تكتبينه فقط مع التحكم في جعله يتحرك أو يبقى ثابتاً في مكانه
                  </p>
                </div>
                <label className="flex items-center gap-2 cursor-pointer bg-stone-50 px-3.5 py-2 rounded-xl border border-stone-200 text-xs font-bold text-stone-900 shrink-0">
                  <input
                    type="checkbox"
                    checked={settingsForm.showAnnouncement}
                    onChange={(e) => setSettingsForm({ ...settingsForm, showAnnouncement: e.target.checked })}
                    className="w-4 h-4 accent-red-800"
                  />
                  <span>{settingsForm.showAnnouncement ? 'ظاهر في المتجر' : 'مخفي'}</span>
                </label>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end text-xs">
                <div className="md:col-span-7">
                  <label className="block font-bold text-stone-700 mb-1.5">نص الشريط العلوي (مثال: خصومات اليوم الوطني)</label>
                  <input
                    type="text"
                    value={settingsForm.announcementText}
                    onChange={(e) => setSettingsForm({ ...settingsForm, announcementText: e.target.value })}
                    placeholder="خصومات اليوم الوطني"
                    className="w-full bg-white border border-stone-300 rounded-xl px-3.5 py-2.5 text-xs font-bold text-stone-900 focus:outline-none focus:border-red-800"
                  />
                </div>
                <div className="md:col-span-5 space-y-1.5">
                  <label className="block font-bold text-stone-700">حركة النص في الشريط العلوي:</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setSettingsForm({ ...settingsForm, announcementScrolling: false, announcementMotion: 'static' })}
                      className={`py-2.5 px-3 rounded-xl border font-bold cursor-pointer transition-all ${
                        settingsForm.announcementMotion === 'static'
                          ? 'bg-red-800 text-white border-red-800 shadow-xs'
                          : 'bg-stone-50 text-stone-800 border-stone-200 hover:bg-stone-100'
                      }`}
                    >
                      ثابت (واقف)
                    </button>
                    <button
                      type="button"
                      onClick={() => setSettingsForm({ ...settingsForm, announcementScrolling: true, announcementMotion: 'marquee' })}
                      className={`py-2.5 px-3 rounded-xl border font-bold cursor-pointer transition-all ${
                        settingsForm.announcementMotion !== 'static'
                          ? 'bg-red-800 text-white border-red-800 shadow-xs'
                          : 'bg-stone-50 text-stone-800 border-stone-200 hover:bg-stone-100'
                      }`}
                    >
                      متحرك (الكلام يمشي)
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={isSavingSettings}
                  onClick={() => {
                    void persistSettings(settingsForm, 'تم حفظ إعدادات الشريط العلوي بنجاح!').then((ok) => {
                      if (ok) setPreviewRefreshTick((t) => t + 1);
                    });
                  }}
                  className="px-5 py-2 rounded-xl bg-red-800 hover:bg-red-900 disabled:opacity-60 text-white font-black text-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  <span>حفظ الشريط العلوي</span>
                </button>
              </div>
            </div>

            {/* Stationary Colored Banner Under Main Banner */}
            <div className="p-6 rounded-2xl bg-white border border-stone-200 space-y-4 shadow-xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-100 pb-3">
                <div>
                  <h3 className="font-black text-base text-stone-900">
                    اللافتة الثابتة أسفل البنر (تحت البنر مباشرة — نص فقط بلا حركة)
                  </h3>
                  <p className="text-xs text-stone-500 mt-0.5">
                    لافتة ثابتة تحت البنر الرئيسي تتحكمين في نصها ولون خلفيتها ولون النص
                  </p>
                </div>
                <label className="flex items-center gap-2 cursor-pointer bg-stone-50 px-3.5 py-2 rounded-xl border border-stone-200 text-xs font-bold text-stone-900 shrink-0">
                  <input
                    type="checkbox"
                    checked={settingsForm.subBannerEnabled !== false}
                    onChange={(e) => setSettingsForm({ ...settingsForm, subBannerEnabled: e.target.checked })}
                    className="w-4 h-4 accent-red-800"
                  />
                  <span>{settingsForm.subBannerEnabled !== false ? 'مُفعّلة أسفل البنر' : 'مخفية'}</span>
                </label>
              </div>

              <div className="space-y-3 text-xs">
                <div>
                  <label className="block font-bold text-stone-700 mb-1.5">نص اللافتة تحت البنر (ثابت لا يتحرك)</label>
                  <input
                    type="text"
                    value={settingsForm.subBannerText || ''}
                    onChange={(e) => setSettingsForm({ ...settingsForm, subBannerText: e.target.value })}
                    placeholder="مثال: صناديق تحقيق جنائي واقعية تصلك لباب بيتك في عُمان والخليج"
                    className="w-full bg-white border border-stone-300 rounded-xl px-3.5 py-2.5 text-xs font-bold text-stone-900 focus:outline-none focus:border-red-800"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-bold text-stone-700 mb-1.5">لون الخلفية (أي لون تختارينه)</label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={settingsForm.subBannerBgColor || '#0B1220'}
                        onChange={(e) => setSettingsForm({ ...settingsForm, subBannerBgColor: e.target.value })}
                        className="w-11 h-10 rounded-xl cursor-pointer border border-stone-300 p-1"
                      />
                      <input
                        type="text"
                        dir="ltr"
                        value={settingsForm.subBannerBgColor || '#0B1220'}
                        onChange={(e) => setSettingsForm({ ...settingsForm, subBannerBgColor: e.target.value })}
                        className="flex-1 bg-white border border-stone-300 rounded-xl px-3 py-2 text-xs font-mono font-bold text-stone-900"
                      />
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 mt-2">
                      {['#0B1220', '#b51a00', '#166534', '#78350f', '#4c1d95', '#f5f5f4'].map((hex) => (
                        <button
                          key={hex}
                          type="button"
                          onClick={() => setSettingsForm({
                            ...settingsForm,
                            subBannerBgColor: hex,
                            subBannerTextColor: hex === '#f5f5f4' ? '#0B1220' : '#ffffff'
                          })}
                          style={{ backgroundColor: hex }}
                          className="w-6 h-6 rounded-full border border-stone-300 cursor-pointer"
                          title={hex}
                        />
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block font-bold text-stone-700 mb-1.5">لون النص</label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={settingsForm.subBannerTextColor || '#ffffff'}
                        onChange={(e) => setSettingsForm({ ...settingsForm, subBannerTextColor: e.target.value })}
                        className="w-11 h-10 rounded-xl cursor-pointer border border-stone-300 p-1"
                      />
                      <input
                        type="text"
                        dir="ltr"
                        value={settingsForm.subBannerTextColor || '#ffffff'}
                        onChange={(e) => setSettingsForm({ ...settingsForm, subBannerTextColor: e.target.value })}
                        className="flex-1 bg-white border border-stone-300 rounded-xl px-3 py-2 text-xs font-mono font-bold text-stone-900"
                      />
                    </div>
                  </div>
                </div>

                {/* Live stationary preview */}
                <div className="space-y-1">
                  <span className="text-[11px] font-bold text-stone-500 block">معاينة اللافتة تحت البنر (ثابتة):</span>
                  <div
                    style={{
                      backgroundColor: settingsForm.subBannerBgColor || '#0B1220',
                      color: settingsForm.subBannerTextColor || '#ffffff'
                    }}
                    className="w-full rounded-xl px-4 py-3 text-center text-xs sm:text-sm font-bold border border-black/10"
                  >
                    {settingsForm.subBannerText?.trim() || 'اكتبي نص اللافتة ليظهر هنا بلون الخلفية المختار'}
                  </div>
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={isSavingSettings}
                  onClick={() => {
                    void persistSettings(settingsForm, 'تم حفظ اللافتة الثابتة أسفل البنر بنجاح!').then((ok) => {
                      if (ok) setPreviewRefreshTick((t) => t + 1);
                    });
                  }}
                  className="px-5 py-2 rounded-xl bg-red-800 hover:bg-red-900 disabled:opacity-60 text-white font-black text-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  <span>حفظ اللافتة تحت البنر</span>
                </button>
              </div>
            </div>

            {/* Top Banner Control (Visibility + Image + Size) */}
            <div className="p-6 rounded-2xl bg-white border border-stone-200 space-y-4 shadow-xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-100 pb-3">
                <div>
                  <h3 className="font-black text-base text-stone-900 flex items-center gap-2">
                    <Layers className="w-5 h-5 text-red-800" />
                    <span>البنر العلوي للمتجر (Top Banner)</span>
                  </h3>
                  <p className="text-xs text-stone-500 mt-0.5">
                    إظهار أو إخفاء البنر في أعلى المتجر، تغيير الصورة، وتحديد الحجم
                  </p>
                </div>
                <label className="flex items-center gap-2 cursor-pointer bg-stone-50 px-3.5 py-2 rounded-xl border border-stone-200 text-xs font-bold text-stone-900 shrink-0">
                  <input
                    type="checkbox"
                    checked={settingsForm.sections?.showBanner !== false}
                    onChange={(e) => {
                      const updated: StoreSettings = {
                        ...settingsForm,
                        sections: { ...settingsForm.sections, showBanner: e.target.checked }
                      };
                      setSettingsForm(updated);
                      void persistSettings(updated, 'تم تحديث ظهور البنر العلوي في المتجر!').then((ok) => {
                        if (ok) setPreviewRefreshTick((t) => t + 1);
                      });
                    }}
                    className="w-4 h-4 accent-red-800"
                  />
                  <span>{settingsForm.sections?.showBanner !== false ? 'ظاهر في المتجر' : 'مخفي'}</span>
                </label>
              </div>

              <div className="p-4 rounded-2xl bg-[#faf8f6] border border-stone-200 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h4 className="font-black text-xs text-stone-900">صورة البنر العلوي للمتجر</h4>
                    <p className="text-[11px] text-stone-500">ارفعي صورة بنر عريضة لتظهر مباشرة في قمة المتجر</p>
                  </div>
                  <label className="px-3.5 py-2 rounded-xl bg-stone-900 hover:bg-black text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shrink-0 self-start sm:self-auto">
                    <Upload className="w-3.5 h-3.5" />
                    <span>تغيير صورة البنر</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const dataUrl = await readAndCompressImage(file, 1100, 0.82);
                        const updated = { ...settingsForm, storeBannerUrl: dataUrl };
                        void persistSettings(updated, 'تم تحديث صورة البنر وحفظها بنجاح!');
                        e.target.value = '';
                      }}
                    />
                  </label>
                </div>
                <div className="rounded-xl overflow-hidden border border-stone-200 bg-stone-900 h-28 sm:h-36">
                  <img
                    src={settingsForm.storeBannerUrl || '/src/assets/images/hero_case_file_desk_1793955870634.jpg'}
                    alt="معاينة البنر العلوي"
                    className="w-full h-full object-cover"
                  />
                </div>

                <div className="space-y-1.5 pt-1">
                  <label className="block font-bold text-xs text-stone-800">حجم البنر العلوي في الصفحة:</label>
                  <div className="grid grid-cols-3 gap-2 text-xs">
                    {[
                      { id: 'small', label: 'صغير ومضغوط' },
                      { id: 'normal', label: 'حجم عادي' },
                      { id: 'large', label: 'كبير وعريض' }
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          const updated = { ...settingsForm, storeBannerSize: opt.id as 'small' | 'normal' | 'large' };
                          void persistSettings(updated, 'تم تحديث حجم البنر وحفظه!').then((ok) => {
                            if (ok) setPreviewRefreshTick((t) => t + 1);
                          });
                        }}
                        className={`py-2 px-3 rounded-xl border font-bold cursor-pointer transition-all ${
                          (settingsForm.storeBannerSize || 'small') === opt.id
                            ? 'bg-red-800 text-white border-red-800 shadow-xs'
                            : 'bg-white text-stone-800 border-stone-200 hover:bg-stone-100'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* 0.5 Welcome Offer Card & Floating Right-Side Button Editor */}
            {(() => {
              const wOffer = { ...DEFAULT_WELCOME_OFFER, ...(settingsForm.welcomeOffer || {}) };
              const updateW = (patch: Partial<typeof wOffer>) =>
                setSettingsForm({ ...settingsForm, welcomeOffer: { ...wOffer, ...patch } });
              return (
                <div className="p-6 rounded-2xl bg-white border border-stone-200 space-y-4 shadow-xs">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-100 pb-3">
                    <div>
                      <h3 className="font-black text-base text-stone-900 flex items-center gap-2">
                        <Gift className="w-5 h-5 text-red-800" />
                        <span>بطاقة العرض الترحيبية «يا محقق عرضك ينتظرك»</span>
                      </h3>
                      <p className="text-[11px] text-stone-500 mt-0.5">
                        تظهر للزوار بحجم مدمج عند فتح الصفحة وعند إغلاقها تتحول إلى علامة صغيرة أسفل يسار الشاشة
                      </p>
                    </div>
                    <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-stone-900 bg-stone-50 px-3 py-1.5 rounded-xl border border-stone-200">
                      <input
                        type="checkbox"
                        checked={wOffer.enabled !== false}
                        onChange={(e) => updateW({ enabled: e.target.checked })}
                        className="w-4 h-4 accent-red-800"
                      />
                      <span>تفعيل البطاقة الترحيبية</span>
                    </label>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
                    {/* Image Preview & Upload */}
                    <div className="md:col-span-5 space-y-2.5">
                      <div className="rounded-2xl overflow-hidden border border-stone-200 bg-stone-900 h-44 relative">
                        <img
                          src={wOffer.imageUrl || DEFAULT_WELCOME_OFFER.imageUrl}
                          alt={wOffer.title}
                          className="w-full h-full object-cover"
                        />
                        {wOffer.badgeText && (
                          <span className="absolute bottom-2 right-2 px-2.5 py-0.5 rounded-full bg-amber-400 text-stone-950 text-[10px] font-black shadow">
                            {wOffer.badgeText}
                          </span>
                        )}
                      </div>

                      <label className="w-full py-2.5 px-3 rounded-xl bg-stone-900 hover:bg-black text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors">
                        <Upload className="w-3.5 h-3.5" />
                        <span>رفع صورة البطاقة من جهازك</span>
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
                        <label className="block text-[11px] font-bold text-stone-600 mb-1">أو رابط الصورة المباشر (URL):</label>
                        <input
                          type="text"
                          dir="ltr"
                          value={wOffer.imageUrl}
                          onChange={(e) => updateW({ imageUrl: e.target.value })}
                          className="w-full bg-white border border-stone-300 rounded-xl px-3 py-1.5 text-[11px] font-mono text-stone-900"
                        />
                      </div>
                    </div>

                    {/* Text & Coupon Fields */}
                    <div className="md:col-span-7 space-y-3 text-xs">
                      <div className="p-3 rounded-xl bg-stone-50 border border-stone-200 space-y-2">
                        <label className="block font-bold text-stone-800">طريقة تسليم الكوبون بعد الضغط:</label>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <label className={`flex items-center gap-2 p-2.5 rounded-xl border cursor-pointer transition-colors ${
                            wOffer.deliveryMode !== 'direct'
                              ? 'bg-emerald-50 border-emerald-400 text-emerald-950 font-bold'
                              : 'bg-white border-stone-200 text-stone-700'
                          }`}>
                            <input
                              type="radio"
                              name="welcomeOfferDeliveryMode"
                              checked={wOffer.deliveryMode !== 'direct'}
                              onChange={() => updateW({ deliveryMode: 'whatsapp' })}
                              className="accent-emerald-600"
                            />
                            <span>تحويل للواتساب (تسليم الكوبون في الواتس)</span>
                          </label>
                          <label className={`flex items-center gap-2 p-2.5 rounded-xl border cursor-pointer transition-colors ${
                            wOffer.deliveryMode === 'direct'
                              ? 'bg-red-50 border-red-400 text-red-950 font-bold'
                              : 'bg-white border-stone-200 text-stone-700'
                          }`}>
                            <input
                              type="radio"
                              name="welcomeOfferDeliveryMode"
                              checked={wOffer.deliveryMode === 'direct'}
                              onChange={() => updateW({ deliveryMode: 'direct' })}
                              className="accent-red-800"
                            />
                            <span>إظهار وتفعيل الكوبون مباشرة بالموقع</span>
                          </label>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block font-bold text-stone-700 mb-1">الشارة فوق الصورة</label>
                          <input
                            type="text"
                            value={wOffer.badgeText}
                            onChange={(e) => updateW({ badgeText: e.target.value })}
                            className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2 font-bold text-stone-900"
                          />
                        </div>
                        <div>
                          <label className="block font-bold text-stone-700 mb-1">
                            كود الكوبون {wOffer.deliveryMode !== 'direct' ? '(مخفي عند التحويل للواتساب)' : '(يظهر للعميل مباشرة)'}
                          </label>
                          <input
                            type="text"
                            dir="ltr"
                            value={wOffer.couponCode}
                            onChange={(e) => updateW({ couponCode: e.target.value.toUpperCase() })}
                            className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2 font-mono font-bold text-stone-900"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block font-bold text-stone-700 mb-1">العنوان الرئيسي</label>
                        <input
                          type="text"
                          value={wOffer.title}
                          onChange={(e) => updateW({ title: e.target.value })}
                          className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2 font-bold text-stone-900"
                        />
                      </div>

                      <div>
                        <label className="block font-bold text-stone-700 mb-1">نص العرض</label>
                        <input
                          type="text"
                          value={wOffer.subtitle}
                          onChange={(e) => updateW({ subtitle: e.target.value })}
                          className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2 font-bold text-stone-900"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block font-bold text-stone-700 mb-1">نص زر أخذ الكوبون</label>
                          <input
                            type="text"
                            value={wOffer.ctaText}
                            onChange={(e) => updateW({ ctaText: e.target.value })}
                            className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2 font-bold text-stone-900"
                          />
                        </div>
                        <div>
                          <label className="block font-bold text-stone-700 mb-1">وصف العلامة الصغيرة يسار الشاشة بعد الغلق</label>
                          <input
                            type="text"
                            value={wOffer.floatingButtonText}
                            onChange={(e) => updateW({ floatingButtonText: e.target.value })}
                            className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2 font-bold text-stone-900"
                          />
                        </div>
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
                          className="w-full bg-white border border-stone-300 rounded-xl p-2.5 text-stone-900 font-bold"
                        />
                        <p className="text-[10px] text-stone-500 mt-1">
                          هذه الرسالة تفتح جاهزة في واتساب العميل ليرسلها لكِ؛ برمجي الواتساب على هذه الجملة للرد تلقائياً بالكوبون. (اختياري: أضيفي {'{phone}'} لرقم العميل أو {'{name}'} لاسمه).
                        </p>
                      </div>

                      <div>
                        <label className="block font-bold text-stone-700 mb-1">نص الاشتراك والموافقة أسفل الزر</label>
                        <textarea
                          rows={2}
                          value={wOffer.disclaimerText}
                          onChange={(e) => updateW({ disclaimerText: e.target.value })}
                          className="w-full bg-white border border-stone-300 rounded-xl p-2.5 text-stone-700"
                        />
                      </div>

                      <div className="flex justify-end pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            void persistSettings(settingsForm, 'تم حفظ بطاقة العرض الترحيبية بنجاح!').then((ok) => {
                              if (ok) setPreviewRefreshTick((t) => t + 1);
                            });
                          }}
                          className="px-5 py-2.5 rounded-xl bg-red-800 hover:bg-red-900 text-white font-black text-xs flex items-center gap-1.5 shadow-sm cursor-pointer"
                        >
                          <Check className="w-4 h-4" />
                          <span>حفظ بطاقة العرض وتحديث المعاينة</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })()}


            {/* Footer Size, Visibility & Content Control */}
            <div className="p-6 rounded-2xl bg-white border border-stone-200 space-y-4 shadow-xs">
              <h3 className="font-black text-base text-stone-900 flex items-center gap-2 border-b border-stone-100 pb-3">
                <Layers className="w-5 h-5 text-red-800" />
                <span>التحكم بمساحة ومحتوى التذييل (Footer) وشريط المميزات</span>
              </h3>

              <div>
                <label className="block text-xs font-bold text-stone-700 mb-2">ارتفاع ومساحة التذييل أسفل الموقع:</label>
                <div className="grid grid-cols-3 gap-2 text-xs">
                  {[
                    { id: 'compact', label: 'مضغوط وصغير' },
                    { id: 'normal', label: 'قياسي متوازن' },
                    { id: 'spacious', label: 'مساحة كبيرة واسعة' }
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setSettingsForm({ ...settingsForm, footerPadding: opt.id as any })}
                      className={`py-2.5 px-3 rounded-xl border font-bold cursor-pointer transition-all ${
                        (settingsForm.footerPadding || 'normal') === opt.id
                          ? 'bg-red-800 text-white border-red-800 shadow-xs'
                          : 'bg-stone-50 text-stone-800 border-stone-200 hover:bg-stone-100'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-bold text-stone-700">تحديد الأعمدة والعناصر الظاهرة في التذييل وفوقه:</label>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
                  {[
                    { key: 'showFooterBrandCol', label: 'عمود الشعار ونبذة المتجر' },
                    { key: 'showFooterLegalBadge', label: 'شعار السجل التجاري وريادة' },
                    { key: 'showFooterQuickLinks', label: 'عمود روابط المتجر' },
                    { key: 'showFooterPoliciesCol', label: 'عمود خدمة العملاء والسياسات' },
                    { key: 'showFooterContactCol', label: 'عمود تواصل معنا والواتساب' },
                    { key: 'showFooterPaymentBar', label: 'شريط أيقونات طرق الدفع' }
                  ].map((item) => (
                    <label key={item.key} className="flex items-center justify-between p-2.5 rounded-xl bg-stone-50 border border-stone-200 cursor-pointer">
                      <span className="font-bold text-stone-800">{item.label}</span>
                      <input
                        type="checkbox"
                        checked={(settingsForm as any)[item.key] !== false}
                        onChange={(e) => setSettingsForm({ ...settingsForm, [item.key]: e.target.checked } as StoreSettings)}
                        className="w-4 h-4 accent-red-800"
                      />
                    </label>
                  ))}
                  <label className="flex items-center justify-between p-2.5 rounded-xl bg-amber-50/70 border border-amber-200 cursor-pointer">
                    <span className="font-bold text-stone-900">شريط المميزات الأربعة (فوق التذييل)</span>
                    <input
                      type="checkbox"
                      checked={settingsForm.sections?.showTrustBadges !== false}
                      onChange={(e) => setSettingsForm({
                        ...settingsForm,
                        sections: { ...settingsForm.sections, showTrustBadges: e.target.checked }
                      })}
                      className="w-4 h-4 accent-red-800"
                    />
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="sm:col-span-2">
                  <label className="block font-bold text-stone-700 mb-1">نبذة المتجر في التذييل</label>
                  <textarea
                    rows={2}
                    value={settingsForm.footerAboutText || ''}
                    onChange={(e) => setSettingsForm({ ...settingsForm, footerAboutText: e.target.value })}
                    className="w-full bg-white border border-stone-300 rounded-xl p-2.5 text-stone-900"
                  />
                </div>
                <div>
                  <label className="block font-bold text-stone-700 mb-1">رسالة أو تنبيه مخصص في التذييل (اختياري)</label>
                  <input
                    type="text"
                    value={settingsForm.footerCustomNote || ''}
                    onChange={(e) => setSettingsForm({ ...settingsForm, footerCustomNote: e.target.value })}
                    placeholder="مثال: توصيل سريع لجميع دول الخليج وعُمان"
                    className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2 text-stone-900"
                  />
                </div>
                <div>
                  <label className="block font-bold text-stone-700 mb-1">نص حقوق النشر أسفل التذييل</label>
                  <input
                    type="text"
                    value={settingsForm.footerCopyrightText || ''}
                    onChange={(e) => setSettingsForm({ ...settingsForm, footerCopyrightText: e.target.value })}
                    className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2 text-stone-900"
                  />
                </div>
              </div>

              {/* Help & Policies Controls (Shipping, Returns & Privacy) */}
              <div className="p-4 rounded-xl bg-stone-50 border border-stone-200 space-y-3 text-xs">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-stone-200 pb-2">
                  <span className="font-black text-stone-900">التحكم في عمود «المساعدة» (الشحن والتوصيل / المرتجعات والخصوصية):</span>
                  <div className="w-full sm:w-44">
                    <input
                      type="text"
                      value={settingsForm.footerHelpTitle ?? 'المساعدة'}
                      onChange={(e) => setSettingsForm({ ...settingsForm, footerHelpTitle: e.target.value })}
                      placeholder="عنوان العمود (المساعدة)"
                      className="w-full bg-white border border-stone-300 rounded-lg px-2.5 py-1.5 font-bold text-stone-900"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="p-3 rounded-xl bg-white border border-stone-200 space-y-2">
                    <label className="flex items-center justify-between cursor-pointer">
                      <span className="font-bold text-stone-900">إظهار بند الشحن والتوصيل</span>
                      <input
                        type="checkbox"
                        checked={settingsForm.showFooterShippingLink !== false}
                        onChange={(e) => setSettingsForm({ ...settingsForm, showFooterShippingLink: e.target.checked })}
                        className="w-4 h-4 accent-red-800"
                      />
                    </label>
                    <input
                      type="text"
                      value={settingsForm.footerShippingTitle ?? 'الشحن والتوصيل'}
                      onChange={(e) => setSettingsForm({ ...settingsForm, footerShippingTitle: e.target.value })}
                      placeholder="عنوان البند (مثال: الشحن والتوصيل)"
                      className="w-full bg-stone-50 border border-stone-300 rounded-lg px-2.5 py-1.5 font-bold text-stone-900"
                    />
                    <textarea
                      rows={3}
                      value={settingsForm.footerShippingText ?? ''}
                      onChange={(e) => setSettingsForm({ ...settingsForm, footerShippingText: e.target.value })}
                      placeholder="النص الذي يظهر عند الضغط على الشحن والتوصيل..."
                      className="w-full bg-stone-50 border border-stone-300 rounded-lg p-2 text-stone-800 leading-relaxed"
                    />
                  </div>

                  <div className="p-3 rounded-xl bg-white border border-stone-200 space-y-2">
                    <label className="flex items-center justify-between cursor-pointer">
                      <span className="font-bold text-stone-900">إظهار بند المرتجعات والخصوصية</span>
                      <input
                        type="checkbox"
                        checked={settingsForm.showFooterReturnPrivacyLink !== false}
                        onChange={(e) => setSettingsForm({ ...settingsForm, showFooterReturnPrivacyLink: e.target.checked })}
                        className="w-4 h-4 accent-red-800"
                      />
                    </label>
                    <input
                      type="text"
                      value={settingsForm.footerReturnPrivacyTitle ?? 'المرتجعات والخصوصية'}
                      onChange={(e) => setSettingsForm({ ...settingsForm, footerReturnPrivacyTitle: e.target.value })}
                      placeholder="عنوان البند (مثال: المرتجعات والخصوصية)"
                      className="w-full bg-stone-50 border border-stone-300 rounded-lg px-2.5 py-1.5 font-bold text-stone-900"
                    />
                    <textarea
                      rows={3}
                      value={settingsForm.footerReturnPrivacyText ?? ''}
                      onChange={(e) => setSettingsForm({ ...settingsForm, footerReturnPrivacyText: e.target.value })}
                      placeholder="النص الذي يظهر عند الضغط على المرتجعات والخصوصية..."
                      className="w-full bg-stone-50 border border-stone-300 rounded-lg p-2 text-stone-800 leading-relaxed"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Trust Badges (4 Features + Custom) — Attached directly with Footer */}
            <div className="p-6 rounded-2xl bg-white border border-stone-200 space-y-4 shadow-xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-stone-100 pb-3">
                <h3 className="font-black text-base text-stone-900 flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-red-800" />
                  <span>نصوص شريط المميزات الأربعة (المرتبط بالتذييل)</span>
                </h3>
                <label className="flex items-center gap-2 cursor-pointer bg-stone-50 px-3 py-1.5 rounded-xl border border-stone-200 text-xs font-bold text-stone-900 shrink-0 self-start sm:self-auto">
                  <input
                    type="checkbox"
                    checked={settingsForm.sections?.showTrustBadges !== false}
                    onChange={(e) => setSettingsForm({
                      ...settingsForm,
                      sections: { ...settingsForm.sections, showTrustBadges: e.target.checked }
                    })}
                    className="w-4 h-4 accent-red-800"
                  />
                  <span>{settingsForm.sections?.showTrustBadges !== false ? 'ظاهر بالمتجر' : 'مخفي'}</span>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Badge 1 */}
                <div className="p-3.5 rounded-xl bg-stone-50 border border-stone-200 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-stone-900">الميزة 1: السجل والترخيص</span>
                    <label className="flex items-center gap-1.5 cursor-pointer text-[11px] font-bold">
                      <input
                        type="checkbox"
                        checked={settingsForm.badge1Enabled !== false}
                        onChange={(e) => setSettingsForm({ ...settingsForm, badge1Enabled: e.target.checked })}
                        className="accent-red-800"
                      />
                      <span>تفعيل</span>
                    </label>
                  </div>
                  <input
                    type="text"
                    value={settingsForm.badge1Title}
                    onChange={(e) => setSettingsForm({ ...settingsForm, badge1Title: e.target.value })}
                    className="w-full bg-white border border-stone-300 rounded-lg px-2.5 py-1.5 text-xs text-stone-900 font-bold"
                  />
                  <input
                    type="text"
                    value={settingsForm.badge1Subtitle}
                    onChange={(e) => setSettingsForm({ ...settingsForm, badge1Subtitle: e.target.value })}
                    className="w-full bg-white border border-stone-300 rounded-lg px-2.5 py-1.5 text-xs text-stone-600"
                  />
                </div>

                {/* Badge 2 */}
                <div className="p-3.5 rounded-xl bg-stone-50 border border-stone-200 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-stone-900">الميزة 2: الشحن والتوصيل</span>
                    <label className="flex items-center gap-1.5 cursor-pointer text-[11px] font-bold">
                      <input
                        type="checkbox"
                        checked={settingsForm.badge2Enabled !== false}
                        onChange={(e) => setSettingsForm({ ...settingsForm, badge2Enabled: e.target.checked })}
                        className="accent-red-800"
                      />
                      <span>تفعيل</span>
                    </label>
                  </div>
                  <input
                    type="text"
                    value={settingsForm.badge2Title}
                    onChange={(e) => setSettingsForm({ ...settingsForm, badge2Title: e.target.value })}
                    className="w-full bg-white border border-stone-300 rounded-lg px-2.5 py-1.5 text-xs text-stone-900 font-bold"
                  />
                  <input
                    type="text"
                    value={settingsForm.badge2Subtitle}
                    onChange={(e) => setSettingsForm({ ...settingsForm, badge2Subtitle: e.target.value })}
                    className="w-full bg-white border border-stone-300 rounded-lg px-2.5 py-1.5 text-xs text-stone-600"
                  />
                </div>

                {/* Badge 3 */}
                <div className="p-3.5 rounded-xl bg-stone-50 border border-stone-200 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-stone-900">الميزة 3: التسليم الفوري</span>
                    <label className="flex items-center gap-1.5 cursor-pointer text-[11px] font-bold">
                      <input
                        type="checkbox"
                        checked={settingsForm.badge3Enabled !== false}
                        onChange={(e) => setSettingsForm({ ...settingsForm, badge3Enabled: e.target.checked })}
                        className="accent-red-800"
                      />
                      <span>تفعيل</span>
                    </label>
                  </div>
                  <input
                    type="text"
                    value={settingsForm.badge3Title}
                    onChange={(e) => setSettingsForm({ ...settingsForm, badge3Title: e.target.value })}
                    className="w-full bg-white border border-stone-300 rounded-lg px-2.5 py-1.5 text-xs text-stone-900 font-bold"
                  />
                  <input
                    type="text"
                    value={settingsForm.badge3Subtitle}
                    onChange={(e) => setSettingsForm({ ...settingsForm, badge3Subtitle: e.target.value })}
                    className="w-full bg-white border border-stone-300 rounded-lg px-2.5 py-1.5 text-xs text-stone-600"
                  />
                </div>

                {/* Badge 4 */}
                <div className="p-3.5 rounded-xl bg-stone-50 border border-stone-200 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-stone-900">الميزة 4: الدفع الآمن</span>
                    <label className="flex items-center gap-1.5 cursor-pointer text-[11px] font-bold">
                      <input
                        type="checkbox"
                        checked={settingsForm.badge4Enabled !== false}
                        onChange={(e) => setSettingsForm({ ...settingsForm, badge4Enabled: e.target.checked })}
                        className="accent-red-800"
                      />
                      <span>تفعيل</span>
                    </label>
                  </div>
                  <input
                    type="text"
                    value={settingsForm.badge4Title}
                    onChange={(e) => setSettingsForm({ ...settingsForm, badge4Title: e.target.value })}
                    className="w-full bg-white border border-stone-300 rounded-lg px-2.5 py-1.5 text-xs text-stone-900 font-bold"
                  />
                  <input
                    type="text"
                    value={settingsForm.badge4Subtitle}
                    onChange={(e) => setSettingsForm({ ...settingsForm, badge4Subtitle: e.target.value })}
                    className="w-full bg-white border border-stone-300 rounded-lg px-2.5 py-1.5 text-xs text-stone-600"
                  />
                </div>
              </div>

              {/* Additional Custom Features in the Trust Bar */}
              <div className="pt-4 border-t border-stone-200 space-y-3">
                <h4 className="font-black text-xs text-red-800 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4" />
                  <span>إضافة مميزات إضافية لشريط المميزات (مثال: خدمة طول اليوم، تغليف هدية، صُنع بحب)</span>
                </h4>

                {(settingsForm.customBadges || []).length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {(settingsForm.customBadges || []).map((badge, idx) => (
                      <div key={badge.id} className="p-3 rounded-xl bg-red-50/40 border border-red-200/70 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <label className="flex items-center gap-1.5 text-[11px] font-bold cursor-pointer">
                            <input
                              type="checkbox"
                              checked={badge.enabled !== false}
                              onChange={(e) => {
                                const next = [...(settingsForm.customBadges || [])];
                                next[idx] = { ...next[idx], enabled: e.target.checked };
                                setSettingsForm({ ...settingsForm, customBadges: next });
                              }}
                              className="accent-red-800"
                            />
                            <span>ظاهر بالشريط</span>
                          </label>
                          <button
                            type="button"
                            onClick={() =>
                              setSettingsForm({
                                ...settingsForm,
                                customBadges: (settingsForm.customBadges || []).filter((x) => x.id !== badge.id)
                              })
                            }
                            className="p-1 rounded-lg text-red-700 hover:bg-red-100 cursor-pointer"
                            title="حذف الميزة"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <input
                          type="text"
                          value={badge.title}
                          onChange={(e) => {
                            const next = [...(settingsForm.customBadges || [])];
                            next[idx] = { ...next[idx], title: e.target.value };
                            setSettingsForm({ ...settingsForm, customBadges: next });
                          }}
                          className="w-full bg-white border border-stone-300 rounded-lg px-2.5 py-1.5 text-xs font-bold"
                        />
                        <input
                          type="text"
                          value={badge.subtitle}
                          onChange={(e) => {
                            const next = [...(settingsForm.customBadges || [])];
                            next[idx] = { ...next[idx], subtitle: e.target.value };
                            setSettingsForm({ ...settingsForm, customBadges: next });
                          }}
                          className="w-full bg-white border border-stone-300 rounded-lg px-2.5 py-1.5 text-xs text-stone-600"
                        />
                      </div>
                    ))}
                  </div>
                )}

                <div className="p-3.5 rounded-xl bg-stone-50 border border-stone-200 grid grid-cols-1 sm:grid-cols-4 gap-2 text-xs">
                  <input
                    type="text"
                    value={customBadgeTitle}
                    onChange={(e) => setCustomBadgeTitle(e.target.value)}
                    placeholder="عنوان الميزة (مثلاً: صُنع بحب)"
                    className="bg-white border border-stone-300 rounded-lg px-2.5 py-1.5 font-bold"
                  />
                  <input
                    type="text"
                    value={customBadgeSubtitle}
                    onChange={(e) => setCustomBadgeSubtitle(e.target.value)}
                    placeholder="الوصف (مثلاً: تغليف هدية وخدمة 24/7)"
                    className="bg-white border border-stone-300 rounded-lg px-2.5 py-1.5"
                  />
                  <select
                    value={customBadgeIcon}
                    onChange={(e) => setCustomBadgeIcon(e.target.value as TrustBadgeIconName)}
                    className="bg-white border border-stone-300 rounded-lg px-2.5 py-1.5 font-bold"
                  >
                    <option value="Clock">أيقونة ساعة (خدمة 24/7)</option>
                    <option value="Gift">أيقونة هدية 🎁</option>
                    <option value="Heart">أيقونة قلب (صُنع بحب)</option>
                    <option value="Sparkles">أيقونة تميز ✨</option>
                    <option value="Award">أيقونة جودة 🏅</option>
                    <option value="ShieldCheck">أيقونة أمان وثقة</option>
                    <option value="Truck">أيقونة شحن سريع</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => {
                      if (!customBadgeTitle.trim()) return;
                      const created: TrustBadgeItem = {
                        id: `badge-${Date.now()}`,
                        title: customBadgeTitle.trim(),
                        subtitle: customBadgeSubtitle.trim(),
                        icon: customBadgeIcon,
                        enabled: true
                      };
                      setSettingsForm({
                        ...settingsForm,
                        customBadges: [...(settingsForm.customBadges || []), created]
                      });
                      setCustomBadgeTitle('');
                      setCustomBadgeSubtitle('');
                    }}
                    className="px-3 py-1.5 rounded-lg bg-red-800 hover:bg-red-900 text-white font-black flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>إضافة للشريط</span>
                  </button>
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => {
                  void persistSettings(settingsForm, 'تم حفظ كافة إعدادات التصميم والتذييل والمميزات بنجاح!').then((ok) => {
                    if (ok) setPreviewRefreshTick((t) => t + 1);
                  });
                }}
                className="px-6 py-2.5 rounded-xl bg-red-800 hover:bg-red-900 text-white font-black text-xs shadow-md transition-all cursor-pointer flex items-center gap-2"
              >
                <Check className="w-4 h-4" />
                <span>حفظ كافة إعدادات التصميم والتذييل</span>
              </button>
            </div>
          </div>
        )}

        {/* TAB: FAQS MANAGEMENT */}
        {activeTab === 'faqs' && (
          <div className="space-y-6 max-w-3xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-black text-stone-900">إدارة الأسئلة الشائعة (FAQ)</h2>
                <p className="text-xs text-stone-600 mt-1">
                  إضافة وتعديل الأسئلة والأجوبة التي تظهر للمحققين والزبائن في المتجر
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  const newFaq = {
                    id: `faq-${Date.now()}`,
                    question: 'سؤال جديد للمحققين؟',
                    answer: 'إجابة مفصلة تظهر للزبائن عند النقر على السؤال...',
                    isVisible: true
                  };
                  setSettingsForm({
                    ...settingsForm,
                    faqs: [newFaq, ...(settingsForm.faqs || [])]
                  });
                }}
                className="px-4 py-2 rounded-xl bg-red-800 hover:bg-red-900 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm transition-all cursor-pointer self-start"
              >
                <Plus className="w-4 h-4" />
                <span>إضافة سؤال شائع جديد</span>
              </button>
            </div>

            {/* FAQ Section Visibility Toggle */}
            <label className="flex items-center justify-between p-4 rounded-2xl bg-white border border-stone-200 shadow-xs cursor-pointer hover:bg-stone-50 text-xs">
              <div className="flex items-center gap-2.5">
                <Eye className="w-4 h-4 text-red-800 shrink-0" />
                <div>
                  <span className="font-black text-stone-900 block">إظهار قسم «الأسئلة الشائعة» في الصفحة الرئيسية</span>
                  <span className="text-[11px] text-stone-500">تفعيل أو إخفاء قسم الأسئلة والأجوبة أمام الزوار والمحققين</span>
                </div>
              </div>
              <input
                type="checkbox"
                checked={settingsForm.sections?.showFaq !== false}
                onChange={(e) => {
                  const updated: StoreSettings = {
                    ...settingsForm,
                    sections: { ...settingsForm.sections, showFaq: e.target.checked }
                  };
                  setSettingsForm(updated);
                  void persistSettings(updated, 'تم تحديث ظهور قسم الأسئلة الشائعة في المتجر!');
                }}
                className="w-4 h-4 accent-red-800 shrink-0"
              />
            </label>

            <div className="space-y-4">
              {settingsForm.faqs?.map((faq, idx) => (
                <div key={faq.id} className="p-5 rounded-2xl bg-white border border-stone-200 space-y-3 shadow-xs">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs font-bold text-stone-500">سؤال #{idx + 1}</span>
                    <div className="flex items-center gap-2">
                      <label className="flex items-center gap-1.5 cursor-pointer text-xs font-bold">
                        <input
                          type="checkbox"
                          checked={faq.isVisible !== false}
                          onChange={(e) => {
                            const updated = [...(settingsForm.faqs || [])];
                            updated[idx].isVisible = e.target.checked;
                            setSettingsForm({ ...settingsForm, faqs: updated });
                          }}
                          className="accent-red-800"
                        />
                        <span>ظاهر</span>
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          const updated = settingsForm.faqs?.filter((_, i) => i !== idx);
                          setSettingsForm({ ...settingsForm, faqs: updated });
                        }}
                        className="text-stone-400 hover:text-red-700 p-1 cursor-pointer"
                        title="حذف السؤال"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-stone-700 mb-1">نص السؤال *</label>
                    <input
                      type="text"
                      value={faq.question}
                      onChange={(e) => {
                        const updated = [...(settingsForm.faqs || [])];
                        updated[idx].question = e.target.value;
                        setSettingsForm({ ...settingsForm, faqs: updated });
                      }}
                      className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2 text-xs text-stone-900 font-bold focus:border-red-800"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-stone-700 mb-1">الإجابة التفصيلية *</label>
                    <textarea
                      rows={2}
                      value={faq.answer}
                      onChange={(e) => {
                        const updated = [...(settingsForm.faqs || [])];
                        updated[idx].answer = e.target.value;
                        setSettingsForm({ ...settingsForm, faqs: updated });
                      }}
                      className="w-full bg-white border border-stone-300 rounded-xl p-2.5 text-xs text-stone-900 focus:border-red-800 leading-relaxed"
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => {
                  void persistSettings(settingsForm, 'تم حفظ الأسئلة الشائعة بنجاح!');
                }}
                className="px-6 py-2.5 rounded-xl bg-red-800 hover:bg-red-900 text-white font-black text-xs shadow-md transition-all cursor-pointer flex items-center gap-2"
              >
                <Check className="w-4 h-4" />
                <span>حفظ كافة الأسئلة الشائعة</span>
              </button>
            </div>
          </div>
        )}

        {/* TAB: STORE SETTINGS (1. STORE INFO, 2. BUSINESS DETAILS, 3. BUSINESS ADDRESS) */}
        {activeTab === 'store_settings' && (
          <div className="space-y-6 max-w-4xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-black text-stone-900">إعدادات المتجر</h2>
                <p className="text-xs text-stone-600 mt-1">
                  معلومات المتجر الأساسية والدومين والشعار، تفاصيل النشاط التجاري والسجل الضريبي، والعنوان التجاري في مكان واحد
                </p>
              </div>
              <button
                type="button"
                disabled={isSavingSettings}
                onClick={() => {
                  void persistSettings(settingsForm, 'تم حفظ إعدادات المتجر والنشاط التجاري بنجاح!').then((ok) => {
                    if (ok) setPreviewRefreshTick((t) => t + 1);
                  });
                }}
                className="px-5 py-2.5 rounded-xl bg-red-800 hover:bg-red-900 disabled:opacity-60 text-white font-black text-xs flex items-center gap-1.5 shadow-sm cursor-pointer self-start sm:self-auto"
              >
                <Check className="w-4 h-4" />
                <span>{isSavingSettings ? 'جاري الحفظ...' : 'حفظ إعدادات المتجر'}</span>
              </button>
            </div>

            {settingsSavedNotice && (
              <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2">
                <Check className="w-4 h-4 text-emerald-600" />
                <span>تم حفظ إعدادات المتجر وتحديثها بنجاح!</span>
              </div>
            )}

            {/* 1. معلومات المتجر */}
            <div className="p-6 rounded-2xl bg-white border border-stone-200 space-y-6 shadow-xs">
              <div className="flex items-center gap-2.5 border-b border-stone-100 pb-3">
                <div className="w-9 h-9 rounded-xl bg-red-50 text-red-800 flex items-center justify-center shrink-0">
                  <Store className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-black text-base text-stone-900">1. معلومات المتجر</h3>
                  <p className="text-[11px] text-stone-500">الاسم، دومين المتجر والروابط، البريد، الهاتف، الوصف المختصر، الشعار، ولون العلامة</p>
                </div>
              </div>

              {/* Name, Email, Phone, Whatsapp, Color */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block font-bold text-stone-700 mb-1">اسم المتجر *</label>
                  <input
                    type="text"
                    value={settingsForm.storeName}
                    onChange={(e) => setSettingsForm({ ...settingsForm, storeName: e.target.value })}
                    className="w-full bg-white border border-stone-300 rounded-xl px-3.5 py-2.5 font-bold text-stone-900 focus:outline-none focus:border-red-800"
                    placeholder="ملف قضية"
                  />
                </div>

                <div>
                  <label className="block font-bold text-stone-700 mb-1">دومين المتجر (Domain) *</label>
                  <input
                    type="text"
                    dir="ltr"
                    value={settingsForm.customDomain ?? 'casefileom.com'}
                    onChange={(e) => setSettingsForm({ ...settingsForm, customDomain: e.target.value })}
                    className="w-full bg-white border border-stone-300 rounded-xl px-3.5 py-2.5 font-mono font-bold text-stone-900 focus:outline-none focus:border-red-800"
                    placeholder="casefileom.com"
                  />
                </div>

                <div>
                  <label className="block font-bold text-stone-700 mb-1">البريد الإلكتروني للمتجر *</label>
                  <input
                    type="email"
                    dir="ltr"
                    value={settingsForm.email}
                    onChange={(e) => setSettingsForm({ ...settingsForm, email: e.target.value, supportEmail: e.target.value })}
                    className="w-full bg-white border border-stone-300 rounded-xl px-3.5 py-2.5 font-mono text-stone-900 focus:outline-none focus:border-red-800"
                    placeholder="support@casefile.om"
                  />
                </div>

                <div>
                  <label className="block font-bold text-stone-700 mb-1">رقم الهاتف *</label>
                  <input
                    type="text"
                    dir="ltr"
                    value={settingsForm.phone}
                    onChange={(e) => setSettingsForm({ ...settingsForm, phone: e.target.value, supportPhone: e.target.value })}
                    className="w-full bg-white border border-stone-300 rounded-xl px-3.5 py-2.5 font-mono font-bold text-stone-900 focus:outline-none focus:border-red-800"
                    placeholder="+968 9123 4567"
                  />
                </div>

                <div>
                  <label className="block font-bold text-stone-700 mb-1">رقم الواتساب لاستقبال الطلبات (بدون +)</label>
                  <input
                    type="text"
                    dir="ltr"
                    value={settingsForm.whatsapp}
                    onChange={(e) => setSettingsForm({ ...settingsForm, whatsapp: e.target.value, supportWhatsapp: e.target.value })}
                    className="w-full bg-white border border-stone-300 rounded-xl px-3.5 py-2.5 font-mono font-bold text-stone-900 focus:outline-none focus:border-red-800"
                    placeholder="96891234567"
                  />
                </div>

                <div>
                  <label className="block font-bold text-stone-700 mb-1">لون العلامة التجارية (Brand Color)</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={settingsForm.primaryColor || '#b51a00'}
                      onChange={(e) => setSettingsForm({ ...settingsForm, primaryColor: e.target.value })}
                      className="w-11 h-10 rounded-xl cursor-pointer border border-stone-300 p-1"
                    />
                    <input
                      type="text"
                      dir="ltr"
                      value={settingsForm.primaryColor || '#b51a00'}
                      onChange={(e) => setSettingsForm({ ...settingsForm, primaryColor: e.target.value })}
                      className="flex-1 bg-white border border-stone-300 rounded-xl px-3.5 py-2.5 font-mono font-bold text-stone-900"
                    />
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-bold text-stone-700 mb-1">أوقات العمل وخدمة العملاء</label>
                  <input
                    type="text"
                    value={settingsForm.supportHours}
                    onChange={(e) => setSettingsForm({ ...settingsForm, supportHours: e.target.value })}
                    className="w-full bg-white border border-stone-300 rounded-xl px-3.5 py-2.5 text-stone-900 focus:outline-none focus:border-red-800"
                    placeholder="يومياً من 9:00 صباحاً حتى 11:00 مساءً"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-bold text-stone-700 mb-1">الوصف المختصر للمتجر (Bio / Tagline)</label>
                  <textarea
                    rows={2}
                    value={settingsForm.storeBio || settingsForm.tagline}
                    onChange={(e) => setSettingsForm({ ...settingsForm, storeBio: e.target.value, tagline: e.target.value })}
                    className="w-full bg-white border border-stone-300 rounded-xl p-3 text-stone-900 focus:outline-none focus:border-red-800 leading-relaxed"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="flex items-center justify-between p-3.5 rounded-xl bg-stone-50 border border-stone-200 cursor-pointer hover:bg-stone-100">
                    <div>
                      <span className="font-bold text-stone-900 block">إظهار قسم «خدمة العملاء وتواصل معنا» في الصفحة الرئيسية</span>
                      <span className="text-[11px] text-stone-500">عرض بطاقة الهاتف والواتساب وأوقات العمل في الصفحة الرئيسية</span>
                    </div>
                    <input
                      type="checkbox"
                      checked={settingsForm.sections?.showContact !== false}
                      onChange={(e) => {
                        const updated: StoreSettings = {
                          ...settingsForm,
                          sections: { ...settingsForm.sections, showContact: e.target.checked }
                        };
                        setSettingsForm(updated);
                        void persistSettings(updated, 'تم تحديث ظهور قسم خدمة العملاء في المتجر!');
                      }}
                      className="w-4 h-4 accent-red-800 shrink-0"
                    />
                  </label>
                </div>
              </div>

              {/* Store Logo Upload */}
              <div className="pt-4 border-t border-stone-100 space-y-3">
                <label className="block text-xs font-black text-stone-900">شعار المتجر (Logo):</label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
                  <div className="sm:col-span-1 flex flex-col items-center justify-center p-4 bg-stone-50 border border-stone-200 rounded-2xl text-center space-y-2">
                    <span className="text-[11px] font-bold text-stone-600">معاينة الشعار:</span>
                    <div className="w-20 h-20 rounded-xl overflow-hidden bg-white border-2 border-red-800/30 flex items-center justify-center p-1 shadow-xs">
                      {!logoPreviewError && settingsForm.storeLogoUrl ? (
                        <img
                          src={settingsForm.storeLogoUrl}
                          alt="Logo"
                          className="w-full h-full object-contain rounded-lg"
                          onError={() => setLogoPreviewError(true)}
                        />
                      ) : (
                        <span className="text-[11px] font-bold text-stone-400">شعار المتجر</span>
                      )}
                    </div>
                  </div>

                  <div className="sm:col-span-2 space-y-3 text-xs">
                    <label className="w-full py-2.5 px-4 rounded-xl bg-stone-900 hover:bg-black text-white font-black flex items-center justify-center gap-2 shadow-xs cursor-pointer transition-colors">
                      <Upload className="w-4 h-4" />
                      <span>رفع صورة الشعار من الجهاز / الجوال</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          const dataUrl = await readAndCompressImage(file, 450, 0.88, true);
                          const updated = { ...settingsForm, storeLogoUrl: dataUrl };
                          setLogoPreviewError(false);
                          void persistSettings(updated, 'تم رفع وحفظ شعار المتجر الجديد بنجاح!');
                          e.target.value = '';
                        }}
                      />
                    </label>

                    <input
                      type="text"
                      dir="ltr"
                      value={settingsForm.storeLogoUrl || ''}
                      onChange={(e) => {
                        setLogoPreviewError(false);
                        setSettingsForm({ ...settingsForm, storeLogoUrl: e.target.value });
                      }}
                      placeholder="أو الصقي رابط صورة الشعار هنا..."
                      className="w-full bg-white border border-stone-300 rounded-xl px-3.5 py-2 font-mono text-stone-900 focus:outline-none focus:border-red-800"
                    />

                    <div className="flex items-center gap-2 flex-wrap">
                      <button
                        type="button"
                        onClick={() => {
                          const updated = { ...settingsForm, storeLogoUrl: '/src/assets/images/logo_case_file_1793955871329.jpg' };
                          setLogoPreviewError(false);
                          void persistSettings(updated, 'تم تعيين وحفظ الشعار الأصلي!');
                        }}
                        className="px-2.5 py-1 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-800 text-[11px] font-bold cursor-pointer"
                      >
                        الشعار الأصلي
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const updated = { ...settingsForm, storeLogoUrl: '/src/assets/images/product_case_box_deluxe_1793955872923.jpg' };
                          setLogoPreviewError(false);
                          void persistSettings(updated, 'تم تعيين وحفظ أيقونة صندوق الأدلة!');
                        }}
                        className="px-2.5 py-1 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-800 text-[11px] font-bold cursor-pointer"
                      >
                        أيقونة الصندوق
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Domain DNS & Short Storefront Link & Admin Link */}
              <div className="pt-4 border-t border-stone-100 space-y-4">
                <div className="p-4 rounded-xl bg-stone-900 text-white space-y-3">
                  <div className="flex items-center gap-2">
                    <Lock className="w-4 h-4 text-amber-300 shrink-0" />
                    <span className="text-xs font-black">رابط دخول التاجرة فقط (لوحة التحكم المحمية):</span>
                  </div>
                  <div className="flex flex-col sm:flex-row items-stretch gap-2">
                    <div dir="ltr" className="flex-1 bg-stone-800 border border-stone-700 rounded-xl px-3.5 py-2 text-xs font-mono font-bold text-amber-300 break-all select-all flex items-center">
                      {directAdminUrl}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(directAdminUrl);
                        setCopiedAdminUrl(true);
                        setTimeout(() => setCopiedAdminUrl(false), 2500);
                      }}
                      className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-black text-xs flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
                    >
                      {copiedAdminUrl ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedAdminUrl ? 'تم النسخ ✓' : 'نسخ رابط التحكم'}</span>
                    </button>
                  </div>
                  <div className="text-[11px] text-stone-300">
                    عبر الدومين الخاص: <span dir="ltr" className="font-mono text-white font-bold select-all">{customAdminUrl}</span>
                  </div>
                </div>

                {/* Short Storefront URL + TinyURL */}
                <div className="p-4 rounded-xl bg-stone-50 border border-stone-200 space-y-3 text-xs">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div className="flex items-center gap-2">
                      <Link2 className="w-4 h-4 text-red-800" />
                      <span className="font-black text-stone-900">رابط المتجر القصير للزباين والإنستقرام:</span>
                    </div>
                    <span className="text-[10px] text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full font-bold">
                      {shortStoreUrl.length} حرف
                    </span>
                  </div>

                  <div className="flex flex-col sm:flex-row items-stretch gap-2">
                    <div dir="ltr" className="flex-1 bg-white border border-stone-300 rounded-xl px-3.5 py-2 font-mono font-bold text-red-900 break-all select-all flex items-center">
                      {shortStoreUrl}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(shortStoreUrl);
                        setCopiedShortUrl(true);
                        setTimeout(() => setCopiedShortUrl(false), 2500);
                      }}
                      className="px-4 py-2 rounded-xl bg-red-800 hover:bg-red-900 text-white font-black flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
                    >
                      {copiedShortUrl ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedShortUrl ? 'تم النسخ ✓' : 'نسخ الرابط'}</span>
                    </button>
                    <a
                      href={shortStoreUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="px-4 py-2 rounded-xl bg-stone-200 hover:bg-stone-300 text-stone-900 font-bold flex items-center justify-center gap-1.5 shrink-0"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>فتح</span>
                    </a>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 items-end pt-1">
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-bold text-stone-600 mb-1">تقصير رابط المتجر للزباين (يفتح المتجر فقط بدون لوحة التحكم):</label>
                      <input
                        type="url"
                        dir="ltr"
                        value={targetUrlToShorten}
                        onChange={(e) => setTargetUrlToShorten(e.target.value)}
                        placeholder={PUBLIC_CASEFILE_URL}
                        className="w-full bg-white border border-stone-300 rounded-xl px-3 py-1.5 font-mono text-stone-900"
                      />
                    </div>
                    <button
                      type="button"
                      disabled={isShorteningUrl}
                      onClick={() => handleGenerateShortStoreUrl(targetUrlToShorten)}
                      className="px-4 py-1.5 rounded-xl bg-stone-900 hover:bg-stone-800 disabled:opacity-60 text-white font-bold flex items-center justify-center gap-1.5 cursor-pointer h-[32px]"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${isShorteningUrl ? 'animate-spin' : ''}`} />
                      <span>{isShorteningUrl ? 'جاري التقصير...' : 'تقصير وحفظ'}</span>
                    </button>
                  </div>

                  {shortenFeedback && (
                    <div className={`p-2.5 rounded-xl text-[11px] font-bold border ${
                      shortenFeedback.type === 'success'
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                        : 'bg-amber-50 border-amber-200 text-amber-900'
                    }`}>
                      {shortenFeedback.text}
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 items-end">
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-bold text-stone-600 mb-1">أو تعديل الرابط القصير يدوياً:</label>
                      <input
                        type="url"
                        dir="ltr"
                        value={settingsForm.shortStoreUrl ?? shortStoreUrl}
                        onChange={(e) => setSettingsForm({ ...settingsForm, shortStoreUrl: e.target.value })}
                        className="w-full bg-white border border-stone-300 rounded-xl px-3 py-1.5 font-mono text-stone-900"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        void persistSettings(
                          { ...settingsForm, shortStoreUrl: getShortStoreUrl(settingsForm.shortStoreUrl) },
                          'تم حفظ الرابط القصير بنجاح!'
                        );
                      }}
                      className="px-4 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold flex items-center justify-center gap-1.5 cursor-pointer h-[32px]"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>حفظ الرابط</span>
                    </button>
                  </div>

                  {/* Direct Cloud URL + CNAME Info */}
                  <div className="p-3 rounded-xl bg-white border border-stone-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px]">
                    <div className="min-w-0">
                      <span className="font-bold text-stone-700 block">الرابط السحابي المباشر وهدف CNAME للدومين ({settingsForm.customDomain || 'casefileom.com'}):</span>
                      <span dir="ltr" className="font-mono text-stone-500 truncate block select-all">{CLOUD_HOST_ORIGIN}</span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(CLOUD_HOST_ORIGIN);
                          setCopiedKishkLink(true);
                          setTimeout(() => setCopiedKishkLink(false), 2500);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-800 font-bold cursor-pointer"
                      >
                        {copiedKishkLink ? 'نُسخ الرابط ✓' : 'نسخ المباشر'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText('ais-pre-nnytjrurahey77eokcbqn4-208376106644.europe-west1.run.app');
                          setCopiedCname(true);
                          setTimeout(() => setCopiedCname(false), 2500);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-800 font-bold cursor-pointer"
                      >
                        {copiedCname ? 'نُسخ CNAME ✓' : 'نسخ CNAME'}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Instagram Bio Link Card Settings */}
                <div className="p-4 rounded-xl bg-stone-50 border border-stone-200 space-y-3 text-xs">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Instagram className="w-4 h-4 text-pink-600" />
                      <span className="font-black text-stone-900">إعدادات بطاقة رابط الإنستقرام في المتجر (Bio Link)</span>
                    </div>
                    <label className="flex items-center gap-2 cursor-pointer bg-white px-3 py-1.5 rounded-lg border border-stone-200 font-bold text-stone-800 shrink-0 self-start sm:self-auto">
                      <input
                        type="checkbox"
                        checked={settingsForm.sections?.showBio !== false}
                        onChange={(e) => {
                          const updated: StoreSettings = {
                            ...settingsForm,
                            sections: { ...settingsForm.sections, showBio: e.target.checked }
                          };
                          setSettingsForm(updated);
                          void persistSettings(updated, 'تم تحديث ظهور شريط الإنستقرام في المتجر!');
                        }}
                        className="w-4 h-4 accent-red-800"
                      />
                      <span>{settingsForm.sections?.showBio !== false ? 'ظاهر بالمتجر' : 'مخفي'}</span>
                    </label>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-stone-700 mb-1">حساب الإنستقرام</label>
                      <input
                        type="text"
                        dir="ltr"
                        value={settingsForm.instagramHandle || '@casefile.om'}
                        onChange={(e) => setSettingsForm({ ...settingsForm, instagramHandle: e.target.value })}
                        className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2 font-mono text-stone-900"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-stone-700 mb-1">نص زر الطلب بالبايو</label>
                      <input
                        type="text"
                        value={settingsForm.instagramButtonText || '🔍 اطلب قضيتك الآن وتحدى أصحابك'}
                        onChange={(e) => setSettingsForm({ ...settingsForm, instagramButtonText: e.target.value })}
                        className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2 font-bold text-stone-900"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block font-bold text-stone-700 mb-1">الوصف التسويقي في البايو</label>
                      <input
                        type="text"
                        value={settingsForm.instagramBioDesc}
                        onChange={(e) => setSettingsForm({ ...settingsForm, instagramBioDesc: e.target.value })}
                        className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2 text-stone-900"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* 2. تفاصيل النشاط التجاري */}
            <div className="p-6 rounded-2xl bg-white border border-stone-200 space-y-5 shadow-xs">
              <div className="flex items-center gap-2.5 border-b border-stone-100 pb-3">
                <div className="w-9 h-9 rounded-xl bg-red-50 text-red-800 flex items-center justify-center shrink-0">
                  <Building2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-black text-base text-stone-900">2. تفاصيل النشاط التجاري</h3>
                  <p className="text-[11px] text-stone-500">نوع النشاط التجاري، الاسم التجاري، رقم السجل الضريبي، والسجل التجاري</p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block font-bold text-stone-700 mb-1">نوع النشاط التجاري</label>
                  <select
                    value={settingsForm.businessType || 'مؤسسة فردية / تجارة إلكترونية'}
                    onChange={(e) => setSettingsForm({ ...settingsForm, businessType: e.target.value })}
                    className="w-full bg-white border border-stone-300 rounded-xl px-3.5 py-2.5 font-bold text-stone-900 focus:outline-none focus:border-red-800"
                  >
                    <option value="مؤسسة فردية / تجارة إلكترونية">مؤسسة فردية / تجارة إلكترونية</option>
                    <option value="شركة ذات مسؤولية محدودة (ش.م.م)">شركة ذات مسؤولية محدودة (ش.م.م)</option>
                    <option value="عمل حر / أسر منتجة (تصريح تجاري)">عمل حر / أسر منتجة (تصريح تجاري)</option>
                    <option value="متجر ألعاب وترفيه ثقافي">متجر ألعاب وترفيه ثقافي</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-stone-700 mb-1">الاسم التجاري الرسمي</label>
                  <input
                    type="text"
                    value={settingsForm.tradeName || settingsForm.storeName}
                    onChange={(e) => setSettingsForm({ ...settingsForm, tradeName: e.target.value })}
                    className="w-full bg-white border border-stone-300 rounded-xl px-3.5 py-2.5 font-bold text-stone-900 focus:outline-none focus:border-red-800"
                    placeholder="مؤسسة ملف قضية للتجارة الإلكترونية"
                  />
                </div>

                <div>
                  <label className="block font-bold text-stone-700 mb-1">رقم السجل الضريبي (VAT ID)</label>
                  <input
                    type="text"
                    dir="ltr"
                    value={settingsForm.vatNumber}
                    onChange={(e) => setSettingsForm({ ...settingsForm, vatNumber: e.target.value })}
                    className="w-full bg-white border border-stone-300 rounded-xl px-3.5 py-2.5 font-mono font-bold text-stone-900 focus:outline-none focus:border-red-800"
                    placeholder="OM1100099887"
                  />
                </div>

                <div>
                  <label className="block font-bold text-stone-700 mb-1">رقم السجل التجاري (CR)</label>
                  <input
                    type="text"
                    dir="ltr"
                    value={settingsForm.commercialRegister || ''}
                    onChange={(e) => setSettingsForm({ ...settingsForm, commercialRegister: e.target.value })}
                    className="w-full bg-white border border-stone-300 rounded-xl px-3.5 py-2.5 font-mono font-bold text-stone-900 focus:outline-none focus:border-red-800"
                    placeholder="1489201"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-bold text-stone-700 mb-1">رقم بطاقة ريادة الأعمال (اختياري)</label>
                  <input
                    type="text"
                    dir="ltr"
                    value={settingsForm.riyadaNumber || ''}
                    onChange={(e) => setSettingsForm({ ...settingsForm, riyadaNumber: e.target.value })}
                    className="w-full bg-white border border-stone-300 rounded-xl px-3.5 py-2.5 font-mono font-bold text-stone-900 focus:outline-none focus:border-red-800"
                    placeholder="RIYADA-2025-8841"
                  />
                </div>
              </div>
            </div>

            {/* 3. العنوان التجاري */}
            <div className="p-6 rounded-2xl bg-white border border-stone-200 space-y-5 shadow-xs">
              <div className="flex items-center gap-2.5 border-b border-stone-100 pb-3">
                <div className="w-9 h-9 rounded-xl bg-red-50 text-red-800 flex items-center justify-center shrink-0">
                  <MapPin className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-black text-base text-stone-900">3. العنوان التجاري</h3>
                  <p className="text-[11px] text-stone-500">الدولة، المنطقة / المحافظة، المدينة، والعنوان التفصيلي الظاهر في الفواتير والتذييل</p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                <div>
                  <label className="block font-bold text-stone-700 mb-1">الدولة *</label>
                  <input
                    type="text"
                    value={settingsForm.country || 'سلطنة عُمان'}
                    onChange={(e) => setSettingsForm({ ...settingsForm, country: e.target.value })}
                    className="w-full bg-white border border-stone-300 rounded-xl px-3.5 py-2.5 font-bold text-stone-900 focus:outline-none focus:border-red-800"
                    placeholder="سلطنة عُمان"
                  />
                </div>

                <div>
                  <label className="block font-bold text-stone-700 mb-1">المنطقة / المحافظة *</label>
                  <input
                    type="text"
                    value={settingsForm.businessRegion || 'محافظة مسقط'}
                    onChange={(e) => setSettingsForm({ ...settingsForm, businessRegion: e.target.value })}
                    className="w-full bg-white border border-stone-300 rounded-xl px-3.5 py-2.5 font-bold text-stone-900 focus:outline-none focus:border-red-800"
                    placeholder="محافظة مسقط"
                  />
                </div>

                <div>
                  <label className="block font-bold text-stone-700 mb-1">المدينة *</label>
                  <input
                    type="text"
                    value={settingsForm.city || 'مسقط'}
                    onChange={(e) => setSettingsForm({ ...settingsForm, city: e.target.value })}
                    className="w-full bg-white border border-stone-300 rounded-xl px-3.5 py-2.5 font-bold text-stone-900 focus:outline-none focus:border-red-800"
                    placeholder="مسقط"
                  />
                </div>

                <div className="sm:col-span-3">
                  <label className="block font-bold text-stone-700 mb-1">العنوان التفصيلي للنشاط التجاري</label>
                  <input
                    type="text"
                    value={settingsForm.supportAddress}
                    onChange={(e) => setSettingsForm({ ...settingsForm, supportAddress: e.target.value })}
                    className="w-full bg-white border border-stone-300 rounded-xl px-3.5 py-2.5 text-stone-900 focus:outline-none focus:border-red-800"
                    placeholder="الموج مسقط، سلطنة عُمان"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                disabled={isSavingSettings}
                onClick={() => {
                  void persistSettings(settingsForm, 'تم حفظ كافة إعدادات المتجر والنشاط والعنوان بنجاح!').then((ok) => {
                    if (ok) setPreviewRefreshTick((t) => t + 1);
                  });
                }}
                className="px-6 py-3 rounded-xl bg-red-800 hover:bg-red-900 disabled:opacity-60 text-white font-black text-xs shadow-md transition-all cursor-pointer flex items-center gap-2"
              >
                <Check className="w-4 h-4" />
                <span>{isSavingSettings ? 'جاري الحفظ...' : 'حفظ كافة إعدادات المتجر'}</span>
              </button>
            </div>
          </div>
        )}


        {/* TAB 6: SETTINGS & MAINTENANCE HUB (4 NON-DUPLICATE SUB-TABS) */}
        {activeTab === 'settings' && (
          <div className="space-y-6 max-w-4xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-black text-stone-900">الإعدادات والصيانة</h2>
                <p className="text-xs text-stone-600 mt-1">
                  خيارات الهدايا، إشعارات الواتس والتنبيهات الصوتية، وضع الصيانة والحساب، والنسخ الاحتياطي
                </p>
              </div>
              <button
                type="button"
                disabled={isSavingSettings}
                onClick={() => {
                  void persistSettings(settingsForm, 'تم حفظ الإعدادات بنجاح!');
                }}
                className="px-5 py-2.5 rounded-xl bg-red-800 hover:bg-red-900 disabled:opacity-60 text-white font-black text-xs flex items-center gap-1.5 shadow-sm cursor-pointer self-start sm:self-auto"
              >
                <Check className="w-4 h-4" />
                <span>{isSavingSettings ? 'جاري الحفظ...' : 'حفظ الإعدادات فوراً'}</span>
              </button>
            </div>

            {/* 4-Section Settings Navigation (Zero Duplicates) */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 bg-white p-2 rounded-2xl border border-stone-200 shadow-xs">
              {[
                { id: 'gifts' as const, label: 'خيارات الهدايا', icon: Gift },
                { id: 'whatsapp_invoices' as const, label: 'إشعارات الواتس والفاتورة', icon: MessageCircle },
                { id: 'maintenance' as const, label: 'وضع الصيانة والحساب', icon: Power },
                { id: 'backup' as const, label: 'النسخ الاحتياطي', icon: Download }
              ].map((sub) => {
                const IconComp = sub.icon;
                const active = settingsSubTab === sub.id;
                return (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => setSettingsSubTab(sub.id)}
                    className={`flex items-center gap-2 px-3 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                      active
                        ? 'bg-red-800 text-white shadow-xs'
                        : 'bg-stone-50 text-stone-700 hover:bg-stone-100'
                    }`}
                  >
                    <IconComp className="w-4 h-4 shrink-0" />
                    <span className="truncate">{sub.label}</span>
                  </button>
                );
              })}
            </div>

            {settingsSavedNotice && (
              <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2">
                <Check className="w-4 h-4 text-emerald-600" />
                <span>تم حفظ وتحديث الإعدادات بنجاح وتطبيقها فوراً على المتجر!</span>
              </div>
            )}

            {/* 1. MAINTENANCE & ACCOUNT SECURITY */}
            {settingsSubTab === 'maintenance' && (
              <div className="p-6 rounded-2xl bg-white border border-stone-200 space-y-5 shadow-xs">
                <h3 className="font-black text-sm text-stone-900 border-b border-stone-100 pb-3 flex items-center gap-2">
                  <Power className="w-4 h-4 text-red-800" />
                  <span>وضع الصيانة وإعدادات أمان حساب التاجر</span>
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div>
                    <label className="block font-bold text-stone-700 mb-1">اسم صاحب المتجر / الحساب</label>
                    <input
                      type="text"
                      value={settingsForm.ownerName}
                      onChange={(e) => setSettingsForm({ ...settingsForm, ownerName: e.target.value })}
                      className="w-full bg-stone-50 border border-stone-300 rounded-xl px-3.5 py-2 text-xs text-stone-900 font-bold"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-stone-700 mb-1">حساب الإدارة الموثق (Google Auth)</label>
                    <div className="w-full bg-emerald-50 border border-emerald-200 rounded-xl px-3.5 py-2 text-xs font-mono font-bold text-emerald-900 flex items-center justify-between">
                      <span dir="ltr">{merchantEmail || 'sara98salim@gmail.com'}</span>
                      <span className="text-[10px] bg-emerald-600 text-white px-2 py-0.5 rounded-full">موثق ✓</span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <label className="flex items-center justify-between p-4 rounded-xl bg-stone-50 border border-stone-200 cursor-pointer">
                    <div>
                      <span className="font-bold text-stone-900 block">إشعارات البريد الإلكتروني للطلبات</span>
                      <span className="text-[11px] text-stone-500">تفعيل تنبيهات البريد عند كل طلب جديد</span>
                    </div>
                    <input
                      type="checkbox"
                      checked={settingsForm.emailOrderAlerts !== false}
                      onChange={(e) => setSettingsForm({ ...settingsForm, emailOrderAlerts: e.target.checked })}
                      className="w-5 h-5 accent-red-800"
                    />
                  </label>

                  <div className="p-4 rounded-xl bg-stone-50 border border-stone-200 space-y-1.5">
                    <label className="block font-bold text-stone-900">رمز المرور لفتح المتجر أثناء الصيانة (PIN)</label>
                    <input
                      type="text"
                      value={settingsForm.maintenancePin || '1234'}
                      onChange={(e) => setSettingsForm({ ...settingsForm, maintenancePin: e.target.value })}
                      className="w-full bg-white border border-stone-300 rounded-lg px-3 py-1.5 text-xs font-mono font-bold text-stone-900"
                      dir="ltr"
                    />
                  </div>
                </div>

                {/* Maintenance Mode */}
                <div className="pt-4 border-t border-stone-200 space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-xs font-black text-amber-900 flex items-center gap-1.5">
                        <Power className="w-4 h-4 text-amber-600" />
                        <span>وضع الصيانة وإغلاق المتجر مؤقتاً</span>
                      </h4>
                      <p className="text-[11px] text-stone-500 mt-0.5">
                        عند تفعيل وضع الصيانة، تظهر شاشة إغلاق للزوار مع إمكانية الدخول برمز المرور ({settingsForm.maintenancePin || '1234'})
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSettingsForm({ ...settingsForm, maintenanceMode: !settingsForm.maintenanceMode })}
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer ${
                        settingsForm.maintenanceMode ? 'bg-amber-600' : 'bg-stone-300'
                      }`}
                    >
                      <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                        settingsForm.maintenanceMode ? 'translate-x-1' : 'translate-x-6'
                      }`} />
                    </button>
                  </div>

                  {settingsForm.maintenanceMode && (
                    <textarea
                      rows={2}
                      value={settingsForm.maintenanceMessage || ''}
                      onChange={(e) => setSettingsForm({ ...settingsForm, maintenanceMessage: e.target.value })}
                      className="w-full bg-amber-50 border border-amber-300 rounded-xl p-3 text-xs text-stone-900"
                      placeholder="متجر ملف قضية في وضع الصيانة والتحديث لإضافة قضايا جديدة..."
                    />
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    void persistSettings(settingsForm, 'تم حفظ إعدادات الحساب والأمان بنجاح!');
                  }}
                  className="w-full py-3 rounded-xl bg-red-800 hover:bg-red-900 text-white font-black text-xs cursor-pointer"
                >
                  حفظ إعدادات الحساب والأمان
                </button>
              </div>
            )}


            {/* 6. GIFT OPTIONS */}
            {settingsSubTab === 'gifts' && (
              <div className="p-6 rounded-2xl bg-white border border-stone-200 space-y-5 shadow-xs">
                <h3 className="font-black text-sm text-stone-900 border-b border-stone-100 pb-3 flex items-center gap-2">
                  <Gift className="w-4 h-4 text-red-800" />
                  <span>خيارات الهدايا والتغليف الفاخر</span>
                </h3>

                <label className="flex items-center justify-between p-4 rounded-xl bg-red-50/70 border border-red-200 cursor-pointer text-xs">
                  <div>
                    <span className="font-black text-red-950 block">تفعيل خيار "إرسال الطلب كهدية" عند الدفع</span>
                    <span className="text-[11px] text-red-800">يتيح للعملاء إضافة اسم المستلم، بطاقة تهنئة، أو طلب تغليف هدايا</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={settingsForm.enableGiftOptions !== false}
                    onChange={(e) => setSettingsForm({ ...settingsForm, enableGiftOptions: e.target.checked })}
                    className="w-5 h-5 accent-red-800"
                  />
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div>
                    <label className="block font-bold text-stone-700 mb-1">عنوان قسم الهدايا في صفحة الطلب</label>
                    <input
                      type="text"
                      value={settingsForm.giftSectionLabel || 'إرسال الطلب كهدية مع تغليف فاخر 🎁'}
                      onChange={(e) => setSettingsForm({ ...settingsForm, giftSectionLabel: e.target.value })}
                      className="w-full bg-stone-50 border border-stone-300 rounded-xl px-3.5 py-2 text-xs text-stone-900"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-stone-700 mb-1">رسوم التغليف بالشمع والعلبة الفاخرة (ر.ع)</label>
                    <input
                      type="number"
                      step="0.25"
                      min="0"
                      value={settingsForm.giftWrapFee ?? 1.5}
                      onChange={(e) => setSettingsForm({ ...settingsForm, giftWrapFee: Number(e.target.value) })}
                      className="w-full bg-stone-50 border border-stone-300 rounded-xl px-3.5 py-2 font-mono font-bold text-stone-900"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <label className="flex items-center justify-between p-3.5 rounded-xl bg-stone-50 border border-stone-200 cursor-pointer">
                    <span className="font-bold text-stone-900">تفعيل إضافة تغليف الهدايا برسوم</span>
                    <input
                      type="checkbox"
                      checked={settingsForm.giftWrapEnabled !== false}
                      onChange={(e) => setSettingsForm({ ...settingsForm, giftWrapEnabled: e.target.checked })}
                      className="w-4 h-4 accent-red-800"
                    />
                  </label>
                  <label className="flex items-center justify-between p-3.5 rounded-xl bg-stone-50 border border-stone-200 cursor-pointer">
                    <span className="font-bold text-stone-900">السماح للعميل بكتابة رسالة إهداء خاصة</span>
                    <input
                      type="checkbox"
                      checked={settingsForm.giftMessageEnabled !== false}
                      onChange={(e) => setSettingsForm({ ...settingsForm, giftMessageEnabled: e.target.checked })}
                      className="w-4 h-4 accent-red-800"
                    />
                  </label>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    void persistSettings(settingsForm, 'تم حفظ خيارات الهدايا بنجاح!');
                  }}
                  className="w-full py-3 rounded-xl bg-red-800 hover:bg-red-900 text-white font-black text-xs cursor-pointer"
                >
                  حفظ خيارات الهدايا
                </button>
              </div>
            )}


            {/* 8. WHATSAPP & TELEGRAM ORDER NOTIFICATIONS */}
            {settingsSubTab === 'whatsapp_invoices' && (
              <div className="space-y-6">
                <div className="p-6 rounded-2xl bg-white border border-sky-200 space-y-4 shadow-xs">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-100 pb-3">
                    <div className="flex items-center gap-2">
                      <div className="w-9 h-9 rounded-xl bg-sky-50 border border-sky-200 flex items-center justify-center text-sky-600 shrink-0">
                        <Send className="w-4 h-4" />
                      </div>
                      <div>
                        <h3 className="font-black text-sm text-stone-900">إشعارات تلغرام الفورية عند كل طلب جديد</h3>
                        <p className="text-[11px] text-stone-500">يوصلك تنبيه فوري على تطبيق تلغرام بتفاصيل الزبون والمنتجات والمبلغ فور إتمام الشراء</p>
                      </div>
                    </div>
                    <span
                      className={`px-3 py-1 rounded-full text-[11px] font-bold shrink-0 self-start sm:self-center ${
                        telegramStatus.loading
                          ? 'bg-stone-100 text-stone-600'
                          : telegramStatus.configured
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-amber-50 text-amber-800 border border-amber-200'
                      }`}
                    >
                      {telegramStatus.loading
                        ? 'جاري الفحص...'
                        : telegramStatus.configured
                        ? `متصل وجاهز ✓ (${telegramStatus.chatCount})`
                        : 'بانتظار الربط في Netlify'}
                    </span>
                  </div>

                  <div className="p-4 rounded-xl bg-stone-50 border border-stone-200 text-xs text-stone-800 space-y-2 leading-relaxed">
                    <div className="font-black text-stone-900">خطوات الربط السريع (مرة واحدة فقط):</div>
                    <p>1. افتحي تطبيق <strong>Telegram</strong> وابحثي عن <span className="font-mono font-bold text-sky-700" dir="ltr">@BotFather</span> ثم أرسلي <span className="font-mono bg-white px-1.5 py-0.5 rounded border border-stone-200" dir="ltr">/newbot</span> واتبعي الخطوات لنسخ رمز البوت (Token).</p>
                    <p>2. ادخلي إلى بوتك الجديد الذي أنشأتيه واضغطي <strong>Start (ابدأ)</strong> حتى يتمكن من مراسلتك.</p>
                    <p>3. ابحثي في تلغرام عن <span className="font-mono font-bold text-sky-700" dir="ltr">@userinfobot</span> واضغطي Start وانسخي رقم <strong>Id</strong> الخاص بك.</p>
                    <p>
                      4. في لوحة <strong>Netlify</strong> ادخلي إلى مشروعك (<span className="font-mono text-[11px]" dir="ltr">casefileom</span>) ثم من القائمة اليسرى اختاري{' '}
                      <strong>Project configuration ← Environment variables</strong> (أو <strong>Site configuration</strong>) وأضيفي المتغيرين التاليين ثم أعيدي النشر (Trigger deploy):
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 font-mono text-[11px]" dir="ltr">
                      <div className="px-3 py-2 rounded-lg bg-white border border-stone-200 text-stone-800">
                        <strong>TELEGRAM_BOT_TOKEN</strong> = (التوكن من BotFather)
                      </div>
                      <div className="px-3 py-2 rounded-lg bg-white border border-stone-200 text-stone-800">
                        <strong>TELEGRAM_CHAT_ID</strong> = (رقم Id الخاص بك)
                      </div>
                    </div>
                  </div>

                  {telegramFeedback && (
                    <div
                      className={`p-3 rounded-xl text-xs font-bold border ${
                        telegramFeedback.type === 'success'
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                          : 'bg-red-50 border-red-200 text-red-700'
                      }`}
                    >
                      {telegramFeedback.text}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      disabled={telegramTesting}
                      onClick={handleSendTestTelegram}
                      className="px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:opacity-60 text-white font-bold text-xs flex items-center gap-2 transition-colors cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>{telegramTesting ? 'جاري إرسال التجربة...' : 'إرسال رسالة تجريبية إلى تلغرام'}</span>
                    </button>
                  </div>
                </div>

              <div className="p-6 rounded-2xl bg-white border border-stone-200 space-y-5 shadow-xs">
                <h3 className="font-black text-sm text-stone-900 border-b border-stone-100 pb-3 flex items-center gap-2">
                  <MessageCircle className="w-4 h-4 text-emerald-600" />
                  <span>إشعارات الواتس التلقائية مع رابط الفاتورة</span>
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <label className="flex items-center justify-between p-3.5 rounded-xl bg-stone-50 border border-stone-200 cursor-pointer">
                    <span className="font-bold text-stone-900">تجهيز زر إشعار الواتساب بعد إتمام كل طلب</span>
                    <input
                      type="checkbox"
                      checked={settingsForm.notifications?.autoNotifyWhatsapp !== false}
                      onChange={(e) => setSettingsForm({
                        ...settingsForm,
                        notifications: { ...settingsForm.notifications, autoNotifyWhatsapp: e.target.checked }
                      })}
                      className="w-4 h-4 accent-red-800"
                    />
                  </label>
                  <label className="flex items-center justify-between p-3.5 rounded-xl bg-stone-50 border border-stone-200 cursor-pointer">
                    <span className="font-bold text-stone-900">تفعيل التنبيه الصوتي عند وصول طلب جديد</span>
                    <input
                      type="checkbox"
                      checked={settingsForm.notifications?.soundAlertsEnabled !== false}
                      onChange={(e) => setSettingsForm({
                        ...settingsForm,
                        notifications: { ...settingsForm.notifications, soundAlertsEnabled: e.target.checked }
                      })}
                      className="w-4 h-4 accent-red-800"
                    />
                  </label>
                </div>

                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-950 space-y-1">
                  <span className="font-bold block">المتغير المخصص لإدراج رابط الفاتورة تلقائياً في رسائل الواتساب:</span>
                  <div className="flex flex-wrap gap-2 font-mono text-[11px] pt-1">
                    <span className="px-2 py-0.5 rounded bg-white border border-emerald-400 font-black text-emerald-800">{`{invoice_link}`}</span>
                    <span className="px-2 py-0.5 rounded bg-white border border-stone-200 text-red-800">{`{customer_name}`}</span>
                    <span className="px-2 py-0.5 rounded bg-white border border-stone-200 text-red-800">{`{order_id}`}</span>
                    <span className="px-2 py-0.5 rounded bg-white border border-stone-200 text-red-800">{`{total}`}</span>
                    <span className="px-2 py-0.5 rounded bg-white border border-stone-200 text-red-800">{`{tracking_number}`}</span>
                  </div>
                </div>

                <div className="space-y-3 text-xs">
                  <div>
                    <label className="block font-bold text-stone-800 mb-1">رسالة استلام الطلب مع رابط الفاتورة:</label>
                    <textarea
                      rows={3}
                      value={settingsForm.notifications?.orderReceivedTemplate || ''}
                      onChange={(e) => setSettingsForm({
                        ...settingsForm,
                        notifications: { ...settingsForm.notifications, orderReceivedTemplate: e.target.value }
                      })}
                      className="w-full bg-stone-50 border border-stone-300 rounded-xl p-3 leading-relaxed"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-stone-800 mb-1">رسالة شحن الطلب:</label>
                    <textarea
                      rows={3}
                      value={settingsForm.notifications?.orderShippedTemplate || ''}
                      onChange={(e) => setSettingsForm({
                        ...settingsForm,
                        notifications: { ...settingsForm.notifications, orderShippedTemplate: e.target.value }
                      })}
                      className="w-full bg-stone-50 border border-stone-300 rounded-xl p-3 leading-relaxed"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-stone-800 mb-1">رسالة اكتمال التسليم:</label>
                    <textarea
                      rows={2}
                      value={settingsForm.notifications?.orderDeliveredTemplate || ''}
                      onChange={(e) => setSettingsForm({
                        ...settingsForm,
                        notifications: { ...settingsForm.notifications, orderDeliveredTemplate: e.target.value }
                      })}
                      className="w-full bg-stone-50 border border-stone-300 rounded-xl p-3 leading-relaxed"
                    />
                  </div>

                  {/* Customizable Post-Checkout On-Screen Message */}
                  <div className="p-4 rounded-xl bg-red-50/60 border border-red-200 space-y-3">
                    <div className="font-black text-red-900 text-xs">
                      الرسالة الظاهرة للعميل مباشرة على الشاشة بعد إتمام الطلب:
                    </div>
                    <div>
                      <label className="block font-bold text-stone-800 mb-1">عنوان رسالة التأكيد:</label>
                      <input
                        type="text"
                        value={settingsForm.orderSuccessTitle ?? 'شكراً لطلبك من "ملف قضية"!'}
                        onChange={(e) => setSettingsForm({ ...settingsForm, orderSuccessTitle: e.target.value })}
                        className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2 font-bold text-stone-900"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-stone-800 mb-1">نص الرسالة بعد الطلب:</label>
                      <textarea
                        rows={4}
                        value={
                          settingsForm.orderSuccessMessage ??
                          'تم تأكيد طلبك بنجاح\nيجري الآن تجهيز ملف القضية الخاص بك، وستصلك تفاصيل التسليم خلال دقائق.\nهل أنت مستعد لكشف الحقيقة؟ 🔍'
                        }
                        onChange={(e) => setSettingsForm({ ...settingsForm, orderSuccessMessage: e.target.value })}
                        className="w-full bg-white border border-stone-300 rounded-xl p-3 leading-relaxed text-stone-900"
                      />
                    </div>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-2 text-xs">
                  <span className="font-bold text-emerald-950 block">تجربة إرسال رسالة الواتساب مع رابط الفاتورة:</span>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={testWhatsappNumber}
                      onChange={(e) => setTestWhatsappNumber(e.target.value)}
                      placeholder="968XXXXXXXX"
                      className="flex-1 bg-white border border-emerald-300 rounded-xl px-3 py-1.5 font-mono"
                      dir="ltr"
                    />
                    <a
                      href={`https://wa.me/${testWhatsappNumber.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(
                        (settingsForm.notifications?.orderReceivedTemplate || '')
                          .replace(/\{customer_name\}/g, 'سارة')
                          .replace(/\{order_id\}/g, 'OM-1001')
                          .replace(/\{total\}/g, '18.500')
                          .replace(/\{payment_method\}/g, 'تحويل بنكي')
                          .replace(/\{invoice_link\}/g, buildInvoiceLink('OM-1001'))
                          .replace(/\{tracking_number\}/g, 'TRK-99412')
                          .replace(/\{shipping_company\}/g, 'أسياد إكسبريس')
                      )}`}
                      target="_blank"
                      rel="noreferrer"
                      className="px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold flex items-center gap-1.5"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>إرسال تجريبي</span>
                    </a>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      playOrderChime();
                      setSimulatedAlert('🔔 تم تشغيل نغمة تنبيه الطلبات الجديدة!');
                      setTimeout(() => setSimulatedAlert(null), 3000);
                    }}
                    className="sm:w-56 py-3 px-4 rounded-xl bg-stone-900 hover:bg-black text-white font-bold text-xs flex items-center justify-center gap-2 cursor-pointer shrink-0"
                  >
                    <Volume2 className="w-4 h-4 text-amber-300" />
                    <span>تجربة نغمة الطلبات</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      void persistSettings(settingsForm, 'تم حفظ إشعارات الواتس ورابط الفاتورة!');
                    }}
                    className="flex-1 py-3 rounded-xl bg-red-800 hover:bg-red-900 text-white font-black text-xs cursor-pointer"
                  >
                    حفظ إشعارات الواتس ورابط الفاتورة
                  </button>
                </div>

                {simulatedAlert && (
                  <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-bold">
                    {simulatedAlert}
                  </div>
                )}
              </div>
              </div>
            )}

            {/* BACKUP, EXPORT & RESTORE */}
            {settingsSubTab === 'backup' && (
              <div className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Export Card */}
                  <div className="p-6 rounded-2xl bg-white border border-stone-200 space-y-4 shadow-xs flex flex-col justify-between">
                    <div className="space-y-2">
                      <div className="w-10 h-10 rounded-xl bg-red-50 text-red-800 flex items-center justify-center">
                        <Download className="w-5 h-5" />
                      </div>
                      <h3 className="font-black text-sm text-stone-900">تصدير نسخة احتياطية كاملة</h3>
                      <p className="text-xs text-stone-500">
                        تحميل ملف JSON يحتوي على إعدادات المتجر، الحسابات البنكية، القضايا والأسعار، أكواد الخصم، وكافة الطلبات.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const backupData = {
                          version: '1.0',
                          exportedAt: new Date().toISOString(),
                          settings: settingsForm,
                          products,
                          coupons,
                          orders
                        };
                        const blob = new Blob([JSON.stringify(backupData, null, 2)], { type: 'application/json' });
                        const url = URL.createObjectURL(blob);
                        const a = document.createElement('a');
                        a.href = url;
                        a.download = `malaf-qadiya-backup-${new Date().toISOString().split('T')[0]}.json`;
                        a.click();
                        URL.revokeObjectURL(url);
                      }}
                      className="w-full py-2.5 rounded-xl bg-red-800 hover:bg-red-900 text-white font-black text-xs flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer"
                    >
                      <Download className="w-4 h-4" />
                      <span>تحميل ملف النسخة الاحتياطية (JSON)</span>
                    </button>
                  </div>

                  {/* Import Card */}
                  <div className="p-6 rounded-2xl bg-white border border-stone-200 space-y-4 shadow-xs flex flex-col justify-between">
                    <div className="space-y-2">
                      <div className="w-10 h-10 rounded-xl bg-stone-100 text-stone-800 flex items-center justify-center">
                        <Upload className="w-5 h-5" />
                      </div>
                      <h3 className="font-black text-sm text-stone-900">استيراد نسخة احتياطية سابقة</h3>
                      <p className="text-xs text-stone-500">
                        رفع ملف JSON سبق تصديره لاستعادة جميع إعداداتك وبيانات منتجاتك وحساباتك البنكية فوراً.
                      </p>
                    </div>
                    <label className="w-full py-2.5 rounded-xl border border-stone-300 bg-white hover:bg-stone-50 text-stone-800 font-black text-xs flex items-center justify-center gap-2 shadow-xs transition-all cursor-pointer">
                      <Upload className="w-4 h-4 text-red-800" />
                      <span>اختيار ملف النسخة الاحتياطية</span>
                      <input
                        type="file"
                        accept=".json"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          const reader = new FileReader();
                          reader.onload = (event) => {
                            try {
                              const parsed = JSON.parse(event.target?.result as string);
                              if (onImportData) {
                                void runCloudAction(() => onImportData(parsed), 'تم استيراد وحفظ النسخة الاحتياطية بنجاح!').then((ok) => {
                                  setBackupNotice(
                                    ok
                                      ? { type: 'success', text: 'تم استيراد النسخة الاحتياطية بنجاح!' }
                                      : { type: 'error', text: 'تعذر حفظ النسخة المستوردة في السحابة.' }
                                  );
                                });
                              }
                            } catch {
                              setBackupNotice({ type: 'error', text: 'عذراً، الملف المحدد غير صالح كنسخة احتياطية.' });
                            }
                          };
                          reader.readAsText(file);
                        }}
                      />
                    </label>
                    {backupNotice && (
                      <div className={`p-3 rounded-xl text-xs font-bold ${
                        backupNotice.type === 'success'
                          ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
                          : 'bg-red-50 border border-red-200 text-red-800'
                      }`}>
                        {backupNotice.text}
                      </div>
                    )}
                  </div>
                </div>

                {/* Factory Reset */}
                <div className="p-6 rounded-2xl bg-red-50/50 border border-red-200 space-y-3">
                  <div className="flex items-center gap-3">
                    <RotateCcw className="w-5 h-5 text-red-800" />
                    <h4 className="font-black text-sm text-red-950">إعادة تعيين المتجر إلى الضبط الأولي (ضبط المصنع)</h4>
                  </div>
                  <p className="text-xs text-stone-600">
                    إذا أردت مسح التعديلات التجريبية والعودة إلى الإعدادات الأولية النموذجية لمتجر "ملف قضية".
                  </p>
                  {confirmFactoryReset ? (
                    <div className="flex flex-wrap items-center gap-2 p-3 rounded-xl bg-white border border-red-300">
                      <span className="text-xs font-bold text-red-900">تأكيد استرجاع الإعدادات والمنتجات الافتراضية؟</span>
                      <button
                        type="button"
                        disabled={isMutatingAction}
                        onClick={() => {
                          if (onResetAllData) {
                            void runCloudAction(async () => {
                              await onResetAllData();
                              setConfirmFactoryReset(false);
                              setBackupNotice({ type: 'success', text: 'تمت إعادة ضبط المتجر إلى الإعدادات الأصلية بنجاح.' });
                            }, 'تمت إعادة ضبط المتجر للإعدادات الأصلية.');
                          } else {
                            setConfirmFactoryReset(false);
                          }
                        }}
                        className="px-3.5 py-1.5 rounded-lg bg-red-800 hover:bg-red-900 text-white font-black text-xs cursor-pointer"
                      >
                        نعم، أعد الضبط الآن
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmFactoryReset(false)}
                        className="px-3 py-1.5 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-700 font-bold text-xs cursor-pointer"
                      >
                        إلغاء
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmFactoryReset(true)}
                      className="px-4 py-2 rounded-xl bg-red-800 hover:bg-red-900 text-white font-bold text-xs shadow-xs transition-all cursor-pointer flex items-center gap-2"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>إعادة ضبط المتجر للإعدادات الأصلية</span>
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 7: SHIPPING & DELIVERY IN OMAN */}
        {activeTab === 'shipping' && (
          <div className="space-y-6 max-w-3xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-black text-stone-900">إدارة الشحن والتوصيل في سلطنة عُمان</h2>
                <p className="text-xs text-stone-600 mt-1">تحديد رسوم شركات الشحن المحلية، إضافة طرق شحن مخصصة، وسياسة الشحن المجاني</p>
              </div>
              <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
                {!(settingsForm.customShippingMethods || []).some((m) =>
                  m.name.includes('جيناكم') || m.name.toLowerCase().includes('jeenakom')
                ) && (
                  <button
                    type="button"
                    onClick={() => {
                      const jeenakomMethod: CustomShippingMethod = {
                        id: 'ship-jeenakom',
                        name: 'جيناكم للشحن والتوصيل (Jeenakom)',
                        fee: 2.0,
                        estimatedDays: '1 - 2 يوم عمل',
                        regions: 'مسقط وكافة محافظات السلطنة',
                        freeAboveThreshold: true,
                        isActive: true,
                      };
                      const updated: StoreSettings = {
                        ...settingsForm,
                        customShippingMethods: [
                          ...(settingsForm.customShippingMethods || []),
                          jeenakomMethod,
                        ],
                      };
                      void persistSettings(updated, 'تمت إضافة وتفعيل شركة جيناكم للشحن في المتجر بنجاح!');
                    }}
                    className="px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-black text-xs flex items-center gap-1.5 shadow-sm cursor-pointer"
                  >
                    <Truck className="w-4 h-4" />
                    <span>تفعيل جيناكم للشحن فوراً</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setShowAddShippingForm(!showAddShippingForm)}
                  className="px-4 py-2.5 rounded-xl bg-red-800 hover:bg-red-900 text-white font-black text-xs flex items-center gap-1.5 shadow-sm cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>إضافة طريقة شحن</span>
                </button>
              </div>
            </div>

            {settingsSavedNotice && (
              <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2">
                <Check className="w-4 h-4 text-emerald-600" />
                <span>تم حفظ إعدادات وطرق الشحن بنجاح!</span>
              </div>
            )}

            {/* Add Custom Shipping Method Form */}
            {showAddShippingForm && (
              <div className="p-6 rounded-2xl bg-white border-2 border-red-200 space-y-4 shadow-sm">
                <div className="flex items-center justify-between border-b border-stone-100 pb-3">
                  <h3 className="font-black text-sm text-stone-900 flex items-center gap-2">
                    <Truck className="w-4 h-4 text-red-800" />
                    <span>إضافة طريقة شحن مخصصة جديدة</span>
                  </h3>
                  <button
                    type="button"
                    onClick={() => setShowAddShippingForm(false)}
                    className="text-stone-400 hover:text-stone-700 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="block font-bold text-stone-700 mb-1">اسم طريقة الشحن / الشركة *</label>
                    <input
                      type="text"
                      value={newShipName}
                      onChange={(e) => setNewShipName(e.target.value)}
                      placeholder="مثال: مندوب مسقط السريع / بريد عُمان"
                      className="w-full bg-stone-50 border border-stone-300 rounded-xl px-3 py-2 text-stone-900"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-stone-700 mb-1">رسوم التوصيل (ر.ع) *</label>
                    <input
                      type="number"
                      step="0.1"
                      min="0"
                      value={newShipFee}
                      onChange={(e) => setNewShipFee(Number(e.target.value))}
                      className="w-full bg-stone-50 border border-stone-300 rounded-xl px-3 py-2 font-mono font-bold text-stone-900"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-stone-700 mb-1">مدة التوصيل المتوقعة</label>
                    <input
                      type="text"
                      value={newShipDays}
                      onChange={(e) => setNewShipDays(e.target.value)}
                      placeholder="1 - 3 أيام عمل"
                      className="w-full bg-stone-50 border border-stone-300 rounded-xl px-3 py-2 text-stone-900"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-stone-700 mb-1">المناطق المشمولة</label>
                    <input
                      type="text"
                      value={newShipRegions}
                      onChange={(e) => setNewShipRegions(e.target.value)}
                      placeholder="جميع محافظات السلطنة"
                      className="w-full bg-stone-50 border border-stone-300 rounded-xl px-3 py-2 text-stone-900"
                    />
                  </div>
                </div>

                <label className="flex items-center gap-2 text-xs font-bold text-stone-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newShipFreeThreshold}
                    onChange={(e) => setNewShipFreeThreshold(e.target.checked)}
                    className="w-4 h-4 accent-red-800"
                  />
                  <span>تخضع للشحن المجاني عند تجاوز الحد الأدنى للطلب</span>
                </label>

                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowAddShippingForm(false)}
                    className="px-4 py-2 rounded-xl bg-stone-100 text-stone-700 text-xs font-bold cursor-pointer"
                  >
                    إلغاء
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (!newShipName.trim()) return;
                      const created: CustomShippingMethod = {
                        id: `ship-${Date.now()}`,
                        name: newShipName.trim(),
                        fee: Math.max(0, Number(newShipFee) || 0),
                        estimatedDays: newShipDays.trim() || '1 - 3 أيام عمل',
                        regions: newShipRegions.trim() || 'جميع محافظات السلطنة',
                        freeAboveThreshold: newShipFreeThreshold,
                        isActive: true
                      };
                      const updated: StoreSettings = {
                        ...settingsForm,
                        customShippingMethods: [...(settingsForm.customShippingMethods || []), created]
                      };
                      void persistSettings(updated, 'تم إضافة وحفظ طريقة الشحن بنجاح!').then((ok) => {
                        if (ok) {
                          setNewShipName('');
                          setNewShipFee(2.5);
                          setShowAddShippingForm(false);
                        }
                      });
                    }}
                    className="px-5 py-2 rounded-xl bg-red-800 hover:bg-red-900 text-white text-xs font-black cursor-pointer"
                  >
                    حفظ وإضافة طريقة الشحن
                  </button>
                </div>
              </div>
            )}

            <div className="p-6 rounded-2xl bg-white border border-stone-200 space-y-6 shadow-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl border border-stone-200 bg-[#faf8f6] space-y-2">
                  <label className="block text-xs font-bold text-stone-900">الحد الأدنى للطلب للحصول على شحن مجاني (ر.ع)</label>
                  <p className="text-[11px] text-stone-500">إذا تجاوز إجمالي الطلب هذا المبلغ، يصبح الشحن 0.000 ر.ع تلقائياً</p>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      step="1"
                      value={settingsForm.freeShippingThreshold}
                      onChange={(e) => setSettingsForm({ ...settingsForm, freeShippingThreshold: Number(e.target.value) })}
                      className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2 text-xs font-mono font-bold text-stone-900"
                    />
                    <span className="text-xs font-bold text-stone-600">ر.ع</span>
                  </div>
                </div>

                <div className="p-4 rounded-xl border border-stone-200 bg-[#faf8f6] space-y-2">
                  <label className="block text-xs font-bold text-stone-900">تكلفة الشحن الافتراضية (ر.ع)</label>
                  <p className="text-[11px] text-stone-500">تُطبق على الطلبات الأقل من الحد الأدنى للشحن المجاني</p>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      step="0.5"
                      value={settingsForm.standardShippingFee}
                      onChange={(e) => setSettingsForm({ ...settingsForm, standardShippingFee: Number(e.target.value) })}
                      className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2 text-xs font-mono font-bold text-stone-900"
                    />
                    <span className="text-xs font-bold text-stone-600">ر.ع</span>
                  </div>
                </div>
              </div>

              {/* Courier Partners in Oman */}
              <div className="space-y-3 pt-2">
                <h4 className="font-black text-xs text-stone-900 uppercase tracking-wider">شركات التوصيل المعتمدة في المتجر</h4>
                
                {/* Asyad Express */}
                <div className="p-4 rounded-xl border border-stone-200 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 rounded-lg bg-red-50 text-red-800 font-black text-xs shrink-0">أسياد</div>
                    <div>
                      <h5 className="font-bold text-xs text-stone-900">أسياد إكسبريس (Asyad Express)</h5>
                      <p className="text-[11px] text-stone-500">توصيل لباب المنزل في مسقط وظفار وكافة الولايات (خلال 24-48 ساعة)</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 self-end sm:self-auto">
                    <input
                      type="number"
                      step="0.1"
                      min="0"
                      value={settingsForm.asyadFee ?? 2}
                      onChange={(e) => setSettingsForm({ ...settingsForm, asyadFee: Number(e.target.value) })}
                      className="w-20 bg-stone-50 border border-stone-300 rounded-lg px-2 py-1 text-xs font-mono font-bold text-center text-stone-900"
                    />
                    <span className="text-xs font-bold text-stone-600">ر.ع</span>
                    <input
                      type="checkbox"
                      checked={settingsForm.enableAsyad !== false}
                      onChange={(e) => setSettingsForm({ ...settingsForm, enableAsyad: e.target.checked })}
                      className="w-4 h-4 accent-red-800 rounded cursor-pointer"
                    />
                  </div>
                </div>

                {/* Dalilee */}
                <div className="p-4 rounded-xl border border-stone-200 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 rounded-lg bg-red-50 text-red-800 font-black text-xs shrink-0">دليلي</div>
                    <div>
                      <h5 className="font-bold text-xs text-stone-900">شركة دليلي للتوصيل السريع (Dalilee)</h5>
                      <p className="text-[11px] text-stone-500">تغطية شاملة لمحافظات الباطنة والداخلية والشرقية</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 self-end sm:self-auto">
                    <input
                      type="number"
                      step="0.1"
                      min="0"
                      value={settingsForm.dalileeFee ?? 2.5}
                      onChange={(e) => setSettingsForm({ ...settingsForm, dalileeFee: Number(e.target.value) })}
                      className="w-20 bg-stone-50 border border-stone-300 rounded-lg px-2 py-1 text-xs font-mono font-bold text-center text-stone-900"
                    />
                    <span className="text-xs font-bold text-stone-600">ر.ع</span>
                    <input
                      type="checkbox"
                      checked={settingsForm.enableDalilee !== false}
                      onChange={(e) => setSettingsForm({ ...settingsForm, enableDalilee: e.target.checked })}
                      className="w-4 h-4 accent-red-800 rounded cursor-pointer"
                    />
                  </div>
                </div>

                {/* Otolocker */}
                <div className="p-4 rounded-xl border border-stone-200 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 rounded-lg bg-red-50 text-red-800 font-black text-xs shrink-0">خزائن</div>
                    <div>
                      <h5 className="font-bold text-xs text-stone-900">خزائن أوتولوكر الذكية (Otolocker Smart Lockers)</h5>
                      <p className="text-[11px] text-stone-500">استلام مرن 24/7 من أقرب خزانة ذكية برمز سري</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 self-end sm:self-auto">
                    <input
                      type="number"
                      step="0.1"
                      min="0"
                      value={settingsForm.otolockerFee ?? 1.5}
                      onChange={(e) => setSettingsForm({ ...settingsForm, otolockerFee: Number(e.target.value) })}
                      className="w-20 bg-stone-50 border border-stone-300 rounded-lg px-2 py-1 text-xs font-mono font-bold text-center text-stone-900"
                    />
                    <span className="text-xs font-bold text-stone-600">ر.ع</span>
                    <input
                      type="checkbox"
                      checked={settingsForm.enableOtolocker !== false}
                      onChange={(e) => setSettingsForm({ ...settingsForm, enableOtolocker: e.target.checked })}
                      className="w-4 h-4 accent-red-800 rounded cursor-pointer"
                    />
                  </div>
                </div>

                {/* Custom Shipping Methods List */}
                {(settingsForm.customShippingMethods || []).length > 0 && (
                  <div className="pt-3 border-t border-stone-100 space-y-2">
                    <h5 className="text-xs font-black text-stone-800">طرق الشحن المخصصة المضافة ({settingsForm.customShippingMethods?.length})</h5>
                    {(settingsForm.customShippingMethods || []).map((method) => (
                      <div key={method.id} className="p-3.5 rounded-xl border border-stone-200 bg-[#faf8f6] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div>
                          <div className="font-bold text-xs text-stone-900 flex items-center gap-2">
                            <span>{method.name}</span>
                            {method.freeAboveThreshold && (
                              <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold">يدعم الشحن المجاني</span>
                            )}
                          </div>
                          <p className="text-[11px] text-stone-500">{method.regions} · {method.estimatedDays}</p>
                        </div>
                        <div className="flex items-center gap-2.5 self-end sm:self-auto">
                          <span className="text-xs font-mono font-black text-red-800">{Number(method.fee).toFixed(3)} ر.ع</span>
                          <input
                            type="checkbox"
                            checked={method.isActive}
                            onChange={(e) => {
                              const nextList = (settingsForm.customShippingMethods || []).map((m) =>
                                m.id === method.id ? { ...m, isActive: e.target.checked } : m
                              );
                              const updated = { ...settingsForm, customShippingMethods: nextList };
                              void persistSettings(updated, 'تم تحديث حالة طريقة الشحن.');
                            }}
                            className="w-4 h-4 accent-red-800 cursor-pointer"
                            title="تفعيل أو تعطيل طريقة الشحن"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const nextList = (settingsForm.customShippingMethods || []).filter((m) => m.id !== method.id);
                              const updated = { ...settingsForm, customShippingMethods: nextList };
                              void persistSettings(updated, 'تم حذف طريقة الشحن.');
                            }}
                            className="p-1.5 rounded-lg text-stone-400 hover:text-red-700 hover:bg-red-50 cursor-pointer"
                            title="حذف طريقة الشحن"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Country-Specific Shipping Zones: Country + Delivery Fee + Governorates */}
              <div className="pt-5 border-t border-stone-200 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h4 className="font-black text-sm text-stone-900 flex items-center gap-2">
                      <Globe className="w-4 h-4 text-red-800" />
                      <span>التوصيل حسب الدولة والمحافظات (سلطنة عُمان، دول الخليج، وباقي الدول)</span>
                    </h4>
                    <p className="text-[11px] text-stone-500 mt-0.5">
                      حددي لكل دولة اسمها، مبلغ التوصيل بالريال العُماني (مثال: الإمارات 2 ر.ع، السعودية 5 ر.ع)، وقائمة محافظاتها/مناطقها
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowAddCountryZoneForm(!showAddCountryZoneForm)}
                    className="px-4 py-2 rounded-xl bg-stone-900 hover:bg-black text-white font-black text-xs flex items-center gap-1.5 cursor-pointer self-start sm:self-auto shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>إضافة دولة جديدة</span>
                  </button>
                </div>

                {showAddCountryZoneForm && (
                  <div className="p-4 rounded-2xl bg-red-50/50 border-2 border-red-200 space-y-3 text-xs">
                    <div className="flex items-center justify-between border-b border-red-200/70 pb-2">
                      <span className="font-black text-stone-900">إضافة دولة جديدة للتوصيل</span>
                      <button
                        type="button"
                        onClick={() => setShowAddCountryZoneForm(false)}
                        className="text-stone-500 hover:text-stone-900 cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block font-bold text-stone-700 mb-1">اسم الدولة *</label>
                        <input
                          type="text"
                          value={newZoneCountry}
                          onChange={(e) => setNewZoneCountry(e.target.value)}
                          placeholder="مثال: المملكة الأردنية / مصر / بريطانيا"
                          className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2 text-stone-900 font-bold"
                        />
                      </div>
                      <div>
                        <label className="block font-bold text-stone-700 mb-1">مبلغ التوصيل (ر.ع) *</label>
                        <input
                          type="number"
                          step="0.5"
                          min="0"
                          value={newZoneFee}
                          onChange={(e) => setNewZoneFee(Number(e.target.value))}
                          className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2 font-mono font-bold text-stone-900"
                        />
                      </div>
                      <div>
                        <label className="block font-bold text-stone-700 mb-1">مدة التوصيل</label>
                        <input
                          type="text"
                          value={newZoneDays}
                          onChange={(e) => setNewZoneDays(e.target.value)}
                          placeholder="3 - 5 أيام عمل"
                          className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2 text-stone-900"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="sm:col-span-2">
                        <label className="block font-bold text-stone-700 mb-1">المحافظات / المدن (افصل بينها بفاصلة ، ) *</label>
                        <input
                          type="text"
                          value={newZoneGovernorates}
                          onChange={(e) => setNewZoneGovernorates(e.target.value)}
                          placeholder="مثال: عمّان، إربد، الزرقاء، العقبة"
                          className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2 text-stone-900"
                        />
                      </div>
                      <div>
                        <label className="block font-bold text-stone-700 mb-1">شحن مجاني فوق (ر.ع)</label>
                        <input
                          type="number"
                          step="1"
                          min="0"
                          value={newZoneFreeThreshold}
                          onChange={(e) => setNewZoneFreeThreshold(Number(e.target.value))}
                          placeholder="0 = بدون مجاني"
                          className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2 font-mono font-bold text-stone-900"
                        />
                      </div>
                    </div>
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setShowAddCountryZoneForm(false)}
                        className="px-4 py-2 rounded-xl bg-white border border-stone-300 text-stone-700 font-bold cursor-pointer"
                      >
                        إلغاء
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (!newZoneCountry.trim()) return;
                          const baseZones =
                            settingsForm.shippingZones && settingsForm.shippingZones.length > 0
                              ? settingsForm.shippingZones
                              : DEFAULT_SHIPPING_ZONES;
                          const govs = newZoneGovernorates
                            .split(/[،,;\n]+/)
                            .map((g) => g.trim())
                            .filter(Boolean);
                          const createdZone: ShippingCountryZone = {
                            id: `zone-${Date.now()}`,
                            countryName: newZoneCountry.trim(),
                            fee: Math.max(0, Number(newZoneFee) || 0),
                            governorates: govs.length > 0 ? govs : ['العاصمة / المدينة الرئيسية'],
                            estimatedDays: newZoneDays.trim() || '3 - 6 أيام عمل',
                            carrierName: newZoneCarrier.trim() || 'الشحن السريع',
                            freeShippingThreshold: Math.max(0, Number(newZoneFreeThreshold) || 0),
                            isActive: true,
                          };
                          const updated: StoreSettings = {
                            ...settingsForm,
                            shippingZones: [...baseZones, createdZone],
                          };
                          void persistSettings(updated, `تم إضافة وحفظ منطقة التوصيل (${createdZone.countryName})!`).then((ok) => {
                            if (ok) {
                              setNewZoneCountry('');
                              setNewZoneFee(3.0);
                              setNewZoneGovernorates('');
                              setNewZoneFreeThreshold(0);
                              setShowAddCountryZoneForm(false);
                            }
                          });
                        }}
                        className="px-5 py-2 rounded-xl bg-red-800 hover:bg-red-900 text-white font-black cursor-pointer"
                      >
                        حفظ وإضافة الدولة
                      </button>
                    </div>
                  </div>
                )}

                <div className="space-y-3">
                  {(settingsForm.shippingZones && settingsForm.shippingZones.length > 0
                    ? settingsForm.shippingZones
                    : DEFAULT_SHIPPING_ZONES
                  ).map((zone) => {
                    const updateZone = (patch: Partial<ShippingCountryZone>) => {
                      const currentZones =
                        settingsForm.shippingZones && settingsForm.shippingZones.length > 0
                          ? settingsForm.shippingZones
                          : DEFAULT_SHIPPING_ZONES;
                      const nextZones = currentZones.map((z) =>
                        z.id === zone.id ? { ...z, ...patch } : z
                      );
                      setSettingsForm({ ...settingsForm, shippingZones: nextZones });
                    };
                    const removeZone = () => {
                      const currentZones =
                        settingsForm.shippingZones && settingsForm.shippingZones.length > 0
                          ? settingsForm.shippingZones
                          : DEFAULT_SHIPPING_ZONES;
                      if (currentZones.length <= 1) return;
                      const nextZones = currentZones.filter((z) => z.id !== zone.id);
                      const updated = { ...settingsForm, shippingZones: nextZones };
                      void persistSettings(updated, `تم حذف منطقة (${zone.countryName}) وحفظ التغييرات.`);
                    };

                    return (
                      <div
                        key={zone.id}
                        className={`p-4 rounded-2xl border space-y-3 transition-colors ${
                          zone.isActive !== false
                            ? 'bg-[#faf8f6] border-stone-200'
                            : 'bg-stone-100/70 border-stone-200 opacity-75'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200/80 pb-2.5">
                          <div className="flex items-center gap-2.5">
                            <input
                              type="checkbox"
                              checked={zone.isActive !== false}
                              onChange={(e) => updateZone({ isActive: e.target.checked })}
                              className="w-4 h-4 accent-red-800 cursor-pointer"
                              title="تفعيل أو إيقاف التوصيل لهذه الدولة"
                            />
                            <span className="font-black text-xs sm:text-sm text-stone-900">
                              {zone.countryName}
                            </span>
                            <span className="px-2.5 py-0.5 rounded-full bg-red-800 text-white text-[10px] font-black tabular-nums">
                              {Number(zone.fee || 0) === 0
                                ? 'توصيل مجاني'
                                : `${Number(zone.fee || 0).toFixed(3)} ر.ع`}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={removeZone}
                            className="p-1.5 rounded-lg text-stone-400 hover:text-red-700 hover:bg-red-50 cursor-pointer"
                            title="حذف الدولة"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
                          <div>
                            <label className="block font-bold text-stone-700 mb-1">الدولة</label>
                            <input
                              type="text"
                              value={zone.countryName}
                              onChange={(e) => updateZone({ countryName: e.target.value })}
                              className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2 text-stone-900 font-bold"
                            />
                          </div>
                          <div>
                            <label className="block font-bold text-stone-700 mb-1">مبلغ التوصيل (ر.ع)</label>
                            <input
                              type="number"
                              step="0.5"
                              min="0"
                              value={zone.fee}
                              onChange={(e) => updateZone({ fee: Math.max(0, Number(e.target.value) || 0) })}
                              className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2 font-mono font-black text-red-900"
                            />
                          </div>
                          <div>
                            <label className="block font-bold text-stone-700 mb-1">مدة التوصيل</label>
                            <input
                              type="text"
                              value={zone.estimatedDays || ''}
                              onChange={(e) => updateZone({ estimatedDays: e.target.value })}
                              placeholder="2 - 4 أيام عمل"
                              className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2 text-stone-900"
                            />
                          </div>
                          <div>
                            <label className="block font-bold text-stone-700 mb-1">شحن مجاني فوق (ر.ع)</label>
                            <input
                              type="number"
                              step="1"
                              min="0"
                              value={zone.freeShippingThreshold ?? 0}
                              onChange={(e) =>
                                updateZone({ freeShippingThreshold: Math.max(0, Number(e.target.value) || 0) })
                              }
                              className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2 font-mono font-bold text-stone-900"
                            />
                          </div>
                        </div>

                        <div className="text-xs space-y-1.5">
                          <label className="block font-bold text-stone-700">
                            محافظات / مناطق {zone.countryName} (افصل بين كل محافظة بفاصلة «،»):
                          </label>
                          <textarea
                            rows={2}
                            value={(zone.governorates || []).join('، ')}
                            onChange={(e) => {
                              const parsed = e.target.value
                                .split(/[،,;\n]+/)
                                .map((s) => s.trim())
                                .filter(Boolean);
                              updateZone({ governorates: parsed });
                            }}
                            placeholder="أكتب المحافظات مفصولة بفاصلة مثال: مسقط، صلالة، صحار، نزوى"
                            className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2 text-stone-900 leading-relaxed"
                          />
                          <div className="flex flex-wrap gap-1 pt-0.5">
                            {(zone.governorates || []).map((gov, gi) => (
                              <span
                                key={`${zone.id}-gov-${gi}`}
                                className="px-2 py-0.5 rounded-md bg-white border border-stone-200 text-[10px] font-bold text-stone-700"
                              >
                                {gov}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={() => {
                    const zonesToSave =
                      settingsForm.shippingZones && settingsForm.shippingZones.length > 0
                        ? settingsForm.shippingZones
                        : DEFAULT_SHIPPING_ZONES;
                    const updated = { ...settingsForm, shippingZones: zonesToSave };
                    void persistSettings(updated, 'تم حفظ إعدادات ومناطق الشحن والتوصيل بنجاح!');
                  }}
                  className="px-6 py-2.5 rounded-xl bg-red-800 hover:bg-red-900 text-white font-black text-xs shadow-md transition-all cursor-pointer flex items-center gap-2"
                >
                  <Check className="w-4 h-4" />
                  <span>حفظ إعدادات الشحن والتوصيل</span>
                </button>
              </div>
            </div>
          </div>
        )}


        </div>
      </main>

      {/* MODAL: ADD NEW CASE PRODUCT */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-stone-950/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
          <div className="w-full max-w-2xl bg-white border border-stone-200 rounded-2xl p-6 space-y-5 max-h-[92vh] overflow-y-auto text-stone-900 shadow-2xl">
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <h3 className="font-black text-base text-stone-900">إضافة منتج / قضية جديدة للمتجر</h3>
              <button type="button" onClick={() => setShowAddModal(false)} className="text-stone-400 hover:text-stone-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateProduct} className="space-y-5">
              {formErrorNotice && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs font-bold">
                  {formErrorNotice}
                </div>
              )}

              {/* STEP 1: PRODUCT TYPE FIRST (مادي أو رقمي) */}
              <div className="space-y-2">
                <label className="block text-xs font-black text-stone-900">1. نوع المنتج أولاً *</label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setNewType('physical')}
                    className={`p-3.5 rounded-2xl border-2 text-right transition-all cursor-pointer flex items-center gap-3 ${
                      newType === 'physical'
                        ? 'border-red-800 bg-red-50/70 shadow-xs'
                        : 'border-stone-200 bg-stone-50 hover:border-stone-300'
                    }`}
                  >
                    <div className={`p-2.5 rounded-xl shrink-0 ${newType === 'physical' ? 'bg-red-800 text-white' : 'bg-white text-stone-600'}`}>
                      <Box className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="font-black text-xs text-stone-900">منتج مادي (شحن)</div>
                      <div className="text-[11px] text-stone-500">صندوق أدلة ورقية ومطبوعات</div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setNewType('digital')}
                    className={`p-3.5 rounded-2xl border-2 text-right transition-all cursor-pointer flex items-center gap-3 ${
                      newType === 'digital'
                        ? 'border-red-800 bg-red-50/70 shadow-xs'
                        : 'border-stone-200 bg-stone-50 hover:border-stone-300'
                    }`}
                  >
                    <div className={`p-2.5 rounded-xl shrink-0 ${newType === 'digital' ? 'bg-red-800 text-white' : 'bg-white text-stone-600'}`}>
                      <FileText className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="font-black text-xs text-stone-900">منتج رقمي (PDF / رابط)</div>
                      <div className="text-[11px] text-stone-500">تسليم فوري للملف أو الرابط</div>
                    </div>
                  </button>
                </div>
              </div>

              {/* STEP 2: NAME, SUBTITLE, SKU, BARCODE */}
              <div className="space-y-3 pt-2 border-t border-stone-100">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-stone-700 mb-1">اسم المنتج / القضية *</label>
                    <input
                      type="text"
                      required
                      placeholder="مثال: لغز سرقة مجوهرات قصر الحمراء"
                      value={newTitle}
                      onChange={(e) => setNewTitle(e.target.value)}
                      className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2 text-xs text-stone-900 font-bold focus:border-red-800"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-stone-700 mb-1">العنوان الفرعي (اختياري)</label>
                    <input
                      type="text"
                      placeholder="صندوق أدلة شحن فاخر · إصدار محدود"
                      value={newSubtitle}
                      onChange={(e) => setNewSubtitle(e.target.value)}
                      className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2 text-xs text-stone-900 focus:border-red-800"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-stone-700 mb-1">الرمز (SKU)</label>
                    <input
                      type="text"
                      placeholder="مثال: MQ-2026-01"
                      value={newSku}
                      onChange={(e) => setNewSku(e.target.value)}
                      className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2 text-xs font-mono font-bold text-stone-900"
                      dir="ltr"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-stone-700 mb-1 flex items-center gap-1">
                      <Barcode className="w-3.5 h-3.5 text-stone-500" />
                      <span>الباركود (Barcode)</span>
                    </label>
                    <input
                      type="text"
                      placeholder="6291041500213"
                      value={newBarcode}
                      onChange={(e) => setNewBarcode(e.target.value)}
                      className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2 text-xs font-mono font-bold text-stone-900"
                      dir="ltr"
                    />
                  </div>
                </div>
              </div>

              {/* DIGITAL PRODUCT DELIVERY: FILE OR LINK */}
              {newType === 'digital' && (
                <div className="p-4 rounded-2xl bg-sky-50/70 border border-sky-200 space-y-3">
                  <div className="text-xs font-black text-sky-950 flex items-center gap-1.5">
                    <Link2 className="w-4 h-4 text-sky-700" />
                    <span>بيانات تسليم المنتج الرقمي (الملف أو الرابط المباشر للعميل)</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div className="sm:col-span-2">
                      <label className="block font-bold text-stone-700 mb-1">رابط تحميل الملف (Google Drive / Dropbox / رابط مباشر)</label>
                      <input
                        type="url"
                        value={newDigitalDeliveryUrl}
                        onChange={(e) => setNewDigitalDeliveryUrl(e.target.value)}
                        placeholder="https://drive.google.com/file/d/..."
                        className="w-full bg-white border border-sky-300 rounded-xl px-3 py-2 text-xs font-mono text-stone-900"
                        dir="ltr"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-stone-700 mb-1">اسم الملف الرقمي</label>
                      <input
                        type="text"
                        value={newDigitalFileName}
                        onChange={(e) => setNewDigitalFileName(e.target.value)}
                        placeholder="ملف_القضية_الكامل.pdf"
                        className="w-full bg-white border border-sky-300 rounded-xl px-3 py-2 text-xs text-stone-900"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-stone-700 mb-1">حجم/صيغة الملف</label>
                      <input
                        type="text"
                        value={newDownloadFileSize}
                        onChange={(e) => setNewDownloadFileSize(e.target.value)}
                        placeholder="42 MB PDF + Audio"
                        className="w-full bg-white border border-sky-300 rounded-xl px-3 py-2 text-xs text-stone-900 font-mono"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 3: PRICE & DISCOUNT SCHEDULING */}
              <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex-1">
                    <label className="block text-xs font-bold text-stone-800 mb-1">السعر الأساسي (ر.ع) *</label>
                    <input
                      type="number"
                      step="0.1"
                      min="0"
                      required
                      value={newPrice}
                      onChange={(e) => setNewPrice(Number(e.target.value))}
                      className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2 text-xs text-stone-900 font-mono font-bold"
                    />
                  </div>

                  <label className="flex items-center gap-2 bg-white px-4 py-2.5 rounded-xl border border-stone-200 cursor-pointer text-xs font-black text-stone-900 self-end">
                    <input
                      type="checkbox"
                      checked={newDiscountEnabled}
                      onChange={(e) => setNewDiscountEnabled(e.target.checked)}
                      className="w-4 h-4 accent-red-800"
                    />
                    <span>تفعيل خصم مجدول</span>
                  </label>
                </div>

                {newDiscountEnabled && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2 border-t border-stone-200 text-xs">
                    <div>
                      <label className="block font-bold text-stone-700 mb-1">نوع الخصم</label>
                      <select
                        value={newDiscountType}
                        onChange={(e) => setNewDiscountType(e.target.value as 'percent' | 'fixed')}
                        className="w-full bg-white border border-stone-300 rounded-xl px-2.5 py-2 text-xs font-bold"
                      >
                        <option value="percent">نسبة مئوية (%)</option>
                        <option value="fixed">مبلغ ثابت (ر.ع)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block font-bold text-stone-700 mb-1">قيمة الخصم</label>
                      <input
                        type="number"
                        step="0.1"
                        min="0"
                        value={newDiscountValue}
                        onChange={(e) => setNewDiscountValue(Number(e.target.value))}
                        className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2 text-xs font-mono font-bold"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-stone-700 mb-1 flex items-center gap-1">
                        <Calendar className="w-3 h-3 text-stone-500" />
                        <span>بداية الخصم</span>
                      </label>
                      <input
                        type="date"
                        value={newDiscountStartDate}
                        onChange={(e) => setNewDiscountStartDate(e.target.value)}
                        className="w-full bg-white border border-stone-300 rounded-xl px-2.5 py-2 text-xs font-mono"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-stone-700 mb-1 flex items-center gap-1">
                        <Calendar className="w-3 h-3 text-stone-500" />
                        <span>نهاية الخصم</span>
                      </label>
                      <input
                        type="date"
                        value={newDiscountEndDate}
                        onChange={(e) => setNewDiscountEndDate(e.target.value)}
                        className="w-full bg-white border border-stone-300 rounded-xl px-2.5 py-2 text-xs font-mono"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* STEP 4: QUANTITY & PURCHASE LIMITS + PRODUCT CUSTOMIZATION BADGE */}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
                <div>
                  <label className="block font-bold text-stone-700 mb-1">الكمية بالمخزون</label>
                  <input
                    type="number"
                    min="0"
                    disabled={newType === 'digital'}
                    value={newType === 'digital' ? 999 : newStock}
                    onChange={(e) => setNewStock(Number(e.target.value))}
                    className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2 font-mono font-bold disabled:bg-stone-100"
                  />
                </div>
                <div>
                  <label className="block font-bold text-stone-700 mb-1">أقل كمية للشراء</label>
                  <input
                    type="number"
                    min="1"
                    value={newMinPurchaseQty}
                    onChange={(e) => setNewMinPurchaseQty(Number(e.target.value))}
                    className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2 font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="block font-bold text-stone-700 mb-1">أقصى كمية (0=مفتوح)</label>
                  <input
                    type="number"
                    min="0"
                    value={newMaxPurchaseQty}
                    onChange={(e) => setNewMaxPurchaseQty(Number(e.target.value))}
                    className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2 font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="block font-bold text-stone-700 mb-1">تخصيص المنتج (الشارة)</label>
                  <select
                    value={newProductBadge}
                    onChange={(e) => setNewProductBadge(e.target.value as ProductBadgeType)}
                    className="w-full bg-white border border-stone-300 rounded-xl px-2.5 py-2 font-bold text-stone-900"
                  >
                    <option value="none">بدون شارة</option>
                    <option value="sale">تخفيض</option>
                    <option value="featured">مميز ⭐</option>
                    <option value="bestseller">الأكثر مبيعاً</option>
                    <option value="limited">إصدار محدود</option>
                    <option value="exclusive">حصري</option>
                    <option value="hot">عرض ساخن 🔥</option>
                    <option value="new">جديد ✨</option>
                    <option value="custom">إضافة تخصيص مخصص...</option>
                  </select>
                </div>
              </div>

              {newProductBadge === 'custom' && (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs">
                  <label className="block font-bold text-amber-900 mb-1">اكتب اسم الشارة / التخصيص المخصص</label>
                  <input
                    type="text"
                    maxLength={60}
                    placeholder="مثال: الأكثر اختياراً، طبعة رمضان، هدية مجانية..."
                    value={newCustomBadgeLabel}
                    onChange={(e) => setNewCustomBadgeLabel(e.target.value)}
                    className="w-full bg-white border border-amber-300 rounded-xl px-3 py-2 font-bold text-stone-900"
                  />
                </div>
              )}

              <label className="flex items-center justify-between p-3 rounded-xl bg-stone-50 border border-stone-200 text-xs cursor-pointer">
                <span className="font-bold text-stone-800">إخفاء المنتج مؤقتاً من الموقع</span>
                <input
                  type="checkbox"
                  checked={newIsHidden}
                  onChange={(e) => setNewIsHidden(e.target.checked)}
                  className="w-4 h-4 accent-red-800"
                />
              </label>

              {/* STEP 5: MEDIA GALLERY */}
              <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <span className="text-xs font-black text-stone-900 flex items-center gap-1.5">
                      <Images className="w-4 h-4 text-red-800" />
                      <span>الوسائط والصور ({newGalleryImages.length} صورة)</span>
                    </span>
                    <span className="text-[11px] text-stone-500">يمكنك رفع عدة صور معاً للقضية الواحدة من جهازك أو الجوال</span>
                  </div>
                  <label className="px-3 py-2 rounded-xl bg-red-800 hover:bg-red-900 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer shadow-xs shrink-0">
                    <Upload className="w-3.5 h-3.5" />
                    <span>رفع صور من الجهاز</span>
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      className="hidden"
                      onChange={async (e) => {
                        if (!e.target.files?.length) return;
                        const uploaded = await readMultipleImages(e.target.files);
                        if (uploaded.length > 0) {
                          setNewGalleryImages((prev) => [...prev, ...uploaded]);
                        }
                        e.target.value = '';
                      }}
                    />
                  </label>
                </div>

                {/* Add image by URL */}
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newGalleryUrlInput}
                    onChange={(e) => setNewGalleryUrlInput(e.target.value)}
                    placeholder="أو الصق رابط صورة (URL) وأضفها..."
                    className="flex-1 bg-white border border-stone-300 rounded-xl px-3 py-1.5 text-xs font-mono text-stone-900 focus:border-red-800"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!newGalleryUrlInput.trim()) return;
                      setNewGalleryImages((prev) => [...prev, newGalleryUrlInput.trim()]);
                      setNewGalleryUrlInput('');
                    }}
                    className="px-3 py-1.5 rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-xs font-bold cursor-pointer"
                  >
                    + إضافة صورة
                  </button>
                </div>

                <div>
                  <select
                    value={newImageUrl}
                    onChange={(e) => {
                      const val = e.target.value;
                      setNewImageUrl(val);
                      setNewGalleryImages((prev) => (prev.includes(val) ? prev : [...prev, val]));
                    }}
                    className="w-full bg-white border border-stone-300 rounded-xl px-3 py-1.5 text-[11px] text-stone-700 focus:outline-none focus:border-red-800"
                  >
                    <option value="/src/assets/images/product_case_box_deluxe_1793955872923.jpg">+ أضف من القوالب: صندوق الأدلة الجنائية الفاخر</option>
                    <option value="/src/assets/images/product_museum_heist_1793955872847.jpg">+ أضف من القوالب: مخطط المتحف وشفرات السرقة</option>
                    <option value="/src/assets/images/product_digital_dossier_1793955873276.jpg">+ أضف من القوالب: لوحة تشريح واستجوابات جنائية</option>
                    <option value="/src/assets/images/hero_case_file_desk_1793955870634.jpg">+ أضف من القوالب: طاولة التحقيق الليلية</option>
                  </select>
                </div>

                {newGalleryImages.length > 0 && (
                  <div className="grid grid-cols-4 gap-2 pt-1">
                    {newGalleryImages.map((imgUrl, idx) => (
                      <div key={idx} className="relative rounded-xl overflow-hidden border border-stone-200 aspect-square bg-white shadow-2xs">
                        <img src={imgUrl} alt={`صورة ${idx + 1}`} className="w-full h-full object-cover" />
                        {idx === 0 ? (
                          <span className="absolute top-1 right-1 px-1.5 py-0.5 rounded bg-red-800 text-white text-[9px] font-bold">
                            الغلاف
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setNewGalleryImages((prev) => {
                                const copy = [...prev];
                                const [picked] = copy.splice(idx, 1);
                                return [picked, ...copy];
                              });
                            }}
                            className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded bg-stone-900/80 hover:bg-stone-900 text-white text-[9px] font-bold cursor-pointer"
                          >
                            جعلها الرئيسية
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setNewGalleryImages((prev) => prev.filter((_, i) => i !== idx));
                          }}
                          className="absolute top-1 left-1 w-5 h-5 rounded-full bg-red-700 hover:bg-red-800 text-white flex items-center justify-center cursor-pointer"
                          title="إزالة الصورة"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* STEP 6: SHORT SUMMARY & FULL DETAILS + DIFFICULTY/TIME/PLAYERS */}
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">وصف مختصر *</label>
                  <textarea
                    rows={2}
                    required
                    placeholder="وصف مختصر يظهر للمشتري..."
                    value={newSummary}
                    onChange={(e) => setNewSummary(e.target.value)}
                    className="w-full bg-white border border-stone-300 rounded-xl p-2.5 text-xs text-stone-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">وصف تفصيلي</label>
                  <RichTextEditor
                    value={newCrimeDesc}
                    onChange={setNewCrimeDesc}
                    placeholder="اكتب الوصف التفصيلي مع العناوين والنقاط وتنسيق الخط..."
                  />
                </div>

                {/* How To Play Steps Editor (Add Modal) */}
                <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-black text-stone-900">
                      خطوات "كيف أبدأ التحقيق؟" ({newHowToPlaySteps.length})
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setNewHowToPlaySteps((prev) => [
                          ...prev,
                          { title: 'خطوة تحقيق جديدة', subtitle: 'وصف مختصر للخطوة' }
                        ])
                      }
                      className="px-2.5 py-1 rounded-lg bg-stone-900 text-white text-[11px] font-bold cursor-pointer"
                    >
                      + إضافة خطوة
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {newHowToPlaySteps.map((st, idx) => (
                      <div key={idx} className="p-2.5 rounded-xl bg-white border border-stone-200 space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-black text-red-800">الخطوة {idx + 1}</span>
                          {newHowToPlaySteps.length > 1 && (
                            <button
                              type="button"
                              onClick={() => setNewHowToPlaySteps((prev) => prev.filter((_, i) => i !== idx))}
                              className="text-[10px] text-red-700 font-bold cursor-pointer"
                            >
                              حذف
                            </button>
                          )}
                        </div>
                        <input
                          type="text"
                          value={st.title}
                          onChange={(e) => {
                            const updated = [...newHowToPlaySteps];
                            updated[idx] = { ...updated[idx], title: e.target.value };
                            setNewHowToPlaySteps(updated);
                          }}
                          className="w-full bg-stone-50 border border-stone-300 rounded-lg px-2.5 py-1 text-xs font-bold"
                        />
                        <input
                          type="text"
                          value={st.subtitle}
                          onChange={(e) => {
                            const updated = [...newHowToPlaySteps];
                            updated[idx] = { ...updated[idx], subtitle: e.target.value };
                            setNewHowToPlaySteps(updated);
                          }}
                          className="w-full bg-stone-50 border border-stone-300 rounded-lg px-2.5 py-1 text-[11px] text-stone-600"
                        />
                      </div>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3 text-xs">
                  <div>
                    <label className="block font-semibold text-stone-700 mb-1">درجة الصعوبة</label>
                    <select
                      value={newDifficulty}
                      onChange={(e) => setNewDifficulty(e.target.value as DifficultyLevel)}
                      className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2"
                    >
                      <option value="مبتدئ">مبتدئ</option>
                      <option value="متوسط">متوسط</option>
                      <option value="محترف">محترف</option>
                      <option value="عبقري">عبقري</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-stone-700 mb-1">وقت التحقيق</label>
                    <input
                      type="text"
                      value={newPlaytime}
                      onChange={(e) => setNewPlaytime(e.target.value)}
                      className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-stone-700 mb-1">عدد اللاعبين</label>
                    <input
                      type="text"
                      value={newPlayers}
                      onChange={(e) => setNewPlayers(e.target.value)}
                      className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2"
                    />
                  </div>
                </div>
              </div>

              {/* STEP 6.5: STORE CATEGORIES PICKER */}
              {(settingsForm.categories || []).filter((c) => c.id !== 'all').length > 0 && (
                <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200 space-y-2">
                  <label className="block text-xs font-black text-stone-900">
                    تصنيفات المنتج في المتجر (اختر تصنيفاً أو أكثر)
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {(settingsForm.categories || [])
                      .filter((c) => c.id !== 'all')
                      .map((cat) => {
                        const selected = newCategoryIds.includes(cat.id);
                        return (
                          <button
                            key={`add-cat-${cat.id}`}
                            type="button"
                            onClick={() =>
                              setNewCategoryIds((prev) =>
                                prev.includes(cat.id) ? prev.filter((id) => id !== cat.id) : [...prev, cat.id]
                              )
                            }
                            className={`px-3 py-1.5 rounded-xl text-[11px] font-bold border transition-colors cursor-pointer ${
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

              {/* STEP 7: RELATED PRODUCTS (المنتجات المشابهة) */}
              {products.length > 0 && (
                <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200 space-y-2">
                  <label className="block text-xs font-black text-stone-900">
                    المنتجات المشابهة (اختياري — تظهر أسفل صفحة المنتج)
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {products.map((rel) => {
                      const selected = newRelatedProductIds.includes(rel.id);
                      return (
                        <button
                          key={rel.id}
                          type="button"
                          onClick={() =>
                            setNewRelatedProductIds((prev) =>
                              prev.includes(rel.id) ? prev.filter((id) => id !== rel.id) : [...prev, rel.id]
                            )
                          }
                          className={`px-3 py-1.5 rounded-xl text-[11px] font-bold border transition-colors cursor-pointer ${
                            selected
                              ? 'bg-red-800 text-white border-red-800'
                              : 'bg-white text-stone-700 border-stone-300 hover:border-red-300'
                          }`}
                        >
                          {selected ? '✓ ' : '+ '}
                          {rel.title}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-bold cursor-pointer transition-colors"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-red-800 hover:bg-red-900 text-white font-bold text-xs shadow-md cursor-pointer transition-colors"
                >
                  نشر المنتج / القضية في المتجر فوراً
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: ADD COUPON */}
      {showAddCouponModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-stone-950/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
          <div className="w-full max-w-sm bg-white border border-stone-200 rounded-2xl p-6 space-y-4 text-stone-900 shadow-2xl">
              <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <h3 className="font-black text-base text-stone-900">إنشاء كود خصم جديد</h3>
              <button
                type="button"
                onClick={() => {
                  setCouponFormError(null);
                  setShowAddCouponModal(false);
                }}
                className="text-stone-400 hover:text-stone-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {couponFormError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-300 text-red-900 text-xs font-bold">
                {couponFormError}
              </div>
            )}

            <form onSubmit={handleCreateCoupon} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">رمز الكود (إنجليزي وأرقام فقط) *</label>
                <input
                  type="text"
                  required
                  dir="ltr"
                  placeholder="مثال: SARA25"
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                  className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2 text-xs text-stone-900 focus:outline-none focus:border-red-800 focus:ring-1 focus:ring-red-800 uppercase font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">نسبة الخصم (%) *</label>
                <input
                  type="number"
                  required
                  value={couponPercent}
                  onChange={(e) => setCouponPercent(Number(e.target.value))}
                  className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2 text-xs text-stone-900 focus:outline-none focus:border-red-800 focus:ring-1 focus:ring-red-800 font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">الحد الأدنى لقيمة الطلب (ر.ع)</label>
                <input
                  type="number"
                  value={couponMinPurchase}
                  onChange={(e) => setCouponMinPurchase(Number(e.target.value))}
                  className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2 text-xs text-stone-900 focus:outline-none focus:border-red-800 focus:ring-1 focus:ring-red-800 font-mono"
                />
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setCouponFormError(null);
                    setShowAddCouponModal(false);
                  }}
                  className="px-4 py-2.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-bold cursor-pointer transition-colors"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-red-800 hover:bg-red-900 text-white font-bold text-xs shadow-md cursor-pointer transition-colors"
                >
                  حفظ وتفعيل الكود
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: EDIT CASE PRODUCT */}
      {editingProduct && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-stone-950/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
          <div className="w-full max-w-2xl bg-white border border-stone-200 rounded-2xl p-6 space-y-5 max-h-[92vh] overflow-y-auto text-stone-900 shadow-2xl">
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <div className="flex items-center gap-2">
                <Edit3 className="w-5 h-5 text-red-800" />
                <h3 className="font-black text-base text-stone-900">تعديل بيانات المنتج والوسائط والخصم</h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setEditProductError(null);
                  setEditingProduct(null);
                }}
                className="text-stone-400 hover:text-stone-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {editProductError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-300 text-red-900 text-xs font-bold">
                {editProductError}
              </div>
            )}

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!onUpdateProduct || !editingProduct) return;
                setEditProductError(null);
                const gallery = (editingProduct.galleryImages || []).filter(Boolean);
                const normalizedGallery = gallery.length > 0 ? gallery : [editingProduct.imageUrl];
                try {
                  await onUpdateProduct({
                    ...editingProduct,
                    customBadgeLabel:
                      editingProduct.productBadge === 'custom' && editingProduct.customBadgeLabel?.trim()
                        ? editingProduct.customBadgeLabel.trim()
                        : undefined,
                    isFeatured: editingProduct.productBadge === 'featured',
                    isBestSeller: editingProduct.productBadge === 'bestseller',
                    imageUrl: normalizedGallery[0],
                    galleryImages: normalizedGallery
                  });
                  setEditingProduct(null);
                  setAdminActionFeedback({ type: 'success', text: `تم حفظ تعديلات "${editingProduct.title}" بنجاح!` });
                } catch (err) {
                  setEditProductError(formatReadableFirestoreError(err, 'تعذر حفظ تعديلات المنتج في السحابة.'));
                }
              }}
              className="space-y-5"
            >
              {/* STEP 1: PRODUCT TYPE FIRST (مادي أو رقمي) */}
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setEditingProduct({ ...editingProduct, type: 'physical' })}
                  className={`p-3 rounded-2xl border-2 text-right transition-all cursor-pointer flex items-center gap-3 ${
                    editingProduct.type === 'physical'
                      ? 'border-red-800 bg-red-50/70 shadow-xs'
                      : 'border-stone-200 bg-stone-50 hover:border-stone-300'
                  }`}
                >
                  <div className={`p-2 rounded-xl shrink-0 ${editingProduct.type === 'physical' ? 'bg-red-800 text-white' : 'bg-white text-stone-600'}`}>
                    <Box className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="font-black text-xs text-stone-900">منتج مادي (شحن)</div>
                    <div className="text-[10px] text-stone-500">صندوق أدلة ورقية</div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setEditingProduct({ ...editingProduct, type: 'digital' })}
                  className={`p-3 rounded-2xl border-2 text-right transition-all cursor-pointer flex items-center gap-3 ${
                    editingProduct.type === 'digital'
                      ? 'border-red-800 bg-red-50/70 shadow-xs'
                      : 'border-stone-200 bg-stone-50 hover:border-stone-300'
                  }`}
                >
                  <div className={`p-2 rounded-xl shrink-0 ${editingProduct.type === 'digital' ? 'bg-red-800 text-white' : 'bg-white text-stone-600'}`}>
                    <FileText className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="font-black text-xs text-stone-900">منتج رقمي (PDF / رابط)</div>
                    <div className="text-[10px] text-stone-500">تسليم فوري للملف</div>
                  </div>
                </button>
              </div>

              {/* NAME, SUBTITLE, SKU, BARCODE */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block font-bold text-stone-700 mb-1">اسم وعنوان القضية *</label>
                  <input
                    type="text"
                    required
                    value={editingProduct.title}
                    onChange={(e) => setEditingProduct({ ...editingProduct, title: e.target.value })}
                    className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2 text-stone-900 font-bold"
                  />
                </div>
                <div>
                  <label className="block font-bold text-stone-700 mb-1">العنوان الفرعي</label>
                  <input
                    type="text"
                    value={editingProduct.subtitle}
                    onChange={(e) => setEditingProduct({ ...editingProduct, subtitle: e.target.value })}
                    className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2 text-stone-900"
                  />
                </div>
                <div>
                  <label className="block font-bold text-stone-700 mb-1">الرمز (SKU)</label>
                  <input
                    type="text"
                    value={editingProduct.sku || ''}
                    onChange={(e) => setEditingProduct({ ...editingProduct, sku: e.target.value })}
                    className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2 font-mono font-bold text-stone-900"
                    dir="ltr"
                  />
                </div>
                <div>
                  <label className="block font-bold text-stone-700 mb-1">الباركود (Barcode)</label>
                  <input
                    type="text"
                    value={editingProduct.barcode || ''}
                    onChange={(e) => setEditingProduct({ ...editingProduct, barcode: e.target.value })}
                    className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2 font-mono font-bold text-stone-900"
                    dir="ltr"
                  />
                </div>
              </div>

              {/* DIGITAL DELIVERY URL / FILE */}
              {editingProduct.type === 'digital' && (
                <div className="p-4 rounded-2xl bg-sky-50/70 border border-sky-200 space-y-3 text-xs">
                  <div className="font-black text-sky-950 flex items-center gap-1.5">
                    <Link2 className="w-4 h-4 text-sky-700" />
                    <span>بيانات تسليم المنتج الرقمي (الملف أو الرابط)</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="sm:col-span-2">
                      <label className="block font-bold text-stone-700 mb-1">رابط الملف أو التحميل الفوري</label>
                      <input
                        type="url"
                        value={editingProduct.digitalDeliveryUrl || ''}
                        onChange={(e) => setEditingProduct({ ...editingProduct, digitalDeliveryUrl: e.target.value })}
                        placeholder="https://drive.google.com/file/d/..."
                        className="w-full bg-white border border-sky-300 rounded-xl px-3 py-2 font-mono text-stone-900"
                        dir="ltr"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-stone-700 mb-1">اسم الملف</label>
                      <input
                        type="text"
                        value={editingProduct.digitalFileName || ''}
                        onChange={(e) => setEditingProduct({ ...editingProduct, digitalFileName: e.target.value })}
                        className="w-full bg-white border border-sky-300 rounded-xl px-3 py-2 text-stone-900"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-stone-700 mb-1">الحجم والصيغة</label>
                      <input
                        type="text"
                        value={editingProduct.downloadFileSize || ''}
                        onChange={(e) => setEditingProduct({ ...editingProduct, downloadFileSize: e.target.value })}
                        className="w-full bg-white border border-sky-300 rounded-xl px-3 py-2 font-mono text-stone-900"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* PRICE + SCHEDULED DISCOUNT */}
              <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200 space-y-3 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                  <div>
                    <label className="block font-bold text-stone-700 mb-1">السعر (ر.ع) *</label>
                    <input
                      type="number"
                      step="0.1"
                      required
                      value={editingProduct.price}
                      onChange={(e) => setEditingProduct({ ...editingProduct, price: Number(e.target.value) })}
                      className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2 font-mono font-bold text-stone-900"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-stone-700 mb-1">السعر المشطوب (اختياري)</label>
                    <input
                      type="number"
                      step="0.1"
                      value={editingProduct.originalPrice ?? ''}
                      onChange={(e) =>
                        setEditingProduct({
                          ...editingProduct,
                          originalPrice: e.target.value ? Number(e.target.value) : undefined
                        })
                      }
                      className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2 font-mono text-stone-900"
                    />
                  </div>
                  <label className="flex items-center gap-2 bg-white px-3.5 py-2 rounded-xl border border-stone-200 cursor-pointer font-black text-stone-900">
                    <input
                      type="checkbox"
                      checked={Boolean(editingProduct.discountEnabled)}
                      onChange={(e) => setEditingProduct({ ...editingProduct, discountEnabled: e.target.checked })}
                      className="w-4 h-4 accent-red-800"
                    />
                    <span>تفعيل خصم مجدول</span>
                  </label>
                </div>

                {editingProduct.discountEnabled && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2 border-t border-stone-200">
                    <div>
                      <label className="block font-bold text-stone-700 mb-1">نوع الخصم</label>
                      <select
                        value={editingProduct.discountType || 'percent'}
                        onChange={(e) => setEditingProduct({ ...editingProduct, discountType: e.target.value as 'percent' | 'fixed' })}
                        className="w-full bg-white border border-stone-300 rounded-xl px-2.5 py-2 font-bold"
                      >
                        <option value="percent">نسبة مئوية (%)</option>
                        <option value="fixed">مبلغ ثابت (ر.ع)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block font-bold text-stone-700 mb-1">قيمة الخصم</label>
                      <input
                        type="number"
                        step="0.1"
                        min="0"
                        value={editingProduct.discountValue ?? 10}
                        onChange={(e) => setEditingProduct({ ...editingProduct, discountValue: Number(e.target.value) })}
                        className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2 font-mono font-bold"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-stone-700 mb-1">بداية الخصم</label>
                      <input
                        type="date"
                        value={editingProduct.discountStartDate || ''}
                        onChange={(e) => setEditingProduct({ ...editingProduct, discountStartDate: e.target.value || undefined })}
                        className="w-full bg-white border border-stone-300 rounded-xl px-2.5 py-2 font-mono"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-stone-700 mb-1">نهاية الخصم</label>
                      <input
                        type="date"
                        value={editingProduct.discountEndDate || ''}
                        onChange={(e) => setEditingProduct({ ...editingProduct, discountEndDate: e.target.value || undefined })}
                        className="w-full bg-white border border-stone-300 rounded-xl px-2.5 py-2 font-mono"
                      />
                    </div>
                    <div className="sm:col-span-4 text-[11px] font-bold text-red-800 flex flex-wrap items-center justify-between gap-2">
                      <span>
                        السعر الفعلي المعروض للعملاء حالياً: {getEffectiveProductPrice(editingProduct).currentPrice.toFixed(3)} ر.ع
                      </span>
                      {isProductDiscountExpired(editingProduct) && (
                        <span className="inline-flex items-center gap-2 px-2.5 py-1 rounded-lg bg-amber-100 border border-amber-300 text-amber-900">
                          <span>انتهت فترة العرض وتم إخفاؤه تلقائياً من المنتج</span>
                          <button
                            type="button"
                            onClick={() =>
                              setEditingProduct({
                                ...editingProduct,
                                discountEnabled: false,
                                discountStartDate: undefined,
                                discountEndDate: undefined
                              })
                            }
                            className="underline font-black cursor-pointer"
                          >
                            إزالة العرض
                          </button>
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* STOCK, PURCHASE LIMITS, PRODUCT BADGE */}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
                <div>
                  <label className="block font-bold text-stone-700 mb-1">المخزون (قطع) *</label>
                  <input
                    type="number"
                    required
                    value={editingProduct.stock}
                    onChange={(e) => setEditingProduct({ ...editingProduct, stock: Number(e.target.value) })}
                    className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2 font-mono font-bold text-stone-900"
                  />
                </div>
                <div>
                  <label className="block font-bold text-stone-700 mb-1">أقل كمية للشراء</label>
                  <input
                    type="number"
                    min="1"
                    value={editingProduct.minPurchaseQty ?? 1}
                    onChange={(e) => setEditingProduct({ ...editingProduct, minPurchaseQty: Number(e.target.value) })}
                    className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2 font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="block font-bold text-stone-700 mb-1">أقصى كمية (0=مفتوح)</label>
                  <input
                    type="number"
                    min="0"
                    value={editingProduct.maxPurchaseQty ?? 0}
                    onChange={(e) => setEditingProduct({ ...editingProduct, maxPurchaseQty: Number(e.target.value) })}
                    className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2 font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="block font-bold text-stone-700 mb-1">تخصيص المنتج (الشارة)</label>
                  <select
                    value={editingProduct.productBadge || (editingProduct.isBestSeller ? 'bestseller' : editingProduct.isFeatured ? 'featured' : 'none')}
                    onChange={(e) => setEditingProduct({ ...editingProduct, productBadge: e.target.value as ProductBadgeType })}
                    className="w-full bg-white border border-stone-300 rounded-xl px-2.5 py-2 font-bold text-stone-900"
                  >
                    <option value="none">بدون شارة</option>
                    <option value="sale">تخفيض</option>
                    <option value="featured">مميز ⭐</option>
                    <option value="bestseller">الأكثر مبيعاً</option>
                    <option value="limited">إصدار محدود</option>
                    <option value="exclusive">حصري</option>
                    <option value="hot">عرض ساخن 🔥</option>
                    <option value="new">جديد ✨</option>
                    <option value="custom">إضافة تخصيص مخصص...</option>
                  </select>
                </div>
              </div>

              {editingProduct.productBadge === 'custom' && (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs">
                  <label className="block font-bold text-amber-900 mb-1">اكتب اسم الشارة / التخصيص المخصص</label>
                  <input
                    type="text"
                    maxLength={60}
                    placeholder="مثال: الأكثر اختياراً، طبعة رمضان، هدية مجانية..."
                    value={editingProduct.customBadgeLabel || ''}
                    onChange={(e) => setEditingProduct({ ...editingProduct, customBadgeLabel: e.target.value })}
                    className="w-full bg-white border border-amber-300 rounded-xl px-3 py-2 font-bold text-stone-900"
                  />
                </div>
              )}

              <label className="flex items-center justify-between p-3 rounded-xl bg-stone-50 border border-stone-200 text-xs cursor-pointer">
                <span className="font-bold text-stone-800">إخفاء المنتج مؤقتاً من الموقع</span>
                <input
                  type="checkbox"
                  checked={Boolean(editingProduct.isHidden)}
                  onChange={(e) => setEditingProduct({ ...editingProduct, isHidden: e.target.checked })}
                  className="w-4 h-4 accent-red-800"
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div>
                  <label className="block font-bold text-stone-700 mb-1">مستوى الصعوبة</label>
                  <select
                    value={editingProduct.difficulty}
                    onChange={(e) => setEditingProduct({ ...editingProduct, difficulty: e.target.value as DifficultyLevel })}
                    className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2 text-stone-900"
                  >
                    <option value="مبتدئ">مبتدئ</option>
                    <option value="متوسط">متوسط</option>
                    <option value="محترف">محترف</option>
                    <option value="عبقري">عبقري</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-stone-700 mb-1">وقت التحقيق المقدر</label>
                  <input
                    type="text"
                    value={editingProduct.playtime}
                    onChange={(e) => setEditingProduct({ ...editingProduct, playtime: e.target.value })}
                    className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2 text-stone-900"
                  />
                </div>

                <div>
                  <label className="block font-bold text-stone-700 mb-1">عدد اللاعبين</label>
                  <input
                    type="text"
                    value={editingProduct.playersCount}
                    onChange={(e) => setEditingProduct({ ...editingProduct, playersCount: e.target.value })}
                    className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2 text-stone-900"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">وصف مختصر *</label>
                <textarea
                  rows={2}
                  required
                  value={editingProduct.summary}
                  onChange={(e) => setEditingProduct({ ...editingProduct, summary: e.target.value })}
                  className="w-full bg-white border border-stone-300 rounded-xl p-2.5 text-xs text-stone-900 focus:border-red-800"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">وصف تفصيلي</label>
                <RichTextEditor
                  value={editingProduct.crimeDescription || ''}
                  onChange={(nextVal) => setEditingProduct({ ...editingProduct, crimeDescription: nextVal })}
                  placeholder="اكتب الوصف التفصيلي مع العناوين والنقاط وتنسيق الخط..."
                />
              </div>

              {/* How To Play Steps Editor (Edit Modal) */}
              <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200 space-y-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <label className="font-black text-stone-900">
                    خطوات "كيف أبدأ التحقيق؟" ({(editingProduct.howToPlaySteps || []).length})
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setEditingProduct({
                        ...editingProduct,
                        howToPlaySteps: [
                          ...(editingProduct.howToPlaySteps || []),
                          { title: 'خطوة تحقيق جديدة', subtitle: 'وصف مختصر للخطوة' }
                        ]
                      })
                    }
                    className="px-2.5 py-1 rounded-lg bg-stone-900 text-white text-[11px] font-bold cursor-pointer"
                  >
                    + إضافة خطوة
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {(editingProduct.howToPlaySteps || []).map((st, idx) => (
                    <div key={idx} className="p-2.5 rounded-xl bg-white border border-stone-200 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-black text-red-800">الخطوة {idx + 1}</span>
                        {(editingProduct.howToPlaySteps || []).length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              setEditingProduct({
                                ...editingProduct,
                                howToPlaySteps: (editingProduct.howToPlaySteps || []).filter((_, i) => i !== idx)
                              })
                            }
                            className="text-[10px] text-red-700 font-bold cursor-pointer"
                          >
                            حذف
                          </button>
                        )}
                      </div>
                      <input
                        type="text"
                        value={st.title}
                        onChange={(e) => {
                          const updated = [...(editingProduct.howToPlaySteps || [])];
                          updated[idx] = { ...updated[idx], title: e.target.value };
                          setEditingProduct({ ...editingProduct, howToPlaySteps: updated });
                        }}
                        className="w-full bg-stone-50 border border-stone-300 rounded-lg px-2.5 py-1 font-bold"
                      />
                      <input
                        type="text"
                        value={st.subtitle}
                        onChange={(e) => {
                          const updated = [...(editingProduct.howToPlaySteps || [])];
                          updated[idx] = { ...updated[idx], subtitle: e.target.value };
                          setEditingProduct({ ...editingProduct, howToPlaySteps: updated });
                        }}
                        className="w-full bg-stone-50 border border-stone-300 rounded-lg px-2.5 py-1 text-[11px] text-stone-600"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Multi-image Gallery Manager for Edit Case */}
              <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <span className="text-xs font-black text-stone-900 flex items-center gap-1.5">
                      <Images className="w-4 h-4 text-red-800" />
                      <span>الوسائط والصور ({(editingProduct.galleryImages || [editingProduct.imageUrl]).length} صورة)</span>
                    </span>
                    <span className="text-[11px] text-stone-500">أضف صوراً إضافية أو بدّل الصورة الرئيسية للقضية</span>
                  </div>
                  <label className="px-3 py-2 rounded-xl bg-red-800 hover:bg-red-900 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer shadow-xs shrink-0">
                    <Upload className="w-3.5 h-3.5" />
                    <span>رفع صور من الجهاز</span>
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      className="hidden"
                      onChange={async (e) => {
                        if (!e.target.files?.length) return;
                        const uploaded = await readMultipleImages(e.target.files);
                        if (uploaded.length > 0) {
                          setEditingProduct((prev) => {
                            if (!prev) return prev;
                            const current = prev.galleryImages?.length ? prev.galleryImages : [prev.imageUrl];
                            const merged = [...current, ...uploaded];
                            return { ...prev, imageUrl: merged[0], galleryImages: merged };
                          });
                        }
                        e.target.value = '';
                      }}
                    />
                  </label>
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={editGalleryUrlInput}
                    onChange={(e) => setEditGalleryUrlInput(e.target.value)}
                    placeholder="أو الصق رابط صورة إضافية (URL)..."
                    className="flex-1 bg-white border border-stone-300 rounded-xl px-3 py-1.5 text-xs font-mono text-stone-900 focus:border-red-800"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!editGalleryUrlInput.trim()) return;
                      const current = editingProduct.galleryImages?.length
                        ? editingProduct.galleryImages
                        : [editingProduct.imageUrl];
                      const merged = [...current, editGalleryUrlInput.trim()];
                      setEditingProduct({
                        ...editingProduct,
                        imageUrl: merged[0],
                        galleryImages: merged
                      });
                      setEditGalleryUrlInput('');
                    }}
                    className="px-3 py-1.5 rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-xs font-bold cursor-pointer"
                  >
                    + إضافة صورة
                  </button>
                </div>

                <div className="grid grid-cols-4 gap-2 pt-1">
                  {(editingProduct.galleryImages?.length ? editingProduct.galleryImages : [editingProduct.imageUrl]).map((imgUrl, idx) => (
                    <div key={idx} className="relative rounded-xl overflow-hidden border border-stone-200 aspect-square bg-white shadow-2xs">
                      <img src={imgUrl} alt={`صورة ${idx + 1}`} className="w-full h-full object-cover" />
                      {idx === 0 ? (
                        <span className="absolute top-1 right-1 px-1.5 py-0.5 rounded bg-red-800 text-white text-[9px] font-bold">
                          الغلاف
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            const current = [...(editingProduct.galleryImages?.length ? editingProduct.galleryImages : [editingProduct.imageUrl])];
                            const [picked] = current.splice(idx, 1);
                            const reordered = [picked, ...current];
                            setEditingProduct({
                              ...editingProduct,
                              imageUrl: picked,
                              galleryImages: reordered
                            });
                          }}
                          className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded bg-stone-900/80 hover:bg-stone-900 text-white text-[9px] font-bold cursor-pointer"
                        >
                          جعلها الرئيسية
                        </button>
                      )}
                      {(editingProduct.galleryImages?.length || 1) > 1 && (
                        <button
                          type="button"
                          onClick={() => {
                            const remaining = (editingProduct.galleryImages || []).filter((_, i) => i !== idx);
                            setEditingProduct({
                              ...editingProduct,
                              imageUrl: remaining[0] || editingProduct.imageUrl,
                              galleryImages: remaining
                            });
                          }}
                          className="absolute top-1 left-1 w-5 h-5 rounded-full bg-red-700 hover:bg-red-800 text-white flex items-center justify-center cursor-pointer"
                          title="حذف الصورة"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* STORE CATEGORIES PICKER (Edit Modal) */}
              {(settingsForm.categories || []).filter((c) => c.id !== 'all').length > 0 && (
                <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200 space-y-2">
                  <label className="block text-xs font-black text-stone-900">
                    تصنيفات المنتج في المتجر (اختر تصنيفاً أو أكثر)
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {(settingsForm.categories || [])
                      .filter((c) => c.id !== 'all')
                      .map((cat) => {
                        const currentCatIds = editingProduct.categoryIds || [];
                        const selected = currentCatIds.includes(cat.id);
                        return (
                          <button
                            key={`edit-cat-${cat.id}`}
                            type="button"
                            onClick={() => {
                              const nextCatIds = selected
                                ? currentCatIds.filter((id) => id !== cat.id)
                                : [...currentCatIds, cat.id];
                              setEditingProduct({ ...editingProduct, categoryIds: nextCatIds });
                            }}
                            className={`px-3 py-1.5 rounded-xl text-[11px] font-bold border transition-colors cursor-pointer ${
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

              {/* RELATED PRODUCTS PICKER */}
              {products.filter((p) => p.id !== editingProduct.id).length > 0 && (
                <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200 space-y-2">
                  <label className="block text-xs font-black text-stone-900">المنتجات المشابهة (تظهر أسفل صفحة المنتج)</label>
                  <div className="flex flex-wrap gap-2">
                    {products
                      .filter((p) => p.id !== editingProduct.id)
                      .map((rel) => {
                        const currentIds = editingProduct.relatedProductIds || [];
                        const selected = currentIds.includes(rel.id);
                        return (
                          <button
                            key={rel.id}
                            type="button"
                            onClick={() => {
                              const nextIds = selected
                                ? currentIds.filter((id) => id !== rel.id)
                                : [...currentIds, rel.id];
                              setEditingProduct({ ...editingProduct, relatedProductIds: nextIds });
                            }}
                            className={`px-3 py-1.5 rounded-xl text-[11px] font-bold border transition-colors cursor-pointer ${
                              selected
                                ? 'bg-red-800 text-white border-red-800'
                                : 'bg-white text-stone-700 border-stone-300 hover:border-red-300'
                            }`}
                          >
                            {selected ? '✓ ' : '+ '}
                            {rel.title}
                          </button>
                        );
                      })}
                  </div>
                </div>
              )}

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingProduct(null)}
                  className="px-4 py-2.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-bold cursor-pointer transition-colors"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-red-800 hover:bg-red-900 text-white font-black text-xs shadow-md cursor-pointer transition-colors"
                >
                  حفظ التعديلات على هذه القضية
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
