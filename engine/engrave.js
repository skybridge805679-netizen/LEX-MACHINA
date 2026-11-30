'use strict';
// 각인대 — 3단 「식 읽기」의 끝, 영창 카드를 얻는 의식(학습-장치-설계 ②, 작업 계획 4-2). 맵 명령 ['engrave', 개념].
//  술식 카드: ① 기호 판별(활자 → 이름표 아래 홈) → ② 조판(황동판 뼈대의 빈 홈에 활자) → ③ 단위 검사(양변 계기) → 프레스
//  변환 카드: 빈 눈금에 수를 새긴다 → 단위 검사 · 진명 카드: 판에 새긴 특징을 보고 참 이름 고르기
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
// ── 화면 말(만드는 쪽 말 없이 — 의식의 이름으로)
const PH={name:['기호 판별','IDENTIFY','활자를 골라, 맞는 이름표 아래 홈에 넣으세요'],rune:['조판','TYPESETTING','활자를 골라 황동판의 빈 홈에 박으세요'],
 whole:['조판 · 직필','TYPESETTING','활자 없이, 술식을 통째로 판에 새기세요'],num:['눈금 조판','TYPESETTING','빈 눈금에 들어갈 수를 새기세요'],res:['단위 검사','INSPECTION','양변 계기가 같은 눈금을 가리키면 프레스를 내리세요'],
 true:['진명 판별','TRUE NAME','판에 새겨진 특징이 가리키는 참 이름을 고르세요'],ack:['기술 전수','TRANSFER','판서를 읽고 손에 새기세요']};
const TYPE={spell:'SPELL · 술식',convert:'CONVERT · 변환',truename:'TRUE NAME · 진명',ability:'ABILITY · 능력',support:'SUPPORT · 보조'};
function phasesOf(c){return c.type==='spell'?['name','rune','res']:c.type==='convert'?['num','res']:c.type==='truename'?['true']:['ack'];}
// 룬 프레스 계기: 0~1 → 바늘(압력계 하나 — 단계가 오를수록 압이 찬다)
function gauge(v,label,cls=''){const a=-120+240*Math.max(0,Math.min(1,v));const tk=[...Array(13)].map((_,i)=>{const t=(-120+i*20-90)*Math.PI/180,r1=i%3?40:35;return `<line x1="${50+Math.cos(t)*r1}" y1="${50+Math.sin(t)*r1}" x2="${50+Math.cos(t)*44}" y2="${50+Math.sin(t)*44}"/>`;}).join('');
 return `<div class="eg-dial ${cls}"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="47" class="rim"/><circle cx="50" cy="50" r="44" class="face"/><path class="red" d="M${50+Math.cos(30*Math.PI/180)*42} ${50+Math.sin(30*Math.PI/180)*42} A42 42 0 0 1 ${50+Math.cos(60*Math.PI/180)*42} ${50+Math.sin(60*Math.PI/180)*42}"/>${tk}
  <g class="ndl" style="--a:${a}deg"><line x1="50" y1="56" x2="50" y2="12"/></g><circle cx="50" cy="50" r="4" class="hub"/></svg><small>${label}</small></div>`;}
// ── 여는 곳
function open(concept){return new Promise(ok=>{
 const list=core(concept);if(!list.length){toast('새길 카드가 없는 개념이에요');return ok('none');}
 const box=RPG.layer(),prev=RPG.handler;
 E={concept,list,i:list.findIndex(c=>!has(c.id)),box,prev,ok,step:null,miss:0,tries:0,place:[],sel:null,locked:new Set(),hl:null,whole:false,codex:true};
 if(E.i<0)E.i=0;
 RPG.handler=keys;SFX.play('hum');begin();});}
function begin(){const c=E.list[E.i];E.miss=0;E.tries=0;E.place=[];E.sel=null;E.locked=new Set();E.whole=false;E.hl=null;E.msg='';E.typed='';E.tiles=null;E.bad=null;
 E.step=phasesOf(c)[0];
 if(E.step==='name'){E.rows=shuffle(Object.keys(c.sym||{}));E.tiles=shuffle(Object.keys(c.sym||{})).map(k=>({id:k,label:c.sym[k].label}));}
 if(E.step==='true')E.opts=shuffle([c.name,...(c.fake||[])].slice(0,4)),E.gone=new Set();
 E.msg={name:'활자 상자를 열었어요. 각 기호가 무슨 뜻인지 이름표부터 맞춰요.',num:'변환 술식은 「몇 번 곱하나」가 전부예요.',true:'이름을 바르게 부르면 진명이 응답해요.',ack:'이건 손에 익히는 기술이에요.'}[E.step]||'';
 shell();draw();}
function card(){return E.list[E.i];}
// 한 장마다 한 번 짓는 틀: 룬 프레스(유압 머리·버니어 눈금·황동판·압력계) + 활자 상자
function shell(){const c=card(),C=(window.CONCEPTS||[]).find(x=>x.id===E.concept);
 E.box.innerHTML=`<div class="eg${E.codex?' codex':''}">
  <div class="eg-veil"></div>
  <header class="eg-top"><div class="eg-ttl"><small>RUNE ENGRAVING<i>◆</i>${esc(C?.name||E.concept)}</small><h2>${esc(c.name)}</h2><span class="eg-type">${TYPE[c.type]||''}</span></div>
   <div class="eg-phase" id="egPhase"></div>
   <div class="eg-tools"><span class="eg-count">${E.list.map((x,i)=>`<i class="${has(x.id)?'ok':i===E.i?'on':''}"></i>`).join('')}</span><button class="eg-tool" data-codex>판서 <kbd>Tab</kbd></button><button class="eg-tool" data-x>물러나기 <kbd>Esc</kbd></button></div></header>
  <aside class="eg-codex" id="egCodex"></aside>
  <main class="eg-stage"><div class="eg-press" id="egRing">
   <div class="eg-headu"><i class="pis l"></i><i class="pis r"></i><div class="eg-ram"><span>RUNE PRESS</span><b>MK-II · 20 kN</b></div><div id="egGauge"></div></div>
   <div class="eg-bed"><div class="eg-rule t"></div><div class="eg-rule l"></div><div class="eg-plate"><i class="scr a"></i><i class="scr b"></i><i class="scr c"></i><i class="scr d"></i><div class="eg-core" id="egCore"></div></div></div>
  </div><div class="eg-fx" id="egFx"></div></main>
  <footer class="eg-bottom"><div class="eg-say" id="egSay"></div><div class="eg-tray" id="egTray"></div><div class="eg-act" id="egAct"></div></footer>
  </div>`;
 const b=E.box;b.querySelector('[data-x]').onclick=()=>close('quit');b.querySelector('[data-codex]').onclick=toggleCodex;}
function toggleCodex(){E.codex=!E.codex;E.box.querySelector('.eg')?.classList.toggle('codex',E.codex);SFX.play('select');}
const sock=(i,p,lab,cls='')=>`<button class="eg-sock${p?' fill':''}${E.sel!=null&&!p?' ready':''}${E.bad?.has?.(i)?' bad':''}${E.locked.has(i)?' given':''}${cls}" data-slot="${i}"><b>${p?esc(lab):''}</b></button>`;
const crystal=t=>`<button class="eg-cry${E.sel===t.id?' sel':''}" data-tile="${t.id}"><span>${esc(t.label)}</span></button>`;
function draw(){const c=card(),lb=Board.labelsOf(c),[nm,en,hint]=PH[E.step]||['','',''],seq=phasesOf(c);
 const at=Math.max(0,seq.indexOf(E.step==='whole'?'rune':E.step));
 $('#egPhase').innerHTML=`<div class="eg-ph-n"><small>PHASE ${String(at+1).padStart(2,'0')} / ${String(seq.length).padStart(2,'0')} · ${en}</small><b>${nm}</b></div><div class="eg-ph-bar">${seq.map((s,i)=>`<i class="${i<at?'ok':i===at?'on':''}"></i>`).join('')}</div><p>${hint}</p>`;
 $('#egCodex').innerHTML=Board.html(E.concept,{hl:E.hl,coreOnly:true});
 const ring=$('#egRing');ring.dataset.step=E.step;let core='',tray='',act='';
 if(E.step==='name'){
  core=`<div class="eg-bins">${E.rows.map((k,i)=>{const sy=c.sym[k],p=E.place[i];return `<div class="eg-bin"><div class="eg-tag"><b>${esc(sy.name||'')}</b><em>${esc(sy.unit||'무차원')}</em></div>${sock(i,p,p?c.sym[p]?.label:'')}</div>`;}).join('')}</div>`;
  tray=E.tiles.map(crystal).join('');}
 else if(E.step==='rune'){const own=Object.keys(c.sym||{}),ownL=new Set(own.map(k=>lb[k]));
  if(!E.tiles||E.tiles.some(t=>!own.includes(t.id)&&t.id[0]!=='~')){const dec=[];for(const o of [...cardsOf(c.concept),...(c.decoy||[]).map(id=>(window.CARDS||[]).find(x=>x.id===id)).filter(Boolean)])
    for(const [k,v] of Object.entries(o.sym||{}))if(!ownL.has(v.label)&&!dec.some(d=>d.label===v.label))dec.push({id:'~'+k,label:v.label});
   E.tiles=shuffle([...own.map(k=>({id:k,label:lb[k]})),...dec.slice(0,2)]);}
  let n=0;const leaf=()=>{const i=n++,p=E.place[i];return sock(i,p,E.tiles.find(t=>t.id===p)?.label||'?',' in');};
  core=`<div class="eg-formula"><div class="bo-math">${Board.math(c.lhs,leaf)}<span class="m-eq">=</span>${Board.math(c.rhs,leaf)}</div></div>`;
  tray=E.tiles.map(crystal).join('');}
 else if(E.step==='num'){let n=0;const num=()=>{const i=n++;return `<input class="eg-num${E.bad?.has?.(i)?' bad':''}" data-num="${i}" value="${esc(E.place[i]??'')}" placeholder="?" size="6" autocomplete="off">`;};
  core=`<div class="eg-formula"><div class="bo-math">${Board.math(c.lhs,null,lb,num)}<span class="m-eq">=</span>${Board.math(c.rhs,null,lb,num)}</div><small class="eg-sub">10⁶ = 10^6 = 1e6</small></div>`;}
 else if(E.step==='true'){core=`<div class="eg-keys">${c.keys.map(k=>`<span>${esc(k)}</span>`).join('')}</div>`;
  tray=E.opts.map((o,i)=>`<button class="eg-name${E.gone.has(o)?' gone':''}${E.bad?.has?.(i)&&E.gone.has(o)?' bad':''}" data-opt="${i}" ${E.gone.has(o)?'disabled':''}><kbd>${i+1}</kbd>${esc(o)}</button>`).join('');}
 else if(E.step==='ack'){core=`<div class="eg-seal big"><small>${esc(TYPE[c.type]||'')}</small><b>${esc(c.name)}</b><p>${esc(c.effect||'')}</p></div>`;}
 else if(E.step==='whole'){core=`<div class="eg-slab${E.bad?' bad':''}"><small>직필 — ${Object.values(c.sym||{}).map(s=>esc(s.label)).join(' · ')} · 곱하기 * 또는 ×</small><input id="egWhole" placeholder="${esc(Object.values(c.sym)[0]?.label||'y')} = …" value="${esc(E.wtext||'')}" autocomplete="off" spellcheck="false"></div>`;}
 else if(E.step==='res'){const r=Spell.resonates(c),un=t=>`<i class="m-u">${esc(c.sym[t.v]?.unit||'1')}</i>`,dl=dimOf(c,c.lhs),dr=dimOf(c,c.rhs);
  const pos=d=>{const h=[...String(d)].reduce((s,ch)=>s*31+ch.charCodeAt(0)>>>0,7);return .15+(h%70)/100;};
  core=`<div class="eg-formula"><div class="bo-math">${Board.math(c.lhs,null,lb)}<span class="m-eq">=</span>${Board.math(c.rhs,null,lb)}</div></div>
   <div class="eg-inspect${r.ok?' ok':''}">${gauge(pos(dl),`<span class="bo-math">${Board.math(c.lhs,un)}</span>`,'l')}
    <div class="eg-verdict"><b>${r.ok?'일치':'불일치'}</b><small>${esc(dl)}${r.ok?'':' ≠ '+esc(dr)}</small></div>${gauge(pos(dr),`<span class="bo-math">${Board.math(c.rhs,un)}</span>`,'r')}</div>
   ${c.nodim?'<small class="eg-sub">단위가 섞인 실무식 — 정해진 단위로 넣을 때만 맞는다</small>':''}`;}
 $('#egCore').innerHTML=core;
 $('#egGauge').innerHTML=gauge(E.step==='res'||E.step==='ack'||E.step==='true'?1:(at/seq.length+(E.place.filter(Boolean).length?.12:0)),'PRESSURE','main');
 $('#egTray').innerHTML=tray;$('#egTray').classList.toggle('none',!tray);
 const whole=(E.step==='name'||E.step==='rune')?`<button class="eg-btn ghost" data-whole>✍ 직필</button>`:E.step==='whole'?`<button class="eg-btn ghost" data-unwhole>뼈대로</button>`:'';
 act=whole+(E.step==='res'||E.step==='ack'?`<button class="eg-btn seal" data-seal>프레스 ▼ <kbd>Enter</kbd></button>`:E.step==='true'?'':`<button class="eg-btn" data-check>새기기 <kbd>Enter</kbd></button>`);
 $('#egAct').innerHTML=act;
 say();wire();}
// 오르페이아 통신 — 새 말만 한 글자씩
function say(){const el=$('#egSay');if(!el)return;const m=E.msg||'판서는 왼쪽에 그대로 있어요, 주인님.';
 el.innerHTML=`<i>◈</i><b>ORPHEIA</b><span></span>`;const sp=el.querySelector('span');
 if(E.typed===m){sp.textContent=m;return;}E.typed=m;let k=0;clearInterval(E.tw);E.tw=setInterval(()=>{if(!sp.isConnected)return clearInterval(E.tw);sp.textContent=m.slice(0,++k);if(k>=m.length)clearInterval(E.tw);},18);}
function fx(kind){const w=E.box.querySelector('.eg');if(!w)return;w.classList.remove(kind);void w.offsetWidth;w.classList.add(kind);setTimeout(()=>w.classList.remove(kind),700);}
function wire(){const b=E.box;
 b.querySelectorAll('[data-tile]').forEach(x=>x.onclick=()=>{E.sel=E.sel===x.dataset.tile?null:x.dataset.tile;SFX.play('select');draw();});
 b.querySelectorAll('[data-slot]').forEach(x=>x.onclick=()=>{const i=+x.dataset.slot;if(E.locked.has(i))return;
  if(E.sel!=null){E.place[i]=E.sel;if(E.step==='name')E.sel=null;SFX.play('stamp');}else if(E.place[i]){E.place[i]=undefined;SFX.play('select');}E.bad=null;draw();});
 b.querySelectorAll('[data-num]').forEach(x=>x.oninput=()=>{E.place[+x.dataset.num]=x.value;});
 b.querySelectorAll('[data-opt]').forEach(x=>x.onclick=()=>pickTrue(+x.dataset.opt));
 b.querySelector('[data-check]')?.addEventListener('click',check);
 b.querySelector('[data-seal]')?.addEventListener('click',seal);
 b.querySelector('[data-whole]')?.addEventListener('click',()=>{E.back=E.step;E.step='whole';E.bad=null;E.msg='뼈대 없이 가시겠다고요? 후후, 보여 주세요.';draw();setTimeout(()=>$('#egWhole')?.focus(),30);});
 b.querySelector('[data-unwhole]')?.addEventListener('click',()=>{E.step=E.back||'name';E.bad=null;draw();});
 const w=$('#egWhole');if(w){w.oninput=()=>{E.wtext=w.value;};w.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();check();}};}
 b.querySelectorAll('.eg-num').forEach(x=>x.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();check();}});}
// ── 판정
function wrong(bad,say){E.tries++;E.miss++;E.bad=bad;E.hl=card().id;SFX.play('vb_glitch');fx('shake');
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
  E.tries++;E.step='rune';E.place=[];E.sel=null;E.locked=new Set();E.bad=null;E.miss=0;E.tiles=null;E.msg='이름표가 다 맞았어요. 이제 판에 조판해요!';SFX.play('correct');fx('surge');return draw();}
 if(E.step==='rune'){const L=tree(c.lhs),R=tree(c.rhs),nl=leaves(L).length,all=[...leaves(L),...leaves(R)];
  if(all.some((_,i)=>!E.place[i]))return wrong(new Set(all.map((_,i)=>E.place[i]?-1:i).filter(i=>i>=0)),'빈칸이 남았어요.');
  const l2=subst(L,E.place.slice(0,nl)),r2=subst(R,E.place.slice(nl));
  const ok=(()=>{try{return Spell.same(l2,L,Object.keys(c.sym))&&Spell.same(r2,R,Object.keys(c.sym));}catch{return false;}})();
  if(!ok)return wrong(new Set(all.map((k,i)=>E.place[i]===k?-1:i).filter(i=>i>=0)),E.place.some(p=>p?.[0]==='~')?'이 술식에 없는 활자가 섞였어요 — 헷갈리는 짝 카드의 활자예요.':'자리가 엇갈렸어요. 분수선 위는 「나누어지는 것」, 아래는 「나누는 것」이에요.');
  E.tries++;toRes('활자가 다 박혔어요. 마지막으로 단위를 검사해요!');return;}
 if(E.step==='num'){const N=[...nums(tree(c.lhs)),...nums(tree(c.rhs))];const bad=new Set(N.map((v,i)=>Math.abs(readNum(E.place[i])-v)<=1e-9*Math.max(1,Math.abs(v))?-1:i).filter(i=>i>=0));
  if(bad.size)return wrong(bad,'몇 번 곱하는지(몇 자리인지) 다시 세어 봐요.');E.tries++;toRes('숫자가 맞았어요!');return;}
 if(E.step==='whole'){const eq=readWhole(c,E.wtext);if(!eq){E.bad=true;E.msg='식으로 읽을 수 없어요. 「=」 하나와 판서의 기호 글자로 적어 주세요.';SFX.play('wrong');return draw();}
  if(!holds(c,eq)){E.tries++;E.bad=true;E.hl=c.id;E.msg='값을 넣어 보니 등식이 서지 않아요. 판서의 밝아진 줄과 비교해 봐요.';SFX.play('vb_glitch');fx('shake');return draw();}
  E.tries++;E.whole=true;toRes('통째로 적었는데 정확해요! 역시 주인님♪');}}
function pickTrue(i){const c=card(),o=E.opts[i];if(E.gone.has(o))return;
 if(o!==c.name){E.gone.add(o);return wrong(new Set([i]),`「${o}」는 다른 이름이에요. 룬의 낱말을 다시 봐요.`);}
 E.tries++;SFX.play('confirm');seal();}
function toRes(m){E.step='res';E.bad=null;E.msg=m;SFX.play('correct');fx('surge');draw();}
// ── 프레스: 램이 내려찍고(불꽃·증기), 판이 달아오른 뒤 카드가 밀려 나와 마도서로
function cardFace(c){const lb=Board.labelsOf(c);let f='';try{if(c.lhs)f=`<div class="bo-math">${Board.math(c.lhs,null,lb)}<span class="m-eq">=</span>${Board.math(c.rhs,null,lb)}</div>`;}catch{}
 return `<div class="eg-cardf t-${c.type}"><small>${esc(TYPE[c.type]||'')}</small><b>${esc(c.name)}</b><div class="eg-cardf-art">${f||`<p>${esc((c.keys||[]).join(' · ')||c.effect||'')}</p>`}</div><em>${esc(c.note||'')}</em></div>`;}
function seal(){if(E.sealing)return;E.sealing=true;const c=card();RPG.giveCard(c.id);const R=records.engraved||(records.engraved={});
 const r=R[c.id]||(R[c.id]={tries:0,whole:false,at:0});r.tries+=Math.max(1,E.tries);r.whole=r.whole||E.whole;r.at=r.at||Date.now();save();
 const w=E.box.querySelector('.eg');w.classList.add('sealing');SFX.play('vb_go');
 setTimeout(()=>{if(!E)return;SFX.play('vb_break');SFX.play('thud');$('#egFx').innerHTML=`<div class="eg-sparks">${[...Array(18)].map((_,i)=>`<i style="--x:${(Math.random()*2-1)*260}px;--y:${-40-Math.random()*160}px;--d:${Math.random()*.15}s"></i>`).join('')}</div><div class="eg-steam l"></div><div class="eg-steam r"></div>`;},330);
 setTimeout(()=>{if(!E)return;SFX.play('card');$('#egFx').insertAdjacentHTML('beforeend',`<div class="eg-reveal">${cardFace(c)}<p>마도서에 각인했다</p></div>`);},900);
 setTimeout(()=>{if(!E)return;E.sealing=false;w.classList.remove('sealing');const nx=E.list.findIndex((x,j)=>j>E.i&&!has(x.id));if(nx>=0){E.i=nx;begin();}else finish();},2100);}
function finish(){const C=(window.CONCEPTS||[]).find(x=>x.id===E.concept);SFX.play('clear');
 E.box.innerHTML=`<div class="eg eg-end"><div class="eg-veil"></div><div class="eg-done"><small>ENGRAVED</small><h3>${esc(C?.name||E.concept)}</h3>
  <div class="eg-fan">${E.list.map((c,i)=>`<div style="--i:${i};--n:${E.list.length}">${cardFace(c)}${records.engraved?.[c.id]?.whole?'<i class="eg-whole-badge">직필</i>':''}</div>`).join('')}</div>
  <p>봉인된 둥지의 룬이 풀렸다. 이 종족이 사냥터에 나오기 시작한다.</p><button class="eg-btn seal" data-x>계속 <kbd>Enter</kbd></button></div></div>`;
 E.box.querySelector('[data-x]').onclick=()=>close('done');setTimeout(()=>E?.box.querySelector('[data-x]')?.focus(),50);}
function close(r){if(!E)return;clearInterval(E.tw);const {box,prev,ok}=E;box.innerHTML='';RPG.handler=prev;E=null;ok(r);}
function keys(e){if(!E)return;if(e.target.closest?.('input'))return;
 if(RPG.isCancel(e)){e.preventDefault();close('quit');return;}
 if(e.key==='Tab'){e.preventDefault();toggleCodex();return;}
 if(E.step==='true'&&/^[1-4]$/.test(e.key)){e.preventDefault();pickTrue(+e.key-1);return;}
 if((E.step==='name'||E.step==='rune')&&/^[1-9]$/.test(e.key)){const t=E.tiles?.[+e.key-1];if(t){e.preventDefault();E.sel=E.sel===t.id?null:t.id;SFX.play('select');draw();}return;}
 if(e.key==='Enter'){e.preventDefault();const b=E.box.querySelector('[data-seal],[data-check],.eg-end [data-x]');b?.click();}}
return {open,core,isCore,done,holds,readWhole,_e:()=>E};
})();
