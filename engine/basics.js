'use strict';
// 기초 다지기 문(학습-장치-설계 ④, 작업 계획 4-6) — 보스의 같은 장벽에서 두 번 막히면 전투 명령에 「⇄ 기초 다지기」가 뜬다.
//  ① 막힌 곳 고르기(그 장벽 개념의 선수 개념들 · 그 개념 자체) → ② 판서 → ③ 연습 한 문제(4단, 숫자가 바뀌는 틀) → 전투로 돌아감.
//  전투는 그대로(깬 장벽·HP 유지, 차례도 쓰지 않음). 연습은 두 번 빗나가면 풀이 단계를 펼쳐 준다 — 벌 없음.
//  기록 records.basics[개념] = 다녀온 횟수.
const Basics=(()=>{
let CUR=null;   // 지금 연습 문제(연기 시험용)
const CON=id=>(window.CONCEPTS||[]).find(c=>c.id===id);
const drillsOf=c=>(window.QS||[]).filter(q=>q.r==='연습'&&q.unit===c&&q.step===4&&q.calc&&!q.x).map(q=>`연습-${q.n}`);
function choices(concept){const c=CON(concept);return [...new Set([...(c?.pre||[]),concept])].filter(id=>CON(id));}
function open(concept){return new Promise(async ok=>{
 const id=await pick(concept);if(!id)return ok('quit');
 await Board.open(id);
 const ks=drillsOf(id);if(ks.length)await practice(ks[Math.floor(Math.random()*ks.length)]);
 const R=records.basics||(records.basics={});R[concept]=(R[concept]||0)+1;save();ok('done');});}
// ① 어디서 막혔나
function pick(concept){return new Promise(ok=>{const box=RPG.layer(),prev=RPG.handler,cs=choices(concept),me=CON(concept);let sel=0;
 const draw=()=>{box.innerHTML=`<div class="bs-veil"></div><div class="bs-win"><div class="dw-cap">기초 다지기 · 잠깐 물러나서</div><h3>어디서 막혔는지 골라요</h3>
  <p class="bs-sub">「${esc(me?.name||concept)}」 장벽은 아래 개념들 위에 서 있어요. 판서를 보고 한 문제 풀고 나면, 전투는 그 자리에서 이어져요.</p>
  <div class="bs-list">${cs.map((id,i)=>{const c=CON(id),S=(window.STAIRS||{})[id]||{},n=drillsOf(id).length;return `<button class="bs-it${i===sel?' on':''}" data-i="${i}"><b>${esc(c.name)}${id===concept?' <em>지금 개념</em>':''}</b><small>${esc(S.can||'')}</small><i>${n?'판서 + 연습 한 문제':'판서'}</i></button>`;}).join('')}</div>
  <div class="bs-act"><button class="dw-btn" data-x>그냥 싸운다 <kbd>Esc</kbd></button></div></div>`;
  box.querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>done(cs[+b.dataset.i]));box.querySelector('[data-x]').onclick=()=>done(null);};
 const done=v=>{box.innerHTML='';RPG.handler=prev;ok(v);};
 RPG.handler=e=>{e.preventDefault?.();if(e.key==='ArrowDown'||e.key==='s'){sel=(sel+1)%cs.length;draw();}else if(e.key==='ArrowUp'||e.key==='w'){sel=(sel+cs.length-1)%cs.length;draw();}else if(RPG.isOk(e)&&!e.repeat)done(cs[sel]);else if(RPG.isCancel(e))done(null);};
 draw();});}
// ③ 연습 한 문제: 값만 넣는다(단위는 문제에 맞춰 보여 줌)
function practice(k){return new Promise(ok=>{const box=RPG.layer(),prev=RPG.handler,q=QBY[k],ph=Judge.build(k,{vary:true})[0],ex=q.exp||{};let tries=0,shown=false,solved=false,last='';CUR=ph;
 const text=ph.vtext||q.q;
 const draw=(msg='')=>{box.innerHTML=`<div class="bs-veil"></div><div class="bs-win wide"><div class="dw-cap">기초 다지기 · 연습 한 문제</div><p class="bs-q">${esc(text)}</p>
  ${ex.key?`<p class="bs-key"><b>알고 풀기</b>${esc(ex.key)}</p>`:''}
  <div class="bs-in"><input id="bsIn" autocomplete="off" placeholder="값" value="${esc(last)}" ${solved?'disabled':''}><span>${esc(ph.unit||'')}</span><button class="dw-go" data-ok ${solved?'disabled':''}>확인 <kbd>Enter</kbd></button></div>
  ${msg?`<p class="bs-msg${solved?' ok':''}">${esc(msg)}</p>`:''}
  ${shown&&ex.steps?`<ol class="bs-steps">${ex.steps.map(s=>`<li><b>${esc(s[0])}</b> ${esc(s[1]||'')}</li>`).join('')}</ol><p class="bs-sub">숫자는 바뀌었지만 순서는 같아요.</p>`:''}
  <div class="bs-act">${solved||shown?`<button class="dw-go" data-back>전투로 돌아가기 <kbd>Enter</kbd></button>`:`<button class="dw-btn" data-back>건너뛰고 돌아가기</button>`}</div></div>`;
  const inp=$('#bsIn');if(inp&&!solved){inp.focus();inp.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();e.stopPropagation();check();}};}
  box.querySelector('[data-ok]')?.addEventListener('click',check);box.querySelector('[data-back]').onclick=done;};
 const check=()=>{last=$('#bsIn')?.value||'';const v=Judge.parseNum?Judge.parseNum($('#bsIn')?.value):parseFloat($('#bsIn')?.value);
  if(v==null||!isFinite(v))return draw('숫자로 넣어 주세요.');
  if(Math.abs(v-ph.val)<=Math.abs(ph.val)*.01+1e-9){solved=true;SFX.play('correct');return draw('맞았어요! 이 감각 그대로 장벽으로 돌아가요.');}
  tries++;SFX.play('wrong');if(tries>=2)shown=true;draw(tries>=2?'풀이 순서를 펼쳐 둘게요. 한 단계씩 따라가 봐요.':'다시 한 번요. 단위부터 맞춰 봐요.');};
 const done=()=>{box.innerHTML='';RPG.handler=prev;ok(solved);};
 RPG.handler=e=>{if(e.target?.closest?.('input'))return;if(RPG.isCancel(e)){e.preventDefault();done();}else if(RPG.isOk(e)&&(solved||shown)){e.preventDefault();done();}};
 draw();});}
return {open,choices,drillsOf,_cur:()=>CUR};
})();
