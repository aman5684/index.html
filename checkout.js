(async()=>{
const ownScript=document.currentScript
await window.catalogReady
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
if(!window.catalogLive)return note('Refresh checkout','We could not confirm the latest prices. Please try again.')
let cart,lines,orderKey,remaining,attempt
try{
 cart=localStorage.getItem(cartKey)
 const items=new Map(window.cottonCatalogue.map(p=>[p.sku,p]))
 const excluded=new Set(JSON.parse(sessionStorage.getItem('cb-later')||'[]'))
 const entries=JSON.parse(cart||'[]')
 remaining=entries.filter(([sku])=>excluded.has(sku))
 const selected=entries.filter(([sku])=>!excluded.has(sku))
 attempt=JSON.stringify(selected)
 lines=selected.map(([sku,qty])=>{
  if(!items.has(sku)||!Number.isSafeInteger(qty)||qty<1||qty>99)throw Error()
  return {...items.get(sku),qty}
 })
 if(lines.some(p=>!p.pending&&!p.stock))return note('Sold out','Remove unavailable items from your cart before ordering.')
 if(!lines.length)return note('Your cart is empty','Choose a design before checking out.','/#products','Browse bedsheets')
 const existing=JSON.parse(localStorage.getItem('cb-delivery-attempt')||'null')
 orderKey=existing?.cart===attempt?existing.key:crypto.randomUUID()
 localStorage.setItem('cb-delivery-attempt',JSON.stringify({cart:attempt,key:orderKey}))
}catch{return note('Cart unavailable','Allow storage on this device and reopen your cart.')}
const {total:beforePromo,saved,saleSavings,promoBase,quote,count,bundle}=doubleBundle(lines)
if(quote)return note('Request a quote','For four or more Double Bed sheets, use the WhatsApp quote button in the cart.')
if(lines.length>60)return note('Large order','Please contact us on WhatsApp through your cart for orders over 60 designs.')
for(const p of lines){
 const item=document.createElement('div'),pic=new Image(),info=document.createElement('div'),name=document.createElement('strong'),amount=document.createElement('span')
 item.className='item';pic.src=p.photo;pic.alt='';name.textContent=p.name
 info.append(name,p.size+' × '+p.qty);amount.innerHTML=priceHTML(p,p.qty)
 item.append(pic,info,amount);$('items').append(item)
}
function row(label,value,cls=''){
 const div=document.createElement('div'),v=document.createElement('b')
 div.className='row '+cls;v.textContent=value;div.append(label,v);$('totals').append(div)
}
let total=beforePromo,code='',discount=0
function totals(){
 $('totals').replaceChildren()
 row('Subtotal',money(beforePromo+saved+saleSavings))
 if(saleSavings)row('Product discounts','− '+money(saleSavings),'green')
 if(saved)row('Double Bed bundle','− '+money(saved),'green')
 if(discount)row('Promo · '+code,'− '+money(discount),'green')
 row('Delivery','Confirmed by phone')
 row('Items total',money(total),'grand')
 $('place').textContent='Place order · '+money(total)
}
totals()
$('coupon').hidden=!!saved||!promoBase
$('couponCode').value=sessionStorage.getItem('cb-promo')||''
$('applyCode').onclick=async()=>{
 if(busy)return
 if(code){
  total=beforePromo;code='';discount=0;sessionStorage.removeItem('cb-promo')
  $('couponCode').value='';$('couponCode').disabled=false;$('applyCode').textContent='Apply';$('couponStatus').textContent='';totals();return
 }
 const candidate=$('couponCode').value.trim().toUpperCase()
 if(!candidate)return $('couponStatus').textContent='Enter your code first.'
 $('applyCode').disabled=true;$('place').disabled=true
 try{
  const r=await fetch(base+'/api/promo',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({code:candidate})})
  const p=await r.json()
  if(!r.ok)throw Error(p.error)
  code=candidate;discount=Math.floor(promoBase*p.percent/100);total=beforePromo-discount
  $('couponCode').disabled=true;$('applyCode').textContent='Remove';$('couponStatus').textContent=p.percent+'% off regular-price items';totals()
 }catch(e){$('couponStatus').textContent=e.message}
 finally{$('applyCode').disabled=false;$('place').disabled=!token}
}
let busy=false
function expired(){
 if(!lines.some(window.saleExpired))return false
 $('error').textContent='An offer ended. Refresh checkout to review the updated total before ordering.'
 $('place').disabled=true
 return true
}
if(saleSavings){
 const timer=setInterval(()=>{if(!busy&&expired())clearInterval(timer)},15000)
}
const base=['www.cottonbazar.com.np','cottonbazar.com.np'].includes(location.hostname)?'https://cotton-bazar-orders.amanyadav45556.workers.dev':''
const sessionKey='cb-shopper',login=$('customerLogin')
let register=false,token=sessionStorage.getItem(sessionKey)||''
function gate(msg=''){
 token='';sessionStorage.removeItem(sessionKey)
 $('layout').hidden=$('identity').hidden=true
 $('access').hidden=false;$('authError').textContent=msg
 $('place').disabled=true
}
function signed(user){
 $('access').hidden=true;$('layout').hidden=$('identity').hidden=false
 $('signedAs').textContent='Signed in as '+user.username
 $('place').disabled=false
 if(!saved&&promoBase&&$('couponCode').value&&!code)$('applyCode').click()
}
async function customer(path,data){
 const r=await fetch(base+'/api/customer/'+path,{method:data?'POST':'GET',redirect:'error',cache:'no-store',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:data?JSON.stringify(data):undefined})
 const result=await r.json()
 if(!r.ok)throw Error(result.error||'Unable to sign in.')
 return result
}
$('switchMode').onclick=()=>{
 register=!register
 $('accessTitle').textContent=register?'Create your account':'Sign in to checkout'
 $('repeat').hidden=!register;login.elements.confirm.required=register
 login.elements.password.autocomplete=register?'new-password':'current-password'
 $('authenticate').textContent=register?'Create account & continue':'Sign in'
 $('switchMode').textContent=register?'Already registered? Sign in':'New customer? Create account'
 $('authError').textContent=''
}
login.onsubmit=async e=>{
 e.preventDefault()
 const {username,password,confirm}=Object.fromEntries(new FormData(login))
 if(register&&password!==confirm){$('authError').textContent='Passwords do not match.';return}
 $('authenticate').disabled=$('switchMode').disabled=true
 try{
  const user=await customer(register?'register':'login',{username,password})
  sessionStorage.setItem(sessionKey,user.session);token=user.session;login.reset();signed(user)
 }catch(err){$('authError').textContent=err.message}
 finally{$('authenticate').disabled=$('switchMode').disabled=false}
}
$('signOut').onclick=async()=>{
 if(busy)return
 try{await customer('logout',{})}finally{sessionStorage.removeItem(sessionKey);location.replace('/')}
}
async function ready(){
 if(!token)return gate()
 try{signed(await customer('me'))}catch{gate('Please sign in again.')}
}
form.onsubmit=async e=>{
 e.preventDefault();if(expired())return
 if(busy||!token||$('applyCode').disabled)return
 const values=Object.fromEntries(new FormData(form))
 const phone=values.phone.replace(/[\s-]/g,'').replace(/^\+?977(?=9\d{9}$)/,'')
 if(!/^9\d{9}$/.test(phone)){$('error').textContent='Enter a 10-digit Nepal mobile number starting with 9.';form.elements.phone.focus();return}
 if(values.name.trim().length<2||values.address.trim().length<8){$('error').textContent='Enter your full name and complete delivery address.';return}
 if(localStorage.getItem(cartKey)!==cart)return note('Your cart changed','Please check the items and try again.')
 busy=true;$('error').textContent='';$('place').disabled=true;$('place').textContent='Placing order…'
 try{
 const r=await fetch((['www.cottonbazar.com.np','cottonbazar.com.np'].includes(location.hostname)?'https://cotton-bazar-orders.amanyadav45556.workers.dev':'')+'/api/delivery',{method:'POST',redirect:'error',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({...values,phone,total,code,key:orderKey,lines:lines.map(({sku,qty,price})=>({sku,qty,price}))}),signal:AbortSignal.timeout(20000)})
 const result=await r.json()
 if(r.status===401){form.reset();return gate('Session expired. Sign in again.')}
 if(!r.ok){$('error').textContent=result.error||'Please review the details.';return}
 if(!result.id||result.total!==total)throw Error()
 form.reset()
 note('Order received','Reference '+result.id+' · '+money(total)+'. Save this reference. We’ll contact you to confirm availability and delivery costs.','/','Continue shopping')
 try{if(localStorage.getItem(cartKey)===cart){localStorage.setItem(cartKey,JSON.stringify(remaining));sessionStorage.removeItem('cb-later');sessionStorage.removeItem('cb-promo');localStorage.removeItem('cb-delivery-attempt')}}catch{}
 }catch{$('error').textContent='We could not verify receipt. Retry with the same details and cart to avoid a duplicate.'}
 finally{busy=false;$('place').disabled=!token;totals()}
}
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
ready()
})()