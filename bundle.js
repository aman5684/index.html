// Shared by the storefront, WhatsApp cart and pickup server.
globalThis.doubleBundle=function(lines){
 let count=0,other=0,regular=0,saleSavings=0,saleTotal=0,saleDouble=0
 for(const {size,qty,price,originalPrice} of lines){
  if(originalPrice>price){
   saleSavings+=(originalPrice-price)*qty
   saleTotal+=price*qty
   other+=price*qty
   if(size==='Double'&&originalPrice===1500)saleDouble+=qty
  }else if(size==='Double'&&price===1500){count+=qty;regular+=qty*price}
  else other+=qty*price
 }
 const quote=count+saleDouble>=4
 const bundle=quote?null:[0,1500,2500,3500][count]
 return {saleSavings,promoBase:quote?0:other+bundle-saleTotal,count,other,quote,bundle,total:quote?null:other+bundle,saved:quote?0:Math.max(0,regular-bundle)}
}
