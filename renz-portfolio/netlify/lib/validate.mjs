// Checks and cleans what the admin or Postman sends. Unknown fields are dropped.
export class ApiError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

function text(value, name, max, required = false) {
  if (value === undefined || value === null) value = '';
  if (typeof value !== 'string' && typeof value !== 'number') throw new ApiError(400, `"${name}" must be text.`);
  value = String(value).trim();
  if (required && !value) throw new ApiError(400, `"${name}" is required.`);
  if (value.length > max) throw new ApiError(400, `"${name}" can be at most ${max} characters.`);
  return value;
}

function list(value, name, max) {
  if (value === undefined || value === null) return [];
  if (!Array.isArray(value)) throw new ApiError(400, `"${name}" must be a list.`);
  if (value.length > max) throw new ApiError(400, `"${name}" can have at most ${max} items.`);
  return value;
}

function link(value, name) {
  value = text(value, name, 500);
  if (value && !/^https?:\/\/[^\s]+$/i.test(value)) throw new ApiError(400, `"${name}" must start with http:// or https://.`);
  return value;
}

function email(value, name = 'email') {
  value = text(value, name, 200, true);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) throw new ApiError(400, `"${name}" must be a valid email address.`);
  return value;
}

function image(item = {}) {
  const src = text(item?.src, 'images.src', 500, true);
  if (!/^(https:\/\/|images\/|api\/images\/)[^\s]+$/.test(src)) throw new ApiError(400, '"images.src" must be an uploaded image or an https:// address.');
  return { src, label: text(item.label, 'images.label', 40), alt: text(item.alt, 'images.alt', 300) };
}

const rows = (value, name) => list(value, name, 20).map(row => ({
  label: text(row?.label, `${name}.label`, 100, true),
  text: text(row?.text, `${name}.text`, 500, true)
}));

export const clean = {
  projects: data => ({
    title: text(data.title, 'title', 120, true),
    role: text(data.role, 'role', 200),
    summary: text(data.summary, 'summary', 1000, true),
    result: text(data.result, 'result', 200),
    points: list(data.points, 'points', 12).map(point => text(point, 'points', 400)).filter(Boolean),
    stack: text(data.stack, 'stack', 200),
    link: link(data.link, 'link'),
    note: text(data.note, 'note', 300),
    featured: data.featured === true,
    art: ['gem', 'taxi', 'cactus'].includes(data.art) ? data.art : '',
    images: list(data.images, 'images', 8).map(image)
  }),
  achievements: data => ({
    title: text(data.title, 'title', 120, true),
    detail: text(data.detail, 'detail', 600),
    year: text(data.year, 'year', 20)
  }),
  profile: data => ({
    email: email(data.email),
    github: link(data.github, 'github'),
    linkedin: link(data.linkedin, 'linkedin'),
    intro: text(data.intro, 'intro', 600, true),
    aboutLead: text(data.aboutLead, 'aboutLead', 400),
    aboutText: text(data.aboutText, 'aboutText', 2000),
    skills: rows(data.skills, 'skills'),
    education: rows(data.education, 'education')
  }),
  message: data => ({
    name: text(data.name, 'name', 100, true),
    email: email(data.email),
    message: text(data.message, 'message', 4000, true)
  })
};
