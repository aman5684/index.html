(async()=>{
const ownScript=document.currentScript
await window.catalogReady
const $=id=>document.getElementById(id)
const nav=$('nav'),menu=$('menu'),shade=$('shade')
const setMenu=open=>{
 nav.classList.toggle('open',open);menu.setAttribute('aria-expanded',open)
 shade.hidden=!open;document.body.classList.toggle('navOpen',open)
 if(open)$('closeNav').focus();else menu.focus({preventScroll:true})
}
menu.onclick=()=>setMenu(true)
shade.onclick=$('closeNav').onclick=()=>setMenu(false)
nav.addEventListener('click',e=>{if(e.target.closest('a')&&!shade.hidden)setMenu(false)})
document.addEventListener('keydown',e=>{
 if(shade.hidden)return
 if(e.key==='Escape')setMenu(false)
 if(e.key==='Tab'){
 const first=$('closeNav'),last=nav.querySelector('a:last-child')
 if(e.shiftKey&&document.activeElement===first){last.focus();e.preventDefault()}
 else if(!e.shiftKey&&document.activeElement===last){first.focus();e.preventDefault()}
 }
})
matchMedia('(min-width:901px)').onchange=()=>{if(!shade.hidden)setMenu(false)}
const icons={
facebook:'<path fill="currentColor" d="M22 12a10 10 0 1 0-11.56 9.88v-7H7.9V12h2.54V9.8c0-2.51 1.49-3.9 3.78-3.9 1.09 0 2.24.2 2.24.2v2.46H15.2c-1.24 0-1.64.78-1.64 1.57V12h2.79l-.45 2.88h-2.34v7A10 10 0 0 0 22 12"/>',
instagram:'<g fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/></g><circle fill="currentColor" cx="17.5" cy="6.5" r="1.25"/>',
tiktok:'<path fill="currentColor" d="M13 2h3.5a5 5 0 0 0 5 5v3.5a8 8 0 0 1-5-1.6v6.6A6.5 6.5 0 1 1 10 9v3.6a3 3 0 1 0 3 3z"/>',
whatsapp:'<path fill="none" stroke="currentColor" stroke-width="1.8" d="M3.8 16.6a9.4 9.4 0 1 1 3.5 3.5L2.5 21.5Z"/><path fill="currentColor" d="M8 7q1-1 1.6.3l1 2.1-1 1.6q1 2 3.6 3.3l1.4-1.4 2.6 1.3q.7 2-2 2.9Q9.8 17 7 10q-.3-2 1-3"/>'
}
function brand(a){
 if(!a||a.querySelector('.socialMark'))return
 const host=a.hostname.replace(/^www\./,''),icon=icons[host==='wa.me'?'whatsapp':host.split('.')[0]]
 if(icon)a.insertAdjacentHTML('afterbegin','<svg class="socialMark" aria-hidden="true" viewBox="0 0 24 24">'+icon+'</svg>')
}
document.querySelectorAll('a').forEach(brand)
new MutationObserver(records=>{for(const r of records)for(const n of r.addedNodes)if(n.nodeType===1){if(n.matches('a'))brand(n);n.querySelectorAll('a').forEach(brand)}}).observe(document.body,{childList:true,subtree:true})
let pressed
function release(){pressed?.classList.remove('touching');pressed=null}
document.addEventListener('pointerdown',e=>{
 if(e.pointerType==='mouse')return
 release();pressed=e.target.closest('button,a')
 pressed?.classList.add('touching')
},{passive:true})
document.addEventListener('pointerup',()=>{const old=pressed;setTimeout(()=>{if(pressed===old)release()},180)},{passive:true})
document.addEventListener('pointercancel',release,{passive:true})
if(!$('facets'))return
const filters=$('facets'),toggle=$('facetToggle')
const panel=document.createElement('dialog'),place=document.createComment('Filter position')
filters.before(place)
panel.id='mobileFacets'
panel.setAttribute('aria-label','Filter products')
panel.innerHTML='<div class="cartTop"><h2>Filters</h2><button aria-label="Close filters">×</button></div><button id="filterDone">Show results</button>'
document.body.append(panel)
toggle.onclick=()=>{
 $('filterDone').before(filters)
 toggle.setAttribute('aria-expanded','true')
 panel.showModal()
}
panel.onclick=e=>{if(e.target.closest('button')?.parentNode===panel.querySelector('.cartTop')||e.target===$('filterDone')||e.target===panel&&e.clientX>panel.getBoundingClientRect().right)panel.close()}
panel.onclose=()=>{place.after(filters);toggle.setAttribute('aria-expanded','false')}
matchMedia('(min-width:901px)').addEventListener('change',e=>{if(e.matches&&panel.open)panel.close()})
const fields={Size:['Double','Queen','King','Kids','Single','Super King'],Price:['Under NPR 2,000','NPR 2,000 – 2,499','NPR 2,500 and above'],Category:['Double Bed','Anokhi','Velvet','Kids Print','Other'],Fabric:['Cotton','Velvet']}
const group=document.querySelectorAll(".listing .cards a[data-print]")
const collection=group.length?window.cottonCatalogue.filter(p=>p.sku.startsWith(group[0].dataset.print[0])):null
filters.innerHTML=Object.entries(fields).filter(([k])=>!group.length||(["Size","Price"].includes(k)&&new Set(collection.map(p=>p[k.toLowerCase()])).size>1)).map(([k,values])=>'<details><summary>'+k+'</summary>'+values.map((v,i)=>collection&&!collection.some(p=>k==='Size'?p.size===v:(p.price<2000?0:p.price<2500?1:2)===i)?'':'<label><input type="checkbox" name="'+k+'" value="'+i+'"> '+v+'</label>').join('')+'</details>').join('')
window.matchesFacets=p=>Object.keys(fields).every(k=>{
 const sel=filters.querySelectorAll('input[name="'+k+'"]:checked')
 if(!sel.length)return true
 const value={Size:p.size,Category:({D:'Double Bed',A:'Anokhi',V:'Velvet',K:'Kids Print',N:'Other'})[p.sku[0]],Fabric:p.cotton}[k]
 return [...sel].some(c=>k==='Price'?p.price>0&&Number(c.value)===(p.price<2000?0:p.price<2500?1:2):fields[k][c.value]===value)
})
if(collection){
 filters.insertAdjacentHTML('afterbegin','<h3>Price · NPR</h3><div class="priceFields"><label>From<input id="minPrice" type="number" min="0" placeholder="0"></label><label>To<input id="maxPrice" type="number" min="0" placeholder="'+Math.max(...collection.map(p=>p.price))+'"></label></div>')
 const grid=group[0].parentElement
 grid.insertAdjacentHTML('beforebegin','<div class="sortRow"><span id="matchCount" role="status"></span><label>Sort by <select id="orderBy"><option value="featured">Featured</option><option value="new">Newest</option><option value="asc">Price ↑</option><option value="desc">Price ↓</option><option value="name">Name A–Z</option></select></label></div>')
 const render=()=>{
  let found=0
  group.forEach(a=>{
   const items=collection.filter(p=>p.sku.split('-')[0]===a.dataset.print&&window.matchesFacets(p)&&p.price>=Number($('minPrice').value)&&p.price<=Number($('maxPrice').value||Infinity))
   a.hidden=!items.length
   if(items.length){a.dataset.price=Math.min(...items.map(p=>p.price));found++;a.querySelector('span').textContent=items.map(p=>p.size+(!p.stock&&!p.pending?' sold out':' NPR '+p.price.toLocaleString('en-IN'))).join(' · ')}
  })
  $('noPrints').hidden=!!found
  $('matchCount').textContent='Showing '+found+(found===1?' design':' designs')
  const order=$('orderBy').value
  const ordered=[...group]
  if(order==='new')ordered.reverse()
  if(order==='name')ordered.sort((a,b)=>a.textContent.localeCompare(b.textContent))
  if(['asc','desc'].includes(order))ordered.sort((a,b)=>(a.dataset.price-b.dataset.price)*(order==='asc'?1:-1))
  grid.append(...ordered)
 }
 $('orderBy').onchange=render
 $('minPrice').oninput=$('maxPrice').oninput=render
 filters.onchange=render
 render()
 if(filters.childElementCount){
  const reset=document.createElement('button');reset.textContent='Clear filters'
  reset.onclick=()=>{$("minPrice").value=$("maxPrice").value="";filters.querySelectorAll('input').forEach(i=>i.checked=false);render()};filters.append(reset)
 }
 filters.insertAdjacentHTML('beforeend','<h3>Collections</h3><a href="double-cotton-bedsheets.html">Double Bed</a><a href="anokhi-cotton-bedsheets.html">Anokhi</a><a href="velvet-bedsheet-sets.html">Velvet Sets</a><a href="kids-bedsheets.html">Kids Print</a>')
}
})()
