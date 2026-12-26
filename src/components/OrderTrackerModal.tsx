import React, { useState, useEffect } from 'react';
import { Order, StoreSettings } from '../types/store';
import { PriceDisplay } from './OmaniRialSymbol';
import { 
  X, 
  Search, 
  PackageCheck, 
  Truck, 
  Clock, 
  CheckCircle2, 
  ShieldCheck, 
  DownloadCloud,
  MapPin,
  ExternalLink,
  Copy,
  Check
} from 'lucide-react';

interface OrderTrackerModalProps {
  isOpen: boolean;
  onClose: () => void;
  orders: Order[];
  settings?: StoreSettings;
  initialQuery?: string;
  onLookupCloudOrder?: (orderId: string) => Promise<Order | null>;
}

export const OrderTrackerModal: React.FC<OrderTrackerModalProps> = ({
  isOpen,
  onClose,
  orders,
  settings,
  initialQuery,
  onLookupCloudOrder
}) => {
  const [query, setQuery] = useState(initialQuery || '');
  const [searchedOrder, setSearchedOrder] = useState<Order | null>(orders[0] || null);
  const [errorMsg, setErrorMsg] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [copiedWaybill, setCopiedWaybill] = useState(false);

  const performLookup = async (rawQuery: string) => {
    setErrorMsg('');
    const clean = rawQuery.trim().replace('#', '').toUpperCase();
    if (!clean) return;

    const foundLocal = orders.find(
      o => o.id.toUpperCase() === clean || 
           o.id.toUpperCase() === `SA-${clean}` || 
           o.customer.phone.includes(clean)
    );

    const lookupOrderId = foundLocal ? foundLocal.id : clean;

    if (onLookupCloudOrder) {
      setIsSearching(true);
      try {
        const cloudMatch = await onLookupCloudOrder(lookupOrderId);
        if (cloudMatch) {
          setSearchedOrder(
            foundLocal
              ? {
                  ...foundLocal,
                  status: cloudMatch.status,
                  trackingNumber: cloudMatch.trackingNumber || foundLocal.trackingNumber,
                }
              : cloudMatch
          );
          setIsSearching(false);
          return;
        }
      } catch {
        // fallback to local order below
      } finally {
        setIsSearching(false);
      }
    }

    if (foundLocal) {
      setSearchedOrder(foundLocal);
      return;
    }

    setErrorMsg('لم يتم العثور على طلب بهذا الرقم. تأكد من إدخال رقم الطلب الصحيح (مثال: OM-4821).');
  };

  useEffect(() => {
    if (!isOpen) return;
    if (initialQuery) {
      setQuery(initialQuery);
      void performLookup(initialQuery);
    } else if (orders[0]?.id) {
      void performLookup(orders[0].id);
    }
  }, [isOpen, initialQuery]);

  if (!isOpen) return null;

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    await performLookup(query);
  };

  const steps = [
    { key: 'new', label: 'تم استلام الطلب وتأكيد السداد', desc: 'تم حجز ملفات القضية وتجهيز كود التحريز' },
    { key: 'processing', label: 'جاري فحص الأدلة وتجهيز الصندوق', desc: 'ختم وثائق التحقيق ووضع الشمع الأحمر' },
    { key: 'shipped', label: 'تم التسليم لشركة الشحن', desc: 'الشحنة في طريقها لمدينتك عبر الناقل المعتمد' },
    { key: 'delivered', label: 'تم التوصيل بنجاح', desc: 'تم استلام ملف القضية وبدء التحقيق' }
  ];

  const getStepStatus = (stepKey: string, currentStatus: string) => {
    if (currentStatus === 'cancelled') return 'upcoming';
    const orderLevels: Record<string, number> = {
      'new': 1,
      'processing': 2,
      'shipped': 3,
      'delivered': 4,
      'cancelled': 0
    };
    const currentLevel = orderLevels[currentStatus] || 1;
    const thisLevel = orderLevels[stepKey] || 1;

    if (currentLevel > thisLevel) return 'completed';
    if (currentLevel === thisLevel) return 'current';
    return 'upcoming';
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-200">
      
      <div className="relative w-full max-w-xl bg-white border border-stone-200 rounded-3xl overflow-hidden shadow-2xl text-stone-900 max-h-[92vh] flex flex-col">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-stone-200 bg-stone-50 shrink-0">
          <div className="flex items-center gap-2">
            <PackageCheck className="w-5 h-5 text-red-800" />
            <h3 className="font-black text-base text-stone-900">تتبع حالة طلبك وشحنتك</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1">
          
          {/* Search Box */}
          <form onSubmit={handleSearch} className="space-y-2">
            <label className="block text-xs font-semibold text-stone-600">
              أدخل رقم الطلب (مثال: OM-9841) أو رقم الجوال:
            </label>
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 absolute right-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
                <input
                  type="text"
                  placeholder="OM-XXXX أو 9XXXXXXX"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  className="w-full bg-white border border-stone-300 rounded-xl pr-10 pl-3 py-2 text-xs text-stone-900 focus:outline-none focus:border-red-800 font-mono shadow-xs"
                />
              </div>
              <button
                type="submit"
                disabled={isSearching}
                className="px-4 py-2 rounded-xl bg-red-800 hover:bg-red-900 disabled:opacity-60 text-white font-black text-xs shadow-sm transition-colors cursor-pointer"
              >
                {isSearching ? 'جاري البحث...' : 'تتبع الآن'}
              </button>
            </div>
            {errorMsg && (
              <p className="text-[11px] text-red-600 font-medium">{errorMsg}</p>
            )}
          </form>

          {/* Searched Order Details */}
          {searchedOrder && (
            <div className="space-y-6">
              
              {/* Order Info Card */}
              <div className="p-4 rounded-2xl bg-[#faf8f6] border border-stone-200 space-y-3 shadow-xs">
                <div className="flex items-center justify-between border-b border-stone-200 pb-2.5">
                  <div>
                    <span className="text-[10px] text-stone-500 font-mono font-bold">رقم الطلب المعتمد</span>
                    <h4 className="text-base font-black text-red-800 font-mono">
                      #{searchedOrder.id}
                    </h4>
                  </div>
                  <div className="text-left">
                    <span className="text-[10px] text-stone-500 font-medium">تاريخ الشراء</span>
                    <div className="text-xs text-stone-700 font-mono font-bold">{searchedOrder.createdAt}</div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <span className="text-stone-500">العميل: </span>
                    <span className="font-bold text-stone-900">{searchedOrder.customer.fullName}</span>
                  </div>
                  <div>
                    <span className="text-stone-500">الوجهة / المدينة: </span>
                    <span className="font-bold text-stone-900">
                      {searchedOrder.customer.country ? `${searchedOrder.customer.country} — ` : ''}
                      {searchedOrder.customer.city}
                    </span>
                  </div>
                  <div>
                    <span className="text-stone-500">إجمالي الطلب: </span>
                    <span className="font-black text-red-800 tabular-nums">
                      <PriceDisplay
                        amount={searchedOrder.total}
                        decimals={3}
                        currencySymbol={settings?.currencySymbol || 'ر.ع'}
                        useNewSymbol={settings?.useNewOmaniRialSymbol !== false}
                        amountClassName="font-black text-red-800"
                        symbolClassName="w-3.5 h-3.5 text-red-800"
                      />
                    </span>
                  </div>
                  <div>
                    <span className="text-stone-500">وسيلة الشحن: </span>
                    <span className="font-bold text-stone-900 uppercase">{searchedOrder.customer.shippingCompany || 'شحن سريع'}</span>
                  </div>
                </div>

                {searchedOrder.trackingNumber && (
                  <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 flex items-center justify-between gap-2 text-xs">
                    <span className="text-stone-700 font-medium">رقم بوليصة التتبع:</span>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-red-800" dir="ltr">
                        {searchedOrder.trackingNumber}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(searchedOrder.trackingNumber || '');
                          setCopiedWaybill(true);
                          setTimeout(() => setCopiedWaybill(false), 2000);
                        }}
                        className="px-2 py-1 rounded-lg bg-white border border-red-200 hover:bg-red-100 text-red-800 text-[10px] font-bold flex items-center gap-1 cursor-pointer"
                      >
                        {copiedWaybill ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                        <span>{copiedWaybill ? 'تم النسخ' : 'نسخ'}</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Progress Timeline */}
              <div className="space-y-4">
                <h4 className="text-xs font-bold text-stone-600">مسار الشحنة وتحديثات التحريز:</h4>
                {searchedOrder.status === 'cancelled' && (
                  <div className="p-3 rounded-xl bg-red-50 border border-red-300 text-red-900 text-xs font-bold">
                    تم إلغاء هذا الطلب. إذا كان لديك أي استفسار، تواصل معنا عبر الواتساب.
                  </div>
                )}
                <div className="space-y-4 relative pr-2">
                  {/* Vertical connecting line */}
                  <div className="absolute right-4 top-2 bottom-2 w-0.5 bg-stone-200 pointer-events-none" />

                  {steps.map((st, idx) => {
                    const status = getStepStatus(st.key, searchedOrder.status);
                    return (
                      <div key={st.key} className="relative flex items-start gap-4">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 z-10 font-bold text-xs ${
                          status === 'completed'
                            ? 'bg-emerald-600 text-white'
                            : status === 'current'
                            ? 'bg-red-800 text-white animate-pulse ring-4 ring-red-800/20'
                            : 'bg-stone-100 text-stone-400 border border-stone-300'
                        }`}>
                          {status === 'completed' ? <CheckCircle2 className="w-4 h-4" /> : idx + 1}
                        </div>

                        <div className="flex-1 pt-0.5">
                          <h5 className={`text-xs font-bold ${
                            status === 'completed' ? 'text-emerald-700' :
                            status === 'current' ? 'text-red-800' : 'text-stone-400'
                          }`}>
                            {st.label}
                          </h5>
                          <p className="text-[11px] text-stone-500 mt-0.5">
                            {st.desc}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

            </div>
          )}

        </div>

      </div>
    </div>
  );
};
