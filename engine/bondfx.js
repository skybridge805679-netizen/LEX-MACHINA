'use strict';
// 커뮤 연출 — 랭크업 · 각성(진명 해방) · 법칙 융합 (재미-설계 3-4·5-2, 파티-설계 코옵)
//  · BondFX.rankUp(율령 id, 랭크, {note})  : 아르카나 카드가 뒤집히며 랭크 눈금이 차오른다 → Promise(누르면 닫힘)
//  · BondFX.awaken(율령 id, {name})        : 빛기둥 + 진명 원진 + 파편 — 랭크 5 각성
//  · BondFX.fusion(율령 a, 율령 b, {name}) : 두 카드가 양쪽에서 모여 융합 원진으로 겹친다
//  그림: assets/ui-arcana/arc_<속성>.webp(8속성 카드) · arc_back.webp · fx_*.webp(검은 바탕 흰 빛 — 속성 색으로 물들여 더하기 합성)
//  그림이 없으면 CSS 카드로 대신한다. 율령 이름·속성 글자·랭크는 그림 위에 글자로 얹는다(그림에는 글자를 넣지 않았다).
const BondFX=(()=>{
const A='assets/ui-arcana/';
const def=id=>(typeof Party!=='undefined'&&Party.def(id))||{name:id,elem:'rul'};
const el=e=>(window.ELEMENTS||{})[e]||{hanja:'?',color:'#bff4ff',glow:'#4fd8ff',fantasy:''};
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
// 검은 바탕 흰 빛 그림 → 밝기를 투명도로, 색은 속성 빛깔로(한 번 만들면 담아 둔다)
const tintCache={};
function tinted(name,color){const k=name+color;if(tintCache[k])return tintCache[k];
 return tintCache[k]=new Promise(ok=>{const im=new Image();im.onload=()=>{try{const c=document.createElement('canvas');c.width=im.width;c.height=im.height;const x=c.getContext('2d');x.drawImage(im,0,0);
   const d=x.getImageData(0,0,c.width,c.height),p=d.data,h=color.replace('#',''),r=parseInt(h.slice(0,2),16),g=parseInt(h.slice(2,4),16),b=parseInt(h.slice(4,6),16);
   for(let i=0;i<p.length;i+=4){const l=Math.max(p[i],p[i+1],p[i+2])/255,w=Math.pow(l,1.6);p[i]=r+(255-r)*w*.8;p[i+1]=g+(255-g)*w*.8;p[i+2]=b+(255-b)*w*.8;p[i+3]=Math.min(255,l*300);}
   x.putImageData(d,0,0);ok(c.toDataURL());}catch(e){ok(A+name+'.webp');}};im.onerror=()=>ok(null);im.src=A+name+'.webp';});}
// 카드마다 이름패 높이(위에서부터 비율) — 그림을 바꾸면 여기만
const PLATE={rul:.871,steel:.851,fire:.883,water:.884,wind:.88,thunder:.907,crystal:.878,forge:.906};
function card(id,cls=''){const d=def(id),E=el(d.elem);
 return `<div class="bf-card ${cls}" style="--c:${E.color};--g:${E.glow}"><div class="bf-flip"><div class="bf-face bf-back"><img src="${A}arc_back.webp" alt="" onerror="this.remove()"></div>
  <div class="bf-face bf-front"><img src="${A}arc_${esc(d.elem)}.webp" alt="" onerror="this.remove()"><span class="bf-plate" style="top:${(PLATE[d.elem]||.88)*100}%">${esc(d.name)}</span></div></div></div>`;}
// 덮개 하나를 띄우고, 누르면(Enter·클릭) 연출을 끝까지 넘긴 뒤 한 번 더 누르면 닫는다
function stage(html,cls,ms,E){return new Promise(ok=>{const box=document.createElement('div');box.className='bf '+cls;if(E){box.style.setProperty('--c',E.color);box.style.setProperty('--g',E.glow);}box.innerHTML=html;document.body.appendChild(box);
 const prev=typeof RPG!=='undefined'?RPG.handler:null;let ready=false;const t=setTimeout(()=>{ready=true;box.classList.add('done');},ms);
 const step=()=>{if(!ready){ready=true;clearTimeout(t);box.classList.add('done','skip');return;}box.classList.add('out');setTimeout(()=>{box.remove();if(typeof RPG!=='undefined')RPG.handler=prev;ok();},280);};
 requestAnimationFrame(()=>box.classList.add('in'));box.onclick=step;
 if(typeof RPG!=='undefined')RPG.handler=e=>{e.preventDefault();if(!e.repeat&&(RPG.isOk(e)||RPG.isCancel(e)))step();};});}
const fxImg=async(name,color,cls)=>{const src=await tinted(name,color);return src?`<img class="bf-fx ${cls}" src="${src}" alt="">`:'';};
function pips(rank,max=5){return `<div class="bf-pips">${Array.from({length:max},(_,i)=>`<i class="${i<rank-1?'on':i===rank-1?'new':''}"></i>`).join('')}</div>`;}

async function rankUp(id,rank,o={}){const d=def(id),E=el(d.elem);if(typeof SFX!=='undefined')SFX.play('card');
 const burst=await fxImg('fx_rankup_burst',E.glow,'burst');
 setTimeout(()=>{if(typeof SFX!=='undefined')SFX.play('clear');},900);
 return stage(`<div class="bf-dim"></div>${burst}<div class="bf-row">${card(id,'flipin')}<div class="bf-info">
  <small class="bf-kicker">COMMU RANK UP</small><h2><i class="bf-seal">${esc(E.hanja)}</i>${esc(d.name)}</h2><p class="bf-title">${esc(d.title||E.fantasy)}</p>
  <div class="bf-rank"><span>RANK</span><b>${rank}</b></div>${pips(rank)}
  ${o.note?`<p class="bf-note">${esc(o.note)}</p>`:''}<p class="bf-next">▶ 계속</p></div></div>`,'bf-rankup',2400,E);}

async function awaken(id,o={}){const d=def(id),E=el(d.elem);if(typeof SFX!=='undefined')SFX.play('vb_purify');
 const [pillar,circle,shards]=await Promise.all([fxImg('fx_awaken_pillar',E.glow,'pillar'),fxImg('fx_truename_circle',E.glow,'circle'),fxImg('fx_shards',E.color,'shards')]);
 return stage(`<div class="bf-dim"></div>${circle}${pillar}${shards}<div class="bf-center">${card(id,'front glow')}
  <div class="bf-cap"><small class="bf-kicker">AWAKENING · 진명 해방</small><h2>${esc(o.name||d.name)}</h2><p class="bf-title">${esc(E.hanja)} · ${esc(E.fantasy)}의 율령이 진짜 이름을 되찾았다</p><p class="bf-next">▶ 계속</p></div></div>`,'bf-awaken',3000,E);}

async function fusion(a,b,o={}){const A1=el(def(a).elem),B1=el(def(b).elem);if(typeof SFX!=='undefined')SFX.play('vb_combo');
 const [ca,cb]=await Promise.all([fxImg('fx_fusion',A1.glow,'fusion l'),fxImg('fx_fusion',B1.glow,'fusion r')]);
 return stage(`<div class="bf-dim"></div>${ca}${cb}<div class="bf-pair">${card(a,'front from-l')}${card(b,'front from-r')}</div>
  <div class="bf-cap low"><small class="bf-kicker">LAW FUSION · 법칙 융합</small><h2>${esc(o.name||`${A1.hanja} × ${B1.hanja}`)}</h2><p class="bf-title">${esc(def(a).name)} × ${esc(def(b).name)}</p><p class="bf-next">▶ 계속</p></div>`,'bf-fusion',2600,A1);}

// 어울리기 응답 음표 연출(P-2a): 선택한 대답에 맞춰 ♪ ~ ♪♪♪ 음표가 솟아오르고 호감도 상승 배지가 뜬다
function notes(id,pts=2,extra=''){const d=def(id),E=el(d.elem),n=Math.max(1,Math.min(3,pts|0));
 if(typeof SFX!=='undefined')SFX.play(n>=3?'vb_combo':n===2?'clear':'stamp');
 document.querySelectorAll('.bf-notes').forEach(x=>x.remove());
 const box=document.createElement('div');box.className=`bf-notes n${n}`;box.style.setProperty('--c',E.color);box.style.setProperty('--g',E.glow);
 const syms=Array.from({length:n},(_,i)=>`<i style="--i:${i}">♪</i>`).join('');
 const feel=n>=3?'마음이 크게 통했다!':n===2?'분위기가 무르익었다♪':'조금 가까워졌다';
 box.innerHTML=`<div class="bf-notes-float">${syms}</div><div class="bf-notes-tag"><span class="bf-notes-sym">${'♪'.repeat(n)}</span><div><small>BOND +${pts}${extra?' · '+esc(extra):''}</small><b>${esc(d.name)} — ${feel}</b></div></div>`;
 document.body.appendChild(box);
 setTimeout(()=>{box.classList.add('out');setTimeout(()=>box.remove(),320);},1450);}

return {rankUp,awaken,fusion,notes};
})();
