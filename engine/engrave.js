'use strict';
// 각인대 — 3단 「식 읽기」의 끝, 영창 카드를 얻는 의식(학습-장치-설계 ②, 작업 계획 4-2). 맵 명령 ['engrave', 개념].
//  술식 카드: ① 기호 이름 붙이기(기호 타일 → 뜻·단위 칸) → ② 식 새기기(룬판의 뼈대 빈칸에 기호 타일) → ③ 공명(양변 단위·차원)
//  변환 카드: 뼈대에서 숫자 칸 하나를 채운다 → ③ 공명 · 진명 카드: 핵심 낱말 룬을 보고 참 이름 고르기
//  「✍ 통째로 적기」: 뼈대 없이 식을 직접 적는다(이항한 꼴도 인정 — 값을 넣어 등식이 서는지로 본다). 맞으면 바로 ③.
//  틀리면 틀린 칸만 깜박이고 왼쪽 판서의 그 줄이 밝아진다. 세 번 틀리면 오르페이아가 한 칸을 채운다. HP·벌 없음.
//  새길 카드(core): 카드에 core:1, 없으면 그 개념 첫 술식·변환 카드(술식이 없으면 진명 앞 3장, 그것도 없으면 첫 카드).
//  나머지 카드는 그 개념 던전 보스의 전리품(RPG.loot).
//  기록: G.cards(마도서) + records.engraved[카드] = {tries, whole}(학습 기록 — 게임 오버에도 남는다).
//  「각인했다」(engraved:개념)는 마도서에 그 카드가 **직접** 있는 것 — 시험장의 연습용 마도서('*')는 세지 않는다.
const Engrave=(()=>{
const cardsOf=id=>(window.CARDS||[]).filter(c=>c.concept===id);
function core(id){const cs=cardsOf(id);if(!cs.length)return [];const m=cs.filter(c=>c.core);if(m.length)return m;
 const sp=cs.find(c=>c.type==='spell'||c.type==='convert');if(sp)return [sp];
 const tn=cs.filter(c=>c.type==='truename');return tn.length?tn.slice(0,3):[cs[0]];}
const isCore=c=>core(c.concept).includes(c);
const has=id=>RPG.state()?.cards.includes(id);
function done(concept){const cs=core(concept);return cs.length>0&&cs.every(c=>has(c.id));}
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
const tree=s=>typeof s==='string'?Spell.parse(s):s;
// 잎(기호)을 왼쪽부터 차례로 바꾼 나무 — Board.math가 그리는 순서와 같다
function subst(t,arr,k={i:0}){if(t.v)return {v:arr[k.i++]??'__none'};if('n' in t||t.c)return t;
 const o={...t};if(t.a)o.a=subst(t.a,arr,k);if(t.b)o.b=subst(t.b,arr,k);return o;}
function leaves(t,out=[]){if(t.v)out.push(t.v);else{if(t.a)leaves(t.a,out);if(t.b)leaves(t.b,out);}return out;}
function nums(t,out=[]){if('n' in t)out.push(t.n);else if(!t.v&&!t.c){if(t.a)nums(t.a,out);if(t.b)nums(t.b,out);}return out;}
// 통째로 적은 식: 표시 글자(σ, τ, x[k] …)를 기호 이름으로 바꾸고 lhs = rhs로 나눈다
function readWhole(card,text){let s=String(text||'').trim();if(!s.includes('='))return null;
 const lb=Object.entries(card.sym||{}).map(([k,v])=>[v.label,k]).filter(x=>x[0]&&x[0]!==x[1]).sort((a,b)=>b[0].length-a[0].length);
 for(const [l,k] of lb)s=s.split(l).join(` ${k} `);
 s=s.replace(/[×·✕]/g,'*').replace(/÷/g,'/').replace(/−/g,'-').replace(/π/g,'pi').replace(/√/g,'sqrt').replace(/²/g,'^2').replace(/³/g,'^3').replace(/⁴/g,'^4');
 const [l,r]=s.split('=');try{return {l:Spell.parse(l),r:Spell.parse(r)};}catch{return null;}}
// 적은 등식이 카드와 같은 관계인가: 카드에서 좌변 기호를 계산한 값들을 넣어 양변이 같은지(이항·약분 인정)
function holds(card,eq){if(!eq)return false;const ks=Object.keys(card.sym||{}),tgt=Spell.vars(card.lhs)[0];
 const used=[...new Set([...Spell.vars(eq.l),...Spell.vars(eq.r)])];if(used.some(v=>!ks.includes(v))||!used.includes(tgt))return false;
 for(let i=0;i<6;i++){const env=Object.fromEntries(ks.filter(k=>k!==tgt).map(k=>[k,0.4+2.6*Math.random()]));
  try{env[tgt]=Spell.solve(card,tgt,env);const a=Spell.evaluate(eq.l,env),b=Spell.evaluate(eq.r,env);
   if(!isFinite(a)||!isFinite(b)||Math.abs(a-b)>1e-7*Math.max(Math.abs(a),Math.abs(b),1e-12))return false;}catch{return false;}}
 return true;}
// 차원 → 쉬운 말(초보는 M·L·T를 모른다): 같은 차원의 물리량 이름, 없으면 위첨자 글
const QK={pressure:'압력·응력',force:'힘',area:'넓이',length:'길이',volume:'부피',mass:'질량',time:'시간',velocity:'속도',accel:'가속도',energy:'에너지·일',power:'동력',torque:'모멘트·토크',
 density:'밀도',freq:'진동수',temp:'온도',dimless:'단위 없음(무차원)',flow:'유량',massflow:'질량 유량',L4:'단면 2차 모멘트',stiffness:'스프링 상수',specenergy:'비에너지',spheat:'비열',heatrate:'열 흐름',visc:'점성계수',kvisc:'동점성계수'};
function dimName(d){const Q=Spell.Q;for(const k of Object.keys(QK))if(Q[k]&&Q[k].every((v,i)=>Math.abs(v-d[i])<1e-9))return QK[k];
 const S={'-':'⁻','0':'⁰','1':'¹','2':'²','3':'³','4':'⁴','5':'⁵','6':'⁶','.':'·'};return d.map((v,i)=>v?['M','L','T','Θ'][i]+(v===1?'':String(+v.toFixed(2)).replace(/./g,c=>S[c]||c)):'').join(' ')||'무차원';}
function dimOf(card,side){const dims=Object.fromEntries(Object.entries(card.sym||{}).map(([k,v])=>[k,v.q]));try{return dimName(Spell.dim(side,dims));}catch{return '—';}}
const readNum=s=>{s=String(s||'').trim().replace(/[×·]/g,'*').replace(/,/g,'').replace(/⁰|¹|²|³|⁴|⁵|⁶|⁷|⁸|⁹|⁻/g,c=>({'⁰':'0','¹':'1','²':'2','³':'3','⁴':'4','⁵':'5','⁶':'6','⁷':'7','⁸':'8','⁹':'9','⁻':'-'})[c]);
 s=s.replace(/10\s*\^?\s*(-?\d+)$/,'10^$1');try{return Spell.evaluate(Spell.parse(s),{});}catch{return NaN;}};

let E=null;
// ── 여는 곳
function open(concept){return new Promise(ok=>{
 const list=core(concept);if(!list.length){toast('새길 카드가 없는 개념이에요');return ok('none');}
 const box=RPG.layer(),prev=RPG.handler;
 E={concept,list,i:list.findIndex(c=>!has(c.id)),box,prev,ok,step:null,miss:0,tries:0,place:[],sel:null,locked:new Set(),hl:null,whole:false};
 if(E.i<0)E.i=0,E.again=true;
 RPG.handler=keys;begin();});}
function begin(){const c=E.list[E.i];E.miss=0;E.tries=0;E.place=[];E.sel=null;E.locked=new Set();E.whole=false;E.hl=null;E.msg='';
 E.step=c.type==='spell'?'name':c.type==='convert'?'num':c.type==='truename'?'true':'ack';
 if(E.step==='name'){E.rows=shuffle(Object.keys(c.sym||{}));E.tiles=shuffle(Object.keys(c.sym||{}));}
 if(E.step==='true')E.opts=shuffle([c.name,...(c.fake||[])].slice(0,4)),E.gone=new Set();
 draw();}
function card(){return E.list[E.i];}
// ── 그리기
function stepsBar(c){const S=c.type==='spell'?[['name','① 기호 이름'],['rune','② 식 새기기'],['res','③ 공명']]:c.type==='convert'?[['num','① 숫자 새기기'],['res','② 공명']]:c.type==='truename'?[['true','① 참 이름']]:[['ack','① 읽기']];
 const at=S.findIndex(s=>s[0]===E.step||(E.step==='whole'&&s[0]==='rune'));
 return `<ol class="eg-steps">${S.map((s,i)=>`<li class="${i<at?'ok':i===at?'on':''}">${s[1]}</li>`).join('')}</ol>`;}
function draw(){const c=card(),lb=Board.labelsOf(c);let body='';
 if(E.step==='name'){
  body=`<p class="eg-ask">기호 타일을 골라, 그 기호의 뜻·단위 칸에 놓아요.</p>
   <div class="eg-tiles">${E.tiles.map(k=>`<button class="eg-tile${E.sel===k?' sel':''}" data-tile="${k}">${esc(lb[k])}</button>`).join('')}</div>
   <div class="eg-rows">${E.rows.map((k,i)=>{const p=E.place[i];const s=c.sym[k];return `<button class="eg-row${E.bad?.has(i)?' bad':''}${E.locked.has(i)?' given':''}" data-slot="${i}"><span class="eg-slot${p?' fill':''}">${p?esc(lb[p]):'?'}</span><b>${esc(s.name||'')}</b><em>${esc(s.unit||'단위 없음')}</em></button>`;}).join('')}</div>`;}
 else if(E.step==='rune'){
  const own=Object.keys(c.sym||{}),ownL=new Set(own.map(k=>lb[k]));
  if(!E.tiles){const dec=[];for(const o of [...cardsOf(c.concept),...(c.decoy||[]).map(id=>(window.CARDS||[]).find(x=>x.id===id)).filter(Boolean)])
    for(const [k,v] of Object.entries(o.sym||{}))if(!ownL.has(v.label)&&!dec.some(d=>d.label===v.label))dec.push({id:'~'+k,label:v.label});
   E.tiles=shuffle([...own.map(k=>({id:k,label:lb[k]})),...dec.slice(0,2)]);}
  let n=0;const leaf=()=>{const i=n++,p=E.place[i];return `<button class="eg-slot rune${p?' fill':''}${E.sel!=null&&!p?' ready':''}${E.bad?.has(i)?' bad':''}${E.locked.has(i)?' given':''}" data-slot="${i}">${p?esc(E.tiles.find(t=>t.id===p)?.label||'?'):'□'}</button>`;};
  body=`<p class="eg-ask">룬판의 빈칸에 기호를 새겨요. 타일을 고르고 빈칸을 누르면 들어가요(다시 누르면 빼요).</p>
   <div class="eg-tiles">${E.tiles.map(t=>`<button class="eg-tile${E.sel===t.id?' sel':''}" data-tile="${t.id}">${esc(t.label)}</button>`).join('')}</div>
   <div class="eg-rune"><div class="bo-math">${Board.math(c.lhs,leaf)}<span class="m-eq">=</span>${Board.math(c.rhs,leaf)}</div></div>`;}
 else if(E.step==='num'){let n=0;const num=t=>{const i=n++;return `<input class="eg-num${E.bad?.has(i)?' bad':''}" data-num="${i}" value="${esc(E.place[i]??'')}" placeholder="?" size="6">`;};
  body=`<p class="eg-ask">변환 식의 숫자 칸을 채워요. <small>(10⁶은 10^6, 1e6, 1000000 어느 것이든)</small></p>
   <div class="eg-rune"><div class="bo-math">${Board.math(c.lhs,null,lb,num)}<span class="m-eq">=</span>${Board.math(c.rhs,null,lb,num)}</div></div>
   <table class="bo-sym">${Object.values(c.sym||{}).map(s=>`<tr><th>${esc(s.label)}</th><td>${esc(s.name||'')}</td></tr>`).join('')}</table>`;}
 else if(E.step==='true'){
  body=`<p class="eg-ask">이 룬들이 가리키는 참 이름은?</p><div class="eg-keys">${c.keys.map(k=>`<span>${esc(k)}</span>`).join('<i>·</i>')}</div>
   <div class="eg-opts">${E.opts.map((o,i)=>`<button class="eg-opt${E.gone.has(o)?' gone':''}${E.bad?.has(i)?' bad':''}" data-opt="${i}" ${E.gone.has(o)?'disabled':''}>${esc(o)}</button>`).join('')}</div>`;}
 else if(E.step==='ack'){body=`<p class="eg-ask">이 카드는 식이 아니라 손에 익히는 기술이에요. 판서를 읽고 새겨요.</p><div class="eg-keys"><span>${esc(c.name)}</span></div><p class="eg-eff">${esc(c.effect||'')}</p>`;}
 else if(E.step==='whole'){body=`<p class="eg-ask">식을 통째로 적어요. 기호는 판서의 글자 그대로(${Object.values(c.sym||{}).map(s=>esc(s.label)).join(', ')}), 곱하기는 * 또는 ×.</p>
   <input class="eg-whole${E.bad?' bad':''}" id="egWhole" placeholder="예: ${esc(Object.values(c.sym)[0]?.label||'y')} = …" value="${esc(E.wtext||'')}" autocomplete="off">`;}
 else if(E.step==='res'){const r=Spell.resonates(c),un=t=>`<i class="m-u">${esc(c.sym[t.v]?.unit||'1')}</i>`;
  body=`<p class="eg-ask">양변의 단위가 울리는지 맞춰 봐요 — 같은 차원이면 룬이 공명해요.</p>
   <div class="eg-rune lit"><div class="bo-math">${Board.math(c.lhs,null,lb)}<span class="m-eq">=</span>${Board.math(c.rhs,null,lb)}</div></div>
   <div class="eg-res"><div><small>좌변 단위</small><div class="bo-math">${Board.math(c.lhs,un)}</div><em>${esc(dimOf(c,c.lhs))}</em></div><b class="${r.ok?'ok':'no'}">${r.ok?'≡':'≠'}</b><div><small>우변 단위</small><div class="bo-math">${Board.math(c.rhs,un)}</div><em>${esc(r.rhs)}</em></div></div>
   ${c.nodim?'<p class="eg-note">이 식은 단위가 섞인 실무식이라, 정해진 단위로 넣을 때만 맞아요.</p>':''}`;}
 const act=E.step==='res'?`<button class="eg-go" data-seal>각인 ◆</button>`:E.step==='ack'?`<button class="eg-go" data-seal>새기기 ◆</button>`:E.step==='true'?'':
  `<button class="eg-go" data-check>새김 확인</button>`;
 const whole=(E.step==='name'||E.step==='rune')?`<button class="eg-alt" data-whole>✍ 통째로 적기</button>`:E.step==='whole'?`<button class="eg-alt" data-unwhole>뼈대로 돌아가기</button>`:'';
 E.box.innerHTML=`<div class="eg-win"><div class="eg-head"><small>RUNE TABLE · 각인대</small><span class="eg-count">${E.list.map((x,i)=>`<i class="${has(x.id)?'ok':i===E.i?'on':''}" title="${esc(x.name)}"></i>`).join('')}</span><button class="bo-x" data-x>그만두기 ✕</button></div>
  <div class="eg-main"><aside class="eg-board">${Board.html(E.concept,{hl:E.hl,coreOnly:true})}</aside>
   <section class="eg-table"><div class="eg-card"><small>${{spell:'술식',convert:'변환',truename:'진명',ability:'능력',support:'보조'}[c.type]} 카드</small><h3>${esc(c.name)}</h3></div>${stepsBar(c)}${body}
    <div class="eg-say${E.msg?' on':''}"><b>오르페이아</b><span>${esc(E.msg||'천천히 해요, 주인님. 판서는 왼쪽에 그대로 있어요.')}</span></div>
    <div class="eg-act">${whole}${act}</div></section></div></div>`;
 wire();}
function wire(){const b=E.box;
 b.querySelector('[data-x]').onclick=()=>close('quit');
 b.querySelectorAll('[data-tile]').forEach(x=>x.onclick=()=>{E.sel=E.sel===x.dataset.tile?null:x.dataset.tile;SFX.play('select');draw();});
 b.querySelectorAll('[data-slot]').forEach(x=>x.onclick=()=>{const i=+x.dataset.slot;if(E.locked.has(i))return;
  if(E.sel!=null){E.place[i]=E.sel;if(E.step==='name')E.sel=null;}else E.place[i]=undefined;E.bad=null;SFX.play('stamp');draw();});
 b.querySelectorAll('[data-num]').forEach(x=>x.oninput=()=>{E.place[+x.dataset.num]=x.value;});
 b.querySelectorAll('[data-opt]').forEach(x=>x.onclick=()=>pickTrue(+x.dataset.opt));
 b.querySelector('[data-check]')?.addEventListener('click',check);
 b.querySelector('[data-seal]')?.addEventListener('click',seal);
 b.querySelector('[data-whole]')?.addEventListener('click',()=>{E.back=E.step;E.step='whole';E.bad=null;E.msg='';draw();setTimeout(()=>$('#egWhole')?.focus(),30);});
 b.querySelector('[data-unwhole]')?.addEventListener('click',()=>{E.step=E.back||'name';E.bad=null;draw();});
 const w=$('#egWhole');if(w){w.oninput=()=>{E.wtext=w.value;};w.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();check();}};}
 b.querySelectorAll('.eg-num').forEach(x=>x.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();check();}});}
// ── 판정
function wrong(bad,say){E.tries++;E.miss++;E.bad=bad;E.hl=card().id;SFX.play('wrong');
 if(E.miss>=3&&help()){E.miss=0;say='세 번 엇갈렸어요 — 한 칸은 제가 채워 둘게요. 나머지는 주인님이!';}
 E.msg=say;draw();}
function help(){const c=card();
 if(E.step==='name'){const i=E.rows.findIndex((k,j)=>E.place[j]!==k&&!E.locked.has(j));if(i<0)return false;E.place[i]=E.rows[i];E.locked.add(i);return true;}
 if(E.step==='rune'){const L=[...leaves(tree(c.lhs)),...leaves(tree(c.rhs))];const i=L.findIndex((k,j)=>E.place[j]!==k&&!E.locked.has(j));if(i<0)return false;E.place[i]=L[i];E.locked.add(i);return true;}
 if(E.step==='num'){const N=[...nums(tree(c.lhs)),...nums(tree(c.rhs))];const i=N.findIndex((v,j)=>Math.abs(readNum(E.place[j])-v)>1e-9*Math.abs(v));if(i<0)return false;E.place[i]=String(N[i]);return true;}
 if(E.step==='true'){const f=E.opts.find(o=>o!==c.name&&!E.gone.has(o));if(!f)return false;E.gone.add(f);return true;}
 return false;}
function check(){const c=card();
 if(E.step==='name'){const bad=new Set(E.rows.map((k,i)=>E.place[i]===k?-1:i).filter(i=>i>=0));
  if(bad.size)return wrong(bad,E.place.filter(Boolean).length<E.rows.length?'아직 빈 칸이 있어요.':'깜박이는 칸의 기호를 다시 봐요 — 단위가 힌트예요.');
  E.tries++;E.step='rune';E.place=[];E.sel=null;E.locked=new Set();E.bad=null;E.miss=0;E.tiles=null;E.msg='이름표를 다 붙였어요! 이제 식을 새겨요.';SFX.play('confirm');return draw();}
 if(E.step==='rune'){const L=tree(c.lhs),R=tree(c.rhs),nl=leaves(L).length,all=[...leaves(L),...leaves(R)];
  if(all.some((_,i)=>!E.place[i]))return wrong(new Set(all.map((_,i)=>E.place[i]?-1:i).filter(i=>i>=0)),'빈칸이 남았어요.');
  const l2=subst(L,E.place.slice(0,nl)),r2=subst(R,E.place.slice(nl));
  const ok=(()=>{try{return Spell.same(l2,L,Object.keys(c.sym))&&Spell.same(r2,R,Object.keys(c.sym));}catch{return false;}})();
  if(!ok)return wrong(new Set(all.map((k,i)=>E.place[i]===k?-1:i).filter(i=>i>=0)),E.place.some(p=>p?.[0]==='~')?'이 식에 없는 기호가 섞였어요 — 헷갈리는 짝 카드의 기호예요.':'자리가 엇갈렸어요. 분수선 위는 「나누어지는 것」, 아래는 「나누는 것」이에요.');
  E.tries++;toRes('룬이 다 들어갔어요. 마지막으로 공명을 확인해요!');return;}
 if(E.step==='num'){const N=[...nums(tree(c.lhs)),...nums(tree(c.rhs))];const bad=new Set(N.map((v,i)=>Math.abs(readNum(E.place[i])-v)<=1e-9*Math.max(1,Math.abs(v))?-1:i).filter(i=>i>=0));
  if(bad.size)return wrong(bad,'몇 번 곱하는지(몇 자리인지) 다시 세어 봐요.');E.tries++;toRes('숫자가 맞았어요!');return;}
 if(E.step==='whole'){const eq=readWhole(c,E.wtext);if(!eq){E.bad=true;E.msg='식으로 읽을 수 없어요. 「=」 하나와 판서의 기호 글자로 적어 주세요.';SFX.play('wrong');return draw();}
  if(!holds(c,eq)){E.tries++;E.bad=true;E.hl=c.id;E.msg='값을 넣어 보니 등식이 서지 않아요. 판서의 밝아진 줄과 비교해 봐요.';SFX.play('wrong');return draw();}
  E.tries++;E.whole=true;toRes('통째로 적었는데 정확해요! 역시 주인님♪');}}
function pickTrue(i){const c=card(),o=E.opts[i];if(E.gone.has(o))return;
 if(o!==c.name){E.gone.add(o);return wrong(new Set([i]),`「${o}」는 다른 이름이에요. 룬의 낱말을 다시 봐요.`);}
 E.tries++;SFX.play('confirm');seal();}
function toRes(m){E.step='res';E.bad=null;E.msg=m;SFX.play('confirm');draw();}
// ── 새기기: 마도서에 넣고 다음 카드로
function seal(){const c=card();RPG.giveCard(c.id);const R=records.engraved||(records.engraved={});
 const r=R[c.id]||(R[c.id]={tries:0,whole:false,at:0});r.tries+=Math.max(1,E.tries);r.whole=r.whole||E.whole;r.at=r.at||Date.now();save();
 SFX.play('card');const win=E.box.querySelector('.eg-table');win?.classList.add('sealed');
 setTimeout(()=>{const nx=E.list.findIndex((x,j)=>j>E.i&&!has(x.id));if(nx>=0){E.i=nx;begin();}else finish();},900);}
function finish(){const C=(window.CONCEPTS||[]).find(x=>x.id===E.concept);
 E.box.innerHTML=`<div class="eg-win eg-end"><div class="eg-done"><small>ENGRAVED</small><h3>「${esc(C?.name||E.concept)}」 각인 완료</h3>
  <ul>${E.list.map(c=>`<li><b>${esc(c.name)}</b>${records.engraved?.[c.id]?.whole?' <em>통째로 적기</em>':''}</li>`).join('')}</ul>
  <p>마도서에 새겼어요. 이제 이 종족이 사냥터의 봉인된 둥지에서 나오기 시작해요.</p><button class="eg-go" data-x>계속 ▶</button></div></div>`;
 E.box.querySelector('[data-x]').onclick=()=>close('done');setTimeout(()=>E?.box.querySelector('[data-x]')?.focus(),50);}
function close(r){if(!E)return;const {box,prev,ok}=E;box.innerHTML='';RPG.handler=prev;E=null;ok(r);}
function keys(e){if(!E)return;if(e.target.closest?.('input'))return;
 if(RPG.isCancel(e)){e.preventDefault();close('quit');return;}
 if(E.step==='true'&&/^[1-4]$/.test(e.key)){e.preventDefault();pickTrue(+e.key-1);return;}
 if(e.key==='Enter'){e.preventDefault();const b=E.box.querySelector('[data-seal],[data-check],.eg-end [data-x]');b?.click();}}
return {open,core,isCore,done,holds,readWhole,_e:()=>E};
})();
