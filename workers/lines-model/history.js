// The history: what lines said each hour, next to what people saw. Lives in D1, Cloudflare's small free database.
// Nothing here may break a report or an email, so callers wrap it, and it does nothing at all until the DB binding exists.
export const TABLES=[`CREATE TABLE IF NOT EXISTS hours(beach TEXT NOT NULL,at INTEGER NOT NULL,lead INTEGER NOT NULL,ft REAL,score REAL,sea REAL,period REAL,dir REAL,wind REAL,gust REAL,winddir REAL,tide REAL,model INTEGER,made INTEGER,PRIMARY KEY(beach,at,lead)) WITHOUT ROWID`,
 `CREATE TABLE IF NOT EXISTS reports(id TEXT PRIMARY KEY,t INTEGER NOT NULL,beach TEXT NOT NULL,said_ft REAL,said_score REAL,seen_ft REAL,seen_score REAL,shape TEXT,note TEXT,model INTEGER,skip INTEGER DEFAULT 0) WITHOUT ROWID`];
const SET='ft score sea period dir wind gust winddir tide model made'.split(' ').map(c=>c+'=excluded.'+c).join();
const MID={flat:5,poor:12,fair:37,good:64,great:90};
export const setup=async env=>{for(const q of TABLES)await env.DB.prepare(q).run()};
// one query however many rows. The current hour is saved up to two hours early in case the next run is late, and the newest one stays
export async function keep(env,snap,ok){const now=Date.now()/1e3,num=v=>v===null||typeof v==='number'&&isFinite(v);if(!Array.isArray(snap?.rows)||!(Math.abs(now-snap.made)<21600))return 0;
  const rows=snap.rows.slice(0,200).filter(r=>Array.isArray(r)&&r.length===13&&ok(r[0])&&r.slice(1).every(num)&&r[1]>now-86400&&r[1]<now+7*86400);if(!rows.length)return 0;
  const J=k=>`json_extract(value,'$[${k}]')`;await env.DB.prepare(`INSERT INTO hours SELECT ${rows[0].map((_,k)=>J(k)).join()},?2 FROM json_each(?1) WHERE true ON CONFLICT DO UPDATE SET ${SET} WHERE excluded.lead=0 AND excluded.made>made`).bind(JSON.stringify(rows),snap.made).run();return rows.length}
export const saw=(env,r)=>env.DB.prepare('INSERT OR IGNORE INTO reports VALUES(?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11)').bind(r.id,Math.round(r.t/1e3),r.beach,r.ft,r.score,r.seen??null,r.sc??(r.sr?MID[r.sr]:null)??null,r.shape?JSON.stringify(r.shape):null,r.note||'',r.v||1,r.no?1:0).run();
export const skip=(env,id)=>env.DB.prepare('UPDATE reports SET skip=1 WHERE id=?1').bind(id).run();
// close enough: half a foot under three feet, one foot above. Worth going: both sides of 50
export const near=(a,b)=>Math.abs(a-b)<=(b<3?.5:1)+1e-9;
export function grade(R){const o={};for(const r of R){for(const k of['all',r.beach]){const g=o[k]||(o[k]={reports:0,heights:0,right:0,off:0,lean:0,ratings:0,agree:0});g.reports++;
    if(r.seen_ft!=null&&r.said_ft!=null){g.heights++;if(near(r.said_ft,r.seen_ft))g.right++;g.off+=Math.abs(r.said_ft-r.seen_ft);g.lean+=r.said_ft-r.seen_ft}
    if(r.seen_score!=null&&r.said_score!=null){g.ratings++;if((r.said_score>=50)===(r.seen_score>=50))g.agree++}}}
  for(const g of Object.values(o)){if(g.heights){g.off=+(g.off/g.heights).toFixed(2);g.lean=+(g.lean/g.heights).toFixed(2)}else g.off=g.lean=null}return o}
// worked out after each save, so opening the page never touches the database.
// The two sums that read the whole history run once a day, which keeps us far under the free limit
export async function tally(env,old){const now=Math.round(Date.now()/1e3),q=async(s,...b)=>(await env.DB.prepare(s).bind(...b).all()).results;
  const R=await q('SELECT t,beach,said_ft,said_score,seen_ft,seen_score,model FROM reports WHERE skip=0 ORDER BY t DESC LIMIT 2000'),
    out=()=>({made:now,score:grade(R),dots:R.slice(0,300).filter(r=>r.seen_ft!=null&&r.said_ft!=null).map(r=>[r.t-r.t%3600,r.beach,+r.said_ft.toFixed(1),+r.seen_ft.toFixed(1)])});
  const day=Math.floor(now/86400);if(old?.day===day)return{...old,...out()};
  const [c]=await q('SELECT count(*) n,min(at) since,max(at) last FROM hours WHERE lead=0 AND beach=?1','higgins');
  // how much a forecast moves by the time the day comes, over the last 60 days
  const L=await q('SELECT a.lead lead,count(*) n,avg(abs(a.ft-b.ft)) off,avg(CASE WHEN (a.score>=50)=(b.score>=50) THEN 1.0 ELSE 0 END) same FROM hours a JOIN hours b ON b.beach=a.beach AND b.at=a.at AND b.lead=0 WHERE a.lead>0 AND a.at>?1 GROUP BY a.lead ORDER BY a.lead',now-60*86400);
  return{...out(),day,hours:c.n,since:c.since,ahead:L.map(l=>({days:l.lead/24,n:l.n,off:+l.off.toFixed(2),same:+l.same.toFixed(2)}))}}
