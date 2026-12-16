import {createHash,randomBytes,scrypt,timingSafeEqual} from 'node:crypto'
import {promisify} from 'node:util'
const derive=promisify(scrypt)
const secret=()=>randomBytes(32).toString('hex')
const hash=x=>createHash('sha256').update(x).digest('hex')
const passwordKey=(password,salt)=>derive(password,salt,64,{N:32768,r:8,p:3,maxmem:64*1024*1024})
export function schema(db){
 db.exec(`CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY,username TEXT UNIQUE NOT NULL,role TEXT NOT NULL,salt TEXT,digest BLOB,activation TEXT,deadline INTEGER);
 INSERT OR IGNORE INTO users(username,role) VALUES('admin','admin');
 CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,uid INTEGER NOT NULL,expires INTEGER NOT NULL);`)
}
export function setup(db){
 schema(db)
 const code=secret()
 const row=db.prepare("UPDATE users SET activation=?,deadline=? WHERE role='admin' AND digest IS NULL").run(hash(code),Date.now()+86400000)
 return row.changes?code:null
}
export function accounts(db,origin){
 schema(db)
 if(!db.prepare('PRAGMA table_info(orders)').all().some(c=>c.name==='owner'))db.exec('ALTER TABLE orders ADD COLUMN owner INTEGER REFERENCES users(id)')
 db.exec('CREATE INDEX IF NOT EXISTS owners ON orders(owner)')
 const secure=origin.startsWith('https://')
 const cookie=secure?'__Host-cotton':'cotton_local'
 const token=req=>hash((req.headers.cookie||'').split(';').map(v=>v.trim()).find(v=>v.startsWith(cookie+'='))?.slice(cookie.length+1)||'')
 const current=req=>db.prepare('SELECT id,username,role FROM users JOIN sessions ON users.id=sessions.uid WHERE token=? AND expires>?').get(token(req),Date.now())
 const limits=new Map()
 let pending=0
 function blocked(key,max){
  const now=Date.now()
  for(const [k,v] of limits)if(v.until<=now)limits.delete(k)
  const v=limits.get(key)||{n:0,until:now+600000}
  limits.set(key,v)
  return ++v.n>max
 }
 async function handle(action,req,res,data,send){
  function set(value,seconds){
   res.setHeader('Set-Cookie',cookie+'='+value+'; Path=/; HttpOnly; SameSite=Strict; Max-Age='+seconds+(secure?'; Secure':''))
  }
  if(action==='logout'){
   db.prepare('DELETE FROM sessions WHERE token=?').run(token(req))
   set('',0)
   return send(200,{user:null})
  }
  const username=action==='activate'?'admin':typeof data?.username==='string'?data.username.trim().toLowerCase():''
  const password=data?.password
  if(!/^[a-z0-9][a-z0-9._-]{2,39}$/.test(username)||typeof password!=='string'||password.length<15||password.length>128)
   return send(400,{error:'Use a 3–40 character username and a 15–128 character password.'})
  if(pending>=3||blocked('ip:'+req.socket.remoteAddress,50)||blocked('account:'+username,10))return send(429,{error:'Please try again in 10 minutes.'})
  const existing=db.prepare('SELECT * FROM users WHERE username=?').get(username)
  const salt=action==='login'&&existing?.salt||secret()
  pending++
  let digest
  try{digest=await passwordKey(password,salt)}finally{pending--}
  if(action==='register'){
   if(!db.prepare("INSERT OR IGNORE INTO users(username,role,salt,digest) VALUES(?,'customer',?,?)").run(username,salt,digest).changes)
    return send(409,{error:'Choose another username.'})
  }else if(action==='activate'){
   if(typeof data.code!=='string'||!db.prepare("UPDATE users SET digest=?,salt=?,activation=NULL,deadline=NULL WHERE username='admin' AND role='admin' AND digest IS NULL AND activation=? AND deadline>?").run(digest,salt,hash(data.code),Date.now()).changes)
    return send(403,{error:'Setup link expired or already used.'})
  }else if(action!=='login'||!existing?.digest||!timingSafeEqual(existing.digest,digest)){
   return send(401,{error:'Incorrect username or password.'})
  }
  const user=db.prepare('SELECT id,role,username FROM users WHERE username=?').get(username)
  const id=secret(),ttl=user.role==='admin'?3600:86400
  db.prepare('DELETE FROM sessions WHERE token=? OR expires<=?').run(token(req),Date.now())
  db.prepare('INSERT INTO sessions VALUES(?,?,?)').run(hash(id),user.id,Date.now()+ttl*1000)
  set(id,ttl)
  return send(200,{user})
 }
 function history(req,admin,send){
  const user=current(req)
  if(!user)return send(401,{error:'Please sign in again.'})
  if(admin&&user.role!=='admin')return send(403,{error:'Administrator access required.'})
  const columns='id,created,customer,phone,store,lines,total,status'
  const rows=db.prepare('SELECT '+columns+' FROM orders '+(admin?'':'WHERE owner=? ')+'ORDER BY created DESC,rowid DESC').all(...(admin?[]:[user.id]))
  return send(200,{orders:rows.map(o=>({...o,lines:JSON.parse(o.lines)}))})
 }
 return {current,handle,history}
}
