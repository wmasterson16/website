/* The little sea in the browser tab. Its surface is a w, and it sits as high as the tide in Portland, Maine is right now.
   Without this file (or without the tide) the tab shows favicon.svg, which is the same picture at half tide. */
{
const sea=u=>{const y=38-u*17,p=a=>{const s=y+a;return `M0 ${s-6}C8 ${s+8} 21 ${s+11} 32 ${s-6}C43 ${s+11} 56 ${s+8} 64 ${s-6}V64H0Z`};
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><clipPath id="r"><rect width="64" height="64" rx="15"/></clipPath><g clip-path="url(#r)"><path fill="#f4eedd" d="M0 0h64v64H0z"/><path fill="#8fb3cc" d="${p(-1)}"/><path fill="#2f5f8a" d="${p(10)}"/></g></svg>`};
/* between a high and a low the sea follows half a cosine, near enough */
const level=(t,now)=>{const i=t.findIndex(x=>x[0]>now);if(i<1)return null;const [a,b]=[t[i-1],t[i]],f=(1-Math.cos(Math.PI*(now-a[0])/(b[0]-a[0])))/2,ft=a[1]+(b[1]-a[1])*f;return Math.max(0,Math.min(1,(ft+1)/12))};
const icon=document.querySelector('link[rel=icon][type="image/svg+xml"]');
if(icon)fetch('/lines/data.json').then(r=>r.json()).then(d=>{let was;const set=()=>{const u=level(d.tides,Date.now()/1000);if(u===null)return;const v=Math.round(u*24)/24;if(v===was)return;was=v;const l=icon.cloneNode();l.href='data:image/svg+xml,'+encodeURIComponent(sea(v));document.querySelectorAll('link[rel=icon]').forEach(q=>q.remove());document.head.append(l)};set();setInterval(set,3e5)}).catch(()=>{});
}
