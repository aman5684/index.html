(async()=>{
const ownScript=document.currentScript
await window.catalogReady
const el=id=>document.getElementById(id),panel=el('drawer'),inside=el('inside'),box=el('checkout'),form=el('pickup')
const sizes=[...document.querySelectorAll('.beds a')].map(a=>({id:a.hash.slice(1),dataset:{size:a.textContent.trim()}}))
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
const money=n=>'NPR '+n.toLocaleString('en-IN')
const wa=t=>'https://wa.me/9779801148204?text='+encodeURIComponent('Hello Cotton Bazar Nepal, '+t)
const read=(k,d)=>{try{return JSON.parse(localStorage.getItem('cotton-'+k))??d}catch{return d}}
const write=(k,d)=>{try{localStorage.setItem('cotton-'+k,JSON.stringify(d))}catch{}}
let slide=0,items=[],enabled=false,active='',key,busy=false
const bag=new Map(),saved=new Set(read('saved',[])),requests=new Map(read('requests',[]))
const all=()=>items,get=id=>all().find(p=>p.id===id)
let limit=12
const catalogOnly=ownScript.hasAttribute('data-catalog-only')
if(!catalogOnly)el('orders').onclick=()=>window.openAccount()
const heart=el('saved').querySelector('svg').outerHTML
function saveButton(p){return '<button class="save" aria-label="Save '+esc(p.name)+'" aria-pressed="'+saved.has(p.id)+'" data-save="'+esc(p.id)+'">'+heart+'</button>'}
function info(p){return [p.size,p.cotton,p.dimensions].filter(Boolean).map(esc).join(' · ')+' · '+(p.price?priceHTML(p):'Ask for price')+(!p.pending&&!p.stock?' · Sold out':'')}
function actions(p){
 if(p.pending)return '<div class="buy"><button data-detail="'+esc(p.id)+'">Quick view</button><button data-inquire="'+esc(p.id)+'">' + (catalogOnly?'Add to cart':'Add to enquiry') + '</button></div>'
 if(p.stock===0)return '<a class="under" href="'+wa('when will '+p.name+' '+p.size+' be available?')+'">Ask about restocking ↗</a>'
 return '<div class="buy"><button data-detail="'+esc(p.id)+'">Quick view</button><button data-add="'+esc(p.id)+'">Add to bag</button></div>'
}
const matches=(p,q)=>[p.name,p.size,p.sku,p.cotton,p.dimensions,'bedsheets'].join(' ').toLowerCase().includes(q.trim().toLowerCase())
function tiles(){
 const q=el('keyword').value,f=el('fabric').value,s=el('sorting').value
 const available=items.filter(p=>active==='Velvet'?p.sku.startsWith('V'):active==='Anokhi'?p.sku.startsWith('A'):p.size===active)
 const enquiry=active&&!available.length&&['Single','Super King'].includes(active)
 let list=(active?available:all()).filter(p=>window.matchesFacets(p)&&matches(p,q)&&(!f||p.cotton===f))
 el('sorting').hidden=!list.some(p=>p.price)
 el('fabric').hidden=true
 if(!s&&!active&&!q&&!f){
 const top=['V01-QUEEN','A03-QUEEN','D05-DOUBLE','K05-KIDS','A06-KING','D06-DOUBLE','K14-KIDS']
 list.sort((a,b)=>(b.sku.length>14)-(a.sku.length>14)||(top.includes(a.sku)?top.indexOf(a.sku):100)-(top.includes(b.sku)?top.indexOf(b.sku):100))
}
if(s)list.sort((a,b)=>!a.price?Number(!!b.price):!b.price?-1:(a.price-b.price)*(s==='asc'?1:-1))
 el('resultsTitle').textContent=active==='Velvet'?'Velvet Sets':active?active+' bedsheets':'Explore bedsheets'
 const pairs=new Map()
 list=list.filter(p=>{
  if(!/^[AV]\d\d-(QUEEN|KING)$/.test(p.sku))return true
  const code=p.sku.slice(0,3)
  if(!pairs.has(code)){pairs.set(code,[p]);return true}
  const pair=pairs.get(code)
  if(pair[0].name!==p.name||pair[0].photo!==p.photo)return true
  pair.push(p);return false
 })
 function card(p){
  const pair=pairs.get(p.sku?.slice(0,3))
  const choices=pair?.length===2&&pair.includes(p)
  const description=choices?pair.map(v=>esc(v.size)+' '+priceHTML(v)).join(' · '):info(p)
  const controls=choices?'<div class="buy">'+pair.map(v=>'<button data-detail="'+esc(v.id)+'">'+esc(v.size)+'</button>').join('')+'</div>':actions(p)
  return '<article class="tile"><button class="photo" data-detail="'+esc(p.id)+'"><img loading="lazy" src="'+esc(p.photo)+'" alt="'+esc(p.name)+'"><span>View details</span></button>'+saveButton(p)+'<h3>'+esc(p.name)+'</h3><p>'+description+'</p>'+controls+'</article>'
 }
 const isDouble=active==='Double'||!!el('facets').querySelector('input:is([name="Size"],[name="Category"])[value="0"]:checked')
 el('doublePromo').hidden=!isDouble
 if(isDouble)el('resultsTitle').textContent='Double Bed · '+list.length+' prints'
 if(isDouble)limit=Math.max(limit,list.length)
 el('more').hidden=list.length<=limit
 el('more').textContent='Show more · '+Math.min(limit,list.length)+' of '+list.length
 el('tiles').innerHTML=enquiry?'<p style="grid-column:1/-1;text-align:center"><a class="under" href="'+wa('please send the available '+active+' designs and prices.')+'">Ask about '+active+' designs on WhatsApp ↗</a></p>':list.slice(0,limit).map(card).join('')||'<p style="grid-column:1/-1;text-align:center">No matches. Try another print or clear the filters.</p>'
 el('likes').textContent=all().filter(p=>saved.has(p.id)).length||''
}
el('more').onclick=()=>{limit+=12;tiles()}
el('facets').onchange=e=>{
 const c=e.target
 if(c.checked&&['Size','Category'].includes(c.name)){
  const name=c.name,value=c.value
  history.replaceState(null,'','#products')
  filter()
  c.checked=true
  if(value==='0'){
   history.replaceState(null,'','#double')
   document.querySelectorAll('#products .tabs a').forEach(a=>a.toggleAttribute('aria-current',a.hash==='#double'))
  }
 }else if(!c.checked&&['Size','Category'].includes(c.name)&&location.hash==='#double'){
  history.replaceState(null,'','#products');filter()
 }
 limit=12;tiles();const n=el('facets').querySelectorAll(':checked').length;el('facetToggle').textContent=n?'Filters ('+n+')':'Filters'}
function filter(size=''){
 el('facets').querySelectorAll('input').forEach(c=>c.checked=false)
 el('facetToggle').textContent='Filters'
 limit=12
 document.querySelectorAll('#products .tabs a').forEach(a=>a.toggleAttribute('aria-current',a.hash==='#'+(size||'products').toLowerCase()))
 active=size
 if(size==='Double')el('facets').querySelector('input[name=Category][value="0"]').checked=true

 document.querySelectorAll('.beds a').forEach(a=>a.toggleAttribute('aria-current',a.textContent===size))
 for(const id of ['keyword','fabric','sorting'])el(id).value=''
 tiles()
}
function route(){
 const category={'#kids':'Kids','#anokhi':'Anokhi','#velvet':'Velvet'}[location.hash]
 if(category){filter(category);el('products').scrollIntoView();return}
 const size=sizes.find(s=>'#'+s.id===location.hash)
 if(size){filter(size.dataset.size);el('products').scrollIntoView()}
 else if(['#products','#sizes',''].includes(location.hash))filter()
}
window.addEventListener('hashchange',route)
document.querySelectorAll('.beds a').forEach(a=>a.onclick=e=>{e.preventDefault();history.pushState(null,'',a.hash);route()})
document.querySelectorAll('#explore[href^="#"],.rackHead a,#products .tabs a,nav a[href="#double"],nav a[href="#products"],nav a[href="#velvet"],nav a[href="#kids"],nav a[href="#anokhi"]').forEach(a=>a.onclick=e=>{if(a.hostname!==location.hostname||!a.hash)return;e.preventDefault();history.pushState(null,'',a.hash);route();el('products').scrollIntoView()})
el('reset').onclick=()=>{history.replaceState(null,'','#products');filter()}
el('keyword').oninput=tiles
el('fabric').onchange=el('sorting').onchange=tiles
function drawer(title,html){
 inside.innerHTML='<h2>'+esc(title)+'</h2>'+html
 if(!panel.open)panel.showModal()
 panel.scrollTop=0
}
el('shut').onclick=()=>panel.close()
function row(p){return '<button class="result" data-detail="'+esc(p.id)+'"><img src="'+esc(p.photo)+'" alt=""><span><b>'+esc(p.name)+'</b><br>'+info(p)+'</span></button>'}
el('find').onclick=()=>{
 drawer('Search','<input type="search" id="term" aria-label="Search the store" placeholder="Try Queen, floral or cotton"><div id="hits"></div>')
 const t=el('term')
 t.oninput=()=>{
 const found=sizes.filter(s=>s.dataset.size.toLowerCase().includes(t.value.trim().toLowerCase())).map(s=>'<button class="under" data-size-link="'+s.id+'">'+s.dataset.size+'</button> ').join('')+all().filter(p=>matches(p,t.value)).map(row).join('')
 el('hits').innerHTML=found||'<p>No matching designs.</p>'
 }
 t.oninput();t.focus()
}
el('saved').onclick=()=>drawer('Wishlist',all().filter(p=>saved.has(p.id)).map(row).join('')||'<p>Tap the heart on a print to save it on this device.</p>')
function collect(p){
 if(catalogOnly)return window.storeCart.add(p.sku)
 requests.set(p.id,{id:p.id,size:p.size});update();openBag()
}
function detail(p){
 const photos=[p.photo,...(p.gallery||[]),p.extra].filter(Boolean)
 const variants=items.filter(v=>v.name===p.name&&v.sku.split('-')[0]===p.sku.split('-')[0])
 const choices=variants.length>1?'<div class="variants">'+variants.map(v=>'<button data-detail="'+esc(v.id)+'" aria-pressed="'+(v.id===p.id)+'">'+esc(v.size)+'</button>').join('')+'</div>':''
 drawer(p.name,'<img src="'+esc(p.photo)+'" alt="'+esc(p.name)+'">'+(photos.length>1?'<button class="under" id="angle">Next photo · 1 / '+photos.length+'</button>':'')+choices+'<div class="row"><b>'+esc(p.size)+' · '+(p.price?priceHTML(p,1,true):'Ask for price')+'</b>'+saveButton(p)+'</div><p>'+esc([p.dimensions,p.cotton,p.sku].filter(Boolean).join(' · '))+'</p>'+(p.pending?'<p>Contact us to confirm availability.</p><div class="buy"><button data-inquire="'+esc(p.id)+'">' + (catalogOnly?'Add to cart':'Add to enquiry') + '</button><a href="'+wa('please confirm price and availability for '+p.name+' '+p.sku)+'">WhatsApp ↗</a></div>':p.stock?'<button class="btn" data-add="'+esc(p.id)+'">Add to bag</button>':actions(p))+'<button class="under" id="guideLink">Size guide</button>')
 if(p.size==='Double'&&p.price===1500&&!p.originalPrice)inside.querySelector('.row').insertAdjacentHTML('afterend',el('doublePromo').innerHTML)
 let index=0
 if(photos.length>1)el('angle').onclick=()=>{index=(index+1)%photos.length;inside.querySelector('img').src=photos[index];el('angle').textContent='Next photo · '+(index+1)+' / '+photos.length}
 if(catalogOnly&&p.page){
  const description=document.createElement('p');description.textContent=p.description;el('guideLink').before(description)
  inside.querySelector('img').style.cursor='zoom-in';inside.querySelector('img').onclick=()=>location.href=p.page
  const link=document.createElement('a')
  link.href=p.page;link.className='under';link.textContent='Open product page ↗'
  el('guideLink').before(link,document.createTextNode(' · '))
 }
 el('guideLink').onclick=()=>{panel.close();location.hash='guide'}
}
function update(){
 if(catalogOnly)return window.storeCart.count()
 write('requests',[...requests])
 el('count').textContent=requests.size+[...bag.values()].reduce((n,p)=>n+p.qty,0)
}
function openBag(){
 let total=0,lines=[],html=''
 for(const p of bag.values()){
 total+=p.qty*p.price
 lines.push(p.qty+' × '+p.name+' '+p.size+' ('+p.sku+')')
 html+=row(p)+'<button data-minus="'+esc(p.id)+'">−</button> '+p.qty+' <button data-add="'+esc(p.id)+'">+</button>'
 }
 const pricing=doubleBundle([...bag.values()])
 if(pricing.quote)html+='<p>Four or more Double Bed sheets require a WhatsApp quote.</p>'
 if(pricing.count)lines.push(pricing.quote?'Please quote four or more Double Bed sheets.':'Double Bed bundle '+money(pricing.bundle))
 total=pricing.total
 if(total)html+='<p>Total '+money(total)+'</p>'+(enabled?'<button class="btn" id="proceed">Checkout for pickup</button>':'')
 if(requests.size)html+='<h3>Availability enquiries</h3><p>Confirm stock on WhatsApp before ordering these prints.</p>'
 for(const [k,v] of requests){
 const p=get(v.id);if(!p)continue
 lines.push(p.name+' · '+v.size+' '+(p.sku))
 html+='<div class="row"><b>'+esc(p.name)+' · '+esc(v.size)+(p.price?' · '+money(p.price):'')+'</b><button class="under" data-remove="'+esc(k)+'">Remove</button></div>'
 }
 if(lines.length)html+='<a class="btn" href="'+wa('please confirm prices and stock for these designs.\n'+lines.join('\n'))+'">Enquire on WhatsApp ↗</a>'
 drawer('Shopping bag',(html||'<p>Your bag is empty.</p>')+'<p id="bagMessage"></p><button id="continue" class="under">Continue shopping</button>')
 el('continue').onclick=()=>{panel.close();filter();location.hash='products';el('products').scrollIntoView()}
 if(el('proceed'))el('proceed').onclick=()=>{panel.close();render();window.openAccount(true)}
}
if(!catalogOnly)el('basket').onclick=openBag
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return
 const d=b.dataset

 if(d.inquire)collect(get(d.inquire))
 if(d.detail){const p=get(d.detail);if(catalogOnly&&b.classList.contains('photo'))location.href=p.page;else detail(p)}
 if(d.save){saved.has(d.save)?saved.delete(d.save):saved.add(d.save);write('saved',[...saved]);b.setAttribute('aria-pressed',saved.has(d.save));tiles()}
 if(d.add&&catalogOnly)return collect(get(d.add))
 if(d.add||d.minus){const ok=change(get(d.add||d.minus),d.add?1:-1);openBag();if(!ok)el('bagMessage').textContent='Stock or quantity limit reached.'}
 if(d.remove){requests.delete(d.remove);update();openBag()}
 if(d.all)el('reset').click()
 if(d.sizeLink){panel.close();location.hash=d.sizeLink;route()}
})
function node(tag,label,click){const n=document.createElement(tag);n.textContent=label;if(click){n.type='button';n.onclick=click}return n}
async function load(){
 items=window.cottonCatalogue.map(p=>({...p,id:'sku:'+p.sku}))
 if(!catalogOnly&&location.protocol!=='file:')try{
 const r=await fetch('/api/products'),data=await r.json()
 items=data.items.map(p=>({...p,id:'sku:'+p.sku}));enabled=data.enabled
 }catch{el('notice').textContent='Check current stock with us on WhatsApp.'}
 el('fabric').innerHTML='<option value="">All fabrics</option>'+[...new Set(all().map(p=>p.cotton).filter(Boolean))].map(c=>'<option>'+esc(c)+'</option>').join('')
 for(const [key,v] of requests)if(v.id.startsWith('print:')){requests.delete(key);if(['Queen','King'].includes(v.size)){const id='sku:V0'+(Number(v.id.slice(6))+1)+'-'+v.size.toUpperCase();requests.set(id,{id,size:v.size})}}
 tiles();update()
}
route();load().then(()=>{
 const shortcut={'#search':'find','#wishlist':'saved','#bag':'basket'}[location.hash]
 if(shortcut){history.replaceState(null,'',location.pathname);el(shortcut).click()}
})
function change(p,d){
 if(busy)return
 const q=(bag.get(p.sku)?.qty||0)+d
 if(q>Math.min(10,p.stock)||(!bag.has(p.sku)&&bag.size>=20)){
  el('feedback').textContent='Quantity limit reached.'
  return
 }
 key=undefined
 if(q>0)bag.set(p.sku,{...p,qty:q})
 else bag.delete(p.sku)
 render()
 return true
}
function render(){
 let total=0,count=0
 el('lines').replaceChildren()
 el('feedback').textContent=''
 form.hidden=!bag.size
 for(const p of bag.values()){
  const row=node('div','')
  row.append(node('strong',p.name+' · '+p.size),node('br',''),node('button','−',()=>change(p,-1)),' '+p.qty+' ',node('button','+',()=>change(p,1)),'  '+money(p.qty*p.price))
  total+=p.price*p.qty;count+=p.qty
  el('lines').append(row)
 }
 const pricing=doubleBundle([...bag.values()])
 if(pricing.quote){form.hidden=true;el('sum').textContent='Ask on WhatsApp for four or more Double Bed sheets';update();return}
 total=pricing.total
 el('sum').textContent=count?'Total '+money(total):'Your bag is empty.'
 update()
}
el('dismiss').onclick=()=>{if(!busy)box.close()}
box.oncancel=e=>{if(busy)e.preventDefault()}
form.onsubmit=async e=>{
 e.preventDefault()
 if(busy||!bag.size)return
 busy=true
 const data=new FormData(form)
 const lines=[...bag.values()].map(({sku,qty,price})=>({sku,qty,price}))
 const payload={name:data.get('customer'),phone:data.get('phone'),store:data.get('store'),lines,key:key??=crypto.randomUUID()}
 form.querySelector('button').disabled=true
 el('feedback').textContent='Sending order…'
 try{
  const r=await fetch('/api/orders',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),signal:AbortSignal.timeout(15000)})
  const result=await r.json()
  if(r.status===401){box.close();window.openAccount(true);return}
  if(!r.ok){el('feedback').textContent=result.error||'Please check your order.';return}
  bag.clear();update();key=undefined;form.reset();render()
  el('sum').textContent='Order received · '+money(result.total)
  el('feedback').textContent='Reference '+result.id+'. Please wait for pickup confirmation.'
  await load()
 }catch{el('feedback').textContent='Order status unclear. Retry with the same bag before leaving this page.'}
 finally{busy=false;form.querySelector('button').disabled=false}
}
})()
