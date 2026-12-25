/* Casco Bay Lines, winter 2026-27: the Peaks Island timetable, the down the bay run sheet and the 2026 holiday sheet, all from cascobaylines.com.
   It runs out on May 20, 2027. To add the next season, change the times here and the last day below. */
{
const LAST='2027-05-20',HOLIDAY=['2026-11-26','2026-12-25','2027-01-01'],EVE='2026-12-24';
const M=s=>s.split(' ').map(x=>{const[,h,m,p]=/^(\d+):(\d+)([ap])$/.exec(x);return(h%12+(p==='p'?12:0))*60+ +m});
const day='5:45a 6:45a 7:45a 9:30a 10:45a 12:15p 2:15p 3:15p 4:30p 5:35p 7:15p 8:15p 9:15p',back='6:15a 7:15a 8:15a 10:00a 11:15a 12:45p 2:45p 3:45p 5:00p 6:00p 7:45p 8:45p 9:45p';
const PEAKS={holiday:[M(day),M(back)],week:[M(day+' 10:30p'),M(back+' 10:55p')],late:[M(day+' 10:30p 11:30p'),M(back+' 10:55p 11:55p')]};
/* boat, leaves Portland, back in Portland, which days: d every day, w weekdays, f Fridays, x every day but Friday */
const BAY=[['w','5:00a','7:15a','d'],['w','7:45a','9:15a','d'],['m','8:00a','10:40a','w'],['w','10:00a','12:35p','d'],['m','12:00p','2:55p','d'],['w','3:15p','5:25p','d'],['m','4:15p','5:35p','d'],['w','5:45p','7:55p','d'],['w','8:30p','10:25p','x'],['w','9:15p','11:10p','f']].map(([v,a,b,k])=>({v,dep:M(a)[0],arr:M(b)[0],k}));
const BAYH=[['w','5:00a','7:15a'],['w','7:45a','9:15a'],['w','10:00a','12:35p'],['w','3:15p','5:35p'],['w','5:45p','7:55p'],['w','8:30p','10:25p']].map(([v,a,b])=>({v,dep:M(a)[0],arr:M(b)[0]}));
const CROSS=17,fmt=new Intl.DateTimeFormat('en-CA',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}),memo=new Map();
const parts=t=>{const p={};for(const x of fmt.formatToParts(t))p[x.type]=x.value;return{date:`${p.year}-${p.month}-${p.day}`,min:+p.hour*60+ +p.minute+ +p.second/60}};
function trips(date){if(memo.has(date))return memo.get(date);let q=[];if(date<=LAST){const wd=new Date(date+'T12:00Z').getUTCDay(),hol=HOLIDAY.includes(date),P=hol||date===EVE?PEAKS.holiday:wd===5||wd===6?PEAKS.late:PEAKS.week;q=P[0].map((dep,i)=>({v:'p',dep,arr:P[1][i]+CROSS}));q.push(...(hol?BAYH:BAY.filter(b=>b.k==='d'||b.k==='w'&&wd>0&&wd<6||b.k==='f'&&wd===5||b.k==='x'&&wd!==5)))}memo.set(date,q);return q}
/* every sailing within a day either side of a moment, in real time */
function near(t){const out=[];for(const k of[-1,0,1]){const p=parts(t+k*864e5),z=t+k*864e5-p.min*6e4;for(const q of trips(p.date))out.push({v:q.v,dep:z+q.dep*6e4,arr:z+q.arr*6e4})}return out.sort((a,b)=>a.dep-b.dep)}
globalThis.caelumFerry={near,over:t=>parts(t).date>LAST,next(t){const q=near(t).filter(x=>x.dep>=t-3e4);return{peaks:q.filter(x=>x.v==='p').slice(0,3),bay:q.filter(x=>x.v!=='p').slice(0,3)}}};
}
