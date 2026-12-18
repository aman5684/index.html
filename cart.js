(async()=>{
const ownScript=document.currentScript
await window.catalogReady
const topBar=document.querySelector('.bar')||document.createElement('div')
if(!topBar.isConnected)(document.querySelector('.mast')||document.querySelector('header')||document.body.firstElementChild).before(topBar)
topBar.style.cssText='display:flex;align-items:center;justify-content:center;gap:18px;padding:8px 6px;background:#143f3b;color:white;font-size:13px;line-height:1.5;flex-wrap:wrap;height:auto'
topBar.innerHTML='<span id="retail">Retail &amp; wholesale · Kathmandu Valley</span><a href="/customer.html" style="color:white;text-decoration:underline;text-underline-offset:3px" id="shopperLink">Customer login</a><a style="color:white;text-decoration:underline;text-underline-offset:3px" href="/admin.html">Admin login</a>'
if(matchMedia('(max-width:650px)').matches)topBar.querySelector('#retail').remove()
function accountLabel(){document.getElementById('shopperLink').textContent=sessionStorage.getItem('cb-shopper')?'My account':'Customer login'}
accountLabel()
window.addEventListener('pageshow',accountLabel)
const products=new Map(window.cottonCatalogue.map(p=>[p.sku,p]))
const key='cotton-cart-v2',money=n=>'NPR '+n.toLocaleString('en-IN')
const escape=t=>String(t).replace(/[<>&"']/g,c=>'&#'+c.charCodeAt(0)+';')
let enabled=false
fetch((['www.cottonbazar.com.np','cottonbazar.com.np'].includes(location.hostname)?'https://cotton-bazar-orders.amanyadav45556.workers.dev':'')+'/api/delivery',{cache:'no-store'}).then(r=>r.ok?r.json():null).then(d=>{
 enabled=d?.delivery===true
 if(enabled&&modal.open)render()
}).catch(()=>{})
const modal=document.createElement('dialog')
modal.id='slideCart'
modal.setAttribute('aria-labelledby','cartHeading')
document.body.append(modal)
let quantities=new Map(),undo
const excluded=new Set(JSON.parse(sessionStorage.getItem('cb-later')||'[]'))
function remember(){sessionStorage.setItem('cb-later',JSON.stringify([...excluded]))}
const read=()=>{
 try{
 const previous=JSON.parse(localStorage.getItem(key))
 const old=previous??(JSON.parse(localStorage.getItem('cotton-requests'))||[]).map(([,v])=>[v.id.replace(/^sku:/,''),1])
 quantities=new Map(old.filter(([sku,q])=>products.has(sku)&&Number.isSafeInteger(q)&&q>0&&q<=99))
 }catch{}
}
const lines=()=>Array.from(quantities,([sku,qty])=>({...products.get(sku),qty}))
const basket=document.querySelector('#basket,.mast a[href="/#bag"]')
const counter=basket.querySelector('small')||basket.appendChild(document.createElement('small'))
function count(){
 const n=lines().reduce((n,p)=>n+p.qty,0)
 counter.textContent=n||''
 basket.setAttribute('aria-label','Shopping cart, '+n+' items')
}
function save(){try{localStorage.setItem(key,JSON.stringify([...quantities]))}catch{}count()}
function change(sku,q){
 if(!products.has(sku))return
 undo=null
 if(q<=0){undo=[sku,quantities.get(sku)];quantities.delete(sku);excluded.delete(sku);remember()}
 else quantities.set(sku,Math.min(99,q))
 save()
}
function render(){
 const full=lines(),all=full.filter(p=>!excluded.has(p.sku)),n=all.reduce((s,p)=>s+p.qty,0),deal=doubleBundle(all)
 const {quote,bundle,other,saleSavings,promoBase,count:qty,total}=deal
 const saved=deal.saved+saleSavings
 const message=['Hello Cotton Bazar Nepal, '+(quote?'please quote my Double Bed order and confirm availability.':'please confirm availability for my order.'),...all.map(p=>p.qty+' × '+p.name+' · '+p.size+' ('+p.sku+')')]
 if(qty)message.push('Double Bed × '+qty+' — '+(quote?'Please quote':money(bundle)))
 if(other)message.push('Other items — '+money(other))
 if(!quote)message.push('Total — '+money(total))
 const list=full.map(p=>{
 const id=escape(p.sku),name=escape(p.name)
 return `<article class="cartItem" style="position:relative;padding-left:27px"><input type="checkbox" data-pick="${id}" aria-label="Select ${name} ${p.size}" ${excluded.has(p.sku)?'':'checked'} style="position:absolute;left:0;top:30%;width:18px;height:18px;accent-color:#087568"><img src="${escape(p.photo)}" alt=""><div><strong>${name}</strong><div>${p.size} · ${p.size==='Double'&&p.price===1500&&!p.originalPrice?'Bundle pricing':priceHTML(p,p.qty)}</div>
 <div class="adjust"><button aria-label="Decrease ${name}" data-dec="${id}">−</button><b>${p.qty}</b><button aria-label="Increase ${name}" data-inc="${id}" ${p.qty>=99?'disabled':''}>+</button><button class="remove" data-trash="${id}" aria-label="Remove ${name}">Remove</button></div></div></article>`
 }).join('')
 const hint=quote?'Four or more Double Bed sheets require a quote.':qty===1?'Add one more regular-price Double Bed sheet to save NPR 500.':qty===2?'Add one more for NPR 1,000 and save NPR 1,000 in total.':qty===3?'Three-sheet offer applied.':quote?'Four or more Double Bed sheets need a custom quote.':''
 const summary=`${qty?`<div class="cartRow"><span>Double Bed × ${qty}</span><b>${quote?'Request quote':money(bundle)}</b></div>`:''}
 ${other?`<div class="cartRow"><span>${qty?"Other items":"Items"}</span><b>${money(other)}</b></div>`:''}
 ${saved?`<div class="cartRow saving"><span>You save</span><b>${money(saved)}</b></div>`:''}
 <div class="cartRow"><span>Delivery</span><span>Confirmed by phone</span></div><div class="cartRow grand"><span>${quote?'Order total':'Total'}</span><b>${quote?'Ask on WhatsApp':money(total)}</b></div>`
 const pos=modal.querySelector('.cartScroll')?.scrollTop||0
 modal.innerHTML=`<div class="cartTop"><h2 id="cartHeading">Your cart (${full.reduce((s,p)=>s+p.qty,0)})</h2><button data-close aria-label="Close cart">×</button></div>
 <div class="cartScroll">${full.length?`<label style="display:flex;gap:10px;align-items:center;padding:10px 0"><input type="checkbox" data-every style="width:18px;accent-color:#087568" ${all.length===full.length?"checked":""}>Select all · ${n} selected</label>`:""}${undo?'<button class="undo" data-undo>Item removed · Undo</button>':''}
 ${qty?`<div class="reward"><b>Regular-price Double Bed offer</b><div class="meter">${[1,2,3].map(v=>'<i class="'+(v<=qty?'lit':'')+'"></i>').join('')}</div>${hint}
 ${qty<3?'<button data-browse>Choose another print →</button>':''}</div>`:''}
 ${list||'<div class="empty"><h3>Your cart is empty</h3><p>Mix regular-price Double Bed prints for the bundle price.</p><button data-browse>Browse Double Bed →</button></div>'}</div>
 <div class="cartFoot">${sessionStorage.getItem("cb-shopper")?'<button data-signout>Sign out of customer account</button>':''}${n?`<div aria-live="polite">${summary}</div>${!quote&&!deal.saved&&promoBase?`<details style="margin:6px 0"><summary>Have a promo code?</summary><input maxlength="24" id="basketPromo" placeholder="Apply at checkout" style="width:100%;padding:9px;font:inherit"></details>`:""}${enabled&&!quote?'<a class="sendOrder" href="/checkout.html">' + (sessionStorage.getItem('cb-shopper')?'Checkout ('+n+') →':'Sign in to checkout ('+n+') →') + '</a>':''}<a class="sendOrder" target="_blank" rel="noopener" href="https://wa.me/9779801148204?text=${encodeURIComponent(message.join('\n'))}">${quote?'Request a quote':'Confirm availability'} on WhatsApp ↗</a>`:''}
 <button data-close>Continue shopping</button></div>`
 const field=modal.querySelector('#basketPromo')
 if(field)field.value=sessionStorage.getItem('cb-promo')||''
 modal.querySelector('.cartScroll').scrollTop=pos
}
function open(){
 render()
 if(!modal.open)modal.showModal()
}
function close(){
 if(matchMedia('(prefers-reduced-motion:reduce)').matches){modal.close();return}
 modal.classList.add('leaving')
 setTimeout(()=>{modal.close();modal.classList.remove('leaving')},210)
}
modal.oncancel=e=>{e.preventDefault();close()}
modal.onchange=e=>{
 const el=e.target
 if(el.hasAttribute('data-every'))for(const sku of quantities.keys())el.checked?excluded.delete(sku):excluded.add(sku)
 else if(el.dataset.pick)el.checked?excluded.delete(el.dataset.pick):excluded.add(el.dataset.pick)
 else return
 remember();render()
}
modal.oninput=e=>{if(e.target.id==='basketPromo')sessionStorage.setItem('cb-promo',e.target.value.trim())}
modal.onclick=e=>{
 if(e.target.closest('[data-signout]')){
  const key='cb-shopper',token=sessionStorage.getItem(key)
  sessionStorage.removeItem(key);accountLabel();render()
  fetch((['www.cottonbazar.com.np','cottonbazar.com.np'].includes(location.hostname)?'https://cotton-bazar-orders.amanyadav45556.workers.dev':'')+'/api/customer/logout',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:'{}'}).catch(()=>{})
  return
 }
 if(e.target===modal&&e.clientX<modal.getBoundingClientRect().left)return close()
 const b=e.target.closest('button');if(!b)return
 const d=b.dataset
 if('close' in d)return close()
 if('browse' in d){
  modal.close()
  if(document.getElementById('products'))document.querySelector('#products .tabs a[href="#double"]').click()
  else location.href='/#double'
  return
 }
 if('undo' in d&&undo)change(...undo)
 const sku=d.inc||d.dec||d.trash
 if(sku)change(sku,d.trash?0:quantities.get(sku)+(d.inc?1:-1))
 render()
 const next=Array.from(modal.querySelectorAll('button')).find(btn=>sku&&((d.inc&&btn.dataset.inc===sku)||(d.dec&&btn.dataset.dec===sku)))
 ;(next||modal.querySelector('.undo,button')).focus({preventScroll:true})
}
function add(sku,amount=1){
 if(products.has(sku)&&!products.get(sku).pending&&!products.get(sku).stock)return
 if(!products.has(sku))return
 document.getElementById('drawer')?.close()
 excluded.delete(sku);remember();change(sku,(quantities.get(sku)||0)+amount)
 open()
}
document.addEventListener('click',e=>{const a=e.target.closest('[data-cart]');if(a)add(a.dataset.cart,Number(a.dataset.qty)||1)})
basket.addEventListener('click',e=>{e.preventDefault();open()})
window.addEventListener('storage',e=>{if(e.key===key){read();count();if(modal.open)render()}})
window.addEventListener('pageshow',()=>{read();count()})
window.storeCart={add,open,count}
read();count()
})()


