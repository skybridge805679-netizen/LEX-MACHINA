'use strict';
// 현장 관찰(작업 계획 4-4) — 폰 카메라 뷰파인더로 비추고(분석) → 찍은 도식 + 짧은 장면 → 「현상 기록」. 데이터는 data/observe.js.
//  맵 이벤트 {kind:'observe', concept} · 명령 ['observe', 개념] · 기록 records.observe[개념] = {at} · 조건 글 'seen:개념'.
const Observe=(()=>{
let O=null;
const defs=`<defs><pattern id="lbH" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="7"/></pattern>
 <marker id="obA" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto"><path d="M0,1 L10,5 L0,9z" class="ma"/></marker>
 <marker id="obAb" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto"><path d="M0,1 L10,5 L0,9z" class="mb"/></marker></defs>`;
function open(concept){return new Promise(ok=>{const d=(window.OBSERVES||{})[concept];if(!d){toast('관찰할 거리가 아직 없어요');return ok('none');}
 const box=RPG.layer(),prev=RPG.handler;O={concept,d,box,prev,ok,i:0,stage:'scan'};RPG.handler=keys;SFX.play('phone');scan();});}
// ① 카메라 뷰파인더: 초점 사각형이 좁혀 들어가며 분석
function scan(){const {d,box}=O;
 box.innerHTML=`<div class="ob-cam"><div class="ob-grid"></div><i class="ob-c tl"></i><i class="ob-c tr"></i><i class="ob-c bl"></i><i class="ob-c br"></i>
  <div class="ob-top"><span class="ob-rec">● REC</span><span>ORPHEIA CAM</span><span class="ob-bat">▮▮▮▯</span></div>
  <div class="ob-focus"><span>${esc(d.spot)}</span></div><div class="ob-line"></div>
  <div class="ob-bot"><span>분석 중</span><b class="ob-dots"><i></i><i></i><i></i></b><span>ISO 400 · 1/60 · f2.0</span></div></div>`;
 SFX.play('transmit');setTimeout(()=>{if(O&&O.stage==='scan'){SFX.play('flash');shot();}},1700);}
// ② 찍은 도식 + 장면(한 줄씩)
function shot(){O.stage='rec';draw();}
function draw(){const {d,i,box}=O,C=(window.CONCEPTS||[]).find(x=>x.id===O.concept),L=d.lines.slice(0,i+1),end=i>=d.lines.length-1;
 const t=new Date();box.innerHTML=`<div class="ob dw">${Engrave.sheetFrame()}<div class="ob-flash"></div>
  <header class="eg-top"><div class="eg-ttl"><small>FIELD NOTE<i>/</i>현상 기록<i>/</i>${esc(C?.name||O.concept)}</small><h2>${esc(d.title)}</h2></div><div></div>
   <div class="eg-tools"><button class="dw-btn" data-x>닫기 <kbd>Esc</kbd></button></div></header>
  <main class="ob-main"><figure class="ob-photo"><div class="ob-pic"><svg viewBox="0 0 400 260" class="lb-svg">${defs}${d.fig}</svg></div>
    <figcaption><span>${esc(d.cap||'')}</span><em>${t.toLocaleDateString('ko-KR')} · ORPHEIA CAM</em></figcaption></figure>
   <section class="ob-talk">${L.map(([w,s],k)=>`<div class="ob-l${w==='오르페이아'?' orp':''}${k===L.length-1?' new':''}"><b>${esc(w)}</b><p>${esc(s)}</p></div>`).join('')}
    <div class="ob-act">${end?`<button class="dw-go" data-end>현상 기록에 남기기 <kbd>Enter</kbd></button>`:`<button class="dw-btn" data-next>다음 <kbd>Enter</kbd></button>`}</div></section></main></div>`;
 box.querySelector('[data-x]').onclick=()=>close('quit');box.querySelector('[data-next]')?.addEventListener('click',next);box.querySelector('[data-end]')?.addEventListener('click',()=>close('done'));}
function next(){if(!O||O.stage!=='rec')return;if(O.i<O.d.lines.length-1){O.i++;SFX.play('select');draw();}else close('done');}
function close(r){if(!O)return;const {box,prev,ok,concept}=O;if(r==='done'){const R=records.observe||(records.observe={});R[concept]=R[concept]||{at:Date.now()};save();SFX.play('save');}
 box.innerHTML='';RPG.handler=prev;O=null;ok(r);}
function keys(e){if(!O)return;if(RPG.isCancel(e)){e.preventDefault();close('quit');return;}
 if(RPG.isOk(e)&&!e.repeat){e.preventDefault();if(O.stage==='scan'){O.stage='rec';SFX.play('flash');shot();}else next();}}
return {open,_o:()=>O};
})();
