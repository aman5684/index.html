import {shop} from './server.mjs'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
const origin='http://localhost'
const items=['Single','Double','Queen','King','Super King'].map((size,i)=>({size,sku:'test'+i,price:100,stock:1,name:'Test',cotton:'Sample',photo:'blue-leaf.jpg'}))
for(const sku of ['D01-DOUBLE','D02-DOUBLE'])items.push({...items[1],sku,price:1500,stock:10})
import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import {setup} from './accounts.mjs'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
const dir=mkdtempSync(join(tmpdir(),'cotton-test-')),file=join(dir,'test.sqlite')
const db=new DatabaseSync(file)
const code=setup(db)
db.close()
const server=shop(file,items,true,origin)
await new Promise(ok=>server.listen(0,'127.0.0.1',ok))
const url='http://127.0.0.1:'+server.address().port
let cookie=''
const password=randomUUID()
const request=(path,body)=>fetch(url+'/api/'+path,{method:body?'POST':'GET',headers:{cookie,origin,'Content-Type':'application/json'},body:JSON.stringify(body)})
async function login(action,username,extra={}){
 const response=await request(action,{username,password,...extra})
 assert.equal(response.status,200)
 cookie=response.headers.get('set-cookie').split(';')[0]
 return (await response.json()).user
}
const post=(lines,key=randomUUID())=>request('orders',{lines,key,name:'Test',phone:'9800000000',store:'Kumaripati'})
try{
 assert.equal((await request('admin/orders')).status,401)
 assert.equal((await post([])).status,401)
 assert.equal((await request('activate',{code:'invalid',password})).status,403)
 assert.equal((await login('register','buyer1',{role:'admin'})).role,'customer')
 assert.equal((await request('admin/orders')).status,403)
 for(const path of ['/','/shop.js','/cotton-icon.svg'])assert.equal((await fetch(url+path)).status,200)
 for(const path of ['/orders.sqlite','/products.json','/server.mjs'])assert.equal((await fetch(url+path)).status,404)
 const a={sku:'test1',qty:1,price:100},b={...a,sku:'test2'}
 for(const bad of [{...b,price:1},{...b,qty:2},{...b,qty:-1},{...b,sku:'unknown'},a])assert.equal((await post([a,bad])).status,409)
 const key=randomUUID()
 const first=await post([a,b],key)
 assert.equal(first.status,201)
 const order=await first.json()
 assert.equal(order.total,200)
 assert.deepEqual(await (await post([a,b],key)).json(),order)
 const race=await Promise.all([post([{...a,sku:'test3'}]),post([{...a,sku:'test3'}])])
 assert.deepEqual(race.map(r=>r.status).sort(),[201,409])
 const catalog=await (await fetch(url+'/api/products')).json()
 assert.deepEqual(catalog.items.map(i=>i.stock),[1,0,0,0,1,10,10])
 console.log('PASS: assets, private storage, price and stock validation, atomic orders, retry, final-unit race, size inventory')
 assert.equal((await (await request('orders')).json()).orders.length,2)
 const old=cookie
 await request('logout',{})
 assert.equal((await request('orders')).status,401)
 await login('register','buyer2')
 assert.equal((await (await request('orders')).json()).orders.length,0)
 assert.equal((await post([a,b],key)).status,409)
 assert.equal((await post([{...a,sku:'test4'}])).status,201)
 assert.equal((await login('activate','admin',{code})).role,'admin')
 assert.equal((await request('activate',{code,password})).status,403)
 assert.equal((await (await request('admin/orders')).json()).orders.length,3)
 const image='data:image/jpeg;base64,'+readFileSync(new URL('./blue-leaf.jpg',import.meta.url)).toString('base64')
 const product={sku:'new-sheet',size:'Queen',price:1200,stock:2,cotton:'Pure',name:'Leaf',dimensions:'Test dimensions',revision:0,image}
 assert.equal((await request('admin/product',product)).status,200)
 const getItems=async()=> (await (await request('products')).json()).items
 const created=(await getItems()).find(p=>p.sku===product.sku)
 assert.equal((await fetch(url+created.photo)).status,200)
 const change={...created,stock:9,previousStock:2}
 assert.equal((await request('admin/product',change)).status,200)
 assert.equal((await request('admin/product',change)).status,409)
 assert.equal((await getItems()).find(p=>p.sku===product.sku).stock,9)
 const cancel={id:order.id,status:'cancel'}
 assert.equal((await request('admin/order',cancel)).status,200)
 assert.equal((await request('admin/order',cancel)).status,409)
 assert.equal((await getItems()).find(p=>p.sku===a.sku).stock,1)
 const pending=(await (await request('admin/orders')).json()).orders.find(o=>o.status==='pending')
 assert.equal((await request('admin/order',{id:pending.id,status:'complete'})).status,200)
 const firstDouble={sku:'D01-DOUBLE',qty:1,price:1500},secondDouble={...firstDouble,sku:'D02-DOUBLE'}
 for(const [lines,expected] of [[[firstDouble],1500],[[firstDouble,secondDouble],2500],[[firstDouble,{...secondDouble,qty:2}],3500]]){
  const r=await post(lines)
  assert.equal(r.status,201)
  assert.equal((await r.json()).total,expected)
 }
 const stockBefore=(await getItems()).find(p=>p.sku===firstDouble.sku).stock
 assert.equal((await post([firstDouble,{...secondDouble,qty:3}])).status,409)
 assert.equal((await getItems()).find(p=>p.sku===firstDouble.sku).stock,stockBefore)
 console.log('PASS: Double Bed bundle totals, mixed prints and stock rollback for quotes')
 console.log('PASS: photo upload and retrieval, edit conflicts, order completion, single stock restoration')
 await request('logout',{})
 await login('login','buyer1')
 assert.equal((await request('admin/product',change)).status,403)
 assert.equal((await request('admin/order',cancel)).status,403)
 assert.equal((await (await request('orders')).json()).orders.length,2)
 assert.equal((await request('admin/orders')).status,403)
 console.log('PASS: first admin activation, protected dashboard, registration, login, logout, two isolated order histories')
}finally{await new Promise(ok=>server.close(ok));rmSync(dir,{recursive:true})}
