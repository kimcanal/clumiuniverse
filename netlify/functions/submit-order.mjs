// Foreign-visitor pre-order intake.
//
// Stage 1 (current): the store's dedicated Kakao account/OAuth tokens don't exist yet,
// so this function never calls Kakao. It validates the order and returns the exact
// request parameters that WOULD be sent to Kakao's "Message to Me" API, so the flow
// can be verified end-to-end before wiring up real credentials.
//
// Stage 2 (later): once KAKAO_REST_API_KEY / KAKAO_CLIENT_SECRET / KAKAO_REFRESH_TOKEN
// are set as Netlify environment variables, this same function will actually call
// Kakao instead of returning a dry-run payload — see the branch below.
//
// Every order is also persisted to Netlify Blobs (the "orders" store) regardless of
// Kakao delivery status, so staff have a durable log even before/without Kakao —
// see netlify/functions/list-orders.mjs and order/orders.html.
//
// Every order also triggers a Web Push notification to any staff browser subscribed
// via /order/orders.html (see subscribe-push.mjs) — this is the real-time "ding",
// independent of Kakao and with no polling involved.

import { getStore } from '@netlify/blobs';
import webpush from 'web-push';
import storeInfo from '../../data/store-info.json' with { type: 'json' };
import deployedMenu from '../../data/order-menu.json' with { type: 'json' };

const KAKAO_TOKEN_URL = 'https://kauth.kakao.com/oauth/token';
const KAKAO_SEND_URL = 'https://kapi.kakao.com/v2/api/talk/memo/default/send';

function jsonResponse(statusCode, body) {
  return new Response(JSON.stringify(body), {
    status: statusCode,
    headers: { 'Content-Type': 'application/json' },
  });
}

function formatWon(value) {
  return `₩${Number(value || 0).toLocaleString('en-US')}`;
}

// Staff (this function's Kakao message + order log) read Korean menu names first,
// since staff work off the Korean menu board/POS — with the English name the
// customer actually picked shown alongside for cross-reference.
function bilingualName(kr, en) {
  if (kr && en && kr !== en) return `${kr} (${en})`;
  return kr || en || '';
}

function formatItemLine(item) {
  const selections = Array.isArray(item.selections) && item.selections.length
    ? ` (${item.selections.map(s => bilingualName(s.choiceTitleKr, s.choiceTitle)).join(', ')})`
    : '';
  const name = bilingualName(item.title, item.titleEn);
  return `- ${item.qty} x ${name}${selections} — ${formatWon(item.unitPrice * item.qty)}`;
}

function buildMessageText(order) {
  const lines = [
    `🐰 New pre-order #${order.orderCode || 'N/A'}`,
    '',
    `Name: ${order.name}`,
    `Contact: ${order.contact}`,
    `Pickup: ${order.pickupTime}`,
    order.notes ? `Notes: ${order.notes}` : null,
    '',
    'Items:',
    ...order.items.map(formatItemLine),
    '',
    `Estimated total: ${formatWon(order.estimatedTotal)}`,
    '(Customer pays at the counter — confirm final amount there.)',
  ].filter(Boolean);
  return lines.join('\n');
}

const LATEST_MENU_URL = 'https://raw.githubusercontent.com/kimcanal/clumiuniverse/main/data/order-menu.json';

// Menu-only commits are not deployed, so prefer GitHub's copy over the bundled one.
async function loadMenu() {
  try {
    const res = await fetch(LATEST_MENU_URL, { signal: AbortSignal.timeout(3000) });
    const latest = res.ok ? await res.json() : null;
    if (latest?.items?.length && latest.generatedAt > deployedMenu.generatedAt) return latest;
  } catch (error) {
    console.error('[submit-order] could not load latest menu:', error?.message || error);
  }
  return deployedMenu;
}

const MAX_LINES = 30;
const MAX_QTY = 20;

class OrderError extends Error {}

function cleanText(value, maxLength) {
  return typeof value === 'string' ? value.trim().slice(0, maxLength) : '';
}

// Names and prices come from the menu file, never from the request.
function buildItem(menu, line) {
  const item = menu.items.find(entry => entry.id === line?.itemId);
  if (!item || !item.available) throw new OrderError('An item in your cart is no longer available.');
  if (!Number.isInteger(line.qty) || line.qty < 1 || line.qty > MAX_QTY) {
    throw new OrderError('Invalid quantity.');
  }

  const requested = Array.isArray(line.selections) ? line.selections : [];
  const selections = [];
  for (const optionSet of item.optionSets ?? []) {
    const picked = requested.filter(s => s?.optionSetId === optionSet.id);
    const ids = new Set(picked.map(s => s.choiceId));
    if (ids.size !== picked.length
      || picked.length < (optionSet.minChoices ?? 0)
      || picked.length > (optionSet.maxChoices ?? 1)) {
      throw new OrderError('Invalid options.');
    }
    for (const id of ids) {
      const choice = optionSet.choices.find(entry => entry.id === id);
      if (!choice || !choice.available) throw new OrderError('An option in your cart is no longer available.');
      selections.push({
        optionSetTitle: optionSet.titleEn || optionSet.title,
        optionSetTitleKr: optionSet.title,
        choiceTitle: choice.titleEn || choice.title,
        choiceTitleKr: choice.title,
        price: Number(choice.priceValue || 0),
      });
    }
  }
  if (selections.length !== requested.length) throw new OrderError('Invalid options.');

  return {
    title: item.title,
    titleEn: item.titleEn || item.title,
    qty: line.qty,
    unitPrice: selections.reduce((sum, s) => sum + s.price, Number(item.priceValue || 0)),
    selections,
  };
}

function buildOrder(menu, body) {
  if (!body || typeof body !== 'object') throw new OrderError('Invalid request body.');
  if (body.website) throw new OrderError('Rejected.'); // honeypot field was filled in — likely a bot
  const name = cleanText(body.name, 60);
  const contact = cleanText(body.contact, 40);
  if (!name) throw new OrderError('Name is required.');
  if (!contact) throw new OrderError('Contact is required.');
  if (!Array.isArray(body.items) || body.items.length === 0) throw new OrderError('Order has no items.');
  if (body.items.length > MAX_LINES) throw new OrderError('Too many items.');

  const items = body.items.map(line => buildItem(menu, line));
  return {
    orderCode: /^\d{4}$/.test(body.orderCode) ? body.orderCode : '',
    name,
    contact,
    pickupTime: cleanText(body.pickupTime, 20) || 'Not specified',
    notes: cleanText(body.notes, 300),
    items,
    estimatedTotal: items.reduce((sum, item) => sum + item.unitPrice * item.qty, 0),
  };
}

const PICKUP_DELAYS = { ASAP: 0, 'In 15 min': 15, 'In 30 min': 30, 'In 1 hour': 60 };

// 영업시간(한국 시간) 밖의 픽업은 받지 않습니다. 문제가 있으면 손님에게 보여줄 문구를 돌려줍니다.
export function pickupProblem(pickupTime, now = new Date()) {
  const kst = new Date(now.getTime() + 9 * 60 * 60 * 1000);
  const isWeekend = [0, 6].includes(kst.getUTCDay());
  const { open, close } = storeInfo.businessHours[isWeekend ? 'weekend' : 'weekday'];
  const toMinutes = value => Number(value.slice(0, 2)) * 60 + Number(value.slice(3, 5));
  const current = kst.getUTCHours() * 60 + kst.getUTCMinutes();

  let pickup;
  if (Object.hasOwn(PICKUP_DELAYS, pickupTime)) {
    pickup = current + PICKUP_DELAYS[pickupTime];
  } else if (/^([01]\d|2[0-3]):[0-5]\d$/.test(pickupTime)) {
    pickup = toMinutes(pickupTime);
    if (pickup < current - 5) return 'That pickup time has already passed. Please choose a later time.';
  } else {
    return 'Please choose a pickup time.';
  }

  if (pickup < toMinutes(open) || pickup > toMinutes(close)) {
    return `We can only take pickups between ${open} and ${close} (Korea time) today.`;
  }
  return null;
}

async function saveOrderRecord(order, extra) {
  try {
    const store = getStore('orders');
    const key = `${Date.now()}-${order.orderCode || 'unknown'}`;
    await store.setJSON(key, {
      ...order,
      receivedAt: new Date().toISOString(),
      ...extra,
    });
  } catch (error) {
    // The order log is a convenience, not a requirement — never let a storage
    // hiccup block the customer's order from going through.
    console.error('[submit-order] failed to persist order log:', error);
  }
}

async function sendPushNotifications(order) {
  const publicKey = process.env.VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT;
  if (!publicKey || !privateKey || !subject) return; // push not configured yet

  let store;
  let subscriptionKeys;
  try {
    store = getStore('push-subscriptions');
    const { blobs } = await store.list();
    subscriptionKeys = blobs.map(blob => blob.key);
  } catch (error) {
    console.error('[submit-order] failed to list push subscriptions:', error);
    return;
  }
  if (!subscriptionKeys.length) return;

  webpush.setVapidDetails(subject, publicKey, privateKey);

  const itemCount = order.items.length;
  const payload = JSON.stringify({
    title: `🐰 New order #${order.orderCode || 'N/A'}`,
    body: `${order.name} — ${itemCount} item${itemCount === 1 ? '' : 's'}, pickup ${order.pickupTime}`,
  });

  await Promise.all(subscriptionKeys.map(async key => {
    try {
      const subscription = await store.get(key, { type: 'json' });
      if (!subscription) return;
      await webpush.sendNotification(subscription, payload);
    } catch (error) {
      // 404/410 means the browser unsubscribed or the subscription expired —
      // clean it up so future orders don't keep failing against it.
      if (error?.statusCode === 404 || error?.statusCode === 410) {
        await store.delete(key).catch(() => {});
      } else {
        console.error('[submit-order] push send failed:', error?.message || error);
      }
    }
  }));
}

async function finalizeOrder(order, extra) {
  await saveOrderRecord(order, extra);
  await sendPushNotifications(order);
}

export default async (request) => {
  if (request.method !== 'POST') {
    return jsonResponse(405, { ok: false, error: 'Method not allowed.' });
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return jsonResponse(400, { ok: false, error: 'Invalid JSON body.' });
  }

  const menu = await loadMenu();
  let order;
  try {
    order = buildOrder(menu, body);
  } catch (error) {
    if (!(error instanceof OrderError)) throw error;
    return jsonResponse(400, { ok: false, error: error.message });
  }

  const problem = pickupProblem(order.pickupTime);
  if (problem) return jsonResponse(400, { ok: false, code: 'pickup_time', error: problem });

  const messageText = buildMessageText(order);

  const kakaoConfigured = process.env.KAKAO_REST_API_KEY
    && process.env.KAKAO_CLIENT_SECRET
    && process.env.KAKAO_REFRESH_TOKEN;

  if (!kakaoConfigured) {
    console.log('[submit-order] Kakao not configured — order saved:', order.orderCode);
    await finalizeOrder(order, { delivered: null });
    return jsonResponse(200, { ok: true, dryRun: true });
  }

  // Stage 2: real Kakao delivery (runs once the env vars above are set).
  try {
    const tokenRes = await fetch(KAKAO_TOKEN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'refresh_token',
        client_id: process.env.KAKAO_REST_API_KEY,
        client_secret: process.env.KAKAO_CLIENT_SECRET,
        refresh_token: process.env.KAKAO_REFRESH_TOKEN,
      }),
    });
    const tokenData = await tokenRes.json();
    if (!tokenRes.ok || !tokenData.access_token) {
      throw new Error(`Kakao token refresh failed: ${JSON.stringify(tokenData)}`);
    }

    const sendRes = await fetch(KAKAO_SEND_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Authorization: `Bearer ${tokenData.access_token}`,
      },
      body: new URLSearchParams({
        template_object: JSON.stringify({
          object_type: 'text',
          text: messageText,
          link: { web_url: 'https://clumiuniverse.netlify.app/order', mobile_web_url: 'https://clumiuniverse.netlify.app/order' },
        }),
      }),
    });
    const sendData = await sendRes.json();
    if (!sendRes.ok || sendData.result_code !== 0) {
      throw new Error(`Kakao send failed: ${JSON.stringify(sendData)}`);
    }

    await finalizeOrder(order, { delivered: true });
    return jsonResponse(200, { ok: true, dryRun: false });
  } catch (error) {
    console.error('[submit-order] Kakao delivery failed:', error);
    await finalizeOrder(order, { delivered: false, deliveryError: String(error?.message || error) });
    return jsonResponse(502, { ok: false, error: 'Could not deliver the order notification. Please order at the counter instead.' });
  }
};

// 같은 IP의 연속 주문(도배)을 Netlify가 함수 실행 전에 막습니다.
export const config = {
  path: '/api/submit-order',
  rateLimit: { windowLimit: 5, windowSize: 60, aggregateBy: ['ip', 'domain'] },
};
