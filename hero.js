
const photos = document.querySelectorAll('#products article img');
const feature = document.querySelector('#feature');
let current = 0;
function show(index) {
 current = (index + photos.length) % photos.length;
 feature.src = photos[current].src;
 feature.alt = photos[current].alt;
 document.querySelector('figcaption span').textContent = '0'+(current+1)+' / 03　'+photos[current].closest('article').querySelector('h3').textContent;
}
document.querySelectorAll('figcaption button').forEach((button,i)=>button.onclick=()=>show(current+(i?1:-1)));

