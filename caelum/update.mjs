/* node update.mjs  ->  refreshes live.json, the backup copy of the weather. The site's hourly GitHub job runs this. */
import {readFile,writeFile} from 'node:fs/promises';
import './feed.js';
const old=JSON.parse(await readFile('live.json','utf8').catch(()=>'{}')),d=await globalThis.caelumFeed(old);
if(![d.T,d.P,d.G,d.V].every(a=>a.length>=48&&a.every(Number.isFinite)))throw Error('bad forecast');
await writeFile('live.json',JSON.stringify(d));console.log('caelum',d.T.length,'hours,',d.alerts.length,'alerts, now near',d.T[24]);
