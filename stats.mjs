/* Runs each time the site publishes. Adds Cloudflare's visitor counter to every page except the private family tree. */
import {readdir,readFile,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
const TAG=`<!-- Cloudflare Web Analytics --><script type='module' src='https://static.cloudflareinsights.com/beacon.min.js' data-cf-beacon='{"token": "673cf0f679504378b35c9c724d54ad2d"}'></script><!-- End Cloudflare Web Analytics -->`;
const root=fileURLToPath(new URL('.',import.meta.url)),skip=new Set(['family-tree','luh-viz','surf']);
const dirs=(await readdir(root,{withFileTypes:true})).filter(d=>d.isDirectory()&&!d.name.startsWith('.')&&!skip.has(d.name)).map(d=>d.name+'/');
let n=0;
for(const d of ['',...dirs]){
  const f=root+d+'index.html',s=await readFile(f,'utf8').catch(()=>null);
  if(!s||s.includes('static.cloudflareinsights.com'))continue;
  const i=s.lastIndexOf('</body>');
  await writeFile(f,i<0?s+'\n'+TAG+'\n':s.slice(0,i)+TAG+'\n'+s.slice(i));n++;
}
console.log('visitor counter on',n,'pages');
