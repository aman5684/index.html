(()=>{
const get=id=>document.getElementById(id)
const panel=get('account'),entry=get('access'),dashboard=get('dashboard'),button=get('accountButton')
let user=null,action='login',resume=false,version=0
let code=location.hash.startsWith('#activate=')?location.hash.slice(10):null
if(code)history.replaceState(null,'',location.pathname)
async function api(path,data){
 const r=await fetch('/api/'+path,data?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}:{})
 const result=await r.json()
 if(!r.ok)throw Error(result.error||'Request failed.')
 return result
}
function signedIn(u){
 user=u
 get('accountLabel').textContent=u?(u.role==='admin'?'Admin':'My orders'):'Log in'
}
function clear(){
 version++
 get('records').replaceChildren()
 get('search').value=''
 get('accountMessage').textContent=''
 entry.reset()
}
function login(mode){
 action=mode
 clear()
 entry.hidden=false;dashboard.hidden=true
 get('identity').readOnly=mode==='activate'
 if(mode==='activate')get('identity').value='admin'
 const title=mode==='activate'?'Set admin password':mode==='register'?'Create account':'Log in'
 get('accountTitle').textContent=title
 get('submitAccount').textContent=title
 get('switch').hidden=mode==='activate'
 get('switch').textContent=mode==='login'?'New customer? Create account':'Already registered? Log in'
 get('password').autocomplete=mode==='login'?'current-password':'new-password'
 get('repeat').hidden=mode==='login'
 get('confirmPassword').required=mode!=='login'
}
function text(tag,value){
 const el=document.createElement(tag);el.textContent=value;return el
}
async function showOrders(){
 if(user?.role==='admin'){location.assign('/admin');return}
 clear()
 const id=version,admin=user.role==='admin'
 entry.hidden=true;dashboard.hidden=false
 get('accountTitle').textContent=admin?'All orders':'My orders'
 get('accountName').textContent='Signed in as '+user.username
 get('records').textContent='Loading orders…'
 try{
  const {orders}=await api(admin?'admin/orders':'orders')
  if(id!==version)return
  const draw=()=>{
   const list=get('records')
   const results=orders.filter(o=>JSON.stringify(o).toLowerCase().includes(get('search').value.trim().toLowerCase()))
   list.replaceChildren(text('p',orders.length?results.length+' of '+orders.length+' orders':'No website orders yet.'))
   for(const o of results){
    const card=document.createElement('details')
    const date=new Date(o.created.replace(' ','T')+'Z').toLocaleString('en-GB',{timeZone:'Asia/Kathmandu',dateStyle:'medium',timeStyle:'short'})
    const summary=text('summary',date+' · '+o.status+' · NPR '+o.total.toLocaleString('en-IN'))
    summary.append(text('small',o.customer+' · '+o.store))
    card.append(summary,text('p','Reference '+o.id),text('p',o.phone+' · Pickup at '+o.store))
    for(const l of o.lines)card.append(text('p',l.qty+' × '+l.name+' · '+l.size+' · '+l.cotton+' · NPR '+(l.price*l.qty).toLocaleString('en-IN')))
    list.append(card)
   }
  }
  get('search').oninput=draw
  draw()
 }catch(e){if(id===version){signedIn(null);login('login');get('accountMessage').textContent=e.message}}
}
async function open(forCheckout=false){
 resume=forCheckout
 if(location.protocol==='file:'){
  panel.showModal();entry.hidden=dashboard.hidden=true
  get('accountMessage').textContent='Open the store through its server to use accounts.'
  return
 }
 try{signedIn((await api('me')).user)}catch{signedIn(null)}
 if(resume&&user){get('checkout').showModal();return}
 if(user)showOrders()
 else login(code?'activate':'login')
 panel.showModal()
}
entry.onsubmit=async e=>{
 e.preventDefault()
 if(action!=='login'&&get('password').value!==get('confirmPassword').value){get('accountMessage').textContent='Passwords do not match.';return}
 get('submitAccount').disabled=get('switch').disabled=true
 try{
  const data={username:get('identity').value,password:get('password').value}
  if(action==='activate')data.code=code
  const result=await api(action,data)
  code=null
  signedIn(result.user)
  entry.reset()
  if(!panel.open)return
  if(resume){panel.close();get('checkout').showModal()}else showOrders()
 }catch(e){get('accountMessage').textContent=e.message}
 finally{get('submitAccount').disabled=get('switch').disabled=false}
}
get('signout').onclick=async()=>{
 try{await api('logout',{});signedIn(null);panel.close();location.reload()}
 catch{get('accountMessage').textContent='Unable to sign out. Please retry.'}
}
get('switch').onclick=()=>login(action==='register'?'login':'register')
get('refreshOrders').onclick=showOrders
get('closeAccount').onclick=()=>panel.close()
panel.onclose=()=>{clear();get('search').oninput=null;dashboard.hidden=true}
button.onclick=()=>open()
window.openAccount=open
if(code){login('activate');panel.showModal()}
else if(location.protocol!=='file:')api('me').then(r=>signedIn(r.user)).catch(()=>{})
})()
