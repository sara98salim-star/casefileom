import React, { Suspense, lazy, useState, useEffect, useRef } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { collection, doc, getDoc, getDocs, limit, onSnapshot, query } from 'firebase/firestore';
import { 
  CaseProduct, 
  CartItem, 
  Order, 
  Coupon, 
  Review, 
  StoreSettings, 
  OrderStatus,
  Expense,
  CustomerRecord,
  SallaApp
} from './types/store';
import { 
  INITIAL_PRODUCTS, 
  INITIAL_ORDERS, 
  INITIAL_COUPONS, 
  INITIAL_REVIEWS, 
  INITIAL_SETTINGS,
  INITIAL_EXPENSES,
  INITIAL_CUSTOMERS,
  INITIAL_SALLA_APPS,
  STORE_TEMPLATES,
  FONT_OPTIONS
} from './data/initialData';
import { Header } from './components/Header';
import { TrustBadgesBar } from './components/TrustBadgesBar';
import { ProductCard } from './components/ProductCard';
import { ProductModal } from './components/ProductModal';
import { CartDrawer } from './components/CartDrawer';
import { CheckoutModal } from './components/CheckoutModal';
import { OrderTrackerModal } from './components/OrderTrackerModal';
import { InvoiceModal } from './components/InvoiceModal';
import { StoreBanner } from './components/StoreBanner';
import { WishlistModal } from './components/WishlistModal';
import { MaintenanceBanner } from './components/MaintenanceBanner';
import { Footer } from './components/Footer';
import { WelcomeOfferModal } from './components/WelcomeOfferModal';
import { ReviewsCarousel } from './components/ReviewsCarousel';
import { FaqSection } from './components/FaqSection';
import { OfflineIndicator } from './components/OfflineIndicator';
import { safeLocalStorageSet } from './utils/imageUpload';
import { playOrderChime } from './utils/productHelpers';
import { submitOrderEmailNotification } from './utils/orderEmail';

const AdminDashboard = lazy(() =>
  import('./components/AdminDashboard').then((m) => ({ default: m.AdminDashboard }))
);
import {
  auth,
  db,
  ADMIN_EMAIL,
  handleFirestoreError,
  OperationType,
  signInMerchantWithGoogle,
  signOutMerchant
} from './firebase';
import {
  saveStoreConfigToCloud,
  saveProductToCloud,
  deleteProductFromCloud,
  deleteAllProductsFromCloud,
  createOrderInCloud,
  updateOrderStatusInCloud,
  updateOrderPaymentInCloud,
  lookupOrderTrackingFromCloud,
  lookupCouponFromCloud,
  saveCouponToCloud,
  deleteCouponFromCloud,
  saveExpenseToCloud,
  deleteExpenseFromCloud,
  saveReviewToCloud,
  submitPublicReviewToCloud,
  deleteReviewFromCloud,
  seedStoreToCloudIfEmpty,
  publishFullStoreSnapshotToCloud,
  sanitizeCouponCode,
  stripNullishDeep
} from './services/firestoreStore';
import { Filter, Check, ShoppingBag } from 'lucide-react';

const isStrictStorefrontPath = (): boolean => {
  if (typeof window === 'undefined') return false;
  const normalized = window.location.pathname.replace(/\/+$/, '').toLowerCase();
  return (
    normalized === '/casefile' ||
    normalized.startsWith('/casefile/') ||
    normalized === '/casefileom' ||
    normalized.startsWith('/casefileom/')
  );
};

const isAdminRoutePath = (): boolean => {
  if (typeof window === 'undefined') return false;
  if (isStrictStorefrontPath()) return false;
  const pathname = window.location.pathname.replace(/\/+$/, '').toLowerCase();
  if (pathname === '/admin') return true;
  const hash = window.location.hash.toLowerCase();
  if (hash === '#admin') return true;
  const params = new URLSearchParams(window.location.search);
  return params.get('admin') === '1';
};

const LEGACY_DEMO_ORDER_IDS = new Set(['OM-9841', 'OM-9840', 'OM-9839']);
const LEGACY_DEMO_CART_IDS = new Set(['cart-ab-01', 'cart-ab-02', 'cart-ab-03']);
const LEGACY_DEMO_CUSTOMER_IDS = new Set(['cust-01', 'cust-02', 'cust-03', 'cust-04']);

const CACHE_VERSION_KEY = 'case_file_cache_version';
const CACHE_VERSION = '2';
const PRODUCTS_CACHE_KEY = 'case_file_products_v2';
const PRODUCTS_SYNCED_KEY = 'case_file_products_synced_v2';
const REVIEWS_CACHE_KEY = 'case_file_reviews_v2';
const REVIEWS_SYNCED_KEY = 'case_file_reviews_synced_v2';
const SETTINGS_CACHE_KEY = 'case_file_settings_v2';
const PUBLIC_FETCHED_AT_KEY = 'case_file_public_fetched_at_v2';
const VISIBILITY_REFRESH_MIN_MS = 60 * 1000;

// One-time purge of legacy v1 browser cache that could contain demo starter products
if (typeof window !== 'undefined') {
  try {
    if (localStorage.getItem(CACHE_VERSION_KEY) !== CACHE_VERSION) {
      localStorage.removeItem('case_file_products');
      localStorage.removeItem('case_file_products_synced');
      localStorage.removeItem('case_file_public_fetched_at');
      localStorage.removeItem('case_file_reviews');
      localStorage.removeItem('case_file_settings');
      localStorage.setItem(CACHE_VERSION_KEY, CACHE_VERSION);
    }
  } catch {}
}

const isFirestoreQuotaError = (error: unknown): boolean => {
  const msg = (error instanceof Error ? error.message : String(error || '')).toLowerCase();
  const code =
    error && typeof error === 'object' && 'code' in error
      ? String((error as { code?: unknown }).code || '').toLowerCase()
      : '';
  return (
    code.includes('resource-exhausted') ||
    msg.includes('resource-exhausted') ||
    msg.includes('quota exceeded')
  );
};

export default function App() {
  // Persistent Store State (never fall back to hardcoded demo products on storefront load)
  const [products, setProducts] = useState<CaseProduct[]>(() => {
    try {
      const synced = localStorage.getItem(PRODUCTS_SYNCED_KEY) === '1';
      if (!synced) return [];
      const saved = localStorage.getItem(PRODUCTS_CACHE_KEY);
      if (!saved) return [];
      const parsed = JSON.parse(saved);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const [orders, setOrders] = useState<Order[]>(() => {
    try {
      const saved = localStorage.getItem('case_file_orders');
      if (!saved) return INITIAL_ORDERS;
      const parsed = JSON.parse(saved) as Order[];
      return Array.isArray(parsed) ? parsed.filter((o) => !LEGACY_DEMO_ORDER_IDS.has(o.id)) : INITIAL_ORDERS;
    } catch {
      return INITIAL_ORDERS;
    }
  });

  const [coupons, setCoupons] = useState<Coupon[]>(() => {
    const saved = localStorage.getItem('case_file_coupons');
    return saved ? JSON.parse(saved) : INITIAL_COUPONS;
  });

  const [reviews, setReviews] = useState<Review[]>(() => {
    try {
      if (localStorage.getItem(REVIEWS_SYNCED_KEY) !== '1') return [];
      const saved = localStorage.getItem(REVIEWS_CACHE_KEY);
      if (!saved) return [];
      const parsed = JSON.parse(saved);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const [expenses, setExpenses] = useState<Expense[]>(() => {
    const saved = localStorage.getItem('case_file_expenses');
    return saved ? JSON.parse(saved) : INITIAL_EXPENSES;
  });

  const [wishlist, setWishlist] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('case_file_wishlist');
      const parsed = saved ? JSON.parse(saved) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const [customers, setCustomers] = useState<CustomerRecord[]>(() => {
    try {
      const saved = localStorage.getItem('case_file_customers');
      if (!saved) return INITIAL_CUSTOMERS;
      const parsed = JSON.parse(saved) as CustomerRecord[];
      return Array.isArray(parsed) ? parsed.filter((c) => !LEGACY_DEMO_CUSTOMER_IDS.has(c.id)) : INITIAL_CUSTOMERS;
    } catch {
      return INITIAL_CUSTOMERS;
    }
  });

  const [sallaApps, setSallaApps] = useState<SallaApp[]>(() => {
    const saved = localStorage.getItem('case_file_apps');
    const parsed: SallaApp[] = saved ? JSON.parse(saved) : INITIAL_SALLA_APPS;
    return parsed.filter((app) => app.id !== 'app-tamara' && app.id !== 'app-tabby');
  });

  const [settings, setSettings] = useState<StoreSettings>(() => {
    try {
      const saved = localStorage.getItem(SETTINGS_CACHE_KEY);
      if (!saved) return INITIAL_SETTINGS;
      const parsed = stripNullishDeep(JSON.parse(saved) as Partial<StoreSettings>);
      return { ...INITIAL_SETTINGS, ...parsed };
    } catch {
      return INITIAL_SETTINGS;
    }
  });

  // Firebase Auth & Cloud Sync State
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [cloudHasStoreConfig, setCloudHasStoreConfig] = useState(false);
  const [isProductsLoading, setIsProductsLoading] = useState<boolean>(() => {
    try {
      return localStorage.getItem(PRODUCTS_SYNCED_KEY) !== '1';
    } catch {
      return true;
    }
  });
  const [cloudQuotaExceeded, setCloudQuotaExceeded] = useState(false);
  const [isCloudSyncing, setIsCloudSyncing] = useState(false);
  const [cloudSyncNotice, setCloudSyncNotice] = useState<string | null>(null);
  const isInitialOrdersSnapRef = useRef(true);
  const prevOrdersLenRef = useRef(0);
  const cloudHasStoreConfigRef = useRef(false);
  const hasSeededCloudRef = useRef(false);
  const productsSyncedRef = useRef<boolean>((() => {
    try {
      return localStorage.getItem(PRODUCTS_SYNCED_KEY) === '1';
    } catch {
      return false;
    }
  })());

  const isVerifiedAdmin = Boolean(
    firebaseUser &&
    firebaseUser.email?.toLowerCase() === ADMIN_EMAIL &&
    firebaseUser.emailVerified
  );

  const isDevicePreview =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('preview_device') === '1';

  const forcePreviewWelcome =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('preview_welcome') === '1';

  // UI Navigation & Views (strictly /admin for Admin, / for Storefront)
  const [currentView, setCurrentView] = useState<'store' | 'tracker' | 'admin'>(() =>
    isAdminRoutePath() ? 'admin' : 'store'
  );
  const [activeInvoiceOrder, setActiveInvoiceOrder] = useState<Order | null>(null);
  const [isWishlistOpen, setIsWishlistOpen] = useState(false);
  const [isMaintenanceBypassed, setIsMaintenanceBypassed] = useState(false);

  // Cart State
  const [cart, setCart] = useState<CartItem[]>(() => {
    const saved = localStorage.getItem('case_file_cart');
    return saved ? JSON.parse(saved) : [];
  });
  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);

  // Modals
  const [selectedProduct, setSelectedProduct] = useState<CaseProduct | null>(null);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [isTrackerOpen, setIsTrackerOpen] = useState(false);
  const [trackerInitialQuery, setTrackerInitialQuery] = useState<string | undefined>(undefined);
  const [externalSuccessOrder, setExternalSuccessOrder] = useState<Order | null>(null);
  const [thawaniReturnBanner, setThawaniReturnBanner] = useState<{
    type: 'verifying' | 'cancelled' | 'error';
    message: string;
  } | null>(null);
  const [cartToastTitle, setCartToastTitle] = useState<string | null>(null);
  const cartToastTimerRef = useRef<number | null>(null);

  // Search & Filtering
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('all');

  // Synchronize to localStorage safely (only persist real cloud/admin products, never empty/uninitialized defaults)
  useEffect(() => {
    if (productsSyncedRef.current) {
      safeLocalStorageSet(PRODUCTS_CACHE_KEY, products);
    }
  }, [products]);

  useEffect(() => {
    safeLocalStorageSet('case_file_orders', orders);
  }, [orders]);

  useEffect(() => {
    safeLocalStorageSet('case_file_coupons', coupons);
  }, [coupons]);

  useEffect(() => {
    if (cloudHasStoreConfigRef.current) {
      safeLocalStorageSet(SETTINGS_CACHE_KEY, settings);
    }
  }, [settings]);

  useEffect(() => {
    safeLocalStorageSet('case_file_cart', cart);
  }, [cart]);

  useEffect(() => {
    safeLocalStorageSet('case_file_expenses', expenses);
  }, [expenses]);

  useEffect(() => {
    safeLocalStorageSet('case_file_wishlist', wishlist);
  }, [wishlist]);

  useEffect(() => {
    safeLocalStorageSet('case_file_customers', customers);
  }, [customers]);

  useEffect(() => {
    safeLocalStorageSet('case_file_apps', sallaApps);
  }, [sallaApps]);

  useEffect(() => {
    if (reviews.length > 0 || localStorage.getItem(REVIEWS_SYNCED_KEY) === '1') {
      safeLocalStorageSet(REVIEWS_CACHE_KEY, reviews);
    }
  }, [reviews]);

  // Keep embedded device preview iframes immediately synced with Admin changes
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      try {
        if (e.key === SETTINGS_CACHE_KEY && e.newValue) {
          setSettings(JSON.parse(e.newValue) as StoreSettings);
        } else if (e.key === PRODUCTS_CACHE_KEY && e.newValue) {
          setProducts(JSON.parse(e.newValue) as CaseProduct[]);
        }
      } catch {}
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  // Handle ?invoice=OM-XXXX & private ?admin=1 / #admin deep-links
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const inv = params.get('invoice');
      if (inv && inv.trim()) {
        setTrackerInitialQuery(inv.trim());
        setIsTrackerOpen(true);
      }
      if (isAdminRoutePath()) {
        setCurrentView('admin');
      }

      const thawaniStatus = params.get('thawani_status');
      const thawaniOrderId = params.get('order_id');
      if (thawaniStatus && thawaniOrderId) {
        if (thawaniStatus === 'cancel') {
          setThawaniReturnBanner({
            type: 'cancelled',
            message: `تم إلغاء عملية الدفع الإلكتروني للطلب #${thawaniOrderId}. يمكنك إعادة المحاولة أو الدفع بالتحويل البنكي.`,
          });
          window.history.replaceState({}, '', window.location.pathname);
        } else if (thawaniStatus === 'success') {
          setThawaniReturnBanner({
            type: 'verifying',
            message: `جاري التحقق من تأكيد الدفع الإلكتروني للطلب #${thawaniOrderId}...`,
          });
          let savedPending: { order?: Order; sessionId?: string } | null = null;
          try {
            const raw = localStorage.getItem('case_file_pending_thawani');
            if (raw) {
              const parsed = JSON.parse(raw) as { order?: Order; sessionId?: string };
              if (parsed?.order?.id === thawaniOrderId) {
                savedPending = parsed;
              }
            }
          } catch {}

          fetch('/api/thawani/verify-session', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              orderId: thawaniOrderId,
              sessionId: savedPending?.sessionId,
            }),
          })
            .then((r) => r.json().then((j) => ({ ok: r.ok, j })))
            .then(({ ok, j }) => {
              if (ok && j?.paid) {
                const baseOrder = savedPending?.order;
                if (baseOrder) {
                  const verifiedOrder: Order = {
                    ...baseOrder,
                    paymentStatus: 'paid',
                    thawaniInvoiceId: j.invoice || baseOrder.thawaniInvoiceId,
                  };
                  setOrders((prev) => {
                    const exists = prev.some((o) => o.id === verifiedOrder.id);
                    return exists
                      ? prev.map((o) => (o.id === verifiedOrder.id ? verifiedOrder : o))
                      : [verifiedOrder, ...prev];
                  });
                  setExternalSuccessOrder(verifiedOrder);
                  setIsCheckoutOpen(true);
                }
                try {
                  localStorage.removeItem('case_file_pending_thawani');
                } catch {}
                setCart([]);
                setAppliedCoupon(null);
                playOrderChime();
                setThawaniReturnBanner(null);
              } else {
                setThawaniReturnBanner({
                  type: 'error',
                  message: j?.message || `لم يكتمل تأكيد الدفع الإلكتروني للطلب #${thawaniOrderId} بعد.`,
                });
              }
            })
            .catch(() => {
              setThawaniReturnBanner({
                type: 'error',
                message: 'تعذر الاتصال بالخادم للتحقق من حالة الدفع الإلكتروني.',
              });
            })
            .finally(() => {
              window.history.replaceState({}, '', window.location.pathname);
            });
        }
      }
    } catch {}
  }, []);

  // Keep view synced with browser navigation between / and /admin
  useEffect(() => {
    const onRouteChange = () => {
      setCurrentView(isAdminRoutePath() ? 'admin' : 'store');
    };
    window.addEventListener('popstate', onRouteChange);
    window.addEventListener('hashchange', onRouteChange);
    return () => {
      window.removeEventListener('popstate', onRouteChange);
      window.removeEventListener('hashchange', onRouteChange);
    };
  }, []);

  // Listen for Firebase Authentication changes
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  // Storefront data fetch: always pull latest public data immediately on open (while painting cached v2 data instantly),
  // revalidate when returning to foreground after 60s, and use bounded real-time listeners inside /admin.
  useEffect(() => {
    let cancelled = false;

    const applyStoreConfigData = (raw: Record<string, unknown>) => {
      cloudHasStoreConfigRef.current = true;
      setCloudHasStoreConfig(true);
      const { updatedAt: _ignoredUpdatedAt, ...rawWithoutUpdatedAt } = raw;
      const cleanData = stripNullishDeep(rawWithoutUpdatedAt) as Partial<StoreSettings>;
      const filteredCloudApps = Array.isArray(cleanData.sallaApps)
        ? cleanData.sallaApps.filter((a) => a.id !== 'app-tamara' && a.id !== 'app-tabby')
        : undefined;
      setSettings((prev) => {
        const next: StoreSettings = {
          ...INITIAL_SETTINGS,
          ...stripNullishDeep(prev),
          ...cleanData,
          ...(filteredCloudApps ? { sallaApps: filteredCloudApps } : {})
        };
        safeLocalStorageSet(SETTINGS_CACHE_KEY, next);
        return next;
      });
    };

    const applyProductsSnapshot = (cloudProducts: CaseProduct[]) => {
      productsSyncedRef.current = true;
      try {
        localStorage.setItem(PRODUCTS_SYNCED_KEY, '1');
      } catch {}
      setProducts(cloudProducts);
      safeLocalStorageSet(PRODUCTS_CACHE_KEY, cloudProducts);
      setIsProductsLoading(false);
    };

    const applyReviewsSnapshot = (cloudReviews: Review[]) => {
      try {
        localStorage.setItem(REVIEWS_SYNCED_KEY, '1');
      } catch {}
      setReviews(cloudReviews);
      safeLocalStorageSet(REVIEWS_CACHE_KEY, cloudReviews);
    };

    const handleListenerError = (error: unknown, op: OperationType, path: string) => {
      if (isFirestoreQuotaError(error)) {
        setCloudQuotaExceeded(true);
        setIsProductsLoading(false);
        return;
      }
      setIsProductsLoading(false);
      console.error(`Firestore ${op} error at ${path}:`, error);
    };

    if (currentView === 'admin') {
      const unsubConfig = onSnapshot(
        doc(db, 'storeConfig', 'public'),
        (snap) => {
          if (snap.exists()) applyStoreConfigData(snap.data() as Record<string, unknown>);
        },
        (error) => handleListenerError(error, OperationType.GET, 'storeConfig/public')
      );
      const unsubProducts = onSnapshot(
        query(collection(db, 'products'), limit(100)),
        (snap) => {
          if (snap.size > 0 || cloudHasStoreConfigRef.current || !snap.metadata.fromCache) {
            applyProductsSnapshot(snap.docs.map((d) => d.data() as CaseProduct));
          }
        },
        (error) => handleListenerError(error, OperationType.LIST, 'products')
      );
      const unsubReviews = onSnapshot(
        query(collection(db, 'reviews'), limit(100)),
        (snap) => {
          if (snap.size > 0 || cloudHasStoreConfigRef.current || !snap.metadata.fromCache) {
            applyReviewsSnapshot(snap.docs.map((d) => d.data() as Review));
          }
        },
        (error) => handleListenerError(error, OperationType.LIST, 'reviews')
      );
      return () => {
        cancelled = true;
        unsubConfig();
        unsubProducts();
        unsubReviews();
      };
    }

    const loadPublicStoreFresh = async () => {
      try {
        const [configSnap, productsSnap, reviewsSnap] = await Promise.all([
          getDoc(doc(db, 'storeConfig', 'public')),
          getDocs(query(collection(db, 'products'), limit(100))),
          getDocs(query(collection(db, 'reviews'), limit(100))),
        ]);
        if (cancelled) return;
        setCloudQuotaExceeded(false);
        if (configSnap.exists()) {
          applyStoreConfigData(configSnap.data() as Record<string, unknown>);
        }
        applyProductsSnapshot(productsSnap.docs.map((d) => d.data() as CaseProduct));
        applyReviewsSnapshot(reviewsSnap.docs.map((d) => d.data() as Review));
        try {
          localStorage.setItem(PUBLIC_FETCHED_AT_KEY, String(Date.now()));
        } catch {}
      } catch (error) {
        if (!cancelled) {
          handleListenerError(error, OperationType.GET, 'storefront');
        }
      }
    };

    void loadPublicStoreFresh();

    const onVisibilityChange = () => {
      if (document.visibilityState !== 'visible') return;
      try {
        const lastFetch = Number(localStorage.getItem(PUBLIC_FETCHED_AT_KEY) || '0');
        if (Date.now() - lastFetch >= VISIBILITY_REFRESH_MIN_MS) {
          void loadPublicStoreFresh();
        }
      } catch {}
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [currentView]);

  // Admin-only real-time listeners (orders, coupons, expenses) — only attach when inside /admin
  useEffect(() => {
    if (!authReady || !isVerifiedAdmin || currentView !== 'admin') return;

    let cancelled = false;
    if (!hasSeededCloudRef.current && products.length > 0 && !cloudQuotaExceeded) {
      hasSeededCloudRef.current = true;
      seedStoreToCloudIfEmpty(products, settings, coupons, expenses, reviews)
        .then((seeded) => {
          if (seeded && !cancelled) {
            cloudHasStoreConfigRef.current = true;
            setCloudHasStoreConfig(true);
            setCloudSyncNotice('تم نشر متجرك وقضاياك وشعارك على السحابة لجميع الزبائن!');
            setTimeout(() => setCloudSyncNotice(null), 4000);
          }
        })
        .catch((err) => {
          if (isFirestoreQuotaError(err)) {
            setCloudQuotaExceeded(true);
          } else {
            console.error('Seed cloud failed:', err);
          }
        });
    }

    const unsubOrders = onSnapshot(
      query(collection(db, 'orders'), limit(200)),
      (snap) => {
        const cloudOrders = snap.docs
          .map((d) => d.data() as Order)
          .filter((o) => !LEGACY_DEMO_ORDER_IDS.has(o.id))
          .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));

        if (!isInitialOrdersSnapRef.current && cloudOrders.length > prevOrdersLenRef.current) {
          playOrderChime();
          const latestOrder = cloudOrders[0];
          if (
            latestOrder &&
            typeof window !== 'undefined' &&
            'Notification' in window &&
            Notification.permission === 'granted'
          ) {
            const title = `طلب جديد #${latestOrder.id}`;
            const body = `${latestOrder.customer?.fullName || 'عميل جديد'} • ${Number(latestOrder.total || 0).toFixed(3)} ر.ع`;
            if ('serviceWorker' in navigator) {
              navigator.serviceWorker.ready
                .then((reg) =>
                  reg.showNotification(title, {
                    body,
                    icon: '/pwa-192x192.png',
                    badge: '/pwa-192x192.png',
                    tag: `order-${latestOrder.id}`,
                  })
                )
                .catch(() => {
                  try {
                    new Notification(title, { body, icon: '/pwa-192x192.png' });
                  } catch {}
                });
            } else {
              try {
                new Notification(title, { body, icon: '/pwa-192x192.png' });
              } catch {}
            }
          }
        }
        isInitialOrdersSnapRef.current = false;
        prevOrdersLenRef.current = cloudOrders.length;

        if (cloudOrders.length > 0 || cloudHasStoreConfigRef.current) {
          setOrders(cloudOrders);
        }
      },
      (error) => {
        if (isFirestoreQuotaError(error)) {
          setCloudQuotaExceeded(true);
          return;
        }
        handleFirestoreError(error, OperationType.LIST, 'orders');
      }
    );

    const unsubCoupons = onSnapshot(
      query(collection(db, 'coupons'), limit(100)),
      (snap) => {
        if (snap.size > 0 || cloudHasStoreConfigRef.current || !snap.metadata.fromCache) {
          const cloudCoupons = snap.docs.map((d) => {
            const raw = d.data() as Coupon;
            return {
              ...raw,
              code: String(raw?.code || d.id).trim().toUpperCase(),
            };
          });
          setCoupons(cloudCoupons);
        }
      },
      (error) => {
        if (isFirestoreQuotaError(error)) {
          setCloudQuotaExceeded(true);
          return;
        }
        handleFirestoreError(error, OperationType.LIST, 'coupons');
      }
    );

    const unsubExpenses = onSnapshot(
      query(collection(db, 'expenses'), limit(200)),
      (snap) => {
        if (snap.size > 0 || cloudHasStoreConfigRef.current || !snap.metadata.fromCache) {
          setExpenses(snap.docs.map((d) => d.data() as Expense));
        }
      },
      (error) => {
        if (isFirestoreQuotaError(error)) {
          setCloudQuotaExceeded(true);
          return;
        }
        handleFirestoreError(error, OperationType.LIST, 'expenses');
      }
    );

    return () => {
      cancelled = true;
      unsubOrders();
      unsubCoupons();
      unsubExpenses();
    };
  }, [authReady, isVerifiedAdmin, currentView]);

  // Cart Handlers
  const handleAddToCart = (product: CaseProduct, quantity: number = 1) => {
    if (product.stock <= 0) return;
    const minQty = Math.max(1, product.minPurchaseQty || 1);
    const maxQty = product.maxPurchaseQty && product.maxPurchaseQty > 0 ? product.maxPurchaseQty : undefined;
    setCart((prevCart) => {
      const existing = prevCart.find(item => item.product.id === product.id);
      if (existing) {
        const nextQty = maxQty ? Math.min(maxQty, existing.quantity + quantity) : existing.quantity + quantity;
        return prevCart.map(item =>
          item.product.id === product.id
            ? { ...item, quantity: nextQty }
            : item
        );
      }
      const initialQty = Math.max(minQty, quantity);
      const boundedQty = maxQty ? Math.min(maxQty, initialQty) : initialQty;
      return [...prevCart, { product, quantity: boundedQty }];
    });
    if (cartToastTimerRef.current !== null) {
      window.clearTimeout(cartToastTimerRef.current);
    }
    setCartToastTitle(product.title);
    cartToastTimerRef.current = window.setTimeout(() => {
      setCartToastTitle(null);
      cartToastTimerRef.current = null;
    }, 2800);
  };

  const handleUpdateQuantity = (productId: string, quantity: number) => {
    if (quantity <= 0) {
      handleRemoveFromCart(productId);
      return;
    }
    setCart((prevCart) =>
      prevCart.map(item =>
        item.product.id === productId ? { ...item, quantity } : item
      )
    );
  };

  const handleRemoveFromCart = (productId: string) => {
    setCart((prevCart) => prevCart.filter(item => item.product.id !== productId));
  };

  const handleBuyNow = (product: CaseProduct, quantity: number = 1) => {
    handleAddToCart(product, quantity);
    setCartToastTitle(null);
    setSelectedProduct(null);
    setIsCartOpen(false);
    setIsCheckoutOpen(true);
  };

  const handleApplyCoupon = async (code: string) => {
    const clean = sanitizeCouponCode(code);
    if (!clean) {
      return { success: false, message: 'يرجى إدخال كود خصم صحيح' };
    }
    let found: Coupon | undefined;
    try {
      const cloudCoupon = await lookupCouponFromCloud(clean);
      if (cloudCoupon) {
        found = cloudCoupon;
      }
    } catch {
      found = coupons.find(c => sanitizeCouponCode(c.code) === clean);
    }
    if (!found || !found.isActive) {
      return { success: false, message: 'كود الخصم غير صحيح أو موقوف' };
    }
    if (found.expiryDate) {
      const today = new Date().toISOString().slice(0, 10);
      if (found.expiryDate < today) {
        return { success: false, message: 'انتهت صلاحية كود الخصم' };
      }
    }
    setAppliedCoupon(found);
    return { success: true, message: `تم تفعيل كود الخصم (${found.code}) بنجاح!` };
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
  };

  const notifyOrderByEmail = (order: Order) => {
    if (settings.emailOrderAlerts === false) return;
    void submitOrderEmailNotification(order, settings.email);
  };

  const handleOrderCompleted = async (newOrder: Order) => {
    const alreadyExists = orders.some((o) => o.id === newOrder.id);
    if (!alreadyExists) {
      await createOrderInCloud(newOrder);
      // Upsert real customer profile on completed new order
      const cleanPhone = (newOrder.customer.phone || '').replace(/\s+/g, '');
      const cleanEmail = (newOrder.customer.email || '').trim().toLowerCase();
      const todayIso = new Date().toISOString().split('T')[0];
      setCustomers((prev) => {
        const idx = prev.findIndex(
          (c) =>
            (cleanPhone && c.phone.replace(/\s+/g, '') === cleanPhone) ||
            (cleanEmail && c.email.trim().toLowerCase() === cleanEmail)
        );
        if (idx >= 0) {
          const existing = prev[idx];
          const nextOrders = existing.totalOrders + 1;
          const updated = {
            ...existing,
            name: newOrder.customer.fullName || existing.name,
            city: newOrder.customer.city || existing.city,
            totalOrders: nextOrders,
            totalSpent: Number((existing.totalSpent + newOrder.total).toFixed(3)),
            lastOrderDate: todayIso,
            isVip: nextOrders >= 3 || existing.isVip,
          };
          return prev.map((c, i) => (i === idx ? updated : c));
        }
        return [
          {
            id: `cust-${Date.now()}`,
            name: newOrder.customer.fullName,
            phone: newOrder.customer.phone,
            email: newOrder.customer.email || '',
            city: newOrder.customer.city,
            totalOrders: 1,
            totalSpent: Number(newOrder.total.toFixed(3)),
            lastOrderDate: todayIso,
            isVip: false,
          },
          ...prev,
        ];
      });
    } else if (isVerifiedAdmin && newOrder.paymentStatus === 'paid') {
      await updateOrderPaymentInCloud(newOrder.id, 'paid', newOrder.status, newOrder.thawaniInvoiceId);
    }
    setOrders((prev) => {
      const exists = prev.some((o) => o.id === newOrder.id);
      return exists ? prev.map((o) => (o.id === newOrder.id ? newOrder : o)) : [newOrder, ...prev];
    });
    if (!newOrder.thawaniSessionId || newOrder.paymentStatus === 'paid') {
      setCart([]);
      setAppliedCoupon(null);
      notifyOrderByEmail(newOrder);
    }
    playOrderChime();
  };

  const handleVerifyThawaniOrder = async (order: Order): Promise<{ paid: boolean; message: string }> => {
    const res = await fetch('/api/thawani/verify-session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        orderId: order.id,
        sessionId: order.thawaniSessionId,
      }),
    });
    const json = (await res.json().catch(() => null)) as
      | { paid?: boolean; paymentStatus?: string; invoice?: string; message?: string }
      | null;

    if (!res.ok || !json) {
      return { paid: false, message: json?.message || 'تعذر التحقق من جلسة ثواني.' };
    }

    if (json.paid) {
      const nextStatus: OrderStatus = order.status === 'new' ? 'processing' : order.status;
      const updatedOrder: Order = {
        ...order,
        paymentStatus: 'paid',
        status: nextStatus,
        thawaniInvoiceId: json.invoice || order.thawaniInvoiceId,
      };
      setOrders((prev) =>
        prev.map((o) => (o.id === order.id ? updatedOrder : o))
      );
      if (isVerifiedAdmin) {
        await updateOrderPaymentInCloud(order.id, 'paid', nextStatus, json.invoice);
      }
      notifyOrderByEmail(updatedOrder);
      return { paid: true, message: `تم تأكيد الدفع للطلب #${order.id} من ثواني بنجاح!` };
    }

    return { paid: false, message: `حالة الدفع في ثواني ما زالت: ${json.paymentStatus || 'unpaid'}` };
  };

  // Admin Handlers (persist to Firestore FIRST when signed in as verified admin so failures never masquerade as saved)
  const invalidatePublicStoreCache = () => {
    try {
      localStorage.removeItem(PUBLIC_FETCHED_AT_KEY);
    } catch {}
  };

  const markProductsSynced = () => {
    productsSyncedRef.current = true;
    try {
      localStorage.setItem(PRODUCTS_SYNCED_KEY, '1');
    } catch {}
    invalidatePublicStoreCache();
  };

  const handleUpdateSettings = async (newSettings: StoreSettings): Promise<void> => {
    const cleanSettings = { ...newSettings } as StoreSettings & { updatedAt?: unknown };
    delete cleanSettings.updatedAt;
    if (isVerifiedAdmin) {
      await saveStoreConfigToCloud(cleanSettings);
      cloudHasStoreConfigRef.current = true;
      setCloudHasStoreConfig(true);
    }
    setSettings(cleanSettings);
    safeLocalStorageSet(SETTINGS_CACHE_KEY, cleanSettings);
    invalidatePublicStoreCache();
  };

  const handleAddProduct = async (newProduct: CaseProduct): Promise<void> => {
    if (isVerifiedAdmin) {
      await saveProductToCloud(newProduct);
    }
    markProductsSynced();
    setProducts((prev) => [newProduct, ...prev]);
  };

  const handleUpdateProduct = async (updatedProduct: CaseProduct): Promise<void> => {
    if (isVerifiedAdmin) {
      await saveProductToCloud(updatedProduct);
    }
    markProductsSynced();
    setProducts((prev) => prev.map((p) => (p.id === updatedProduct.id ? updatedProduct : p)));
  };

  const handleDeleteProduct = async (id: string): Promise<void> => {
    if (isVerifiedAdmin) {
      await deleteProductFromCloud(id);
    }
    markProductsSynced();
    setProducts((prev) => prev.filter((p) => p.id !== id));
    setCart((prev) => prev.filter((item) => item.product.id !== id));
    setWishlist((prev) => prev.filter((wId) => wId !== id));
  };

  const handleDeleteAllProducts = async (): Promise<void> => {
    const ids = products.map((p) => p.id);
    if (isVerifiedAdmin && ids.length > 0) {
      await deleteAllProductsFromCloud(ids);
    }
    markProductsSynced();
    setProducts([]);
    setCart([]);
    setWishlist([]);
  };

  const handleAddExpense = async (newExpense: Expense): Promise<void> => {
    if (isVerifiedAdmin) {
      await saveExpenseToCloud(newExpense);
    }
    setExpenses((prev) => [newExpense, ...prev]);
  };

  const handleDeleteExpense = async (id: string): Promise<void> => {
    if (isVerifiedAdmin) {
      await deleteExpenseFromCloud(id);
    }
    setExpenses((prev) => prev.filter((e) => e.id !== id));
  };

  const handleResetAllData = async (): Promise<void> => {
    if (isVerifiedAdmin) {
      await publishFullStoreSnapshotToCloud(
        INITIAL_PRODUCTS,
        INITIAL_SETTINGS,
        INITIAL_COUPONS,
        INITIAL_EXPENSES,
        INITIAL_REVIEWS
      );
    }
    localStorage.removeItem('case_file_products');
    localStorage.removeItem(PRODUCTS_CACHE_KEY);
    localStorage.removeItem(PRODUCTS_SYNCED_KEY);
    localStorage.removeItem('case_file_orders');
    localStorage.removeItem('case_file_coupons');
    localStorage.removeItem('case_file_settings');
    localStorage.removeItem(SETTINGS_CACHE_KEY);
    localStorage.removeItem('case_file_cart');
    localStorage.removeItem('case_file_expenses');
    localStorage.removeItem('case_file_reviews');
    localStorage.removeItem(REVIEWS_CACHE_KEY);
    localStorage.removeItem(REVIEWS_SYNCED_KEY);
    localStorage.removeItem('case_file_customers');
    setProducts(INITIAL_PRODUCTS);
    setOrders(INITIAL_ORDERS);
    setCustomers(INITIAL_CUSTOMERS);
    setCoupons(INITIAL_COUPONS);
    setSettings(INITIAL_SETTINGS);
    setExpenses(INITIAL_EXPENSES);
    setReviews(INITIAL_REVIEWS);
    setCart([]);
  };

  const handleImportData = async (imported: any): Promise<void> => {
    const nextSettings = imported.settings || settings;
    const nextProducts = Array.isArray(imported.products) ? imported.products : products;
    const nextCoupons = Array.isArray(imported.coupons) ? imported.coupons : coupons;
    const nextExpenses = Array.isArray(imported.expenses) ? imported.expenses : expenses;
    const nextReviews = Array.isArray(imported.reviews) ? imported.reviews : reviews;
    if (isVerifiedAdmin) {
      await publishFullStoreSnapshotToCloud(nextProducts, nextSettings, nextCoupons, nextExpenses, nextReviews);
    }
    if (imported.settings) {
      setSettings(nextSettings);
      invalidatePublicStoreCache();
    }
    if (Array.isArray(imported.products)) {
      markProductsSynced();
      setProducts(nextProducts);
    }
    if (Array.isArray(imported.coupons)) setCoupons(nextCoupons);
    if (Array.isArray(imported.orders)) setOrders(imported.orders);
    if (Array.isArray(imported.expenses)) setExpenses(nextExpenses);
    if (Array.isArray(imported.reviews)) setReviews(nextReviews);
  };

  const handleAddReview = async (newReview: Review): Promise<void> => {
    if (isVerifiedAdmin) {
      await saveReviewToCloud(newReview);
    }
    setReviews((prev) => [newReview, ...prev]);
  };

  const handleUpdateReview = async (updatedReview: Review): Promise<void> => {
    if (isVerifiedAdmin) {
      await saveReviewToCloud(updatedReview);
    }
    setReviews((prev) => prev.map((r) => (r.id === updatedReview.id ? updatedReview : r)));
  };

  const handleDeleteReview = async (reviewId: string): Promise<void> => {
    if (isVerifiedAdmin) {
      await deleteReviewFromCloud(reviewId);
    }
    setReviews((prev) => prev.filter((r) => r.id !== reviewId));
  };

  const handleCustomerSubmitReview = async (newReview: Review): Promise<void> => {
    const safeReview: Review = {
      ...newReview,
      verifiedBuyer: false,
      isVisible: true,
    };
    await submitPublicReviewToCloud(safeReview);
    setReviews((prev) => [safeReview, ...prev.filter((r) => r.id !== safeReview.id)]);
  };

  const handleUpdateOrderStatus = async (
    orderId: string,
    newStatus: OrderStatus,
    trackingNumber?: string
  ): Promise<void> => {
    const target = orders.find((o) => o.id === orderId);
    const nextTracking =
      trackingNumber !== undefined ? trackingNumber.trim() : target?.trackingNumber;
    if (isVerifiedAdmin) {
      await updateOrderStatusInCloud(orderId, newStatus, nextTracking, {
        city: target?.customer?.city,
        total: target?.total,
        createdAt: target?.createdAt,
      });
    }
    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId
          ? { ...o, status: newStatus, ...(nextTracking ? { trackingNumber: nextTracking } : {}) }
          : o
      )
    );
  };

  const handleAddCoupon = async (newCoupon: Coupon): Promise<void> => {
    const code = sanitizeCouponCode(newCoupon.code);
    if (!code) {
      throw new Error('كود الخصم يجب أن يحتوي على حروف إنجليزية أو أرقام (مثال: SARA25).');
    }
    const normalizedCoupon: Coupon = { ...newCoupon, code };
    if (isVerifiedAdmin) {
      await saveCouponToCloud(normalizedCoupon);
    }
    setCoupons((prev) => {
      const filtered = prev.filter((c) => c.code.toUpperCase() !== code);
      return [...filtered, normalizedCoupon];
    });
  };

  const handleDeleteCoupon = async (code: string): Promise<void> => {
    if (isVerifiedAdmin) {
      await deleteCouponFromCloud(code);
    }
    const normalized = sanitizeCouponCode(code);
    setCoupons((prev) =>
      prev.filter(
        (c) =>
          c.code.trim() !== code.trim() &&
          sanitizeCouponCode(c.code) !== normalized
      )
    );
    if (
      appliedCoupon &&
      (appliedCoupon.code.trim() === code.trim() ||
        sanitizeCouponCode(appliedCoupon.code) === normalized)
    ) {
      setAppliedCoupon(null);
    }
  };

  const handleSyncAllToCloud = async () => {
    if (!isVerifiedAdmin) return;
    setIsCloudSyncing(true);
    try {
      await publishFullStoreSnapshotToCloud(products, settings, coupons, expenses, reviews);
      cloudHasStoreConfigRef.current = true;
      setCloudHasStoreConfig(true);
      markProductsSynced();
      setCloudSyncNotice('تمت مزامنة ونشر كافة القضايا والشعار والإعدادات للزباين بنجاح!');
      setTimeout(() => setCloudSyncNotice(null), 4000);
    } finally {
      setIsCloudSyncing(false);
    }
  };

  const handleLookupCloudOrder = async (orderId: string): Promise<Order | null> => {
    const tracking = await lookupOrderTrackingFromCloud(orderId);
    if (!tracking) return null;
    return {
      id: tracking.orderId,
      createdAt: tracking.createdAt,
      customer: {
        fullName: 'عميل متجر ملف قضية',
        phone: '',
        email: '',
        city: tracking.city,
        shippingCompany: 'asyad_express'
      },
      items: [],
      subtotal: tracking.total,
      discount: 0,
      shippingCost: 0,
      vat: 0,
      total: tracking.total,
      paymentMethod: 'thawani',
      paymentStatus: 'paid',
      status: tracking.status,
      trackingNumber: tracking.trackingNumber
    };
  };

  // Filtered & Sorted Products
  const filteredProducts = products.filter((p) => {
    if (p.isHidden) return false;
    // Search query
    const matchesQuery = 
      p.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.summary.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.difficulty.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.tags.some(t => t.toLowerCase().includes(searchQuery.toLowerCase()));

    if (!matchesQuery) return false;

    // Category filter (supports built-in smart filters AND explicit custom category assignment)
    if (activeCategory !== 'all') {
      const matchesExplicitCategory = Boolean(p.categoryIds?.includes(activeCategory));
      if (activeCategory === 'physical') {
        if (p.type !== 'physical' && !matchesExplicitCategory) return false;
      } else if (activeCategory === 'digital') {
        if (p.type !== 'digital' && !matchesExplicitCategory) return false;
      } else if (activeCategory === 'bestseller') {
        if (!p.isBestSeller && !matchesExplicitCategory) return false;
      } else if (activeCategory === 'expert') {
        if (p.difficulty !== 'محترف' && p.difficulty !== 'عبقري' && !matchesExplicitCategory) return false;
      } else if (activeCategory === 'beginner') {
        if (p.difficulty !== 'مبتدئ' && p.difficulty !== 'متوسط' && !matchesExplicitCategory) return false;
      } else {
        if (!matchesExplicitCategory) return false;
      }
    }

    return true;
  }).sort((a, b) => (b.isBestSeller ? 1 : 0) - (a.isBestSeller ? 1 : 0));

  const bestSellerProducts = React.useMemo(() => {
    const visibleProducts = products.filter((p) => !p.isHidden);
    const marked = visibleProducts.filter(
      (p) => p.isBestSeller || p.productBadge === 'bestseller' || p.productBadge === 'hot'
    );
    const pool = marked.length > 0 ? marked : visibleProducts;
    return pool.slice(0, 3);
  }, [products]);

  const totalCartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  const activeThemeId = settings.activeThemeId || 'kushk_classic';
  const activeTemplate = React.useMemo(
    () => STORE_TEMPLATES.find((t) => t.id === activeThemeId) || STORE_TEMPLATES[0],
    [activeThemeId]
  );

  const productGridClass = React.useMemo(() => {
    if (activeThemeId === 'noir_luxury') return 'grid grid-cols-1 md:grid-cols-2 gap-6';
    if (activeThemeId === 'editorial_calm') return 'grid grid-cols-1 lg:grid-cols-2 gap-5';
    if (activeThemeId === 'modern_bright') return 'grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4';
    return 'grid grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6';
  }, [activeThemeId]);

  const storefrontThemeStyle = React.useMemo(() => {
    const headingFontStack =
      FONT_OPTIONS.find((f) => f.id === settings.headingFont)?.stack ||
      FONT_OPTIONS.find((f) => f.id === activeTemplate.headingFont)?.stack ||
      FONT_OPTIONS[0].stack;
    const bodyFontStack =
      FONT_OPTIONS.find((f) => f.id === settings.bodyFont)?.stack ||
      FONT_OPTIONS.find((f) => f.id === activeTemplate.bodyFont)?.stack ||
      FONT_OPTIONS[2].stack;

    return {
      '--kshk-primary': settings.primaryColor || activeTemplate.primaryColor,
      '--kshk-primary-hover': settings.primaryDark || activeTemplate.primaryDark,
      '--kshk-bg': activeTemplate.bgColor,
      '--kshk-fg': activeTemplate.fgColor,
      '--kshk-muted': activeTemplate.mutedColor,
      '--kshk-border': activeTemplate.borderColor,
      '--kshk-surface': activeTemplate.surfaceColor,
      '--font-heading': headingFontStack,
      '--font-arabic': bodyFontStack,
      fontFamily: bodyFontStack,
    } as React.CSSProperties;
  }, [activeTemplate, settings.primaryColor, settings.primaryDark, settings.headingFont, settings.bodyFont]);

  // Check for Maintenance Mode on public storefront only
  if (settings.maintenanceMode && !isMaintenanceBypassed && currentView !== 'admin') {
    return (
      <MaintenanceBanner
        settings={settings}
        onBypass={() => setIsMaintenanceBypassed(true)}
      />
    );
  }

  // Strictly isolated Admin Panel view (/admin) — no customer storefront header/footer or links
  if (currentView === 'admin' && !isStrictStorefrontPath()) {
    return (
      <div className="min-h-screen bg-[#faf8f6] text-stone-900 flex flex-col font-sans selection:bg-red-800 selection:text-white">
        <OfflineIndicator />
        <Suspense
          fallback={
            <div className="min-h-screen flex items-center justify-center bg-[#faf8f6] text-stone-700 text-sm font-bold">
              جاري تحميل لوحة التحكم...
            </div>
          }
        >
          <AdminDashboard
            products={products}
            orders={orders}
            coupons={coupons}
            reviews={reviews}
            settings={settings}
            expenses={expenses}
            customers={customers}
            sallaApps={sallaApps}
            onUpdateSettings={handleUpdateSettings}
            onAddProduct={handleAddProduct}
            onUpdateProduct={handleUpdateProduct}
            onDeleteProduct={handleDeleteProduct}
            onDeleteAllProducts={handleDeleteAllProducts}
            onUpdateOrderStatus={handleUpdateOrderStatus}
            onAddCoupon={handleAddCoupon}
            onDeleteCoupon={handleDeleteCoupon}
            onAddExpense={handleAddExpense}
            onDeleteExpense={handleDeleteExpense}
            onAddReview={handleAddReview}
            onUpdateReview={handleUpdateReview}
            onDeleteReview={handleDeleteReview}
            onViewInvoice={(order) => setActiveInvoiceOrder(order)}
            onToggleSallaApp={(id) => {
              setSallaApps(prev => prev.map(a => a.id === id ? { ...a, isInstalled: !a.isInstalled } : a));
            }}
            onReturnToStore={() => {
              try {
                if (window.location.pathname !== '/') {
                  window.history.pushState({}, '', '/');
                }
              } catch {}
              setCurrentView('store');
            }}
            onResetAllData={handleResetAllData}
            onImportData={handleImportData}
            authReady={authReady}
            merchantEmail={firebaseUser?.email || null}
            isVerifiedAdmin={isVerifiedAdmin}
            onSignInMerchant={() => signInMerchantWithGoogle()}
            onSignOutMerchant={() => signOutMerchant()}
            onSyncAllToCloud={handleSyncAllToCloud}
            isCloudSyncing={isCloudSyncing}
            cloudSyncNotice={cloudSyncNotice}
            cloudHasStoreConfig={cloudHasStoreConfig}
            onVerifyThawaniOrder={handleVerifyThawaniOrder}
          />
        </Suspense>

        <InvoiceModal
          isOpen={Boolean(activeInvoiceOrder)}
          onClose={() => setActiveInvoiceOrder(null)}
          order={activeInvoiceOrder}
          settings={settings}
          products={products}
        />
      </div>
    );
  }

  return (
    <div
      style={storefrontThemeStyle}
      className="min-h-screen bg-[var(--kshk-bg)] text-[var(--kshk-fg)] flex flex-col selection:bg-[var(--kshk-primary)] selection:text-white transition-colors duration-200"
    >

      {/* Public Storefront Header (Zero Admin Links) */}
      <Header
        settings={settings}
        cartCount={totalCartCount}
        wishlistCount={wishlist.length}
        onOpenCart={() => setIsCartOpen(true)}
        onOpenWishlist={() => setIsWishlistOpen(true)}
        currentView={currentView}
        onChangeView={(view) => {
          if (view === 'tracker') {
            setIsTrackerOpen(true);
          } else if (view !== 'admin') {
            setCurrentView(view);
          }
        }}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        activeCategory={activeCategory}
        onSelectCategory={(cat) => {
          setActiveCategory(cat);
          if (currentView !== 'store') {
            setCurrentView('store');
          }
          setTimeout(() => {
            document.getElementById('cases-catalog')?.scrollIntoView({ behavior: 'smooth' });
          }, 60);
        }}
      />

      {/* Storefront Homepage */}
      <main className="flex-1 space-y-12 sm:space-y-14">
          
          {/* Top Store Banner */}
          {settings.sections?.showBanner !== false && (
            <StoreBanner
              settings={settings}
              bestSellerProduct={bestSellerProducts[0] || products[0]}
              onSelectProduct={(p) => setSelectedProduct(p)}
              isQuickEdit={false}
              onExploreCases={() => {
                const el = document.getElementById('cases-catalog');
                el?.scrollIntoView({ behavior: 'smooth' });
              }}
            />
          )}

          {/* Best Sellers Section ("اختيار المحققين الأول") directly under Top Banner */}
          {settings.sections?.showBestSellers !== false && bestSellerProducts.length > 0 && (
            <section id="best-sellers" className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[var(--kshk-border)] pb-4">
                <div>
                  <h2 className="font-heading text-2xl sm:text-3xl font-bold tracking-tight text-[var(--kshk-fg)]">
                    الأكثر مبيعاً
                  </h2>
                </div>
              </div>

              <div className={productGridClass}>
                {bestSellerProducts.map((product) => (
                  <ProductCard
                    key={`bestseller-${product.id}`}
                    product={product}
                    themeId={activeThemeId}
                    onAddToCart={(p) => handleAddToCart(p, 1)}
                    onSelectProduct={(p) => setSelectedProduct(p)}
                    isQuickEdit={false}
                    isFavorite={wishlist.includes(product.id)}
                    onToggleFavorite={(id) => {
                      setWishlist((prev) =>
                        prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
                      );
                    }}
                    currencySymbol={settings.currencySymbol || 'ر.ع'}
                    useNewOmaniRialSymbol={settings.useNewOmaniRialSymbol !== false}
                  />
                ))}
              </div>
            </section>
          )}

          {/* Catalog & Cases Grid Section */}
          {settings.sections?.showCatalog !== false && (
            <section id="cases-catalog" className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6 scroll-mt-28">
              
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[var(--kshk-border)] pb-4">
                <div>
                  <h2 className="font-heading text-2xl sm:text-3xl font-bold tracking-tight text-[var(--kshk-fg)]">
                    اختر قضيتك وابدأ التحقيق
                  </h2>
                </div>
              </div>

              {/* Segmented Filter Bar */}
              {(settings.categories || []).filter((c) => c.isActive !== false).length > 0 && (
                <div className="flex items-center gap-1.5 p-1 bg-[var(--kshk-surface)] border border-[var(--kshk-border)] rounded-lg overflow-x-auto no-scrollbar w-fit max-w-full">
                  {(settings.categories || [])
                    .filter((c) => c.isActive !== false)
                    .map((cat) => (
                      <button
                        key={`catalog-cat-${cat.id}`}
                        type="button"
                        onClick={() => setActiveCategory(cat.id)}
                        className={`px-3.5 py-2 rounded-md text-xs whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                          activeCategory === cat.id
                            ? 'bg-[var(--kshk-bg)] text-[var(--kshk-fg)] font-bold shadow-xs'
                            : 'text-[var(--kshk-muted)] hover:text-[var(--kshk-fg)] font-medium'
                        }`}
                      >
                        {cat.label}
                      </button>
                    ))}
                </div>
              )}

              {/* Products Grid */}
              {isProductsLoading && products.length === 0 ? (
                <div className={productGridClass}>
                  {[0, 1, 2].map((skeletonIdx) => (
                    <div
                      key={`product-skeleton-${skeletonIdx}`}
                      className="rounded-xl border border-[var(--kshk-border)] bg-[var(--kshk-surface)] overflow-hidden animate-pulse"
                    >
                      <div className="aspect-square bg-stone-200/70" />
                      <div className="p-4 space-y-2.5">
                        <div className="h-4 bg-stone-200/70 rounded w-3/4" />
                        <div className="h-3 bg-stone-200/70 rounded w-1/2" />
                        <div className="h-9 bg-stone-200/70 rounded-lg w-full mt-3" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : cloudQuotaExceeded && products.length === 0 ? (
                <div className="py-16 px-6 text-center space-y-3 bg-[var(--kshk-surface)] rounded-xl border border-amber-300/60">
                  <h3 className="font-heading text-base font-bold text-[var(--kshk-fg)]">
                    تعذر تحميل أحدث القضايا مؤقتاً
                  </h3>
                  <p className="text-xs text-[var(--kshk-muted)] max-w-md mx-auto leading-relaxed">
                    وصلت قاعدة البيانات إلى الحد اليومي المجاني للقراءة. ستعود القضايا للظهور تلقائياً بعد إعادة التعيين اليومية أو ترقية الباقة.
                  </p>
                </div>
              ) : filteredProducts.length === 0 ? (
                <div className="py-16 text-center space-y-3 bg-[var(--kshk-surface)] rounded-xl border border-[var(--kshk-border)]">
                  <div className="w-12 h-12 rounded-full bg-[var(--kshk-bg)] border border-[var(--kshk-border)] flex items-center justify-center text-[var(--kshk-muted)] mx-auto">
                    <Filter className="w-5 h-5" />
                  </div>
                  <h3 className="font-heading text-base font-bold text-[var(--kshk-fg)]">لا توجد قضايا تطابق بحثك</h3>
                  <p className="text-xs text-[var(--kshk-muted)]">جرب البحث بكلمات مختلفة أو إزالة الفلاتر</p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setActiveCategory('all');
                    }}
                    className="px-4 py-2 rounded-lg bg-[var(--kshk-primary)] hover:bg-[var(--kshk-primary-hover)] text-white font-semibold text-xs transition-colors cursor-pointer"
                  >
                    إعادة ضبط البحث
                  </button>
                </div>
              ) : (
                <div className={productGridClass}>
                  {filteredProducts.map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      themeId={activeThemeId}
                      onAddToCart={(p) => handleAddToCart(p, 1)}
                      onSelectProduct={(p) => setSelectedProduct(p)}
                      isQuickEdit={false}
                      isFavorite={wishlist.includes(product.id)}
                      onToggleFavorite={(id) => {
                        setWishlist(prev => 
                          prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
                        );
                      }}
                      currencySymbol={settings.currencySymbol || 'ر.ع'}
                      useNewOmaniRialSymbol={settings.useNewOmaniRialSymbol !== false}
                    />
                  ))}
                </div>
              )}

            </section>
          )}

          {/* Compact Swipeable & Auto-Scrolling Customer Reviews Carousel + Star/Emoji Input */}
          {settings.sections?.showReviews !== false && (
            <ReviewsCarousel
              reviews={reviews}
              products={products}
              onSubmitReview={handleCustomerSubmitReview}
            />
          )}

          {/* Storefront FAQs */}
          {settings.sections?.showFaq !== false && (
            <FaqSection faqs={settings.faqs || []} settings={settings} />
          )}

          {/* Storefront Feature Band */}
          <TrustBadgesBar settings={settings} />

        </main>

      {/* Store Footer (Zero Admin Links) */}
      <Footer
        settings={settings}
        onOpenTracker={() => setIsTrackerOpen(true)}
      />

      {/* Welcome Offer Card Modal + Right-Side Floating "اكتشف القضية" Button */}
      {(cloudHasStoreConfig || isDevicePreview || forcePreviewWelcome) && (
        <WelcomeOfferModal
          settings={settings}
          isPreviewDevice={isDevicePreview}
          forceShowOffer={forcePreviewWelcome}
          isAdminView={false}
          isQuickEdit={false}
          onApplyCoupon={handleApplyCoupon}
        />
      )}

      {/* Modals & Overlays */}
      {selectedProduct && (
        <ProductModal
          product={selectedProduct}
          allProducts={products}
          reviews={reviews}
          settings={settings}
          onSelectProduct={(p) => setSelectedProduct(p)}
          onSubmitReview={handleCustomerSubmitReview}
          onClose={() => setSelectedProduct(null)}
          onAddToCart={(p, qty) => {
            handleAddToCart(p, qty);
            setSelectedProduct(null);
          }}
          onBuyNow={handleBuyNow}
        />
      )}

      {/* Cart Drawer */}
      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        items={cart}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveFromCart}
        onProceedToCheckout={() => {
          setIsCartOpen(false);
          setIsCheckoutOpen(true);
        }}
        settings={settings}
        appliedCoupon={appliedCoupon}
        onApplyCoupon={handleApplyCoupon}
        onRemoveCoupon={handleRemoveCoupon}
      />

      {/* Non-blocking Added-to-Cart Toast */}
      {cartToastTitle && !isCartOpen && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 pointer-events-none px-3 w-full max-w-sm flex justify-center animate-in fade-in slide-in-from-bottom-3 duration-200">
          <div className="pointer-events-auto flex items-center justify-between gap-3 bg-stone-900 text-white px-3.5 py-2.5 rounded-xl shadow-xl border border-white/10 text-xs w-full">
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-5 h-5 rounded-full bg-emerald-500 text-white flex items-center justify-center shrink-0">
                <Check className="w-3 h-3" />
              </span>
              <span className="font-bold truncate">تمت إضافة «{cartToastTitle}» للسلة</span>
            </div>
            <button
              type="button"
              onClick={() => {
                setCartToastTitle(null);
                setIsCartOpen(true);
              }}
              className="px-2.5 py-1 rounded-lg bg-white text-stone-900 hover:bg-stone-100 font-black text-[11px] flex items-center gap-1 shrink-0 cursor-pointer"
            >
              <ShoppingBag className="w-3 h-3" />
              <span>السلة</span>
            </button>
          </div>
        </div>
      )}

      {thawaniReturnBanner && (
        <div
          className={`fixed top-4 left-1/2 -translate-x-1/2 z-50 max-w-md w-[92%] px-4 py-3 rounded-2xl shadow-xl border text-xs font-bold flex items-center justify-between gap-3 ${
            thawaniReturnBanner.type === 'verifying'
              ? 'bg-emerald-900 text-white border-emerald-700'
              : thawaniReturnBanner.type === 'cancelled'
              ? 'bg-amber-50 text-amber-900 border-amber-300'
              : 'bg-red-50 text-red-900 border-red-300'
          }`}
        >
          <span>{thawaniReturnBanner.message}</span>
          {thawaniReturnBanner.type !== 'verifying' && (
            <button
              type="button"
              onClick={() => setThawaniReturnBanner(null)}
              className="px-2 py-0.5 rounded-lg bg-black/10 hover:bg-black/20 text-[11px] cursor-pointer shrink-0"
            >
              إغلاق
            </button>
          )}
        </div>
      )}

      {/* Checkout Modal */}
      <CheckoutModal
        isOpen={isCheckoutOpen}
        onClose={() => {
          setIsCheckoutOpen(false);
          setExternalSuccessOrder(null);
        }}
        items={cart}
        settings={settings}
        appliedCoupon={appliedCoupon}
        onApplyCoupon={handleApplyCoupon}
        onRemoveCoupon={handleRemoveCoupon}
        onCompleteOrder={handleOrderCompleted}
        onViewInvoice={(ord) => setActiveInvoiceOrder(ord)}
        externalSuccessOrder={externalSuccessOrder}
      />

      {/* Official Tax Invoice Modal PDF */}
      <InvoiceModal
        isOpen={Boolean(activeInvoiceOrder)}
        onClose={() => setActiveInvoiceOrder(null)}
        order={activeInvoiceOrder}
        settings={settings}
        products={products}
      />

      {/* Order Tracker Modal */}
      <OrderTrackerModal
        isOpen={isTrackerOpen}
        onClose={() => setIsTrackerOpen(false)}
        orders={orders}
        settings={settings}
        initialQuery={trackerInitialQuery}
        onLookupCloudOrder={handleLookupCloudOrder}
      />

      {/* Wishlist Modal */}
      <WishlistModal
        isOpen={isWishlistOpen}
        onClose={() => setIsWishlistOpen(false)}
        wishlistIds={wishlist}
        products={products}
        settings={settings}
        onRemoveFromWishlist={(id) => setWishlist(prev => prev.filter(x => x !== id))}
        onAddToCart={(p) => handleAddToCart(p, 1)}
        onSelectProduct={(p) => setSelectedProduct(p)}
      />

      <OfflineIndicator />
    </div>
  );
}
