'use strict';
// 율령 그림 조립기 — 차분(몸 찢어짐 단계 · 갑주 부위 · 핵 · 표정)을 겹쳐 쌓는다(data/named-art.js). 그림이 없으면 청사진 실루엣.
//  결전 화면(engine/duel.js)과 부위 전투(engine/battle.js의 duel 옵션)가 함께 쓴다.
//  html(id,{tear, live:[부위], broken:[부위], core:'locked'|'open'|'done', face}) → 그림 HTML(.la)
//  face(루트, 표정, ms) → 잠깐 표정 바꾸기(ms 뒤 평소 표정으로) · hot(id, 부위|'core') → [x%, y%]
const LawArt=(()=>{
const SLOTS=['head','shoulder','armL','armR','waist','legs'];
const FACES=['normal','smug','angry','hurt','shy','calm'];
const FALLBACK={smug:['normal'],angry:['smug','normal'],hurt:['angry','shy','normal'],shy:['hurt','normal'],calm:['normal'],normal:['smug']};
const FACE_OF={t0:'smug',t1:'angry',t2:'shy',t3:'shy',calm:'calm'};
// 실루엣 좌표(viewBox 300×520)를 % 로
const HOT={head:[50,11],shoulder:[50,27],armL:[30,42],armR:[70,42],waist:[50,48.5],legs:[50,84],core:[50,36]};
const man=id=>(window.NAMED_ART||{})[id]||null;
const has=id=>!!(man(id)?.body||man(id)?.frames);
const fill=(pat,o)=>String(pat).replace(/\{(\w)\}/g,(_,k)=>o[k]??'');
const src=(id,f)=>`${man(id)?.dir??`assets/named/${id}/`}${f}`;
function pickFace(m,f){const fs=m.faces||[];if(!fs.length)return null;if(fs.includes(f))return f;for(const x of FALLBACK[f]||[])if(fs.includes(x))return x;return fs[0];}
function faceOf(id,tear,calm){const m=man(id)||{},t={...FACE_OF,...(m.faceOf||{})};return calm?t.calm:t['t'+(tear|0)];}
function hot(id,slot){return (man(id)?.hot||{})[slot]||HOT[slot]||[50,50];}
function ratio(id){const m=man(id);return m?.size?`${m.size[0]}/${m.size[1]}`:'300/520';}
// 통짜 차분(frames): 표정 × 단계마다 한 장 — 그 단계에 없는 표정은 가까운 표정, 그래도 없으면 아래 단계
function frameSrc(id,f,tear){const m=man(id);for(let t=tear;t>=0;t--){const fr=m.frames?.[t];if(!fr)continue;const k=fr[f]?f:(FALLBACK[f]||[]).find(x=>fr[x])||Object.keys(fr)[0];if(k)return src(id,fr[k]);}return null;}
function faceSrc(id,f,tear){const m=man(id);if(!m?.face)return null;const k=pickFace(m,f);return k?src(id,fill(m.face,{f:k,t:tear})):null;}

function reticleSvg(id,live,broken,core){
 const mark=s=>{const [x,y]=hot(id,s),st=broken.has(s)?'broken':live.has(s)?'live':'';if(!st)return '';
  return `<g class="la-pl la-ret ${st}" data-slot="${s}" transform="translate(${(x*3).toFixed(1)},${(y*5.2).toFixed(1)})"><path d="M0 -18 L18 0 L0 18 L-18 0Z"/><path class="crack" d="M-14 -14 L14 14 M14 -14 L-14 14"/></g>`;};
 const [cx,cy]=hot(id,'core');
 return `<svg class="la-svg la-ov" viewBox="0 0 300 520" aria-hidden="true">${SLOTS.map(mark).join('')}<g class="la-core ${core}" transform="translate(${(cx*3-150).toFixed(1)},${(cy*5.2-188).toFixed(1)})"><path d="M150 166 L166 188 L150 210 L134 188Z"/><circle cx="150" cy="188" r="26"/></g></svg>`;
}
function html(id,o={}){const tear=o.tear|0,live=new Set(o.live||[]),broken=new Set(o.broken||[]),core=o.core||'locked',face=o.face||faceOf(id,tear,o.calm),m=man(id);
 const attrs=`class="la${o.cls?' '+o.cls:''}" data-id="${esc(id)}" data-tear="${tear}" data-face="${face}" data-base="${face}" style="aspect-ratio:${ratio(id)}"`;
 if(has(id)){const L=[];
  L.push(m.frames?`<img class="la-body la-frame" src="${esc(frameSrc(id,face,tear)||'')}" alt="">`:`<img class="la-body" src="${esc(src(id,fill(m.body,{t:tear})))}" alt="">`);
  if(m.armorBroken)for(const s of broken)L.push(`<img class="la-armor x" data-slot="${s}" src="${esc(src(id,fill(m.armorBroken,{s})))}" alt="">`);
  if(m.armor)for(const s of live)L.push(`<img class="la-armor" data-slot="${s}" src="${esc(src(id,fill(m.armor,{s})))}" alt="">`);
  if(m.core)L.push(`<img class="la-core" src="${esc(src(id,fill(m.core,{c:core})))}" alt="">`);
  const fsrc=faceSrc(id,face,tear);if(fsrc)L.push(`<img class="la-face" src="${esc(fsrc)}" alt="">`);
  if(!m.armor&&!o.calm)L.push(reticleSvg(id,live,broken,core));
  return `<div ${attrs}>${L.join('')}</div>`;}
 return `<div ${attrs}>${silhouette(live,broken,core)}</div>`;}

// 표정 바꾸기: 그림이면 얼굴 층을 갈아 끼우고, 실루엣이면 data-face로 눈·입 모양을 바꾼다
function face(root,f,ms){const el=root?.classList?.contains('la')?root:root?.querySelector?.('.la');if(!el)return;
 const set=x=>{el.dataset.face=x;const img=el.querySelector('.la-face'),s=faceSrc(el.dataset.id,x,+el.dataset.tear);if(img&&s)img.src=s;
  const fr=el.querySelector('.la-frame'),fs=fr&&frameSrc(el.dataset.id,x,+el.dataset.tear);if(fs)fr.src=fs;};
 set(f);clearTimeout(el._ft);if(ms)el._ft=setTimeout(()=>set(el.dataset.base),ms);}

// 청사진 실루엣 — 갑주 판은 부위마다, 깨지면 떨어져 나간다. 찢어짐 단계는 .la[data-tear]로 옷의 찢김 선이 드러난다
function silhouette(live,broken,core){
 const plate=(s,d)=>live.has(s)||broken.has(s)?`<g class="la-pl ${broken.has(s)?'broken':'live'}" data-slot="${s}"><path d="${d}"/><path class="crack" d="${d}"/></g>`:'';
 return `<svg class="la-svg" viewBox="0 0 300 520" aria-hidden="true">
  <path class="la-hair" d="M150 34 C96 34 92 92 98 150 C102 220 84 300 70 340 C110 330 128 300 132 250 L168 250 C172 300 190 330 230 340 C216 300 198 220 202 150 C208 92 204 34 150 34Z"/>
  <path class="la-skin" d="M136 112 L164 112 L166 128 C188 132 196 138 198 150 L226 300 L212 304 L186 186 L178 250 C200 300 214 340 220 372 L178 372 L172 504 L156 504 L152 380 L148 380 L144 504 L128 504 L122 372 L80 372 C86 340 100 300 122 250 L114 186 L88 304 L74 300 L102 150 C104 138 112 132 134 128Z"/>
  <circle class="la-skin" cx="150" cy="84" r="32"/>
  <g class="la-eyes"><path class="f-normal f-calm" d="M134 82 h10 M156 82 h10"/><path class="f-smug" d="M133 84 q6 -5 12 0 M155 84 q6 -5 12 0"/><path class="f-angry" d="M133 78 l12 5 M167 78 l-12 5"/><path class="f-hurt" d="M134 79 l10 6 M134 85 l10 -6 M156 79 l10 6 M156 85 l10 -6"/><path class="f-shy" d="M133 82 q6 4 12 0 M155 82 q6 4 12 0 M128 92 l6 -3 M166 92 l6 -3"/></g>
  <g class="la-mouth"><path class="f-normal" d="M144 100 h12"/><path class="f-smug" d="M142 98 q9 6 16 -2"/><path class="f-angry" d="M143 102 q7 -5 14 0"/><path class="f-hurt" d="M145 99 q5 6 10 0 z"/><path class="f-shy" d="M145 100 q5 3 10 0"/><path class="f-calm" d="M143 99 q7 5 14 0"/></g>
  <path class="la-rip r1" d="M90 360 l10 -14 l6 16 l9 -12 M196 352 l8 14 l7 -12"/><path class="la-rip r2" d="M104 168 l-6 12 l10 2 l-4 12 M196 168 l6 12 l-10 2 l4 12"/><path class="la-rip r3" d="M128 232 l10 10 l8 -8 l10 10 l10 -8"/>
  ${plate('head','M114 74 C114 42 186 42 186 74 L178 70 C170 56 130 56 122 70Z M118 70 L104 52 L126 60Z M182 70 L196 52 L174 60Z')}
  ${plate('shoulder','M104 132 L136 126 L132 146 L100 154Z M196 132 L164 126 L168 146 L200 154Z')}
  ${plate('armL','M100 170 L116 176 L96 268 L80 262Z')}
  ${plate('armR','M200 170 L184 176 L204 268 L220 262Z')}
  ${plate('waist','M118 236 L182 236 L190 268 L110 268Z')}
  ${plate('legs','M124 400 L148 400 L146 470 L128 470Z M152 400 L176 400 L172 470 L154 470Z')}
  <g class="la-core ${core}"><path d="M150 166 L166 188 L150 210 L134 188Z"/><circle cx="150" cy="188" r="26"/></g></svg>`;}
function cg(id,kind,t){const p=man(id)?.cg?.[kind];return p?src(id,fill(p,{t})):null;}
function name(id){return man(id)?.name||null;}
function line(id,t){const ls=man(id)?.lines;return ls?ls[Math.max(0,Math.min(ls.length-1,(t||1)-1))]:null;}
return {html,face,hot,has,cg,name,line,faceOf,ratio,SLOTS,FACES};
})();
