(()=>{
const $=id=>document.getElementById(id),busy=false
const base=['www.cottonbazar.com.np','cottonbazar.com.np'].includes(location.hostname)?'https://cotton-bazar-orders.amanyadav45556.workers.dev':''
const sessionKey='cb-shopper',login=$('customerLogin')
let register=false,token=sessionStorage.getItem(sessionKey)||''
function gate(msg=''){
 token='';sessionStorage.removeItem(sessionKey)
 $('layout').hidden=$('identity').hidden=true
 $('access').hidden=false;$('authError').textContent=msg

}
function signed(user){
 $('access').hidden=true;$('layout').hidden=$('identity').hidden=false
 $('signedAs').textContent='Signed in as '+user.username

}
async function customer(path,data){
 const r=await fetch(base+'/api/customer/'+path,{method:data?'POST':'GET',redirect:'error',cache:'no-store',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:data?JSON.stringify(data):undefined})
 const result=await r.json()
 if(!r.ok)throw Error(result.error||'Unable to sign in.')
 return result
}
$('switchMode').onclick=()=>{
 register=!register
 $('accessTitle').textContent=register?'Create your account':'Sign in'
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

ready()
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
})()