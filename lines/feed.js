// Pulls everything from NOAA and returns one object. Runs in the browser and in Node.
import {FEED} from './spots.js';
const J=async(u,o)=>{const r=await fetch(u,o);if(!r.ok)throw Error(r.status+' '+u);return r.json()},U=s=>Date.parse(s)/1000;
const V=['swell_wave','secondary_swell_wave','tertiary_swell_wave','wind_wave'];
// NOAA GFS-Wave (WAVEWATCH III), read through Open-Meteo, which serves NOAA's grid files as JSON.
export async function waves(){
  const z=Object.entries(FEED.zones),q=i=>z.map(([,v])=>v.wave[i]).join();
  const d=await J(`https://marine-api.open-meteo.com/v1/marine?latitude=${q(0)}&longitude=${q(1)}&hourly=wave_height,${V.flatMap(v=>['height','period','direction'].map(k=>v+'_'+k))}&models=ncep_gfswave016&temporal_resolution=hourly_3&forecast_days=8&timezone=America/New_York&timeformat=unixtime`);
  return Object.fromEntries([].concat(d).map((o,i)=>[z[i][0],{t0:o.hourly.time[0],step:o.hourly.time[1]-o.hourly.time[0],hs:o.hourly.wave_height,parts:V.map(v=>['height','period','direction'].map(k=>o.hourly[v+'_'+k]))}]));
}
// National Weather Service gridded forecast: values come as spans, so spread them to hours.
export function spread(field,f,t0,n){const a=Array(n).fill(null);for(const {validTime,value} of field?.values||[]){const [s,d]=validTime.split('/'),m=/P(?:(\d+)D)?(?:T(?:(\d+)H)?)?/.exec(d),h=(+m[1]||0)*24+(+m[2]||0),i=Math.round((U(s)-t0)/3600);for(let k=0;k<h;k++)if(i+k>=0&&i+k<n)a[i+k]=value==null?null:f(value)}return a}
export async function wind(){
  const o={};for(const [k,z] of Object.entries(FEED.zones)){
    const p=await J('https://api.weather.gov/points/'+z.wind),g=(await J(p.properties.forecastGridData)).properties,t0=Math.floor(Date.now()/36e5)*3600,n=168,mph=v=>Math.round(v*.621371);
    o[k]={t0,s:spread(g.windSpeed,mph,t0,n),g:spread(g.windGust,mph,t0,n),d:spread(g.windDirection,v=>v,t0,n),f:spread(g.temperature,v=>Math.round(v*1.8+32),t0,n),c:spread(g.skyCover,v=>v,t0,n),r:spread(g.probabilityOfPrecipitation,v=>v,t0,n)};
  }return o;
}
export async function tides(){
  const d=new Date(Date.now()-864e5).toISOString().slice(0,10).replace(/-/g,'');
  const r=await J(`https://api.tidesandcurrents.noaa.gov/api/prod/datagetter?station=${FEED.tide}&product=predictions&datum=MLLW&begin_date=${d}&range=240&time_zone=gmt&units=english&format=json&interval=hilo`);
  return r.predictions.map(p=>[U(p.t.replace(' ','T')+'Z'),+p.v,p.type]);
}
export async function alerts(){
  const r=await J('https://api.weather.gov/alerts/active?zone='+FEED.alerts);
  return r.features.map(({properties:p})=>({event:p.event,from:U(p.onset||p.effective),to:U(p.ends||p.expires)}));
}
// NDBC buoys. NDBC blocks browsers on other sites, so only the hourly job calls this one. The page itself uses buoysLive.
export function parseBuoy(txt,hours=48){
  const n=s=>s==='MM'||s===undefined?null:+s,rows=txt.trim().split('\n').filter(l=>l[0]!=='#').map(l=>l.trim().split(/\s+/)).map(c=>({t:Date.UTC(c[0],c[1]-1,c[2],c[3],c[4])/1000,wd:n(c[5]),ws:n(c[6]),h:n(c[8]),p:n(c[9]),d:n(c[11]),w:n(c[14])}));
  const last=k=>rows.find(r=>r[k]!=null&&rows[0].t-r.t<6*3600)?.[k]??null,wv=rows.find(r=>r.h!=null&&r.p!=null);
  let prev=1/0;const hist=rows.filter(r=>r.h!=null&&rows[0].t-r.t<hours*3600&&prev-r.t>=3300&&(prev=r.t)).map(r=>[r.t,r.h]).reverse();
  return {t:wv?.t??rows[0].t,h:wv?.h??null,p:wv?.p??null,d:wv?.d??null,water:last('w'),ws:last('ws'),wd:last('wd'),hist};
}
export async function buoys(){
  const o={};for(const id of Object.keys(FEED.buoys)){try{const r=await fetch(`https://www.ndbc.noaa.gov/data/realtime2/${id}.txt`);if(!r.ok)throw Error(r.status);o[id]=parseBuoy(await r.text())}catch(e){console.warn('buoy',id,e.message)}}return o;
}
// The same buoys through IOOS, NOAA's sensor network, which does let a web page read it. About an hour behind.
const IOOS={'44007':'gov-ndbc-44007','44098':'edu_ucsd_cdip_160'};
export async function buoysLive(){
  const since=new Date(Date.now()-50*36e5).toISOString().slice(0,19)+'Z',o={};
  await Promise.all(Object.entries(IOOS).map(async([id,ds])=>{try{const k=id==='44007',v=['time','sea_surface_wave_significant_height','sea_surface_wave_period_at_variance_spectral_density_maximum','sea_surface_wave_from_direction',k?'sea_surface_temperature':'sea_water_temperature'];
    const j=await J(`https://erddap.sensors.ioos.us/erddap/tabledap/${ds}.json?${v.join()}&time%3E=${since}`),r=j.table.rows.map(x=>[U(x[0]),...x.slice(1)]).sort((a,b)=>a[0]-b[0]),w=r.filter(x=>x[1]!=null);if(!w.length)return;
    const z=w.filter(x=>x[2]!=null).at(-1)||w.at(-1),hist=[];for(const x of w)if(!hist.length||x[0]-hist.at(-1)[0]>=3300)hist.push([x[0],x[1]]);
    o[id]={t:z[0],h:z[1],p:z[2]==null?null:Math.round(z[2]),d:z[3],water:r.filter(x=>x[4]!=null).at(-1)?.[4]??null,ws:null,wd:null,hist}}catch(e){console.warn('buoy',id,e.message)}}));
  if(!o['44007'])throw Error('no buoy');return o;
}
// Each part stands alone: if one source is down the rest still refresh.
export async function pull(old={},withBuoys=false){
  const jobs={waves,wind,tides,alerts,buoys:withBuoys?async()=>{const o=await buoys();return o['44007']?.h!=null?o:buoysLive()}:buoysLive},k=Object.keys(jobs),r=await Promise.allSettled(k.map(x=>jobs[x]()));
  const out={...old,at:{...old.at}};let ok=0;r.forEach((x,i)=>{if(x.status==='fulfilled'){out[k[i]]=k[i]==='buoys'?Object.fromEntries([...new Set([...Object.keys(old.buoys||{}),...Object.keys(x.value)])].map(id=>{const a=old.buoys?.[id],b=x.value[id];return[id,!b||a?.t>b.t?a:b]})):x.value;out.at[k[i]]=Math.round(Date.now()/1000);ok++}else console.warn(k[i],x.reason?.message)});
  return ok?out:null;
}
