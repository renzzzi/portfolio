// One admin account. The password is stored only as a salted hash.
import { createHash, createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { ApiError } from './validate.mjs';

const HOURS = 8;
const MAX_TRIES = 5;
const WAIT_MINUTES = 15;

const hash = (password, salt) => scryptSync(password, salt, 64).toString('hex');
const sign = (body, secret) => createHmac('sha256', secret).update(body).digest('base64url');
function same(a, b) {
  const [x, y] = [Buffer.from(a), Buffer.from(b)];
  return x.length === y.length && timingSafeEqual(x, y);
}

function account(password) {
  if (typeof password !== 'string' || password.length < 10 || password.length > 200) {
    throw new ApiError(400, 'Use a password of at least 10 characters.');
  }
  const salt = randomBytes(16).toString('hex');
  // A new secret also signs out every old session.
  return { salt, hash: hash(password, salt), secret: randomBytes(32).toString('hex') };
}

function token({ secret }) {
  const body = Buffer.from(JSON.stringify({ expires: Date.now() + HOURS * 3600e3 })).toString('base64url');
  return { token: `${body}.${sign(body, secret)}`, expiresInHours: HOURS };
}

export const isSetUp = async store => Boolean(await store.get('account', { type: 'json' }));

export async function setUp(store, password) {
  const created = account(password);
  const { modified } = await store.setJSON('account', created, { onlyIfNew: true });
  if (!modified) throw new ApiError(409, 'The admin password is already set. Log in instead.');
  return token(created);
}

export async function logIn(store, password, ip) {
  const saved = await store.get('account', { type: 'json' });
  if (!saved) throw new ApiError(409, 'Open /admin first and create your password.');

  const key = 'tries/' + createHash('sha256').update(ip || 'unknown').digest('hex').slice(0, 24);
  const tries = await store.get(key, { type: 'json' });
  const recent = tries && Date.now() - tries.last < WAIT_MINUTES * 60e3 ? tries.count : 0;
  if (recent >= MAX_TRIES) throw new ApiError(429, `Too many wrong passwords. Try again in ${WAIT_MINUTES} minutes.`);

  if (typeof password !== 'string' || password.length > 200 || !same(hash(password, saved.salt), saved.hash)) {
    await store.setJSON(key, { count: recent + 1, last: Date.now() });
    throw new ApiError(401, 'Wrong password.');
  }
  if (tries) await store.delete(key);
  return token(saved);
}

export async function changePassword(store, current, next, ip) {
  await logIn(store, current, ip);
  const created = account(next);
  await store.setJSON('account', created);
  return token(created);
}

export async function requireAdmin(store, request) {
  const [body, signature] = (request.headers.get('authorization') || '').replace(/^Bearer\s+/i, '').split('.');
  const saved = body && signature && await store.get('account', { type: 'json' });
  if (saved && same(signature, sign(body, saved.secret))) {
    const { expires } = JSON.parse(Buffer.from(body, 'base64url').toString());
    if (expires > Date.now()) return;
  }
  throw new ApiError(401, 'Log in first, then send the token as a Bearer token.');
}
