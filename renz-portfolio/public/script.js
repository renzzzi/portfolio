import * as render from './render.js';

// Light and dark mode. Follows the device until the visitor chooses.
const root = document.documentElement;
const themeButton = document.getElementById('theme');

function setTheme(theme) {
  root.dataset.theme = theme;
  themeButton.setAttribute('aria-label', theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
}

let savedTheme = null;
try { savedTheme = localStorage.getItem('theme'); } catch {}
const startDark = matchMedia('(prefers-color-scheme: dark)').matches;
setTheme(savedTheme || root.dataset.theme || (startDark ? 'dark' : 'light'));

themeButton.addEventListener('click', () => {
  const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
  setTheme(next);
  try { localStorage.setItem('theme', next); } catch {}
});

// Underline the section being read in the navigation.
const links = [...document.querySelectorAll('.nav a')];
const sections = links.map(link => document.querySelector(link.hash));

function markSection() {
  const atEnd = innerHeight + scrollY >= document.documentElement.scrollHeight - 2;
  let current = atEnd ? sections.length - 1 : -1;
  if (!atEnd) sections.forEach((section, i) => {
    if (section.getBoundingClientRect().top < innerHeight * 0.4) current = i;
  });
  links.forEach((link, i) => i === current ? link.setAttribute('aria-current', 'true') : link.removeAttribute('aria-current'));
}
addEventListener('scroll', markSection, { passive: true });
addEventListener('resize', markSection);
markSection();

// Show the latest content from the API. The page already holds a copy, so it
// still works if the API can't be reached.
const put = (id, html) => {
  const element = document.getElementById(id);
  const fresh = document.createElement('template');
  fresh.innerHTML = html;
  if (fresh.innerHTML !== element.innerHTML) element.replaceChildren(fresh.content);
};
const write = (id, text) => {
  const element = document.getElementById(id);
  if (element.textContent !== text) element.textContent = text;
};
const get = async name => {
  const response = await fetch('api/' + name);
  if (!response.ok) throw new Error(name);
  return response.json();
};

get('projects').then(items => {
  put('featured', render.featured(items));
  put('projects', render.projects(items));
  markSection();
}).catch(() => {});
get('achievements').then(items => put('achievement-list', render.achievements(items))).catch(() => {});
get('profile').then(profile => {
  write('intro', profile.intro);
  write('about-lead', profile.aboutLead);
  write('about-body', profile.aboutText);
  put('skills', render.facts(profile.skills));
  put('education', render.facts(profile.education));
  write('email', profile.email);
  document.getElementById('email').href = 'mailto:' + profile.email;
  for (const id of ['github', 'linkedin']) {
    document.getElementById(id).href = profile[id];
    document.getElementById(id).hidden = !profile[id];
  }
}).catch(() => {});

// Project pictures: switch screens, open one larger, show BadArt's word.
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const viewer = document.getElementById('viewer');
document.getElementById('work').addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button) return;
  const image = button.closest('.media').querySelector('.shot img');
  if (button.matches('.shot')) {
    const large = viewer.querySelector('img');
    large.src = image.src;
    large.alt = image.alt;
    viewer.showModal();
  } else if (button.dataset.src) {
    image.src = button.dataset.src;
    image.alt = button.dataset.alt;
    if (!calm.matches) image.animate({ opacity: [0.2, 1] }, 250);
    button.parentElement.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b === button));
  } else {
    const shown = button.closest('.media').querySelector('.badart').classList.toggle('revealed');
    button.setAttribute('aria-pressed', shown);
    button.textContent = shown ? 'Hide the word' : 'Show the word';
  }
});
viewer.addEventListener('click', event => {
  if (event.target.tagName !== 'IMG') viewer.close();
});

// Contact
const copyButton = document.getElementById('copy');
copyButton.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(document.getElementById('email').textContent);
    copyButton.textContent = 'Email copied';
  } catch {
    copyButton.textContent = 'Select the address above to copy it';
  }
  setTimeout(() => { copyButton.textContent = 'Copy email'; }, 2500);
});

const form = document.getElementById('message-form');
form.addEventListener('submit', async event => {
  event.preventDefault();
  const note = document.getElementById('form-note');
  const button = form.querySelector('button');
  button.disabled = true;
  note.textContent = 'Sending…';
  try {
    const response = await fetch('api/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(Object.fromEntries(new FormData(form)))
    });
    if (!response.ok) throw new Error();
    form.reset();
    note.textContent = 'Message sent. Thank you, I’ll reply by email.';
  } catch {
    note.textContent = 'Your message wasn’t sent. Please email me at the address on this page instead.';
  }
  button.disabled = false;
});
