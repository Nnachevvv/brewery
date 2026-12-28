import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Readable } from 'node:stream';
import { createContact } from './contact.mjs';

const origin = 'https://bravehops.example';
const env = { CONTACT_FROM_EMAIL: 'Brave Hops <contact@mail.example>', CONTACT_TO_EMAIL: 'inbox@example.com' };
const valid = {
  name: 'Иван Петров',
  email: 'ivan@example.bg',
  message: 'Здравейте!\nИмате ли Easy Breezy в наличност?',
  locale: 'bg',
  context: 'easy',
  submissionId: '0b0f4a3e-6d7c-4a9e-9b7e-5f2b1c3d4e5f',
  website: '',
};

function fakeClient(behaviour = async () => ({ data: { id: 'email_1' }, error: null })) {
  const calls = [];
  return { calls, emails: { send: async (payload, options) => { calls.push({ payload, options }); return behaviour(payload, options); } } };
}

function request(body, { headers = {}, ip = '203.0.113.7' } = {}) {
  const raw = typeof body === 'string' ? body : JSON.stringify(body);
  const req = Readable.from([Buffer.from(raw)]);
  req.headers = { origin, 'content-type': 'application/json', ...headers };
  req.socket = { remoteAddress: ip };
  return req;
}

const setup = (client, extra = {}) => createContact({ env: { ...env, RESEND_API_KEY: 'test', ...extra }, origins: () => [origin], client });

test('sends one fixed-sender notification with Reply-To and an idempotency key', async () => {
  const client = fakeClient();
  const result = await setup(client)(request(valid));
  assert.deepEqual([result.status, result.body], [200, { code: 'sent' }]);
  assert.equal(client.calls.length, 1);
  const { payload, options } = client.calls[0];
  assert.equal(payload.from, env.CONTACT_FROM_EMAIL);
  assert.deepEqual(payload.to, [env.CONTACT_TO_EMAIL]);
  assert.equal(payload.replyTo, 'ivan@example.bg');
  assert.equal(payload.subject, 'Brave Hops · Easy Breezy enquiry');
  assert.match(payload.text, /Здравейте!\nИмате ли Easy Breezy/);
  assert.equal(options.idempotencyKey, `contact/${valid.submissionId}`);
});

test('a retry of the same submission reuses the idempotency key', async () => {
  const client = fakeClient();
  const receive = setup(client);
  await receive(request(valid));
  await receive(request(valid));
  assert.equal(client.calls[0].options.idempotencyKey, client.calls[1].options.idempotencyKey);
});

test('visitor text never reaches the sender, recipient or subject', async () => {
  const client = fakeClient();
  const result = await setup(client)(request({ ...valid, name: 'Eve\r\nBcc: x@example.com', context: 'easy' }));
  assert.deepEqual([result.status, result.body.fields], [400, ['name']]);
  assert.equal(client.calls.length, 0);
});

const rejected = {
  'empty name': [{ ...valid, name: '  ' }, ['name']],
  'name over 80': [{ ...valid, name: 'x'.repeat(81) }, ['name']],
  'email list': [{ ...valid, email: 'a@example.com, b@example.com' }, ['email']],
  'display name': [{ ...valid, email: 'Eve <a@example.com>' }, ['email']],
  'email over 254': [{ ...valid, email: `${'a'.repeat(64)}@${'b'.repeat(63)}.${'c'.repeat(63)}.${'d'.repeat(63)}.${'e'.repeat(63)}` }, ['email']],
  'empty message': [{ ...valid, message: ' \n ' }, ['message']],
  'message over 2000': [{ ...valid, message: 'я'.repeat(2001) }, ['message']],
  'unknown context': [{ ...valid, context: 'free-text' }, ['context']],
  'unknown locale': [{ ...valid, locale: 'de' }, ['locale']],
  'bad submission id': [{ ...valid, submissionId: 'abc' }, []],
  'honeypot filled': [{ ...valid, website: 'http://spam.example' }, []],
  'unexpected field': [{ ...valid, to: 'victim@example.com' }, []],
  'non-string field': [{ ...valid, name: ['x'] }, []],
};
for (const [label, [body, fields]] of Object.entries(rejected)) {
  test(`rejects ${label} without sending`, async () => {
    const client = fakeClient();
    const result = await setup(client)(request(body));
    assert.equal(result.status, 400);
    assert.deepEqual(result.body, fields.length ? { code: 'invalid', fields } : { code: 'invalid', fields: [] });
    assert.equal(client.calls.length, 0);
  });
}

test('accepts accents, punctuation and a 2000-character Cyrillic message', async () => {
  const client = fakeClient();
  const result = await setup(client)(request({ ...valid, name: 'Zoë O’Brien-Иванова', message: 'Благодарим! '.repeat(153).slice(0, 2000) }));
  assert.equal(result.status, 200);
  assert.equal(client.calls.length, 1);
});

test('rejects malformed JSON, wrong content type, oversized and cross-site requests without sending', async () => {
  const client = fakeClient();
  const receive = setup(client);
  assert.equal((await receive(request('{nope'))).status, 400);
  assert.equal((await receive(request(valid, { headers: { 'content-type': 'application/x-www-form-urlencoded' } }))).status, 415);
  assert.equal((await receive(request({ ...valid, message: 'x'.repeat(17000) }))).status, 413);
  assert.equal((await receive(request(valid, { headers: { 'content-length': '99999' } }))).status, 413);
  assert.equal((await receive(request(valid, { headers: { origin: 'https://evil.example' } }))).status, 403);
  assert.equal((await receive(request(valid, { headers: { origin: undefined } }))).status, 403);
  assert.equal(client.calls.length, 0);
});

test('rate limits a client to five attempts per window with Retry-After', async () => {
  const client = fakeClient();
  const receive = setup(client);
  for (let i = 0; i < 5; i++) assert.equal((await receive(request(valid))).status, 200);
  const blocked = await receive(request(valid));
  assert.equal(blocked.status, 429);
  assert.ok(Number(blocked.headers['Retry-After']) > 0);
  assert.equal((await receive(request(valid, { ip: '203.0.113.8' }))).status, 200);
  assert.equal(client.calls.length, 6);
});

test('uses the platform client address on Vercel and ignores spoofed forwarding otherwise', async () => {
  const receive = setup(fakeClient(), { VERCEL: '1' });
  for (let i = 0; i < 5; i++) await receive(request(valid, { headers: { 'x-vercel-forwarded-for': '198.51.100.1', 'x-forwarded-for': `10.0.0.${i}` } }));
  assert.equal((await receive(request(valid, { headers: { 'x-vercel-forwarded-for': '198.51.100.1' } }))).status, 429);
  const plain = setup(fakeClient());
  for (let i = 0; i < 5; i++) await plain(request(valid, { headers: { 'x-forwarded-for': `10.0.0.${i}` } }));
  assert.equal((await plain(request(valid, { headers: { 'x-forwarded-for': '10.0.0.99' } }))).status, 429);
});

test('provider errors, missing ids and timeouts become a generic 502 without exposing details', async () => {
  for (const behaviour of [
    async () => ({ data: null, error: { name: 'validation_error', message: 'secret detail' } }),
    async () => ({ data: {}, error: null }),
    async () => { throw new Error('socket hang up'); },
  ]) {
    const result = await setup(fakeClient(behaviour))(request(valid));
    assert.deepEqual([result.status, result.body], [502, { code: 'error' }]);
  }
});

test('a provider that never answers times out with a 502', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const pending = setup(fakeClient(() => new Promise(() => {})))(request(valid));
  await new Promise((resolve) => setImmediate(resolve));
  t.mock.timers.tick(8000);
  assert.deepEqual((await pending).status, 502);
});

test('missing configuration fails with 503 and never reports success', async () => {
  const client = fakeClient();
  for (const missing of ['CONTACT_TO_EMAIL', 'CONTACT_FROM_EMAIL']) {
    const receive = createContact({ env: { ...env, RESEND_API_KEY: 'test', [missing]: '' }, origins: () => [origin], client });
    assert.deepEqual((await receive(request(valid))).body, { code: 'unavailable' });
  }
  const noKey = createContact({ env, origins: () => [origin] });
  const result = await noKey(request(valid));
  assert.deepEqual([result.status, result.body], [503, { code: 'unavailable' }]);
  assert.equal(client.calls.length, 0);
});
