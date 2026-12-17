const assert = require('assert');
const crypto = require('crypto');
const root = require('path').resolve(process.argv[2] || '.');
const common = require(require.resolve('@activepieces/pieces-common', { paths: [root] }));
const calls = [];
let queue = [];
common.httpClient.sendRequest = async (req) => {
  calls.push(req);
  const next = queue.shift();
  if (!next) throw new Error('no mock for ' + req.method + ' ' + req.url);
  if (next.status && next.status >= 400) throw new common.HttpError(req.body, { status: next.status, responseBody: next.body });
  return { status: next.status || 200, headers: {}, body: next.body };
};
const { grades } = require(root + '/dist/src/index.js');
const actions = grades.actions();
const triggers = grades.triggers();
const auth = { type: 'SECRET_TEXT', secret_text: 'gk_live_testkey123' };
const B = '8a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d';
const store = new Map();
const ctxStore = { put: async (k, v) => store.set(k, v), get: async (k) => store.get(k) ?? null, delete: async (k) => store.delete(k) };
let pass = 0;
async function t(name, fn) { calls.length = 0; queue = []; try { await fn(); pass++; console.log('ok  ', name); } catch (e) { console.log('FAIL', name, e.message); process.exitCode = 1; } }

(async () => {
  process.exitCode = 0;
  console.log('actions:', Object.keys(actions).join(', '), '| triggers:', Object.keys(triggers).join(', '));
  await t('list businesses', async () => {
    queue = [{ body: { data: [{ uuid: B, name: 'Acme', location_nickname: 'Main St', address: { city: 'x' } }] } }];
    const out = await actions.list_businesses.run({ auth, propsValue: {} });
    assert.equal(calls[0].url, 'https://app.grades.com/api/v1/companies');
    assert.equal(calls[0].headers.Authorization, 'Bearer gk_live_testkey123');
    assert.equal(out[0].business_id, B); assert.equal(out[0].location_nickname, 'Main St');
  });
  await t('find reviews query', async () => {
    queue = [{ body: { data: [{ uuid: 'r1', rating: 2, source_name: 'Google', site: 'google', response_text: null }] } }];
    const out = await actions.find_reviews.run({ auth, propsValue: { business: B, search: ' late ', min_rating: 1, max_rating: 3, sites: ['Google', ' bbb '], needs_reply: true, published_after: '2026-01-01T00:00:00.000Z', limit: 500 } });
    const u = new URL(calls[0].url);
    assert.equal(u.pathname, `/api/v1/companies/${B}/reviews`);
    assert.equal(u.searchParams.get('s'), 'late'); assert.equal(u.searchParams.get('source_drivers'), 'google,bbb');
    assert.equal(u.searchParams.get('limit'), '100'); assert.equal(u.searchParams.get('needs_reply'), 'true');
    assert.equal(out[0].review_id, 'r1'); assert.equal(out[0].site_name, 'Google');
  });
  await t('find reviews bad rating', async () => {
    await assert.rejects(actions.find_reviews.run({ auth, propsValue: { business: B, min_rating: 6 } }), /1 to 5/);
  });
  await t('get review path encoding', async () => {
    queue = [{ body: { data: { uuid: 'r/1', rating: 5 } } }];
    await actions.get_review.run({ auth, propsValue: { business: B, review: 'r/1' } });
    assert.ok(calls[0].url.endsWith('/reviews/r%2F1'));
  });
  await t('reply posts body', async () => {
    queue = [{ body: { data: { review_uuid: 'r1', text: 'Thanks!', status: 'published', pushed_to_source: true, source_name: 'Google', site: 'google', synced_at: 'x', manual_url: null, push_error: null } } }];
    const out = await actions.reply_to_review.run({ auth, propsValue: { business: B, review: 'r1', text: ' Thanks! ', publish: true, replace: false } });
    assert.equal(calls[0].method, 'POST'); assert.deepEqual(calls[0].body, { text: 'Thanks!', publish: true, replace: false });
    assert.equal(out.status, 'published'); assert.equal(out.posted_to_site, true);
  });
  await t('reply 422 message', async () => {
    queue = [{ status: 422, body: { title: 'Unprocessable', detail: 'This review already has a reply. Send replace: true to overwrite it.' } }];
    await assert.rejects(actions.reply_to_review.run({ auth, propsValue: { business: B, review: 'r1', text: 'Hi' } }), /already has a reply/);
  });
  await t('401 message never echoes key', async () => {
    queue = [{ status: 401, body: { detail: 'bad key gk_live_testkey123' } }];
    await assert.rejects(actions.list_businesses.run({ auth, propsValue: {} }), (e) => /did not accept/.test(e.message) && !e.message.includes('gk_live_testkey123'));
  });
  await t('500 generic', async () => {
    queue = [{ status: 500, body: '<html>' }];
    await assert.rejects(actions.list_businesses.run({ auth, propsValue: {} }), /had a problem/);
  });
  await t('draft reply', async () => {
    queue = [{ body: { data: { draft: 'Thank you Jane!', needs_review: false, failed_rules: [], remaining_this_month: 99 } } }];
    const out = await actions.draft_reply.run({ auth, propsValue: { business: B, review: 'r1', tone: 'friendly', instructions: ' mention hours ' } });
    assert.ok(calls[0].url.endsWith('/reviews/r1/reply-draft'));
    assert.deepEqual(calls[0].body, { tone: 'friendly', instructions: 'mention hours' });
    assert.equal(out.draft, 'Thank you Jane!'); assert.equal(out.remaining_this_month, 99);
  });
  await t('send review request body', async () => {
    queue = [{ body: { data: { id: 'rr1', status: 'scheduled', campaign: { name: 'Default' }, channels: ['email'] }, meta: { existing: false } } }];
    const out = await actions.send_review_request.run({ auth, propsValue: { business: B, name: 'Jane', email: 'jane@example.com', external_ref: 'job-1', delay_minutes: 60, channels: ['email'] } });
    assert.deepEqual(calls[0].body, { contact: { name: 'Jane', email: 'jane@example.com' }, external_ref: 'job-1', delay_minutes: 60, channels: ['email'] });
    assert.equal(out.request_id, 'rr1'); assert.equal(out.already_sent, false);
  });
  await t('send review request needs email or phone', async () => {
    await assert.rejects(actions.send_review_request.run({ auth, propsValue: { business: B, name: 'Jane' } }), /email or a phone/);
    assert.equal(calls.length, 0);
  });
  await t('send review request sms consent incomplete', async () => {
    await assert.rejects(actions.send_review_request.run({ auth, propsValue: { business: B, phone: '555', sms_consent: true, sms_consent_text: 'x' } }), /Consent Wording/);
  });
  const trig = triggers.new_review;
  const ctx = { auth, propsValue: { business: B }, webhookUrl: 'https://cloud.activepieces.com/api/v1/webhooks/abc', store: ctxStore };
  await t('trigger onEnable stores secret', async () => {
    queue = [{ status: 201, body: { data: { id: 'wh1', secret: 'sec' } } }];
    await trig.onEnable(ctx);
    assert.deepEqual(calls[0].body, { url: ctx.webhookUrl, company: B, events: ['review.created'], description: 'Activepieces' });
    assert.deepEqual(store.get('grades_new_review_webhook'), { id: 'wh1', secret: 'sec' });
  });
  await t('trigger onEnable existing -> delete + recreate', async () => {
    queue = [{ body: { data: { id: 'old' }, meta: { existing: true } } }, { status: 204, body: '' }, { status: 201, body: { data: { id: 'wh2', secret: 's2' } } }];
    await trig.onEnable(ctx);
    assert.equal(calls[1].method, 'DELETE'); assert.ok(calls[1].url.endsWith('/webhooks/old'));
    assert.deepEqual(store.get('grades_new_review_webhook'), { id: 'wh2', secret: 's2' });
  });
  await t('trigger onEnable 409 -> delete + recreate', async () => {
    queue = [{ status: 409, body: { code: 'endpoint_exists', endpoint_id: 'old2' } }, { status: 204, body: '' }, { status: 201, body: { data: { id: 'wh3', secret: 's3' } } }];
    await trig.onEnable(ctx);
    assert.ok(calls[1].url.endsWith('/webhooks/old2'));
    assert.equal(store.get('grades_new_review_webhook').id, 'wh3');
  });
  const body = JSON.stringify({ id: 'e1', type: 'review.created', created_at: '2026-12-01T00:00:00Z', company: { uuid: B, name: 'Acme' }, data: { review: { uuid: 'r9', rating: 4, text: 'Nice', site: 'google', source_name: 'Google' } } });
  const sig = (s, b) => { const t0 = '1765000000'; return `t=${t0},v1=${crypto.createHmac('sha256', s).update(`${t0}.${b}`).digest('hex')}`; };
  await t('trigger run valid signature', async () => {
    const out = await trig.run({ ...ctx, payload: { body: JSON.parse(body), rawBody: body, headers: { 'x-grades-signature': sig('s3', body) } } });
    assert.equal(out.length, 1); assert.equal(out[0].review_id, 'r9'); assert.equal(out[0].business_name, 'Acme'); assert.equal(out[0].event_id, 'e1');
  });
  await t('trigger run bad signature dropped', async () => {
    const out = await trig.run({ ...ctx, payload: { body: JSON.parse(body), rawBody: body, headers: { 'x-grades-signature': sig('wrong', body) } } });
    assert.equal(out.length, 0);
  });
  await t('trigger run other event dropped', async () => {
    const b2 = body.replace('review.created', 'review.updated');
    const out = await trig.run({ ...ctx, payload: { body: JSON.parse(b2), rawBody: b2, headers: { 'x-grades-signature': sig('s3', b2) } } });
    assert.equal(out.length, 0);
  });
  await t('trigger test uses samples', async () => {
    queue = [{ body: { data: [JSON.parse(body)] } }];
    const out = await trig.test(ctx);
    const u = new URL(calls[0].url); assert.equal(u.pathname, '/api/v1/webhooks/samples'); assert.equal(u.searchParams.get('event'), 'review.created');
    assert.equal(out[0].review_id, 'r9');
  });
  await t('trigger onDisable deletes, tolerates 404', async () => {
    queue = [{ status: 404, body: { detail: 'Not found' } }];
    await trig.onDisable(ctx);
    assert.ok(calls[0].url.endsWith('/webhooks/wh3')); assert.equal(store.has('grades_new_review_webhook'), false);
  });
  await t('auth validate rejects publishable key', async () => {
    const r = await grades.auth.validate({ auth: 'gk_pub_x' });
    assert.equal(r.valid, false);
  });
  await t('auth validate calls /me', async () => {
    queue = [{ body: { data: { email: 'a@b.c' } } }];
    const r = await grades.auth.validate({ auth: 'gk_live_testkey123' });
    assert.equal(r.valid, true); assert.ok(calls[0].url.endsWith('/api/v1/me'));
  });
  console.log(`${pass} passed`);
  if (process.exitCode) console.log("Some tests failed.");
})();
