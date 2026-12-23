# How lines gets better

Every time someone presses **enhance model**, Wil gets an email with what they saw, everything the model believed about that beach at that moment, and one suggested change. **Nothing changes until Wil replies yes.**

## The loop

1. Someone at the beach picks the spot, writes what they see and presses enhance model.
2. The service reads a height and a rating out of their words, compares them with the forecast, and emails Wil a suggestion worked out from every report that beach has had.
3. Wil replies to that email:
   - **yes** applies it. "yes 1" applies only the first line
   - **no** skips it, and that report stops counting
   - **undo** takes back a change that was applied
   - **height +10%** or **rating -5** applies his own number instead
   - anything unclear changes nothing, and it asks again
4. A second email says exactly what changed. The page picks it up within about a minute.

There are two dials per beach: height (0.6 to 1.6 times) and rating (up to 20 points either way). Everything else below still takes an edit by hand.

## Where it runs

A small Cloudflare Worker called `lines-model`. The code is in `workers/lines-model`, and it answers at `lines-api.wilmasterson.com`. The dials and past reports live in its storage, not in this repository. It only accepts replies from Wil's own address that carry the private code from that report's email. If the service is ever down, the page uses the plain forecast and the button opens an email instead.

## What is in the email

One `name: value` per line, after what the person wrote. `none` means the reading was missing. Feet, seconds, mph, Fahrenheit. Directions are compass degrees the thing comes **from**.

| line | what it is |
|---|---|
| they saw | their own words, untouched. This is the answer key |
| lines report | version of this format. Now 1 |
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
| our changes | the approved height and rating changes already in the forecast |
| light | day or dark. Be careful with reports from the dark |
| forecast | how old the wave and wind forecasts were |

## Turning words into numbers

The service reads a height and a rating from the words, and says in the email how it read them. If it read them wrong, reply with your own number. For anything deeper than the two dials, add these to a table by hand and leave one blank rather than guess.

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
5. **How it breaks.** `slope` and the rest of `BREAKS` in `ocean.js`, from seen_break. This changes the picture, not the rating.

## Rules that keep it honest

- The service already does this and the session rule below. Move part of the way, never all of it. With `n` reports, trust them `n / (n + 10)` and keep the old number for the rest.
- Hold back one report in five and never fit on it. If a change does not help those, drop it.
- People write in when it is great or terrible, and rarely when it is average. Do not read that as the beach being extreme.
- Several reports from one session count as one.
- If the buoy nudge is far from 1, the swell forecast was off, not the beach. Do not blame the beach for it.
- Write down every change: date, beach, old number, new number, how many reports, how much closer it got.

## Privacy

This repository is public. Names, email addresses and photos stay in the inbox. Only the numbers and the seen_ columns go in the table. The service keeps the words and numbers of each report, never who sent it.
