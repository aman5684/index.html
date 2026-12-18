(async()=>{
const ownScript=document.currentScript
await window.catalogReady
const $=q=>document.querySelector(q),catalog=window.cottonCatalogue
if($('#home')){
 const groups=[['Double Bed','D','double-cotton-bedsheets'],['Anokhi','A','anokhi-cotton-bedsheets'],['Velvet sets','V','velvet-bedsheet-sets'],['Kids prints','K','kids-bedsheets']]
 const section=document.createElement('div')
 section.className='explore'
 const images=groups.map(([label,prefix,url])=>({label,url:url+'.html',pics:catalog.filter(p=>p.sku.startsWith(prefix)).map(p=>p.photo).filter((f,i,a)=>i===a.indexOf(f))})).filter(g=>g.pics.length)
 const tiles=images.map(({label,url,pics})=>'<a href="'+url+'"><img loading="lazy" alt="" src="'+pics[0]+'"><b>'+label+' ↗</b></a>').join('')
 const slides=Array.from({length:images.length?12:0},(_,i)=>{
  const {url,pics,label}=images[i%images.length]
  return '<a href="'+url+'"><img loading="lazy" src="'+pics[(1+Math.floor(i/images.length))%pics.length]+'" alt="Shop '+label+'"></a>'
 }).join('')
 section.innerHTML='<div class="tileRow">'+tiles+'</div><div class="railControls"><h2>Explore our prints</h2><button aria-label="Previous photos">‹</button><button aria-label="Next photos">›</button></div><div class="rail" aria-label="Featured collections">'+slides+'</div>'
 if(images.length)$('#offers').before(section)
 const [prev,next]=section.querySelectorAll('button')
 carousel(section.querySelector('.rail'),prev,next,true)
 carousel($('#promos'),$('[data-step="-1"]'),$('[data-step="1"]'),false)
}
function carousel(rail,prev,next,centered){
 if(!rail||!prev||!next||rail.children.length<2)return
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
 const pad=centered?2:7
 const clones=offset=>Array.from({length:pad},(_,i)=>duplicate(originals[((offset+i)%count+count)%count]))
 track.append(...clones(-pad),...originals,...clones(0))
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
  track.style.transform='translate3d('+(center-(position+pad)*step)+'px,0,0)'
 }
 function measure(){
  const first=track.children[0].getBoundingClientRect()
  step=track.children[1].getBoundingClientRect().left-first.left
  center=centered?(rail.clientWidth-first.width)/2:0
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
 
  stop()

  if(!paused)schedule(200)
  else if(position%1)glide(Math.round(position),170)
 }
 prev.onclick=()=>glide(Math.ceil(position-.001)-1,480)
 next.onclick=()=>glide(Math.floor(position+.001)+1,480)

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
const sources=[...new Set(anchors.map(a=>a.href))]
photos.innerHTML='<div class="photoStage"><button class="zoom" aria-label="Enlarge photo"></button></div><div class="thumbs"></div>'
$('.zoom').append(photo)
const stage=$('.photoStage'),zoom=$('.zoom'),thumbs=$('.thumbs')
const title=photo.alt
zoom.setAttribute('aria-label','Open full-screen photos')
zoom.setAttribute('aria-haspopup','dialog')
const viewer=document.createElement('dialog')
viewer.className='viewer'
viewer.setAttribute('aria-label',title+' photo gallery')
viewer.innerHTML='<div class="fullFrame"><img></div><button class="closePhoto" aria-label="Close photo">×</button><span class="imageCount" aria-live="polite"></span>'
document.body.append(viewer)
const enlarged=viewer.querySelector('img'),counter=viewer.querySelector('.imageCount')
const motion=matchMedia('(prefers-reduced-motion: reduce)')
const frame=viewer.querySelector('.fullFrame')
const controls=document.createElement('div')
controls.className='photoZoom'
controls.innerHTML='<button aria-label="Zoom out">−</button><button aria-label="Reset zoom" title="Reset zoom">100%</button><button aria-label="Zoom in">+</button>'
viewer.append(controls)
const [minus,reset,plus]=controls.children
const fingers=new Map()
let scale=1,tx=0,ty=0,gesture=null,lastTap=null
function bounds(){
 const width=frame.clientWidth,height=frame.clientHeight
 const fit=Math.min(width/(enlarged.naturalWidth||1),height/(enlarged.naturalHeight||1))
 return [Math.max(0,((enlarged.naturalWidth||1)*fit*scale-width)/2),Math.max(0,((enlarged.naturalHeight||1)*fit*scale-height)/2)]
}
function position(){
 const [x,y]=bounds()
 tx=Math.min(x,Math.max(-x,tx));ty=Math.min(y,Math.max(-y,ty))
 enlarged.style.transform='translate3d('+tx+'px,'+ty+'px,0) scale('+scale+')'
 frame.classList.toggle('magnified',scale>1)
 reset.textContent=Math.round(scale*100)+'%'
 minus.disabled=scale<=1;plus.disabled=scale>=5
}
function zoomAt(value,x=0,y=0){
 enlarged.getAnimations().forEach(a=>a.cancel())
 frame.querySelector('.outgoing')?.remove()
 const old=scale
 scale=Math.min(5,Math.max(1,value))
 tx=x-(x-tx)*scale/old;ty=y-(y-ty)*scale/old
 position()
}
function homeZoom(){
 fingers.clear();gesture=null;lastTap=null
 scale=1;tx=ty=0;position()
}
minus.onclick=()=>zoomAt(scale/1.5)
plus.onclick=()=>zoomAt(scale*1.5)
reset.onclick=homeZoom
viewer.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.metaKey||e.altKey)return
 if(['+','=','-','0'].includes(e.key)){
  e.preventDefault()
  if(e.key==='0')homeZoom()
  else zoomAt(scale*(e.key==='-'?1/1.5:1.5))
 }
})
function point(e){
 const r=frame.getBoundingClientRect()
 return {x:e.clientX-r.left-r.width/2,y:e.clientY-r.top-r.height/2}
}
frame.addEventListener('wheel',e=>{
 e.preventDefault()
 const {x,y}=point(e)
 zoomAt(scale*Math.exp(-Math.sign(e.deltaY)*Math.min(.32,Math.abs(e.deltaY)*(e.deltaMode ? .13 : .004))),x,y)
},{passive:false})
function anchor(multi=false){
 const [a,b]=fingers.values()
 if(!a){gesture=null;return}
 gesture={a,tx,ty,scale,multi,d:b?Math.max(1,Math.hypot(a.x-b.x,a.y-b.y)):0,x:b?(a.x+b.x)/2:a.x,y:b?(a.y+b.y)/2:a.y}
}
frame.onpointerdown=e=>{
 if(e.button!==0||fingers.size>=2)return
 frame.setPointerCapture(e.pointerId)
 fingers.set(e.pointerId,point(e))
 if(fingers.size===2)lastTap=null
 anchor(fingers.size===2)
}
frame.onpointermove=e=>{
 if(!fingers.has(e.pointerId)||!gesture)return
 fingers.set(e.pointerId,point(e))
 const [a,b]=fingers.values(),g=gesture
 if(b){
  const x=(a.x+b.x)/2,y=(a.y+b.y)/2
  scale=Math.min(5,Math.max(1,g.scale*Math.hypot(a.x-b.x,a.y-b.y)/g.d))
  tx=x-(g.x-g.tx)*scale/g.scale
  ty=y-(g.y-g.ty)*scale/g.scale
 }else if(scale>1){
  tx=g.tx+a.x-g.x;ty=g.ty+a.y-g.y
 }
 position()
}
function finish(e){
 if(!fingers.delete(e.pointerId)||!gesture)return
 const g=gesture,{x,y}=point(e),dx=x-g.x,dy=y-g.y
 anchor(true)
 if(e.type!=='pointerup'||g.multi)return
 if(Math.hypot(dx,dy)<9){
  const now=performance.now()
  if(lastTap&&now-lastTap.time<340&&Math.hypot(x-lastTap.x,y-lastTap.y)<34){
   zoomAt(scale>1?1:2.5,x,y);lastTap=null
  }else lastTap={time:now,x,y}
 }else if(scale===1&&Math.abs(dx)>42&&Math.abs(dx)>Math.abs(dy))show(index+(dx<0?1:-1))
}
frame.onpointerup=frame.onpointercancel=frame.onlostpointercapture=finish
new ResizeObserver(position).observe(frame)
enlarged.addEventListener('load',position)
let index=0,timer,inView=false,held=false,enteredFullscreen=false
function schedule(){
 clearTimeout(timer)
 if(sources.length>1&&inView&&!held&&!viewer.open&&!document.hidden&&!motion.matches){
  timer=setTimeout(()=>show(index+1,true),3700)
 }
}
function slide(img,dir,auto){
 const box=img.parentElement
 box.querySelector('.outgoing')?.remove()
 img.getAnimations().forEach(a=>a.cancel())
 if(!motion.matches&&img.complete&&img.naturalWidth){
  const last=img.cloneNode()
  last.className='outgoing'
  last.setAttribute('aria-hidden','true')
  box.append(last)
  const timing={duration:auto?1050:360,easing:'cubic-bezier(.42,0,.2,1)'}
  const move=x=>'translateX('+x+'%)'
  const leaving=last.animate([{transform:move(0)},{transform:move(-100*dir)}],timing)
  leaving.onfinish=()=>last.remove()
  img.animate([{transform:move(100*dir)},{transform:move(0)}],timing)
 }
}
function show(i,auto=false){
 homeZoom()
 const next=(i+sources.length)%sources.length
 if(next!==index)slide(viewer.open?enlarged:photo,i>index?1:-1,auto)
 index=next
 enlarged.src=photo.src=sources[index]
 enlarged.alt=photo.alt=title+' · '+(index+1)+' of '+sources.length
 counter.textContent=(index+1)+' / '+sources.length
 for(const [j,b] of [...thumbs.children].entries()){
  b.setAttribute('aria-pressed',j===index)
  if(j===index&&(b.offsetLeft<thumbs.scrollLeft||b.offsetLeft+b.offsetWidth>thumbs.scrollLeft+thumbs.clientWidth))thumbs.scrollLeft=b.offsetLeft
 }
 schedule()
}
if(sources.length>1){
 for(const container of [stage,viewer]){
  for(const dir of [-1,1]){
   const arrow=document.createElement('button')
   arrow.className='imageArrow '+(dir<0?'back':'forward')
   arrow.setAttribute('aria-label',dir<0?'Previous product photo':'Next product photo')
   arrow.textContent=dir<0?'‹':'›'
   arrow.onclick=()=>show(index+dir)
   container.append(arrow)
  }
 }
 sources.forEach((src,i)=>{
  const b=document.createElement('button')
  b.innerHTML='<img alt="View '+(i+1)+'" src="'+src+'">'
  b.onclick=()=>show(i);thumbs.append(b)
 })
 new IntersectionObserver(([entry])=>{inView=entry.isIntersecting;schedule()},{threshold:0}).observe(stage)
 document.addEventListener('visibilitychange',schedule)
 window.addEventListener('pageshow',schedule)
 motion.addEventListener('change',schedule)
}else thumbs.hidden=true
zoom.onclick=()=>{
 clearTimeout(timer)
 viewer.showModal();homeZoom()
 document.documentElement.classList.add('photoOpen')
 if((innerWidth>=760||matchMedia('(pointer: coarse)').matches)&&document.fullscreenEnabled&&!document.fullscreenElement&&document.documentElement.requestFullscreen){
  document.documentElement.requestFullscreen().then(()=>{
   enteredFullscreen=true
   if(!viewer.open&&document.fullscreenElement)document.exitFullscreen().catch(()=>{})
  }).catch(()=>{})
 }
}
viewer.querySelector('.closePhoto').onclick=()=>viewer.close()
viewer.onclose=()=>{
 homeZoom()
 document.documentElement.classList.remove('photoOpen')
 if(enteredFullscreen&&document.fullscreenElement)document.exitFullscreen().catch(()=>{})
 enteredFullscreen=false;held=false;schedule()
}
document.addEventListener('fullscreenchange',()=>{
 if(enteredFullscreen&&!document.fullscreenElement&&viewer.open)viewer.close()
})
for(const el of [stage,viewer]){
 let start
 if(el===stage){
 el.ontouchstart=e=>{
  start=e.touches.length===1?e.touches[0]:null
  held=true;clearTimeout(timer)
 }
 el.ontouchcancel=()=>{held=false;start=null;schedule()}
 el.ontouchend=e=>{
  held=false;schedule()
  if(!start||e.touches.length||sources.length===1)return
  const dx=e.changedTouches[0].clientX-start.clientX
  if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(e.changedTouches[0].clientY-start.clientY)){
   if(e.cancelable)e.preventDefault()
   show(index+(dx<0?1:-1))
  }
  start=null
 }
 }
 el.onkeydown=e=>{
  if(['ArrowRight','ArrowLeft'].includes(e.key)){
   e.preventDefault();show(index+(e.key==='ArrowLeft'?-1:1))
  }
 }
}
show(0)
const buttons=[...document.querySelectorAll('.detail [data-cart]')]
for(const b of buttons){
 if(b.disabled)continue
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
const variants=buttons.map(b=>catalog.find(x=>x.sku===b.dataset.cart))
const family=sku[0],design=p.name.replace(/^(Kids · |Velvet · |Anokhi )/,'')
const introduction=p.description.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('\n','<br>')
const category=$('.detail').previousElementSibling
const facts=[
 p.cotton&&['Material',p.cotton],
 /^V\d\d-/.test(sku)&&['In the set','1 bedsheet, 2 pillow covers and 1 blanket cover'],
 ...variants.map(v=>[v.size+' sheet',v.dimensions]),
 family==='V'&&['Finish','Velvet has a raised pile. The shade can look lighter or darker as the pile changes direction.'],
 p.cotton==='Cotton'&&['Fabric','Cotton is breathable and absorbs moisture.'],
 ['Fit','Measure the width, length and depth of your mattress, including any topper. Allow extra fabric for tucking.'],
 p.size==='Double'&&p.price===1500&&['Mix & match','1 for NPR 1,500 · 2 for NPR 2,500 · 3 for NPR 3,500']
].filter(Boolean)
desc.innerHTML='<h2><span aria-hidden="true">ⓘ</span> Description</h2><p>'+introduction+'</p><ul>'+facts.map(([k,v])=>'<li><b>'+k+'</b> · '+v+'</li>').join('')+'</ul><p>Category <a class="categoryTag" href="'+category.href+'">'+category.textContent.replace('← ','')+'</a></p><p>SKU · '+variants.map(v=>v.sku).join(' / ')+'</p>'
$('.detail article .printIntro')?.remove()
$('.detail article').append(desc)
const tabs=document.createElement('div')
tabs.className='infoTabs'
tabs.innerHTML='<div role="tablist" aria-label="Product information"><button role="tab" id="detailsTab" aria-controls="designDetails">Details</button><button role="tab" id="reviewsTab" aria-controls="reviews">Reviews</button></div><div id="designDetails" role="tabpanel" aria-labelledby="detailsTab"><h2>'+p.name+'</h2>'+variants.map(v=>'<div class="variantRow"><b>'+v.size+'</b><span>'+(v.dimensions||'Confirm dimensions with us')+'</span><strong>NPR '+v.price.toLocaleString('en-IN')+'</strong></div>').join('')+'<p>Pay cash on delivery. We’ll call to confirm availability and the delivery fee before dispatch.</p><a href="/#guide">Size guide ↗</a></div>'
$('.detail').after(tabs)
const reviews=document.createElement('div')
reviews.className='cbReviews'
reviews.innerHTML='<div><h2>Customer reviews</h2><div id="ratingStats" aria-live="polite">Loading ratings…</div></div><div><h3>Rate this design</h3><p>For customers with a completed order</p><div id="rateButtons"></div><p role="status" id="rateStatus"></p></div>'
reviews.id='reviews'
reviews.setAttribute('role','tabpanel')
reviews.setAttribute('aria-labelledby','reviewsTab')
tabs.append(reviews)
const infoButtons=[...tabs.querySelectorAll('[role="tab"]')]
function selectTab(which){
 infoButtons.forEach((b,i)=>{
  b.setAttribute('aria-selected',i===which)
  b.tabIndex=i===which?0:-1
  document.getElementById(b.getAttribute('aria-controls')).hidden=i!==which
 })
}
infoButtons.forEach((b,i)=>{
 b.onclick=()=>selectTab(i)
 b.onkeydown=e=>{
  if(['ArrowLeft','ArrowRight','Home','End'].includes(e.key)){
   e.preventDefault()
   const next=e.key==='Home'?0:e.key==='End'?1:1-i
   selectTab(next);infoButtons[next].focus()
  }
 }
})
selectTab(location.hash==='#details'?0:1)
const base=['www.cottonbazar.com.np','cottonbazar.com.np'].includes(location.hostname)?'https://cotton-bazar-orders.amanyadav45556.workers.dev':''
async function ratings(){
 try{
 const res=await fetch(base+'/api/ratings?print='+encodeURIComponent(print))
 const {ratings}=await res.json()
 const count=ratings.reduce((s,r)=>s+r.n,0)
 $('#reviewsTab').textContent='Reviews ('+count+')'
 $('#ratingStats').innerHTML='<b>'+(count?(ratings.reduce((s,r)=>s+r.stars*r.n,0)/count).toFixed(1)+' / 5 · '+count+' verified rating'+(count===1?'':'s'):'No ratings yet')+'</b>'+[5,4,3,2,1].map(v=>{
 const n=ratings.find(r=>r.stars===v)?.n||0
 return '<div><span>'+v+(v===1?' star':' stars')+'</span><progress value="'+n+'" max="'+(count||1)+'"></progress><span>('+n+')</span></div>'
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
