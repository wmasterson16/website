/* node update.mjs  ->  refreshes live.json. The site's hourly GitHub job runs this.
   Trails and lifts: each mountain's own report. If that doesn't answer, a public hourly copy of it. If neither does, the last good one stays.
   Weather: nine models, all free from Open-Meteo. Tested on five weather stations near these mountains (Dec 2025 to Mar 2026, Nov to Dec 2026):
   temperature and wind do best as half the US national blend and half the average of the rest with the extremes cut;
   rain and snow do best as the middle of them all, so one excited model can't invent a powder day. */
import {readFile,writeFile} from 'node:fs/promises';
export const PLACES={sugarloaf:{base:'https://www.sugarloaf.com',code:'sl',top:[45.0314,-70.3131,1270],low:500,h:[8.5,15.83]},sundayriver:{base:'https://www.sundayriver.com',code:'sr',top:[44.46,-70.88,900],low:245,h:[8,16]}};
const COPY='https://raw.githubusercontent.com/jacobschulman/ski-run-scraper/main/data',UA={'User-Agent':'powder/1.0 (+https://wilmasterson.com/powder)',Accept:'application/json'};
const get=async u=>{const r=await fetch(u,{headers:UA,signal:AbortSignal.timeout(25e3)});if(!r.ok)throw Error(r.status+' '+new URL(u).host);return r.json()};
const list=x=>x==null?[]:Array.isArray(x)?x:[x],on=s=>/^open/i.test(s||'');
// the feed marks grooming in more than one way, so look for the word anywhere it could be
const groomed=t=>Object.entries(t).some(([k,v])=>/groom/i.test(k)?v===true||/^(yes|true|groomed|1)$/i.test(String(v)):k!=='name'&&k!=='comments'&&k!=='description'&&v&&/groomed/i.test(JSON.stringify(v))&&!/not.?groomed|ungroomed/i.test(JSON.stringify(v)));
export function fromReport(d,p){const areas=list(d.facilities?.areas?.area),c=d.currentConditions?.resortwide||{},loc=list(d.currentConditions?.resortLocations?.location)[0]||{},trails={},lifts={};
  for(const a of areas){for(const t of list(a.trails?.trail)){const o=on(t.status),g=groomed(t);if(o||g)trails[t.name]=[+o,+g]}for(const l of list(a.lifts?.lift))lifts[l.name]=[l.status,l.openTime||null,l.closeTime||null]}
  if(!Object.keys(lifts).length)throw Error('no lifts in the report');const n=k=>+(loc[k]?.inches??0)||0;
  return{want:c.numTrailsGroomed,trails,lifts,rep:{open:c.numTrailsOpen??Object.values(trails).filter(t=>t[0]).length,total:c.numTrailsTotal,lifts:c.numLiftsOpen??0,of:c.numLiftsTotal,p:loc.primarySurface||'',s:loc.secondarySurface||'',at:d.updated,snow:{d1:n('snow24Hours'),d2:n('snow48Hours'),d7:n('snow7Days'),season:n('snowSeasonTotal')},base:n('base'),h:p.h}}}
export function fromCopy(t,s,p){const trails={},lifts={};for(const a of t.GroomingAreas){for(const x of a.Trails||[])if(x.IsOpen||x.IsGroomed)trails[x.Name]=[+x.IsOpen,+x.IsGroomed];for(const l of a.Lifts||[])lifts[l.Name]=[l.Status,l.Hours?.Open||null,l.Hours?.Close||null]}
  const f=s.snowfall||{},r=s.terrain||{};return{trails,lifts,rep:{open:r.openTrails,total:r.totalTrails,lifts:Object.values(lifts).filter(l=>on(l[0])).length,of:r.totalLifts,p:s.conditions||'',s:'',at:t.Date,snow:{d1:f['24hour_inches']??0,d2:f['48hour_inches']??0,d7:f['7day_inches']??0,season:f.season_total_inches??0},base:s.baseDepth?.inches??0,h:p.h}}}
async function copy(k,p){const ix=await get(`${COPY}/${k}/terrain/index.json`),[t,s]=await Promise.all([get(`${COPY}/${k}/terrain/${ix.latest}.json`),get(`${COPY}/${k}/snow/latest.json`)]);return fromCopy(t,s,p)}
async function report(k,p){let a=null,b=null;try{a=fromReport(await get(`${p.base}/api/reportpal?resortName=${p.code}&useReportPal=true`),p)}catch(e){console.log(k,'own report:',e.message)}
  const got=a&&Object.values(a.trails).filter(t=>t[1]).length,odd=a&&a.want!=null&&Math.abs(got-a.want)>3;
  if(!a||odd)try{b=await copy(k,p)}catch(e){console.log(k,'copy:',e.message)}
  if(!a){if(b)b.src='copy';return b}if(odd&&b){for(const n in a.trails)a.trails[n][1]=b.trails[n]?.[1]??0;a.src='own, grooming from copy'}else a.src='own';delete a.want;return a}
export const MODELS=['gfs_global','gfs_hrrr','ncep_nbm_conus','ecmwf_ifs','ecmwf_aifs025_single','icon_global','gem_global','gem_regional','gem_hrdps_continental'],NBM='ncep_nbm_conus';
const VARS=['temperature_2m','rain','snowfall','wind_speed_10m','wind_gusts_10m','wind_direction_10m','cloud_cover'],avg=a=>a.reduce((p,q)=>p+q,0)/a.length;
const sorted=a=>a.filter(v=>v!=null).sort((p,q)=>p-q),mid=a=>{a=sorted(a);const n=a.length;return n?n%2?a[n>>1]:(a[n/2-1]+a[n/2])/2:0};
const trim=a=>{a=sorted(a);const c=a.length>=5?Math.floor(a.length*.2):0;return a.length?avg(a.slice(c,a.length-c)):0},lean=(a,b)=>b==null?trim(a):.5*b+.5*trim(a);
const ask=(p,el,v,ms)=>get(`https://api.open-meteo.com/v1/forecast?latitude=${p[0]}&longitude=${p[1]}&elevation=${el}&hourly=${v}&past_days=4&forecast_days=7&temperature_unit=fahrenheit&wind_speed_unit=mph&precipitation_unit=inch&timezone=America%2FNew_York&models=${ms}`);
// all at once. If a model has been retired the whole request fails, so then ask one by one and go on with whoever answers
async function om(p,el,v){try{return await ask(p,el,v,MODELS)}catch(e){console.log('weather, all at once:',e.message);let o=null;for(const m of MODELS)try{const d=await ask(p,el,v,m);o=o||{utc_offset_seconds:d.utc_offset_seconds,hourly:{time:d.hourly.time}};for(const x of v)o.hourly[x+'_'+m]=d.hourly[x]}catch(q){console.log(m,q.message)}if(!o||Object.keys(o.hourly).length<3*v.length+1)throw Error('too few models answered');return o}}
export function blend(a,b){const h=a.hourly,n=h.time.length,at=(src,v,i)=>MODELS.map(m=>src[v+'_'+m]?.[i]),r=(x,d)=>+x.toFixed(d),each=(src,v,d)=>Array.from({length:n},(_,i)=>r(lean(at(src,v,i),src[v+'_'+NBM]?.[i]),d));
  // rain and snow are compared three hours at a time, since models rarely agree on the exact hour
  const wet=v=>{const o=[];for(let i=0;i<n;i+=3){const k=Math.min(3,n-i),s=MODELS.map(m=>{const x=(h[v+'_'+m]||[]).slice(i,i+3).filter(q=>q!=null);return x.length===k?x.reduce((p,q)=>p+q,0):null});for(let j=0;j<k;j++)o.push(r(mid(s)/k,3))}return o};
  const D=Array.from({length:n},(_,i)=>{let s=0,c=0;for(const d of at(h,VARS[5],i))if(d!=null){s+=Math.sin(d*Math.PI/180);c+=Math.cos(d*Math.PI/180)}return Math.round((Math.atan2(s,c)*180/Math.PI+360)%360)});
  // each day's snow by model, lowest and highest left out, to say so when they disagree. A model counts only on days it covers
  const lo=[],hi=[];for(let i=0;i<n;i+=24){const x=sorted(MODELS.map(m=>{const d=(h['snowfall_'+m]||[]).slice(i,i+24).filter(q=>q!=null);return d.length>=20?d.reduce((p,q)=>p+q,0):null})),c=x.length>=5?1:0;lo.push(r(x[c]??0,1));hi.push(r(x[x.length-1-c]??0,1))}
  const off=a.utc_offset_seconds/3600,z=(off<0?'-':'+')+String(Math.abs(off)).padStart(2,'0')+':00';
  return{t0:h.time[0]+':00'+z,T:each(h,VARS[0],1),B:each(b.hourly,VARS[0],1),W:each(h,VARS[3],1),G:each(h,VARS[4],1),C:each(h,VARS[6],0),D,R:wet('rain'),S:wet('snowfall'),sp:[lo,hi],n:MODELS.filter(m=>h['temperature_2m_'+m]?.some(x=>x!=null)).length}}
if(process.argv[1]?.endsWith('update.mjs')){const old=JSON.parse(await readFile('live.json','utf8').catch(()=>'{}')),out={at:new Date().toISOString()};
  for(const[k,p]of Object.entries(PLACES)){const[r,w]=await Promise.allSettled([report(k,p),Promise.all([om(p.top,p.top[2],VARS),om(p.top,p.low,[VARS[0]])]).then(x=>blend(...x))]);const o=old[k]||{};
    const rr=r.status==='fulfilled'&&r.value||null;if(w.status!=='fulfilled')console.log(k,'weather:',w.reason?.message);
    out[k]={wx:w.status==='fulfilled'?w.value:o.wx,rep:rr?.rep||o.rep,trails:rr?.trails||o.trails,lifts:rr?.lifts||o.lifts,src:rr?.src||'old',wxAt:w.status==='fulfilled'?out.at:o.wxAt};
    console.log(k,out[k].src,out[k].rep?.open,'trails open, groomed',Object.values(out[k].trails).filter(t=>t[1]).length)}
  await writeFile('live.json',JSON.stringify(out))}
