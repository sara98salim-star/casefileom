import 'dotenv/config';
import express from 'express';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { handler as telegramHandler } from './netlify/functions/telegram-notify.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function resolveServerPort(): number {
  const portArgIdx = process.argv.findIndex((arg) => arg === '--port' || arg === '-p');
  if (portArgIdx >= 0 && process.argv[portArgIdx + 1]) {
    const parsed = Number(process.argv[portArgIdx + 1]);
    if (Number.isFinite(parsed) && parsed > 0) return parsed;
  }
  const eqArg = process.argv.find((arg) => arg.startsWith('--port='));
  if (eqArg) {
    const parsed = Number(eqArg.slice('--port='.length));
    if (Number.isFinite(parsed) && parsed > 0) return parsed;
  }
  if (process.env.DEFAULT_APP_PORT) {
    const parsed = Number(process.env.DEFAULT_APP_PORT);
    if (Number.isFinite(parsed) && parsed > 0) return parsed;
  }
  const envPort = Number(process.env.PORT);
  const nginxPort = Number(process.env.NGINX_PORT);
  if (Number.isFinite(envPort) && envPort > 0 && envPort !== nginxPort) {
    return envPort;
  }
  return 3000;
}

const PORT = resolveServerPort();
const ORDER_ID_REGEX = /^[a-zA-Z0-9_-]{3,64}$/;
const SESSION_ID_REGEX = /^[a-zA-Z0-9_-]{6,128}$/;

type GatewayProvider = 'kushkpay' | 'thawani';

interface SessionRecord {
  sessionId: string;
  orderId: string;
  expectedAmountBaisa: number;
  mode: 'live' | 'uat';
  provider: GatewayProvider;
  paymentChannel: 'applepay' | 'card';
  createdAt: number;
}

const sessionStore = new Map<string, SessionRecord>();

function recordSession(entry: SessionRecord): void {
  if (sessionStore.size >= 5000) {
    const oldestKey = sessionStore.keys().next().value;
    if (oldestKey) sessionStore.delete(oldestKey);
  }
  sessionStore.set(entry.orderId, entry);
}

function getGatewayConfig() {
  const kushkSecret = (process.env.KUSHKPAY_SECRET_KEY || '').trim();
  const kushkPub = (process.env.KUSHKPAY_PUBLISHABLE_KEY || '').trim();
  const thawaniSecret = (process.env.THAWANI_SECRET_KEY || '').trim();
  const thawaniPub = (process.env.THAWANI_PUBLISHABLE_KEY || '').trim();

  const secretKey = kushkSecret || thawaniSecret;
  const publishableKey = kushkPub || thawaniPub;

  const explicitProvider = (process.env.PAYMENT_PROVIDER || '').trim().toLowerCase();
  const provider: GatewayProvider =
    explicitProvider === 'kushkpay' ||
    Boolean(kushkSecret) ||
    secretKey.startsWith('sk_') ||
    publishableKey.startsWith('pk_')
      ? 'kushkpay'
      : 'thawani';

  const rawMode = (process.env.THAWANI_MODE || 'live').trim().toLowerCase();
  const mode: 'live' | 'uat' =
    secretKey.startsWith('sk_test_') || rawMode === 'uat' || rawMode === 'sandbox' || rawMode === 'test'
      ? 'uat'
      : 'live';

  const apiBaseUrl =
    provider === 'kushkpay'
      ? 'https://pay.kushk.om/api/v1'
      : mode === 'uat'
      ? 'https://uatcheckout.thawani.om/api/v1'
      : 'https://checkout.thawani.om/api/v1';

  const payBaseUrl =
    provider === 'kushkpay'
      ? 'https://pay.kushk.om/pay'
      : mode === 'uat'
      ? 'https://uatcheckout.thawani.om/pay'
      : 'https://checkout.thawani.om/pay';

  return {
    provider,
    secretKey,
    publishableKey,
    mode,
    apiBaseUrl,
    payBaseUrl,
    configured: Boolean(secretKey && (provider === 'kushkpay' || publishableKey)),
  };
}

function resolveSafeOrigin(req: express.Request): string {
  const envUrl = (process.env.APP_URL || '').trim();
  if (envUrl && envUrl !== 'MY_APP_URL') {
    try {
      const parsed = new URL(envUrl);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        return parsed.origin;
      }
    } catch {
      // ignore invalid APP_URL and fall back to request host
    }
  }

  const forwardedHost = req.get('x-forwarded-host');
  const host = (forwardedHost || req.get('host') || `localhost:${PORT}`)
    .split(',')[0]
    .trim()
    .replace(/[^a-zA-Z0-9.:-]/g, '');
  const forwardedProto = req.get('x-forwarded-proto')?.split(',')[0]?.trim();
  const proto = forwardedProto === 'https' || forwardedProto === 'http'
    ? forwardedProto
    : host.startsWith('localhost') || host.startsWith('127.0.0.1')
    ? 'http'
    : 'https';

  return `${proto}://${host}`;
}

function sanitizeThawaniName(raw: unknown, fallback: string): string {
  const cleaned = String(raw || fallback)
    .replace(/[\r\n\t]+/g, ' ')
    .trim();
  const safe = cleaned.length > 0 ? cleaned : fallback;
  return safe.slice(0, 40);
}

interface IncomingLineItem {
  title?: unknown;
  quantity?: unknown;
  unitAmountOmr?: unknown;
}

function buildThawaniProducts(
  orderId: string,
  items: IncomingLineItem[],
  shippingOmr: number,
  giftWrapOmr: number,
  discountOmr: number,
  totalBaisa: number
): Array<{ name: string; quantity: number; unit_amount: number }> {
  const lineItems: Array<{ name: string; quantity: number; unit_amount: number }> = [];
  let runningSum = 0;

  if (discountOmr <= 0.0005) {
    for (const item of items) {
      const qty = Math.max(1, Math.min(99, Math.round(Number(item.quantity) || 1)));
      const unitBaisa = Math.round((Number(item.unitAmountOmr) || 0) * 1000);
      if (unitBaisa >= 100) {
        lineItems.push({
          name: sanitizeThawaniName(item.title, 'ملف قضية'),
          quantity: qty,
          unit_amount: unitBaisa,
        });
        runningSum += unitBaisa * qty;
      }
    }

    const shippingBaisa = Math.round(Math.max(0, shippingOmr) * 1000);
    if (shippingBaisa >= 100) {
      lineItems.push({
        name: 'رسوم الشحن والتوصيل',
        quantity: 1,
        unit_amount: shippingBaisa,
      });
      runningSum += shippingBaisa;
    }

    const giftBaisa = Math.round(Math.max(0, giftWrapOmr) * 1000);
    if (giftBaisa >= 100) {
      lineItems.push({
        name: 'تغليف هدية فاخر',
        quantity: 1,
        unit_amount: giftBaisa,
      });
      runningSum += giftBaisa;
    }
  }

  if (lineItems.length > 0 && Math.abs(runningSum - totalBaisa) <= 5 && runningSum === totalBaisa) {
    return lineItems;
  }

  return [
    {
      name: sanitizeThawaniName(`طلب متجر ملف قضية #${orderId}`, `طلب #${orderId}`),
      quantity: 1,
      unit_amount: totalBaisa,
    },
  ];
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

  app.post('/api/shorten-url', async (req, res) => {
    try {
      const body = req.body as Record<string, unknown> | undefined;
      const rawUrl = String(body?.url || '').trim();
      const rawAlias = String(body?.alias || '')
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9_-]/g, '')
        .slice(0, 30);

      let parsed: URL;
      try {
        parsed = new URL(rawUrl);
      } catch {
        res.status(400).json({ error: 'INVALID_URL', message: 'الرابط المدخل غير صالح.' });
        return;
      }

      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
        res.status(400).json({ error: 'INVALID_PROTOCOL', message: 'يجب أن يبدأ الرابط بـ https:// أو http://' });
        return;
      }

      const encoded = encodeURIComponent(parsed.toString());

      // Try custom alias first when provided (e.g. casefile)
      if (rawAlias.length >= 4) {
        try {
          const isGdAliasRes = await fetch(
            `https://is.gd/create.php?format=json&url=${encoded}&shorturl=${encodeURIComponent(rawAlias)}`,
            { signal: AbortSignal.timeout(6000) }
          );
          const isGdAliasJson = (await isGdAliasRes.json().catch(() => null)) as { shorturl?: string } | null;
          if (isGdAliasRes.ok && isGdAliasJson?.shorturl && isGdAliasJson.shorturl.startsWith('http')) {
            res.json({ shortUrl: isGdAliasJson.shorturl, provider: 'is.gd' });
            return;
          }
        } catch {
          // ignore and try tinyurl custom alias
        }

        try {
          const tinyAliasRes = await fetch(
            `https://tinyurl.com/api-create.php?url=${encoded}&alias=${encodeURIComponent(rawAlias)}`,
            { signal: AbortSignal.timeout(6000) }
          );
          const tinyAliasText = (await tinyAliasRes.text()).trim();
          if (tinyAliasRes.ok && tinyAliasText.startsWith('http')) {
            res.json({ shortUrl: tinyAliasText, provider: 'tinyurl' });
            return;
          }
        } catch {
          // ignore and fall back to standard shorteners
        }
      }

      try {
        const isGdRes = await fetch(`https://is.gd/create.php?format=json&url=${encoded}`, {
          signal: AbortSignal.timeout(6000),
        });
        const isGdJson = (await isGdRes.json().catch(() => null)) as { shorturl?: string } | null;
        if (isGdRes.ok && isGdJson?.shorturl && isGdJson.shorturl.startsWith('http')) {
          res.json({ shortUrl: isGdJson.shorturl, provider: 'is.gd' });
          return;
        }
      } catch {
        // fall back to tinyurl
      }

      try {
        const tinyRes = await fetch(`https://tinyurl.com/api-create.php?url=${encoded}`, {
          signal: AbortSignal.timeout(6000),
        });
        const tinyText = (await tinyRes.text()).trim();
        if (tinyRes.ok && tinyText.startsWith('http')) {
          res.json({ shortUrl: tinyText, provider: 'tinyurl' });
          return;
        }
      } catch {
        // exhausted shorteners
      }

      res.status(502).json({
        error: 'SHORTENER_UNAVAILABLE',
        message: 'تعذر اختصار الرابط حالياً. يمكنك استخدام الرابط القصير الجاهز أو المحاولة لاحقاً.',
      });
    } catch {
      res.status(500).json({
        error: 'SHORTENER_ERROR',
        message: 'حدث خطأ أثناء إنشاء الرابط القصير.',
      });
    }
  });

  app.get('/api/thawani/status', (_req, res) => {
    const cfg = getGatewayConfig();
    res.json({
      configured: cfg.configured,
      provider: cfg.provider,
      hasSecretKey: Boolean(cfg.secretKey),
      hasPublishableKey: Boolean(cfg.publishableKey),
      mode: cfg.mode,
    });
  });

  app.post('/api/thawani/create-session', async (req, res) => {
    const cfg = getGatewayConfig();
    if (!cfg.configured) {
      res.status(503).json({
        error: 'GATEWAY_NOT_CONFIGURED',
        message: 'لم يتم إضافة مفاتيح الدفع (Secret Key و Publishable Key) في إعدادات الأسرار (Secrets) بعد.',
      });
      return;
    }

    try {
      const body = req.body as Record<string, unknown> | undefined;
      if (!body || typeof body !== 'object') {
        res.status(400).json({ error: 'INVALID_PAYLOAD', message: 'بيانات الطلب غير صالحة.' });
        return;
      }

      const orderId = String(body.orderId || '').trim();
      if (!ORDER_ID_REGEX.test(orderId)) {
        res.status(400).json({ error: 'INVALID_ORDER_ID', message: 'رقم الطلب غير صالح.' });
        return;
      }

      const rawItems = Array.isArray(body.items) ? (body.items as IncomingLineItem[]).slice(0, 50) : [];
      if (rawItems.length === 0) {
        res.status(400).json({ error: 'EMPTY_ITEMS', message: 'السلة فارغة.' });
        return;
      }

      const totalOmr = Number(body.totalOmr);
      if (!Number.isFinite(totalOmr) || totalOmr <= 0) {
        res.status(400).json({ error: 'INVALID_AMOUNT', message: 'المبلغ الإجمالي غير صالح.' });
        return;
      }

      const totalBaisa = Math.round(totalOmr * 1000);
      if (totalBaisa < 100 || totalBaisa > 100_000_000) {
        res.status(400).json({
          error: 'AMOUNT_OUT_OF_RANGE',
          message: 'الحد الأدنى للدفع الإلكتروني هو 0.100 ر.ع (100 بيسة).',
        });
        return;
      }

      const shippingOmr = Math.max(0, Number(body.shippingOmr) || 0);
      const giftWrapOmr = Math.max(0, Number(body.giftWrapOmr) || 0);
      const discountOmr = Math.max(0, Number(body.discountOmr) || 0);

      const rawChannel = String(body.paymentChannel || '').trim().toLowerCase();
      const paymentChannel: 'applepay' | 'card' = rawChannel === 'applepay' ? 'applepay' : 'card';

      const rawCustomer = (body.customer && typeof body.customer === 'object' ? body.customer : {}) as Record<string, unknown>;
      const customerName = String(rawCustomer.fullName || 'عميل متجر ملف قضية').slice(0, 100);
      const customerEmail = String(rawCustomer.email || '').trim().slice(0, 120);
      const customerPhone = String(rawCustomer.phone || '').trim().slice(0, 30);

      const origin = resolveSafeOrigin(req);
      const successUrl = `${origin}/?thawani_status=success&order_id=${encodeURIComponent(orderId)}`;
      const cancelUrl = `${origin}/?thawani_status=cancel&order_id=${encodeURIComponent(orderId)}`;

      if (cfg.provider === 'kushkpay') {
        const kushkRes = await fetch(`${cfg.apiBaseUrl}/checkout-sessions`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
            'kushkpay-api-key': cfg.secretKey,
          },
          body: JSON.stringify({
            amount: totalBaisa,
            currency: 'OMR',
            description: `Order #${orderId}`,
            customer_email: customerEmail || 'customer@casefileom.com',
            customer_name: customerName,
            success_url: successUrl,
            cancel_url: cancelUrl,
            idempotency_key: `${orderId}-${Date.now()}`,
          }),
          signal: AbortSignal.timeout(15000),
        });

        const kushkJson = (await kushkRes.json().catch(() => null)) as Record<string, any> | null;
        const data = (kushkJson?.data && typeof kushkJson.data === 'object' ? kushkJson.data : kushkJson) as Record<string, any> | null;
        const paymentId = data?.id ? String(data.id) : data?.session_id ? String(data.session_id) : '';
        const returnedCheckoutUrl =
          data?.checkout_url ||
          data?.payment_url ||
          data?.redirect_url ||
          data?.pay_url ||
          data?.hosted_url ||
          data?.url ||
          data?.links?.checkout ||
          data?.links?.payment ||
          '';

        if (!kushkRes.ok || !paymentId || !returnedCheckoutUrl) {
          const gatewayDetail =
            kushkJson?.errors
              ? JSON.stringify(kushkJson.errors)
              : kushkJson?.message ||
                kushkJson?.description ||
                kushkJson?.detail ||
                kushkJson?.error ||
                '';
          res.status(502).json({
            error: 'KUSHKPAY_PAYMENT_FAILED',
            provider: 'kushkpay',
            gatewayStatus: kushkRes.status,
            gatewayDetail: typeof gatewayDetail === 'string' ? gatewayDetail : JSON.stringify(gatewayDetail),
            rawKeys: data ? Object.keys(data) : [],
            mode: cfg.mode,
            message: gatewayDetail
              ? `تعذر إنشاء جلسة الدفع الإلكتروني (${kushkRes.status}): ${String(gatewayDetail)}`
              : `تعذر إنشاء جلسة الدفع الإلكتروني (${kushkRes.status}).`,
          });
          return;
        }

        recordSession({
          sessionId: paymentId,
          orderId,
          expectedAmountBaisa: totalBaisa,
          mode: cfg.mode,
          provider: 'kushkpay',
          paymentChannel,
          createdAt: Date.now(),
        });

        res.json({
          sessionId: paymentId,
          checkoutUrl: String(returnedCheckoutUrl),
          provider: 'kushkpay',
          paymentChannel,
          mode: cfg.mode,
        });
        return;
      }

      const productsPayload = buildThawaniProducts(
        orderId,
        rawItems,
        shippingOmr,
        giftWrapOmr,
        discountOmr,
        totalBaisa
      );

      const thawaniRes = await fetch(`${cfg.apiBaseUrl}/checkout/session`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'thawani-api-key': cfg.secretKey,
        },
        body: JSON.stringify({
          client_reference_id: orderId,
          mode: 'payment',
          products: productsPayload,
          success_url: successUrl,
          cancel_url: cancelUrl,
          metadata: {
            order_id: orderId,
            customer_name: customerName,
            customer_email: customerEmail,
            customer_phone: customerPhone,
            payment_channel: paymentChannel,
          },
        }),
        signal: AbortSignal.timeout(15000),
      });

      const thawaniJson = (await thawaniRes.json().catch(() => null)) as
        | { success?: boolean; description?: string; detail?: string; title?: string; data?: { session_id?: string } }
        | null;

      const sessionId = thawaniJson?.data?.session_id ? String(thawaniJson.data.session_id) : '';
      if (!thawaniRes.ok || !thawaniJson?.success || !SESSION_ID_REGEX.test(sessionId)) {
        const gatewayDetail = thawaniJson?.description || thawaniJson?.detail || thawaniJson?.title || '';
        res.status(502).json({
          error: 'THAWANI_SESSION_FAILED',
          provider: 'thawani',
          gatewayStatus: thawaniRes.status,
          gatewayDetail,
          mode: cfg.mode,
          message: gatewayDetail
            ? `تعذر إنشاء جلسة الدفع (${cfg.mode.toUpperCase()} - ${thawaniRes.status}): ${gatewayDetail}`
            : 'تعذر إنشاء جلسة الدفع في بوابة ثواني. يرجى التأكد من صحة مفاتيح الربط.',
        });
        return;
      }

      recordSession({
        sessionId,
        orderId,
        expectedAmountBaisa: totalBaisa,
        mode: cfg.mode,
        provider: 'thawani',
        paymentChannel,
        createdAt: Date.now(),
      });

      const checkoutUrl = `${cfg.payBaseUrl}/${encodeURIComponent(sessionId)}?key=${encodeURIComponent(cfg.publishableKey)}`;
      res.json({
        sessionId,
        checkoutUrl,
        provider: 'thawani',
        paymentChannel,
        mode: cfg.mode,
      });
    } catch {
      res.status(500).json({
        error: 'GATEWAY_INTERNAL_ERROR',
        message: 'حدث خطأ أثناء الاتصال ببوابة الدفع. يرجى المحاولة مرة أخرى.',
      });
    }
  });

  app.post('/api/thawani/verify-session', async (req, res) => {
    const cfg = getGatewayConfig();
    if (!cfg.configured) {
      res.status(503).json({
        error: 'GATEWAY_NOT_CONFIGURED',
        message: 'لم يتم إعداد مفاتيح الدفع في الخادم بعد.',
      });
      return;
    }

    try {
      const body = req.body as Record<string, unknown> | undefined;
      const orderId = String(body?.orderId || '').trim();
      const providedSessionId = String(body?.sessionId || '').trim();

      if (!ORDER_ID_REGEX.test(orderId)) {
        res.status(400).json({ error: 'INVALID_ORDER_ID', message: 'رقم الطلب غير صالح.' });
        return;
      }

      const cached = sessionStore.get(orderId);
      const targetSessionId = SESSION_ID_REGEX.test(providedSessionId)
        ? providedSessionId
        : cached?.sessionId || '';

      if (!SESSION_ID_REGEX.test(targetSessionId)) {
        res.status(400).json({
          error: 'MISSING_SESSION_ID',
          message: 'تعذر العثور على معرف جلسة الدفع لهذا الطلب.',
        });
        return;
      }

      if (cfg.provider === 'kushkpay') {
        let kushkRes = await fetch(
          `${cfg.apiBaseUrl}/checkout-sessions/${encodeURIComponent(targetSessionId)}`,
          {
            method: 'GET',
            headers: {
              Accept: 'application/json',
              'kushkpay-api-key': cfg.secretKey,
            },
            signal: AbortSignal.timeout(15000),
          }
        );

        if (kushkRes.status === 404) {
          kushkRes = await fetch(
            `${cfg.apiBaseUrl}/payments/${encodeURIComponent(targetSessionId)}`,
            {
              method: 'GET',
              headers: {
                Accept: 'application/json',
                'kushkpay-api-key': cfg.secretKey,
              },
              signal: AbortSignal.timeout(15000),
            }
          );
        }

        const kushkJson = (await kushkRes.json().catch(() => null)) as Record<string, any> | null;
        const data = (kushkJson?.data && typeof kushkJson.data === 'object' ? kushkJson.data : kushkJson) as Record<string, any> | null;

        if (!kushkRes.ok || !data) {
          res.status(502).json({
            error: 'KUSHKPAY_VERIFY_FAILED',
            message: 'تعذر التحقق من حالة الدفع الإلكتروني.',
          });
          return;
        }

        const statusStr = String(data.status || data.payment_status || 'pending').toLowerCase();
        const paymentStatusStr = String(data.payment_status || '').toLowerCase();
        const amountMatches = !cached || Number(data.amount) === cached.expectedAmountBaisa;
        const isPaid =
          amountMatches &&
          (paymentStatusStr === 'paid' ||
            statusStr === 'paid' ||
            statusStr === 'complete' ||
            statusStr === 'completed' ||
            statusStr === 'succeeded' ||
            statusStr === 'captured' ||
            statusStr === 'settled');

        res.json({
          paid: isPaid,
          paymentStatus: statusStr,
          sessionId: targetSessionId,
          invoice: data.payment_id ? String(data.payment_id) : data.id ? String(data.id) : undefined,
          totalAmountBaisa: Number(data.amount) || 0,
          provider: 'kushkpay',
          paymentChannel: cached?.paymentChannel || 'card',
          mode: cfg.mode,
        });
        return;
      }

      const thawaniRes = await fetch(
        `${cfg.apiBaseUrl}/checkout/session/${encodeURIComponent(targetSessionId)}`,
        {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            'thawani-api-key': cfg.secretKey,
          },
          signal: AbortSignal.timeout(15000),
        }
      );

      const thawaniJson = (await thawaniRes.json().catch(() => null)) as {
        success?: boolean;
        data?: {
          session_id?: string;
          client_reference_id?: string;
          payment_status?: string;
          total_amount?: number;
          invoice?: string;
        };
      } | null;

      if (!thawaniRes.ok || !thawaniJson?.success || !thawaniJson.data) {
        res.status(502).json({
          error: 'THAWANI_VERIFY_FAILED',
          message: 'تعذر التحقق من حالة الدفع لدى بوابة ثواني.',
        });
        return;
      }

      const data = thawaniJson.data;
      const refMatches = !data.client_reference_id || String(data.client_reference_id) === orderId;
      const amountMatches = !cached || Number(data.total_amount) === cached.expectedAmountBaisa;
      const isPaid = refMatches && amountMatches && String(data.payment_status || '').toLowerCase() === 'paid';

      res.json({
        paid: isPaid,
        paymentStatus: String(data.payment_status || 'unpaid'),
        sessionId: targetSessionId,
        invoice: data.invoice ? String(data.invoice) : undefined,
        totalAmountBaisa: Number(data.total_amount) || 0,
        provider: 'thawani',
        paymentChannel: cached?.paymentChannel || 'card',
        mode: cfg.mode,
      });
    } catch {
      res.status(500).json({
        error: 'GATEWAY_VERIFY_ERROR',
        message: 'حدث خطأ أثناء التحقق من عملية الدفع.',
      });
    }
  });

  app.post('/api/thawani/webhook', (req, res) => {
    const body = req.body as Record<string, unknown> | undefined;
    const eventType = typeof body?.event_type === 'string' ? body.event_type.slice(0, 80) : 'unknown';
    res.status(200).json({ received: true, eventType });
  });

  app.get('/api/telegram/status', async (req, res) => {
    try {
      const result = await telegramHandler({
        httpMethod: 'GET',
        path: req.path,
        headers: req.headers,
        body: null,
      });
      res.status(result.statusCode || 200).set(result.headers || {}).send(result.body);
    } catch {
      res.status(500).json({ error: 'TELEGRAM_STATUS_ERROR' });
    }
  });

  app.post('/api/telegram/notify', async (req, res) => {
    try {
      const result = await telegramHandler({
        httpMethod: 'POST',
        path: req.path,
        headers: req.headers,
        body: JSON.stringify(req.body ?? {}),
      });
      res.status(result.statusCode || 200).set(result.headers || {}).send(result.body);
    } catch {
      res.status(500).json({ error: 'TELEGRAM_NOTIFY_ERROR' });
    }
  });

  const httpServer = http.createServer(app);

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const hmrDisabled = process.env.DISABLE_HMR === 'true';
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: hmrDisabled ? false : { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use('/assets', express.static(path.join(distDir, 'assets'), { maxAge: '7d', immutable: true }));
    app.use(express.static(distDir, { maxAge: '1h' }));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/')) {
        next();
        return;
      }
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Case File Storefront server running on port ${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
