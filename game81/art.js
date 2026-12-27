// SVG artwork and shared wooden pieces. No font or image downloads.
const paths={
 back:'M15 5l-7 7 7 7',next:'M9 5l7 7-7 7',close:'M5 5l14 14M19 5L5 19',
 star:'M12 2l3.1 6.5 7.2 1-5.2 5 1.2 7.1L12 18.2 5.7 21.6l1.2-7.1-5.2-5 7.2-1Z',
 help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 4 2.83Q12 12 12 14M12 17h.01',
 sliders:'M3 7H6M10 7H21M3 17H14M18 17H21M10 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0M18 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
 shuffle:'M3 6h2c6 0 8 12 13 12h3l-3-3m3 3-3 3M3 18h2q2 0 5-4M14 9q2-3 4-3h3l-3-3m3 3-3 3',
 sound:'M3 9h4l5-4v14l-5-4H3ZM16 9q3 3 0 6M19 5q6 7 0 14',
 mute:'M3 9h4l5-4v14l-5-4H3ZM16 10l5 5m0-5-5 5',
 check:'M4 12l5 5 11-11',repeat:'M4 10a8 8 0 1 1 1 7M4 4v6h6',
 play:'M6 4v16l14-8Z', expand:'M3 9V3h6M15 3h6v6M3 15v6h6M15 21h6v-6'
};
function icon(k){return `<svg width="21" height="21" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.7" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[k]}"/></svg>`}
document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));
const defs=`<defs>
<linearGradient id="wood" x2=".6" y2="1"><stop stop-color="#ffedbc"/><stop offset=".56" stop-color="#f5ce88"/><stop offset="1" stop-color="#df9c4e"/></linearGradient>
<linearGradient id="side"><stop stop-color="#a85e22"/><stop offset=".76" stop-color="#824419"/><stop offset="1" stop-color="#bc7835"/></linearGradient>
<pattern id="grain" width="13" height="100" patternUnits="userSpaceOnUse"><path d="M1 0Q5 20 1 100M7 0Q5 76 7 100M10 0Q14 52 10 100" fill="none" stroke="#a45619" opacity=".14" stroke-width=".8"/></pattern>
<g id="koma"><path fill="url(#side)" d="M-44 40V46H44V40L33-32 0-45-33-32Z"/><path id="face" fill="url(#wood)" d="M-44 40H44L33-33 0-46-33-33Z" stroke="#86471c" stroke-width="1.2" stroke-linejoin="round"/><path fill="url(#grain)" d="M-44 40H44L33-33 0-46-33-33Z"/><path d="M-42 38L-32-32 0-44 32-32" stroke="#ffefc9" fill="none" stroke-width="2"/></g></defs>`;
function koma(t,x,y,scale=1,rot=0,red=false){
 return `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${scale})"><use href="#koma"/><text y="25" class="kanji" fill="${red?'#af2e1e':'#25190f'}">${t}</text></g>`;
}
function landscape(){
 let seed=1229;
 const rnd=()=>((seed=seed*16807%2147483647)/2147483647);
 function ridge(pts,ink,trees=false){
  let d='',forest='';
  for(let x=0;x<600;x+=2){
   const f=x/60,i=Math.floor(f),y=pts[i]+(pts[i+1]-pts[i])*(f-i)+Math.sin(x*.09)*3+Math.sin(x*.35)*1.4+rnd()*4;
   d+='L'+x+' '+y.toFixed(1);
   if(trees && rnd()<.52){
    const h=5+rnd()*26;
    forest+=`M${x} ${y-h}l-2 ${h*.44}h1l-3 ${h*.36}h2l-4 ${h*.31}h12l-4 -${h*.31}h2l-3 -${h*.36}h1Z`;
   }
  }
  return `<path fill="${ink}" d="M0 280${d}L600 280Z${forest}"/>`;
 }
 return `<svg viewBox="0 0 600 280" preserveAspectRatio="none">
 <defs><linearGradient id="mist" x2="0" y2="1"><stop stop-color="#faf6ea" stop-opacity="0"/><stop offset="1" stop-color="#f7f4eb"/></linearGradient>
 <radialGradient id="shade"><stop stop-color="#442408" stop-opacity=".52"/><stop offset="1" stop-color="#442408" stop-opacity="0"/></radialGradient></defs>
 <circle fill="#dc694a" cx="475" cy="88" r="61"/>
 <path fill="#f7f4eb" opacity=".72" d="M379 69l144-4-46 4 120 1-186 3zM490 104l90-3-30 4 50 2-147 2z"/>
 ${ridge([141,172,183,195,149,164,134,102,130,83,106],'#cbd1bd')}
 <rect y="113" width="600" height="78" fill="url(#mist)"/>
 ${ridge([119,146,200,189,180,141,167,138,158,146,120],'#96afa3')}
 <rect y="142" width="600" height="80" fill="url(#mist)"/>
 ${ridge([180,198,224,229,200,192,187,216,197,180,150],'#56786f',true)}
 <rect y="168" width="600" height="112" fill="url(#mist)"/>
 ${ridge([211,230,243,260,249,231,240,220,225,207,198],'#305851',true)}
 <rect y="197" width="600" height="83" fill="url(#mist)"/>
 <g stroke="#304942" fill="none" stroke-width="2"><path d="M314 83q9-1 13 5 4-10 14-11M348 59q8 1 10 5 4-8 13-8M360 88q6-1 10 4 1-5 8-7"/></g>
 <ellipse cx="441" cy="227" rx="143" ry="23" fill="url(#shade)"/>
 <g class="shadow">${koma('飛',488,161,1.24,14)}${koma('玉',396,167,1.53,-10)}</g></svg>`;
}
document.getElementById('art').innerHTML=landscape();

document.body.insertAdjacentHTML('afterbegin','<svg width="0" height="0" style="position:absolute" aria-hidden="true">'+defs+'</svg>');
