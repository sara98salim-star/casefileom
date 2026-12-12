import fs from 'node:fs';
import path from 'node:path';

const ADMIN_EMAIL = 'sara98salim@gmail.com';
const ORDER_ID_REGEX = /^[a-zA-Z0-9_-]{3,64}$/;
const sentOrderIds = new Set();

function loadFirebaseConfig() {
  const candidates = [
    path.resolve(process.cwd(), 'firebase-applet-config.json'),
    path.resolve(path.dirname(new URL(import.meta.url).pathname), '../../firebase-applet-config.json'),
  ];
  for (const filePath of candidates) {
    try {
      if (fs.existsSync(filePath)) {
        return JSON.parse(fs.readFileSync(filePath, 'utf8'));
      }
    } catch {
      // try next path
    }
  }
  return null;
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function parseChatIds(raw) {
  return String(raw || '')
    .split(',')
    .map((id) => id.trim())
    .filter((id) => /^-?\d{4,20}$/.test(id));
}

function jsonResponse(statusCode, payload) {
  return {
    statusCode,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
    body: JSON.stringify(payload),
  };
}

async function verifyAdminBearerToken(authHeader, firebaseConfig) {
  if (!authHeader || typeof authHeader !== 'string' || !authHeader.startsWith('Bearer ')) {
    return false;
  }
  const idToken = authHeader.slice(7).trim();
  if (!idToken || !firebaseConfig?.apiKey) return false;

  try {
    const res = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(firebaseConfig.apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
        signal: AbortSignal.timeout(8000),
      }
    );
    if (!res.ok) return false;
    const data = await res.json();
    const user = Array.isArray(data?.users) ? data.users[0] : null;
    return Boolean(
      user &&
        typeof user.email === 'string' &&
        user.email.toLowerCase() === ADMIN_EMAIL &&
        user.emailVerified === true
    );
  } catch {
    return false;
  }
}

async function verifyOrderInFirestore(orderId, expectedTotal, firebaseConfig) {
  if (!firebaseConfig?.projectId || !firebaseConfig?.firestoreDatabaseId) {
    return false;
  }
  const docUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    firebaseConfig.projectId
  )}/databases/${encodeURIComponent(
    firebaseConfig.firestoreDatabaseId
  )}/documents/orderTracking/${encodeURIComponent(orderId)}`;

  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const res = await fetch(docUrl, { signal: AbortSignal.timeout(8000) });
      if (res.ok) {
        const doc = await res.json();
        const totalField = doc?.fields?.total;
        const recordedTotal = Number(totalField?.doubleValue ?? totalField?.integerValue ?? 0);
        if (!Number.isFinite(recordedTotal) || recordedTotal <= 0) return false;
        return Math.abs(recordedTotal - Number(expectedTotal || 0)) <= 0.2;
      }
    } catch {
      // retry once
    }
    if (attempt === 0) {
      await new Promise((r) => setTimeout(r, 600));
    }
  }
  return false;
}

function formatPaymentMethod(method) {
  switch (method) {
    case 'thawani':
    case 'card':
      return 'بطاقة بنكية (ثواني/كشك)';
    case 'applepay':
      return 'Apple Pay';
    case 'omannet':
      return 'عُمان نت';
    case 'bank_transfer':
      return 'تحويل بنكي';
    case 'cod':
      return 'الدفع عند الاستلام';
    default:
      return String(method || 'غير محدد');
  }
}

function buildOrderMessage(order, origin) {
  const customer = order.customer || {};
  const items = Array.isArray(order.items) ? order.items.slice(0, 20) : [];
  const itemsLines = items
    .map((item) => {
      const title = escapeHtml(String(item?.product?.title || item?.title || 'منتج').slice(0, 120));
      const qty = Math.max(1, Math.min(99, Number(item?.quantity) || 1));
      return `• ${title} × ${qty}`;
    })
    .join('\n');

  const rawPhone = String(customer.phone || '').replace(/[^\d+]/g, '').slice(0, 24);
  const waDigits = rawPhone.replace(/^\+/, '');
  const paymentLabel = formatPaymentMethod(order.paymentMethod);
  const paidBadge = order.paymentStatus === 'paid' ? 'مدفوع ✅' : 'بانتظار التأكيد/الدفع ⏳';
  const totalStr = Number(order.total || 0).toFixed(3);
  const adminUrl =
    origin && origin.startsWith('https://') ? `${origin.replace(/\/+$/, '')}/admin` : 'https://casefileom.netlify.app/admin';

  const parts = [
    `🛍️ <b>طلب جديد في متجر ملف قضية!</b>`,
    ``,
    `🔢 <b>رقم الطلب:</b> <code>#${escapeHtml(order.id)}</code>`,
    `💰 <b>الإجمالي:</b> <b>${escapeHtml(totalStr)} ر.ع</b>`,
    `💳 <b>الدفع:</b> ${escapeHtml(paymentLabel)} (${paidBadge})`,
    ``,
    `👤 <b>العميل:</b> ${escapeHtml(String(customer.fullName || '').slice(0, 120))}`,
    `📱 <b>الهاتف:</b> ${escapeHtml(rawPhone || 'غير مضاف')}`,
    waDigits ? `💬 <a href="https://wa.me/${encodeURIComponent(waDigits)}">مراسلة العميل على واتساب</a>` : null,
    `📍 <b>الموقع:</b> ${escapeHtml(
      [customer.country, customer.city].filter(Boolean).join(' - ').slice(0, 140) || 'غير محدد'
    )}`,
    customer.address ? `🏠 <b>العنوان:</b> ${escapeHtml(String(customer.address).slice(0, 200))}` : null,
    ``,
    `📦 <b>المنتجات:</b>`,
    itemsLines || '• غير محددة',
    order.orderNotes ? `\n📝 <b>ملاحظات:</b> ${escapeHtml(String(order.orderNotes).slice(0, 240))}` : null,
    order.isGift && order.giftRecipientName
      ? `\n🎁 <b>هدية إلى:</b> ${escapeHtml(String(order.giftRecipientName).slice(0, 120))}`
      : null,
    ``,
    `🔗 <a href="${escapeHtml(adminUrl)}">فتح لوحة التحكم وإدارة الطلب</a>`,
  ];

  return parts.filter((line) => line !== null).join('\n');
}

async function sendTelegramMessages(botToken, chatIds, htmlText) {
  const results = await Promise.all(
    chatIds.map(async (chatId) => {
      const res = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: chatId,
          text: htmlText,
          parse_mode: 'HTML',
          disable_web_page_preview: true,
        }),
        signal: AbortSignal.timeout(10000),
      });
      const json = await res.json().catch(() => null);
      return { ok: Boolean(res.ok && json?.ok), description: json?.description };
    })
  );
  return results;
}

export const handler = async (event) => {
  const botToken = String(process.env.TELEGRAM_BOT_TOKEN || '').trim();
  const chatIds = parseChatIds(process.env.TELEGRAM_CHAT_ID);
  const firebaseConfig = loadFirebaseConfig();
  const authHeader = event.headers?.authorization || event.headers?.Authorization || '';
  const pathStr = String(event.path || event.rawUrl || '').toLowerCase();

  if (event.httpMethod === 'GET' || pathStr.endsWith('/status')) {
    const isAdmin = await verifyAdminBearerToken(authHeader, firebaseConfig);
    if (!isAdmin) {
      return jsonResponse(401, { error: 'UNAUTHORIZED', message: 'يجب تسجيل الدخول بحساب التاجر.' });
    }
    return jsonResponse(200, {
      configured: Boolean(botToken && chatIds.length > 0),
      chatCount: chatIds.length,
    });
  }

  if (event.httpMethod !== 'POST') {
    return jsonResponse(405, { error: 'METHOD_NOT_ALLOWED' });
  }

  let body = null;
  try {
    body = event.body ? JSON.parse(event.body) : null;
  } catch {
    return jsonResponse(400, { error: 'INVALID_JSON' });
  }

  const reqType = body?.type === 'test' ? 'test' : 'order';

  if (reqType === 'test') {
    const isAdmin = await verifyAdminBearerToken(authHeader, firebaseConfig);
    if (!isAdmin) {
      return jsonResponse(401, { error: 'UNAUTHORIZED', message: 'يجب تسجيل الدخول بحساب التاجر.' });
    }
    if (!botToken || chatIds.length === 0) {
      return jsonResponse(400, {
        configured: false,
        message: 'لم يتم إضافة TELEGRAM_BOT_TOKEN و TELEGRAM_CHAT_ID في إعدادات Netlify بعد.',
      });
    }
    const testMsg =
      `🔔 <b>تجربة إشعارات متجر ملف قضية</b>\n\n` +
      `الربط مع تلغرام يعمل بنجاح! ستصلك تفاصيل أي طلب جديد هنا فوراً.`;
    const sendResults = await sendTelegramMessages(botToken, chatIds, testMsg);
    const anyOk = sendResults.some((r) => r.ok);
    if (!anyOk) {
      return jsonResponse(502, {
        ok: false,
        message: sendResults[0]?.description || 'تعذر إرسال الرسالة إلى تلغرام. تأكدي من التوكن ورقم المحادثة والضغط على Start في البوت.',
      });
    }
    return jsonResponse(200, { ok: true, message: 'تم إرسال رسالة التجربة إلى تلغرام بنجاح!' });
  }

  // Order alert flow
  if (!botToken || chatIds.length === 0) {
    return jsonResponse(200, { ok: false, configured: false });
  }

  const order = body?.order;
  const orderId = String(order?.id || '').trim();
  if (!ORDER_ID_REGEX.test(orderId)) {
    return jsonResponse(400, { error: 'INVALID_ORDER_ID' });
  }

  if (sentOrderIds.has(orderId)) {
    return jsonResponse(200, { ok: true, deduplicated: true });
  }

  const verified = await verifyOrderInFirestore(orderId, order?.total, firebaseConfig);
  if (!verified) {
    return jsonResponse(403, { error: 'ORDER_NOT_VERIFIED' });
  }

  const proto = event.headers?.['x-forwarded-proto'] || 'https';
  const host = event.headers?.['x-forwarded-host'] || event.headers?.host || 'casefileom.netlify.app';
  const origin = `${proto}://${host}`;

  const msg = buildOrderMessage(order, origin);
  const sendResults = await sendTelegramMessages(botToken, chatIds, msg);
  const anyOk = sendResults.some((r) => r.ok);

  if (anyOk) {
    if (sentOrderIds.size >= 2000) {
      const oldest = sentOrderIds.values().next().value;
      if (oldest) sentOrderIds.delete(oldest);
    }
    sentOrderIds.add(orderId);
  }

  return jsonResponse(anyOk ? 200 : 502, { ok: anyOk });
};
