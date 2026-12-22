// node update.mjs  →  refreshes data.json. The hourly GitHub job runs this.
import {readFile,writeFile} from 'node:fs/promises';import {pull} from './feed.js';
const old=JSON.parse(await readFile('data.json','utf8').catch(()=>'{}')),d=await pull(old,true);
if(!d){console.error('every source failed, keeping the old data');process.exit(1)}
await writeFile('data.json',JSON.stringify(d));console.log('updated',d.at);
