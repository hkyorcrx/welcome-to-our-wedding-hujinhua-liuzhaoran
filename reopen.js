'use strict'
// Only handle the small entry page and invitation files within this site's scope.
const scope=self.registration.scope
const pageCache='invite-pages:'+scope
const name='invite-2e652ba00d6697a2.js'
const home=new URL('./',scope).href
const boot=new URL(name,scope).href
const card=new URL('card.html',scope).href
const byName=/^invite-[0-9a-f]{16}\.js$/
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms))
async function readCached(url){
 try{return await (await caches.open(pageCache)).match(url)}catch(e){return null}
}
async function save(url,res){
 try{
  if(!res.ok||res.redirected)return
  const cache=await caches.open(pageCache)
  await cache.put(url,res.clone())
 }catch(e){}
}
async function prime(url){
 const res=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer'})
 if(!res.ok||res.redirected)return
 const text=await res.clone().text()
 if(url===boot?!text.includes('window.inviteStarted'):!text.includes(name))return
 await save(url,res)
}
self.addEventListener('install',event=>event.waitUntil((async()=>{
 await Promise.all([home,card,boot].map(url=>prime(url).catch(()=>{})))
 await self.skipWaiting()
})()))
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()))
async function openDocument(request,key){
 const cached=await readCached(key)
 for(let i=0;i<3;i++){
  try{
   const attempt=fetch(request)
   const res=cached?await Promise.race([attempt,wait(2400).then(()=>cached)]):await attempt
   if(res===cached)return cached
   if(res.ok&&!res.redirected){
    const content=await res.clone().text()
    if(content.includes('</html>')&&content.includes('invite-')){if(content.includes(name))await save(key,res);return res}
   }
   if(res.status>=400&&res.status<500&&res.status!==408&&res.status!==429)return res
  }catch(e){}
  if(cached)return cached
  await wait(300*(i+1))
 }
 return new Response('<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>婚礼请柬</title><body style="background:#fbf5e9;color:#762536;text-align:center;padding-top:32vh">网络暂时中断，请稍后再试。<p><button style="padding:12px 24px" onclick="location.reload()">重新打开</button></p></body></html>',{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}})
}
self.addEventListener('fetch',event=>{
 const req=event.request
 if(req.method!=='GET'||!req.url.startsWith(scope))return
 const url=new URL(req.url)
 const path=url.pathname.slice(new URL(scope).pathname.length)
 if(req.mode==='navigate'&&(path===''||path==='index.html'||path==='card.html')){
  event.respondWith(openDocument(req,path==='card.html'?card:home))
 }else if(byName.test(path)){
  event.respondWith((async()=>{
   const clean=new URL(path,scope).href
   if(!url.search){const hit=await readCached(clean);if(hit)return hit}
   const res=await fetch(req)
   if(res.ok&&!res.redirected&&res.headers.get('content-type')?.includes('javascript')){
    await save(clean,res)
   }
   return res
  })())
 }
})
