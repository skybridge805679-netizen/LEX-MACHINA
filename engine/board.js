'use strict';
// 판서 — 3단 「식 읽기」(학습-장치-설계 ②, 작업 계획 4-1). RPG 화면으로 새로 지은 칠판(VN 판서와 따로).
//  개념 하나의 판서 = 손으로 쓴 핵심노트(data/core-notes, match에 개념 id) + 자동 판서(STAIRS 계단표 + 그 개념의 영창 카드).
//  · Board.open(개념)          : 필드 위 창으로 펼친다(맵 명령 ['note', 개념]) → Promise
//  · Board.html(개념, {hl})     : 판서 몸통(각인대 왼쪽 칸도 이것을 쓴다). hl = 밝힐 카드 id
//  · Board.math(나무, 잎, 표시, 수) : 식 나무 → 분수·근호·지수가 선 HTML. 잎(v)·수(n) 그리기를 바꾸면 각인대의 빈칸 뼈대가 된다
const Board=(()=>{
const CONCEPT=id=>(window.CONCEPTS||[]).find(c=>c.id===id);
const cardsOf=id=>(window.CARDS||[]).filter(c=>c.concept===id);
// 식 나무 → HTML. leaf(나무, 경로) = 기호 잎 그리기(기본: 표시 글자)
function math(t,leaf,labels={},num){const P={'+':1,'-':1,'*':2,'/':3,neg:3,'^':4};let n=0;
 const L=leaf||(v=>`<i class="m-v">${esc(labels[v.v]||v.v)}</i>`);
 const go=(t,parent,right)=>{let s;
  if('n' in t)s=num?num(t):`<span class="m-n">${esc(String(+t.n.toPrecision(6)).replace(/e([+-]?\d+)/,(_,x)=>'×10<sup>'+(+x)+'</sup>'))}</span>`;
  else if(t.c)s=`<i class="m-c">${t.c==='pi'?'π':'e'}</i>`;
  else if(t.v)s=L(t,n++);
  else if(t.fn==='sqrt')s=`<span class="m-sqrt"><b>√</b><span>${go(t.a)}</span></span>`;
  else if(t.fn)s=`<span class="m-fn">${esc(t.fn)}</span>(${go(t.a)})`;
  else if(t.op==='neg')s='−'+go(t.a,'neg');
  else if(t.op==='/')return `<span class="m-frac"><span>${go(t.a)}</span><span>${go(t.b)}</span></span>`;
  else if(t.op==='^'){const b=t.b;if(b.op==='/'&&'n' in b.a&&'n' in b.b&&b.a.n===1&&b.b.n===2)return `<span class="m-sqrt"><b>√</b><span>${go(t.a)}</span></span>`;
   s=`${go(t.a,'^')}<sup>${go(b)}</sup>`;}
  else s=`${go(t.a,t.op)}<span class="m-op">${{'+':'+','-':'−','*':'·'}[t.op]}</span>${go(t.b,t.op,true)}`;
  const me=t.op?P[t.op]:9,pp=parent?P[parent]:0;
  if(parent&&parent!=='/'&&(me<pp||(right&&me===pp&&parent==='-')||(parent==='^'&&me<=pp&&t.op)))s=`<span class="m-par">(</span>${s}<span class="m-par">)</span>`;
  return s;};
 return go(typeof t==='string'?Spell.parse(t):t);}
const labelsOf=c=>Object.fromEntries(Object.entries(c.sym||{}).map(([k,v])=>[k,v.label]));
// 카드 한 장의 판서 줄
function cardLine(c,hl){const on=hl===c.id?' hl':'';
 if(c.type==='spell'||c.type==='convert'){const lb=labelsOf(c);
  return `<div class="bo-eq${on}" data-card="${c.id}"><small>${c.type==='convert'?'변환':'술식'} · ${esc(c.name)}</small>
   <div class="bo-math">${math(c.lhs,null,lb)}<span class="m-eq">=</span>${math(c.rhs,null,lb)}</div>
   <table class="bo-sym">${Object.values(c.sym||{}).map(s=>`<tr><th>${esc(s.label)}</th><td>${esc(s.name||'')}</td><td>${esc(s.unit||'—')}</td></tr>`).join('')}</table>
   ${c.note?`<p class="bo-trap">${esc(c.note)}</p>`:''}</div>`;}
 if(c.type==='truename')return `<div class="bo-eq${on}" data-card="${c.id}"><small>진명</small><b class="bo-name">${esc(c.name)}</b><span class="bo-keys">${c.keys.map(esc).join(' · ')}</span>${c.fake?.length?`<p class="bo-trap">헷갈리는 이름: ${c.fake.map(esc).join(', ')}</p>`:''}</div>`;
 return `<div class="bo-eq${on}" data-card="${c.id}"><small>${c.type==='ability'?'능력':'보조'}</small><b class="bo-name">${esc(c.name)}</b>${c.effect?`<span class="bo-keys">${esc(c.effect)}</span>`:''}</div>`;}
const hl2=s=>esc(s).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>');
function noteHtml(n){return `<div class="bo-hand"><h4>${esc(n.title)}</h4>
 ${(n.keys||[]).map(k=>`<div class="bo-kv"><span>${esc(k[0])}</span><em>${esc(k[1])}</em></div>`).join('')}
 ${(n.tables||[]).map(t=>`<table class="bo-tb"><caption>${hl2(t.c||'')}</caption><tr>${t.h.map(x=>`<th>${esc(x)}</th>`).join('')}</tr>${t.r.map(r=>`<tr>${r.map(x=>`<td>${hl2(x)}</td>`).join('')}</tr>`).join('')}</table>`).join('')}
 ${(n.traps||[]).map(x=>`<p class="bo-trap">${hl2(typeof x==='string'?x:x.t||'')}</p>`).join('')}</div>`;}
function html(id,o={}){const C=CONCEPT(id)||{name:id},S=(window.STAIRS||{})[id]||{},cs=cardsOf(id),core=cs.filter(c=>Engrave.isCore(c));
 const rest=cs.filter(c=>!core.includes(c)),notes=(window.CORE_NOTES||[]).filter(n=>(n.match||[]).includes(id));
 const miss=(S.miss||[]).map(k=>(window.MISTAKES||{})[k]).filter(Boolean);
 return `<div class="bo-body">
  <header><small>${esc(C.subj||'')}${C.part?` · ${esc(C.part)} ${esc((window.PARTS||{})[C.part]||'')}`:''}</small><h3>${esc(C.name)}</h3>${S.can?`<p class="bo-can">${esc(S.can)}</p>`:''}</header>
  ${S.talk?`<p class="bo-talk"><b>한 줄로</b>${esc(S.talk)}</p>`:''}
  ${core.length?`<section><h4>새길 식</h4>${core.map(c=>cardLine(c,o.hl)).join('')}</section>`:''}
  ${rest.length&&!o.coreOnly?`<section class="bo-more"><h4>같은 개념의 다른 식 <small>(던전 보스에게서 얻는다)</small></h4>${rest.map(c=>cardLine(c,o.hl)).join('')}</section>`:''}
  ${S.read&&!cs.length?`<section><h4>식</h4><p class="bo-read">${esc(S.read)}</p></section>`:''}
  ${notes.map(noteHtml).join('')}
  ${miss.length?`<section class="bo-miss"><h4>대표 실수</h4><ul>${miss.map(m=>`<li>${esc(m)}</li>`).join('')}</ul></section>`:''}
 </div>`;}
// 필드 위에 판서를 펼친다(Enter·Esc로 닫기) — 화면 가득 홀로그램 칠판, 내용은 두 단
function open(id){return new Promise(ok=>{const box=RPG.layer(),prev=RPG.handler;
 const seen=records.boards||(records.boards={});seen[id]=(seen[id]||0)+1;save();SFX.play('phone');
 const C=CONCEPT(id)||{name:id},n=cardsOf(id).length;
 box.innerHTML=`<div class="bo-full"><div class="eg-veil"></div>
  <header class="bo-top"><div><small>BLACKBOARD<i>◆</i>오르페이아의 판서</small><h2>${esc(C.name)}</h2><span class="eg-type">${esc(C.subj||'')}${C.part?` · ${esc(C.part)}`:''} · 술식 ${n}장</span></div>
   <div class="bo-scan"><i></i><i></i><i></i></div><button class="eg-tool" data-x>닫기 <kbd>Esc</kbd></button></header>
  <div class="bo-sheet">${html(id)}</div>
  <footer class="bo-foot"><div class="eg-say"><i>◈</i><b>ORPHEIA</b><span>${seen[id]>1?'다시 보러 오셨네요. 복습은 언제든 환영이에요♪':'먼저 읽어 두세요. 알고 나서 새기고, 새기고 나서 싸우는 거예요.'}</span></div></footer></div>`;
 const done=()=>{box.innerHTML='';RPG.handler=prev;ok();};
 box.querySelector('[data-x]').onclick=done;
 RPG.handler=e=>{if(RPG.isCancel(e)||e.key==='Enter'){e.preventDefault();done();}};});}
return {open,html,math,cardLine,labelsOf,cardsOf};
})();
