# Daily Philosophy

One phrase of philosophy a day. A plain website: no build step and no account.

- `index.html` holds the page, its phrases and its code.
- `sw.js` keeps the site on the device, so it opens without internet. Change the version at its top whenever a file changes.
- Personal phrases are saved in the visitor's browser. With an account, they are also saved in a Supabase database (`database.sql`), which opens only with that name and password. Never add a password or a personal copy file here.

Published at https://daily-philosophy-zeta.vercel.app. Every change saved to the `main` branch goes online by itself.

## Compiti

- `compiti/` is a second app, for to-dos that come back when they are due. Its widget for the iPhone app Scripting is `compiti/compiti.scripting`, made from `widget-source/compiti/`.
- `shared/account.js` is the account that new apps use. The list itself is never in this repository.
