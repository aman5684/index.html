import {DatabaseSync} from 'node:sqlite'
import {writeFileSync} from 'node:fs'
import {setup} from './accounts.mjs'
const db=new DatabaseSync(process.env.DB_PATH||'orders.sqlite')
const code=setup(db)
db.close()
if(code){
 const origin=process.env.ORIGIN||'http://127.0.0.1:3030'
 if(!/^https:\/\/[a-z0-9.-]+(:\d+)?$|^http:\/\/127\.0\.0\.1:\d+$/i.test(origin))throw Error('Invalid origin')
 writeFileSync('Admin-setup.html','<!doctype html><meta charset="utf-8"><meta name="referrer" content="no-referrer"><title>Cotton Bazar • Admin setup</title><body style="font:18px system-ui;color:#116e67;margin:10%"><h1>Cotton Bazar Nepal</h1><p>Private, single-use setup link. Keep this file private. The store server must be running.</p><a style="color:#116e67" href="'+origin+'/#activate='+code+'">Set my administrator password →</a></body>',{mode:0o600})
 console.log('Private Admin-setup.html created for 24 hours.')
}else console.log('Admin already activated. No change.')
