/* photos for the home page first, so a quiet NOAA can't hold them up */
try{await import('../photos/build.mjs')}catch(e){console.log('photos:',e.message)}
if(process.env.GITHUB_ACTIONS)try{await import('../stats.mjs')}catch(e){console.log('stats:',e.message)}
// node update.mjs  →  refreshes data.json. The hourly GitHub job runs this.
import {readFile,writeFile} from 'node:fs/promises';import {pull} from './feed.js';
const old=JSON.parse(await readFile('data.json','utf8').catch(()=>'{}')),d=await pull(old,true);
if(!d){console.error('every source failed, keeping the old data');process.exit(1)}
await writeFile('data.json',JSON.stringify(d));console.log('updated',d.at);
/* a small copy of what the page says right now, for the history. Never lets a problem here stop the forecast */
try{const n=await (await import('./snap.mjs')).run(d);await writeFile('now.json',JSON.stringify(n));console.log('now.json',n.rows.length,'rows')}catch(e){console.log('snapshot:',e.message)}
