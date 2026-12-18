import fs from 'node:fs'
import assert from 'node:assert/strict'
const read=f=>fs.readFileSync(f,'utf8'),write=(f,data)=>fs.writeFileSync(f,data)
const root='https://www.cottonbazar.com.np/',brand='Cotton Bazar Nepal',tel='+9779801148204'
const esc=t=>String(t).replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;')
const json=o=>'<script type="application/ld+json">'+JSON.stringify({'@context':'https://schema.org',...o}).replaceAll('<','\\u003c')+'</script>'
const org={'@type':'Organization','@id':root+'#business',name:brand,url:root,telephone:tel,logo:root+'Cotton%20bazar%20logo%20copy.png',sameAs:['https://www.facebook.com/cottonbazarnepal/','https://www.instagram.com/cottonbazarnepal/','https://www.tiktok.com/@cottonbazarnepal']}
const stores=[['Maharajgunj','Bansbari Road, Maharajgunj','Kathmandu'],['Kumaripati','Manbhawan, Kumaripati','Lalitpur'],['New Baneshwor','Shankhamul Oralo, New Baneshwor','Kathmandu']].map(([name,streetAddress,addressLocality],i)=>({'@type':'HomeGoodsStore','@id':root+'#branch-'+i,name:brand+' – '+name,parentOrganization:{'@id':org['@id']},telephone:tel,url:root+'#locations',address:{'@type':'PostalAddress',streetAddress,addressLocality,addressCountry:'NP'}}))
const cats=[
 ['double-cotton-bedsheets','Double cotton bedsheets','Double cotton bedsheets in Nepal','Compare Double cotton sheets (90 × 100 inches / 228.6 × 254 cm) at NPR 1,500. Choose a print and ask which Kathmandu or Lalitpur store has it.'],
 ['anokhi-cotton-bedsheets','Anokhi cotton bedsheets','Anokhi cotton bedsheets in Nepal','Choose a Queen sheet (90 × 108 inches / 228.6 × 274.32 cm) for NPR 2,500 or a King sheet (108 × 108 inches / 274.32 × 274.32 cm) for NPR 3,000. Both are the same length, with 18 extra inches (45.72 cm) of width on the King.'],
 ['kids-bedsheets','Kids Print','Kids’ bedsheets in Nepal','Browse Kids Prints (60 × 90 inches / 152.4 × 228.6 cm) at NPR 1,800 each. Compare the sheet size with your child’s mattress and allow room to tuck in the sides.'],
 ['velvet-bedsheet-sets','Velvet Sets','Velvet bedsheet sets in Nepal','Compare Queen sets at NPR 2,000 and King sets at NPR 2,300. Open a design to see its photos and compare the Queen (90 × 108 inches / 228.6 × 274.32 cm) and King (108 × 108 inches / 274.32 × 274.32 cm) sheets.']
].map(([slug,label,title,intro])=>({file:slug+'.html',label,title,intro,prints:[]}))
const products=JSON.parse(read('products.json')),groups=new Map()
for(const p of products){
 const id=p.sku.split('-')[0],cat=cats['DAKV'.indexOf(id[0])]
 if(!groups.has(id)){
 const name=p.name.replace(/^(Kids|Velvet) · /,'')
 const title=name+' '+({A:'cotton bedsheet',D:'double cotton bedsheet',K:'kids’ bedsheet',V:'velvet set'})[id[0]]
 const file=title.toLowerCase().replace(/[^a-z0-9]+/g,'-')+'.html'
 const item={id,name,title,file,cat,photos:[p.photo,...p.gallery||[],p.extra].filter(Boolean),variants:[]}
 groups.set(id,item);cat.prints.push(item)
 }
 groups.get(id).variants.push(p)
}
const files=['',...cats.map(c=>c.file),...[...groups.values()].map(g=>g.file)]
assert.equal(new Set(files).size,files.length)
const money=p=>'NPR '+p.price.toLocaleString('en-IN')
const priceText=g=>g.variants.map(p=>p.size+' '+money(p)).join(' · ')
const meta=(title,desc,file,img)=>`<title>${esc(title)} | ${brand}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${root+file}">
<meta property="og:type" content="website"><meta property="og:site_name" content="${brand}">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${root+file}"><meta property="og:image" content="${root+img}">
<meta name="twitter:card" content="summary_large_image">`
const links=cats.map(c=>`<a href="${c.file}">${c.label}</a>`).join('')
const homeTitle='Cotton bedsheets in Nepal',desc='Shop cotton bedsheets in Nepal from NPR 1,500. Compare double, Queen and King sizes, Kids Prints and velvet sets in Kathmandu and Lalitpur.'
const home=read('index.html').replace(/<title>[\s\S]*?(?=<meta name="theme-color")/,meta(homeTitle,desc,'','A03.jpg')+'\n'+json({'@graph':[org,...stores,{'@type':'WebSite',name:brand,url:root,publisher:{'@id':org['@id']}}]})+'\n')
.replace(/<!-- collection links -->[\s\S]*?<!-- end links -->/,'')
.replace('<section id="guide">',`<!-- collection links --><section class="cb-guide" style="background:#f6f4ed;text-align:center"><h2 class="sectionTitle">Cotton bedsheets in Nepal</h2><p style="max-width:670px;margin:0 auto 22px">Double cotton bedsheets start at NPR 1,500. Anokhi Queen and King sheets are 108 inches (274.32 cm) long. Compare prints and prices below or visit our stores in Kathmandu and Lalitpur.</p><div class="tabs">${links}</div><p lang="ne">काठमाडौं र ललितपुरमा सुती तन्ना किन्न हाम्रो पसलमा आउनुहोस्।</p></section><!-- end links --><section id="guide">`)
const pages=Object.fromEntries([...groups.values()].map(g=>[g.id,g.file]))
write('index.html',home.replace(/<script id="product-pages">.*?<\/script>/,'').replace('<script src="offers.js"',`<script id="product-pages">const productPages=${JSON.stringify(pages)};for(const p of window.cottonCatalogue)p.page=productPages[p.sku.split('-')[0]]</script><script src="offers.js"`))
for(const f of ['admin.html','preview.html','storefront.html'])if(!read(f).includes('noindex'))write(f,read(f).replace('<head>','<head><meta name="robots" content="noindex">'))
const deal="<div class=\"deal\"><div><strong>Double Bed · Mix &amp; match</strong><small>Any prints · 90 × 100 inches / 228.6 × 254 cm</small></div><div class=\"tiers\"><span>Buy 1<b>NPR 1,500</b></span><span>Buy 2<b>NPR 2,500</b></span><span>Buy 3<b>NPR 3,500</b></span></div><a href=\"https://wa.me/9779801148204?text=Please%20quote%20four%20or%20more%20Double%20Bed%20sheets\">4+ sheets? Ask on WhatsApp ↗</a></div>"
const header=read('index.html').match(/<div class="mast">[\s\S]*?<\/nav><\/div>/)[0]
 .replaceAll('href="#','href="/#').replace('<use href="/#pin"/>','<path d="M12 22Q4 14 4 9a8 8 0 1 1 16 0q0 5-8 13Z"/><circle cx="12" cy="9" r="3"/>')
 .replace(/<button id="(find|saved|basket)"(.*?)<\/button>/g,(_,id,content)=>'<a href="/#'+({find:'search',saved:'wishlist',basket:'bag'})[id]+'"'+content.replace(/<small.*?<\/small>/,'')+'</a>')
const footer=read('index.html').match(/<footer id="contact">[\s\S]*?<\/footer>/)[0]
function page(file,title,desc,img,schema,body){
 write(file,`<!doctype html><html lang="en-NP"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
${meta(title,desc,file,img)}
<link rel="icon" href="cotton-icon.svg"><link rel="stylesheet" href="collections.css"><link rel="stylesheet" href="boutique.css"><link rel="stylesheet" href="deals.css">${json(schema)}<link rel="stylesheet" href="explore.css?v=zoom22"></head>
<body class="subpage">${header}
<main>${body}</main>${footer}<script src="catalog.js?v=zoom22"></script><script src="bundle.js"></script><script src="cart.js?v=shop18"></script><script src="boutique.js?v=shop18"></script><script src="explore.js?v=zoom22"></script></body></html>`)
}
const cards=prints=>'<div class="cards">'+prints.map(g=>`<a href="${g.file}" data-print="${g.id}"><img loading="lazy" src="${g.photos[0]}" alt="${esc(g.title)}"><strong>${esc(g.name)}</strong><span>${priceText(g)}</span></a>`).join('')+'</div>'
for(const c of cats){
 page(c.file,c.title,c.intro,c.prints[0].photos[0],{'@type':'CollectionPage',name:c.title,url:root+c.file,mainEntity:{'@type':'ItemList',itemListElement:c.prints.map((g,i)=>({'@type':'ListItem',position:i+1,url:root+g.file,name:g.title}))}},`<a href="/">← All bedsheets</a><div class="intro"><small>${c.prints.length} designs</small><h1>${c.title}</h1><p>${c.intro}</p></div>${c===cats[0]?deal:""}<button id="facetToggle" aria-controls="facets" aria-expanded="false">Filters &amp; collections</button><div class="listing"><aside id="facets" aria-label="Filter collection"></aside><div><p hidden id="noPrints">No matching prints. Clear the filters to see all designs.</p>${cards(c.prints)}</div></div>`)
 for(const [i,g] of c.prints.entries()){
 const photos=g.photos.map(f=>root+f)
 const detail=g.variants.map(p=>[p.size,p.dimensions,money(p)].filter(Boolean).join(' · ')).join(' / ')
 const desc=g.variants[0].description+' '+detail
 const variants=g.variants.map(p=>({'@type':'Product',name:g.title+' – '+p.size,description:p.description,sku:p.sku,image:photos,size:[p.size,p.dimensions].filter(Boolean).join(' '),...(p.cotton?{material:p.cotton}:{}),offers:{'@type':'Offer',priceCurrency:'NPR',price:p.price,url:root+g.file,seller:{'@type':'Organization',name:brand,url:root}}}))
 const schema=variants.length===1?variants[0]:{'@type':'ProductGroup',name:g.title,productGroupID:g.id,image:photos,variesBy:['https://schema.org/size'],hasVariant:variants}
 const picks=[1,2,3,4].map(n=>c.prints[(i+n)%c.prints.length])
 page(g.file,g.title+' in Nepal',desc,g.photos[0],schema,`<a href="${c.file}">← ${c.label}</a><div class="detail"><div class="photos">${g.photos.map((f,j)=>`<a href="${f}"><img src="${f}" alt="${esc(g.title)}${j?', view '+(j+1):''}"></a>`).join('')}</div><article><small>${brand}</small><h1>${esc(g.title)}</h1>${c===cats[0]?deal:""}${g.variants.map(p=>`<div class="choice"><div><strong>${p.size} · ${money(p)}</strong>${p.dimensions||'Ask for measurements'}<br>${p.sku}</div><button class="cartAdd" data-cart="${p.sku}">Add to cart</button><a class="ask" href="https://wa.me/9779801148204?text=${encodeURIComponent('Hello Cotton Bazar Nepal, please confirm stock and measurements for '+p.name+' '+p.size+' ('+p.sku+'), '+money(p)+'. '+root+g.file)}">WhatsApp ↗</a></div>`).join('')}<p class="printIntro">${esc(g.variants[0].description)}</p><a href="/#guide">Size guide</a> &nbsp; <a href="/#locations">Kathmandu and Lalitpur stores</a></article></div><h2>More from ${c.label}</h2>${cards(picks)}`)
 }
}
write('robots.txt','User-agent: *\nAllow: /\n\nSitemap: '+root+'sitemap.xml\n')
write('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+files.map(f=>'<url><loc>'+root+f+'</loc></url>').join('\n')+'\n</urlset>\n')
console.log(files.length,'pages')

