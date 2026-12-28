import { Resend } from 'resend';

// POST /api/contact: one JSON enquiry in, one plain-text notification out through Resend. The server owns the sender, the recipient and
// the subject; the visitor only supplies the fields below. Every outcome is `{ status, body }` where body is `{ code, fields? }`.
export const contexts = ['general', 'easy', 'share', 'gift', 'venue'];
const subjects = {
  general: 'Brave Hops · General enquiry',
  easy: 'Brave Hops · Easy Breezy enquiry',
  share: 'Brave Hops · Made to Share enquiry',
  gift: 'Brave Hops · Gift box enquiry',
  venue: 'Brave Hops · Venue suggestion',
};
const locales = ['bg', 'en'];
const accepted = ['name', 'email', 'message', 'locale', 'context', 'submissionId', 'website'];
const emailPattern = /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]{1,64}@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)+$/;
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const singleLineControls = /[\u0000-\u001F\u007F\u2028\u2029]/;
const messageControls = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u2028\u2029]/;

const maxBody = 16 * 1024;
const rateWindow = 10 * 60 * 1000;
const rateLimit = 5;
const trackedLimit = 10000;
const sendWindow = 60 * 60 * 1000;
const sendLimit = 40;
const providerTimeout = 8000;

// Returns { value } for a valid enquiry or { fields } naming what is wrong (an empty list means the request itself is malformed).
export function validateContact(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return { fields: [] };
  if (Object.keys(input).some((key) => !accepted.includes(key))) return { fields: [] };
  if (Object.values(input).some((value) => typeof value !== 'string')) return { fields: [] };

  const name = (input.name ?? '').trim();
  const email = (input.email ?? '').trim();
  const message = (input.message ?? '').replace(/\r\n?/g, '\n').trim();
  const fields = [];
  if (!name || name.length > 80 || singleLineControls.test(name)) fields.push('name');
  if (email.length > 254 || !emailPattern.test(email)) fields.push('email');
  if (!message || message.length > 2000 || messageControls.test(message)) fields.push('message');
  if (input.locale !== undefined && !locales.includes(input.locale)) fields.push('locale');
  if (input.context !== undefined && !contexts.includes(input.context)) fields.push('context');
  if (!uuidPattern.test(input.submissionId ?? '')) fields.push('submissionId');
  if (input.website) fields.push('website');
  if (fields.length) return { fields };
  return { value: { name, email, message, locale: input.locale ?? 'unknown', context: input.context ?? 'general', submissionId: input.submissionId.toLowerCase() } };
}

function mailText({ name, email, message, locale, context, submissionId }) {
  return `Name: ${name}\nEmail: ${email}\nLanguage: ${locale}\nTopic: ${context}\nSubmission: ${submissionId}\n\n${message}\n`;
}

// The first two address groups of an IPv6 /64 are what a client controls, so that is what is rate limited.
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

// `origins(req)` lists the origins a browser may submit from; `env` supplies RESEND_API_KEY, CONTACT_FROM_EMAIL and CONTACT_TO_EMAIL
// (and VERCEL / TRUST_PROXY for the client address); `client` replaces the Resend SDK client (tests).
export function createContact({ env = process.env, origins, client }) {
  const apiKey = env.RESEND_API_KEY?.trim();
  const from = env.CONTACT_FROM_EMAIL?.trim();
  const to = env.CONTACT_TO_EMAIL?.trim();
  const resend = client ?? (apiKey ? new Resend(apiKey) : null);
  const hits = new Map();
  let sends = { start: 0, count: 0 };

  const result = (status, code, extra, headers) => ({ status, body: { code, ...extra }, headers });

  // Per-process counter: on serverless or several instances it is only a first line; the shared limit is the platform firewall rule.
  function attempt(req) {
    const forwarded = req.headers['x-forwarded-for']?.split(',').at(-1)?.trim();
    const platform = env.VERCEL ? req.headers['x-vercel-forwarded-for']?.split(',')[0].trim() : null;
    const ip = ipKey(platform || (env.TRUST_PROXY === '1' ? forwarded : null) || req.socket?.remoteAddress || 'unknown');
    const now = Date.now();
    let entry = hits.get(ip);
    if (!entry || now - entry.start > rateWindow) {
      if (!entry && hits.size >= trackedLimit) {
        for (const [key, other] of hits) if (now - other.start > rateWindow) hits.delete(key);
        if (hits.size >= trackedLimit) return rateWindow / 1000;
      }
      entry = { start: now, count: 0 };
      hits.set(ip, entry);
    }
    entry.count += 1;
    return entry.count <= rateLimit ? 0 : Math.max(1, Math.ceil((entry.start + rateWindow - now) / 1000));
  }

  async function readBody(req) {
    if (Number(req.headers['content-length']) > maxBody) return null;
    let length = 0;
    const chunks = [];
    // An oversized body is drained, not stored; the server's request timeout bounds a slow sender.
    for await (const chunk of req) {
      length += chunk.length;
      if (length <= maxBody) chunks.push(chunk);
    }
    return length > maxBody ? null : Buffer.concat(chunks).toString('utf8');
  }

  async function deliver(value) {
    let timer;
    const timeout = new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('timeout')), providerTimeout); });
    try {
      const { data, error } = await Promise.race([
        resend.emails.send(
          { from, to: [to], replyTo: value.email, subject: subjects[value.context], text: mailText(value) },
          { idempotencyKey: `contact/${value.submissionId}` },
        ),
        timeout,
      ]);
      if (!error && data?.id) return true;
      console.error('Contact provider did not accept the message.', error?.name || 'no id');
    } catch (error) {
      console.error('Contact provider failed.', error?.message === 'timeout' ? 'timeout' : error?.name || 'error');
    } finally {
      clearTimeout(timer);
    }
    return false;
  }

  return async function receiveContact(req) {
    const origin = req.headers.origin;
    const fromSite = origin ? origins(req).includes(origin) : req.headers['sec-fetch-site'] === 'same-origin';
    if (!fromSite) return result(403, 'forbidden');
    const wait = attempt(req);
    if (wait) return result(429, 'slow', {}, { 'Retry-After': String(wait) });
    if (!/^application\/json\s*(;|$)/i.test(req.headers['content-type'] || '')) return result(415, 'invalid');

    const text = await readBody(req);
    if (text === null) return result(413, 'too-large', {}, { Connection: 'close' });
    let input;
    try {
      input = JSON.parse(text);
    } catch {
      return result(400, 'invalid');
    }
    const checked = validateContact(input);
    if (!checked.value) return result(400, 'invalid', { fields: checked.fields.filter((field) => field !== 'website' && field !== 'submissionId') });

    if (!resend || !from || !to) {
      console.error('Contact delivery is not configured.');
      return result(503, 'unavailable');
    }
    const now = Date.now();
    if (now - sends.start > sendWindow) sends = { start: now, count: 0 };
    sends.count += 1;
    if (sends.count > sendLimit) return result(429, 'slow', {}, { 'Retry-After': String(Math.ceil((sends.start + sendWindow - now) / 1000)) });
    return (await deliver(checked.value)) ? result(200, 'sent') : result(502, 'error');
  };
}
