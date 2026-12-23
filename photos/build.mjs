/* Runs each time the site publishes. Turns every picture in this folder into a web-sized copy and lists them for the home page. */
import {readdir,writeFile,mkdir,rm} from 'node:fs/promises';
import {execSync} from 'node:child_process';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const here=fileURLToPath(new URL('.',import.meta.url));
const names=(await readdir(here)).filter(n=>/\.(jpe?g|png|webp|avif|tiff?)$/i.test(n)).sort((a,b)=>a.localeCompare(b,'en',{numeric:true}));
if(names.length){
  const box=join(tmpdir(),'photo-tools');await mkdir(box,{recursive:true});
  execSync('npm init -y && npm i sharp@0.33',{cwd:box,stdio:'ignore'});
  const sharp=createRequire(join(box,'x.js'))('sharp'),list=[];
  await mkdir(join(here,'web'),{recursive:true});
  for(const [i,n] of names.entries())try{
    /* rotate() applies the camera's orientation; sharp leaves out location and other camera data by default */
    const o=await sharp(join(here,n)).rotate().resize(2200,2200,{fit:'inside',withoutEnlargement:true}).webp({quality:84}).toFile(join(here,'web',`${i}.webp`));
    list.push({src:`/photos/web/${i}.webp?${Date.now().toString(36)}`,w:o.width,h:o.height});
    if(process.env.GITHUB_ACTIONS)await rm(join(here,n)); /* only the small copy goes on the site */
  }catch(e){console.log('skipped',n,e.message)}
  await writeFile(join(here,'list.json'),JSON.stringify(list));
  console.log(list.length,'photos');
}
