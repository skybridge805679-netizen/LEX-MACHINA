'use strict';
// 봉인 창 — 던전 문·봉인된 둥지를 조사하면 뜨는 화면(학습-장치-설계 ③). 각인대와 같은 기계 제도 도면 양식.
//  Seal.show({kind:'gate'|'nest', title, lore, keys:[{t, ok, prog:[지금,목표]?}], say}) → 닫으면 끝
//  Seal.unlock({title, keys}) → 빗장이 차례로 빠지고 철문이 갈라지는 연출
//  생김새: 문 = 철문 정면도(빗장 단면·부품 번호 풍선) · 둥지 = 격리 탱크 단면도(모르는 종족은 숨은선으로만)
const Seal=(()=>{
const EN={gate:'SEALED GATE',nest:'QUARANTINE'};
const defs=`<defs><pattern id="sgH" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="7"/></pattern>
 <marker id="sgA" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,1.5 L10,5 L0,8.5z"/></marker></defs>`;
const H=(x,y,w,h)=>`<rect class="o" x="${x}" y="${y}" width="${w}" height="${h}"/><rect class="h" x="${x}" y="${y}" width="${w}" height="${h}"/>`;
// 철문 정면도: 문틀 단면(해칭) + 문짝 두 장 + 빗장(열쇠마다) + 풍선 번호 + 폭 치수
function door(keys){const n=keys.length,top=70,bot=500,gap=(bot-top)/(n+1);
 const bolts=keys.map((k,i)=>{const y=top+gap*(i+1);return `<g class="sg-bolt${k.ok?' ok':''}" style="--d:${i*.35}s"><g class="bar">${H(70,y-9,260,18)}</g>
  <rect class="o br" x="96" y="${y-15}" width="22" height="30"/><rect class="o br" x="282" y="${y-15}" width="22" height="30"/>
  <rect class="lamp" x="40" y="${y-6}" width="12" height="12"/><polyline class="ld" points="330,${y} 362,${y-18} 372,${y-18}"/><circle class="bal" cx="384" cy="${y-18}" r="12"/><text class="bn" x="384" y="${y-14}">${i+1}</text></g>`;}).join('');
 return `<svg class="sg-svg" viewBox="0 0 420 580">${defs}<rect class="sg-glow" x="70" y="40" width="260" height="490"/>
  ${H(30,20,340,20)}${H(30,20,40,530)}${H(330,20,40,530)}${H(30,530,340,24)}
  <g class="leaf l"><rect class="o fill" x="70" y="40" width="130" height="490"/><rect class="o" x="86" y="56" width="98" height="458"/><text class="kj" x="135" y="130">封</text></g>
  <g class="leaf r"><rect class="o fill" x="200" y="40" width="130" height="490"/><rect class="o" x="216" y="56" width="98" height="458"/><text class="kj" x="265" y="130">鎖</text></g>
  <line class="c" x1="200" y1="6" x2="200" y2="572"/>${bolts}
  <line class="ext" x1="30" y1="560" x2="30" y2="576"/><line class="ext" x1="370" y1="560" x2="370" y2="576"/><line class="dim" x1="32" y1="572" x2="368" y2="572" marker-start="url(#sgA)" marker-end="url(#sgA)"/><text class="dt" x="200" y="567">1200</text></svg>`;}
// 격리 탱크 단면도: 벽·뚜껑·바닥 해칭, 수위 기호(▽), 기포, 종족은 숨은선(모름) / 실선(앎)
function pod(keys){const known=keys.every(k=>k.ok);
 return `<svg class="sg-svg pod${known?' known':''}" viewBox="0 0 420 580">${defs}
  ${H(90,30,240,36)}${H(90,66,26,420)}${H(304,66,26,420)}${H(70,486,280,34)}
  <rect class="fluid" x="116" y="120" width="188" height="366"/><line class="o" x1="116" y1="120" x2="304" y2="120"/><path class="o" d="M200 106 l-8 -12 h16z"/><line class="o" x1="186" y1="90" x2="214" y2="90"/>
  ${[...Array(6)].map((_,i)=>`<circle class="bb" cx="${140+i*28}" cy="470" r="${3+i%3*2}" style="--d:${i*.7}s"/>`).join('')}
  <g class="sp"><path d="M150 380 C140 300 170 240 210 238 C255 236 285 300 272 380 C268 410 240 425 210 424 C180 423 154 410 150 380z"/><path class="ey" d="M188 300 h14 M222 300 h14"/></g>
  <line class="scan" x1="116" y1="200" x2="304" y2="200"/>
  <line class="c" x1="210" y1="14" x2="210" y2="540"/>
  <polyline class="ld" points="262,300 350,250 380,250"/><circle class="bal" cx="392" cy="250" r="12"/><text class="bn" x="392" y="254">${known?'1':'?'}</text>
  <text class="nt" x="396" y="280" text-anchor="middle">${known?'형상 확인':'형상 미확인'}</text><text class="nt" x="396" y="296" text-anchor="middle">${known?'(외형선)':'(숨은선)'}</text>
  <line class="ext" x1="90" y1="534" x2="90" y2="566"/><line class="ext" x1="330" y1="534" x2="330" y2="566"/><line class="dim" x1="92" y1="560" x2="328" y2="560" marker-start="url(#sgA)" marker-end="url(#sgA)"/><text class="dt" x="210" y="555">SECTION A–A</text></svg>`;}
function frame(o,mode){const done=o.keys.filter(k=>k.ok).length;
 return `<div class="sg dw${mode==='open'?' open':''}">${Engrave.sheetFrame()}<div class="sg-wrap">
  <div class="sg-visual">${o.kind==='nest'?pod(o.keys):door(o.keys)}</div>
  <div class="sg-info"><small>${EN[o.kind]||'SEAL'}<i>/</i>${done} OF ${o.keys.length} RELEASED</small><h2>${esc(o.title)}</h2>${o.lore?`<p class="sg-lore">${esc(o.lore)}</p>`:''}
   <table class="sg-locks"><tr><th>품번</th><th>해제 조건</th><th>상태</th></tr>${o.keys.map((k,i)=>`<tr class="${k.ok?'ok':''}" style="--d:${i*.35}s"><td><i>${o.kind==='nest'?'?':i+1}</i></td><td><b>${esc(k.t)}</b>${k.prog?`<u><span class="sg-tr"><s style="width:${Math.min(100,k.prog[0]/k.prog[1]*100)}%"></s></span><small>${k.prog[0]} / ${k.prog[1]}</small></u>`:''}</td><td><em>${k.ok?'해제':'잠김'}</em></td></tr>`).join('')}</table>
   ${o.say?`<div class="eg-say"><i>◈</i><b>ORPHEIA</b><span>${esc(o.say)}</span></div>`:''}
   ${mode==='open'?'':`<div class="sg-foot"><button class="dw-btn" data-x>물러난다 <kbd>Enter</kbd></button></div>`}</div></div></div>`;}
function show(o){return new Promise(ok=>{const box=RPG.layer(),prev=RPG.handler;SFX.play('hum');
 box.innerHTML=frame(o);const done=()=>{box.innerHTML='';RPG.handler=prev;ok();};
 box.querySelector('[data-x]').onclick=done;setTimeout(()=>box.querySelector('[data-x]')?.focus(),40);
 RPG.handler=e=>{if((RPG.isOk(e)||RPG.isCancel(e))&&!e.repeat){e.preventDefault();done();}};});}
function unlock(o){return new Promise(ok=>{const box=RPG.layer(),prev=RPG.handler;RPG.handler=()=>{};
 box.innerHTML=frame({...o,kind:o.kind||'gate'},'open');SFX.play('hum');
 const n=o.keys.length,bs=box.querySelectorAll('.sg-bolt'),rows=box.querySelectorAll('.sg-locks tr.ok');bs.forEach(b=>b.classList.remove('ok'));
 o.keys.forEach((_,i)=>setTimeout(()=>{bs[i]?.classList.add('ok');SFX.play('thud');},350*i+400));
 setTimeout(()=>{box.querySelector('.sg')?.classList.add('break');SFX.play('vb_finish');},350*n+700);
 setTimeout(()=>{box.innerHTML='';RPG.handler=prev;ok();},350*n+2200);});}
return {show,unlock};
})();
