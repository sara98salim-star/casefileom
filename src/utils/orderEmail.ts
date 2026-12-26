import { Order } from '../types/store';

export const DEFAULT_ORDER_ALERT_EMAIL = 'sara98salim@gmail.com';

function resolveRecipientEmail(email?: string): string {
  const cleaned = (email || '').trim().toLowerCase();
  if (cleaned && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleaned)) {
    return cleaned;
  }
  return DEFAULT_ORDER_ALERT_EMAIL;
}

function encodeFormData(data: Record<string, string>): string {
  return Object.entries(data)
    .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(value)}`)
    .join('&');
}

function isNetlifyHosted(): boolean {
  if (typeof window === 'undefined') return false;
  const host = window.location.hostname.toLowerCase();
  if (!host || host === 'localhost' || host === '127.0.0.1') return false;
  if (host.endsWith('.run.app')) return false;
  return true;
}

function buildOrderPayload(order: Order): Record<string, string> {
  const itemsText = (order.items || [])
    .map((item) => `${item.productTitle} × ${item.quantity}`)
    .join(' | ');

  return {
    'form-name': 'orders',
    order_id: order.id || '',
    customer_name: order.customer?.fullName || '',
    customer_phone: order.customer?.phone || '',
    customer_email: order.customer?.email || '',
    city: order.customer?.city || '',
    items: itemsText || '—',
    total: `${Number(order.total || 0).toFixed(3)} ر.ع`,
    payment_method: order.paymentMethod || '',
    payment_status: order.paymentStatus || '',
    address: order.customer?.address || '',
  };
}

async function sendViaFormSubmit(
  recipientEmail: string,
  subject: string,
  fields: Record<string, string>
): Promise<{ ok: boolean; needsActivation?: boolean; message?: string }> {
  const endpoint = `https://formsubmit.co/ajax/${encodeURIComponent(recipientEmail)}`;
  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        _subject: subject,
        _template: 'table',
        _captcha: 'false',
        ...fields,
      }),
    });
    const data = (await res.json().catch(() => null)) as
      | { success?: string | boolean; message?: string }
      | null;
    const successVal = data?.success === true || data?.success === 'true';
    const rawMsg = String(data?.message || '');

    if (res.ok && successVal) {
      return { ok: true };
    }
    if (rawMsg.toLowerCase().includes('activat')) {
      return {
        ok: true,
        needsActivation: true,
        message: `تم إرسال رابط تفعيل لمرة واحدة إلى ${recipientEmail} — افتح إيميلك واضغط Activate Form، وبعدها أي طلب جديد راح يوصلك تلقائياً.`,
      };
    }
    return {
      ok: false,
      message: rawMsg || 'تعذر إرسال الإيميل حالياً، يرجى المحاولة مرة أخرى.',
    };
  } catch {
    return {
      ok: false,
      message: 'تعذر الاتصال بخدمة البريد الإلكتروني حالياً.',
    };
  }
}

export async function submitOrderEmailNotification(
  order: Order,
  recipientEmail?: string
): Promise<{ ok: boolean; message: string }> {
  const targetEmail = resolveRecipientEmail(recipientEmail);
  const payload = buildOrderPayload(order);

  // Quiet backup for Netlify Forms when hosted on Netlify
  if (isNetlifyHosted()) {
    try {
      void fetch('/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: encodeFormData(payload),
      }).catch(() => {});
    } catch {
      // non-blocking
    }
  }

  const fsResult = await sendViaFormSubmit(
    targetEmail,
    `طلب جديد #${payload.order_id} - ${payload.total} | متجر ملف قضية`,
    {
      'رقم الطلب': payload.order_id,
      'اسم العميل': payload.customer_name,
      'رقم الجوال / واتساب': payload.customer_phone,
      'إيميل العميل': payload.customer_email || '—',
      'المدينة / المحافظة': payload.city || '—',
      'المنتجات': payload.items,
      'الإجمالي': payload.total,
      'طريقة الدفع': payload.payment_method,
      'حالة الدفع': payload.payment_status,
      'العنوان / ملاحظات': payload.address || '—',
    }
  );

  if (fsResult.ok) {
    return {
      ok: true,
      message:
        fsResult.message ||
        `تم إرسال تفاصيل الطلب بنجاح إلى البريد الإلكتروني ${targetEmail}.`,
    };
  }
  return {
    ok: false,
    message: fsResult.message || 'تعذر إرسال إشعار البريد الإلكتروني حالياً.',
  };
}

export async function sendTestOrderEmail(
  recipientEmail?: string
): Promise<{ ok: boolean; message: string }> {
  const targetEmail = resolveRecipientEmail(recipientEmail);
  const testId = `TEST-${Math.floor(1000 + Math.random() * 9000)}`;

  // Quiet backup for Netlify Forms when hosted on Netlify
  if (isNetlifyHosted()) {
    try {
      void fetch('/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: encodeFormData({
          'form-name': 'orders',
          order_id: testId,
          customer_name: 'عميل تجريبي (اختبار الإيميل)',
          customer_phone: '96890000000',
          customer_email: targetEmail,
          city: 'مسقط',
          items: 'قضية تجريبية × 1',
          total: '0.000 ر.ع',
          payment_method: 'test',
          payment_status: 'paid',
          notes: 'رسالة تجريبية للتأكد من وصول إشعارات الطلبات على الإيميل.',
        }),
      }).catch(() => {});
    } catch {
      // non-blocking
    }
  }

  const fsResult = await sendViaFormSubmit(
    targetEmail,
    `طلب تجريبي #${testId} | تفعيل إشعارات متجر ملف قضية`,
    {
      'رقم الطلب': testId,
      'اسم العميل': 'عميل تجريبي (اختبار إشعارات الإيميل)',
      'رقم الجوال / واتساب': '96890000000',
      'المدينة': 'مسقط',
      'المنتجات': 'قضية تجريبية لاختبار وصول الطلبات على الإيميل × 1',
      'الإجمالي': '0.000 ر.ع',
      'ملاحظة': 'إذا وصلك هذا الإيميل فهذا يعني أن أي طلب جديد سيصلك هنا تلقائياً!',
    }
  );

  if (fsResult.ok) {
    return {
      ok: true,
      message:
        fsResult.message ||
        `تم إرسال الطلب التجريبي إلى ${targetEmail} بنجاح! تحقّق من بريدك الوارد (أو مجلد Spam).`,
    };
  }
  return {
    ok: false,
    message: fsResult.message || 'تعذر إرسال الإيميل التجريبي حالياً.',
  };
}
