// The portfolio's REST API. Every address under /api comes here.
import { randomUUID } from 'node:crypto';
import { getStore } from '@netlify/blobs';
import seed from '../lib/seed.mjs';
import { ApiError, clean } from '../lib/validate.mjs';
import { changePassword, isSetUp, logIn, requireAdmin, setUp } from '../lib/auth.mjs';

export const config = { path: ['/api', '/api/*'] };

const IMAGE_TYPES = ['image/webp', 'image/png', 'image/jpeg'];
const MAX_IMAGE = 4 * 1024 * 1024;

const json = (data, status = 200, headers = {}) =>
  Response.json(data, { status, headers: { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...headers } });

async function readBody(request) {
  try {
    const data = await request.json();
    if (data && typeof data === 'object' && !Array.isArray(data)) return data;
  } catch {}
  throw new ApiError(400, 'Send a JSON object in the request body.');
}

const notAllowed = allow => { throw Object.assign(new ApiError(405, `Use ${allow} here.`), { allow }); };
const load = async (store, name) => (await store.get(name, { type: 'json' })) ?? structuredClone(seed[name]);

// GET and POST /api/projects, then GET, PUT and DELETE /api/projects/:id.
// Achievements work the same way. POST and PUT take an optional "position" (0 is first).
async function collection(store, request, name, id) {
  const items = await load(store, name);
  const place = (item, position) => {
    const at = Number.isInteger(position) ? Math.max(0, Math.min(position, items.length)) : items.length;
    items.splice(at, 0, item);
  };

  if (!id) {
    if (request.method === 'GET') return json(items);
    if (request.method !== 'POST') notAllowed('GET or POST');
    await requireAdmin(store, request);
    const body = await readBody(request);
    const item = { id: randomUUID(), ...clean[name](body) };
    place(item, body.position);
    await store.setJSON(name, items);
    return json(item, 201, { location: `/api/${name}/${item.id}` });
  }

  const index = items.findIndex(item => item.id === id);
  if (!['GET', 'PUT', 'DELETE'].includes(request.method)) notAllowed('GET, PUT or DELETE');
  if (request.method !== 'GET') await requireAdmin(store, request);
  if (index < 0) throw new ApiError(404, `Nothing in ${name} has the id "${id}".`);
  if (request.method === 'GET') return json(items[index]);

  const [current] = items.splice(index, 1);
  if (request.method === 'DELETE') {
    await store.setJSON(name, items);
    return json({ deleted: id });
  }
  const body = await readBody(request);
  const item = { id, ...clean[name]({ ...current, ...body }) };
  place(item, body.position ?? index);
  await store.setJSON(name, items);
  return json(item);
}

async function profile(store, request) {
  const current = await load(store, 'profile');
  if (request.method === 'GET') return json(current);
  if (request.method !== 'PUT') notAllowed('GET or PUT');
  await requireAdmin(store, request);
  const updated = clean.profile({ ...current, ...await readBody(request) });
  await store.setJSON('profile', updated);
  return json(updated);
}

async function messages(store, request, id) {
  if (request.method === 'POST' && !id) {
    const body = await readBody(request);
    // "website" is a hidden field. People leave it empty, bots fill it in.
    if (!body.website) {
      const sent = new Date().toISOString();
      const key = `messages/${sent.replace(/\D/g, '')}-${randomUUID().slice(0, 8)}`;
      await store.setJSON(key, { id: key.slice(9), sent, ...clean.message(body) });
    }
    return json({ sent: true }, 201);
  }
  await requireAdmin(store, request);
  if (!id) {
    if (request.method !== 'GET') notAllowed('GET or POST');
    const { blobs } = await store.list({ prefix: 'messages/' });
    const newest = blobs.map(blob => blob.key).sort().reverse().slice(0, 200);
    return json((await Promise.all(newest.map(key => store.get(key, { type: 'json' })))).filter(Boolean));
  }
  if (!['GET', 'DELETE'].includes(request.method)) notAllowed('GET or DELETE');
  const message = await store.get(`messages/${id}`, { type: 'json' });
  if (!message) throw new ApiError(404, 'That message no longer exists.');
  if (request.method === 'GET') return json(message);
  await store.delete(`messages/${id}`);
  return json({ deleted: id });
}

async function images(store, request, id) {
  if (!id) {
    if (request.method !== 'POST') notAllowed('POST');
    await requireAdmin(store, request);
    const type = request.headers.get('content-type')?.split(';')[0];
    if (!IMAGE_TYPES.includes(type)) throw new ApiError(415, 'Send a WebP, PNG or JPEG file as the request body.');
    const file = await request.arrayBuffer();
    if (!file.byteLength || file.byteLength > MAX_IMAGE) throw new ApiError(413, 'The image must be smaller than 4 MB.');
    const key = randomUUID();
    await store.set(`images/${key}`, file, { metadata: { type } });
    return json({ src: `api/images/${key}` }, 201);
  }
  if (request.method !== 'GET') notAllowed('GET');
  const found = await store.getWithMetadata(`images/${id}`, { type: 'arrayBuffer' });
  if (!found) throw new ApiError(404, 'Image not found.');
  return new Response(found.data, {
    headers: { 'content-type': found.metadata.type, 'cache-control': 'public, max-age=31536000, immutable', 'x-content-type-options': 'nosniff' }
  });
}

async function account(store, request, action, ip) {
  if (action === 'setup' && request.method === 'GET') return json({ ready: await isSetUp(store) });
  if (action === 'password') {
    if (request.method !== 'PUT') notAllowed('PUT');
    await requireAdmin(store, request);
    const { current, password } = await readBody(request);
    return json(await changePassword(store, current, password, ip));
  }
  if (request.method !== 'POST') notAllowed('POST');
  const { password } = await readBody(request);
  return action === 'setup' ? json(await setUp(store, password), 201) : json(await logIn(store, password, ip));
}

export default async function api(request, context) {
  const [, , resource, id, extra] = new URL(request.url).pathname.replace(/\/+$/, '').split('/');
  const store = getStore({ name: 'portfolio', consistency: 'strong' });
  try {
    if (extra) throw new ApiError(404, 'There is nothing at this address.');
    switch (resource) {
      case undefined: return json({ name: 'Renz David Espiritu portfolio API', resources: ['/api/projects', '/api/achievements', '/api/profile', '/api/messages'] });
      case 'projects':
      case 'achievements': return await collection(store, request, resource, id);
      case 'messages': return await messages(store, request, id);
      case 'images': return await images(store, request, id);
    }
    if (!id && resource === 'profile') return await profile(store, request);
    if (!id && ['setup', 'login', 'password'].includes(resource)) return await account(store, request, resource, context.ip);
    throw new ApiError(404, 'There is nothing at this address.');
  } catch (error) {
    if (error instanceof ApiError) return json({ error: error.message }, error.status, error.allow ? { allow: error.allow.replace(' or ', ', ') } : {});
    console.error(error);
    return json({ error: 'Something went wrong on the server.' }, 500);
  }
}
