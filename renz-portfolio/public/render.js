// Turns the portfolio's content into HTML. Used by the public page.
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const lines = value => esc(value).replace(/\n/g, '<br>');
const when = (value, html) => value ? html : '';

const art = {
  gem: `<svg class="motif gem" viewBox="0 0 240 150" aria-hidden="true"><path d="M60 10h120l50 45H10z" fill="#fff" opacity=".16"/><path d="M60 10 85 55H10zM180 10l50 45h-75z" fill="#fff" opacity=".14"/><path d="M85 55 120 10l35 45z" fill="#ffc61a"/><path d="M10 55h75l35 88z" fill="#fff" opacity=".2"/><path d="M85 55h70l-35 88z" fill="#fff" opacity=".42"/><path d="M155 55h75L120 143z" fill="#fff" opacity=".1"/></svg>`,
  taxi: '<div class="motif checker" aria-hidden="true"></div>',
  cactus: `<div class="shot badart" role="img" aria-label="Illustration of BadArt: a wobbly drawing of a cactus above six blank letters"><svg viewBox="0 0 640 400" aria-hidden="true"><rect x="170" y="36" width="300" height="262" rx="10" fill="#fff"/><g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M318 232c-6-40 6-92-2-150" stroke="#4CAF50" stroke-width="36"/><path d="M316 176c-26 8-50 2-52-18-1-12 2-20-1-32" stroke="#4CAF50" stroke-width="20"/><path d="M320 156c22 6 46 4 49-16 2-12-3-22 1-36" stroke="#4CAF50" stroke-width="20"/><path d="M308 100l8 10M326 128l-9 8M309 168l10 7M326 198l-8 9M262 142l7 5M368 126l-6 6" stroke="#1b5e20" stroke-width="4"/><path d="M270 234c30-6 70 5 100-2-4 18-8 34-15 50-22 3-48-2-70 1-5-16-12-32-15-49z" fill="#FF5722" stroke="#FF5722" stroke-width="8"/><path d="M306 70c6-12 20-10 14 3M318 66c10-8 18 2 6 9" stroke="#E91E63" stroke-width="8"/><path d="M412 84c14-12 34 2 24 18-8 12-30 6-26-10M432 62l3-10M452 78l10-5M452 104l9 6" stroke="#FFC107" stroke-width="7"/></g><path d="M222 350h24M256 350h24M290 350h24M324 350h24M358 350h24M392 350h24" stroke="#fff" stroke-width="6" stroke-linecap="round"/><g class="word"><text x="234" y="343" style="transition-delay:0ms">C</text><text x="268" y="343" style="transition-delay:60ms">A</text><text x="302" y="343" style="transition-delay:120ms">C</text><text x="336" y="343" style="transition-delay:180ms">T</text><text x="370" y="343" style="transition-delay:240ms">U</text><text x="404" y="343" style="transition-delay:300ms">S</text></g></svg></div>`
};

function views(project) {
  const { images, note, title } = project;
  const caption = when(note, `<span>${esc(note)}</span>`);
  if (project.art === 'cactus' && !images.length) return `<div class="views"><button type="button" data-reveal aria-pressed="false">Show the word</button>${caption}</div>`;
  const buttons = images.length < 2 ? '' : images.map((image, i) =>
    `<button type="button" aria-pressed="${i === 0}" data-src="${esc(image.src)}" data-alt="${esc(image.alt)}">${esc(image.label || 'Screen ' + (i + 1))}</button>`).join('');
  return when(buttons || caption, `<div class="views" role="group" aria-label="${esc(title)} screens">${buttons}${caption}</div>`);
}

function media(project) {
  const [first] = project.images;
  const picture = first
    ? `<button class="shot" type="button" aria-label="View larger screenshot"><img src="${esc(first.src)}" width="1280" height="800" alt="${esc(first.alt)}"></button>`
    : art[project.art] || '';
  return when(picture, `<div class="media">${picture}${views(project)}</div>`);
}

const codeLink = project => when(project.link, `<a class="text-link" href="${esc(project.link)}">${project.link.includes('github.com') ? 'View the code' : 'Visit the project'}</a>`);
const points = project => when(project.points.length, `<ul>${project.points.map(point => `<li>${esc(point)}</li>`).join('')}</ul>`);

export const featured = projects => projects.filter(p => p.featured).map(p => `<article class="feature"><div class="inner">
${p.images.length ? media(p) : art[p.art] || ''}
<h3>${esc(p.title)}</h3>
<p class="role">${lines(p.role)}</p>
<p>${lines(p.summary)}</p>
${points(p)}
${when(p.result, `<p class="result">${esc(p.result)}</p>`)}
${when(p.stack, `<p class="small">${esc(p.stack)}</p>`)}
${when(p.note && !p.images.length, `<p class="small">${esc(p.note)}</p>`)}
${codeLink(p)}
</div></article>`).join('\n');

export const projects = all => all.filter(p => !p.featured).map(p => `<article class="project">
${media(p)}
<div class="info">
<h3>${esc(p.title)}</h3>
<p class="role">${lines(p.role)}</p>
<p>${lines(p.summary)}</p>
${points(p)}
${when(p.result, `<p>${esc(p.result)}</p>`)}
${when(p.stack, `<p class="small">${esc(p.stack)}</p>`)}
${codeLink(p)}
</div>
</article>`).join('\n');

export const achievements = all => all.map(a =>
  `<li><h3>${esc(a.title)}</h3><p>${lines(a.detail)}</p><span>${esc(a.year)}</span></li>`).join('\n');

export const facts = rows => rows.map(row =>
  `<div><dt>${esc(row.label)}</dt><dd>${lines(row.text)}</dd></div>`).join('\n');
