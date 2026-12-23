/* Runs each time the site publishes. Each folder in here is an album, named after the folder. Every picture gets a web-sized
   copy and goes on the list the home page reads. Pictures left outside a folder only show under "all". */
import {readdir,readFile,writeFile,mkdir,rm} from 'node:fs/promises';
import {execSync} from 'node:child_process';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const here=fileURLToPath(new URL('.',import.meta.url)),pic=/\.(jpe?g|png|webp|avif|tiff?)$/i,sort=(a,b)=>a.localeCompare(b,'en',{numeric:true});
const top=await readdir(here,{withFileTypes:true}),files=[];
for(const d of top.filter(d=>d.isDirectory()&&d.name!=='web').map(d=>d.name).sort(sort))for(const n of (await readdir(join(here,d))).filter(n=>pic.test(n)).sort(sort))files.push([d,n]);
for(const n of top.filter(d=>d.isFile()&&pic.test(d.name)).map(d=>d.name).sort(sort))files.push(['',n]);
/* hide.txt: photos to leave off the site without deleting them, one album per line, such as "Switzerland: 5, 10, 11" */
const hide=new Set();for(const l of (await readFile(join(here,'hide.txt'),'utf8').catch(()=>'')).split(/\r?\n/)){const m=l.match(/^\s*([^#:]+?)\s*:(.*)$/);if(m)for(const n of m[2].split(/[,\s]+/).filter(Boolean))hide.add(m[1].toLowerCase()+'/'+n.toLowerCase().replace(/\.\w+$/,'').replace(/^0+(?=\d)/,''))}
const hidden=(a,n)=>hide.has(a.toLowerCase()+'/'+n.toLowerCase().replace(/\.\w+$/,'').replace(/^0+(?=\d)/,''));
if(files.length){
  const box=join(tmpdir(),'photo-tools');await mkdir(box,{recursive:true});
  execSync('npm init -y && npm i sharp@0.33',{cwd:box,stdio:'ignore'});
  const sharp=createRequire(join(box,'x.js'))('sharp'),list=[],v=Date.now().toString(36);
  await mkdir(join(here,'web'),{recursive:true});
  for(const [i,[album,n]] of files.entries())try{
    if(hidden(album,n)){if(process.env.GITHUB_ACTIONS)await rm(join(here,album,n));continue}
    /* rotate() applies the camera's orientation; sharp leaves out location and other camera data by default */
    const o=await sharp(join(here,album,n)).rotate().resize(2200,2200,{fit:'inside',withoutEnlargement:true}).webp({quality:86}).toFile(join(here,'web',`${i}.webp`));
    list.push({src:`/photos/web/${i}.webp?${v}`,w:o.width,h:o.height,album:album.replace(/["<>&]/g,'')});
    if(process.env.GITHUB_ACTIONS)await rm(join(here,album,n)); /* only the small copy goes on the site */
  }catch(e){console.log('skipped',album,n,e.message)}
  await writeFile(join(here,'list.json'),JSON.stringify(list));
  console.log(list.length,'photos');
}
