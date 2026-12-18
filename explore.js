(()=>{
const $=q=>document.querySelector(q),catalog=window.cottonCatalogue
if($('#home')){
 const groups=[['Double Bed','D','double-cotton-bedsheets'],['Anokhi','A','anokhi-cotton-bedsheets'],['Velvet sets','V','velvet-bedsheet-sets'],['Kids prints','K','kids-bedsheets']]
 const section=document.createElement('div')
 section.className='explore'
 const images=groups.map(([label,prefix,url])=>({label,url:url+'.html',pics:catalog.filter(p=>p.sku.startsWith(prefix)).map(p=>p.photo).filter((f,i,a)=>i===a.indexOf(f))}))
 const tiles=images.map(({label,url,pics})=>'<a href="'+url+'"><img loading="lazy" alt="" src="'+pics[0]+'"><b>'+label+' ↗</b></a>').join('')
 const slides=Array.from({length:12},(_,i)=>{
  const {url,pics,label}=images[i%4]
  return '<a href="'+url+'"><img loading="lazy" src="'+pics[(1+Math.floor(i/4))%pics.length]+'" alt="Shop '+label+'"></a>'
 }).join('')
 section.innerHTML='<div class="tileRow">'+tiles+'</div><div class="rail" aria-label="Featured collections">'+slides+'</div><div class="railControls"><button aria-label="Previous photos">←</button><button>Pause</button><button aria-label="Next photos">→</button></div>'
 $('#offers').before(section)
 const rail=section.querySelector('.rail'),[prev,play,next]=section.querySelectorAll('button')
 const track=document.createElement('div')
 track.className='photoTrack'
 const originals=[...rail.children]
 const count=originals.length
 function duplicate(a){
  const copy=a.cloneNode(true)
  copy.tabIndex=-1
  copy.setAttribute('aria-hidden','true')
  return copy
 }
 track.append(...originals.slice(-2).map(duplicate),...originals,...originals.slice(0,2).map(duplicate))
 rail.append(track)
 for(const a of track.children){
  a.draggable=false
  a.firstElementChild.draggable=false
  a.firstElementChild.decoding='async'
 }
 const reduced=matchMedia('(prefers-reduced-motion:reduce)')
 let paused=reduced.matches,visible=false,position=0,step=0,center=0,frame,timer,drag,blockClick=false
 function paint(x){
  position=(x%count+count)%count
  track.style.transform='translate3d('+(center-(position+2)*step)+'px,0,0)'
 }
 function measure(){
  const first=track.children[0].getBoundingClientRect()
  step=track.children[1].getBoundingClientRect().left-first.left
  center=(rail.clientWidth-first.width)/2
  paint(position)
 }
 function stop(){
  clearTimeout(timer)
  cancelAnimationFrame(frame)
 }
 function schedule(delay=1650){
  clearTimeout(timer)
  if(!paused&&visible&&!document.hidden&&!drag)timer=setTimeout(()=>glide(Math.floor(position+.001)+1,2050),delay)
 }
 function glide(target,duration){
  stop()
  const start=position,at=performance.now()
  if(reduced.matches&&paused)duration=0
  function tick(now){
   const t=duration?Math.min(1,Math.max(0,(now-at)/duration)):1
   paint(start+(target-start)*(1-Math.cos(Math.PI*t))/2)
   if(t<1)frame=requestAnimationFrame(tick)
   else schedule()
  }
  frame=requestAnimationFrame(tick)
 }
 function state(){
  play.textContent=paused?'Play':'Pause'
  stop()
  play.setAttribute('aria-label',paused?'Play slideshow':'Pause slideshow')
  if(!paused)schedule(200)
  else if(position%1)glide(Math.round(position),170)
 }
 prev.onclick=()=>glide(Math.ceil(position-.001)-1,480)
 next.onclick=()=>glide(Math.floor(position+.001)+1,480)
 play.onclick=()=>{paused=!paused;state()}
 reduced.onchange=()=>{paused=reduced.matches;state()}
 rail.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0)return
  stop();blockClick=false
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,start:position}
 }
 rail.onpointermove=e=>{
  if(!drag||drag.id!==e.pointerId||!step)return
  const dx=e.clientX-drag.x
  if(!blockClick){
   const dy=Math.abs(e.clientY-drag.y)
   if(dy>7&&dy>Math.abs(dx)){drag=null;glide(Math.round(position),230);return}
   if(Math.abs(dx)<7)return
  }
  if(!blockClick)rail.setPointerCapture(e.pointerId)
  blockClick=true
  paint(drag.start-dx/step)
 }
 function release(e){
  if(!drag||drag.id!==e.pointerId)return
  const delta=(drag.x-e.clientX)/step
  drag=null
  if(blockClick){
   const target=Math.abs(delta)>.09&&e.type==='pointerup'?Math.round(position+Math.sign(delta)*.42):Math.round(position)
   glide(target,370)
  }else if(position%1)glide(Math.round(position),220)
  else schedule()
 }
 window.addEventListener('pointerup',release)
 window.addEventListener('pointercancel',release)
 rail.addEventListener('click',e=>{if(blockClick&&e.detail){e.preventDefault();blockClick=false}},true)
 rail.onfocusin=e=>{
  const i=originals.indexOf(e.target)
  if(i>=0&&e.target.matches(':focus-visible')){stop();rail.scrollLeft=0;paint(i)}
 }
 rail.onfocusout=()=>schedule()
 function resume(){
  stop()
  if(visible&&!document.hidden)schedule(550)
 }
 new ResizeObserver(measure).observe(rail)
 window.addEventListener('pageshow',resume)
 new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;resume()}).observe(rail)
 document.addEventListener('visibilitychange',resume)
 measure();state()
}
const photos=$('.detail .photos')
if(!photos)return
const anchors=[...photos.querySelectorAll('a')],photo=anchors[0].querySelector('img')
const sources=anchors.map(a=>a.href)
photos.innerHTML='<button class="zoom" aria-label="Enlarge photo"></button><div class="thumbs"></div>'
$('.zoom').append(photo)
const viewer=document.createElement('dialog')
viewer.className='viewer'
viewer.innerHTML='<button aria-label="Close photo">×</button><img alt="Enlarged product photo">'
document.body.append(viewer)
let index=0
function show(i){
 index=(i+sources.length)%sources.length
 viewer.querySelector('img').src=photo.src=sources[index]
 document.querySelectorAll('.thumbs button').forEach((b,j)=>b.setAttribute('aria-pressed',j===index))
}
if(sources.length>1)sources.forEach((src,i)=>{
 const b=document.createElement('button')
 b.innerHTML='<img alt="View '+(i+1)+'" src="'+src+'">'
 b.onclick=()=>show(i);$('.thumbs').append(b)
})
$('.zoom').onclick=()=>viewer.showModal()
viewer.onclick=()=>viewer.close()
for(const el of [photos,viewer]){
 let start
 el.ontouchstart=e=>start=e.touches[0].clientX
 el.ontouchend=e=>{const dx=e.changedTouches[0].clientX-start;if(Math.abs(dx)>45)show(index+(dx<0?1:-1))}
 el.onkeydown=e=>{if(['ArrowRight','ArrowLeft'].includes(e.key)){e.preventDefault();show(index+(e.key==='ArrowLeft'?-1:1))}}
}
show(0)
const buttons=[...document.querySelectorAll('.detail [data-cart]')]
for(const b of buttons){
 const qty=document.createElement('div');qty.className='qtyPick'
 qty.innerHTML='<button aria-label="Decrease quantity">−</button><output>1</output><button aria-label="Increase quantity">+</button>'
 b.before(qty)
 const out=qty.querySelector('output')
 qty.onclick=e=>{
  if(e.target.tagName!=='BUTTON')return
  b.dataset.qty=out.value=Math.min(99,Math.max(1,+out.value+(e.target===qty.firstChild?-1:1)))
 }
}
const sku=buttons[0].dataset.cart,print=sku.split('-')[0],p=catalog.find(x=>x.sku===sku)
const desc=document.createElement('div')
desc.className='specs'
desc.innerHTML='<h2>Description</h2><p>'+({D:'Double cotton bedsheet · Mix any prints for the Double Bed offer.',A:'Anokhi cotton bedsheet · Choose Queen or King to suit your mattress.',K:'Kids print bedsheet · 60 × 90 inches.',V:'Four-piece velvet set · One bedsheet, two pillow covers and one blanket cover.'})[sku[0]]+'</p><p>Cash on delivery · Delivery fee confirmed by phone.</p><p>Category · <a href="'+$('.detail').previousElementSibling.href+'">'+$('.detail').previousElementSibling.textContent.replace('← ','')+'</a></p>'
$('.detail article').append(desc)
const reviews=document.createElement('div')
reviews.className='cbReviews'
reviews.innerHTML='<div><h2>Customer reviews</h2><div id="ratingStats" aria-live="polite">Loading ratings…</div></div><div><h3>Rate this design</h3><p>For customers with a completed order</p><div id="rateButtons"></div><p role="status" id="rateStatus"></p></div>'
$('.detail').after(reviews)
const base=['www.cottonbazar.com.np','cottonbazar.com.np'].includes(location.hostname)?'https://cotton-bazar-orders.amanyadav45556.workers.dev':''
async function ratings(){
 try{
 const res=await fetch(base+'/api/ratings?print='+encodeURIComponent(print))
 const {ratings}=await res.json()
 const count=ratings.reduce((s,r)=>s+r.n,0)
 $('#ratingStats').innerHTML='<b>'+(count?(ratings.reduce((s,r)=>s+r.stars*r.n,0)/count).toFixed(1)+' / 5 · '+count+' verified rating'+(count===1?'':'s'):'No ratings yet')+'</b>'+[5,4,3,2,1].map(v=>{
 const n=ratings.find(r=>r.stars===v)?.n||0
 return '<div>'+v+' ★ <progress value="'+n+'" max="'+(count||1)+'"></progress> '+n+'</div>'
 }).join('')
 }catch{$('#ratingStats').textContent='Ratings are temporarily unavailable.'}
}
for(let i=1;i<=5;i++){
 const b=document.createElement('button')
 b.textContent='★';b.setAttribute('aria-label','Rate '+i+' stars')
 b.onclick=async()=>{
 const token=sessionStorage.getItem('cb-shopper'),status=$('#rateStatus')
 if(!token){status.innerHTML='<a href="/customer.html">Sign in to rate this design</a>';return}
 try{
 const r=await fetch(base+'/api/customer/rate',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({sku,stars:i})})
 const result=await r.json()
 if(!r.ok)throw Error(result.error)
 status.textContent='Your rating · '+i+' / 5';await ratings()
 }catch(e){status.textContent=e.message}
 }
 $('#rateButtons').append(b)
}
ratings()
})()
