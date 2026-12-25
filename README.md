# wilmasterson.com
`index.html` is the portfolio. Each project is a folder: `lines`, `beat-fingerprint`, `depth`, `photo-visualizer`, `key-lab`, `family-tree`, `outbreak`, `powder`, `caelum`, `concepts`. `surf` and `luh-viz` only forward to the new names.
Edit a file here and the site updates itself in about a minute. The surf report refreshes every hour.
If the surf report stops updating (GitHub pauses scheduled jobs after 60 quiet days), open Actions, pick "refresh and publish" and enable it again.

## Concepts
Each object at wilmasterson.com/concepts is one line in the `CONCEPTS` list inside `concepts/index.html`, plus a place for it in the styles above that list. Its name in the list is also its link: /concepts/#rose.

## Photos
Each folder inside `photos` is an album, and its folder name is the album name. The easiest way to add one: drag the whole folder from your computer onto github.com/wmasterson16/website/upload/main/photos and commit. To add to one, open it, then Add file, Upload files, Commit. For a new album, go to github.com/wmasterson16/website/upload/main/photos/NAME and upload there. The home page shows five at random, new ones on each visit. Every album, and "all", is at wilmasterson.com/photos. Use JPG, PNG or WebP. They show up under the photos section on the home page in about two minutes, shrunk for the web and with location data removed. They appear in file name order, so start a name with `01`, `02` and so on to choose the order. To hide photos without deleting them, list their numbers in `photos/hide.txt`. Delete a file to take it down. The originals stay visible in this public repo, location included, so turn location off before you upload.
To see the layout with stand-in photos, open wilmasterson.com/?demo

## Visitor stats
Counted by Cloudflare Web Analytics (Cloudflare dashboard, Analytics, Web analytics). `stats.mjs` adds the counter to every page each time the site publishes, new projects included. The family tree is left out.

## Credits

depth: [Depth Anything V2 Small](https://huggingface.co/onnx-community/depth-anything-v2-small), Apache 2.0, run in the browser with transformers.js. Photos stay on the visitor's device.

key lab piano: [Salamander Grand Piano](https://archive.org/details/SalamanderGrandPianoV3) by Alexander Holm, CC BY 3.0. Shortened and compressed.
