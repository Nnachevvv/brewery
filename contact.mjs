import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { copy, identity, subjectKeys } from './content.mjs';

const formSecret = process.env.FORM_SECRET || randomBytes(32);
const maxAge = 24 * 60 * 60 * 1000;
const rateWindow = 15 * 60 * 1000;
const hits = new Map();

const cleanHits = setInterval(() => {
  const cutoff = Date.now() - rateWindow;
  for (const [ip, entry] of hits) {
    if (entry.start < cutoff) hits.delete(ip);
  }
}, rateWindow);
cleanHits.unref();

function sign(ticket) {
  return createHmac('sha256', formSecret).update(ticket).digest('hex');
}

export function formToken() {
  const ticket = `${Date.now()}.${randomBytes(18).toString('hex')}`;
  return `${ticket}.${sign(ticket)}`;
}

function validToken(token) {
  if (!/^\d{13}\.[a-f\d]{36}\.[a-f\d]{64}$/.test(token)) return false;
  const [stamp, nonce, signature] = token.split('.');
  const age = Date.now() - Number(stamp);
  if (age < 0 || age > maxAge) return false;
  return timingSafeEqual(Buffer.from(signature), Buffer.from(sign(`${stamp}.${nonce}`)));
}

function allowAttempt(req) {
  const forwardedIp = req.headers['x-forwarded-for']?.split(',').at(-1)?.trim();
  const ip = (process.env.TRUST_PROXY === '1' ? forwardedIp : null) || req.socket.remoteAddress || 'unknown';
  const now = Date.now();
  const entry = hits.get(ip);

  if (!entry || now - entry.start > rateWindow) {
    if (!entry && hits.size >= 10000) return false;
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
  if (!validToken(token)) return result(403, 'expired');
  if (params.get('website')) return result(422, 'invalid');

  const invalid = !values.name || values.name.length > 100 || /[\r\n]/.test(values.name)
    || values.email.length > 254 || !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/u.test(values.email)
    || !subjectKeys.includes(values.topic) || values.message.length < 10 || values.message.length > 4000;
  if (invalid) return result(422, 'invalid');
  if (!deliveryReady) return result(503, 'unavailable');
  if (!await sendEmail(values, lang, token)) return result(502, 'error');
  return result(200, 'sent');
}
