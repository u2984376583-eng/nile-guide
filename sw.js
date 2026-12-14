'use strict';
importScripts('./inventory.js');
const resolve=p=>new URL(p,self.registration.scope).href;
self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
function sliceAudio(bytes,range,type){
 const size=bytes.byteLength,match=/^bytes=(\d*)-(\d*)$/i.exec(range);
 const invalid=()=>new Response(null,{status:416,headers:{'Content-Range':'bytes */'+size}});
 if(!match||(!match[1]&&!match[2]))return invalid();
 const start=match[1]?Number(match[1]):Math.max(size-Number(match[2]),0);
 const end=match[1]&&match[2]?Math.min(size-1,Number(match[2])):size-1;
 if(start>end||start>=size)return invalid();
 return new Response(bytes.slice(start,end+1),{status:206,headers:{'Content-Range':'bytes '+start+'-'+end+'/'+size,'Content-Length':String(end-start+1),'Accept-Ranges':'bytes','Content-Type':type||'audio/mpeg'}});
}
async function serve(req){
 const url=new URL(req.url);url.hash='';url.search='';
 const key=url.href===resolve('./')?resolve('index.html'):url.href;
 const hit=await (await caches.open(BUILD)).match(key);
 if(!hit)return fetch(req);
 const range=req.headers.get('Range');
 if(range&&key.endsWith('.mp3'))return sliceAudio(await hit.arrayBuffer(),range,'audio/mpeg');
 return hit
}
self.addEventListener('fetch',e=>{if(!e.request.headers.has('X-Nile-Reload')&&e.request.method==='GET'&&e.request.url.startsWith(self.registration.scope))e.respondWith(serve(e.request))});
