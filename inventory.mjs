import {randomUUID} from 'node:crypto'
export function inventory(db,items,sizes){
 db.exec(`CREATE TABLE IF NOT EXISTS products(sku TEXT PRIMARY KEY,content TEXT,revision INTEGER);
 CREATE TABLE IF NOT EXISTS photos(id TEXT PRIMARY KEY,image BLOB);`)
 for(const item of items)db.prepare('INSERT OR IGNORE INTO products VALUES(?,?,1)').run(item.sku,JSON.stringify(item))
 const list=()=>db.prepare('SELECT content,revision,qty FROM products JOIN stock USING(sku)').all().map(r=>({...JSON.parse(r.content),revision:r.revision,stock:r.qty}))
 function update(type,input){
  if(!input||typeof input!=='object')return [400,{error:'Invalid request'}]
  db.exec('BEGIN IMMEDIATE')
  const fail=(error,status=400)=>{db.exec('ROLLBACK');return [status,{error}]}
  try{
   if(type==='order'){
    const {id,status}=input
    if(typeof id!=='string'||!['complete','cancel'].includes(status))return fail('Invalid status')
    const row=db.prepare("SELECT lines FROM orders WHERE id=? AND status='pending'").get(id)
    if(!row)return fail('This order has changed. Refresh to continue.',409)
    if(status==='cancel')for(const l of JSON.parse(row.lines))db.prepare('UPDATE stock SET qty=qty+? WHERE sku=?').run(l.qty,l.sku)
    db.prepare('UPDATE orders SET status=? WHERE id=?').run(status,id)
   }else{
    const {sku,name,cotton,dimensions,size,price,stock,revision,previousStock,image}=input
    if(typeof sku!=='string'||!/^[A-Za-z0-9_-]{1,50}$/.test(sku)||![name,cotton,dimensions].every(v=>typeof v==='string'&&v.trim()&&v.length<=120)||!sizes.includes(size)||!Number.isInteger(price)||price<1||price>10000000||!Number.isInteger(stock)||stock<0||stock>999999)return fail('Check product fields, price and quantity.')
    const old=db.prepare('SELECT content,revision,qty FROM products JOIN stock USING(sku) WHERE sku=?').get(sku)
    if(old?(old.revision!==revision||old.qty!==previousStock):revision!==0)return fail('SKU already exists or stock changed. Refresh before editing.',409)
    let photo=old&&JSON.parse(old.content).photo
    if(image){
     if(typeof image!=='string'||!image.startsWith('data:image/jpeg;base64,'))return fail('Upload a photo.')
     const bytes=Buffer.from(image.slice(23),'base64')
     if(bytes.length>2000000||bytes.length<40||bytes.readUIntBE(0,3)!==0xffd8ff||bytes.readUInt16BE(bytes.length-2)!==0xffd9)return fail('Invalid or oversized image.')
     const id=randomUUID()
     db.prepare('INSERT INTO photos VALUES(?,?)').run(id,bytes)
     photo='/photos/'+id
    }
    if(!photo)return fail('Please select a product photo.')
    const item={sku,name,cotton,dimensions,size,price,photo}
    if(old&&!image){const prior=JSON.parse(old.content);if(prior.extra)item.extra=prior.extra;if(prior.gallery)item.gallery=prior.gallery}
    db.prepare('INSERT OR REPLACE INTO products VALUES(?,?,?)').run(sku,JSON.stringify(item),revision+1)
    db.prepare('INSERT OR REPLACE INTO stock VALUES(?,?)').run(sku,stock)
   }
   db.exec('COMMIT')
   return [200,{ok:true}]
  }catch(e){db.exec('ROLLBACK');throw e}
 }
 return {list,update,photo:id=>db.prepare('SELECT image FROM photos WHERE id=?').get(id)?.image}
}
