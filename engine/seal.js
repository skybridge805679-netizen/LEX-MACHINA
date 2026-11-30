'use strict';
// 봉인 창 — 던전 문·봉인된 둥지를 조사하면 뜨는 화면(학습-장치-설계 ③). 열쇠마다 자물쇠 룬 하나, 켜진 것은 금빛.
//  Seal.show({kind:'gate'|'nest', title, lore, keys:[{t, ok, prog:[지금,목표]?}], say}) → 닫으면 끝
//  Seal.unlock({title, keys}) → 빗장이 차례로 빠지고 철문이 갈라지는 연출
//  생김새: 문 = 금고형 철문과 빗장, 둥지 = 격리 캡슐(이름 모르는 종족의 그림자)
const Seal=(()=>{
const EN={gate:'SEALED GATE',nest:'SEALED NEST'};
// 던전 문 = 금고형 철문. 열쇠마다 굵은 빗장 하나 — 풀린 열쇠의 빗장은 빠져 있고 등이 초록. 풀림 연출: 남은 빗장이 차례로 빠지고 문짝이 갈라진다.
function door(keys){return `<div class="sg-door"><div class="sg-light"></div>
 <div class="sg-leaf l"><i class="rv"></i><div class="sg-name">封</div></div><div class="sg-leaf r"><i class="rv"></i><div class="sg-name">鎖</div></div>
 <div class="sg-bolts">${keys.map((k,i)=>`<div class="sg-bolt${k.ok?' ok':''}" style="--d:${i*.32}s"><i class="lamp"></i><span class="bar"></span><em>${String(i+1).padStart(2,'0')}</em></div>`).join('')}</div>
 <div class="sg-plaque">SEALED · 봉인 철문</div></div>`;}
// 봉인된 둥지 = 격리 캡슐. 이름을 모르는 종족은 그림자로만 보이고, 판독기는 「미확인」
function pod(keys){const known=keys.every(k=>k.ok);return `<div class="sg-pod${known?' known':''}"><div class="sg-cap t"><span>QUARANTINE · 격리</span></div>
 <div class="sg-glass"><div class="sg-liq"></div>${[...Array(7)].map((_,i)=>`<i class="bb" style="--x:${10+i*12}%;--d:${i*.6}s;--s:${4+i%3*3}px"></i>`).join('')}
  <div class="sg-sil"><i></i><i></i></div><div class="sg-scan"></div>
  <div class="sg-read"><span>SPECIES</span><b>${known?'판별됨':'？？？'}</b><span>술식</span><b>${known?'각인 완료':'미각인'}</b><span>사냥</span><b class="${known?'':'no'}">${known?'가능':'불가'}</b></div></div>
 <div class="sg-cap b"><i></i><i></i><i></i></div></div>`;}
function frame(o,mode){const done=o.keys.filter(k=>k.ok).length;
 return `<div class="sg${mode==='open'?' open':''}"><div class="sg-veil"></div><div class="sg-wrap">
  <div class="sg-visual">${o.kind==='nest'?pod(o.keys):door(o.keys)}</div>
  <div class="sg-info"><small>${EN[o.kind]||'SEAL'}<i>◆</i>${done} / ${o.keys.length} UNLOCKED</small><h2>${esc(o.title)}</h2>${o.lore?`<p class="sg-lore">${esc(o.lore)}</p>`:''}
   <ol class="sg-locks">${o.keys.map((k,i)=>`<li class="${k.ok?'ok':''}" style="--d:${i*.28}s"><i></i><span>LOCK ${String(i+1).padStart(2,'0')}</span><b>${esc(k.t)}</b><em>${k.ok?'해제':'봉인'}</em>${k.prog?`<u><span class="sg-tr"><s style="width:${Math.min(100,k.prog[0]/k.prog[1]*100)}%"></s></span><small>${k.prog[0]} / ${k.prog[1]}</small></u>`:''}</li>`).join('')}</ol>
   ${o.say?`<div class="sg-say"><i>◈</i><b>ORPHEIA</b><span>${esc(o.say)}</span></div>`:''}
   ${mode==='open'?'':`<div class="sg-foot"><button class="eg-btn ghost" data-x>물러난다 <kbd>Enter</kbd></button></div>`}</div></div></div>`;}
function show(o){return new Promise(ok=>{const box=RPG.layer(),prev=RPG.handler;SFX.play('hum');
 box.innerHTML=frame(o);const done=()=>{box.innerHTML='';RPG.handler=prev;ok();};
 box.querySelector('[data-x]').onclick=done;setTimeout(()=>box.querySelector('[data-x]')?.focus(),40);
 RPG.handler=e=>{if((RPG.isOk(e)||RPG.isCancel(e))&&!e.repeat){e.preventDefault();done();}};});}
function unlock(o){return new Promise(ok=>{const box=RPG.layer(),prev=RPG.handler;RPG.handler=()=>{};
 box.innerHTML=frame({...o,kind:o.kind||'gate'},'open');SFX.play('hum');
 const n=o.keys.length;box.querySelectorAll('.sg-bolt').forEach(b=>b.classList.remove('ok'));
 o.keys.forEach((_,i)=>setTimeout(()=>{box.querySelectorAll('.sg-bolt')[i]?.classList.add('ok','go');SFX.play('thud');},320*i+400));
 setTimeout(()=>{box.querySelector('.sg')?.classList.add('break');SFX.play('vb_finish');},320*n+700);
 setTimeout(()=>{box.innerHTML='';RPG.handler=prev;ok();},320*n+2100);});}
return {show,unlock};
})();
