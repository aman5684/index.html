(async()=>{
await window.catalogReady
const by=id=>document.getElementById(id)
const stage=document.querySelector('.hero'),rack=by('promos')
const date=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Kathmandu'}).format(new Date())
const cash=n=>'NPR '+n.toLocaleString('en-IN')
const pinned=window.cottonCatalogue.filter(p=>p.featured>1).sort((a,b)=>b.featured-a.featured).map((p,i)=>({
 sku:p.sku,title:p.name+' · '+p.size,tone:['mint','rose','sand','blue','plum'][i%5],pinned:true
}))
const defaults=(window.storeOffers||[]).filter(b=>!b.sku||window.cottonCatalogue.some(p=>p.sku===b.sku&&p.featured===1))
const slides=[...pinned,...defaults].filter(b=>!b.until||b.until>=date).map(b=>{
 const item=window.cottonCatalogue.find(p=>p.sku===b.sku)
 if((item&&!item.pending&&!item.stock)||!b.title||(!b.photo&&!item))return
 const photo=b.photo||item.photo
 const sale=Number.isSafeInteger(b.offer)&&b.offer>0?b.offer:null
 const details=b.note||[item?.size,item?.dimensions].filter(Boolean).join(' · ')
 const multi=!item?.originalPrice&&!b.pinned&&item?.size==='Double'&&item.price===1500&&!sale
 const label=sale?cash(sale):item?.price?cash(item.price):'Ask for price'
 const message='Hello Cotton Bazar Nepal, please confirm the price and availability of '+[b.title,b.sku,details,label].filter(Boolean).join(' · ')
 const link=sale||!item?'https://wa.me/9779801148204?text='+encodeURIComponent(message):item.page||'#'+(b.category||'products')
 return {...b,title:item?.originalPrice?item.name+' · '+item.size:b.title,multi,item,details,photo,label,link,sale}
}).filter(Boolean)
if(!slides.length){stage.hidden=true;by('offers').hidden=true;return}
let current=0
const make=(tag,content)=>{const n=document.createElement(tag);n.textContent=content;return n}
slides.forEach((s,i)=>{
 const dot=make('button','');dot.ariaLabel=s.title;dot.onclick=()=>show(i);by('dots').append(dot)
 const a=make('a','');a.href=s.multi?'#double':s.link;a.dataset.tone=s.tone
 const img=new Image();img.src=s.photo;img.alt='';img.loading='lazy'
 a.append(img,make('strong',s.title),make('span',s.multi?'1 for 1,500 · 2 for 2,500 · 3 for 3,500':s.label))
 if(s.sale&&s.item?.price>s.sale)a.append(make('del',cash(s.item.price)))
 if(s.item?.originalPrice)a.querySelector('span').innerHTML=priceHTML(s.item)
 rack.append(a)
})
function show(i){
 current=(i+slides.length)%slides.length
 const s=slides[current]
 stage.dataset.tone=s.tone
 by('feature').src=s.photo;by('feature').alt=s.item?.name||s.title+' illustration'
 stage.classList.toggle('illustrated',s.photo.endsWith('.svg'))
 by('headline').textContent=s.title
 by('caption').textContent=s.details
 stage.classList.toggle('doubleDeal',s.multi)
 by('priceTag').textContent=s.label
 if(s.item?.originalPrice)by('priceTag').innerHTML=priceHTML(s.item)
 if(s.multi){
  by('offerTag').textContent='Mix & match'
  by('caption').textContent='Choose any Double Bed prints · 90 × 100 in'
  by('priceTag').innerHTML=by('doublePromo').querySelector('.tiers').outerHTML+'<small>4 or more? Ask for a WhatsApp quote.</small>'
 }
 if(s.sale&&s.item?.price>s.sale)by('priceTag').append(make('del',cash(s.item.price)))
 by('offerTag').textContent=s.multi?'Mix & match offer':s.sale||s.item?.originalPrice?'Special offer':'Cotton Bazar • Featured'
 const ask=s.link.startsWith('https://wa.me/')
 const cta=by('explore')
 cta.textContent=ask?'Enquire on WhatsApp ↗':'Shop '+s.title+' →'
 cta.href=s.item?.originalPrice?s.link:ask?s.link:s.category?'#'+s.category:s.link
 by('bannerLink').href=s.multi?'#double':s.link
 ;[...by('dots').children].forEach((n,j)=>n.setAttribute('aria-pressed',String(j===current)))
}
show(0);stage.style.visibility='visible'
stage.querySelector('.prev').onclick=()=>show(current-1)
stage.querySelector('.next').onclick=()=>show(current+1)
let start
stage.ontouchstart=e=>start=e.touches[0].clientX
stage.ontouchend=e=>{const dx=e.changedTouches[0].clientX-start;if(Math.abs(dx)>55)show(current-Math.sign(dx))}
for(const b of document.querySelectorAll('[data-step]'))b.onclick=()=>rack.scrollBy({left:Number(b.dataset.step)*(rack.firstChild.offsetWidth+14),behavior:'smooth'})
})()

