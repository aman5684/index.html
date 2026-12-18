import {DurableObject} from 'cloudflare:workers'
import catalogue from './products.json'
import './bundle.js'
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
   if(req.method==='POST'&&(!req.headers.has('content-length')||Number(req.headers.get('content-length'))>16000))return fail('Order is too large.',413)
   return await env.ORDERS.getByName('cotton-bazar-v1').fetch(req)
  }catch{return fail('Could not confirm the request. Please retry.',503)}
 }
export class OrderBook extends DurableObject{
 constructor(ctx,env){
  super(ctx,env)
  this.sql=ctx.storage.sql
  this.sql.exec("CREATE TABLE IF NOT EXISTS orders(id TEXT PRIMARY KEY, request TEXT UNIQUE NOT NULL, customer TEXT NOT NULL,phone TEXT NOT NULL,address TEXT NOT NULL,lines TEXT NOT NULL,total INTEGER NOT NULL,savings INTEGER NOT NULL,created TEXT DEFAULT CURRENT_TIMESTAMP,status TEXT DEFAULT 'pending');CREATE TABLE IF NOT EXISTS sessions(hash TEXT PRIMARY KEY,expires INTEGER,version TEXT);CREATE INDEX IF NOT EXISTS latest ON orders(created DESC);")
  this.limits=new Map()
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
  let data
  if(post){
   try{data=await req.json()}catch{return fail('Invalid form.')}
   if(!data||typeof data!=='object')return fail('Invalid form.')
  }
  if(path==='delivery'&&!post)return json({delivery:true})
  if(path==='delivery'&&post){
   if(this.blocked('order:'+ip,30))return fail('Please wait a few minutes before retrying.',429)
   return this.order(data)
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
  if(path==='admin/orders'&&!post){
   const before=Number(url.searchParams.get('before')||Number.MAX_SAFE_INTEGER)
   if(!Number.isSafeInteger(before))return fail('Invalid page.')
   const orders=this.sql.exec('SELECT rowid AS cursor,id,customer,phone,address,lines,total,savings,created,status FROM orders WHERE rowid<? ORDER BY rowid DESC LIMIT 100',before).toArray().map(o=>({...o,store:o.address,lines:JSON.parse(o.lines)}))
   return json({delivery:true,orders,next:orders.length===100?orders.at(-1).cursor:null})
  }
  if(path==='admin/order'&&post){
   if(!validKey(data.id)||!['cancel','complete'].includes(data.status))return fail('Invalid status.')
   const r=this.sql.exec("UPDATE orders SET status=? WHERE id=? AND status='pending' RETURNING id",data.status,data.id).toArray()
   return r.length?json({ok:true}):fail('Order already updated. Refresh the list.',409)
  }
  return fail('Endpoint not found.',404)
 }
 order(data){
  const {name,address,key,lines}=data
  const phone=typeof data.phone==='string'?data.phone.replace(/[\s-]/g,'').replace(/^\+?977(?=9\d{9}$)/,''):''
  if(!clean(name,2,80)||!clean(address,8,420)||!/^9\d{9}$/.test(phone)||!validKey(key)||!Array.isArray(lines)||!lines.length||lines.length>60)return fail('Check your name, Nepal mobile number, delivery address and cart.')
  const seen=new Set(),items=[]
  for(const line of lines){
   const p=products.get(line?.sku)
   if(!p||seen.has(p.sku)||!Number.isSafeInteger(line.qty)||line.qty<1||line.qty>99||!p.price||p.price!==line.price||(!p.pending&&p.stock<line.qty))return fail('An item or price changed. Refresh your cart.',409)
   seen.add(p.sku)
   items.push({sku:p.sku,name:p.name,size:p.size,cotton:p.cotton,price:p.price,qty:line.qty})
  }
  const {total,quote,saved}=globalThis.doubleBundle(items)
  if(quote)return fail('For four or more Double Bed sheets, request a WhatsApp quote.',409)
  if(data.total!==total)return fail('Price changed. Refresh checkout.',409)
  const details=[name.trim(),phone,address.trim(),JSON.stringify(items)]
  const prior=this.sql.exec('SELECT id,total,customer,phone,address,lines FROM orders WHERE request=?',key).toArray()[0]
  if(prior){
   if([prior.customer,prior.phone,prior.address,prior.lines].some((s,i)=>s!==details[i]))return fail('This cart already has an order. Contact the store before ordering again.',409)
   return json({id:prior.id,total:prior.total})
  }
  const id=crypto.randomUUID()
  this.sql.exec('INSERT INTO orders(id,request,customer,phone,address,lines,total,savings) VALUES(?,?,?,?,?,?,?,?)',id,key,...details,total,saved)
  return json({id,total},201)
 }
}
