import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { copy, identity, subjectKeys } from './content.mjs';

const formSecret = process.env.FORM_SECRET || randomBytes(32);
const maxAge = 24 * 60 * 60 * 1000;
const rateWindow = 15 * 60 * 1000;
const hits = new Map();
const usedTokens = new Map();
const hitsLimit = 10000;
const sendWindow = 60 * 60 * 1000;
const sendLimit = 40;
let sends = { start: 0, count: 0 };

function prune() {
  const now = Date.now();
  for (const [ip, entry] of hits) {
    if (now - entry.start > rateWindow) hits.delete(ip);
  }
  for (const [nonce, expires] of usedTokens) {
    if (expires < now) usedTokens.delete(nonce);
  }
}

setInterval(prune, rateWindow).unref();

function sign(ticket) {
  return createHmac('sha256', formSecret).update(ticket).digest('hex');
}

export function formToken() {
  const ticket = `${Date.now()}.${randomBytes(18).toString('hex')}`;
  return `${ticket}.${sign(ticket)}`;
}

function readToken(token) {
  if (!/^\d{13}\.[a-f\d]{36}\.[a-f\d]{64}$/.test(token)) return null;
  const [stamp, nonce, signature] = token.split('.');
  const age = Date.now() - Number(stamp);
  if (age < 0 || age > maxAge) return null;
  if (!timingSafeEqual(Buffer.from(signature), Buffer.from(sign(`${stamp}.${nonce}`)))) return null;
  return { nonce, expires: Number(stamp) + maxAge };
}

function ipKey(address) {
  const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(address);
  if (mapped) return mapped[1];
  if (!address.includes(':')) return address;
  const [head, tail] = address.split('%')[0].split('::');
  const front = head ? head.split(':') : [];
  const back = tail ? tail.split(':') : [];
  const groups = tail === undefined ? front : [...front, ...Array(Math.max(0, 8 - front.length - back.length)).fill('0'), ...back];
  return groups.slice(0, 4).map((group) => Number.parseInt(group, 16).toString(16)).join(':');
}

function allowSend() {
  const now = Date.now();
  if (now - sends.start > sendWindow) sends = { start: now, count: 0 };
  sends.count += 1;
  return sends.count <= sendLimit;
}

function allowAttempt(req) {
  const forwardedIp = req.headers['x-forwarded-for']?.split(',').at(-1)?.trim();
  const ip = ipKey((process.env.TRUST_PROXY === '1' ? forwardedIp : null) || req.socket.remoteAddress || 'unknown');
  const now = Date.now();
  const entry = hits.get(ip);

  if (!entry || now - entry.start > rateWindow) {
    if (!entry && hits.size >= hitsLimit) {
      prune();
      if (hits.size >= hitsLimit) return false;
    }
    hits.set(ip, { start: now, count: 1 });
    return true;
  }

  entry.count += 1;
  return entry.count <= 8;
}

const apiKey = process.env.RESEND_API_KEY?.trim();
const sender = process.env.CONTACT_FROM?.trim();
export const deliveryReady = Boolean(apiKey && sender);

async function sendEmail(values, lang, token) {
  const topic = copy[lang].subjects[subjectKeys.indexOf(values.topic)];
  const email = {
    from: sender,
    to: [identity.email],
    reply_to: values.email,
    subject: `[BraveHops] ${topic}`,
    text: `${copy[lang].fields[0]}: ${values.name}\n${copy[lang].fields[1]}: ${values.email}\n${copy[lang].fields[2]}: ${topic}\n\n${values.message}`,
  };
  const idempotencyKey = createHash('sha256').update(token).update(JSON.stringify(email)).digest('hex');
  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'Idempotency-Key': idempotencyKey,
      },
      body: JSON.stringify(email),
      signal: AbortSignal.timeout(8000),
    });
    if (response.ok && typeof (await response.json()).id === 'string') return true;
    console.error('Contact provider did not accept the message.', response.status);
  } catch {
    console.error('Contact provider could not be reached.');
  }
  return false;
}

export async function receiveContact(req, params) {
  const lang = params.get('lang') === 'en' ? 'en' : 'bg';
  const token = params.get('token') || '';
  const values = {
    name: (params.get('name') || '').slice(0, 101).trim(),
    email: (params.get('email') || '').slice(0, 255).trim(),
    topic: params.get('topic') || '',
    message: (params.get('message') || '').slice(0, 4001).trim(),
  };
  const result = (status, code) => ({ status, code, lang, values: code === 'sent' ? {} : values });

  if (req.headers['sec-fetch-site'] === 'cross-site') return result(403, 'invalid');
  if (!allowAttempt(req)) return result(429, 'slow');
  const ticket = readToken(token);
  if (!ticket || usedTokens.has(ticket.nonce)) return result(403, 'expired');
  if (params.get('website')) return result(422, 'invalid');

  const invalid = !values.name || values.name.length > 100 || /[\r\n]/.test(values.name)
    || values.email.length > 254 || !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/u.test(values.email)
    || !subjectKeys.includes(values.topic) || values.message.length < 10 || values.message.length > 4000;
  if (invalid) return result(422, 'invalid');
  if (!deliveryReady) return result(503, 'unavailable');
  if (!allowSend()) return result(429, 'slow');
  usedTokens.set(ticket.nonce, ticket.expires);
  if (!await sendEmail(values, lang, token)) {
    usedTokens.delete(ticket.nonce);
    return result(502, 'error');
  }
  return result(200, 'sent');
}
