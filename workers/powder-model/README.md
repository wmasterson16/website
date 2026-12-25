# powder-model

Cloudflare Worker behind "are you skiing?" on `/powder/`. `index.js` is the source, `worker.js` is the built file that goes into Cloudflare, `test.mjs` checks it. Separate from lines on purpose.

## The loop
1. A skier picks a trail, writes how the snow is, and presses enhance. Their own screen changes right away. Nobody else's does.
2. The owner gets an email: their words, how they were read, everything the model knew, and suggested changes.
3. He replies **yes**, **yes 1**, **no**, **undo**, exact numbers (**ice +10**, **wet -10**, **wear +20**), or plain words ("a bit icier"), which come back as a proposal first. Unclear replies change nothing.
4. Two kinds of change:
   - **today only**: that trail shows what the skier saw, others groomed the same way move about a third as much, and it halves every ten hours
   - **from now on**: small lasting dials, moved `n / (n + 4)` of the way for a trail and `n / (n + 8)` for a mountain, where n is sessions. The whole mountain waits for three

Dials: ice and wet for each trail and each mountain, up to 35 points either way. Wear is how fast skiers scrape a mountain off, up to 70% either way.

When the maths in `powder/snow.js` changes, raise `MODEL` in `powder/app.js` so older reports stop counting.

## Settings in Cloudflare
- Custom domain `powder-api.wilmasterson.com`
- KV storage bound as `POWDER`, send email bound as `EMAIL`, Workers AI bound as `AI`
- Variables `OWNER` (where reports go, the only address whose replies count) and `FROM` (the address replies come back to)
- Email routing sends that `FROM` address to this Worker

Build: `npm i postal-mime esbuild && npx esbuild entry.js --bundle --format=esm --minify --charset=ascii --outfile=worker.js`
