import './bundle.js'
import {createServer} from 'node:http'
import {accounts} from './accounts.mjs'
import {inventory} from './inventory.mjs'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import {randomUUID} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import {resolve,extname} from 'node:path'
const sizes=['Single','Double','Queen','King','Super King','Kids']
const stores=['Maharajgunj','Kumaripati','New Baneshwor']
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.jpg':'image/jpeg','.png':'image/png','.svg':'image/svg+xml'}
const folder=fileURLToPath(new URL('./',import.meta.url))
const allowed=new Set(["bundle.js","deals.css","cart.js","boutique.js","offers-ui.js","offers.js","boutique.css","velvet-set.svg","dohar-set.svg","A01.jpg","A02.jpg","A03.jpg","A04.jpg","A05.jpg","A06.jpg","A07.jpg","A08.jpg","A09.jpg","account.js","admin.css","admin.html","admin.js","blue-leaf.jpg","catalog.js","Cotton bazar logo copy.png","cotton-icon.svg","D01.jpg","D02.jpg","D03.jpg","D04.jpg","D05.jpg","D06.jpg","D07.jpg","D08.jpg","D09.jpg","D10.jpg","D11.jpg","D12.jpg","D13.jpg","D14.jpg","D15.jpg","D16.jpg","D17.jpg","D18.jpg","D19.jpg","D20.jpg","D21.jpg","D22.jpg","D23.jpg","D24.jpg","D25.jpg","D26.jpg","D27.jpg","D28.jpg","D29.jpg","D30.jpg","D31.jpg","D32.jpg","D33.jpg","D34.jpg","D35.jpg","D36.jpg","D37.jpg","D38.jpg","D39.jpg","D40.jpg","D41.jpg","D42.jpg","D43.jpg","D44.jpg","D45.jpg","D46.jpg","hero.js","index.html","K01.jpg","K02.jpg","K03.jpg","K04.jpg","K05.jpg","K06.jpg","K07.jpg","K08.jpg","K09.jpg","K10.jpg","K11.jpg","K12.jpg","K13.jpg","K14.jpg","K15.jpg","K16.jpg","K17.jpg","K18.jpg","K19.jpg","olive-floral.jpg","pink-blossom.jpg","preview.html","shop.js","store.css","velvet-1.jpg","velvet-10.jpg","velvet-11.jpg","velvet-12.jpg","velvet-13.jpg","velvet-14.jpg","velvet-15.jpg","velvet-16.jpg","velvet-17.jpg","velvet-18.jpg","velvet-19.jpg","velvet-2.jpg","velvet-20.jpg","velvet-21.jpg","velvet-22.jpg","velvet-23.jpg","velvet-24.jpg","velvet-25.jpg","velvet-26.jpg","velvet-27.jpg","velvet-28.jpg","velvet-29.jpg","velvet-3.jpg","velvet-30.jpg","velvet-31.jpg","velvet-32.jpg","velvet-4.jpg","velvet-5.jpg","velvet-6.jpg","velvet-7.jpg","velvet-8.jpg","velvet-9.jpg"])
function asset(name){
 if(!allowed.has(name))throw Error("Unknown asset")
 if(!/^[a-z0-9][a-z0-9 _.-]*$/i.test(name)||!types[extname(name)])throw Error('Unknown asset')
 return readFileSync(resolve(folder,name==="index.html"?"storefront.html":name))
}
export function shop(file,items,enabled=false,origin=''){
 const db=new DatabaseSync(file)
 db.exec(`PRAGMA busy_timeout=3000;
 CREATE TABLE IF NOT EXISTS stock(sku TEXT PRIMARY KEY,qty INTEGER CHECK(qty>=0));
 CREATE TABLE IF NOT EXISTS orders(id TEXT PRIMARY KEY,request TEXT UNIQUE,created TEXT DEFAULT CURRENT_TIMESTAMP,customer TEXT,phone TEXT,store TEXT,lines TEXT,total INTEGER,status TEXT DEFAULT 'pending');`)
 const auth=accounts(db,origin)
 const catalog=new Map()
 for(const p of items){
  const inquiry=p.pending===true&&p.stock===0&&p.price===null
  if(!/^[A-Za-z0-9_-]{1,50}$/.test(p.sku)||catalog.has(p.sku)||!sizes.includes(p.size)||!p.name||(!inquiry&&((!p.cotton&&!(p.pending===true&&p.stock===0))||!Number.isSafeInteger(p.price)||p.price<1||p.price>10000000))||!Number.isSafeInteger(p.stock)||p.stock<0||!/[.](jpg|png)$/.test(p.photo))throw Error('Invalid product '+p.sku)
  asset(p.photo)
  catalog.set(p.sku,p)
  db.prepare('INSERT OR IGNORE INTO stock VALUES(?,?)').run(p.sku,p.stock)
 }
 const inventoryDB=inventory(db,items,sizes)
 function order(o,owner){
  if(!o||typeof o.name!=='string'||!o.name.trim()||o.name.length>80||typeof o.phone!=='string'||!/^9[0-9]{9}$/.test(o.phone)||!stores.includes(o.store)||typeof o.key!=='string'||!/^[a-f0-9-]{36}$/.test(o.key)||!Array.isArray(o.lines)||!o.lines.length||o.lines.length>20) return [400,{error:'Check your contact details and basket.'}]
  db.exec('BEGIN IMMEDIATE')
  try{
   const prior=db.prepare('SELECT id,total,owner FROM orders WHERE request=?').get(o.key)
   if(prior){db.exec('ROLLBACK');return prior.owner===owner?[200,{id:prior.id,total:prior.total}]:[409,{error:'Please restart checkout.'}]}
   let total=0
   const available=new Map(inventoryDB.list().map(p=>[p.sku,p]))
   const lines=[],seen=new Set()
   for(const line of o.lines){
    const p=available.get(line?.sku)
    if(!p||p.pending||seen.has(p.sku)||!Number.isInteger(line.qty)||line.qty<1||line.qty>10||line.price!==p.price||line.qty>p.stock){
     db.exec('ROLLBACK');return [409,{error:'Price or availability changed. Refresh and check your selection.'}]
    }
    seen.add(p.sku)
    db.prepare('UPDATE stock SET qty=qty-? WHERE sku=?').run(line.qty,p.sku)
    total+=line.qty*p.price
    lines.push({sku:p.sku,name:p.name,size:p.size,cotton:p.cotton,qty:line.qty,price:p.price})
   }
   const pricing=globalThis.doubleBundle(lines)
   if(pricing.quote){db.exec('ROLLBACK');return [409,{error:'Please request a WhatsApp quote for four or more Double Bed sheets.'}]}
   total=pricing.total
   const id=randomUUID()
   db.prepare('INSERT INTO orders(id,request,customer,phone,store,lines,total,owner) VALUES(?,?,?,?,?,?,?,?)').run(id,o.key,o.name.trim(),o.phone,o.store,JSON.stringify(lines),total,owner)
   db.exec('COMMIT')
   return [201,{id,total}]
  }catch(e){db.exec('ROLLBACK');throw e}
 }
 const server=createServer(async(req,res)=>{
  res.setHeader('X-Content-Type-Options','nosniff')
  res.setHeader('Cache-Control','no-store')
  res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'")
  function send(code,data){res.writeHead(code,{'Content-Type':'application/json'});res.end(JSON.stringify(data))}
  try{
   const path=req.url.split('?')[0]
   if(req.method==='GET'&&path==='/api/products')return send(200,{enabled,items:inventoryDB.list()})
   if(req.method==='GET'&&path.startsWith('/photos/')){
    const photo=inventoryDB.photo(path.slice(8))
    if(!photo)return send(404,{})
    res.writeHead(200,{'Content-Type':'image/jpeg'});return res.end(photo)
   }
   if(req.method==='POST'&&['/api/admin/product','/api/admin/order'].includes(path)){
    if(!origin||req.headers.origin!==origin||req.headers['content-type']!=='application/json'||auth.current(req)?.role!=='admin')return send(403,{error:'Please log in as admin.'})
    const chunks=[];let size=0
    for await(const part of req){size+=part.length;if(size>2800000)return send(413,{error:'Photo too large.'});chunks.push(part)}
    let data
    try{data=JSON.parse(Buffer.concat(chunks))}catch{return send(400,{error:'Invalid submission.'})}
    return send(...inventoryDB.update(path.split('/').pop(),data))
   }
   if(req.method==='GET'&&path==='/api/me')return send(200,{user:auth.current(req)||null})
   if(req.method==='GET'&&['/api/orders','/api/admin/orders'].includes(path))return auth.history(req,path==='/api/admin/orders',send)
   if(req.method==='POST'&&/^\/api\/(orders|login|logout|register|activate)$/.test(path)){
    if(!origin||req.headers.origin!==origin||req.headers['content-type']!=='application/json')return send(403,{error:'Request refused.'})
    let chunks=[],length=0
    for await(const part of req){length+=part.length;if(length>8192)return send(413,{});chunks.push(part)}
    let data
    try{data=JSON.parse(Buffer.concat(chunks))}catch{return send(400,{error:'Invalid order.'})}
    if(path!=='/api/orders')return await auth.handle(path.slice(5),req,res,data,send)
    const user=auth.current(req)
    if(!user)return send(401,{error:'Please log in before placing your order.'})
    if(!enabled)return send(503,{error:'Ordering is closed.'})
    return send(...order(data,user.id))
   }
   if(req.method==='GET'){
    const name=path==='/'?'index.html':path==='/admin'?'admin.html':decodeURIComponent(path.slice(1))
    let bytes
    try{bytes=asset(name)}catch{return send(404,{})}
    res.writeHead(200,{'Content-Type':types[extname(name)]});return res.end(bytes)
   }
   send(404,{})
  }catch{send(500,{error:'Unable to confirm. Retry with the same basket.'})}
 })
 server.on('close',()=>db.close())
 return server
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const port=Number(process.env.PORT||3030)
 const host=process.env.HOST||'127.0.0.1'
 const items=JSON.parse(readFileSync(new URL('./products.json',import.meta.url)))
 shop(process.env.DB_PATH||'orders.sqlite',items,process.env.PICKUP==='yes',process.env.ORIGIN||'http://127.0.0.1:'+port).listen(port,host)
}
