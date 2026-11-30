'use strict';
// 몬스터 그림 생성기 — 그림(NAI)이 생기기 전까지 전투 무대에 세울 몬스터를 SVG로 그린다.
//  같은 문항 키 → 언제나 같은 모습(키를 씨앗으로). 과목 = 계통(색·재질), 등급 = 덩치·장식, 개념 = 가슴의 룬.
//  그림이 생기면 MonsterArt.svg 대신 <img>를 돌려주도록 이 파일만 바꾼다.
const MonsterArt=(()=>{
// 과목 → 계통: 몸 색, 빛(코어·눈), 재질 이름
const KIN={
 '재료역학':{body:['#5d6f8a','#2e3a4f'],glow:'#7fd4ff',name:'강철 골렘'},
 '기계열역학':{body:['#c2562a','#5a1d0e'],glow:'#ffcf5a',name:'열기 정령'},
 '기계유체역학':{body:['#2a87b8','#0d3550'],glow:'#8ff3ff',name:'물결 슬라임'},
 '기계재료 및 유압기기':{body:['#7b5cc4','#2c1d55'],glow:'#e3b8ff',name:'결정 마수'},
 '기계제작법 및 기계동력학':{body:['#a8742e','#4a2f0e'],glow:'#ffd98a',name:'청동 기계수'},
 '기계설계':{body:['#8f9a3a','#3a4012'],glow:'#f2ff8a',name:'톱니 수호자'},
 '기초':{body:['#4fa37a','#174a33'],glow:'#b8ffd9',name:'숫자 도깨비'},
};
function rnd(seed){let h=2166136261;for(const c of String(seed))h=Math.imul(h^c.charCodeAt(0),16777619);return ()=>{h=Math.imul(h^(h>>>15),2246822507);h=Math.imul(h^(h>>>13),3266489909);h^=h>>>16;return (h>>>0)/4294967296;};}
function kin(subj){return KIN[subj]||KIN['기초'];}

// 몸통 모양 네 가지(무작위) × 등급 장식
// elem(data/elements.js의 속성 id)이 오면 그 속성 색으로 칠한다
function svg(key,{subj,elem,tier='mob',glyph='?',hurt=0}={}){
 const EL=elem&&window.ELEMENTS?.[elem],r=rnd(key),k=EL?{body:EL.body,glow:EL.glow,name:EL.foe}:kin(subj),id='m'+Math.floor(r()*1e9).toString(36);
 const shape=Math.floor(r()*4),big=tier==='boss',named=tier==='named';
 const w=big?1.0:named?.86:.72,cx=200,base=360;
 const eyeN=1+Math.floor(r()*3),horn=big||r()<.4,spikes=named||big;
 const lean=(r()-.5)*10;
 let body='';
 const W=150*w,H=190*w,top=base-H;
 if(shape===0)body=`<path d="M${cx-W} ${base} C${cx-W*1.1} ${top+H*.3} ${cx-W*.5} ${top} ${cx} ${top} S${cx+W*1.1} ${top+H*.3} ${cx+W} ${base} Z"/>`;            // 둥근 덩어리
 else if(shape===1)body=`<path d="M${cx-W*.9} ${base} L${cx-W} ${top+H*.35} L${cx-W*.45} ${top} L${cx+W*.45} ${top} L${cx+W} ${top+H*.35} L${cx+W*.9} ${base} Z"/>`; // 각진 골렘
 else if(shape===2)body=`<path d="M${cx-W*.7} ${base} Q${cx-W*1.2} ${top+H*.5} ${cx-W*.3} ${top+H*.15} Q${cx} ${top-H*.12} ${cx+W*.3} ${top+H*.15} Q${cx+W*1.2} ${top+H*.5} ${cx+W*.7} ${base} Z"/>`; // 불꽃·물방울
 else body=`<ellipse cx="${cx}" cy="${top+H*.55}" rx="${W}" ry="${H*.55}"/>`;                                                                               // 구체
 const eyeY=top+H*.38,eyes=[];
 for(let i=0;i<eyeN;i++){const ex=cx+(i-(eyeN-1)/2)*W*.42,er=(big?16:12)*(eyeN===1?1.5:1);eyes.push(`<g class="ma-eye"><ellipse cx="${ex}" cy="${eyeY}" rx="${er}" ry="${er*.8}" fill="#0b0d14"/><ellipse cx="${ex}" cy="${eyeY}" rx="${er*.55}" ry="${er*.5}" fill="${k.glow}" filter="url(#${id}g)"/><circle cx="${ex+er*.2}" cy="${eyeY-er*.2}" r="${er*.18}" fill="#fff"/></g>`);}
 const horns=horn?`<path d="M${cx-W*.55} ${top+H*.12} q${-W*.35} ${-H*.35} ${-W*.1} ${-H*.55} q${W*.02} ${H*.3} ${W*.35} ${H*.4}Z M${cx+W*.55} ${top+H*.12} q${W*.35} ${-H*.35} ${W*.1} ${-H*.55} q${-W*.02} ${H*.3} ${-W*.35} ${H*.4}Z" fill="url(#${id}b)" stroke="#000" stroke-opacity=".5" stroke-width="3"/>`:'';
 const sp=spikes?[...Array(5)].map((_,i)=>{const a=-Math.PI*.85+i*Math.PI*.7/4,x=cx+Math.cos(a)*W*.95,y=top+H*.6+Math.sin(a)*H*.62;return `<path d="M${x-10} ${y+6} L${x+Math.cos(a)*26} ${y+Math.sin(a)*26} L${x+10} ${y-4}Z" fill="${k.glow}" opacity=".85"/>`;}).join(''):'';
 const crown=big?`<path d="M${cx-40} ${top-6} l14 -36 l14 22 l12 -30 l12 30 l14 -22 l14 36 Z" fill="#f0c76a" stroke="#6b4a10" stroke-width="3"/>`:'';
 const mouth=`<path d="M${cx-W*.3} ${top+H*.62} Q${cx} ${top+H*(.72+r()*.08)} ${cx+W*.3} ${top+H*.62}" stroke="#0b0d14" stroke-width="${big?7:5}" fill="none" stroke-linecap="round"/>`;
 return `<svg class="ma ${tier}${hurt?' hurt':''}" viewBox="0 0 400 400" aria-hidden="true">
  <defs><radialGradient id="${id}b" cx=".35" cy=".3" r=".9"><stop offset="0" stop-color="${k.body[0]}"/><stop offset="1" stop-color="${k.body[1]}"/></radialGradient>
   <filter id="${id}g" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>
  <ellipse cx="${cx}" cy="${base+8}" rx="${W*1.05}" ry="16" fill="#000" opacity=".45"/>
  <g class="ma-body" transform="rotate(${lean} ${cx} ${base})">${sp}${horns}<g fill="url(#${id}b)" stroke="#000" stroke-opacity=".55" stroke-width="4">${body}</g>
   <g class="ma-core"><circle cx="${cx}" cy="${top+H*.82}" r="${big?30:22}" fill="#0b0d14" opacity=".75"/><circle cx="${cx}" cy="${top+H*.82}" r="${big?24:17}" fill="none" stroke="${k.glow}" stroke-width="3" filter="url(#${id}g)"/>
    <text x="${cx}" y="${top+H*.82+(big?9:7)}" text-anchor="middle" font-size="${big?26:20}" font-family="JetBrains Mono,monospace" font-weight="700" fill="${k.glow}" filter="url(#${id}g)">${String(glyph).replace(/[<&]/g,'')}</text></g>
   ${eyes.join('')}${mouth}${crown}</g></svg>`;
}
return {svg,kin,KIN};
})();
