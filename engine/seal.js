'use strict';
// 봉인 창 — 던전 문·봉인된 둥지를 조사하면 뜨는 화면(학습-장치-설계 ③). 열쇠마다 자물쇠 룬 하나, 켜진 것은 금빛.
//  Seal.show({kind:'gate'|'nest', title, lore, keys:[{t, ok, prog:[지금,목표]?}], say}) → 닫으면 끝
//  Seal.unlock({title, keys}) → 자물쇠가 차례로 켜지고 봉인진이 깨지는 연출
const Seal=(()=>{
const EN={gate:'SEALED GATE',nest:'SEALED NEST'};
function emblem(keys,mode){const n=Math.max(1,keys.length),R=150;
 const nodes=keys.map((k,i)=>{const a=(i/n*360-90)*Math.PI/180,x=200+Math.cos(a)*R,y=200+Math.sin(a)*R;
  return `<g class="sg-node${k.ok?' ok':''}" style="--d:${i*.28}s"><line x1="200" y1="200" x2="${x}" y2="${y}"/><rect x="${x-13}" y="${y-13}" width="26" height="26" transform="rotate(45 ${x} ${y})"/><text x="${x}" y="${y+5}">${String(i+1).padStart(2,'0')}</text></g>`;}).join('');
 const tk=[...Array(72)].map((_,i)=>{const a=i*5*Math.PI/180,r1=i%6?182:174;return `<line x1="${200+Math.cos(a)*r1}" y1="${200+Math.sin(a)*r1}" x2="${200+Math.cos(a)*190}" y2="${200+Math.sin(a)*190}"/>`;}).join('');
 const tri=o=>[0,1,2].map(i=>{const a=(i*120+o-90)*Math.PI/180;return `${200+Math.cos(a)*112},${200+Math.sin(a)*112}`;}).join(' ');
 return `<svg viewBox="0 0 400 400" class="sg-svg ${mode||''}"><g class="o1"><circle cx="200" cy="200" r="192"/><circle cx="200" cy="200" r="170"/>${tk}</g>
  <g class="o2"><circle cx="200" cy="200" r="120" stroke-dasharray="3 8"/><polygon points="${tri(0)}"/><polygon points="${tri(60)}"/></g>${nodes}
  <g class="core"><circle cx="200" cy="200" r="46"/><text x="200" y="216">${mode==='open'?'開':'封'}</text></g></svg>`;}
function frame(o,mode){const done=o.keys.filter(k=>k.ok).length;
 return `<div class="sg${mode==='open'?' open':''}"><div class="sg-veil"></div><div class="sg-wrap">
  <div class="sg-emblem">${emblem(o.keys,mode)}</div>
  <div class="sg-info"><small>${EN[o.kind]||'SEAL'}<i>◆</i>${done} / ${o.keys.length} UNLOCKED</small><h2>${esc(o.title)}</h2>${o.lore?`<p class="sg-lore">${esc(o.lore)}</p>`:''}
   <ol class="sg-locks">${o.keys.map((k,i)=>`<li class="${k.ok?'ok':''}" style="--d:${i*.28}s"><i></i><span>LOCK ${String(i+1).padStart(2,'0')}</span><b>${esc(k.t)}</b><em>${k.ok?'해제':'봉인'}</em>${k.prog?`<u><span class="sg-tr"><s style="width:${Math.min(100,k.prog[0]/k.prog[1]*100)}%"></s></span><small>${k.prog[0]} / ${k.prog[1]}</small></u>`:''}</li>`).join('')}</ol>
   ${o.say?`<div class="sg-say"><i>◈</i><b>ORPHEIA</b><span>${esc(o.say)}</span></div>`:''}
   ${mode==='open'?'':`<div class="sg-foot"><button class="eg-btn ghost" data-x>물러난다 <kbd>Enter</kbd></button></div>`}</div></div></div>`;}
function show(o){return new Promise(ok=>{const box=RPG.layer(),prev=RPG.handler;SFX.play('hum');
 box.innerHTML=frame(o);const done=()=>{box.innerHTML='';RPG.handler=prev;ok();};
 box.querySelector('[data-x]').onclick=done;setTimeout(()=>box.querySelector('[data-x]')?.focus(),40);
 RPG.handler=e=>{if((RPG.isOk(e)||RPG.isCancel(e))&&!e.repeat){e.preventDefault();done();}};});}
function unlock(o){return new Promise(ok=>{const box=RPG.layer(),prev=RPG.handler;RPG.handler=()=>{};
 box.innerHTML=frame({...o,kind:o.kind||'gate'},'open');SFX.play('vb_purify');
 const n=o.keys.length;o.keys.forEach((_,i)=>setTimeout(()=>SFX.play('stamp'),280*i+200));
 setTimeout(()=>{box.querySelector('.sg')?.classList.add('break');SFX.play('vb_break');},280*n+500);
 setTimeout(()=>{box.innerHTML='';RPG.handler=prev;ok();},280*n+1600);});}
return {show,unlock};
})();
