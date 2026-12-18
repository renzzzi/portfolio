# Renz David Espiritu, portfolio

A portfolio with a small CMS and a REST API. Plain HTML, CSS and JavaScript, no framework. Hosted on Netlify: the API is a Netlify Function and the content is kept in Netlify Blobs.

## Put it online

1. Log in to Netlify.
2. Drop this whole folder (the one with `package.json`) on the deploy area.
3. Open `https://YOUR-SITE.netlify.app/admin/` right away and create the admin password. The first person to open it chooses the password.

If `/admin/` says the API isn't running, deploy from a terminal in this folder instead:

    npm install
    npx netlify-cli deploy --prod

Dropping the folder again updates the code. It doesn't erase what you saved in the admin.

## Test the API in Postman

1. Import `postman/Renz-Portfolio-API.postman_collection.json`.
2. In the collection's Variables tab, set `base_url` to your site's address, without a slash at the end, and `password` to your admin password.
3. Send "Log in", then any other request. You can also run the whole collection. It deletes the test items it adds.

Don't share or upload the collection with your password in it.

## Endpoints

| Address | Anyone | Admin only |
| --- | --- | --- |
| `/api/projects` | GET | POST |
| `/api/projects/:id` | GET | PUT, DELETE |
| `/api/achievements` | GET | POST |
| `/api/achievements/:id` | GET | PUT, DELETE |
| `/api/profile` | GET | PUT |
| `/api/messages` | POST | GET |
| `/api/messages/:id` | | GET, DELETE |
| `/api/images` | | POST |
| `/api/images/:id` | GET | |
| `/api/login` | POST | |
| `/api/password` | | PUT |

Admin requests need the header `Authorization: Bearer <token>`. The token comes from `/api/login` and lasts 8 hours.

## Folders

- `public/` is the website, and `public/admin/` is the CMS.
- `netlify/functions/api.mjs` is the API.
- `netlify/lib/` holds the starting content, the checks on incoming data, and the login.
- `postman/` is the Postman collection.

## Run it on your computer

    npm install
    npx netlify-cli dev --offline
