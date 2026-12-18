import {DurableObject} from 'cloudflare:workers'
import catalogue from './products.json'
import './bundle.js'
function storefrontPrice({sale,...p}){
 return sale?.active?{...p,originalPrice:p.price,price:sale.price,offerUntil:sale.until}:p
}
const products=new Map(catalogue.map(p=>[p.sku,p]))
const json=(data,status=200,headers={})=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff',...headers}})
const fail=(error,status=400)=>json({error},status)
const digest=async value=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))),v=>v.toString(16).padStart(2,'0')).join('')
const clean=(s,min,max)=>typeof s==='string'&&s.trim().length>=min&&s.length<=max&&!/[\x00-\x08\x0b-\x1f\x7f]/.test(s)
const validKey=k=>typeof k==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(k)
export default {
 async fetch(req,env){
  const origin=req.headers.get('origin'),store='https://www.cottonbazar.com.np'
  const remote=new URL(req.url).origin===env.API_ORIGIN
  if(!remote)return dispatch(req,env)
  if(origin&&origin!==store)return fail('Unknown origin.',403)
  const result=req.method==='OPTIONS'?new Response(null,{status:204}):await dispatch(req,env)
  const response=new Response(result.body,result)
  response.headers.set('Access-Control-Allow-Origin',store)
  response.headers.set('Access-Control-Allow-Methods','GET, POST, OPTIONS')
  response.headers.set('Access-Control-Allow-Headers','Authorization, Content-Type')
  response.headers.set('Vary','Origin')
  return response
 }
}
async function dispatch(req,env){
  try{
   const url=new URL(req.url)
   const local=['localhost','127.0.0.1'].includes(url.hostname)
   if(!local&&url.origin!==env.API_ORIGIN&&url.origin!=='https://www.cottonbazar.com.np')return fail('Unknown store.',403)
   if(!env.ADMIN_KEY_HASH||!/^[0-9a-f]{64}$/.test(env.ADMIN_KEY_HASH))return fail('Ordering is temporarily unavailable.',503)
   if(req.method==='POST'&&(req.headers.get('origin')!==(local?url.origin:'https://www.cottonbazar.com.np')||req.headers.get('content-type')!=='application/json'))return fail('Use the store checkout.',403)
   if(!['GET','POST'].includes(req.method))return fail('Unknown request.',405)
   if(req.method==='POST'&&(!req.headers.has('content-length')||Number(req.headers.get('content-length'))>(url.pathname==="/api/admin/product"?5200000:16000)))return fail('Order is too large.',413)
   return await env.ORDERS.getByName('cotton-bazar-v1').fetch(req)
  }catch{return fail('Could not confirm the request. Please retry.',503)}
 }
export class OrderBook extends DurableObject{
 constructor(ctx,env){
  super(ctx,env)
  this.sql=ctx.storage.sql
  this.sql.exec('CREATE TABLE IF NOT EXISTS discounts(sku TEXT PRIMARY KEY,price INTEGER,until TEXT);CREATE TABLE IF NOT EXISTS listings(sku TEXT PRIMARY KEY,state TEXT,featured INTEGER,serial INTEGER);CREATE TABLE IF NOT EXISTS designs(code TEXT PRIMARY KEY,body TEXT);CREATE TABLE IF NOT EXISTS photos(id TEXT PRIMARY KEY,body BLOB)')
  this.sql.exec("CREATE TABLE IF NOT EXISTS orders(id TEXT PRIMARY KEY, request TEXT UNIQUE NOT NULL, customer TEXT NOT NULL,phone TEXT NOT NULL,address TEXT NOT NULL,lines TEXT NOT NULL,total INTEGER NOT NULL,savings INTEGER NOT NULL,created TEXT DEFAULT CURRENT_TIMESTAMP,status TEXT DEFAULT 'pending');CREATE TABLE IF NOT EXISTS sessions(hash TEXT PRIMARY KEY,expires INTEGER,version TEXT);CREATE INDEX IF NOT EXISTS latest ON orders(created DESC);")
  this.sql.exec("CREATE TABLE IF NOT EXISTS customers(username TEXT PRIMARY KEY,salt TEXT,hash TEXT);CREATE TABLE IF NOT EXISTS customer_sessions(hash TEXT PRIMARY KEY,username TEXT,expires INTEGER);CREATE TABLE IF NOT EXISTS inventory(sku TEXT PRIMARY KEY,qty INTEGER,revision INTEGER);CREATE TABLE IF NOT EXISTS purchases(id TEXT PRIMARY KEY,username TEXT,reserved TEXT);")
  this.sql.exec("CREATE TABLE IF NOT EXISTS shipping(id TEXT PRIMARY KEY,info TEXT);CREATE TABLE IF NOT EXISTS promotions(slot INTEGER PRIMARY KEY,code TEXT,percent INTEGER);CREATE TABLE IF NOT EXISTS ratings(print TEXT,username TEXT,stars INTEGER,PRIMARY KEY(print,username))")
  this.limits=new Map()
 }
 catalogue(){
  const all=new Map(products)
  for(const {body} of this.sql.exec('SELECT body FROM designs ORDER BY rowid DESC').toArray()){
   for(const p of JSON.parse(body))all.set(p.sku,p)
  }
  const today=new Date(Date.now()+20700000).toISOString().slice(0,10)
  const discounts=new Map(this.sql.exec('SELECT * FROM discounts').toArray().map(({sku,price,until})=>[sku,{price,until,active:until>=today}]))
  const defaults=new Set(['D05-DOUBLE','A03-QUEEN','A06-KING','K05-KIDS','V01-QUEEN'])
  const listings=new Map(this.sql.exec('SELECT * FROM listings').toArray().map(r=>[r.sku,r]))
  for(const [sku,p] of all){
   const r=listings.get(sku)
   all.set(sku,{...p,sale:discounts.get(sku),state:r?.state||'visible',featured:r?r.featured:(defaults.has(sku)?1:0),serial:r?.serial||0})
  }
  return all
 }
 discount(d){
  const p=this.catalogue().get(d.sku)
  if(!p||p.state==='deleted'||d.serial!==p.serial||d.version!==p.version)return fail('Product changed. Refresh the list.',409)
  if(d.remove===true)this.sql.exec('DELETE FROM discounts WHERE sku=?',p.sku)
  else{
   if(!Number.isSafeInteger(d.price)||d.price<1||d.price>=p.price)return fail('Use a whole rupee amount below the regular price.')
   const until=d.until
   if(typeof until!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(until))return fail('Choose an expiry date.')
   const date=Date.parse(until+'T00:00:00Z')
   if(!Number.isFinite(date)||new Date(date).toISOString().slice(0,10)!==until||date+86400000-20700000<=Date.now())return fail('Choose today or later in Nepal.')
   this.sql.exec('INSERT OR REPLACE INTO discounts VALUES(?,?,?)',p.sku,d.price,until)
  }
  this.sql.exec('INSERT OR REPLACE INTO listings VALUES(?,?,?,?)',p.sku,p.state,p.featured,p.serial+1)
  return json({ok:true})
 }
 listing(d){
  const p=this.catalogue().get(d.sku)
  if(!p||p.serial!==d.serial||p.version!==d.version)return fail('Product changed. Refresh the list.',409)
  const allowed={visible:['hide','delete','feature','unfeature'],hidden:['show','delete'],deleted:['restore']}
  if(!allowed[p.state].includes(d.action))return fail('Action unavailable.',409)
  const state=({hide:'hidden',delete:'deleted',show:'visible',restore:'hidden'})[d.action]||p.state
  if(d.action==='delete')this.sql.exec('DELETE FROM discounts WHERE sku=?',p.sku)
  const featured=d.action==='feature'?Date.now():0
  this.sql.exec('INSERT OR REPLACE INTO listings VALUES(?,?,?,?)',p.sku,state,featured,p.serial+1)
  return json({ok:true})
 }
 saveProduct(d){
  const {name,size,cotton,description,stock,price,width,length,photos}=d
  const valid=(s,max)=>clean(s,1,max)&&!/[<>]/.test(s)
  if(!valid(name,100)||!valid(cotton,60)||!valid(description,1600)||!['Single','Double','Queen','King','Super King','Kids'].includes(size))return fail('Check product fields. Angle brackets are not supported.')
  if(![width,length].every(n=>Number.isFinite(n)&&n>=1&&n<=1000)||!Number.isInteger(price)||price<1||price>10000000||!Number.isInteger(stock)||stock<0||stock>999999)return fail('Check dimensions, price and stock.')
  const list=this.inventory(),old=list.find(v=>v.sku===d.sku)
  if(d.sku&&(!old||old.state==="deleted"||old.serial!==d.serial||old.revision!==d.revision||old.version!==d.version))return fail('Product or stock changed. Refresh and reopen the product.',409)
  if(!old&&!['D','A','K','V','N'].includes(d.category))return fail('Select a collection.')
  const code=old?old.sku.split('-')[0]:d.category+crypto.randomUUID().replaceAll('-','').slice(0,12)
  const sku=old?.sku||code+'-01',siblings=list.filter(v=>v.sku.split('-')[0]===code)
  if(siblings.some(v=>v.sku!==sku&&v.size===size))return fail('That size already exists for this design.')
  const previous=old?[old.photo,...old.gallery||[],old.extra].filter(Boolean):[]
  if(!Array.isArray(photos)||!photos.length||photos.length>6)return fail('Choose 1 to 6 photos.')
  const urls=[],writes=[],prefix=(this.env.API_ORIGIN||'')+'/api/photo/'
  for(const src of photos){
   if(previous.includes(src)){urls.push(src);continue}
   if(typeof src!=='string'||src.length>820000||!src.startsWith('data:image/jpeg;base64,/9j/'))return fail('Check the uploaded JPEG photos.')
   let bytes
   try{bytes=Uint8Array.fromBase64?Uint8Array.fromBase64(src.slice(23)):Uint8Array.from(atob(src.slice(23)),c=>c.charCodeAt(0))}catch{return fail('Invalid JPEG.')}
   if(bytes.length<100||bytes.at(-2)!==255||bytes.at(-1)!==217)return fail('Invalid JPEG.')
   const id=crypto.randomUUID()
   writes.push([id,bytes.buffer]);urls.push(prefix+id)
  }
  const cm=n=>Number((n*2.54).toFixed(4))
  const dimensions=width+' × '+length+' inches / '+cm(width)+' × '+cm(length)+' cm'
  const common={name,cotton,description,photo:urls[0],gallery:urls.slice(1),version:crypto.randomUUID()}
  const variants=[{sku,size,price,dimensions,...common},...siblings.filter(p=>p.sku!==sku).map(({sku,size,price,dimensions})=>({sku,size,price,dimensions,...common}))]
  if(old&&old.price!==price)this.sql.exec('DELETE FROM discounts WHERE sku=?',sku)
  for(const [id,bytes] of writes)this.sql.exec('INSERT INTO photos VALUES(?,?)',id,bytes)
  for(const src of previous)if(src.startsWith(prefix)&&!urls.includes(src))this.sql.exec('DELETE FROM photos WHERE id=?',src.slice(prefix.length))
  this.sql.exec('INSERT OR REPLACE INTO designs VALUES(?,?)',code,JSON.stringify(variants))
  this.sql.exec('INSERT OR REPLACE INTO inventory VALUES(?,?,?)',sku,stock,(old?.revision||0)+1)
  return json({sku})
 }
 inventory(){
  const counts=new Map(this.sql.exec('SELECT * FROM inventory').toArray().map(v=>[v.sku,v]))
  return [...this.catalogue().values()].map(p=>{
   const row=counts.get(p.sku)
   return {...p,pending:!row,stock:row?.qty??0,revision:row?.revision??0}
  })
 }
 async customer(data,register){
  const username=String(data.username||'').trim().toLowerCase()
  if(!/^[a-z0-9][a-z0-9._-]{2,31}$/.test(username)||['admin','cottonbazar'].includes(username))return fail('Choose a different username of 3–32 letters, numbers, dots, underscores or hyphens.')
  if(typeof data.password!=='string'||data.password.length<10||data.password.length>128)return fail('Use a password with 10–128 characters.')
  const user=this.sql.exec('SELECT * FROM customers WHERE username=?',username).toArray()[0]
  const salt=user?.salt||crypto.randomUUID(),enc=new TextEncoder()
  const material=await crypto.subtle.importKey('raw',enc.encode(data.password),'PBKDF2',false,['deriveBits'])
  const bits=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',iterations:100000,salt:enc.encode(salt)},material,256)
  const hash=Array.from(new Uint8Array(bits),v=>v.toString(16).padStart(2,'0')).join('')
  const secret=crypto.randomUUID()+crypto.randomUUID(),session=await digest('Bearer '+secret)
  if(register){
   if(!this.sql.exec('INSERT OR IGNORE INTO customers VALUES(?,?,?) RETURNING username',username,salt,hash).toArray().length)return fail('That username is taken. Sign in or choose another.',409)
  }else if(!user||!crypto.subtle.timingSafeEqual(enc.encode(hash),enc.encode(user.hash)))return fail('Incorrect username or password.',401)
  this.sql.exec('DELETE FROM customer_sessions WHERE expires<=?',Date.now())
  this.sql.exec('INSERT INTO customer_sessions VALUES(?,?,?)',session,username,Date.now()+43200000)
  return json({username,session:secret})
 }
 blocked(ip,limit){
  const now=Date.now()
  if(this.limits.size>1000)for(const [k,v] of this.limits)if(v.until<now)this.limits.delete(k)
  const v=this.limits.get(ip)
  if(!v||v.until<now){this.limits.set(ip,{until:now+600000,n:1});return false}
  return ++v.n>limit
 }
 async fetch(req){
  const url=new URL(req.url),path=url.pathname.slice(5),post=req.method==='POST'
  const secure=url.protocol==='https:',cookie=secure?'__Host-cbAdmin':'cbAdmin'
  const remote=url.origin===this.env.API_ORIGIN
  const token=remote?(req.headers.get('Authorization')||'').replace(/^Bearer /,''):(req.headers.get('cookie')||'').split(';').map(s=>s.trim()).find(s=>s.startsWith(cookie+'='))?.slice(cookie.length+1)||''
  const session=await digest(token)
  const headers=(v,t)=>({'Set-Cookie':cookie+'='+v+'; HttpOnly; SameSite=Strict; Path=/; Max-Age='+t+(secure?'; Secure':'')})
  const ip=req.headers.get('CF-Connecting-IP')||'local'
  if(!post&&path==='catalog')return json({serverTime:Date.now(),items:this.inventory().filter(p=>p.state==="visible").map(({stock,revision,version,state,serial,...p})=>({...storefrontPrice(p),stock:p.pending?0:Number(stock>0)}))})
  if(!post&&path.startsWith('photo/')){
   const id=path.slice(6)
   const row=validKey(id)&&this.sql.exec('SELECT body FROM photos WHERE id=?',id).toArray()[0]
   return row?new Response(row.body,{headers:{'Content-Type':'image/jpeg','Cache-Control':'public,max-age=86400,immutable','X-Content-Type-Options':'nosniff'}}):fail('Photo unavailable.',404)
  }
  let data
  if(post&&path!=="admin/product"){
   try{data=await req.json()}catch{return fail('Invalid form.')}
   if(!data||typeof data!=='object')return fail('Invalid form.')
  }
  if(path==='ratings'&&!post){
   const print=url.searchParams.get('print')
   return json({ratings:this.sql.exec('SELECT stars,count(*) AS n FROM ratings WHERE print=? GROUP BY stars',print).toArray()})
  }
  if(path==='promo'&&post){
   if(this.blocked('promo:'+ip,40))return fail('Please try later.',429)
   const promo=this.sql.exec('SELECT percent FROM promotions WHERE slot=1 AND code=?',String(data.code).trim().toUpperCase()).toArray()[0]
   return promo?json(promo):fail('This code is not active.',404)
  }
  if(path==='delivery'&&!post)return json({delivery:true})
  if(post&&['customer/login','customer/register'].includes(path)){
   if(this.blocked('customer:'+ip,20))return fail('Try again in 10 minutes.',429)
   return this.customer(data,path==='customer/register')
  }
  if(path.startsWith('customer/')||path==='delivery'){
   const key=await digest(req.headers.get('Authorization')||'')
   const user=this.sql.exec('SELECT username FROM customer_sessions WHERE hash=? AND expires>?',key,Date.now()).toArray()[0]
   if(!user)return fail('Sign in to place an order.',401)
   if(path==='customer/me'&&!post)return json(user)
   if(path==='customer/logout'&&post){this.sql.exec('DELETE FROM customer_sessions WHERE hash=?',key);return json({ok:true})}
   if(path==='customer/rate'&&post){
    const {sku,stars}=data
    if(!this.catalogue().has(sku)||!Number.isInteger(stars)||stars<1||stars>5)return fail('Choose 1 to 5 stars.')
    const print=sku.split('-')[0]
    if(!this.sql.exec("SELECT 1 FROM purchases p JOIN orders o ON p.id=o.id WHERE p.username=? AND o.status='complete' AND instr(o.lines,?)>0 LIMIT 1",user.username,'"sku":"'+print+'-').toArray().length)return fail('Only customers with a completed order for this design can rate it.',403)
    this.sql.exec('INSERT OR REPLACE INTO ratings VALUES(?,?,?)',print,user.username,stars)
    return json({ok:true})
   }
   if(path!=='delivery')return fail('Not found.',404)
   if(this.blocked('order:'+ip,30))return fail('Please wait a few minutes before retrying.',429)
   return this.ctx.storage.transactionSync(()=>this.order(data,user.username))
  }
  if(path==='login'&&post){
   if(this.blocked('login:'+ip,10))return fail('Try again in 10 minutes.',429)
   const enc=new TextEncoder()
   const material=await crypto.subtle.importKey('raw',enc.encode(String(data.password||'')),'PBKDF2',false,['deriveBits'])
   const bits=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',iterations:100000,salt:enc.encode(this.env.ADMIN_SALT)},material,256)
   const key=Array.from(new Uint8Array(bits),v=>v.toString(16).padStart(2,'0')).join('')
   if(data.username!=='cottonbazar'||!this.env.ADMIN_SALT||!crypto.subtle.timingSafeEqual(enc.encode(key),enc.encode(this.env.ADMIN_KEY_HASH)))return fail('Incorrect admin login.',401)
   const secret=crypto.randomUUID()+crypto.randomUUID(),hash=await digest(secret)
   this.sql.exec('DELETE FROM sessions WHERE expires<=? OR hash=?',Date.now(),session)
   this.sql.exec('INSERT INTO sessions VALUES(?,?,?)',hash,Date.now()+3600000,key)
   if(remote)return json({ok:true,session:secret})
   return json({ok:true},200,headers(secret,3600))
  }
  if(path==='logout'&&post){
   this.sql.exec('DELETE FROM sessions WHERE hash=?',session)
   return json({ok:true},200,headers('',0))
  }
  if(!token||!this.sql.exec('SELECT 1 FROM sessions WHERE hash=? AND expires>? AND version=?',session,Date.now(),this.env.ADMIN_KEY_HASH).toArray().length)return fail('Admin sign-in required.',401)
  if(path==='admin/discount'&&post)return this.ctx.storage.transactionSync(()=>this.discount(data))
  if(path==='admin/listing'&&post)return this.ctx.storage.transactionSync(()=>this.listing(data))
  if(path==='admin/product'&&post){
   try{data=await req.json()}catch{return fail('Invalid product.')}
   if(!data||typeof data!=='object')return fail('Invalid product.')
   return this.ctx.storage.transactionSync(()=>this.saveProduct(data))
  }
  if(path==='admin/promo'){
   if(!post)return json(this.sql.exec('SELECT code,percent FROM promotions WHERE slot=1').toArray()[0]||{})
   if(data.disable===true)this.sql.exec('DELETE FROM promotions WHERE slot=1')
   else{
    const code=String(data.code||'').trim().toUpperCase()
    if(!/^[A-Z0-9-]{3,24}$/.test(code)||!Number.isInteger(data.percent)||data.percent<1||data.percent>99)return fail('Enter a code and a percentage from 1 to 99.')
    this.sql.exec('INSERT OR REPLACE INTO promotions VALUES(1,?,?)',code,data.percent)
   }
   return json({ok:true})
  }
  if(path==='admin/inventory'&&!post)return json({items:this.inventory()})
  if(path==='admin/stock'&&post){
   if(!["visible","hidden"].includes(this.catalogue().get(data.sku)?.state)||!Number.isSafeInteger(data.qty)||data.qty<0||data.qty>999999)return fail('Enter a valid stock quantity.')
   const rev=this.sql.exec('SELECT revision FROM inventory WHERE sku=?',data.sku).toArray()[0]?.revision??0
   if(rev!==data.revision)return fail('Stock changed. Close and refresh before editing.',409)
   this.sql.exec('INSERT OR REPLACE INTO inventory VALUES(?,?,?)',data.sku,data.qty,rev+1)
   return json({ok:true})
  }
  if(path==='admin/orders'&&!post){
   const before=Number(url.searchParams.get('before')||Number.MAX_SAFE_INTEGER)
   if(!Number.isSafeInteger(before))return fail('Invalid page.')
   const orders=this.sql.exec('SELECT rowid AS cursor,id,customer,phone,address,lines,total,savings,created,status,(SELECT info FROM shipping WHERE shipping.id=orders.id) AS info FROM orders WHERE rowid<? ORDER BY rowid DESC LIMIT 100',before).toArray().map(o=>({...o,info:JSON.parse(o.info||"{}"),store:o.address,lines:JSON.parse(o.lines)}))
   return json({delivery:true,orders,next:orders.length===100?orders.at(-1).cursor:null})
  }
  if(path==='admin/order'&&post){
   if(!validKey(data.id)||!['cancel','complete'].includes(data.status))return fail('Invalid status.')
   return this.ctx.storage.transactionSync(()=>{
   const r=this.sql.exec("UPDATE orders SET status=? WHERE id=? AND status='pending' RETURNING id",data.status,data.id).toArray()
   if(r.length&&data.status==='cancel'){
    const purchase=this.sql.exec('SELECT reserved FROM purchases WHERE id=?',data.id).toArray()[0]
    for(const l of JSON.parse(purchase?.reserved||'[]'))this.sql.exec('UPDATE inventory SET qty=qty+?,revision=revision+1 WHERE sku=?',l.qty,l.sku)
   }
   return r.length?json({ok:true}):fail('Order already updated. Refresh the list.',409)
   })
  }
  return fail('Endpoint not found.',404)
 }
 order(data,username){
  const {name,address,key,lines}=data
  const phone=typeof data.phone==='string'?data.phone.replace(/[\s-]/g,'').replace(/^\+?977(?=9\d{9}$)/,''):''
  if(!clean(name,2,80)||!clean(address,8,420)||!/^9\d{9}$/.test(phone)||!validKey(key)||!Array.isArray(lines)||!lines.length||lines.length>60)return fail('Check your name, Nepal mobile number, delivery address and cart.')
  const seen=new Set(),items=[]
  const current=this.catalogue()
  for(const line of lines){
   const product=current.get(line?.sku),p=product&&storefrontPrice(product)
   if(!p||p.state!=="visible"||seen.has(p.sku)||!Number.isSafeInteger(line.qty)||line.qty<1||line.qty>99||!p.price||p.price!==line.price||(!p.pending&&p.stock<line.qty))return fail('An item or price changed. Refresh your cart.',409)
   seen.add(p.sku)
   items.push({sku:p.sku,name:p.name,size:p.size,cotton:p.cotton,price:p.price,qty:line.qty,...(p.originalPrice?{originalPrice:p.originalPrice,offerUntil:p.offerUntil}:{})})
  }
  const {total:base,quote,saved,promoBase}=globalThis.doubleBundle(items)
  if(quote)return fail('For four or more Double Bed sheets, request a WhatsApp quote.',409)
  const info={}
  for(const [field,len] of Object.entries({email:120,alternate:22,note:400,city:80,landmark:160,code:24})){
   const v=data[field]??''
   if(!clean(v,0,len))return fail('Check your '+field+' field.')
   info[field]=v.trim()
  }
  if(info.email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(info.email))return fail('Check your email address.')
  if(info.alternate&&!/^(?:\+?977)?9\d{9}$/.test(info.alternate.replace(/[\s-]/g,'')))return fail('Check your alternate number.')
  if(data.payment==='cod'){
   if(info.city.length<2)return fail('Choose a city or district.')
   info.payment='Cash on delivery'
  }
  info.code=info.code.toUpperCase()
  const details=[name.trim(),phone,address.trim(),JSON.stringify(items)]
  const prior=this.sql.exec('SELECT id,total,customer,phone,address,lines FROM orders WHERE request=?',key).toArray()[0]
  if(prior){
   if(!this.sql.exec('SELECT id FROM purchases WHERE id=? AND username=?',prior.id,username).toArray().length)return fail('Please reopen your cart.',409)
   if([prior.customer,prior.phone,prior.address,prior.lines].some((s,i)=>s!==details[i]))return fail('This cart already has an order. Contact the store before ordering again.',409)
   const record=this.sql.exec('SELECT info FROM shipping WHERE id=?',prior.id).toArray()[0]
   const orig=JSON.parse(record?.info||'{}')
   if(prior.total!==data.total||Object.keys(info).some(k=>(orig[k]||'')!==info[k]))return fail('This order was already received. Contact the store to change it.',409)
   return json({id:prior.id,total:prior.total})
  }
  if(info.code){
   const promo=this.sql.exec('SELECT percent FROM promotions WHERE slot=1 AND code=?',info.code).toArray()[0]
   if(!promo)return fail('Promo code expired. Remove it and try again.',409)
   if(saved)return fail('Codes cannot be combined with bundle savings.',409)
   if(!promoBase)return fail('Sale items already have a discount. Remove the promo code.',409)
   info.discount=Math.floor(promoBase*promo.percent/100)
  }
  const total=base-(info.discount||0)
  if(data.total!==total)return fail('Price changed. Refresh checkout.',409)
  const reserved=[]
  for(const line of items){
   const count=this.sql.exec('SELECT qty FROM inventory WHERE sku=?',line.sku).toArray()[0]
   if(!count)continue
   if(count.qty<line.qty)return fail(line.name+' ('+line.size+') · '+(count.qty?count.qty+' available':'out of stock')+'. Edit your cart.',409)
   reserved.push({sku:line.sku,qty:line.qty})
  }
  for(const l of reserved)this.sql.exec('UPDATE inventory SET qty=qty-?,revision=revision+1 WHERE sku=?',l.qty,l.sku)
  const id=crypto.randomUUID()
  this.sql.exec('INSERT INTO shipping VALUES(?,?)',id,JSON.stringify(info))
  this.sql.exec('INSERT INTO purchases VALUES(?,?,?)',id,username,JSON.stringify(reserved))
  this.sql.exec('INSERT INTO orders(id,request,customer,phone,address,lines,total,savings) VALUES(?,?,?,?,?,?,?,?)',id,key,...details,total,saved)
  return json({id,total},201)
 }
}
