window.cottonCatalogue=[]
;(function(){
 const base=location.hostname.endsWith('cottonbazar.com.np')?'https://cotton-bazar-orders.amanyadav45556.workers.dev':''
 const esc=x=>String(x??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
 const print=p=>p.sku.split('-')[0],page=p=>'product.html?sku='+encodeURIComponent(p.sku)
 window.priceHTML=(p,qty=1,showDate=false)=>{
  const cash=n=>'NPR '+(n*qty).toLocaleString('en-IN')
  if(!p.originalPrice)return cash(p.price)
  const pct=100*(p.originalPrice-p.price)/p.originalPrice
  const percent=pct<0.1?'&lt;0.1':pct>99.9?'&gt;99.9':Number(pct.toFixed(1))
  return '<b class="saleNow">'+cash(p.price)+'</b> <del class="saleWas">'+cash(p.originalPrice)+'</del> <em class="saleBadge">'+percent+'% off</em>'+(showDate?'<small class="saleDate">Through '+esc(p.offerUntil)+' · Nepal time</small>':'')
 }
 const style=document.createElement('style')
 style.textContent='.saleNow{color:#076658;white-space:nowrap}del.saleWas{font-size:.85em;font-weight:400;opacity:.78;white-space:nowrap;text-decoration:line-through}em.saleBadge{font-weight:600;line-height:1.5;font-family:inherit;font-size:12px;font-style:normal;display:inline-block;padding:2px 7px;background:#ffede5;color:#962f19;border-radius:5px;white-space:nowrap}.saleDate{display:block;font-size:13px;font-weight:400;margin:5px 0}.item .saleWas,.item .saleBadge{display:block;width:fit-content;margin-top:3px}'
 document.head.append(style)

 function apply(items){
  const cards=[...document.querySelectorAll('a[data-print]')]
  const first=document.querySelector('.listing .cards a[data-print]')
  for(const p of items){
   p.page=page(p)
   if(first&&p.sku[0]===first.dataset.print[0]&&!cards.some(a=>a.dataset.print===print(p))){
    const a=first.cloneNode(true)
    a.dataset.print=print(p);a.href=p.page;cards.push(a);first.parentNode.prepend(a)
   }
  }
  for(const a of cards){
   const group=items.filter(p=>print(p)===a.dataset.print),p=group[0]
   if(!p){a.remove();continue}
   const img=a.querySelector('img')
   if(img){img.src=p.photo;img.alt=p.name}
   if(a.querySelector('strong'))a.querySelector('strong').textContent=p.name
   if(a.querySelector('span'))a.querySelector('span').innerHTML=group.map(v=>esc(v.size)+' · '+(!v.pending&&!v.stock?'Sold out':priceHTML(v))).join(' / ')
  }
  if(first){
   const n=document.querySelectorAll('.listing .cards a[data-print]').length
   const count=document.querySelector('.intro small')
   if(count)count.textContent=n+' designs'
   if(!n&&document.querySelector('#noPrints'))document.querySelector('#noPrints').hidden=false
  }
  const detail=document.querySelector('.detail')
  if(!detail)return
  const sku=detail.querySelector('[data-cart]')?.dataset.cart||new URLSearchParams(location.search).get('sku')
  const p=items.find(v=>v.sku===sku)||(!location.pathname.endsWith('/product.html')&&items.find(v=>print(v)===sku?.split('-')[0]))
  if(!p){
   document.title='Product unavailable | Cotton Bazar Nepal'
   document.head.insertAdjacentHTML('beforeend','<meta name="robots" content="noindex">')
   document.querySelectorAll('script[type="application/ld+json"],meta[property^="og:"],meta[name="description"]').forEach(n=>n.remove())
   detail.textContent='Product unavailable. Please refresh or browse our collections.';return}
  const group=[p,...items.filter(v=>print(v)===print(p)&&v!==p)]
  document.title=p.name+' | Cotton Bazar Nepal'
  document.querySelector('meta[name="description"]')?.setAttribute('content',p.description)
  const pics=[...new Set([p.photo,...p.gallery||[],p.extra].filter(Boolean))]
  detail.innerHTML='<div class="photos">'+pics.map(url=>'<a href="'+esc(url)+'"><img src="'+esc(url)+'" alt="'+esc(p.name)+'"></a>').join('')+'</div><article><small>Cotton Bazar Nepal</small><h1>'+esc(p.name)+'</h1>'+group.map(v=>{
   const sold=!v.pending&&!v.stock
   const ask='https://wa.me/9779801148204?text='+encodeURIComponent('Please confirm availability of '+v.name+' · '+v.size+' ('+v.sku+') '+location.href)
   return '<div class="choice"><div><strong>'+esc(v.size)+' · '+priceHTML(v,1,true)+'</strong>'+esc(v.dimensions)+'<br>'+esc(v.sku)+'</div><button class="cartAdd" data-cart="'+esc(v.sku)+'" '+(sold?'disabled>Sold out':'>Add to cart')+'</button><a class="ask" href="'+ask+'">WhatsApp ↗</a></div>'
  }).join('')+'<a href="/#guide">Size guide</a> · <a href="/#locations">Store locations</a></article>'
  for(const el of document.querySelectorAll('script[type="application/ld+json"]')){
   const o=JSON.parse(el.textContent)
   if(['Product','ProductGroup'].includes(o['@type'])){
    o['@type']='Product';delete o.hasVariant;delete o.variesBy;delete o.productGroupID
    o.name=p.name;o.description=p.description;o.image=pics.map(url=>new URL(url,location.href).href)
    o.offers=group.map(v=>({'@type':'Offer',priceCurrency:'NPR',price:v.price,...(v.offerUntil?{priceValidUntil:v.offerUntil}:{}),sku:v.sku,url:location.href,...(v.pending?{}:{availability:'https://schema.org/'+(v.stock?'InStock':'OutOfStock')})}))
    el.textContent=JSON.stringify(o)
   }
  }
 }
 window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
 window.catalogReady=(async()=>{
  try{
   const r=await fetch(base+'/api/catalog',{cache:'no-store',signal:AbortSignal.timeout(7500)})
   if(!r.ok)throw Error()
   const data=await r.json()
   if(!Array.isArray(data.items))throw Error()
   window.cottonCatalogue=data.items
   window.catalogLive=true
   const now=Date.now()
   window.saleExpired=p=>!!p.offerUntil&&Date.parse(p.offerUntil+'T00:00:00+05:45')+86400000<=data.serverTime+Date.now()-now
   const expiry=data.items.filter(p=>p.offerUntil).map(p=>Date.parse(p.offerUntil+'T00:00:00+05:45')+86400000)
   if(expiry.length&&!document.getElementById('delivery')){
    const check=()=>{
     const remaining=Math.min(...expiry)-(data.serverTime+Date.now()-now)
     if(remaining<=0)location.reload()
     else setTimeout(check,Math.min(remaining+100,2147483647))
    }
    check()
   }
  }catch{
   const warning=document.createElement('p')
   warning.textContent='Live prices and stock are unavailable. Refresh before ordering.'
   warning.style.cssText='text-align:center;padding:10px;background:#fff3dc'
   document.querySelector('main')?.prepend(warning)
  }
  try{apply(window.cottonCatalogue)}finally{document.querySelector('#catalogLoading')?.remove()}
 })()
})()

