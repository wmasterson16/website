# How lines gets better

Every time someone presses **enhance**, Wil gets an email with what they saw, everything the model believed about that beach at that moment, and one suggested change. **Nothing changes until Wil replies yes.**

## The loop

1. Under the best bet, someone at the beach writes what they see on one line, or taps a word (spot on, smaller, bigger, cleaner, messier) to write it for them, and presses enhance. Their own page changes right away and fades back over six hours. Nobody else's does.
2. The service reads a height, a rating and a shape (hollow, mushy, closing out, fast or slow) out of their words, compares them with the forecast, and emails Wil a suggestion worked out from every report that beach has had.
3. Wil replies to that email:
   - **yes** applies it. "yes 1" applies only the first line
   - **no** skips it, and that report stops counting
   - **undo** takes back a change that was applied
   - **height +10%** or **rating -5** applies his own number instead
   - **"mushier and a bit smaller"**, **"more like 22/100"**, or anything else about the waves: it says how it read that and waits for a yes. A reply that starts with "yeah" but describes the waves is treated this way too, never as approval
   - exact numbers also work for shape: **hollow +20**, **mush +20**, **closeouts -10**, **shoulders +10**
   - anything unclear changes nothing, and it asks again
4. A second email says exactly what changed. The page picks it up within about a minute.

There are six dials per beach. Everything else below still takes an edit by hand.

| dial | range | what it does |
|---|---|---|
| height | 0.6 to 1.6 times | size of the surf |
| rating | 20 points either way | the score |
| hollow | -100 to +100 | how steep the bar acts. More makes the lip throw sooner. Full barrels still need prime conditions |
| mush | -100 to +100 | how hard a bad wind hits this beach, in the picture and in the rating |
| closeouts | -100 to +100 | how early the whole wave shuts down at once |
| shoulders | -100 to +100 | less is fast and sectiony, more is slow with long shoulders |

## From swell to surf

Swell height is not surf height. In `surf.js`:

1. `exposure`: how much of each swell gets to the beach, from its direction.
2. `breaker`: how high it stands when it breaks (Komar and Gaughan 1972), brought down to the height a surfer would call.
3. `carry`: short periods lose most of it. Three feet at five seconds is about one foot of surf. From ten seconds up nearly all of it arrives.
4. `bottom`: `lift` in `spots.js`. Old Orchard and Pine Point wear waves down, Gooch's, Fortunes and the rivermouth focus long periods. These started as judgment, so they are the first thing reports should correct.
5. `shore`: too much tide fattens it, hard onshore wind knocks it down, offshore holds it up slightly.

A barrel means prime: wind, period and tide all right at once. On a steep beach that can happen at one foot.

When this math changes, raise `MODEL` in `app.js`. Reports made under an older number stop counting toward suggestions.

## Where it runs

A small Cloudflare Worker called `lines-model`. The code is in `workers/lines-model`, and it answers at `lines-api.wilmasterson.com`. The dials and past reports live in its storage, not in this repository. It only accepts replies from Wil's own address that carry the private code from that report's email. If the service is ever down, the page uses the plain forecast and the button opens an email instead.

## What is in the email

One `name: value` per line, after what the person wrote. `none` means the reading was missing. Feet, seconds, mph, Fahrenheit. Directions are compass degrees the thing comes **from**.

| line | what it is |
|---|---|
| they saw | their own words, untouched. This is the answer key |
| lines report | version of this format. Now 2 |
| beach | id from `spots.js` |
| time, local | when they pressed the button, in UTC and in Maine |
| rating, score | the word shown, and the 0 to 100 behind it. Poor is under 25, fair under 50, good under 78, great above |
| parts | the four things multiplied into the score, each 0 to 1. The score is 100 x size x wind x (0.35 + 0.65 x period) x tide |
| surf ft, shown as | exact surf height from the model, and the range on the page |
| period | average period, weighted by how much each swell adds |
| offshore seas ft | total wave height out at sea, before the beach changes it |
| swell 1 to 4 | each swell: height offshore, period, direction, how much of it reaches this beach (0 to 1), and the surf it makes alone |
| wind | speed, gust, direction |
| offshore | 1 is straight offshore, -1 straight onshore, 0 side-shore |
| wind 3h ago, 6h ago | how it got here. Bumps take hours to build and to settle |
| air, cloud | temperature, and percent covered |
| tide | height, direction, and 0 (low) to 1 (high) |
| shape | what the 3D wave was drawn from: hollow, closing out and mess from 0 to 1, and the Iribarren number (higher breaks harder) |
| buoy 44007, 44098 | what the Portland and Jeffreys Ledge buoys measured, and how old the reading is |
| buoy nudge | how much the forecast was already scaled to match the buoy. 1 is not at all |
| own setting | the visitor's own bigger or smaller setting. Divide surf ft by it to get the plain forecast |
| our changes | the approved dials already in the forecast |
| light | day or dark. Be careful with reports from the dark |
| forecast | how old the wave and wind forecasts were |

## Turning words into numbers

The service reads a height and a rating from the words, and says in the email how it read them. If it read them wrong, reply with your own number. For anything deeper than the six dials, add these to a table by hand and leave one blank rather than guess.

| column | values |
|---|---|
| seen_ft | their surf height in feet. "Waist high" is about 3, "chest" 4, "head high" 5 to 6 |
| seen_rating | flat, poor, fair, good, great |
| seen_texture | glassy, clean, bumpy, blown out |
| seen_break | crumbling, steep, barreling, closing out |
| trust | 1 to 3. 3 is a photo, or someone who knows the beach |

## What gets adjusted

In this order, because the early ones need the fewest reports.

1. **Height at one beach.** Typical value of seen_ft / (surf ft / own setting). If Higgins keeps coming in at 0.8, its forecast is a fifth too big. Needs about 10 trusted reports.
2. **Which swells get in.** If the miss only happens on one swell direction, the fix is `open` or `facing` in `spots.js`, not the height. About 10 reports per direction.
3. **Tide and size windows.** `tide` and `size` in `spots.js`, when the rating is wrong but the height is right.
4. **Wind.** The curves in `rate()` in `surf.js`. These are shared by every beach, so use reports from several.
5. **How it breaks.** The shape dials move from reports. If one sits near its limit, change `slope` and the rest of `BREAKS` in `ocean.js` instead and set the dial back.

## Rules that keep it honest

- The service already does this and the session rule below. Move part of the way, never all of it. With `n` reports, trust them `n / (n + 10)` for height and rating, `n / (n + 3)` for shape, and keep the old number for the rest.
- Hold back one report in five and never fit on it. If a change does not help those, drop it.
- People write in when it is great or terrible, and rarely when it is average. Do not read that as the beach being extreme.
- Several reports from one session count as one.
- If the buoy nudge is far from 1, the swell forecast was off, not the beach. Do not blame the beach for it.
- Write down every change: date, beach, old number, new number, how many reports, how much closer it got.

## Privacy

This repository is public. Names, email addresses and photos stay in the inbox. Only the numbers and the seen_ columns go in the table. The service keeps the words and numbers of each report, never who sent it.

## The history
Every hour `update.mjs` writes `now.json` (made by `snap.mjs`): what the page says at every beach now, and 1, 3 and 5 days out. At ten to every hour the service saves it to a small free database (Cloudflare D1, `lines-history`, bound as `DB`), next to what people reported. `/lines/score/` shows how often the two agree. Close enough is within half a foot under 3 ft and within a foot above.

`snap.mjs` repeats the maths in `app.js`. If you change one, change the other, then run `node snap.test.mjs`.
