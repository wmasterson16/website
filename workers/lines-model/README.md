# lines-model

Cloudflare Worker behind the "enhance" button, and the hourly history. `index.js` and `history.js` are the source, `worker.js` is the built file that gets pasted into Cloudflare, `test.mjs` and `history.test.mjs` check it. What it does and why: `lines/MODEL.md`.

Build: `npm i postal-mime esbuild && npx esbuild entry.js --bundle --format=esm --minify --charset=ascii --outfile=worker.js`

Settings in Cloudflare
- Custom domain: `lines-api.wilmasterson.com` (the site itself is served straight from GitHub, so a route on it would never run)
- KV storage bound as `LINES`
- Send email bound as `EMAIL`, limited to the owner's address
- Workers AI bound as `AI`
- D1 database `lines-history` bound as `DB`
- Cron trigger `50 * * * *`
- Variables `OWNER` (where reports go, the only address whose replies count) and `FROM` (the address replies come back to)
- Email routing sends that `FROM` address to this Worker
