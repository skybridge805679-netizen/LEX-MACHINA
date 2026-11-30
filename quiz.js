'use strict';
// 문제 화면. 이야기 속(@quiz)과 타이틀의 「문제 풀기」가 같은 화면을 쓴다.
//  · 풀기 전: 「풀기 전에, 단서 노트」 = 주어진 값 · 구할 것 · 알고 풀기(핵심). 정답 번호와 풀이 단계는 풀고 나서.
//  · 틀리면: 그 보기는 아니라고 짚고 「자주 하는 실수」를 보여 준 뒤 되감아 다시 고르게 한다(첫 시도만 점수).
//  · 맞히면: 왜(reason) → 풀이 단계(steps: 제목·설명·식) → 자주 하는 실수 → 확인 한 문제(check).
//  · 데이터: data/qs.js(기출, QS) + data/drills.js(연습 문제, 같은 QS에 붙음), data/explanations.js, data/figures.js.
//    + data/qs-public.js(공기업 610제, 키 P세트-번호).
//    문항 키 = r-n (기출 2024-1-23, 공기업 P12-40, 연습 연습-7). core.js의 qKey·isQKey를 쓴다.
const Quiz=(()=>{
 const N='①②③④⑤';
 const EX=()=>window.QUESTION_EXPLANATIONS||{},FIG=()=>window.QUESTION_FIGURES||{};
 const SUBJ=['재료역학','기계열역학','기계유체역학','기계재료 및 유압기기','기계제작법 및 기계동력학','기계설계'];   // 6 기계설계는 공기업 문항만
 const rname=r=>/^P\d+$/.test(r)?((window.PUB_SETS||{})[r]||r):r.replace(/^(\d{4})-(\d)$/,'$1년 $2회');
 const STEP_NAME={1:'느끼기',2:'말로 이해',3:'식 읽기',4:'연습 문제',5:'분해 기출',6:'실전 기출'};
 const LINES={
  solo:['이번엔 노트 없이 실력으로요. 막히면 아래 단추로 단서 노트를 펼쳐도 돼요♪','주어진 값부터 동그라미 쳐 봐요. 단위까지 같이요!','주인님 실력 볼 차례예요. 저는 화면 구석에서 조용히 응원할게요!'],
  open:['풀기 전에 아래 단서 노트부터 같이 봐요. 무엇이 주어졌고 무엇을 구하는지만 알면 반은 푼 거예요!','숫자보다 단위 먼저요. 아래에 정리해 뒀어요♪','어려워 보여도 한 계단씩이에요. 노트 읽고 천천히 골라 봐요!'],
  drill:['방금 배운 걸 바로 써 보는 문제예요. 부담 갖지 마시고요♪','숫자는 일부러 쉽게 골랐어요. 계산기 꺼내지 않아도 돼요!','한 가지만 묻는 문제예요. 방금 그 식 하나면 충분해요.'],
  right:['정답이에요♪ 역시 주인님!','맞았어요! 단위까지 완벽해요.','이 감각 그대로 가요. 다음 계단도 문제없어요!'],
  wrong:['앗… 되감을게요. 어디서 어긋났는지 같이 봐요.','괜찮아요, 다들 여기서 한 번씩 미끄러져요. 아래 실수 목록 보고 다시요.','아쉬워요! 단위부터 다시 한 번 맞춰 봐요.'],
 };
 const pick=a=>a[Math.floor(Math.random()*a.length)];
 let R=null;
 const key=qKey;
 const real=q=>q.r!=='연습';
 const rounds=()=>[...new Set(QS.filter(real).map(q=>q.r))].filter(r=>!/^P/.test(r)).sort().reverse();
 const pubSets=()=>[...new Set(QS.map(q=>q.r))].filter(r=>/^P\d+$/.test(r)).sort((a,b)=>a.slice(1)-b.slice(1));
 function stats(){const t=QS.filter(real).length,seen=QS.filter(q=>real(q)&&records.quiz[key(q)]).length,right=QS.filter(q=>real(q)&&records.quiz[key(q)]?.last).length;return {total:t,seen,right,drills:QS.length-t};}
 // 고르는 규칙: 안 푼 문항 → 최근에 틀린 문항 → 나머지 순으로 섞어서 뽑는다.
 function choose(pool,n){
  const w=q=>{const r=records.quiz[key(q)];return !r?0:!r.last?1:2;};
  return pool.map(q=>[w(q)+Math.random()*.9,q]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]).slice(0,n);
 }
 function select(arg){
  const toks=String(arg||'').trim().split(/\s+/).filter(Boolean),keys=toks.filter(isQKey),opt=Object.fromEntries(toks.filter(t=>t.includes('=')).map(t=>t.split('=')));
  if(keys.length)return keys.map(k=>QBY[k]).filter(Boolean);
  let pool=QS.filter(q=>real(q)&&!q.x);   // x = 검증에서 결함으로 뺀 문항(tools/qfix.json). 회차 통째 풀기에만 나온다
  if(opt.s)pool=pool.filter(q=>q.s===+opt.s);
  if(opt.kind)pool=pool.filter(q=>q.kind===opt.kind);
  if(opt.round)return QS.filter(q=>q.r===opt.round).sort((a,b)=>a.n-b.n).slice(0,+opt.n||100);
  return choose(pool,+opt.n||1);
 }
 // ── 실행
 function run(arg,{host,onDone,title,onAnswer,bgm}){
  const list=Array.isArray(arg)?arg:select(arg);
  if(!list.length){onDone({first:0,total:0});return;}
  close();BGM.play(bgm||'bgm_exam');
  R={list,i:0,first:0,tried:new Set(),done:false,host,onDone,title,onAnswer};
  const el=document.createElement('section');el.className='qz';el.setAttribute('aria-label','문제');host.appendChild(el);R.el=el;
  render();
 }
 function figure(q){
  const f=FIG()[key(q)];
  if(!f?.src)return '';
  return `<figure class="qz-fig"><img src="${esc(f.src)}" alt="${esc(f.alt||'문제 그림')}" loading="eager"><figcaption>${esc(f.alt||'')}</figcaption></figure>`;
 }
 function choiceHtml(q){
  const pics=FIG()[key(q)]?.choices;
  return q.ch.map((c,i)=>{const n=i+1,tried=R.tried.has(n),ok=R.done&&n===q.a;
   const body=pics?`<img src="${esc(pics[i].src)}" alt="보기 ${n}">${R.done||tried?`<span class="qz-pic-name">${esc(pics[i].name)}</span>`:''}`:q.chh?q.chh[i]:esc(c);   // chh = 자동 생성 데이터의 수식 HTML
   return `<button class="qz-ch${tried?' tried':''}${ok?' ok':''}${pics?' pic':''}" data-c="${n}" ${tried||R.done?'disabled':''}><span class="qz-n">${N[i]}</span><span class="qz-t">${body}</span></button>`;}).join('');
 }
 function say(kind,text){return `<div class="qz-orpheia ${kind}"><img src="${asset('ui/face_'+({right:'smile',wrong:'worry',open:'neutral'}[kind]||'neutral')+'.webp')}" alt=""><p><b>오르페이아</b>${esc(text)}</p></div>`;}
 const pairs=a=>(a||[]).map(x=>Array.isArray(x)?x:[String(x),'']);
 // 풀기 전 단서 노트: 주어진 값 · 구할 것 · 알고 풀기. 풀이 단계와 정답은 넣지 않는다.
 // 풀기 전에 정답이 새지 않게: 정답 보기의 글(숫자는 경계까지)이 들어 있으면 감춘다. 레퍼런스의 key는 풀이 한 줄인 경우가 많다.
 const squash=x=>String(x||'').replace(/\s/g,'');
 function leaks(text,q){
  const t=squash(text),ans=squash(q.ch[q.a-1]);if(!t||!ans)return false;
  const others=q.ch.filter((_,i)=>i!==q.a-1).map(squash).filter(o=>o.length>=2);
  if(others.some(o=>t.includes(o)))return false;   // 보기들을 나열한 문장이면 정답만 새는 게 아니다
  if(/^[-−]?[\d.]+$/.test(ans))return new RegExp('(^|[^\\d.])'+ans.replace(/\./g,'\\.')+'(?![\\d])').test(t);
  return ans.length>=2&&t.includes(ans);
 }
 function preNote(ex,q){
  const given=pairs(ex.given).filter(([a,b])=>!/[①②③④⑤]|정답|의도/.test(a+b)),   // 주어진 것은 문제에 이미 있는 값이라 감추지 않는다(정답 표시가 붙은 줄만 뺌)
  find=leaks(ex.find,q)?'':ex.find;
  // 알고 풀기: 정답이 새면 대신 「풀이 순서」(단계 제목만)를 보여 준다
  let k=ex.key,kLabel='알고 풀기';
  if(k&&leaks(k,q)){const order=(ex.steps||[]).map(s=>Array.isArray(s)?s[0]:'').filter(t=>t&&!leaks(t,q));k=order.length?order.join(' → '):'';kLabel='풀이 순서';}
  if(!given.length&&!find&&!k)return '';
  if(records.preNote===false&&!R.showPre)return `<div class="qz-pre-off"><button class="quiet" data-pre="show">📱 단서 노트 보기</button><button class="quiet" data-pre="on">항상 켜기</button></div>`;
  return `<div class="qz-exp pre"><h3>📱 풀기 전에, 단서 노트<button class="qz-pre-btn" data-pre="off" title="다음 문제부터 단서 노트를 접어 둡니다">끄기</button></h3>${given.length?`<p class="qz-clue"><b>주어진 것</b></p><ul class="qz-given">${given.map(([a,b])=>`<li><span>${esc(a)}</span>${b?` <code>${esc(b)}</code>`:''}</li>`).join('')}</ul>`:''}${find?`<p class="qz-clue"><b>구할 것</b> ${esc(find)}</p>`:''}${k?`<p class="qz-take"><b>${kLabel}</b> ${esc(k)}</p>`:''}</div>`;
 }
 function mistakesHtml(ex,open){
  const m=pairs(ex.mistakes);if(!m.length)return '';
  return `<details class="qz-mis"${open?' open':''}><summary>자주 하는 실수</summary><ul>${m.map(([a,b])=>`<li><b>${esc(a)}</b> ${esc(b)}</li>`).join('')}</ul></details>`;
 }
 function stepsHtml(ex){
  const s=(ex.steps||[]);if(!s.length)return '';
  return `<ol class="qz-steps">${s.map(x=>{const [t,b,f]=Array.isArray(x)?x:[String(x)];return `<li><b>${esc(t)}</b>${b?`<p>${esc(b)}</p>`:''}${f?`<code>${esc(f)}</code>`:''}</li>`;}).join('')}</ol>`;
 }
 function checkHtml(ex){
  const c=ex.check;if(!c?.prompt||!(c.choices||[]).length)return '';
  const picked=R.check;
  return `<div class="qz-check"><p><b>확인 한 문제</b> ${esc(c.prompt)}</p><div class="qz-check-ch">${c.choices.map((x,i)=>`<button class="quiet${picked!=null&&i===c.answer?' ok':''}${picked===i&&i!==c.answer?' bad':''}" data-chk="${i}" ${picked!=null?'disabled':''}>${esc(x)}</button>`).join('')}</div>${picked!=null?`<p class="qz-check-exp">${picked===c.answer?'✓ ':'✕ '}${esc(c.explain||'')}</p>`:''}</div>`;
 }
 function headMeta(q){
  if(!real(q))return `<b class="qz-pred">연습</b> · 계단 ${q.step}단 ${STEP_NAME[q.step]||''}`;
  return /^P/.test(q.r)?`${esc(rname(q.r))} ${q.n}번 · ${esc(SUBJ[q.s-1]||q.subj)}`:`${esc(rname(q.r))} · ${esc(SUBJ[q.s-1]||q.subj)} ${q.sn}번`;
 }
 function render(){
  const q=R.list[R.i],ex=q.exp||EX()[key(q)]||{},last=R.wrongPick,fig=FIG()[key(q)]||{};
  let note='';
  if(R.done)note=`<div class="qz-exp ok"><h3>✓ 정답 ${N[q.a-1]} ${esc(q.ch[q.a-1])}</h3>${ex.reason?`<p>${esc(ex.reason)}</p>`:''}${stepsHtml(ex)}${fig.exp?`<figure class="qz-fig"><img src="${esc(fig.exp)}" alt="${esc(fig.expAlt||'')}"><figcaption>${esc(fig.expAlt||'')}</figcaption></figure>`:''}${ex.caution?`<p class="qz-take"><b>주의</b> ${esc(ex.caution)}</p>`:''}${mistakesHtml(ex,false)}${checkHtml(ex)}</div>`;
  else if(last)note=`<div class="qz-exp bad"><h3>✕ ${N[last-1]}은(는) 아니에요</h3>${(ex.wrong||{})[last]?`<p>${esc(ex.wrong[last])}</p>`:'<p>어느 단계에서 어긋났는지 아래 실수 목록과 견주어 봐요.</p>'}${mistakesHtml(ex,true)}</div>`;
  // 그림 없는 문제는 왼쪽이 비므로 단서 노트를 문제 밑(왼쪽)에 둔다. 그림이 있으면 오른쪽 보기 밑에.
  const pre=R.done?'':preNote(ex,q),left=!fig.src;
  if(!left)note+=pre;
  const ori=R.done?say('right',R.firstOk?pick(LINES.right):'이번엔 맞혔어요. 첫 시도 점수는 다음에 꼭 가져가요!'):last?say('wrong',R.line||(R.line=pick(LINES.wrong))):say('open',R.open||(R.open=records.preNote===false?pick(LINES.solo):real(q)?pick(LINES.open):pick(LINES.drill)));
  R.el.innerHTML=`<div class="qz-panel"><header class="qz-head"><span class="qz-no">${real(q)?q.n:'練'}.</span><span class="chip">${esc(q.subj)}</span>${R.done&&q.t?`<span class="chip gold">${esc(q.t)}</span>`:''}${q.x?'<span class="chip" title="조건 부족이나 복수 정답으로 문항에 결함이 있어요. 풀고 나서 해설의 주의를 꼭 읽어 주세요.">⚠ 결함 문항</span>':''}<span class="qz-meta">${headMeta(q)} · ${R.i+1}/${R.list.length}</span>${R.title?`<span class="qz-meta">${esc(R.title)}</span>`:''}<button class="quiet qz-exit" data-exit>그만</button></header>
   <div class="qz-body"><div class="qz-left">${q.qh?`<div class="qz-q qz-qh">${q.qh}</div>`:`<h2 class="qz-q">${esc(q.def&&typeof Judge!=="undefined"?Judge.fillText(q.q,q.def):q.q)}</h2>`}${figure(q)}${left?pre:''}</div><div class="qz-right"><div class="qz-choices">${choiceHtml(q)}</div>${ori}${note}${R.done?`<button class="primary qz-next" data-next>${R.i+1<R.list.length?'다음 문제 ▶':'결과 보기 ▶'}</button>`:''}</div></div></div>`;
  R.el.querySelectorAll('[data-c]').forEach(b=>b.onclick=e=>{e.stopPropagation();answer(+b.dataset.c);});
  R.el.querySelector('[data-next]')?.addEventListener('click',e=>{e.stopPropagation();next();});
  R.el.querySelectorAll('[data-chk]').forEach(b=>b.addEventListener('click',e=>{e.stopPropagation();R.check=+b.dataset.chk;const sc=R.el.querySelector('.qz-right').scrollTop;render();R.el.querySelector('.qz-right').scrollTop=sc;}));
  R.el.querySelectorAll('[data-pre]').forEach(b=>b.addEventListener('click',e=>{e.stopPropagation();const k=b.dataset.pre;if(k==='show')R.showPre=true;else{records.preNote=k==='on';save();R.showPre=false;}render();}));
  R.el.querySelector('[data-exit]').onclick=e=>{e.stopPropagation();if(confirm('문제를 그만 풀까요? 지금까지의 결과로 넘어갑니다.'))finish();};
  if(R.check==null)R.el.querySelector('.qz-right').scrollTop=0;
  R.el.querySelectorAll('.qz-fig img').forEach(fi=>{fi.title='눌러서 크게 보기';fi.onclick=()=>{const z=document.createElement('div');z.className='qz-zoom';z.innerHTML=`<img src="${fi.getAttribute('src')}" alt=""><span>닫기 ✕</span>`;z.onclick=()=>z.remove();document.body.appendChild(z);};});
 }
 function answer(c){
  if(!R||R.done)return;const q=R.list[R.i],first=R.tried.size===0;
  if(c===q.a){R.done=true;R.firstOk=first;if(first)R.first++;logAnswer(key(q),true,first);SFX.play('correct');render();R.el.querySelector('.qz-next')?.focus();R.onAnswer?.(true,first,R.first,R.list.length);return;}
  if(first){logAnswer(key(q),false,true);R.onAnswer?.(false,true,R.first,R.list.length);}
  R.tried.add(c);R.wrongPick=c;R.line=null;SFX.play('wrong');setTimeout(()=>SFX.play('rewind'),260);
  R.el.classList.remove('rewinding');void R.el.offsetWidth;R.el.classList.add('rewinding');render();
 }
 function next(){
  if(R.i+1<R.list.length){R.i++;R.tried=new Set();R.done=false;R.wrongPick=0;R.showPre=false;R.open=null;R.line=null;R.check=null;render();return;}
  finish();
 }
 function finish(){
  const res={first:R.first,total:R.list.length},el=R.el;SFX.play('clear');
  el.innerHTML=`<div class="qz-panel qz-result"><small>RESULT</small><h2>첫 시도 정답 ${res.first} / ${res.total}</h2><p>${res.first===res.total?'전부 맞혔어요! 주인님 최고예요♪':res.first*2>=res.total?'좋아요. 틀린 문제는 다음에 먼저 나와요.':'괜찮아요. 한 계단씩이면 반드시 올라가요.'}</p><button class="primary" data-back>계속 ▶</button></div>`;
  const done=R.onDone;el.querySelector('[data-back]').onclick=e=>{e.stopPropagation();close();done(res);};
 }
 function close(){if(R?.el)R.el.remove();R=null;}
 // ── 타이틀의 「문제 풀기」 로비.
 function lobby(back){
  BGM.play('bgm_daily');document.body.classList.add('vn-mode');
  const st=stats(),acc=f=>{const qs=QS.filter(f),r=qs.filter(q=>records.quiz[key(q)]?.last).length;return `${r}/${qs.length}`;};
  const drillCh=[...new Set(QS.filter(q=>!real(q)).map(q=>q.part))];
  $('#main').innerHTML=`<section class="qz-lobby"><img class="qz-lobby-bg" src="${asset('bg_study_cafe.webp')}" alt=""><div class="qz-lobby-body"><header><small>PRACTICE · 문제 풀기</small><h2>어디부터 풀까요, 주인님?</h2><p>기출 풀어 본 문항 ${st.seen}/${st.total} · 최근 정답 ${st.right} · 연습 문제 ${st.drills}</p><button class="quiet" data-back>← 타이틀</button></header>
   <h3>연습 문제 <span>(이야기에서 배운 계단 1~5단)</span></h3><div class="qz-grid">${drillCh.map(p=>`<button data-part="${esc(p)}"><b>${esc(p)} ${esc((window.PARTS||{})[p]||'')}</b><span>최근 정답 ${acc(q=>q.part===p)}</span></button>`).join('')||'<p>아직 연습 문제가 없어요.</p>'}</div>
   <h3>과목별 10문항 <span>(안 푼 문항 → 최근에 틀린 문항 순)</span></h3><div class="qz-grid">${SUBJ.map((s,i)=>`<button data-s="${i+1}"><b>${i+1}. ${esc(s)}</b><span>최근 정답 ${acc(q=>real(q)&&q.s===i+1)}</span></button>`).join('')}</div>
   <h3>회차 전체 100문항 <span>(일반기계기사 필기)</span></h3><div class="qz-grid">${rounds().map(r=>`<button data-round="${r}"><b>${esc(rname(r))}</b><span>최근 정답 ${acc(q=>q.r===r)}</span></button>`).join('')}</div>
   <h3>공기업 세트 통째로 <span>(기계직 모의고사·서울교통공사)</span></h3><div class="qz-grid">${pubSets().map(r=>`<button data-round="${r}"><b>${esc(rname(r))}</b><span>${QS.filter(q=>q.r===r).length}문항 · 최근 정답 ${acc(q=>q.r===r)}</span></button>`).join('')}</div>
   <h3>틀린 문제만</h3><div class="qz-grid"><button data-wrong><b>최근에 틀린 문항</b><span>${QS.filter(q=>records.quiz[key(q)]&&!records.quiz[key(q)].last).length}문항</span></button></div></div></section>`;
  const host=$('.qz-lobby'),again=()=>lobby(back);
  host.querySelector('[data-back]').onclick=back;
  host.querySelectorAll('[data-part]').forEach(b=>b.onclick=()=>run(QS.filter(q=>q.part===b.dataset.part),{host,onDone:again,title:`${b.dataset.part} ${(window.PARTS||{})[b.dataset.part]||''}`}));
  host.querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>run(`s=${b.dataset.s} n=10`,{host,onDone:again,title:SUBJ[b.dataset.s-1]}));
  host.querySelectorAll('[data-round]').forEach(b=>b.onclick=()=>run(`round=${b.dataset.round}`,{host,onDone:again,title:b.querySelector('b').textContent}));
  host.querySelector('[data-wrong]').onclick=()=>{const l=QS.filter(q=>records.quiz[key(q)]&&!records.quiz[key(q)].last);if(!l.length)return toast('최근에 틀린 문항이 없어요♪');run(l.slice(0,20),{host,onDone:again,title:'오답 다시'});};
 }
 document.addEventListener('keydown',e=>{if(!R||document.querySelector('dialog[open]'))return;if(/^[1-5]$/.test(e.key)&&!R.done){e.preventDefault();const b=R.el.querySelector(`[data-c="${e.key}"]`);if(b&&!b.disabled)answer(+e.key);}else if((e.key==='Enter'||e.key===' ')&&R.done){e.preventDefault();R.el.querySelector('[data-next],[data-back]')?.click();}});
 return {run,lobby,close,stats,rounds,active:()=>!!R};
})();
