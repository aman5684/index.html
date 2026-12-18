(()=>{
const $=id=>document.getElementById(id),money=n=>'NPR '+n.toLocaleString('en-IN')
const form=$('delivery'),cartKey='cotton-cart-v2'
function note(title,body,back='/#bag',label='Return to cart'){
 $('layout').hidden=true
 $('message').hidden=false
 const h=document.createElement('h2'),p=document.createElement('p'),a=document.createElement('a')
 h.textContent=title;p.textContent=body;a.href=back;a.textContent=label
 $('message').replaceChildren(h,p,a)
 window.scrollTo(0,0)
}
let cart,lines,orderKey
try{
 cart=localStorage.getItem(cartKey)
 const items=new Map(window.cottonCatalogue.map(p=>[p.sku,p]))
 lines=JSON.parse(cart||'[]').map(([sku,qty])=>{
  if(!items.has(sku)||!Number.isSafeInteger(qty)||qty<1||qty>99)throw Error()
  return {...items.get(sku),qty}
 })
 if(!lines.length)return note('Your cart is empty','Choose a design before checking out.','/#products','Browse bedsheets')
 const existing=JSON.parse(localStorage.getItem('cb-delivery-attempt')||'null')
 orderKey=existing?.cart===cart?existing.key:crypto.randomUUID()
 localStorage.setItem('cb-delivery-attempt',JSON.stringify({cart,key:orderKey}))
}catch{return note('Cart unavailable','Allow storage on this device and reopen your cart.')}
const {total,saved,quote,count,bundle}=doubleBundle(lines)
if(quote)return note('Request a quote','For four or more Double Bed sheets, use the WhatsApp quote button in the cart.')
if(lines.length>60)return note('Large order','Please contact us on WhatsApp through your cart for orders over 60 designs.')
for(const p of lines){
 const item=document.createElement('div'),pic=new Image(),info=document.createElement('div'),name=document.createElement('strong'),amount=document.createElement('span')
 item.className='item';pic.src=p.photo;pic.alt='';name.textContent=p.name
 info.append(name,p.size+' × '+p.qty);amount.textContent=money(p.price*p.qty)
 item.append(pic,info,amount);$('items').append(item)
}
function row(label,value,cls=''){
 const div=document.createElement('div'),v=document.createElement('b')
 div.className='row '+cls;v.textContent=value;div.append(label,v);$('totals').append(div)
}
if(saved)row('Double Bed discount','− '+money(saved),'green')
if(count>1)row(count+' Double Bed sheets',money(bundle)+' after discount')
row('Delivery','To be confirmed');row('Items total',money(total),'grand')
let busy=false
async function ready(){
 try{
 const r=await fetch((['www.cottonbazar.com.np','cottonbazar.com.np'].includes(location.hostname)?'https://cotton-bazar-orders.amanyadav45556.workers.dev':'')+'/api/delivery',{cache:'no-store'})
 if(!r.ok||!(await r.json()).delivery)throw Error()
 $('place').disabled=false
 }catch{note('Direct ordering unavailable','Please try again later or use WhatsApp from your cart.')}
}
form.onsubmit=async e=>{
 e.preventDefault()
 if(busy)return
 const values=Object.fromEntries(new FormData(form))
 const phone=values.phone.replace(/[\s-]/g,'').replace(/^\+?977(?=9\d{9}$)/,'')
 if(!/^9\d{9}$/.test(phone)){$('error').textContent='Enter a 10-digit Nepal mobile number starting with 9.';form.elements.phone.focus();return}
 if(values.name.trim().length<2||values.address.trim().length<8){$('error').textContent='Enter your full name and complete delivery address.';return}
 if(localStorage.getItem(cartKey)!==cart)return note('Your cart changed','Please check the items and try again.')
 busy=true;$('error').textContent='';$('place').disabled=true;$('place').textContent='Placing order…'
 try{
 const r=await fetch((['www.cottonbazar.com.np','cottonbazar.com.np'].includes(location.hostname)?'https://cotton-bazar-orders.amanyadav45556.workers.dev':'')+'/api/delivery',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...values,phone,total,key:orderKey,lines:lines.map(({sku,qty,price})=>({sku,qty,price}))}),signal:AbortSignal.timeout(20000)})
 const result=await r.json()
 if(!r.ok){$('error').textContent=result.error||'Please review the details.';return}
 if(!result.id||result.total!==total)throw Error()
 form.reset()
 note('Order received','Reference '+result.id+' · '+money(total)+'. Save this reference. We’ll contact you to confirm availability and delivery costs.','/','Continue shopping')
 try{if(localStorage.getItem(cartKey)===cart){localStorage.setItem(cartKey,'[]');localStorage.removeItem('cb-delivery-attempt')}}catch{}
 }catch{$('error').textContent='We could not verify receipt. Retry with the same details and cart to avoid a duplicate.'}
 finally{busy=false;$('place').disabled=false;$('place').textContent='Place order'}
}
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
ready()
})()
