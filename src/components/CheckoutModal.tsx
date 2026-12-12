import React, { useState, useEffect } from 'react';
import { 
  CartItem, 
  Coupon, 
  Order, 
  OrderCustomer, 
  StoreSettings,
  ShippingCountryZone
} from '../types/store';
import { 
  X, 
  Check, 
  ShieldCheck, 
  Truck, 
  CreditCard, 
  ArrowLeft, 
  DownloadCloud, 
  Lock,
  Phone,
  MessageCircle,
  Printer,
  Gift,
  Globe,
  ExternalLink,
  RefreshCw,
  Copy,
  Tag,
  FileText,
  Landmark,
  Upload
} from 'lucide-react';
import confetti from 'canvas-confetti';
import {
  formatBankAccountDisplay,
  formatBankIban,
  getEffectiveProductPrice,
  normalizeOmanWhatsappPhone
} from '../utils/productHelpers';
import { DEFAULT_SHIPPING_ZONES } from '../data/initialData';
import { PriceDisplay } from './OmaniRialSymbol';

interface CheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  items: CartItem[];
  settings: StoreSettings;
  appliedCoupon: Coupon | null;
  onApplyCoupon?: (code: string) => Promise<{ success: boolean; message: string }> | { success: boolean; message: string };
  onRemoveCoupon?: () => void;
  onCompleteOrder: (order: Order) => Promise<void> | void;
  onViewInvoice?: (order: Order) => void;
  externalSuccessOrder?: Order | null;
}

export const CheckoutModal: React.FC<CheckoutModalProps> = ({
  isOpen,
  onClose,
  items,
  settings,
  appliedCoupon,
  onApplyCoupon,
  onRemoveCoupon,
  onCompleteOrder,
  onViewInvoice,
  externalSuccessOrder
}) => {
  const [step, setStep] = useState<'info' | 'payment' | 'thawani_redirect' | 'success'>('info');
  
  // Active Shipping Zones (Country + Delivery Fee + Governorates)
  const activeShippingZones: ShippingCountryZone[] =
    settings.shippingZones && settings.shippingZones.length > 0
      ? settings.shippingZones.filter((z) => z.isActive !== false)
      : DEFAULT_SHIPPING_ZONES;

  // Customer info state
  const [country, setCountry] = useState<string>(() => activeShippingZones[0]?.countryName || 'سلطنة عُمان');
  const selectedZone =
    activeShippingZones.find((z) => z.countryName === country) || activeShippingZones[0] || DEFAULT_SHIPPING_ZONES[0];
  const isOman = selectedZone?.id === 'zone-oman' || country.includes('عُمان') || country.includes('عمان');

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [city, setCity] = useState<string>(() => activeShippingZones[0]?.governorates?.[0] || 'مسقط');
  const [customCity, setCustomCity] = useState('');
  const [address, setAddress] = useState('');
  const [orderNotes, setOrderNotes] = useState('');
  const [couponCodeInput, setCouponCodeInput] = useState('');
  const [couponFeedback, setCouponFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [isApplyingCoupon, setIsApplyingCoupon] = useState(false);

  // Dynamic shipping options depending on selected country zone
  const omanShippingOptions = [
    {
      id: selectedZone?.id || 'zone-oman',
      name: selectedZone?.carrierName || 'التوصيل داخل سلطنة عُمان',
      time: selectedZone?.estimatedDays || settings.deliveryDaysMuscat || '1-3 أيام عمل',
      fee: Number(selectedZone?.fee ?? settings.standardShippingFee ?? 2),
      freeAboveThreshold: true
    },
    ...(settings.enableAsyad !== false ? [{
      id: 'asyad_express',
      name: 'أسياد إكسبريس (بريد عُمان)',
      time: settings.deliveryDaysMuscat || '1-2 يوم عمل',
      fee: Number(settings.asyadFee ?? settings.standardShippingFee ?? 2),
      freeAboveThreshold: true
    }] : []),
    ...(settings.enableDalilee !== false ? [{
      id: 'dalilee',
      name: 'دليلي للتوصيل Dalilee',
      time: settings.deliveryDaysOther || 'تغطية شاملة لكل المحافظات',
      fee: Number(settings.dalileeFee ?? settings.standardShippingFee ?? 2.5),
      freeAboveThreshold: true
    }] : []),
    ...(settings.enableOtolocker !== false ? [{
      id: 'otolocker',
      name: 'خزائن أوتولكر الذكية',
      time: 'استلام ذاتي 24/7',
      fee: Number(settings.otolockerFee ?? 1.5),
      freeAboveThreshold: true
    }] : []),
    ...((settings.customShippingMethods || [])
      .filter((m) => m.isActive)
      .map((m) => ({
        id: m.id,
        name: m.name,
        time: `${m.estimatedDays}${m.regions ? ` · ${m.regions}` : ''}`,
        fee: Number(m.fee) || 0,
        freeAboveThreshold: m.freeAboveThreshold !== false
      })))
  ];

  const zoneShippingOptions = [
    {
      id: selectedZone.id,
      name: selectedZone.carrierName || `التوصيل إلى ${selectedZone.countryName}`,
      time: selectedZone.estimatedDays || '3 - 5 أيام عمل',
      fee: Number(selectedZone.fee ?? 0),
      freeAboveThreshold: Boolean(selectedZone.freeShippingThreshold && selectedZone.freeShippingThreshold > 0)
    }
  ];

  const availableShippingOptions = isOman ? omanShippingOptions : zoneShippingOptions;

  const fallbackCarrierId = availableShippingOptions[0]?.id || 'zone-oman';
  const [shippingPartner, setShippingPartner] = useState<string>(fallbackCarrierId);

  // Gift options state
  const [isGift, setIsGift] = useState(false);
  const [giftWrapSelected, setGiftWrapSelected] = useState(false);
  const [giftRecipientName, setGiftRecipientName] = useState('');
  const [giftMessage, setGiftMessage] = useState('');
  
  // Payment method state
  const [paymentMethod, setPaymentMethod] = useState<'bank_transfer' | 'thawani' | 'omannet' | 'applepay' | 'card' | 'cod'>(() => {
    if (settings.enableApplePay !== false) return 'applepay';
    if (settings.enableCards !== false) return 'card';
    return 'bank_transfer';
  });
  const [bankReference, setBankReference] = useState('');
  const [receiptFileName, setReceiptFileName] = useState('');
  const [receiptPreviewUrl, setReceiptPreviewUrl] = useState<string | null>(null);
  const [cardHolderName, setCardHolderName] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [cardFieldError, setCardFieldError] = useState<string | null>(null);
  const [copiedIban, setCopiedIban] = useState(false);
  const [copiedAccNum, setCopiedAccNum] = useState(false);
  const [copiedBankPhone, setCopiedBankPhone] = useState(false);
  const [copiedRef, setCopiedRef] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [completedOrder, setCompletedOrder] = useState<Order | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [downloadNotice, setDownloadNotice] = useState<string | null>(null);
  const [thawaniStatus, setThawaniStatus] = useState<{
    configured: boolean;
    mode: 'live' | 'uat';
    provider?: 'kushkpay' | 'thawani';
  } | null>(null);
  const [thawaniRedirectData, setThawaniRedirectData] = useState<{
    checkoutUrl: string;
    sessionId: string;
    order: Order;
    paymentChannel: 'applepay' | 'card';
    maskedCardLabel?: string;
  } | null>(null);
  const [isVerifyingThawani, setIsVerifyingThawani] = useState(false);

  const isApplePayDeviceSupported =
    typeof window !== 'undefined' &&
    ('ApplePaySession' in window || /iPhone|iPad|Macintosh/i.test(navigator.userAgent || ''));

  const cleanCardDigits = cardNumber.replace(/\D/g, '');
  const detectedCardBrand = cleanCardDigits.startsWith('4')
    ? 'Visa'
    : /^(5[1-5]|2[2-7])/.test(cleanCardDigits)
    ? 'Mastercard'
    : cleanCardDigits.startsWith('6') || cleanCardDigits.startsWith('9')
    ? 'OmanNet'
    : 'بطاقة بنكية';

  const formatCardNumberInput = (raw: string) => {
    const digits = raw.replace(/\D/g, '').slice(0, 16);
    return digits.replace(/(.{4})/g, '$1 ').trim();
  };

  const formatCardExpiryInput = (raw: string) => {
    const digits = raw.replace(/\D/g, '').slice(0, 4);
    if (digits.length >= 3) {
      return `${digits.slice(0, 2)}/${digits.slice(2)}`;
    }
    return digits;
  };

  const passesLuhnCheck = (digits: string): boolean => {
    if (digits.length < 13 || digits.length > 19) return false;
    let sum = 0;
    let shouldDouble = false;
    for (let i = digits.length - 1; i >= 0; i--) {
      let digit = parseInt(digits[i], 10);
      if (shouldDouble) {
        digit *= 2;
        if (digit > 9) digit -= 9;
      }
      sum += digit;
      shouldDouble = !shouldDouble;
    }
    return sum % 10 === 0;
  };

  const validateCardFields = (): string | null => {
    if (cardHolderName.trim().length < 3) {
      return 'يرجى إدخال اسم حامل البطاقة كما هو مكتوب على البطاقة.';
    }
    if (!passesLuhnCheck(cleanCardDigits)) {
      return 'رقم البطاقة غير صحيح. يرجى التأكد من الأرقام الـ 16 للبطاقة.';
    }
    const expMatch = /^(\d{2})\/(\d{2})$/.exec(cardExpiry.trim());
    if (!expMatch) {
      return 'يرجى إدخال تاريخ انتهاء البطاقة بصيغة شهر/سنة (مثال: 08/28).';
    }
    const expMonth = parseInt(expMatch[1], 10);
    const expYear = 2000 + parseInt(expMatch[2], 10);
    if (expMonth < 1 || expMonth > 12) {
      return 'شهر انتهاء البطاقة غير صالح.';
    }
    const now = new Date();
    if (expYear < now.getFullYear() || (expYear === now.getFullYear() && expMonth < now.getMonth() + 1)) {
      return 'البطاقة منتهية الصلاحية. يرجى استخدام بطاقة سارية.';
    }
    if (!/^\d{3,4}$/.test(cardCvv.trim())) {
      return 'يرجى إدخال رمز الأمان (CVV) المكون من 3 أو 4 أرقام خلف البطاقة.';
    }
    return null;
  };

  useEffect(() => {
    if (!isOpen) {
      setStep('info');
      setCompletedOrder(null);
      setThawaniRedirectData(null);
      setFormError(null);
      setCardFieldError(null);
      setCardNumber('');
      setCardExpiry('');
      setCardCvv('');
      setCardHolderName('');
      setReceiptFileName('');
      setReceiptPreviewUrl(null);
      setCustomCity('');
      setOrderNotes('');
      setCouponCodeInput('');
      setCouponFeedback(null);
      return;
    }
    if (externalSuccessOrder) {
      setCompletedOrder(externalSuccessOrder);
      setStep('success');
      return;
    }
    fetch('/api/thawani/status')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data && typeof data.configured === 'boolean') {
          setThawaniStatus({
            configured: data.configured,
            mode: data.mode === 'uat' ? 'uat' : 'live',
            provider: data.provider === 'kushkpay' ? 'kushkpay' : 'thawani',
          });
        }
      })
      .catch(() => {});
  }, [isOpen, externalSuccessOrder]);

  if (!isOpen) return null;

  // Calculations (using effective discounted prices)
  const subtotal = items.reduce((sum, item) => sum + getEffectiveProductPrice(item.product).currentPrice * item.quantity, 0);
  const totalQuantity = items.reduce((sum, item) => sum + item.quantity, 0);
  let discountAmount = 0;
  let discountLabel = '';

  if (appliedCoupon) {
    if (appliedCoupon.discountPercent) {
      discountAmount = (subtotal * appliedCoupon.discountPercent) / 100;
      discountLabel = `كوبون (${appliedCoupon.code} - ${appliedCoupon.discountPercent}%)`;
    } else if (appliedCoupon.discountAmount) {
      discountAmount = Math.min(subtotal, appliedCoupon.discountAmount);
      discountLabel = `كوبون (${appliedCoupon.code})`;
    }
  } else if (settings.storewideDiscountActive && settings.storewideDiscountPercent > 0) {
    discountAmount = (subtotal * settings.storewideDiscountPercent) / 100;
    discountLabel = `${settings.storewideDiscountLabel || 'خصم المتجر'} (${settings.storewideDiscountPercent}%)`;
  }

  // BOGO Offer calculation
  let bogoDiscount = 0;
  if (settings.enableBogo && totalQuantity >= (settings.bogoMinQuantity || 2)) {
    const allItemPrices: number[] = [];
    items.forEach(item => {
      const unitPrice = getEffectiveProductPrice(item.product).currentPrice;
      for (let i = 0; i < item.quantity; i++) {
        allItemPrices.push(unitPrice);
      }
    });
    allItemPrices.sort((a, b) => a - b);
    const freeItemPrice = allItemPrices[0] || 0;
    bogoDiscount = settings.bogoType === 'half_price' ? freeItemPrice * 0.5 : freeItemPrice;
  }

  const hasPhysical = items.some(i => i.product.type === 'physical');
  const selectedCarrier = availableShippingOptions.find((c) => c.id === shippingPartner) || availableShippingOptions[0];
  const zoneFreeThreshold = isOman
    ? (selectedZone?.freeShippingThreshold ?? settings.freeShippingThreshold ?? 15)
    : (selectedZone?.freeShippingThreshold ?? 0);
  const qualifiesFreeThreshold = isOman
    ? (selectedCarrier?.freeAboveThreshold !== false && zoneFreeThreshold > 0 && subtotal >= zoneFreeThreshold)
    : (zoneFreeThreshold > 0 && subtotal >= zoneFreeThreshold);
  const isFreeShipping = !hasPhysical || qualifiesFreeThreshold;
  const shippingFee = isFreeShipping
    ? 0
    : (selectedCarrier ? selectedCarrier.fee : Number(selectedZone?.fee ?? settings.standardShippingFee ?? 2));

  const giftWrapFee = (settings.enableGiftOptions !== false && isGift && settings.giftWrapEnabled !== false && giftWrapSelected)
    ? Math.max(0, Number(settings.giftWrapFee ?? 1.5))
    : 0;

  const codFee = (paymentMethod === 'cod' && settings.enableCod && isOman) ? (settings.codFee || 0) : 0;

  const vatEnabled = settings.vatEnabled !== false;
  const vatRate = typeof settings.vatRate === 'number' ? settings.vatRate : 0.05;
  const vatIncluded = settings.vatIncludedInPrices !== false;

  const preTaxTotal = Math.max(0, subtotal - (discountAmount + bogoDiscount) + shippingFee + giftWrapFee + codFee);
  const vatAmount = vatEnabled
    ? (vatIncluded ? (preTaxTotal * vatRate) / (1 + vatRate) : preTaxTotal * vatRate)
    : 0;
  const total = vatEnabled && !vatIncluded ? preTaxTotal + vatAmount : preTaxTotal;

  const handleProceedToPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || phone.length < 8 || !email.trim()) {
      setFormError('يرجى إكمال الاسم ورقم الهاتف الصحيح (8 أرقام على الأقل) والبريد الإلكتروني');
      return;
    }
    setFormError(null);
    setStep('payment');
  };

  const handleCopyIban = (iban: string) => {
    navigator.clipboard.writeText(iban);
    setCopiedIban(true);
    setTimeout(() => setCopiedIban(false), 2000);
  };

  const handleCopyAccountNumber = (accNum: string) => {
    navigator.clipboard.writeText(accNum);
    setCopiedAccNum(true);
    setTimeout(() => setCopiedAccNum(false), 2000);
  };

  const handleCopyBankPhone = (phoneVal: string) => {
    navigator.clipboard.writeText(phoneVal);
    setCopiedBankPhone(true);
    setTimeout(() => setCopiedBankPhone(false), 2000);
  };

  const bankTransferPhoneDisplay = (settings.bankTransferPhone || settings.whatsapp || settings.phone || '91234567').trim();
  const businessWhatsappDigits = normalizeOmanWhatsappPhone(settings.whatsapp || settings.supportWhatsapp || settings.phone || '96891234567');

  const handleApplyCouponInline = async () => {
    const clean = couponCodeInput.trim();
    if (!clean) {
      setCouponFeedback({ ok: false, text: 'أدخل كود الخصم أو بطاقة الهدية أولاً' });
      return;
    }
    if (!onApplyCoupon) return;
    setIsApplyingCoupon(true);
    setCouponFeedback(null);
    try {
      const res = await onApplyCoupon(clean);
      setCouponFeedback({ ok: res.success, text: res.message });
      if (res.success) {
        setCouponCodeInput('');
      }
    } finally {
      setIsApplyingCoupon(false);
    }
  };

  const isElectronicThawaniMethod =
    paymentMethod === 'thawani' ||
    paymentMethod === 'omannet' ||
    paymentMethod === 'applepay' ||
    paymentMethod === 'card';

  const handleVerifyThawaniNow = async () => {
    if (!thawaniRedirectData) return;
    setIsVerifyingThawani(true);
    setFormError(null);
    try {
      const res = await fetch('/api/thawani/verify-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: thawaniRedirectData.order.id,
          sessionId: thawaniRedirectData.sessionId,
        }),
      });
      const json = (await res.json().catch(() => null)) as
        | { paid?: boolean; paymentStatus?: string; invoice?: string; message?: string }
        | null;

      if (!res.ok || !json) {
        setFormError(json?.message || 'تعذر التحقق من حالة الدفع حالياً.');
        return;
      }

      if (json.paid) {
        const verifiedOrder: Order = {
          ...thawaniRedirectData.order,
          paymentStatus: 'paid',
          thawaniInvoiceId: json.invoice || thawaniRedirectData.order.thawaniInvoiceId,
        };
        try {
          localStorage.removeItem('case_file_pending_thawani');
        } catch {}
        await onCompleteOrder(verifiedOrder);
        setCompletedOrder(verifiedOrder);
        setStep('success');
        try {
          confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 } });
        } catch {}
      } else {
        setFormError('لم يكتمل السداد في صفحة الدفع بعد. يرجى إتمام الدفع عبر أبل باي أو بطاقة البنك ثم الضغط على زر التحقق.');
      }
    } catch {
      setFormError('تعذر الاتصال بالخادم للتحقق من الدفع.');
    } finally {
      setIsVerifyingThawani(false);
    }
  };

  const handleFinalPayment = async () => {
    setFormError(null);
    setCardFieldError(null);

    let safeMaskedCardTag: string | undefined;
    if (paymentMethod === 'card') {
      const validationErr = validateCardFields();
      if (validationErr) {
        setCardFieldError(validationErr);
        return;
      }
      safeMaskedCardTag = `${detectedCardBrand} •••• ${cleanCardDigits.slice(-4)}`;
    }

    setIsProcessing(true);

    try {
      const orderId = `OM-${Math.floor(100000 + Math.random() * 900000)}`;
      const carrierLabel = selectedCarrier?.name || shippingPartner;
      const trackingCode = hasPhysical 
        ? `${shippingPartner.replace(/[^a-zA-Z0-9]/g, '').slice(0, 6).toUpperCase() || 'OM'}-${Math.floor(10000000 + Math.random() * 90000000)}` 
        : undefined;

      const resolvedCity = (city === '__custom__' ? customCity.trim() : city.trim()) || selectedZone?.governorates?.[0] || 'مسقط';
      const baseOrder: Order = {
        id: orderId,
        createdAt: new Date().toISOString().replace('T', ' ').slice(0, 16),
        customer: {
          fullName: fullName.trim(),
          phone: phone.trim(),
          email: email.trim(),
          country: selectedZone?.countryName || country,
          city: resolvedCity,
          address: hasPhysical ? address.trim() : 'تسليم رقمي عبر البريد والواتساب',
          shippingCompany: hasPhysical ? carrierLabel : 'instant_digital'
        },
        items: items.map(i => ({
          productId: i.product.id,
          productTitle: i.product.title,
          quantity: i.quantity,
          price: Number(getEffectiveProductPrice(i.product).currentPrice.toFixed(3)),
          type: i.product.type,
          ...(i.product.type === 'digital'
            ? {
                ...(i.product.digitalDeliveryUrl ? { digitalDeliveryUrl: i.product.digitalDeliveryUrl } : {}),
                ...(i.product.digitalFileName ? { digitalFileName: i.product.digitalFileName } : {}),
                ...(i.product.downloadFileSize ? { downloadFileSize: i.product.downloadFileSize } : {}),
              }
            : {}),
        })),
        subtotal: Number(subtotal.toFixed(3)),
        discount: Number((discountAmount + bogoDiscount).toFixed(3)),
        shippingCost: Number(shippingFee.toFixed(3)),
        vat: Number(vatAmount.toFixed(3)),
        total: Number(total.toFixed(3)),
        paymentMethod,
        paymentStatus: 'pending',
        bankReferenceNumber:
          paymentMethod === 'card'
            ? safeMaskedCardTag
            : paymentMethod === 'applepay'
            ? 'Apple Pay'
            : [bankReference.trim(), receiptFileName ? `إيصال: ${receiptFileName}` : '']
                .filter(Boolean)
                .join(' · ') || undefined,
        status: hasPhysical ? 'processing' : 'new',
        trackingNumber: trackingCode,
        digitalDownloadTokens: items.filter(i => i.product.type === 'digital').map(i => `TOKEN-${i.product.id}-${Date.now()}`),
        isGift,
        giftRecipientName: isGift ? (giftRecipientName.trim() || undefined) : undefined,
        giftMessage: isGift && settings.giftMessageEnabled !== false ? (giftMessage.trim() || undefined) : undefined,
        giftWrapFee: isGift ? Number(giftWrapFee.toFixed(3)) : 0,
        orderNotes: orderNotes.trim() || undefined
      };

      if (isElectronicThawaniMethod) {
        const paymentChannel: 'applepay' | 'card' = paymentMethod === 'applepay' ? 'applepay' : 'card';
        const sessionRes = await fetch('/api/thawani/create-session', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            orderId,
            paymentChannel,
            totalOmr: Number(total.toFixed(3)),
            discountOmr: Number((discountAmount + bogoDiscount).toFixed(3)),
            shippingOmr: Number(shippingFee.toFixed(3)),
            giftWrapOmr: Number(giftWrapFee.toFixed(3)),
            customer: {
              fullName: baseOrder.customer.fullName,
              email: baseOrder.customer.email,
              phone: baseOrder.customer.phone,
            },
            items: items.map(i => ({
              title: i.product.title,
              quantity: i.quantity,
              unitAmountOmr: Number(getEffectiveProductPrice(i.product).currentPrice.toFixed(3)),
            })),
          }),
        });

        const sessionJson = (await sessionRes.json().catch(() => null)) as
          | { sessionId?: string; checkoutUrl?: string; error?: string; message?: string }
          | null;

        // Immediately clear raw sensitive card digits/CVV from client memory after submission attempt
        setCardNumber('');
        setCardExpiry('');
        setCardCvv('');

        if (!sessionRes.ok || !sessionJson?.sessionId || !sessionJson?.checkoutUrl) {
          setFormError(
            sessionJson?.message ||
              (paymentMethod === 'applepay'
                ? 'تعذر فتح جلسة أبل باي (Apple Pay) لأن مفاتيح بوابة الدفع غير مربوطة في الخادم بعد. يمكنك استخدام التحويل البنكي أدناه.'
                : 'تعذر الخصم المباشر من البطاقة لأن مفاتيح بوابة الدفع (ثواني / كشك باي) غير مربوطة في الخادم بعد. يمكنك استخدام التحويل البنكي لحساب المتجر.')
          );
          return;
        }

        const pendingOrder: Order = {
          ...baseOrder,
          paymentStatus: 'pending',
          thawaniSessionId: sessionJson.sessionId,
        };

        try {
          localStorage.setItem(
            'case_file_pending_thawani',
            JSON.stringify({
              order: pendingOrder,
              sessionId: sessionJson.sessionId,
              checkoutUrl: sessionJson.checkoutUrl,
            })
          );
        } catch {}

        await onCompleteOrder(pendingOrder);

        let isFramed = false;
        try {
          isFramed = window.top !== window.self;
        } catch {
          isFramed = true;
        }

        if (!isFramed) {
          window.location.assign(sessionJson.checkoutUrl);
          return;
        }

        setThawaniRedirectData({
          checkoutUrl: sessionJson.checkoutUrl,
          sessionId: sessionJson.sessionId,
          order: pendingOrder,
          paymentChannel,
          maskedCardLabel: safeMaskedCardTag,
        });
        setStep('thawani_redirect');
        return;
      }

      await onCompleteOrder(baseOrder);
      setCompletedOrder(baseOrder);
      setStep('success');

      try {
        confetti({
          particleCount: 100,
          spread: 70,
          origin: { y: 0.6 }
        });
      } catch {}
    } catch {
      setFormError('تعذر إرسال الطلب للسحابة حالياً. يرجى المحاولة مرة أخرى.');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/75 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-200">
      
      <div className="relative w-full max-w-2xl bg-white border border-stone-200 rounded-3xl overflow-hidden shadow-2xl text-stone-900 max-h-[94vh] flex flex-col">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-stone-200 bg-stone-50 shrink-0">
          <div className="flex items-center gap-2">
            <Lock className="w-4 h-4 text-red-800" />
            <h3 className="font-black text-base text-stone-900">
              {step === 'success' ? 'تم تأكيد طلبك بنجاح!' : 'إتمام الطلب - متجر ملف قضية عُمان'}
            </h3>
          </div>
          {step !== 'success' && (
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Step Indicator */}
        {step !== 'success' && (
          <div className="grid grid-cols-2 bg-stone-50 border-b border-stone-200 text-xs font-bold shrink-0">
            <div className={`py-3 text-center border-b-2 flex items-center justify-center gap-2 ${
              step === 'info' ? 'border-red-800 text-red-800' : 'border-transparent text-stone-500'
            }`}>
              <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${
                step === 'info' ? 'bg-red-800 text-white' : 'bg-stone-200 text-stone-600'
              }`}>1</span>
              <span>معلومات التواصل والطلب</span>
            </div>
            <div className={`py-3 text-center border-b-2 flex items-center justify-center gap-2 ${
              step === 'payment' || step === 'thawani_redirect' ? 'border-red-800 text-red-800' : 'border-transparent text-stone-500'
            }`}>
              <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${
                step === 'payment' || step === 'thawani_redirect' ? 'bg-red-800 text-white' : 'bg-stone-200 text-stone-600'
              }`}>2</span>
              <span>اختيار طريقة الدفع</span>
            </div>
          </div>
        )}

        {/* Body Content */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1">
          {formError && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs font-bold">
              {formError}
            </div>
          )}
          
          {/* STEP 1: Customer Information & Delivery */}
          {step === 'info' && (
            <form onSubmit={handleProceedToPayment} className="space-y-6">
              
              {/* Order Items Snapshot */}
              <div className="p-3.5 rounded-2xl bg-[#faf8f6] border border-stone-200 space-y-2">
                <span className="text-xs font-bold text-stone-600">ملخص القضايا المختارة ({items.length})</span>
                <div className="divide-y divide-stone-200">
                  {items.map((i) => (
                    <div key={i.product.id} className="py-2 flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <span className="text-stone-900 font-bold">{i.product.title}</span>
                        <span className="text-stone-500">×{i.quantity}</span>
                      </div>
                      <span className="text-red-800 font-black tabular-nums">
                        {(getEffectiveProductPrice(i.product).currentPrice * i.quantity).toFixed(3)} {settings.currencySymbol || 'ر.ع'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Customer Contact */}
              <div className="space-y-4">
                <h4 className="text-sm font-black text-stone-900 flex items-center gap-2">
                  <Phone className="w-4 h-4 text-red-800" />
                  <span>معلومات التواصل</span>
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-stone-600 font-semibold mb-1">الاسم *</label>
                    <input
                      type="text"
                      required
                      placeholder="مثال: سارة بنت سالم"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full bg-white border border-stone-300 rounded-xl px-3.5 py-2.5 text-xs text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-red-800"
                    />
                  </div>

                  <div>
                    <label className="block text-xs text-stone-600 font-semibold mb-1">الرقم / الواتساب *</label>
                    <div className="relative">
                      {isOman && (
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400 font-mono text-xs" dir="ltr">
                          +968
                        </span>
                      )}
                      <input
                        type="tel"
                        required
                        placeholder={isOman ? '9XXXXXXX أو 7XXXXXXX' : '+971 / +966 ...'}
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        className={`w-full bg-white border border-stone-300 rounded-xl px-3.5 py-2.5 ${isOman ? 'pl-14' : ''} text-xs text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-red-800 font-mono text-right`}
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-stone-600 font-semibold mb-1">البريد الإلكتروني (لاستلام الفاتورة وروابط الملفات) *</label>
                  <input
                    type="email"
                    required
                    placeholder="name@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-white border border-stone-300 rounded-xl px-3.5 py-2.5 text-xs text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-red-800 font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs text-stone-600 font-semibold mb-1 flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5 text-red-800" />
                    <span>ملاحظات الطلب (اختياري)</span>
                  </label>
                  <textarea
                    rows={2}
                    maxLength={500}
                    placeholder="أضف أي ملاحظات خاصة بطلبك أو وقت التوصيل المناسب..."
                    value={orderNotes}
                    onChange={(e) => setOrderNotes(e.target.value)}
                    className="w-full bg-white border border-stone-300 rounded-xl px-3.5 py-2 text-xs text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-red-800"
                  />
                </div>
              </div>

              {/* Shipping / Delivery Destination (Country + Fee + Governorates) */}
              {hasPhysical ? (
                <div className="space-y-4 border-t border-stone-200 pt-4">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <h4 className="text-sm font-black text-stone-900 flex items-center gap-2">
                      <Globe className="w-4 h-4 text-red-800" />
                      <span>الدولة ومبلغ التوصيل والمحافظة</span>
                    </h4>
                    <span className="text-[11px] font-black text-red-900 bg-red-50 border border-red-200 px-2.5 py-0.5 rounded-full">
                      {isFreeShipping
                        ? '✓ توصيل مجاني'
                        : `رسوم التوصيل: ${shippingFee.toFixed(3)} ${settings.currencySymbol || 'ر.ع'}`}
                    </span>
                  </div>

                  <div>
                    <label className="block text-xs text-stone-600 font-semibold mb-1">اختر الدولة *</label>
                    <select
                      value={selectedZone.countryName}
                      onChange={(e) => {
                        const nextZone =
                          activeShippingZones.find((z) => z.countryName === e.target.value) || activeShippingZones[0];
                        setCountry(nextZone.countryName);
                        setCity(nextZone.governorates?.[0] || '__custom__');
                        setCustomCity('');
                        setShippingPartner(nextZone.id);
                        const nextIsOman = nextZone.id === 'zone-oman' || nextZone.countryName.includes('عُمان');
                        if (!nextIsOman && paymentMethod === 'cod') {
                          setPaymentMethod(settings.enableBankTransfer !== false ? 'bank_transfer' : 'card');
                        }
                      }}
                      className="w-full bg-white border border-stone-300 rounded-xl px-3.5 py-2.5 text-xs font-bold text-stone-900 focus:outline-none focus:border-red-800"
                    >
                      {activeShippingZones.map((zone) => (
                        <option key={zone.id} value={zone.countryName}>
                          {zone.countryName} — {Number(zone.fee || 0) === 0 ? 'توصيل مجاني' : `التوصيل: ${Number(zone.fee || 0).toFixed(3)} ${settings.currencySymbol || 'ر.ع'}`}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs text-stone-600 font-semibold mb-1">
                        المحافظة / الإمارة / المنطقة في {selectedZone.countryName} *
                      </label>
                      {selectedZone.governorates && selectedZone.governorates.length > 0 ? (
                        <div className="space-y-2">
                          <select
                            value={selectedZone.governorates.includes(city) ? city : '__custom__'}
                            onChange={(e) => setCity(e.target.value)}
                            className="w-full bg-white border border-stone-300 rounded-xl px-3.5 py-2.5 text-xs font-bold text-stone-900 focus:outline-none focus:border-red-800"
                          >
                            {selectedZone.governorates.map((gov) => (
                              <option key={`${selectedZone.id}-${gov}`} value={gov}>{gov}</option>
                            ))}
                            <option value="__custom__">محافظة / مدينة أخرى (كتابة يدوية)</option>
                          </select>
                          {(!selectedZone.governorates.includes(city) || city === '__custom__') && (
                            <input
                              type="text"
                              required
                              placeholder={`اكتب اسم المدينة أو المحافظة في ${selectedZone.countryName}...`}
                              value={customCity}
                              onChange={(e) => setCustomCity(e.target.value)}
                              className="w-full bg-white border border-stone-300 rounded-xl px-3.5 py-2 text-xs text-stone-900 focus:outline-none focus:border-red-800"
                            />
                          )}
                        </div>
                      ) : (
                        <input
                          type="text"
                          required
                          placeholder={`اكتب اسم المحافظة أو المدينة في ${selectedZone.countryName}`}
                          value={city === '__custom__' ? customCity : city}
                          onChange={(e) => {
                            setCity(e.target.value);
                            setCustomCity(e.target.value);
                          }}
                          className="w-full bg-white border border-stone-300 rounded-xl px-3.5 py-2.5 text-xs text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-red-800"
                        />
                      )}
                    </div>

                    <div>
                      <label className="block text-xs text-stone-600 font-semibold mb-1">العنوان التفصيلي (الحي / الشارع / المبنى) *</label>
                      <input
                        type="text"
                        required
                        placeholder={isOman ? 'مثال: الموج مسقط، أو حي الخوير' : 'اسم الحي، الشارع، رقم البناية أو الرمز البريدي'}
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        className="w-full bg-white border border-stone-300 rounded-xl px-3.5 py-2.5 text-xs text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-red-800"
                      />
                    </div>
                  </div>

                  {/* Shipping Fee & Carrier Details */}
                  <div className="space-y-2 pt-1">
                    <label className="block text-xs text-stone-600 font-semibold">
                      {isOman ? 'خيارات التوصيل في سلطنة عُمان:' : `تفاصيل ومبلغ التوصيل إلى ${selectedZone.countryName}:`}
                    </label>
                    <div className={`grid grid-cols-1 ${availableShippingOptions.length > 1 ? 'sm:grid-cols-2' : ''} gap-2 text-xs`}>
                      {availableShippingOptions.map((carrier) => {
                        const effectiveFee = (carrier.freeAboveThreshold && zoneFreeThreshold > 0 && subtotal >= zoneFreeThreshold)
                          ? 0
                          : carrier.fee;
                        return (
                          <div
                            key={carrier.id}
                            onClick={() => setShippingPartner(carrier.id)}
                            className={`p-3 rounded-xl border cursor-pointer transition-all ${
                              shippingPartner === carrier.id
                                ? 'bg-red-50 border-red-800 text-stone-900 shadow-xs'
                                : 'bg-white border-stone-200 text-stone-700 hover:border-stone-300'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1">
                              <div className="font-bold text-stone-900">{carrier.name}</div>
                              <span className="text-[10px] font-black text-red-800 tabular-nums shrink-0">
                                {effectiveFee === 0 ? 'مجاني' : (
                                  <PriceDisplay
                                    amount={effectiveFee}
                                    decimals={3}
                                    currencySymbol={settings.currencySymbol || 'ر.ع'}
                                    useNewSymbol={settings.useNewOmaniRialSymbol !== false}
                                    symbolClassName="w-3 h-3 text-red-800"
                                  />
                                )}
                              </span>
                            </div>
                            <div className="text-[10px] text-stone-500 mt-0.5">{carrier.time}</div>
                          </div>
                        );
                      })}
                    </div>
                    {zoneFreeThreshold > 0 && subtotal < zoneFreeThreshold && (
                      <p className="text-[11px] text-emerald-700 font-bold">
                        💡 التوصيل إلى {selectedZone.countryName} مجاني للطلبات فوق {zoneFreeThreshold} ر.ع
                      </p>
                    )}
                  </div>
                </div>
              ) : (
                <div className="p-4 rounded-2xl bg-red-50 border border-red-200 flex items-start gap-3 text-xs text-stone-800">
                  <DownloadCloud className="w-5 h-5 text-red-800 shrink-0 mt-0.5" />
                  <div>
                    <h5 className="font-bold text-stone-900 mb-0.5">تسليم رقمي فوري وتلقائي</h5>
                    <p className="text-[11px] text-stone-600">
                      طلبك يحتوي على ملفات قضايا رقمية فقط. ستصلك روابط التحميل مباشرة عبر البريد الإلكتروني والواتساب العُماني فور إتمام الدفع.
                    </p>
                  </div>
                </div>
              )}

              {/* Coupon / Gift Card & Gift Option */}
              <div className="space-y-3 border-t border-stone-200 pt-4">
                <h4 className="text-sm font-black text-stone-900 flex items-center gap-2">
                  <Tag className="w-4 h-4 text-red-800" />
                  <span>كود خصم أو بطاقة هدية أو إهداء</span>
                </h4>

                {/* Coupon / Gift Card Box */}
                <div className="p-3.5 rounded-2xl bg-[#faf8f6] border border-stone-200 space-y-2">
                  <label className="block text-[11px] font-bold text-stone-700">
                    هل لديك كود خصم أو بطاقة هدية؟
                  </label>
                  {appliedCoupon ? (
                    <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs">
                      <span className="font-bold text-emerald-900">
                        ✓ تم تفعيل الكود: <strong className="font-mono">{appliedCoupon.code}</strong>
                        {appliedCoupon.discountPercent ? ` (${appliedCoupon.discountPercent}% خصم)` : ''}
                      </span>
                      {onRemoveCoupon && (
                        <button
                          type="button"
                          onClick={() => {
                            onRemoveCoupon();
                            setCouponFeedback(null);
                          }}
                          className="text-[11px] font-bold text-red-700 hover:underline cursor-pointer"
                        >
                          إزالة
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="أدخل كود الخصم أو بطاقة الهدية..."
                        value={couponCodeInput}
                        onChange={(e) => setCouponCodeInput(e.target.value)}
                        className="flex-1 bg-white border border-stone-300 rounded-xl px-3 py-2 text-xs font-mono uppercase text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-red-800"
                      />
                      <button
                        type="button"
                        onClick={handleApplyCouponInline}
                        disabled={isApplyingCoupon}
                        className="px-4 py-2 rounded-xl bg-stone-900 hover:bg-black text-white font-bold text-xs transition-colors cursor-pointer disabled:opacity-50 shrink-0"
                      >
                        {isApplyingCoupon ? 'جاري التحقق...' : 'تطبيق'}
                      </button>
                    </div>
                  )}
                  {couponFeedback && (
                    <p className={`text-[11px] font-bold ${couponFeedback.ok ? 'text-emerald-700' : 'text-red-700'}`}>
                      {couponFeedback.text}
                    </p>
                  )}
                </div>

                {/* Gift / Dedication Card */}
                {settings.enableGiftOptions !== false && (
                  <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200 space-y-3">
                    <label className="flex items-center justify-between cursor-pointer">
                      <div className="flex items-center gap-2 text-xs font-black text-amber-950">
                        <Gift className="w-4 h-4 text-red-800" />
                        <span>{settings.giftSectionLabel || 'إرسال هذا الطلب كهدية / إهداء 🎁'}</span>
                      </div>
                      <input
                        type="checkbox"
                        checked={isGift}
                        onChange={(e) => setIsGift(e.target.checked)}
                        className="accent-red-800 w-4 h-4"
                      />
                    </label>

                    {isGift && (
                      <div className="space-y-2.5 pt-2 border-t border-amber-200/80 text-xs">
                        <div>
                          <label className="block text-[11px] font-bold text-stone-700 mb-1">اسم المهدى إليه (المستلم):</label>
                          <input
                            type="text"
                            placeholder="مثال: مريم بنت سالم"
                            value={giftRecipientName}
                            onChange={(e) => setGiftRecipientName(e.target.value)}
                            className="w-full bg-white border border-amber-300 rounded-xl px-3 py-2 text-xs text-stone-900 focus:outline-none focus:border-red-800"
                          />
                        </div>

                        {settings.giftMessageEnabled !== false && (
                          <div>
                            <label className="block text-[11px] font-bold text-stone-700 mb-1">رسالة الإهداء:</label>
                            <textarea
                              rows={2}
                              placeholder="اكتب رسالة خاصة تظهر للمهدى إليه..."
                              value={giftMessage}
                              onChange={(e) => setGiftMessage(e.target.value)}
                              className="w-full bg-white border border-amber-300 rounded-xl px-3 py-2 text-xs text-stone-900 focus:outline-none focus:border-red-800"
                            />
                          </div>
                        )}

                        {settings.giftWrapEnabled !== false && (
                          <label className="flex items-center justify-between p-2.5 rounded-xl bg-white border border-amber-200 cursor-pointer">
                            <span className="text-[11px] font-bold text-stone-800">
                              إضافة تغليف هدايا فاخر بالشمع الأحمر (+{Number(settings.giftWrapFee ?? 1.5).toFixed(3)} {settings.currencySymbol || 'ر.ع'})
                            </span>
                            <input
                              type="checkbox"
                              checked={giftWrapSelected}
                              onChange={(e) => setGiftWrapSelected(e.target.checked)}
                              className="accent-red-800 w-4 h-4"
                            />
                          </label>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Quick Order Total Summary */}
              <div className="p-3.5 rounded-2xl bg-stone-50 border border-stone-200 flex items-center justify-between text-xs">
                <div className="space-y-0.5">
                  <span className="text-stone-600 font-semibold block">الإجمالي التقديري للطلب:</span>
                  {discountAmount + bogoDiscount > 0 && (
                    <span className="text-[11px] text-emerald-700 font-bold block">
                      يشمل خصم {(discountAmount + bogoDiscount).toFixed(3)} {settings.currencySymbol || 'ر.ع'}
                    </span>
                  )}
                </div>
                <span className="text-lg font-black text-red-800 tabular-nums">
                  {total.toFixed(3)} {settings.currencySymbol || 'ر.ع'}
                </span>
              </div>

              {/* Action Button */}
              <button
                type="submit"
                className="w-full py-3.5 rounded-xl bg-red-800 hover:bg-red-900 text-white font-black text-sm shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>التالي: اختيار طريقة الدفع</span>
                <ArrowLeft className="w-4 h-4" />
              </button>

            </form>
          )}

          {/* STEP 2: Payment Methods (Apple Pay, Visa / Bank Card, Bank Transfer) */}
          {step === 'payment' && (
            <div className="space-y-6">
              
              {/* Order total summary banner */}
              <div className="p-4 rounded-2xl bg-[#faf8f6] border border-stone-200 flex items-center justify-between">
                <div>
                  <span className="text-xs text-stone-600 font-medium">إجمالي المبلغ المطلوب دفعه</span>
                  <div className="flex items-baseline gap-1 text-2xl font-black text-red-800 mt-0.5">
                    <PriceDisplay
                      amount={total}
                      decimals={3}
                      currencySymbol={settings.currencySymbol || 'ر.ع'}
                      useNewSymbol={settings.useNewOmaniRialSymbol !== false}
                      amountClassName="text-2xl font-black text-red-800"
                      symbolClassName="w-5 h-5 text-red-900"
                    />
                  </div>
                  {discountAmount > 0 && (
                    <span className="text-[11px] font-bold text-emerald-700 block mt-0.5">
                      ✓ تم خصم {discountAmount.toFixed(3)} ر.ع ({discountLabel})
                    </span>
                  )}
                </div>
                <button
                  onClick={() => setStep('info')}
                  className="text-xs text-red-800 hover:text-red-900 font-bold underline cursor-pointer"
                >
                  تعديل معلومات التواصل
                </button>
              </div>

              {/* 3 Clear Payment Methods Bar + Drawers */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="block text-xs font-black text-stone-900">
                    اختر طريقة الدفع المناسبة لك:
                  </label>
                  {thawaniStatus && (
                    <span
                      className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${
                        thawaniStatus.configured
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                          : 'bg-amber-50 text-amber-800 border-amber-200'
                      }`}
                    >
                      {thawaniStatus.configured
                        ? '✓ متاح: أبل باي، فيزا، أو التحويل البنكي'
                        : '✓ الدفع بالتحويل البنكي متاح مباشرة'}
                    </span>
                  )}
                </div>

                {/* Quick 3-Tab Switcher (Apple Pay / Visa / Bank Transfer) */}
                <div className="grid grid-cols-3 gap-2 p-1.5 rounded-2xl bg-stone-100 border border-stone-200">
                  {settings.enableApplePay !== false && (
                    <button
                      type="button"
                      onClick={() => {
                        setPaymentMethod('applepay');
                        setCardFieldError(null);
                        setFormError(null);
                      }}
                      className={`py-2.5 px-2 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                        paymentMethod === 'applepay'
                          ? 'bg-stone-950 text-white shadow-sm'
                          : 'bg-white text-stone-700 hover:bg-stone-50'
                      }`}
                    >
                      <span className="font-mono"> Pay</span>
                      <span className="hidden sm:inline">أبل باي</span>
                    </button>
                  )}
                  {settings.enableCards !== false && (
                    <button
                      type="button"
                      onClick={() => {
                        setPaymentMethod('card');
                        setFormError(null);
                      }}
                      className={`py-2.5 px-2 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                        paymentMethod === 'card'
                          ? 'bg-red-800 text-white shadow-sm'
                          : 'bg-white text-stone-700 hover:bg-stone-50'
                      }`}
                    >
                      <CreditCard className="w-3.5 h-3.5" />
                      <span>فيزا / بطاقة</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setPaymentMethod('bank_transfer');
                      setCardFieldError(null);
                      setFormError(null);
                    }}
                    className={`py-2.5 px-2 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                      paymentMethod === 'bank_transfer'
                        ? 'bg-amber-600 text-white shadow-sm'
                        : 'bg-white text-stone-700 hover:bg-stone-50'
                    }`}
                  >
                    <Landmark className="w-3.5 h-3.5" />
                    <span>التحويل البنكي</span>
                  </button>
                </div>

                {/* 1. Apple Pay (Express Wallet Drawer) */}
                {settings.enableApplePay !== false && (
                  <div className="space-y-2">
                    <div
                      onClick={() => {
                        setPaymentMethod('applepay');
                        setCardFieldError(null);
                        setFormError(null);
                      }}
                      className={`p-4 rounded-2xl border cursor-pointer flex items-center justify-between transition-all ${
                        paymentMethod === 'applepay'
                          ? 'bg-stone-950 border-stone-950 text-white shadow-xs'
                          : 'bg-white border-stone-200 text-stone-700 hover:border-stone-300'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                          paymentMethod === 'applepay' ? 'border-white' : 'border-stone-400'
                        }`}>
                          {paymentMethod === 'applepay' && <div className="w-2 h-2 rounded-full bg-white" />}
                        </div>
                        <div>
                          <div className={`font-bold text-xs sm:text-sm ${paymentMethod === 'applepay' ? 'text-white' : 'text-stone-900'}`}>
                            أبل باي (Apple Pay)
                          </div>
                          <div className={`text-[11px] ${paymentMethod === 'applepay' ? 'text-stone-300' : 'text-stone-500'}`}>
                            دفع سريع ببصمة الوجه أو الإصبع بدون كتابة رقم بطاقة
                          </div>
                        </div>
                      </div>
                      <span className={`px-2.5 py-1 rounded-lg text-[10px] font-bold ${
                        paymentMethod === 'applepay' ? 'bg-white text-black' : 'bg-stone-900 text-white'
                      }`}>
                         Pay
                      </span>
                    </div>

                    {paymentMethod === 'applepay' && (
                      <div className="p-4 rounded-2xl bg-stone-950 text-white border border-stone-800 space-y-3 animate-in fade-in">
                        <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
                          <div className="flex items-center gap-2">
                            <span className="px-2.5 py-1 rounded-md bg-white text-black font-black text-xs"> Pay</span>
                            <span className="text-xs font-bold text-stone-200">محفظة Apple السريعة</span>
                          </div>
                          <span className="text-xs font-mono font-bold text-emerald-400">
                            {total.toFixed(3)} {settings.currencySymbol || 'ر.ع'}
                          </span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] text-stone-300">
                          <div className="p-2.5 rounded-xl bg-white/5 border border-white/10">
                            <span className="text-stone-400 block text-[10px]">حساب المتجر المستلم للمبلغ:</span>
                            <strong className="text-white font-bold">{settings.storeName} · {settings.bankName}</strong>
                          </div>
                          <div className="p-2.5 rounded-xl bg-white/5 border border-white/10">
                            <span className="text-stone-400 block text-[10px]">توافق المتصفح:</span>
                            <strong className="text-white font-bold">
                              {isApplePayDeviceSupported ? 'يدعم محفظة Apple Pay ✓' : 'يعمل عبر صفحة الدفع على Safari / iOS'}
                            </strong>
                          </div>
                        </div>

                        {thawaniStatus?.configured ? (
                          <div className="p-2.5 rounded-xl bg-emerald-500/15 border border-emerald-400/30 text-[11px] text-emerald-200 leading-relaxed">
                            ✓ عند الضغط على زر <strong>الدفع عبر  Pay</strong> بالأسفل، ستُفتح نافذة Apple Pay مباشرة لخصم المبلغ وتوريده لحساب المتجر تلقائياً.
                          </div>
                        ) : (
                          <div className="p-3 rounded-xl bg-amber-500/15 border border-amber-400/30 text-[11px] text-amber-100 space-y-2 leading-relaxed">
                            <div>
                              ⚠️ الدفع عبر <strong>Apple Pay</strong> يتطلب ربط مفاتيح بوابة الدفع في إعدادات الخادم (Secrets) ليتم الخصم الفوري لحسابك.
                            </div>
                            <button
                              type="button"
                              onClick={() => setPaymentMethod('bank_transfer')}
                              className="px-3 py-1.5 rounded-lg bg-white text-stone-900 hover:bg-stone-100 font-bold text-[11px] cursor-pointer"
                            >
                              التحويل لحساب {settings.bankName} الآن ←
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* 2. Visa / Mastercard / Bank Card (Dedicated Card Entry Drawer) */}
                {settings.enableCards !== false && (
                  <div className="space-y-2">
                    <div
                      onClick={() => {
                        setPaymentMethod('card');
                        setFormError(null);
                      }}
                      className={`p-4 rounded-2xl border cursor-pointer flex items-center justify-between transition-all ${
                        paymentMethod === 'card'
                          ? 'bg-red-50 border-red-800 text-stone-900 shadow-xs'
                          : 'bg-white border-stone-200 text-stone-700 hover:border-stone-300'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-4 h-4 rounded-full border-2 border-stone-400 flex items-center justify-center">
                          {paymentMethod === 'card' && <div className="w-2 h-2 rounded-full bg-red-800" />}
                        </div>
                        <div>
                          <div className="font-bold text-xs sm:text-sm text-stone-900">فيزا / بطاقة البنك (Visa / Mastercard)</div>
                          <div className="text-[11px] text-stone-500">أدخل رقم بطاقتك وتاريخ الانتهاء ورمز CVV للخصم المباشر</div>
                        </div>
                      </div>
                      <span className="px-2.5 py-1 rounded-lg bg-stone-100 text-stone-800 text-[10px] font-bold border border-stone-300">
                        Visa / بطاقة
                      </span>
                    </div>

                    {paymentMethod === 'card' && (
                      <div className="p-4 sm:p-5 rounded-2xl bg-white border-2 border-red-800/25 space-y-4 animate-in fade-in shadow-xs">
                        {/* Live Interactive Visual Bank Card Preview */}
                        <div className="p-4 rounded-2xl bg-linear-to-br from-[#0B1220] via-[#1b2436] to-[#831100] text-white space-y-4 shadow-md">
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] font-semibold text-white/75">الدفع الآمن بالبطاقة البنكية</span>
                            <span className="px-2.5 py-0.5 rounded bg-white/15 border border-white/20 text-[11px] font-mono font-black tracking-wider">
                              {detectedCardBrand}
                            </span>
                          </div>
                          <div className="font-mono text-base sm:text-lg font-bold tracking-widest text-white" dir="ltr">
                            {cleanCardDigits.length > 0
                              ? formatCardNumberInput(cleanCardDigits.padEnd(16, '•')).slice(0, 19)
                              : '•••• •••• •••• ••••'}
                          </div>
                          <div className="flex items-center justify-between text-[11px]">
                            <div>
                              <span className="text-white/60 text-[9px] block">حامل البطاقة</span>
                              <span className="font-bold uppercase tracking-wide">
                                {cardHolderName.trim() || 'CARDHOLDER NAME'}
                              </span>
                            </div>
                            <div className="text-left" dir="ltr">
                              <span className="text-white/60 text-[9px] block">EXP</span>
                              <span className="font-mono font-bold">{cardExpiry || 'MM/YY'}</span>
                            </div>
                          </div>
                        </div>

                        {/* Card Details Input Fields */}
                        <div className="space-y-3 text-xs">
                          <div>
                            <label className="block text-[11px] font-bold text-stone-700 mb-1">
                              اسم حامل البطاقة (كما يظهر على البطاقة) *
                            </label>
                            <input
                              type="text"
                              autoComplete="cc-name"
                              placeholder="مثال: SARA SALIM"
                              value={cardHolderName}
                              onChange={(e) => {
                                setCardHolderName(e.target.value);
                                setCardFieldError(null);
                              }}
                              className="w-full bg-white border border-stone-300 rounded-xl px-3.5 py-2.5 text-xs text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-red-800"
                            />
                          </div>

                          <div>
                            <label className="block text-[11px] font-bold text-stone-700 mb-1 flex items-center justify-between">
                              <span>رقم البطاقة (16 رقماً) *</span>
                              <span className="text-[10px] font-mono text-red-800 font-bold">{detectedCardBrand}</span>
                            </label>
                            <div className="relative">
                              <CreditCard className="w-4 h-4 text-stone-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                              <input
                                type="text"
                                inputMode="numeric"
                                autoComplete="cc-number"
                                maxLength={19}
                                dir="ltr"
                                placeholder="4532 0190 4812 4242"
                                value={cardNumber}
                                onChange={(e) => {
                                  setCardNumber(formatCardNumberInput(e.target.value));
                                  setCardFieldError(null);
                                }}
                                className="w-full bg-white border border-stone-300 rounded-xl pr-10 pl-3.5 py-2.5 text-xs font-mono font-bold text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-red-800 text-left tracking-wider"
                              />
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-3">
                            <div>
                              <label className="block text-[11px] font-bold text-stone-700 mb-1">
                                تاريخ الانتهاء (MM/YY) *
                              </label>
                              <input
                                type="text"
                                inputMode="numeric"
                                autoComplete="cc-exp"
                                maxLength={5}
                                dir="ltr"
                                placeholder="08/28"
                                value={cardExpiry}
                                onChange={(e) => {
                                  setCardExpiry(formatCardExpiryInput(e.target.value));
                                  setCardFieldError(null);
                                }}
                                className="w-full bg-white border border-stone-300 rounded-xl px-3.5 py-2.5 text-xs font-mono font-bold text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-red-800 text-center"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] font-bold text-stone-700 mb-1">
                                رمز الأمان (CVV) *
                              </label>
                              <input
                                type="password"
                                inputMode="numeric"
                                autoComplete="cc-csc"
                                maxLength={4}
                                dir="ltr"
                                placeholder="•••"
                                value={cardCvv}
                                onChange={(e) => {
                                  setCardCvv(e.target.value.replace(/\D/g, '').slice(0, 4));
                                  setCardFieldError(null);
                                }}
                                className="w-full bg-white border border-stone-300 rounded-xl px-3.5 py-2.5 text-xs font-mono font-bold text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-red-800 text-center"
                              />
                            </div>
                          </div>
                        </div>

                        {cardFieldError && (
                          <div className="p-2.5 rounded-xl bg-red-50 border border-red-300 text-red-900 text-[11px] font-bold">
                            {cardFieldError}
                          </div>
                        )}

                        <div className="p-2.5 rounded-xl bg-stone-50 border border-stone-200 text-[11px] text-stone-700 flex items-center justify-between gap-2">
                          <span>توريد المبلغ المخصوم إلى حساب التاجر:</span>
                          <strong className="text-stone-900">{settings.bankName}</strong>
                        </div>

                        {thawaniStatus?.configured ? (
                          <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-[11px] text-emerald-900 leading-relaxed">
                            🔒 اتصال مشفر 3D Secure: سيتم خصم <strong>{total.toFixed(3)} ر.ع</strong> وتوريده لحساب المتجر عبر بوابة {thawaniStatus.provider === 'kushkpay' ? 'كشك باي' : 'ثواني'} (لا يتم حفظ رقم بطاقتك أو CVV في المتجر).
                          </div>
                        ) : (
                          <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-950 space-y-2 leading-relaxed">
                            <div>
                              ⚠️ للخصم الفعلي التلقائي من بطاقة الفيزا وإيداع المبلغ مباشرة في حسابك البنكي، يلزم ربط مفاتيح بوابة الدفع (ثواني / كشك باي) في إعدادات الخادم (Secrets). يمكنك حالياً إتمام الطلب بالتحويل البنكي المباشر.
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                setPaymentMethod('bank_transfer');
                                setCardFieldError(null);
                              }}
                              className="px-3 py-1.5 rounded-lg bg-red-800 hover:bg-red-900 text-white font-bold text-[11px] cursor-pointer"
                            >
                              الانتقال للتحويل البنكي المباشر ←
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* 3. Bank Transfer (Rich Bank Muscat Card + Account/Name/Phone + Receipt Upload & Business WhatsApp) */}
                <div className="space-y-2">
                  <div
                    onClick={() => {
                      setPaymentMethod('bank_transfer');
                      setCardFieldError(null);
                      setFormError(null);
                    }}
                    className={`p-4 rounded-2xl border cursor-pointer flex items-center justify-between transition-all ${
                      paymentMethod === 'bank_transfer'
                        ? 'bg-amber-50 border-amber-600 text-stone-900 shadow-xs'
                        : 'bg-white border-stone-200 text-stone-700 hover:border-stone-300'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-4 h-4 rounded-full border-2 border-stone-400 flex items-center justify-center">
                        {paymentMethod === 'bank_transfer' && <div className="w-2 h-2 rounded-full bg-amber-700" />}
                      </div>
                      <div>
                        <div className="font-bold text-xs sm:text-sm text-stone-900 flex items-center gap-1.5">
                          <span>التحويل البنكي ({settings.bankName})</span>
                          <span className="text-[10px] bg-red-800 text-white px-2 py-0.5 rounded-full font-bold">إرسال الإيصال</span>
                        </div>
                        <div className="text-[11px] text-stone-500">تظهر بطاقة حساب المتجر (رقم الحساب، الاسم، ورقم الهاتف) لإرسال الإيصال</div>
                      </div>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-red-100 text-red-900 text-[10px] font-mono font-bold border border-red-200">
                      تحويل بنكي
                    </span>
                  </div>

                  {/* Bank Transfer Account Card + Receipt Drawer */}
                  {paymentMethod === 'bank_transfer' && (
                    <div className="p-4 sm:p-5 rounded-2xl bg-white border-2 border-amber-500/40 space-y-4 animate-in fade-in shadow-xs">
                      {/* Visual Bank Muscat Merchant Card */}
                      <div className="p-4 sm:p-5 rounded-2xl bg-linear-to-br from-[#831100] via-[#6b0d00] to-[#1a1010] text-white space-y-3.5 shadow-md">
                        <div className="flex items-center justify-between border-b border-white/15 pb-2.5">
                          <div className="flex items-center gap-2">
                            <div className="w-8 h-8 rounded-lg bg-white/15 flex items-center justify-center">
                              <Landmark className="w-4 h-4 text-white" />
                            </div>
                            <div>
                              <span className="text-[10px] text-red-200 block">بطاقة التحويل البنكي المعتمدة</span>
                              <strong className="text-xs sm:text-sm font-black text-white">{settings.bankName}</strong>
                            </div>
                          </div>
                          <span className="px-2.5 py-1 rounded-lg bg-white/15 border border-white/25 text-xs font-mono font-black">
                            {total.toFixed(3)} {settings.currencySymbol || 'ر.ع'}
                          </span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                          <div className="p-2.5 rounded-xl bg-white/10 border border-white/15 sm:col-span-2">
                            <span className="text-red-200 text-[10px] block">اسم صاحب الحساب (الاسم):</span>
                            <strong className="text-white font-black text-xs sm:text-sm">{settings.bankAccountName}</strong>
                          </div>

                          <div className="p-2.5 rounded-xl bg-white/10 border border-white/15 flex items-center justify-between gap-2">
                            <div className="min-w-0">
                              <span className="text-red-200 text-[10px] block">رقم الحساب البنكي:</span>
                              <strong className="text-white font-mono font-black select-all text-xs tracking-wider" dir="ltr">
                                {formatBankAccountDisplay(settings.bankAccountNumber) || 'غير مضاف بعد'}
                              </strong>
                            </div>
                            {settings.bankAccountNumber && (
                              <button
                                type="button"
                                onClick={() => handleCopyAccountNumber(formatBankAccountDisplay(settings.bankAccountNumber))}
                                className="px-2.5 py-1 rounded-lg bg-white text-stone-900 hover:bg-stone-100 text-[10px] font-black shrink-0 cursor-pointer"
                              >
                                {copiedAccNum ? 'نُسخ ✓' : 'نسخ'}
                              </button>
                            )}
                          </div>

                          <div className="p-2.5 rounded-xl bg-white/15 border border-amber-300/40 flex items-center justify-between gap-2">
                            <div className="min-w-0">
                              <span className="text-amber-200 text-[10px] font-bold block">رقم الهاتف (للتحويل بالهاتف):</span>
                              <strong className="text-white font-mono font-black select-all text-xs" dir="ltr">{bankTransferPhoneDisplay}</strong>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleCopyBankPhone(bankTransferPhoneDisplay)}
                              className="px-2.5 py-1 rounded-lg bg-amber-400 text-stone-950 hover:bg-amber-300 text-[10px] font-black shrink-0 cursor-pointer"
                            >
                              {copiedBankPhone ? 'نُسخ ✓' : 'نسخ'}
                            </button>
                          </div>

                          <div className="p-2.5 rounded-xl bg-white/10 border border-white/15 flex items-center justify-between gap-2 sm:col-span-2">
                            <div className="min-w-0">
                              <span className="text-red-200 text-[10px] block">رقم الآيبان (IBAN):</span>
                              <span className="font-mono text-[11px] font-black text-white select-all tracking-wider break-all" dir="ltr">
                                {formatBankIban(settings.bankIban) || 'غير مضاف بعد'}
                              </span>
                            </div>
                            {formatBankIban(settings.bankIban) && (
                              <button
                                type="button"
                                onClick={() => handleCopyIban(formatBankIban(settings.bankIban))}
                                className="px-3 py-1 rounded-lg bg-white text-stone-900 hover:bg-stone-100 text-[10px] font-black shrink-0 cursor-pointer"
                              >
                                {copiedIban ? 'نُسخ ✓' : 'نسخ الآيبان'}
                              </button>
                            )}
                          </div>
                        </div>
                      </div>

                      {settings.enableBank2 && (settings.bank2Iban || settings.bank2AccountNumber) && (
                        <div className="p-3 rounded-xl bg-stone-50 border border-stone-200 text-xs space-y-2">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                            <div className="min-w-0 space-y-0.5">
                              <span className="text-[10px] text-stone-500 font-bold block">حساب بنكي بديل ({settings.bank2Name}):</span>
                              {settings.bank2AccountName && <div className="text-[11px] font-bold text-stone-800">{settings.bank2AccountName}</div>}
                              {settings.bank2AccountNumber && (
                                <div className="font-mono text-[11px] font-bold text-stone-800 tracking-wider" dir="ltr">
                                  {formatBankAccountDisplay(settings.bank2AccountNumber)}
                                </div>
                              )}
                              {formatBankIban(settings.bank2Iban) && (
                                <span className="font-mono text-[11px] font-bold text-stone-900 break-all block" dir="ltr">
                                  {formatBankIban(settings.bank2Iban)}
                                </span>
                              )}
                            </div>
                            <div className="flex flex-wrap gap-1.5 self-start sm:self-center">
                              {settings.bank2AccountNumber && (
                                <button
                                  type="button"
                                  onClick={() => handleCopyAccountNumber(formatBankAccountDisplay(settings.bank2AccountNumber))}
                                  className="px-2.5 py-1 rounded-lg bg-stone-200 hover:bg-stone-300 text-stone-800 text-[10px] font-bold shrink-0 cursor-pointer"
                                >
                                  نسخ الحساب
                                </button>
                              )}
                              {formatBankIban(settings.bank2Iban) && (
                                <button
                                  type="button"
                                  onClick={() => handleCopyIban(formatBankIban(settings.bank2Iban))}
                                  className="px-2.5 py-1 rounded-lg bg-stone-200 hover:bg-stone-300 text-stone-800 text-[10px] font-bold shrink-0 cursor-pointer"
                                >
                                  نسخ الآيبان
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Attach Receipt Screenshot Preview + Transfer Reference */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                        <div>
                          <label className="block text-[11px] font-bold text-stone-700 mb-1">
                            رقم العملية / اسم المحوّل (اختياري):
                          </label>
                          <input
                            type="text"
                            placeholder="مثال: Ref #904812 أو اسم المحوّل"
                            value={bankReference}
                            onChange={(e) => setBankReference(e.target.value)}
                            className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2 text-xs text-stone-900 font-mono focus:outline-none focus:border-red-800"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-bold text-stone-700 mb-1">
                            إرفاق صورة الإيصال (للمعاينة قبل الإرسال):
                          </label>
                          <label className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl border-2 border-dashed border-stone-300 hover:border-red-800 bg-stone-50 hover:bg-red-50/40 text-stone-700 font-bold text-xs cursor-pointer transition-colors">
                            <Upload className="w-3.5 h-3.5 text-red-800" />
                            <span className="truncate">{receiptFileName || 'اختر صورة إيصال التحويل...'}</span>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (!file) return;
                                setReceiptFileName(file.name);
                                const reader = new FileReader();
                                reader.onload = () => {
                                  if (typeof reader.result === 'string') {
                                    setReceiptPreviewUrl(reader.result);
                                  }
                                };
                                reader.readAsDataURL(file);
                              }}
                            />
                          </label>
                        </div>
                      </div>

                      {receiptPreviewUrl && (
                        <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-3 text-xs">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <img src={receiptPreviewUrl} alt="معاينة الإيصال" className="w-12 h-12 rounded-lg object-cover border border-emerald-300 shrink-0" />
                            <div className="min-w-0">
                              <span className="font-black text-emerald-900 block">✓ تم إرفاق صورة الإيصال</span>
                              <span className="text-[11px] text-emerald-700 truncate block">{receiptFileName}</span>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setReceiptFileName('');
                              setReceiptPreviewUrl(null);
                            }}
                            className="text-[11px] font-bold text-red-700 hover:underline cursor-pointer shrink-0"
                          >
                            إزالة
                          </button>
                        </div>
                      )}

                      <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 space-y-2 text-[11px] text-amber-950 font-bold leading-normal">
                        <div>
                          ⚠️ بعد التحويل (برقم الحساب أو برقم الهاتف)، اضغط على <strong>تأكيد الطلب بالتحويل البنكي</strong> بالأسفل، ثم أرسل صورة الإيصال مباشرة لرقم البزنس (<span className="font-mono" dir="ltr">+{businessWhatsappDigits}</span>) لتأكيد طلبك وشحنه.
                        </div>
                        <a
                          href={`https://wa.me/${businessWhatsappDigits}?text=${encodeURIComponent(
                            `مرحباً متجر ${settings.storeName}،\nأرغب بإرسال إيصال التحويل البنكي للطلب:\nالاسم: ${fullName || 'عميل'}\nالدولة/المنطقة: ${selectedZone.countryName} (${city === '__custom__' ? customCity : city})\nالإجمالي: ${total.toFixed(3)} ${settings.currencySymbol || 'ر.ع'}` +
                            (bankReference.trim() ? `\nمرجع التحويل: ${bankReference.trim()}` : '')
                          )}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-black text-[11px] transition-colors"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          <span>فتح واتساب البزنس لإرسال الإيصال مباشرة 💬</span>
                        </a>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="pt-2 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setStep('info')}
                  className="px-4 py-3 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-bold transition-colors border border-stone-300 cursor-pointer"
                >
                  رجوع
                </button>
                <button
                  type="button"
                  onClick={handleFinalPayment}
                  disabled={isProcessing}
                  className={`flex-1 py-3.5 rounded-xl text-white font-black text-sm shadow-md transition-all flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer ${
                    paymentMethod === 'applepay'
                      ? 'bg-stone-950 hover:bg-black'
                      : 'bg-red-800 hover:bg-red-900'
                  }`}
                >
                  {isProcessing ? (
                    <span>جاري معالجة الدفع...</span>
                  ) : paymentMethod === 'bank_transfer' ? (
                    <span>تأكيد الطلب والمتابعة لإرسال الإيصال ({total.toFixed(3)} ر.ع)</span>
                  ) : paymentMethod === 'applepay' ? (
                    <>
                      <span className="font-mono"> Pay</span>
                      <span>الدفع السريع عبر أبل باي ({total.toFixed(3)} ر.ع)</span>
                    </>
                  ) : (
                    <>
                      <CreditCard className="w-4 h-4" />
                      <span>خصم {total.toFixed(3)} ر.ع من البطاقة الآن</span>
                      <ShieldCheck className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>

            </div>
          )}

          {/* STEP 2.5: Dedicated Channel Authorization Screen (Apple Pay vs Visa Card) */}
          {step === 'thawani_redirect' && thawaniRedirectData && (
            <div className="space-y-5 text-center py-4 animate-in fade-in">
              {thawaniRedirectData.paymentChannel === 'applepay' ? (
                <>
                  <div className="w-16 h-16 rounded-2xl bg-stone-950 text-white flex items-center justify-center mx-auto shadow-md font-black text-base">
                     Pay
                  </div>
                  <div className="space-y-1.5">
                    <span className="inline-block px-3 py-1 rounded-full bg-stone-900 text-white text-[11px] font-bold">
                      تفويض Apple Pay للطلب #{thawaniRedirectData.order.id}
                    </span>
                    <h4 className="text-lg font-black text-stone-900">
                      أكمل الدفع بلمسة واحدة عبر Apple Pay
                    </h4>
                    <p className="text-xs text-stone-600 max-w-md mx-auto leading-relaxed">
                      افتح نافذة Apple Pay لإتمام الخصم ببصمة الوجه أو الإصبع وتوجيه المبلغ إلى حساب {settings.storeName} ({settings.bankName}).
                    </p>
                  </div>
                </>
              ) : (
                <>
                  <div className="w-16 h-16 rounded-full bg-red-50 border-2 border-red-800 text-red-800 flex items-center justify-center mx-auto shadow-sm">
                    <CreditCard className="w-7 h-7" />
                  </div>
                  <div className="space-y-1.5">
                    <span className="inline-block px-3 py-1 rounded-full bg-red-50 border border-red-200 text-red-900 text-[11px] font-black">
                      تأكيد خصم البطاقة 3D Secure للطلب #{thawaniRedirectData.order.id}
                    </span>
                    <h4 className="text-lg font-black text-stone-900">
                      تأكيد الخصم من {thawaniRedirectData.maskedCardLabel || 'بطاقة البنك'}
                    </h4>
                    <p className="text-xs text-stone-600 max-w-md mx-auto leading-relaxed">
                      افتح بوابة التحقق الآمنة لإدخال رمز OTP من بنكك وإتمام خصم {thawaniRedirectData.order.total.toFixed(3)} ر.ع وتوريده لحساب {settings.bankName}.
                    </p>
                  </div>
                </>
              )}

              <div className="space-y-3 max-w-md mx-auto pt-2">
                <a
                  href={thawaniRedirectData.checkoutUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`w-full py-3.5 px-5 rounded-xl text-white font-black text-sm shadow-md transition-all flex items-center justify-center gap-2 ${
                    thawaniRedirectData.paymentChannel === 'applepay'
                      ? 'bg-stone-950 hover:bg-black'
                      : 'bg-emerald-600 hover:bg-emerald-700'
                  }`}
                >
                  <span>
                    {thawaniRedirectData.paymentChannel === 'applepay'
                      ? `متابعة الدفع عبر  Pay (${thawaniRedirectData.order.total.toFixed(3)} ر.ع)`
                      : `إتمام التحقق والخصم من البطاقة (${thawaniRedirectData.order.total.toFixed(3)} ر.ع)`}
                  </span>
                  <ExternalLink className="w-4 h-4" />
                </a>

                <button
                  type="button"
                  onClick={handleVerifyThawaniNow}
                  disabled={isVerifyingThawani}
                  className="w-full py-3 px-5 rounded-xl bg-red-800 hover:bg-red-900 text-white font-bold text-xs shadow-sm transition-all flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
                >
                  <RefreshCw className={`w-4 h-4 ${isVerifyingThawani ? 'animate-spin' : ''}`} />
                  <span>{isVerifyingThawani ? 'جاري التحقق من الخصم...' : 'أتممت الخصم — تأكيد استلام المبلغ الآن ✓'}</span>
                </button>
              </div>
            </div>
          )}

          {/* STEP 3: Order Confirmation & Success Invoice */}
          {step === 'success' && completedOrder && (
            <div className="space-y-6 text-center animate-in zoom-in-95 duration-300">
              
              {/* Success Badge */}
              <div className="w-16 h-16 rounded-full bg-red-50 border-2 border-red-800 text-red-800 flex items-center justify-center mx-auto shadow-sm">
                <Check className="w-8 h-8" />
              </div>

              {/* Success Header (Customizable by Merchant) */}
              <div className="space-y-2 max-w-md mx-auto">
                <h4 className="text-xl font-black text-stone-900">
                  {settings.orderSuccessTitle?.trim() || 'شكراً لطلبك من "ملف قضية"!'}
                </h4>
                <p className="text-xs sm:text-sm text-stone-700 leading-relaxed whitespace-pre-line font-medium">
                  {settings.orderSuccessMessage?.trim() ||
                    'تم تأكيد طلبك بنجاح\nيجري الآن تجهيز ملف القضية الخاص بك، وستصلك تفاصيل التسليم خلال دقائق.\nهل أنت مستعد لكشف الحقيقة؟ 🔍'}
                </p>
              </div>

              {/* Prominent Order Reference Number Card */}
              <div className="p-4 rounded-2xl bg-red-50 border-2 border-red-200 flex flex-col sm:flex-row items-center justify-between gap-3 text-right">
                <div>
                  <span className="text-[11px] font-bold text-red-900 block">الرقم المرجعي للطلب (Order Reference):</span>
                  <div className="text-2xl font-black text-red-900 font-mono tracking-wider mt-0.5 select-all" dir="ltr">
                    #{completedOrder.id}
                  </div>
                  {completedOrder.bankReferenceNumber && (
                    <div className="text-[11px] text-stone-700 font-mono mt-0.5">
                      مرجع التحويل المدخل: <strong>{completedOrder.bankReferenceNumber}</strong>
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(completedOrder.id);
                    setCopiedRef(true);
                    setTimeout(() => setCopiedRef(false), 2500);
                  }}
                  className="px-4 py-2 rounded-xl bg-red-800 hover:bg-red-900 text-white font-bold text-xs flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer shrink-0"
                >
                  {copiedRef ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedRef ? 'تم نسخ الرقم المرجعي ✓' : 'نسخ الرقم المرجعي'}</span>
                </button>
              </div>

              {/* Order Receipt Summary Card */}
              <div className="p-4 sm:p-5 rounded-2xl bg-[#faf8f6] border border-stone-200 text-right space-y-3">
                <div className="flex items-center justify-between pb-3 border-b border-stone-200">
                  <div>
                    <span className="text-[11px] text-stone-500 font-medium">الإجمالي المطلوب:</span>
                    <div className="text-lg font-black text-red-800 tabular-nums">
                      {completedOrder.total.toFixed(3)} {settings.currencySymbol || 'ر.ع'}
                    </div>
                  </div>
                  <div className="text-left">
                    <span className="text-[11px] text-stone-500 font-medium">تاريخ الطلب:</span>
                    <div className="text-xs text-stone-700 font-mono font-bold">
                      {completedOrder.createdAt}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs py-1">
                  <div>
                    <span className="text-stone-500">المستلم: </span>
                    <span className="font-bold text-stone-900">{completedOrder.customer.fullName}</span>
                  </div>
                  <div>
                    <span className="text-stone-500">الوجهة: </span>
                    <span className="font-bold text-stone-900">
                      {completedOrder.customer.country ? `${completedOrder.customer.country} — ` : ''}
                      {completedOrder.customer.city}
                    </span>
                  </div>
                  <div>
                    <span className="text-stone-500">طريقة الدفع: </span>
                    <span className="font-bold text-stone-900">
                      {completedOrder.paymentMethod === 'bank_transfer' && `تحويل بنكي (${settings.bankName})`}
                      {completedOrder.paymentMethod === 'thawani' && 'أبل باي (Apple Pay) / بطاقة البنك'}
                      {completedOrder.paymentMethod === 'omannet' && 'بطاقة البنك (عمان نت OmanNet)'}
                      {completedOrder.paymentMethod === 'applepay' && 'أبل باي (Apple Pay)'}
                      {completedOrder.paymentMethod === 'card' && 'بطاقة البنك (Visa / Mastercard)'}
                      {completedOrder.paymentMethod === 'cod' && 'الدفع عند الاستلام'}
                    </span>
                  </div>
                  <div>
                    <span className="text-stone-500">حالة السداد: </span>
                    <span className={`font-bold ${completedOrder.paymentStatus === 'paid' ? 'text-emerald-700' : 'text-amber-800'}`}>
                      {completedOrder.paymentStatus === 'paid'
                        ? `مدفوع بالكامل (${completedOrder.total.toFixed(3)} ر.ع) ✓`
                        : completedOrder.paymentMethod === 'cod'
                        ? 'الدفع نقداً عند الاستلام'
                        : 'بانتظار تحويل المبلغ وإرسال الإيصال'}
                    </span>
                  </div>
                </div>

                {completedOrder.orderNotes && (
                  <div className="p-2.5 rounded-xl bg-white border border-stone-200 text-xs text-stone-700">
                    <span className="font-bold text-stone-900">ملاحظات الطلب: </span>
                    <span>{completedOrder.orderNotes}</span>
                  </div>
                )}

                {/* Bank Transfer Instructions + Mandatory Receipt Notice + WhatsApp Receipt Button */}
                {(() => {
                  const cleanMerchantWa = businessWhatsappDigits || '96891234567';
                  const itemsSummaryText = completedOrder.items
                    .map((it) => `${it.productTitle} (×${it.quantity})`)
                    .join('، ');
                  const waReceiptMsg =
                    `مرحباً متجر ${settings.storeName || 'ملف قضية'}،\n` +
                    `قمت بإتمام الطلب بالرقم المرجعي: #${completedOrder.id}\n` +
                    `الاسم: ${completedOrder.customer.fullName}\n` +
                    `المنتجات: ${itemsSummaryText}\n` +
                    (completedOrder.orderNotes ? `ملاحظات: ${completedOrder.orderNotes}\n` : '') +
                    `المبلغ الإجمالي: ${completedOrder.total.toFixed(3)} ر.ع\n` +
                    (completedOrder.paymentStatus === 'paid'
                      ? `تم السداد عبر ${completedOrder.paymentMethod === 'applepay' ? 'Apple Pay' : 'البطاقة البنكية'}.`
                      : `مرفق لكم صورة إيصال التحويل البنكي لتأكيد الطلب.`);
                  const waReceiptHref = `https://wa.me/${cleanMerchantWa}?text=${encodeURIComponent(waReceiptMsg)}`;
                  const showBankInstructions =
                    completedOrder.paymentMethod === 'bank_transfer' ||
                    (completedOrder.paymentStatus !== 'paid' && completedOrder.paymentMethod !== 'cod' && settings.enableBankTransfer !== false);

                  return (
                    <div className="space-y-3 pt-1">
                      {showBankInstructions && (
                        <div className="p-4 rounded-2xl bg-amber-50 border-2 border-amber-300 text-xs space-y-3 text-right shadow-xs">
                          <div className="flex items-center justify-between flex-wrap gap-2 border-b border-amber-200 pb-2">
                            <span className="font-black text-amber-950 text-sm">
                              🏦 معلومات الحساب للتحويل ({settings.bankName})
                            </span>
                            <span className="text-[11px] font-black text-red-900 bg-white px-2.5 py-0.5 rounded-full border border-amber-200">
                              المطلوب: {completedOrder.total.toFixed(3)} ر.ع
                            </span>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                            <div className="p-2.5 rounded-xl bg-white border border-amber-200 sm:col-span-2">
                              <span className="text-stone-500 block">اسم صاحب الحساب (الاسم):</span>
                              <strong className="text-stone-900 font-black">{settings.bankAccountName}</strong>
                            </div>
                            <div className="p-2.5 rounded-xl bg-white border border-amber-200 flex items-center justify-between gap-2">
                              <div className="min-w-0">
                                <span className="text-stone-500 block">رقم الحساب:</span>
                                <strong className="text-stone-900 font-mono font-black select-all tracking-wider" dir="ltr">
                                  {formatBankAccountDisplay(settings.bankAccountNumber) || 'غير مضاف بعد'}
                                </strong>
                              </div>
                              {settings.bankAccountNumber && (
                                <button
                                  type="button"
                                  onClick={() => handleCopyAccountNumber(formatBankAccountDisplay(settings.bankAccountNumber))}
                                  className="px-2 py-1 rounded-lg bg-stone-200 hover:bg-stone-300 text-stone-800 font-bold text-[10px] shrink-0 cursor-pointer"
                                >
                                  {copiedAccNum ? 'نُسخ ✓' : 'نسخ'}
                                </button>
                              )}
                            </div>
                            <div className="p-2.5 rounded-xl bg-white border border-amber-300 flex items-center justify-between gap-2">
                              <div className="min-w-0">
                                <span className="text-red-900 font-bold block">رقم الهاتف (للتحويل بالهاتف):</span>
                                <strong className="text-stone-900 font-mono font-black select-all" dir="ltr">
                                  {bankTransferPhoneDisplay}
                                </strong>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleCopyBankPhone(bankTransferPhoneDisplay)}
                                className="px-2 py-1 rounded-lg bg-red-800 hover:bg-red-900 text-white font-bold text-[10px] shrink-0 cursor-pointer"
                              >
                                {copiedBankPhone ? 'نُسخ ✓' : 'نسخ'}
                              </button>
                            </div>
                            <div className="p-2.5 rounded-xl bg-white border border-amber-200 flex items-center justify-between gap-2 sm:col-span-2">
                              <div className="min-w-0">
                                <span className="text-stone-500 block">رقم الآيبان (IBAN):</span>
                                <strong className="text-stone-900 font-mono font-black text-[11px] break-all select-all tracking-wider" dir="ltr">
                                  {formatBankIban(settings.bankIban) || 'غير مضاف بعد'}
                                </strong>
                              </div>
                              {formatBankIban(settings.bankIban) && (
                                <button
                                  type="button"
                                  onClick={() => handleCopyIban(formatBankIban(settings.bankIban))}
                                  className="px-2.5 py-1 rounded-lg bg-red-800 hover:bg-red-900 text-white font-bold text-[10px] shrink-0 cursor-pointer"
                                >
                                  {copiedIban ? 'نُسخ ✓' : 'نسخ'}
                                </button>
                              )}
                            </div>
                          </div>

                          {settings.enableBank2 && (settings.bank2Iban || settings.bank2AccountNumber) && (
                            <div className="p-2.5 rounded-xl bg-white border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px]">
                              <div className="min-w-0 space-y-0.5">
                                <span className="text-stone-500 font-bold block">حساب بديل ({settings.bank2Name}):</span>
                                {settings.bank2AccountName && (
                                  <div className="font-bold text-stone-800">{settings.bank2AccountName}</div>
                                )}
                                {settings.bank2AccountNumber && (
                                  <div className="font-mono font-bold text-stone-900 tracking-wider select-all" dir="ltr">
                                    {formatBankAccountDisplay(settings.bank2AccountNumber)}
                                  </div>
                                )}
                                {formatBankIban(settings.bank2Iban) && (
                                  <strong className="font-mono font-bold text-stone-900 break-all select-all block" dir="ltr">
                                    {formatBankIban(settings.bank2Iban)}
                                  </strong>
                                )}
                              </div>
                              <div className="flex flex-wrap gap-1.5 self-start sm:self-center">
                                {settings.bank2AccountNumber && (
                                  <button
                                    type="button"
                                    onClick={() => handleCopyAccountNumber(formatBankAccountDisplay(settings.bank2AccountNumber))}
                                    className="px-2.5 py-1 rounded-lg bg-stone-200 hover:bg-stone-300 text-stone-800 font-bold text-[10px] shrink-0 cursor-pointer"
                                  >
                                    نسخ الحساب
                                  </button>
                                )}
                                {formatBankIban(settings.bank2Iban) && (
                                  <button
                                    type="button"
                                    onClick={() => handleCopyIban(formatBankIban(settings.bank2Iban))}
                                    className="px-2.5 py-1 rounded-lg bg-stone-200 hover:bg-stone-300 text-stone-800 font-bold text-[10px] shrink-0 cursor-pointer"
                                  >
                                    نسخ الآيبان
                                  </button>
                                )}
                              </div>
                            </div>
                          )}

                          {settings.bankTransferInstructions && (
                            <p className="text-[11px] text-stone-700 leading-relaxed">
                              {settings.bankTransferInstructions}
                            </p>
                          )}

                          {/* Mandatory Receipt Notice pointing to Business WhatsApp */}
                          <div className="p-3 rounded-xl bg-red-900 text-white text-xs font-bold leading-relaxed flex items-start gap-2">
                            <span className="shrink-0">⚠️</span>
                            <span>
                              ملاحظة مهمة: بعد التحويل (برقم الحساب أو برقم الهاتف)، لازم ترسل صورة الإيصال إلى رقم البزنس عبر الواتساب (<span className="font-mono underline" dir="ltr">+{cleanMerchantWa}</span>) مع الرقم المرجعي (<span className="font-mono underline" dir="ltr">#{completedOrder.id}</span>) لتأكيد طلبك!
                            </span>
                          </div>

                          <a
                            href={waReceiptHref}
                            target="_blank"
                            rel="noreferrer"
                            className="w-full py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs sm:text-sm shadow-md flex items-center justify-center gap-2 transition-colors"
                          >
                            <MessageCircle className="w-4 h-4" />
                            <span>إرسال الإيصال إلى رقم البزنس عبر الواتساب 💬</span>
                          </a>
                        </div>
                      )}

                      {!showBankInstructions && (
                        <a
                          href={waReceiptHref}
                          target="_blank"
                          rel="noreferrer"
                          className="w-full py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs flex items-center justify-center gap-2 transition-colors"
                        >
                          <MessageCircle className="w-4 h-4" />
                          <span>استلام أو متابعة تفاصيل الطلب عبر الواتساب 💬</span>
                        </a>
                      )}
                    </div>
                  );
                })()}

                {completedOrder.trackingNumber && (
                  <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 flex items-center justify-between text-xs">
                    <span className="text-stone-700 font-medium">رقم بوليصة الشحن والتتبع:</span>
                    <span className="font-mono font-bold text-red-800">{completedOrder.trackingNumber}</span>
                  </div>
                )}
              </div>

              {/* Digital Case Download Links (if digital) */}
              {completedOrder.items.some(i => i.type === 'digital') && (
                <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200 text-right space-y-3">
                  <div className="flex items-center gap-2 text-red-800 font-bold text-xs">
                    <DownloadCloud className="w-4 h-4" />
                    <span>ملفات القضية الرقمية جاهزة للتحميل الفوري:</span>
                  </div>
                  {completedOrder.items.filter(i => i.type === 'digital').map(item => {
                    const matchedProduct = items.find(ci => ci.product.id === item.productId)?.product;
                    const deliveryUrl = item.digitalDeliveryUrl || matchedProduct?.digitalDeliveryUrl;
                    const fileLabel = item.digitalFileName || matchedProduct?.digitalFileName || item.downloadFileSize || matchedProduct?.downloadFileSize || 'ملف PDF رقمي';
                    return (
                      <div key={item.productId} className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-white border border-stone-200 text-xs shadow-xs">
                        <div className="min-w-0">
                          <span className="text-stone-900 font-bold block truncate">{item.productTitle}</span>
                          <span className="text-[10px] text-stone-500 block truncate">📁 {fileLabel}</span>
                        </div>
                        {deliveryUrl ? (
                          <a
                            href={deliveryUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="px-3 py-1.5 rounded-lg bg-red-800 hover:bg-red-900 text-white font-bold flex items-center gap-1.5 transition-colors shrink-0"
                          >
                            <DownloadCloud className="w-3.5 h-3.5" />
                            <span>فتح / تحميل الملف</span>
                          </a>
                        ) : (
                          <a
                            href="#download"
                            onClick={(e) => {
                              e.preventDefault();
                              setDownloadNotice(`تم تجهيز حزمة ملفات "${item.productTitle}"! سيتم إرسال روابط التحميل على بريدك الإلكتروني والواتساب.`);
                            }}
                            className="px-3 py-1.5 rounded-lg bg-red-800 hover:bg-red-900 text-white font-bold flex items-center gap-1.5 transition-colors shrink-0"
                          >
                            <DownloadCloud className="w-3.5 h-3.5" />
                            <span>تحميل الحزمة ({fileLabel})</span>
                          </a>
                        )}
                      </div>
                    );
                  })}
                  {downloadNotice && (
                    <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-bold">
                      {downloadNotice}
                    </div>
                  )}
                </div>
              )}

              {/* PDF Tax Invoice */}
              {onViewInvoice && (
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => onViewInvoice(completedOrder)}
                    className="w-full py-3 rounded-xl bg-stone-900 hover:bg-black text-white font-bold text-xs shadow-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <Printer className="w-4 h-4 text-red-400" />
                    <span>عرض وتحميل الفاتورة PDF 📄</span>
                  </button>
                </div>
              )}

              {/* Return CTA Button */}
              <div className="pt-2">
                <button
                  onClick={onClose}
                  className="w-full py-3 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-bold transition-colors cursor-pointer"
                >
                  العودة للمتجر الرئيسي
                </button>
              </div>

            </div>
          )}

        </div>

      </div>
    </div>
  );
};
