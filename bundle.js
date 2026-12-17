// Shared by the storefront, WhatsApp cart and pickup server.
globalThis.doubleBundle=function(lines){
 let count=0,other=0,regular=0
 for(const {size,qty,price} of lines){
  if(size==='Double'&&price===1500){count+=qty;regular+=qty*price}
  else other+=qty*price
 }
 const quote=count>=4
 const bundle=quote?null:[0,1500,2500,3500][count]
 return {count,other,quote,bundle,total:quote?null:other+bundle,saved:quote?0:Math.max(0,regular-bundle)}
}
