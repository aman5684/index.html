import {DatabaseSync} from 'node:sqlite'
const db=new DatabaseSync(process.env.DB_PATH||'orders.sqlite')
const [cmd,id,value]=process.argv.slice(2)
db.exec('PRAGMA busy_timeout=3000; BEGIN IMMEDIATE')
try{
 if(cmd==='list')console.table(db.prepare("SELECT * FROM orders WHERE status='pending' ORDER BY created").all())
 else if(cmd==='stock')console.table(db.prepare("SELECT * FROM stock").all())
 else if(cmd==='restock'&&/^[1-9]\d{0,5}$/.test(value)){
  if(!db.prepare('UPDATE stock SET qty=qty+? WHERE sku=?').run(Number(value),id).changes)throw Error('Unknown SKU')
 }else if(['cancel','complete'].includes(cmd)){
  const row=db.prepare("SELECT lines FROM orders WHERE id=? AND status='pending'").get(id)
  if(!row)throw Error('No pending order with that ID')
  if(cmd==='cancel')for(const p of JSON.parse(row.lines))db.prepare('UPDATE stock SET qty=qty+? WHERE sku=?').run(p.qty,p.sku)
  db.prepare('UPDATE orders SET status=? WHERE id=?').run(cmd,id)
 }else throw Error('Use list, stock, restock SKU QTY, cancel ID or complete ID')
 db.exec('COMMIT')
}finally{db.close()}
