// The CMS. It edits the portfolio through the same API that Postman uses.
const main = document.getElementById('main');
const tabs = document.getElementById('tabs');
let theme = null;
try { theme = localStorage.getItem('theme'); } catch {}
document.documentElement.dataset.theme = theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');

let token = '';
try { token = sessionStorage.getItem('token') || ''; } catch {}
function keepToken(value) {
  token = value;
  try { value ? sessionStorage.setItem('token', value) : sessionStorage.removeItem('token'); } catch {}
}

// Small helpers ------------------------------------------------------------

// el('p.hint', { id: 'x' }, 'text', child) makes an element. Text is always inserted as text.
function el(tag, props = {}, ...children) {
  const [name, ...classes] = tag.split('.');
  const node = Object.assign(document.createElement(name), props);
  if (classes.length) node.className = classes.join(' ');
  node.append(...children.flat().filter(child => child !== null && child !== undefined && child !== ''));
  return node;
}

async function api(method, path, body) {
  const file = body instanceof Blob;
  let response;
  try {
    response = await fetch('../api/' + path, {
      method,
      headers: { ...(token && { authorization: 'Bearer ' + token }), ...(body && { 'content-type': file ? body.type : 'application/json' }) },
      body: file ? body : body && JSON.stringify(body)
    });
  } catch {
    throw new Error('Could not reach the site. Check your connection and try again.');
  }
  const data = await response.json().catch(() => null);
  if (!data) throw new Error('The API isn’t running. Check that Netlify built the site and its functions.');
  if (response.status === 401 && token && path !== 'password') {
    keepToken('');
    showLogin('You were logged out. Log in again to continue.');
  }
  if (!response.ok) throw new Error(data.error);
  return data;
}

let toastTimer;
function toast(message) {
  const box = document.getElementById('toast');
  box.textContent = message;
  box.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => box.classList.remove('show'), 3500);
}

// Runs an action from a button, stops double clicks, and shows any error.
async function run(button, action) {
  button.disabled = true;
  try { await action(); } catch (error) { toast(error.message); }
  button.disabled = false;
}
const action = (label, work, style = 'plain') => {
  const button = el(`button.${style}`, { type: 'button' }, label);
  button.onclick = () => run(button, work);
  return button;
};

function confirmDelete(what) {
  const dialog = document.getElementById('confirm');
  dialog.querySelector('p').textContent = `Delete ${what}? This can’t be undone.`;
  return new Promise(resolve => {
    dialog.returnValue = 'no';
    dialog.querySelectorAll('button').forEach(button => { button.onclick = () => dialog.close(button.value); });
    dialog.onclose = () => resolve(dialog.returnValue === 'yes');
    dialog.showModal();
  });
}

const show = (...nodes) => { main.replaceChildren(...nodes); };
const top = (title, ...buttons) => el('div.top', {}, el('h1', {}, title), el('div.actions', {}, buttons));

// Form fields --------------------------------------------------------------

let fieldCount = 0;
function field(label, value = '', { type = 'text', hint, rows, ...props } = {}) {
  const id = 'field-' + ++fieldCount;
  const input = rows ? el('textarea', { id, rows, value, ...props }) : el('input', { id, type, value, ...props });
  return { input, node: el('div', {}, el('label', { htmlFor: id }, label), hint ? el('p.hint', {}, hint) : null, input), value: () => input.value };
}

function check(label, checked) {
  const input = el('input', { type: 'checkbox', checked });
  return { node: el('label.check', {}, input, label), value: () => input.checked };
}

function choice(label, value, options) {
  const id = 'field-' + ++fieldCount;
  const input = el('select', { id }, Object.entries(options).map(([key, name]) => el('option', { value: key, selected: key === value }, name)));
  return { node: el('div', {}, el('label', { htmlFor: id }, label), input), value: () => input.value };
}

// Rows of a heading and some text, such as skills and education.
function rowsField(title, items, labels) {
  const list = el('div');
  const groups = new Set();
  function add(item = {}) {
    const label = field(labels[0], item.label, { required: true });
    const text = field(labels[1], item.text, { rows: 2, required: true });
    const group = { value: () => ({ label: label.value(), text: text.value() }) };
    const node = el('div.group', {}, label.node, text.node, action('Remove', async () => { node.remove(); groups.delete(group); }));
    groups.add(group);
    list.append(node);
  }
  items.forEach(add);
  return { node: el('fieldset', {}, el('legend', {}, title), list, action('Add a row', async () => add())), value: () => [...groups].map(g => g.value()) };
}

// Makes a picture web-sized before uploading it.
async function shrink(file) {
  const picture = await createImageBitmap(file).catch(() => { throw new Error('That file isn’t an image this browser can open.'); });
  const scale = Math.min(1, 1600 / Math.max(picture.width, picture.height));
  const canvas = el('canvas', { width: Math.round(picture.width * scale), height: Math.round(picture.height * scale) });
  canvas.getContext('2d').drawImage(picture, 0, 0, canvas.width, canvas.height);
  return new Promise(resolve => canvas.toBlob(resolve, 'image/webp', 0.85));
}

function imagesField(items) {
  const list = el('div');
  const groups = new Set();
  function add(item) {
    const label = field('Button name', item.label, { maxLength: 40 });
    const alt = field('What the image shows', item.alt, { maxLength: 300 });
    const group = { value: () => ({ src: item.src, label: label.value(), alt: alt.value() }) };
    const src = /^https:/.test(item.src) ? item.src : '../' + item.src;
    const node = el('div.group', {}, el('img', { src, alt: '' }), el('div', {}, label.node, alt.node), action('Remove', async () => { node.remove(); groups.delete(group); }));
    groups.add(group);
    list.append(node);
  }
  items.forEach(add);
  const id = 'field-' + ++fieldCount;
  const input = el('input', { id, type: 'file', accept: 'image/*' });
  input.onchange = () => run(input, async () => {
    const [file] = input.files;
    if (!file) return;
    try { add({ ...await api('POST', 'images', await shrink(file)), label: '', alt: '' }); } finally { input.value = ''; }
    toast('Image uploaded. Save to show it on the site.');
  });
  return { node: el('fieldset', {}, el('legend', {}, 'Images'), list, el('label', { htmlFor: id }, 'Add an image'), input), value: () => [...groups].map(g => g.value()) };
}

// Builds a form from fields, and saves what they hold.
function editor(fields, save, cancel) {
  const submit = el('button.button', { type: 'submit' }, 'Save');
  const form = el('form', {}, Object.values(fields).map(f => f.node), el('div.actions', {}, submit, cancel ? action('Cancel', async () => cancel()) : null));
  form.onsubmit = event => {
    event.preventDefault();
    run(submit, () => save(Object.fromEntries(Object.entries(fields).map(([name, f]) => [name, f.value()]))));
  };
  return form;
}

// Pages --------------------------------------------------------------------

const kinds = {
  projects: {
    title: 'Projects', one: 'project',
    describe: item => [item.featured ? 'Featured' : '', item.role.replace(/\n/g, ', ')].filter(Boolean).join(': '),
    fields: item => ({
      title: field('Title', item.title, { required: true, maxLength: 120 }),
      role: field('Your role and the date', item.role, { rows: 2, maxLength: 200 }),
      summary: field('Short description', item.summary, { rows: 3, required: true, maxLength: 1000 }),
      points: field('What you did', item.points?.join('\n'), { rows: 4, hint: 'One point per line.' }),
      result: field('Result', item.result, { maxLength: 200 }),
      stack: field('Tech stack', item.stack, { maxLength: 200 }),
      link: field('Link', item.link, { type: 'url', hint: 'GitHub or a live site.' }),
      note: field('Small note', item.note, { maxLength: 300 }),
      featured: check('Feature this at the top of Work', item.featured === true),
      art: choice('Drawing, used when there are no images', item.art || '', { '': 'None', gem: 'Gem', taxi: 'Taxi stripe', cactus: 'BadArt cactus' }),
      images: imagesField(item.images || [])
    }),
    prepare: data => ({ ...data, points: data.points.split('\n') })
  },
  achievements: {
    title: 'Achievements', one: 'achievement',
    describe: item => item.year,
    fields: item => ({
      title: field('Title', item.title, { required: true, maxLength: 120 }),
      detail: field('Details', item.detail, { rows: 3, maxLength: 600 }),
      year: field('Year', item.year, { maxLength: 20 })
    }),
    prepare: data => data
  }
};

async function listPage(name) {
  const kind = kinds[name];
  const items = await api('GET', name);
  const move = (item, position) => async () => { await api('PUT', `${name}/${item.id}`, { position }); await listPage(name); };
  const rows = items.map((item, i) => {
    const up = action('Up', move(item, i - 1));
    const down = action('Down', move(item, i + 1));
    up.disabled = i === 0;
    down.disabled = i === items.length - 1;
    up.ariaLabel = `Move ${item.title} up`;
    down.ariaLabel = `Move ${item.title} down`;
    return el('li', {}, el('div.grow', {}, el('h2', {}, item.title), el('p', {}, kind.describe(item))), up, down,
      action('Edit', async () => editPage(name, item)),
      action('Delete', async () => {
        if (!await confirmDelete(`“${item.title}”`)) return;
        await api('DELETE', `${name}/${item.id}`);
        toast('Deleted');
        await listPage(name);
      }));
  });
  show(top(kind.title, action(`Add ${kind.one}`, async () => editPage(name, {}), 'button')),
    rows.length ? el('ul.rows', {}, rows) : el('p', {}, `Nothing here yet. Add your first ${kind.one}.`));
}

function editPage(name, item) {
  const kind = kinds[name];
  const back = () => listPage(name);
  show(top(item.id ? `Edit ${kind.one}` : `Add ${kind.one}`), editor(kind.fields(item), async data => {
    await api(item.id ? 'PUT' : 'POST', item.id ? `${name}/${item.id}` : name, kind.prepare(data));
    toast('Saved');
    await back();
  }, back));
  scrollTo(0, 0);
}

async function profilePage() {
  const p = await api('GET', 'profile');
  show(top('About'), editor({
    intro: field('Introduction under your name', p.intro, { rows: 4, required: true, maxLength: 600 }),
    aboutLead: field('About, opening line', p.aboutLead, { rows: 2, maxLength: 400 }),
    aboutText: field('About, the rest', p.aboutText, { rows: 5, maxLength: 2000 }),
    email: field('Public email', p.email, { type: 'email', required: true }),
    github: field('GitHub link', p.github, { type: 'url' }),
    linkedin: field('LinkedIn link', p.linkedin, { type: 'url' }),
    skills: rowsField('Skills', p.skills, ['Heading', 'Text']),
    education: rowsField('Education', p.education, ['Years', 'Course and school'])
  }, async data => { await api('PUT', 'profile', data); toast('Saved'); }));
}

async function messagesPage() {
  const items = await api('GET', 'messages');
  show(top('Messages'), items.length ? el('ul.rows', {}, items.map(m => el('li', {},
    el('div.grow', {}, el('h2', {}, m.name), el('p', {}, el('a', { href: 'mailto:' + m.email }, m.email), ', ' + new Date(m.sent).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })), el('p.message', {}, m.message)),
    action('Delete', async () => {
      if (!await confirmDelete(`the message from ${m.name}`)) return;
      await api('DELETE', 'messages/' + m.id);
      toast('Deleted');
      await messagesPage();
    })))) : el('p', {}, 'No messages yet. Anything sent from your contact form shows up here.'));
}

function accountPage() {
  const form = editor({
    current: field('Current password', '', { type: 'password', required: true, autocomplete: 'current-password' }),
    password: field('New password', '', { type: 'password', required: true, minLength: 10, autocomplete: 'new-password', hint: 'At least 10 characters.' })
  }, async data => {
    keepToken((await api('PUT', 'password', data)).token);
    form.reset();
    toast('Password changed');
  });
  show(top('Account', action('Log out', async () => { keepToken(''); await start(); })), form);
}

const pages = { projects: () => listPage('projects'), achievements: () => listPage('achievements'), profile: profilePage, messages: messagesPage, account: accountPage };

async function route() {
  if (!token) return;
  const name = pages[location.hash.slice(1)] ? location.hash.slice(1) : 'projects';
  tabs.hidden = false;
  tabs.querySelectorAll('a').forEach(a => a.hash === '#' + name ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  try { await pages[name](); } catch (error) { if (token) show(el('p.error', {}, error.message)); }
}

// Logging in ---------------------------------------------------------------

function showLogin(message, first = false) {
  tabs.hidden = true;
  const password = field('Password', '', { type: 'password', required: true, minLength: first ? 10 : 1, autocomplete: first ? 'new-password' : 'current-password' });
  const error = el('p.error', { role: 'alert' }, message);
  const submit = el('button.button', { type: 'submit' }, first ? 'Create password' : 'Log in');
  const form = el('form.login', {}, el('h1', {}, first ? 'Create your password' : 'Log in'),
    first ? el('p', {}, 'This is the first visit, so choose the password that will protect this admin. Use at least 10 characters.') : null,
    password.node, error, submit);
  form.onsubmit = async event => {
    event.preventDefault();
    submit.disabled = true;
    error.textContent = '';
    try {
      keepToken((await api('POST', first ? 'setup' : 'login', { password: password.value() })).token);
      await route();
    } catch (problem) { error.textContent = problem.message; }
    submit.disabled = false;
  };
  show(form);
  password.input.focus();
}

async function start() {
  if (token) return route();
  try { showLogin('', !(await api('GET', 'setup')).ready); } catch (error) { show(el('p.error', {}, error.message)); }
}
addEventListener('hashchange', route);
start();
