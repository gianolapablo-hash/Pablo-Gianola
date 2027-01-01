# Daily Philosophy

One phrase of philosophy a day. A plain website: no build step and no account.

- `index.html` holds the page, its phrases and its code.
- `sw.js` keeps the site on the device, so it opens without internet. Change the version at its top whenever a file changes.
- Personal phrases are saved in the visitor's browser. With a private sync link, they are also saved in a Supabase database (`database.sql`), which opens only with that link. Never add such a link or a personal copy file here.

Published at https://daily-philosophy-zeta.vercel.app. Every change saved to the `main` branch goes online by itself.
