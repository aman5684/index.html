const $=id=>document.getElementById(id), dialog=document.querySelector('dialog')
const demo=location.protocol==='file:'||location.pathname==='/preview.html'
const money=n=>'NPR '+n.toLocaleString('en-IN')
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
const sizes=['Single','Double','Queen','King','Super King','Kids']
const views=['Overview','Orders','Products','Inventory']
const icons=['M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z','M4 7h16l1 14H3L4 7ZM8 10V6a4 4 0 0 1 8 0v4','M3 3h9l10 10-9 9L3 12ZM8 8h.1','M3 7l9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5M12 12v10M7 5l9 5']
const names={pending:'Pending',complete:'Completed',cancel:'Cancelled'}
const day=86400000,offset=20700000
const dateOf=o=>Date.parse(o.created.replace(' ','T')+'Z')
const displayDate=o=>new Date(dateOf(o)).toLocaleDateString('en-GB',{timeZone:'Asia/Kathmandu',day:'numeric',month:'short',year:'numeric'})
let cloud=false
let products=[],orders=[],view='Overview',period=7,query='',filter='',selected,locked=false
const badge=s=>'<span class="badge '+esc(s)+'">'+esc(names[s])+'</span>'
function sample(){
 $('mode').className='demo'
 $('mode').textContent='Preview · Sample data · Changes reset on reload'
 $('exit').textContent='Reset preview'
 $('store').hidden=true
 $('store').style.display='none'
 products=sizes.map((size,i)=>({sku:'CB-10'+i,size,name:['Blue leaf','Olive floral','Pink blossom','Blue leaf','Olive floral'][i],photo:['blue-leaf','olive-floral','pink-blossom'][i%3]+'.jpg',stock:[19,3,12,8,2][i],price:[1450,1850,2100,2400,2850][i],cotton:'Pure cotton',dimensions:'Sample size'}))
 for(let i=0;i<30;i++){
  const count=[5,3,6,4,5,2,3][i%7]
  for(let j=0;j<count;j++){
   const p=products[(i+j)%5],qty=j===2?2:1
   orders.push({id:'DEMO-'+(1284-orders.length),created:new Date(Date.now()-i*day-j*60000).toISOString().slice(0,19),customer:['Anita Shah','Rohan Lama','Priya Rai','Suman Joshi','Maya KC','Bina Thapa'][(i+j)%6],phone:'98••••••••',store:['Kumaripati','Maharajgunj','New Baneshwor'][(i+j)%3],lines:[{...p,qty}],total:p.price*qty,status:i<3&&j===0?'pending':i%4===2&&j===2?'cancel':'complete'})
  }
 }
}
const service=(['www.cottonbazar.com.np','cottonbazar.com.np'].includes(location.hostname)?'https://cotton-bazar-orders.amanyadav45556.workers.dev':'')
let session=''
async function api(path,payload){
 const headers=session?{Authorization:'Bearer '+session}:{}
 if(payload)headers['Content-Type']='application/json'
 const res=await fetch(service+'/api/'+path,{headers,method:payload?'POST':'GET',body:payload?JSON.stringify(payload):undefined,cache:'no-store',redirect:'error'})
 if(!res.headers.get('content-type')?.includes('application/json'))throw Error('The private order service is unavailable. Please try again later.')
 const result=await res.json()
 if(service&&res.ok&&path==='login')session=result.session
 if(service&&(path==='logout'||res.status===401))session=''
 if(!res.ok){
  if(path!=='login'&&[401,403].includes(res.status)){orders=[];products=[];dialog.close();$('page').replaceChildren();$('body').replaceChildren();locked=true}
  throw Error(result.error||'Request failed')
 }
 return result
}
async function refresh(){
 if(!demo){
  const data=await api('admin/orders')
  const list=[...data.orders]
  let next=data.next
  while(next){const page=await api('admin/orders?before='+next);list.push(...page.orders);next=page.next}
  orders=list
  if(data.delivery){
   cloud=true

   $('mode').textContent='Cotton Bazar Nepal · Delivery orders'
   products=(await api("admin/inventory")).items
  }else products=(await api('products')).items
 }
 render()
}
function warn(e){
 if(locked){
  $('alerts')?.replaceChildren();view='Overview';query=filter=''
  $('heading').textContent='Admin sign-in required'
  $('tools').replaceChildren()
  document.querySelector('nav').replaceChildren()
  $('page').innerHTML='<form id="adminLogin" method="post"><h2>Store admin</h2><label>Username<input name="username" autocomplete="username" required></label><label>Password<input type="password" autocomplete="current-password" name="password" required></label><button class="primary">Sign in</button></form>'
  $('note').textContent='Sign in to view private orders.'
  $('adminLogin').onsubmit=async ev=>{
   ev.preventDefault()
   const login=ev.currentTarget
   try{await api('login',Object.fromEntries(new FormData(login)));if(!service)return location.reload();locked=false;login.reset();$('note').textContent='';await refresh()}
   catch(err){login.reset();$('note').textContent=err.message}
  }
 }else $(dialog.open?'error':'note').textContent=e.message
}
function navigate(name,f=''){
 if(locked)return
 view=name;query='';filter=f;$('note').textContent='';render()
}
function overview(){
 const today=Math.floor((Date.now()+offset)/day)
 const data=orders.filter(o=>Math.floor((dateOf(o)+offset)/day)>today-period)
 const totals=Array(period).fill(0)
 for(const o of data)if(o.status==='complete')totals[period-1-today+Math.floor((dateOf(o)+offset)/day)]+=o.total
 const max=Math.ceil(Math.max(1,...totals)/4000)*4000
 const coords=totals.map((v,i)=>[58+i*500/(period-1),212-v/max*185])
 const path=coords.map(p=>p.join(',')).join(' ')
 const chart='<svg class="chart" viewBox="0 0 580 250" role="img" aria-label="Completed order value by order date in rupees"><defs><linearGradient id="shade" x2="0" y2="1"><stop stop-color="#55c3a8" stop-opacity=".34"/><stop offset="1" stop-color="#55c3a8" stop-opacity=".02"/></linearGradient></defs>'+
 [0,1,2,3,4].map(i=>'<path d="M58 '+(212-i*46.25)+'h500" stroke="#dee8e4" stroke-dasharray="4 4"/><text x="48" y="'+(217-i*46.25)+'" font-size="13" fill="#607573" text-anchor="end">'+i*max/4000+'k</text>').join('')+
 '<polygon points="58,212 '+path+' 558,212" fill="url(#shade)"/><polyline points="'+path+'" stroke="#078375" fill="none" stroke-linejoin="round" stroke-width="3"/>'+
 coords.map(([x,y],i)=>{
 const d=new Date((today-period+1+i)*day).toLocaleDateString('en-GB',{day:'numeric',month:'short',timeZone:'UTC'})
 return '<circle cx="'+x+'" cy="'+y+'" r="5" fill="white" stroke="#078375" stroke-width="3"><title>'+d+' · '+money(totals[i])+'</title></circle>'+(period===7||i%5===0||i===29?'<text x="'+x+'" y="240" text-anchor="middle" font-size="13" fill="#607573">'+d+'</text>':'')
 }).join('')+'</svg>'
 let pos=0
 const segments=[],keys=['complete','pending','cancel'].map((s,i)=>{
 const color=['#118578','#edb05b','#da8178'][i],n=data.filter(o=>o.status===s).length
 const end=pos+n/(data.length||1)*100
 segments.push(color+' '+pos+'% '+end+'%');pos=end
 return '<div class="key"><i style="background:'+color+'"></i>'+names[s]+'<b>'+n+'</b></div>'
 }).join('')
 return '<div class="stats">'+[['Sales',money(totals.reduce((a,b)=>a+b,0)),'Completed orders'],['Orders',data.length,'Last '+period+' days'],['Pending orders',orders.filter(o=>o.status==='pending').length,'All open orders'],['Low stock',products.filter(p=>p.state!=="deleted"&&!p.pending&&p.stock<=3).length,'3 units or fewer']].map(([n,v,h])=>'<div class="panel">'+n+'<strong>'+v+'</strong><small>'+h+'</small></div>').join('')+'</div>'+
 '<div class="charts"><div class="panel"><h2>Sales trend</h2><small>Completed sales by order date · NPR</small>'+chart+'</div><div class="panel"><h2>Order status</h2><div class="donut" style="background:'+(data.length?'conic-gradient('+segments.join(',')+')':'#edf1f0')+'"><b>'+data.length+'<small>Orders</small></b></div>'+keys+'</div></div>'+
 '<div class="panel"><div class="row"><h2>Recent orders</h2><button class="link" data-view="Orders">View all →</button></div>'+orderTable(orders.slice(0,5))+'</div>'
}
function table(labels,rows){
 return '<div class="scroll"><table><thead><tr>'+labels.map(l=>'<th>'+l+'</th>').join('')+'</tr></thead><tbody>'+rows.join('')+'</tbody></table></div>'
}
function orderTable(list){
 if(!list.length)return '<p class="muted">No orders to show.</p>'
 return table(['Order','Customer','Address or store','Date','Status','Total',''],list.map(o=>'<tr><td><button data-order="'+esc(o.id)+'">#'+esc(o.id.slice(0,9))+'</button></td><td>'+esc(o.customer)+'<br>'+esc(o.phone)+'</td><td>'+esc(o.store)+'</td><td>'+displayDate(o)+'</td><td>'+badge(o.status)+'</td><td>'+money(o.total)+'</td><td><button data-order="'+esc(o.id)+'">View →</button></td></tr>'))
}
function matches(o){return Object.values(o).filter(v=>typeof v==='string'&&!v.startsWith('data:')).join(' ').toLowerCase().includes(query.toLowerCase())}
function stock(p){if(p.pending)return '<span class="badge pending">Check stock</span>';return '<span class="badge '+(p.stock===0?'cancel':p.stock<=3?'pending':'')+'">'+(p.stock?p.stock+(p.stock<=3?' left · Low stock':' in stock'):'Out of stock')+'</span>'}
function results(){
 if(view==='Orders')return orderTable(orders.filter(o=>matches(o)&&(!filter||o.status===filter)))
 const list=products.filter(p=>matches(p)&&(filter==="deleted"?p.state==="deleted":p.state!=="deleted"&&(!filter||filter===p.state||filter==="sale"&&p.sale?.active||filter==="expired"&&p.sale&&!p.sale.active||filter==="featured"&&p.featured||p.size===filter||filter==='pending'&&p.pending||filter==='low'&&!p.pending&&p.stock<=3)))
 const edit=p=>p.state==='deleted'?listingControls(p):'<button data-edit="'+esc(p.sku)+'">'+(cloud&&view==='Inventory'?'Update stock':'Edit product')+'</button>'
 if(!list.length)return '<p>No matching products. Try another filter.</p>'
 if(view==='Inventory')return table(['Product','SKU','Size','Stock',''],list.map(p=>'<tr><td><div class="item"><img src="'+esc(p.photo)+'" alt="">'+esc(p.name)+'</div></td><td>'+esc(p.sku)+'</td><td>'+esc(p.size)+'</td><td>'+stock(p)+'</td><td>'+edit(p)+'</td></tr>'))
 return '<div class="cards">'+list.map(p=>'<div class="panel"><img src="'+esc(p.photo)+'" alt=""><h2>'+esc(p.name)+'</h2><p>'+esc(p.size)+' · '+esc(p.cotton)+'</p><b>'+adminPrice(p)+'</b><div class="row">'+stock(p)+edit(p)+'</div>'+(cloud&&p.state!=='deleted'?listingControls(p):'')+'</div>').join('')+'</div>'
}
function render(){
 if(cloud)alerts()
 $('heading').textContent=view
 document.querySelector('nav').innerHTML=views.map((v,i)=>'<button data-view="'+v+'" class="'+(view===v?'active':'')+'"><svg viewBox="0 0 24 24"><path d="'+icons[i]+'"/></svg>'+v+'</button>').join('')
 $('tools').innerHTML=(view==='Overview'?'<select id="period" aria-label="Report period"><option value="7">Last 7 days</option><option value="30">Last 30 days</option></select>':'')+'<button id="refresh">Refresh</button>'+(view==='Orders'?'':'<button class="primary" data-edit="">+ Add product</button>')
 if(cloud){
  const promo=document.createElement('button');promo.textContent='Promo code';$('tools').append(promo)
  promo.onclick=async()=>{
   try{
    const current=await api('admin/promo')
    modal('Store promo code','<form id="promoForm"><p>One active code at a time. Applies to regular-price items only, on orders without bundle savings.</p><label>Code<input required id="promoName" pattern="[a-zA-Z0-9-]{3,24}" maxlength="24" value="'+esc(current.code||'')+'"></label><label>Discount (%)<input type="number" min="1" max="99" id="percent" required value="'+(current.percent||'')+'"></label><button class="primary">Activate code</button>'+(current.code?' <button type="button" id="disablePromo">Deactivate</button>':'')+'</form>')
    async function update(data){
     try{await api('admin/promo',data);dialog.close();$('note').textContent=data.disable?'Promo disabled':'Promo code activated.'}catch(e){warn(e)}
    }
    $('promoForm').onsubmit=e=>{e.preventDefault();update({code:$('promoName').value,percent:$('percent').valueAsNumber})}
    if($('disablePromo'))$('disablePromo').onclick=()=>update({disable:true})
   }catch(e){warn(e)}
  }
 }
 $('refresh').onclick=()=>refresh().catch(warn)
 if(view==='Overview'){
 $('period').value=period;$('period').onchange=e=>{period=Number(e.target.value);render()}
 $('page').innerHTML=overview();return
 }
 const options=view==='Orders'?Object.entries(names):[...(cloud&&view==='Products'?[['visible','Visible'],['hidden','Hidden'],['featured','Featured offers'],['sale','On sale'],['expired','Expired discounts'],['deleted','Trash']]:[]),['low','Low stock'],['pending','Check stock'],...sizes.map(s=>[s,s])]
 $('page').innerHTML='<div class="row"><input id="query" type="search" aria-label="Search" placeholder="Search '+view.toLowerCase()+'"><select id="filter" aria-label="Filter"><option value="">All '+(view==='Orders'?'statuses':view==='Products'?'products':'sizes')+'</option>'+options.map(([k,s])=>'<option value="'+k+'">'+s+'</option>').join('')+'</select></div><div id="results" class="'+(view==='Products'?'':'panel')+'">'+results()+'</div>'
 $('query').value=query;$('filter').value=filter
 $('query').oninput=e=>{query=e.target.value;$('results').innerHTML=results()}
 $('filter').onchange=e=>{filter=e.target.value;$('results').innerHTML=results()}
}
function modal(title,body){
 $('title').textContent=title;$('body').innerHTML=body;$('error').textContent=''
 dialog.showModal()
}
function orderDetails(id){
 const o=orders.find(v=>v.id===id)
 const extra=o.info||{}
 const shipping=[['City / district',extra.city],['Landmark',extra.landmark],['Email',extra.email],['Alternate phone',extra.alternate],['Note',extra.note],['Payment',extra.payment],['Promo',extra.code&&extra.code+' · − '+money(extra.discount)]].filter(v=>v[1]).map(([label,value])=>'<p><b>'+label+'</b> · '+esc(value)+'</p>').join('')
 modal('Order #'+id.slice(0,9),'<p>'+badge(o.status)+' · '+displayDate(o)+'</p><p>'+esc(o.id)+'</p><p><b>'+esc(o.customer)+'</b> · '+esc(o.phone)+'</p><p>'+(o.address?'Delivery address · ':'Pickup at ')+esc(o.store)+'</p>'+shipping+'<hr>'+o.lines.map(l=>'<p>'+l.qty+' × '+esc(l.name)+' · '+esc(l.size)+' · '+esc(l.sku)+' · '+money(l.price*l.qty)+(l.originalPrice?' (offer, originally '+money(l.originalPrice*l.qty)+')':'')+'</p>').join('')+(o.savings?'<p>Double Bed discount − '+money(o.savings)+'</p>':'')+'<p><b>Items total '+money(o.total)+'</b></p>'+(o.status==='pending'?'<div class="row"><button data-status="cancel">Cancel order</button><button class="primary" data-status="complete">Mark completed</button></div>':''))
 for(const b of dialog.querySelectorAll('[data-status]'))b.onclick=()=>{
  const status=b.dataset.status
  $('body').innerHTML='<p>'+(status==='cancel'?(o.address?'Cancel this order and restore any reserved stock?':'Cancel this order and return its items to stock?'):(o.address?'Mark this delivery complete?':'Confirm payment and pickup for '+money(o.total)+'?'))+'</p><div class="row"><button id="back">Back</button><button id="confirm" class="primary">Confirm</button></div>'
  $('back').onclick=()=>{dialog.close();orderDetails(id)}
  $('confirm').onclick=async()=>{
   $('confirm').disabled=true
   try{
    if(demo){
     o.status=status
     if(status==='cancel')for(const l of o.lines)products.find(p=>p.sku===l.sku).stock+=l.qty
    }else await api('admin/order',{id,status})
    dialog.close();await refresh()
   }catch(e){warn(e)}
  }
 }
}
async function resize(file){
 if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>12000000)throw Error('Select a JPG, WebP or PNG up to 12 MB.')
 const image=await createImageBitmap(file)
 const scale=Math.min(1,1400/Math.max(image.width,image.height))
 const c=document.createElement('canvas')
 c.width=Math.max(1,Math.round(image.width*scale));c.height=Math.max(1,Math.round(image.height*scale))
 const ctx=c.getContext('2d')
 ctx.fillStyle='white';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(image,0,0,c.width,c.height);image.close()
 for(const quality of [.88,.8,.7,.58,.45]){
  const url=c.toDataURL('image/jpeg',quality)
  if(url.length<=820000)return url
 }
 throw Error('Please choose a smaller photo.')
}
function alerts(){
 const low=products.filter(p=>p.state!=="deleted"&&!p.pending&&p.stock<=3),unknown=products.filter(p=>p.state!=="deleted"&&p.pending).length
 const out=low.filter(p=>!p.stock).length
 $('alerts').innerHTML=low.length?'<button style="background:#fff0d7;color:#713b0c;width:100%;text-align:left;white-space:normal;margin-bottom:12px" data-view="Inventory" data-filter="low">⚠ Stock alerts · '+(low.length-out)+' low · '+out+' out of stock · Review inventory →</button>':''
 if(unknown)$('alerts').innerHTML+='<button style="margin-bottom:12px" data-view="Inventory" data-filter="pending">'+unknown+' stock counts to enter →</button>'
}
setInterval(async()=>{
 if(!cloud||locked||document.hidden||dialog.open||!session)return
 try{
  const {items}=await api('admin/inventory')
  if(locked||dialog.open||!session)return
  products=items;alerts()
  if(view==='Products'||view==='Inventory')$('results').innerHTML=results()
 }catch(e){warn(e)}
},60000)
function adjust(sku){
 const p=products.find(p=>p.sku===sku)
 modal('Update stock','<p>'+esc(p.name)+' · '+esc(p.size)+' · '+esc(p.sku)+'</p><form id="countForm"><label>Available units<input type="number" min="0" max="999999" required step="1" id="units" value="'+(p.pending?'':p.stock)+'"></label><p>Enter units available for new orders. Zero stops sales. Alerts appear at 3 units or fewer.</p><button class="primary">Save stock</button></form>')
 $('units').focus()
 $('countForm').onsubmit=async e=>{
  e.preventDefault()
  const b=e.currentTarget.querySelector('button');b.disabled=true
  try{
   await api('admin/stock',{sku,revision:p.revision,qty:$('units').valueAsNumber})
   dialog.close();await refresh()
  }catch(err){warn(err)}finally{b.disabled=false}
 }
}

function editor(sku){
 if(cloud)return sku&&view==='Inventory'?adjust(sku):productEditor(sku)
 const p=products.find(v=>v.sku===sku)||{}
 const field=(label,key,attr='')=>'<label>'+label+'<input name="'+key+'" required maxlength="120" value="'+esc(key==='stock'&&p.pending?'':p[key])+'" '+attr+'></label>'
 modal(sku?'Edit product':'Add product','<form id="editor"><div class="fields">'+field('Product name','name')+field('SKU','sku','pattern="[A-Za-z0-9_\\-]{1,50}" '+(sku?'readonly':''))+'<label>Size<select name="size">'+sizes.map(s=>'<option '+(s===p.size?'selected':'')+'>'+s+'</option>').join('')+'</select></label>'+field('Fabric','cotton')+field('Dimensions','dimensions','placeholder="Include units"')+field('Price (NPR)','price','type="number" min="1" max="10000000"')+field('Available units','stock','type="number" min="0" max="999999"')+'</div><label>Product photo · JPG or PNG<input type="file" id="upload" accept="image/jpeg,image/png" '+(sku?'':'required')+'></label><div class="row"><small>'+(sku?'Leave blank to keep current photo.':'Use a unique SKU for each size.')+'</small><button class="primary">Save product</button></div></form>')
 $('editor').onsubmit=async e=>{
  e.preventDefault()
  const form=e.target,save=form.querySelector('button')
  save.disabled=true
  try{
   const v=Object.fromEntries(new FormData(form))
   for(const k in v){v[k]=v[k].trim();if(!v[k])throw Error('Complete all fields.')}
   if(!sku&&products.some(x=>x.sku===v.sku))throw Error('That SKU already exists.')
   v.price=Number(v.price);v.stock=Number(v.stock)
   const file=$('upload').files[0]
   const image=file?await resize(file):null
   if(demo){
    if(!sku)products.push(p)
    Object.assign(p,v,{photo:image||p.photo})
   }else await api('admin/product',{...v,revision:p.revision||0,previousStock:p.stock,image})
   dialog.close();query='';filter='';view='Products';await refresh()
  }catch(err){warn(err)}finally{save.disabled=false}
 }
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button')
 if(!b||locked)return
 if(b.dataset.view)navigate(b.dataset.view,b.dataset.filter||'')
 if(b.dataset.listing)changeListing(b)
 if(b.dataset.order)orderDetails(b.dataset.order)
 if(b.hasAttribute('data-edit'))editor(b.dataset.edit)
})
$('close').onclick=()=>dialog.close()
$('exit').onclick=async()=>{
 if(demo){location.reload();return}
 try{await api('logout',{});location.replace('/')}catch(e){warn(e)}
}
if(demo)sample()
refresh().catch(warn)
window.addEventListener('pageshow',e=>{if(e.persisted&&!demo)location.reload()})


function productEditor(sku){
 const p=products.find(x=>x.sku===sku)||{}
 const dims=p.dimensions?.match(/[\d.]+/g)||[]
 const photos=[p.photo,...p.gallery||[],p.extra].filter(Boolean)
 const number=(label,key,value,max,min=1,step=1)=>'<label>'+label+'<input type="number" required name="'+key+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+esc(value)+'"></label>'
 modal(sku?'Edit product':'Add product',`<form id="designForm">
 <small>${sku?esc(sku)+' · Photos, name, fabric and description apply to all sizes of this design.':'Add one product per size. A unique SKU is created on save.'}</small>
 <label>Product name<input name="name" required maxlength="100" value="${esc(p.name)}"></label>
 ${sku?'':'<label>Collection<select name="category"><option value="D">Double Bed</option><option value="A">Anokhi</option><option value="K">Kids Print</option><option value="V">Velvet sets</option><option value="N">Other</option></select></label>'}
 <div class="fields"><label>Fabric<input name="cotton" required maxlength="60" value="${esc(p.cotton||'Cotton')}"></label>
 <label>Size<select name="size">${sizes.map(s=>'<option '+(s===(p.size||'Double')?'selected':'')+'>'+s+'</option>').join('')}</select></label>
 ${number('Width (inches)','width',dims[0],1000,1,.01)}${number('Length (inches)','length',dims[1],1000,1,.01)}
 </div><output id="metric"></output>
 <div class="fields">${number('Price (NPR)','price',p.price,10000000)}${number('Available stock','stock',p.pending?'':p.stock,999999,0)}</div>
 <small>Changing the regular price removes a saved discount. Zero stock marks this size sold out. Only Double sheets priced at NPR 1,500 qualify for the bundle.</small>
 <label>Description<textarea rows="5" name="description" maxlength="1600" required>${esc(p.description)}</textarea></label>
 <label>Photos · up to 6<input id="images" type="file" multiple accept="image/jpeg,image/png,image/webp"></label>
 <small>JPG, PNG or WebP · 12 MB per file. Photos are compressed before upload.</small>
 <div id="previews"></div><div class="row"><span role="status" id="saveState"></span><button id="publish" class="primary">Save product</button></div></form>`)
 const form=$('designForm'),fields=form.elements,state=$('saveState'),save=$('publish'),input=$('images'),grid=$('previews')
 const measure=()=>{$('metric').textContent=fields.width.value&&fields.namedItem('length').value?[fields.width,fields.namedItem('length')].map(x=>Number((x.value*2.54).toFixed(4))).join(' × ')+' cm':''}
 form.oninput=measure;measure()
 if(!sku)fields.category.onchange=()=>{
  const c=fields.category.value
  fields.size.value=({K:'Kids',A:'Queen',V:'Queen',D:'Double'})[c]||'Single'
  fields.cotton.value=c==='V'?'Velvet':'Cotton'
 }
 function renderPhotos(){
  grid.innerHTML=photos.map((url,i)=>'<div><img src="'+esc(url)+'" alt="Photo '+(i+1)+'"><button type="button" data-cover="'+i+'" '+(!i?'disabled':'')+'>'+(i?'Make cover':'Cover')+'</button><button type="button" data-remove="'+i+'">Remove</button></div>').join('')
 }
 renderPhotos()
 grid.onclick=e=>{
  if(save.disabled)return
  const d=e.target.dataset
  if('remove' in d)photos.splice(+d.remove,1)
  if('cover' in d)photos.unshift(...photos.splice(+d.cover,1))
  renderPhotos()
 }
 input.onchange=async()=>{
  const files=[...input.files];input.value=''
  save.disabled=input.disabled=true
  try{
   if(files.length+photos.length>6)throw Error('Choose up to 6 photos in total.')
   const batch=[]
   for(const file of files){
    state.textContent='Preparing photo '+(batch.length+1)+' of '+files.length
    batch.push(await resize(file))
   }
   photos.push(...batch);renderPhotos();state.textContent=''
  }catch(e){state.textContent=e.message}finally{save.disabled=input.disabled=false}
 }
 form.onsubmit=async e=>{
  e.preventDefault()
  if(save.disabled)return
  if(!photos.length){state.textContent='Add at least one photo.';return}
  const v=Object.fromEntries(new FormData(form))
  for(const k of Object.keys(v))v[k]=v[k].trim()
  for(const k of ['width','length','stock','price'])v[k]=Number(v[k])
  save.disabled=input.disabled=true;state.textContent='Saving…'
  try{
   const result=await api('admin/product',{...v,photos,sku,serial:p.serial,revision:p.revision,version:p.version})
   dialog.close();view='Products';filter='';query=result.sku
   await refresh();$('query').value=query;$('results').innerHTML=results()
   $('note').textContent='Product saved. Clear search to see all products. '
   const link=document.createElement('a');link.href='product.html?sku='+encodeURIComponent(result.sku);link.target='_blank';link.textContent='View product ↗';if(p.state!=='hidden')$('note').append(link)
  }catch(err){warn(err)}finally{save.disabled=input.disabled=false}
 }
}


function listingControls(p){
 const button=(action,label)=>'<button data-listing="'+action+'" data-sku="'+esc(p.sku)+'">'+label+'</button>'
 if(p.state==='deleted')return button('restore','Restore as hidden')
 const hidden=p.state==='hidden'
 return '<div class="listingActions"><strong>'+(hidden?'Hidden from store':p.featured?(!p.pending&&!p.stock?'Featured · paused until restocked':'★ Featured offer'):'Visible in store')+'</strong>'+
 (hidden?button('show','Show in store'):button(p.featured?'unfeature':'feature',p.featured?'Remove from featured offers':'Add to featured offers')+button('hide','Hide'))+
 button('discount',p.sale?'Edit discount':'Set discount')+button('delete','Delete')+'</div>'
}
function changeListing(b){
 const {sku,listing:action}=b.dataset,p=products.find(v=>v.sku===sku)
 if(!p)return
 if(action==='discount')return discountEditor(p)
 const label=p.name+' · '+p.size
 async function save(btn){
  btn.disabled=true
  try{
   await api('admin/listing',{sku,action,serial:p.serial,version:p.version})
   if(dialog.open&&action==='delete')dialog.close()
   await refresh()
   $('note').textContent=label+' — '+({show:'visible in store',hide:'hidden from store and removed from offers',feature:!p.pending&&!p.stock?'featured offer paused until restocked':'added to featured offers at '+money(p.sale?.active?p.sale.price:p.price),unfeature:'removed from featured offers',delete:'moved to Trash',restore:'restored to Hidden. Choose Show in store to publish.'})[action]
  }catch(e){warn(e)}finally{btn.disabled=false}
 }
 if(action!=='delete')return save(b)
 modal('Delete product?','<p><b>'+esc(label)+'</b></p><p>This size will leave the store and featured offers. Past orders stay intact. You can restore it from Products → Trash.</p><div class="row"><button id="cancelDelete">Cancel</button><button id="confirmDelete">Move to Trash</button></div>')
 $('cancelDelete').onclick=()=>dialog.close()
 $('confirmDelete').onclick=e=>save(e.currentTarget)
}


function discountEditor(p){
 const today=new Date(Date.now()+20700000).toISOString().slice(0,10)
 modal(p.sale?'Edit discount':'Set discount',`<form id="discountForm">
 <p><b>${esc(p.name)} · ${esc(p.size)}</b><br>Regular price · ${money(p.price)}</p>
 <label>Discounted price (NPR)<input id="salePrice" type="number" inputmode="numeric" required min="1" max="${p.price-1}" value="${p.sale?.price||''}"></label>
 <output id="saleSummary"></output>
 <label>Offer expiry date (Nepal time)<input type="date" id="saleUntil" required min="${today}" max="9999-12-31" value="${p.sale?.until||''}"></label>
 <small>Starts when saved and runs through the selected date in Nepal. Changing the regular price ends this offer. Use Add to featured offers to promote it on the homepage.</small>
 <div class="row">${p.sale?'<button type="button" id="clearDiscount">Remove discount</button>':''}<button class="primary">Save discount</button></div></form>`)
 const input=$('salePrice'),form=$('discountForm')
 function preview(){
  const amount=p.price-input.valueAsNumber
  $('saleSummary').textContent=input.validity.valid?money(amount)+' saved · '+salePercent(p.price,input.valueAsNumber)+' off':'Enter a price below '+money(p.price)
 }
 input.oninput=preview;preview()
 async function save(remove){
  const data={sku:p.sku,version:p.version,serial:p.serial,remove}
  if(!remove){data.price=input.valueAsNumber;data.until=$('saleUntil').value}
  form.querySelectorAll('button').forEach(b=>b.disabled=true)
  try{
   await api('admin/discount',data)
   if(form.isConnected)dialog.close()
   await refresh()
   $('note').textContent=p.name+' · '+p.size+' — '+(remove?'discount removed':money(data.price)+' through '+data.until+' (Nepal time)')
  }catch(e){warn(e)}finally{form.querySelectorAll('button').forEach(b=>b.disabled=false)}
 }
 form.onsubmit=e=>{e.preventDefault();save(false)}
 if($('clearDiscount'))$('clearDiscount').onclick=()=>save(true)
}
function salePercent(regular,price){
 const value=100*(regular-price)/regular
 return value<0.1?'<0.1%':value>99.9?'>99.9%':Number(value.toFixed(1))+'%'
}
function adminPrice(p){
 if(!p.sale)return p.price?money(p.price):'Ask for price'
 const note=p.sale.active?'<del>'+money(p.price)+'</del> '+money(p.sale.price)+' · '+esc(salePercent(p.price,p.sale.price))+' off':money(p.price)
 return note+'<small style="display:block;margin-top:5px">'+(p.sale.active?'Through ':'Offer expired ')+esc(p.sale.until)+' · Nepal time</small>'
}
