'use strict';
// 전투 결과(리설트) 화면 — 승리 리본(TransFX.victory)이 걷히면 화면이 사선으로 쓸리며 정산판이 들어온다(2026.12.04 주인님:
//  「매 전투 후 리설트 화면에도 연출이 있어야」 — 페르소나 시리즈의 결과 화면처럼, 구조·느낌만 참고).
//  Result.show(host, d) : host(#bxWork)에 정산판을 짓고 연출을 돌린다. d = battle.js victory()가 모은 값(아래 show 머리 참고)
//  Result.skip()        : 연출 중이면 끝 모습으로 넘기고 true(Enter·화면 누름), 다 끝났으면 false
//  흐름: 바탕 쓸기 → RESULT 글자·MVP 눈매 띠(cut_ally_<얼굴>) → 정산 줄이 차례로(숫자 세기) → 파티 EXP 막대(넘치면 LV UP 도장)
//        → 모험가 랭크 막대(오르면 TransFX.rankSeal) → 보상 전술 카드가 뒤집히며 깔림. 버튼·보상은 처음부터 DOM에 있다(연기 시험이 바로 누름).
//  연출 속도는 records.battleSpeed를 따른다. 그림이 없으면 글자만.
const Result=(()=>{
let R=null;   // {host, timers, done, finals}
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const spd=()=>(typeof records!=='undefined'&&records.battleSpeed)||1;
const T0=1.45;   // 승리 리본이 걷히는 때(초) — 그 뒤부터 정산판 연출
const later=(ms,f)=>{const id=setTimeout(()=>{if(R)f();},ms*spd());R.timers.push(id);};
const face=m=>m.face?`assets/cut_ally_${m.face}.webp`:'';
// 숫자 세기: 0 → 끝 값(ease-out)
function count(el,to,dur,fmt){const k=spd(),t0=performance.now(),D=dur*k;const step=now=>{if(!R||el.dataset.final)return;const t=Math.min(1,(now-t0)/D),v=Math.round(to*(1-Math.pow(1-t,3)));el.textContent=fmt(v);if(t<1)requestAnimationFrame(step);};requestAnimationFrame(step);}
const pct=(a,b)=>Math.max(0,Math.min(100,b?a/b*100:0));

// d = {title, noch, perfect, foes:[이름], turns, arena,
//      mvp:{name,title,face,elem}, exp, money, drops:[[이름,n]], members:[{id,name,face,elem,lv0,exp0,need0,lv,exp,need,gain,ko}],
//      rank:{name,rank0,pts0,pts,floor,next,nextName,gain,first,up}, stage:{n,name}|null, traps, events:[{t,msg}], forged,
//      reward:{html}|null, steps:[[제목,설명,식]]}
function show(host,d){
 skip(true);R={host,timers:[],done:false,d};
 const k=spd(),t0=d.immediate?.04:T0,el=d.mvp?.elem,vars=typeof Elements!=='undefined'?Elements.vars(el||'rul'):'';
 const tags=[d.perfect?'<b class="pf">PERFECT</b>':'',d.noch?'<b class="nc">NO-CHANT</b>':'',d.turns>1?`<b>기본 경로 ${d.turns}턴</b>`:''].join('');
 const mem=d.members.map((m,i)=>`<li class="${m.ko?'ko':''}" style="--j:${i}"><span class="rs-eye"${face(m)?` style="background-image:url(${face(m)})"`:''}></span><b>${esc(m.name)}</b>
   <em class="rs-lv">Lv <i data-lv="${i}">${m.lv0}</i></em><div class="rs-bar"><i data-bar="${i}" style="width:${pct(m.exp0,m.need0)}%"></i></div><small>+${m.gain}</small><strong class="rs-up" data-up="${i}">LV UP!</strong></li>`).join('');
 const rk=d.rank,rkW0=rk.up?0:pct(rk.pts0-rk.floor,(rk.next??rk.pts)-rk.floor),rkW=rk.next==null?100:pct(rk.pts-rk.floor,rk.next-rk.floor);
 let i=0;const row=(cls,body)=>`<div class="rs-row ${cls}" style="--i:${i++}"><div>${body}</div></div>`;
 host.innerHTML=`<div class="rs" style="${vars};--k:${k};--t0:${t0}s" tabindex="-1">
  <div class="rs-bg"><i class="v"></i><i class="slab"></i><i class="dots"></i><i class="ln a"></i><i class="ln b"></i></div>
  <h2 class="rs-title"><span>RESULT</span><div class="rs-tags">${tags}</div></h2>
  ${d.mvp?`<div class="rs-mvp">${face(d.mvp)?`<img class="rs-band" src="${face(d.mvp)}" alt="">`:''}<div class="rs-mvp-tag"><small>MVP</small><b>${esc(d.mvp.name)}</b><em>${esc(d.mvp.title||'')}</em></div></div>`:''}
  <div class="rs-board">
   ${row('rs-head',`<b>${d.foes.map(esc).join(' · ')}</b><span>처치</span>`)}
   ${row('rs-exp',`<label>EXP</label><b class="rs-num" data-n="exp">${d.arena?'—':'+0'}</b>${d.arena?'<small>훈련장 — 경험치 없음</small>':''}<ul class="rs-mem">${mem}</ul>`)}
   ${row('rs-money',`<label>은화</label><b class="rs-num" data-n="money">${d.arena?'—':'+0닢'}</b>${d.drops.length?`<span class="rs-drops">${d.drops.map(([n,c])=>`<i>${esc(n)} ×${c}</i>`).join('')}</span>`:''}`)}
   ${row('rs-rank',`<label>모험가 랭크</label><span class="rs-rk">${esc(rk.name)}</span><div class="rs-gauge"><i data-rk style="width:${rkW0}%"></i></div>
     <small>${d.arena?'훈련장 — 랭크 없음':rk.gain?`+${rk.gain}점${rk.first?' <em>첫 시도 ×1.5</em>':''}`:'이미 쓰러뜨린 개체'}${rk.next!=null?` · 다음 ${esc(rk.nextName)}까지 ${Math.max(0,rk.next-rk.pts)}점`:''}</small>${rk.up?`<strong class="rs-rkup">RANK UP ${esc(rk.rank0)} → ${esc(rk.name)}</strong>`:''}`)}
   ${row('rs-misc',`${d.stage?`<label>종족 숙련도</label><b class="bx-stage-badge s${d.stage.n}">${esc(d.stage.name)}</b>`:''}<label>받은 함정 기술</label><b class="${d.traps?'bad':''}">${d.traps}번</b>`)}
   ${d.events.length||d.forged?row('rs-ev',`<ul class="bx-ev">${d.forged?`<li class="skill">마도서에 새 합성 술식 「${esc(d.forged)}」 — 같은 사슬의 보스에서 패에 떠요.</li>`:''}${d.events.map(e=>`<li class="${esc(e.t)}">${esc(e.msg)}</li>`).join('')}</ul>`):''}
   ${d.reward?`<div class="rs-rew" style="--i:${i++}">${d.reward.html}</div>`:''}
  </div>
  <div class="rs-foot" style="--i:${i++}">${d.steps.length?`<details><summary>풀이 복기 — 기본 경로</summary><ol>${d.steps.map(s=>`<li><b>${esc(s[0])}</b> ${esc(s[1]||'')}${s[2]?`<code>${esc(s[2])}</code>`:''}</li>`).join('')}</ol></details>`:''}<button class="bx-go" data-back>계속 ▶ <kbd>Enter</kbd></button></div></div>`;
 const box=host.querySelector('.rs');
 box.addEventListener('click',e=>{if(e.target.closest('button,details,summary,[data-rw]'))return;skip();});
 // 숫자 세기
 const t=t0*1000;
 later(t+700,()=>{if(d.arena)return;SFX.play('select');count(box.querySelector('[data-n=exp]'),d.exp,700,v=>'+'+v);count(box.querySelector('[data-n=money]'),d.money,700,v=>'+'+v+'닢');});
 // EXP 막대: 넘치면 100% → LV UP 도장 → 0에서 끝 값
 later(t+950,()=>d.members.forEach((m,j)=>{const b=box.querySelector(`[data-bar="${j}"]`);if(!b)return;
   if(m.lv>m.lv0){b.style.width='100%';later(700,()=>{b.style.transition='none';b.style.width='0%';void b.offsetWidth;b.style.transition='';b.style.width=pct(m.exp,m.need)+'%';
     box.querySelector(`[data-lv="${j}"]`).textContent=m.lv;box.querySelector(`[data-up="${j}"]`).classList.add('on');box.querySelector(`[data-bar="${j}"]`).closest('li').classList.add('lvup');SFX.play('levelup');});}
   else b.style.width=pct(m.exp,m.need)+'%';}));
 // 랭크 막대 → 오르면 인장
 later(t+1500,()=>{const g=box.querySelector('[data-rk]');if(g)g.style.width=rkW+'%';});
 const end=t+2300+(rk.up?2600:0);
 if(rk.up)later(t+2250,()=>{box.querySelector('.rs-rkup')?.classList.add('on');if(typeof TransFX!=='undefined'&&TransFX.rankSeal)TransFX.rankSeal(document.body,{rank:rk.name,from:rk.rank0});});
 later(end,()=>{R.done=true;box.classList.add('done');});
 setTimeout(()=>host.querySelector('[data-back]')?.focus({preventScroll:true}),50);
}
// 끝 모습으로: 남은 타이머를 걷고, 숫자·막대·도장을 끝 값으로
function skip(silent){
 if(!R)return false;const {host,d}=R;R.timers.forEach(clearTimeout);R.timers=[];
 const was=!R.done;R.done=true;if(silent){R=null;return false;}
 const box=host.querySelector('.rs');if(!box||!was)return false;
 box.classList.add('rs-skip','done');
 if(!d.arena){const e=box.querySelector('[data-n=exp]'),m=box.querySelector('[data-n=money]');if(e){e.dataset.final=1;e.textContent='+'+d.exp;}if(m){m.dataset.final=1;m.textContent='+'+d.money+'닢';}}
 d.members.forEach((m,j)=>{const b=box.querySelector(`[data-bar="${j}"]`);if(b)b.style.width=pct(m.exp,m.need)+'%';if(m.lv>m.lv0){box.querySelector(`[data-lv="${j}"]`).textContent=m.lv;box.querySelector(`[data-up="${j}"]`)?.classList.add('on');b?.closest('li').classList.add('lvup');}});
 const rk=d.rank,g=box.querySelector('[data-rk]');if(g)g.style.width=(rk.next==null?100:pct(rk.pts-rk.floor,rk.next-rk.floor))+'%';
 box.querySelector('.rs-rkup')?.classList.add('on');
 return true;
}
function clear(){if(R){R.timers.forEach(clearTimeout);R=null;}}
return {show,skip:()=>skip(false),clear,busy:()=>!!R&&!R.done};
})();
