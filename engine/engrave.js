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
// 숫자 읽기: 위첨자 묶음(⁶, ⁻³)은 거듭제곱(^)으로 — 「10⁶」 = 10^6. 평범한 수(1000, 2100)는 그대로 둔다.
const SUP={'⁰':'0','¹':'1','²':'2','³':'3','⁴':'4','⁵':'5','⁶':'6','⁷':'7','⁸':'8','⁹':'9','⁻':'-'};
const readNum=s=>{s=String(s||'').trim().replace(/[×·]/g,'*').replace(/,/g,'').replace(/−/g,'-').replace(/[⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+/g,m=>'^'+[...m].map(c=>SUP[c]).join(''));
 if(!s)return NaN;try{return Spell.evaluate(Spell.parse(s),{});}catch{return NaN;}};
// 칸이 맞는가 — 빈칸·못 읽는 값(NaN)은 틀린 칸
const numOk=(t,v)=>Math.abs(readNum(t)-v)<=1e-9*Math.max(1,Math.abs(v));

let E=null;
// ── 화면 말(만드는 쪽 말 없이 — 제도실의 말로)
const PH={name:['기호 판별','IDENTIFY','활자를 골라, 맞는 이름표 아래 홈에 넣으세요'],rune:['조판','TYPESETTING','활자를 골라 다이 판의 빈 홈에 박으세요'],
 whole:['조판 · 직필','TYPESETTING','활자 없이, 술식을 통째로 판에 새기세요'],num:['눈금 조판','TYPESETTING','빈 눈금에 들어갈 수를 새기세요'],res:['치수 대조','INSPECTION','양변의 단위가 같은 치수인지 대조하고, 맞으면 프레스를 내리세요'],
 true:['진명 판별','TRUE NAME','판에 새겨진 특징이 가리키는 참 이름을 고르세요'],ack:['기술 전수','TRANSFER','판서를 읽고 손에 새기세요']};
const TYPE={spell:'SPELL · 술식',convert:'CONVERT · 변환',truename:'TRUE NAME · 진명',ability:'ABILITY · 능력',support:'SUPPORT · 보조'};
function phasesOf(c){return c.type==='spell'?['name','rune','res']:c.type==='convert'?['num','res']:c.type==='truename'?['true']:['ack'];}
// 도면 틀(테두리 + 구역 눈금) — 각인대·봉인 창·판서가 함께 쓴다
function sheetFrame(){const n=[1,2,3,4,5,6,7,8],a='ABCDEF'.split('');
 return `<div class="dw-paper"></div><div class="dw-frame"><div class="dw-z t">${n.map(x=>`<span>${x}</span>`).join('')}</div><div class="dw-z b">${n.map(x=>`<span>${x}</span>`).join('')}</div><div class="dw-z l">${a.map(x=>`<span>${x}</span>`).join('')}</div><div class="dw-z r">${a.map(x=>`<span>${x}</span>`).join('')}</div></div>`;}
// 프레스 정면도(외형선·숨은선·중심선·단면 해칭·치수선·지시선). 다이 판(150~650, 262~444) 위에 조판 칸이 겹친다.
function pressSvg(){const H=(x,y,w,h)=>`<rect class="o" x="${x}" y="${y}" width="${w}" height="${h}"/><rect class="h" x="${x}" y="${y}" width="${w}" height="${h}"/>`;
 const lead=(x1,y1,x2,y2,t,anchor='start')=>`<polyline class="ld" points="${x1},${y1} ${x2},${y2} ${x2+(anchor==='start'?40:-40)},${y2}"/><circle class="dot" cx="${x1}" cy="${y1}" r="2.5"/><text class="cl" x="${x2+(anchor==='start'?4:-4)}" y="${y2-5}" text-anchor="${anchor}">${t}</text>`;
 return `<svg class="eg-press-svg" viewBox="0 0 800 520" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><defs>
  <pattern id="dwH" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="7"/></pattern>
  <marker id="dwA" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,1.5 L10,5 L0,8.5z"/></marker></defs>
  ${H(70,20,660,54)}<rect class="o" x="96" y="74" width="44" height="370"/><rect class="o" x="660" y="74" width="44" height="370"/>
  <line class="c" x1="118" y1="8" x2="118" y2="490"/><line class="c" x1="682" y1="8" x2="682" y2="490"/><line class="c" x1="400" y1="4" x2="400" y2="496"/>
  
  <g class="ram"><rect class="o fill" x="386" y="100" width="28" height="88"/>${H(176,188,448,38)}<rect class="o fill" x="140" y="188" width="36" height="38"/><rect class="o fill" x="624" y="188" width="36" height="38"/><line class="o" x1="190" y1="226" x2="610" y2="226" style="stroke-width:3"/></g>
  <rect class="o fill" x="326" y="74" width="148" height="74"/><rect class="o fill" x="318" y="74" width="164" height="10"/><line class="hid" x1="340" y1="128" x2="460" y2="128"/><line class="hid" x1="340" y1="138" x2="460" y2="138"/>
  <rect class="o work" x="150" y="262" width="500" height="182"/>${H(70,444,660,40)}
  <line class="ext" x1="610" y1="226" x2="760" y2="226"/><line class="ext" x1="650" y1="262" x2="760" y2="262"/><line class="dim" x1="752" y1="228" x2="752" y2="260" marker-start="url(#dwA)" marker-end="url(#dwA)"/><text class="dt" x="758" y="248">S36</text>
  <line class="ext" x1="150" y1="488" x2="150" y2="516"/><line class="ext" x1="650" y1="488" x2="650" y2="516"/><line class="dim" x1="152" y1="508" x2="648" y2="508" marker-start="url(#dwA)" marker-end="url(#dwA)"/><text class="dt" x="400" y="503" text-anchor="middle">500 — DIE PLATE</text>
  ${lead(250,40,200,8,'① CROWN')}${lead(474,110,540,104,'② CYLINDER')}${lead(560,207,600,150,'③ RAM')}${lead(660,300,700,290,'④ COLUMN')}
 </svg>`;}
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
// 한 장마다 한 번 짓는 틀: 도면 테두리 + 프레스 정면도 + 부품표(활자) + 표제란
function shell(){const c=card(),C=(window.CONCEPTS||[]).find(x=>x.id===E.concept);
 E.box.innerHTML=`<div class="eg dw${E.codex?' codex':''}">${sheetFrame()}
  <header class="eg-top"><div class="eg-ttl"><small>RUNE PRESS<i>/</i>각인 도면<i>/</i>${esc(C?.name||E.concept)}</small><h2>${esc(c.name)}</h2></div>
   <div class="eg-phase" id="egPhase"></div>
   <div class="eg-tools"><span class="eg-count">${E.list.map((x,i)=>`<i class="${has(x.id)?'ok':i===E.i?'on':''}">${String(i+1).padStart(2,'0')}</i>`).join('')}</span><button class="dw-btn" data-codex>판서 <kbd>Tab</kbd></button><button class="dw-btn" data-x>물러나기 <kbd>Esc</kbd></button></div></header>
  <aside class="eg-codex" id="egCodex"></aside>
  <main class="eg-stage"><div class="eg-machine" id="egRing">${pressSvg()}<div class="eg-work"><div class="eg-core" id="egCore"></div></div></div><div class="eg-fx" id="egFx"></div></main>
  <footer class="eg-bottom"><div class="eg-say" id="egSay"></div><div class="eg-tray" id="egTray"></div><div class="dw-tb" id="egTB"></div></footer></div>`;
 const b=E.box;b.querySelector('[data-x]').onclick=()=>close('quit');b.querySelector('[data-codex]').onclick=toggleCodex;}
function toggleCodex(){E.codex=!E.codex;E.box.querySelector('.eg')?.classList.toggle('codex',E.codex);SFX.play('select');}
const sock=(i,p,lab,cls='')=>`<button class="eg-sock${p?' fill':''}${E.sel!=null&&!p?' ready':''}${E.bad?.has?.(i)?' bad':''}${E.locked.has(i)?' given':''}${cls}" data-slot="${i}"><b>${p?esc(lab):''}</b></button>`;
const crystal=(t,i)=>`<button class="eg-cry${E.sel===t.id?' sel':''}" data-tile="${t.id}"><small>T-${String(i+1).padStart(2,'0')}</small><span>${esc(t.label)}</span></button>`;
function draw(){const c=card(),lb=Board.labelsOf(c),[nm,en,hint]=PH[E.step]||['','',''],seq=phasesOf(c);
 const at=Math.max(0,seq.indexOf(E.step==='whole'?'rune':E.step));
 $('#egPhase').innerHTML=`<small>SHEET ${at+1} OF ${seq.length}<i>·</i>${en}</small><b>${nm}</b><div class="eg-ph-bar">${seq.map((s,i)=>`<i class="${i<at?'ok':i===at?'on':''}"></i>`).join('')}</div><p>${hint}</p>`;
 $('#egCodex').innerHTML=`<div class="dw-cap">참고 · 판서</div>`+Board.html(E.concept,{hl:E.hl,coreOnly:true});
 const ring=$('#egRing');ring.dataset.step=E.step;let core='',tray='',act='';
 if(E.step==='name'){
  core=`<div class="eg-bins">${E.rows.map((k,i)=>{const sy=c.sym[k],p=E.place[i];return `<div class="eg-bin"><div class="eg-tag"><b>${esc(sy.name||'')}</b><em>${esc(sy.unit||'무차원')}</em></div>${sock(i,p,p?c.sym[p]?.label:'')}</div>`;}).join('')}</div>`;
  tray=E.tiles.map(crystal).join('');}
 else if(E.step==='rune'){const own=Object.keys(c.sym||{}),ownL=new Set(own.map(k=>lb[k]));
  if(!E.tiles){const dec=[];for(const o of [...cardsOf(c.concept),...(c.decoy||[]).map(id=>(window.CARDS||[]).find(x=>x.id===id)).filter(Boolean)])
    for(const [k,v] of Object.entries(o.sym||{}))if(!ownL.has(v.label)&&!dec.some(d=>d.label===v.label))dec.push({id:'~'+k,label:v.label});
   E.tiles=shuffle([...own.map(k=>({id:k,label:lb[k]})),...dec.slice(0,2)]);}
  let n=0;const leaf=()=>{const i=n++,p=E.place[i];return sock(i,p,E.tiles.find(t=>t.id===p)?.label||'?',' in');};
  core=`<div class="eg-formula"><div class="bo-math">${Board.math(c.lhs,leaf)}<span class="m-eq">=</span>${Board.math(c.rhs,leaf)}</div></div>`;
  tray=E.tiles.map(crystal).join('');}
 else if(E.step==='num'){let n=0;const num=()=>{const i=n++;return `<input class="eg-num${E.bad?.has?.(i)?' bad':''}" data-num="${i}" value="${esc(E.place[i]??'')}" placeholder="?" size="6" autocomplete="off">`;};
  core=`<div class="eg-formula"><div class="bo-math">${Board.math(c.lhs,null,lb,num)}<span class="m-eq">=</span>${Board.math(c.rhs,null,lb,num)}</div><small class="eg-sub">10⁶ = 10^6 = 1e6</small></div>`;}
 else if(E.step==='true'){core=`<div class="eg-keys">${c.keys.map((k,i)=>`<span><i>${i+1}</i>${esc(k)}</span>`).join('')}</div>`;
  tray=E.opts.map((o,i)=>`<button class="eg-name${E.gone.has(o)?' gone':''}" data-opt="${i}" ${E.gone.has(o)?'disabled':''}><kbd>${i+1}</kbd>${esc(o)}</button>`).join('');}
 else if(E.step==='ack'){core=`<div class="eg-seal"><small>${esc(TYPE[c.type]||'')}</small>${(window.CARD_NAMES||{})[c.id]?`<em class="eg-tcg">「${esc(window.CARD_NAMES[c.id])}」</em>`:''}<b>${esc(c.name)}</b><p>${esc(c.effect||'')}</p></div>`;}
 else if(E.step==='whole'){core=`<div class="eg-slab${E.bad?' bad':''}"><small>직필 — ${Object.values(c.sym||{}).map(s=>esc(s.label)).join(' · ')} · 곱하기 * 또는 ×</small><input id="egWhole" placeholder="${esc(Object.values(c.sym)[0]?.label||'y')} = …" value="${esc(E.wtext||'')}" autocomplete="off" spellcheck="false"></div>`;}
 else if(E.step==='res'){const r=Spell.resonates(c),un=t=>`<i class="m-u">${esc(c.sym[t.v]?.unit||'1')}</i>`,dl=dimOf(c,c.lhs),dr=dimOf(c,c.rhs);
  const row=(side,w,tag)=>`<div class="eg-dr"><span class="eg-ds bo-math">${Board.math(side,null,lb)}</span><span class="eg-dl" style="--w:${w}%"><i></i><em>${tag}</em></span><span class="eg-du bo-math">${Board.math(side,un)}</span></div>`;
  core=`<div class="eg-dimchk${r.ok?' ok':''}">${row(c.lhs,100,'좌변')}${row(c.rhs,r.ok?100:64,'우변')}<p><b>${r.ok?'치수 일치':'치수 불일치'}</b>${esc(dl)}${r.ok?'':' ≠ '+esc(dr)}</p>
   ${c.nodim?'<small class="eg-sub">단위가 섞인 실무식 — 정해진 단위로 넣을 때만 맞는다</small>':''}</div>`;}
 $('#egCore').innerHTML=core;
 $('#egTray').innerHTML=tray?`<div class="dw-cap">부품표 · 활자</div><div class="eg-parts">${tray}</div>`:'';$('#egTray').classList.toggle('none',!tray);
 const whole=(E.step==='name'||E.step==='rune')?`<button class="dw-btn" data-whole>✍ 직필</button>`:E.step==='whole'?`<button class="dw-btn" data-unwhole>뼈대로</button>`:'';
 act=whole+(E.step==='res'||E.step==='ack'?`<button class="dw-go seal" data-seal>프레스 ▼ <kbd>Enter</kbd></button>`:E.step==='true'?'':`<button class="dw-go" data-check>새기기 <kbd>Enter</kbd></button>`);
 const C=(window.CONCEPTS||[]).find(x=>x.id===E.concept);
 $('#egTB').innerHTML=`<table><tr><th>도명</th><td colspan="3"><b>${esc(c.name)}</b></td></tr><tr><th>도번</th><td>${esc(c.id.toUpperCase())}</td><th>척도</th><td>1 : 1</td></tr>
  <tr><th>개념</th><td>${esc(C?.name||'')}</td><th>시트</th><td>${at+1} / ${seq.length}</td></tr><tr><th>검인</th><td colspan="3" class="dw-stamp" id="egStamp">${has(c.id)?'<i class="dw-st">刻印</i>':'—'}</td></tr></table><div class="eg-act" id="egAct">${act}</div>`;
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
 if(E.step==='num'){const N=[...nums(tree(c.lhs)),...nums(tree(c.rhs))];const i=N.findIndex((v,j)=>!numOk(E.place[j],v));if(i<0)return false;E.place[i]=String(N[i]);return true;}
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
 if(E.step==='num'){const N=[...nums(tree(c.lhs)),...nums(tree(c.rhs))];const bad=new Set(N.map((v,i)=>numOk(E.place[i],v)?-1:i).filter(i=>i>=0));
  if(bad.size)return wrong(bad,'몇 번 곱하는지(몇 자리인지) 다시 세어 봐요.');E.tries++;toRes('숫자가 맞았어요!');return;}
 if(E.step==='whole'){const eq=readWhole(c,E.wtext);if(!eq){E.bad=true;E.msg='식으로 읽을 수 없어요. 「=」 하나와 판서의 기호 글자로 적어 주세요.';SFX.play('wrong');return draw();}
  if(!holds(c,eq)){E.tries++;E.bad=true;E.hl=c.id;E.msg='값을 넣어 보니 등식이 서지 않아요. 판서의 밝아진 줄과 비교해 봐요.';SFX.play('vb_glitch');fx('shake');return draw();}
  E.tries++;E.whole=true;toRes('통째로 적었는데 정확해요! 역시 주인님♪');}}
function pickTrue(i){const c=card(),o=E.opts[i];if(E.gone.has(o))return;
 if(o!==c.name){E.gone.add(o);return wrong(new Set([i]),`「${o}」는 다른 이름이에요. 룬의 낱말을 다시 봐요.`);}
 E.tries++;SFX.play('confirm');seal();}
function toRes(m){E.step='res';E.bad=null;E.msg=m;SFX.play('correct');fx('surge');draw();}
// ── 프레스: 램이 내려찍고(불꽃), 표제란에 「刻印」 검인이 찍힌 뒤 카드가 밀려 나와 마도서로
function cardFace(c){const lb=Board.labelsOf(c);let f='';try{if(c.lhs)f=`<div class="bo-math">${Board.math(c.lhs,null,lb)}<span class="m-eq">=</span>${Board.math(c.rhs,null,lb)}</div>`;}catch{}
 return `<div class="eg-cardf t-${c.type}"><header><small>${esc(TYPE[c.type]||'')}</small><em>${esc(c.id.toUpperCase())}</em></header><b>${esc(c.name)}</b><div class="eg-cardf-art">${f||`<p>${esc((c.keys||[]).join(' · ')||c.effect||'')}</p>`}</div>
  <table>${Object.values(c.sym||{}).slice(0,4).map(s=>`<tr><th>${esc(s.label)}</th><td>${esc(s.name||'')}</td><td>${esc(s.unit||'')}</td></tr>`).join('')}</table>${c.note?`<em class="nt">※ ${esc(c.note)}</em>`:''}</div>`;}
// TCG 앞면이 있는 카드는 그것으로(진명은 도면 카드 그대로)
function tcg(c){return c.type!=='truename'&&typeof Battle!=="undefined"&&Battle.cardFace?Battle.cardFace(c):'';}
function getFx(c){const f=tcg(c);if(!f)return `<div class="eg-reveal">${cardFace(c)}<p>마도서에 각인했다</p></div>`;
 const r=Battle.rankOf(c),nm=(window.CARD_NAMES||{})[c.id]||c.name;
 return `<div class="eg-get r-${r.toLowerCase()}"><div class="eg-halo">${'<i></i>'.repeat(3)}</div><div class="eg-flip"><div class="eg-back"></div><div class="eg-front">${f}</div></div><p><b>${esc(r)}</b>${esc(nm)}</p><small>마도서에 각인했다</small></div>`;}
// 각인 원(fx_rune_draw): 램이 찍히는 순간 각도 마스크로 원을 그어 나가고, 카드가 나오면 카드 쪽으로 접혀 사라진다 — 색은 카드 랭크
const RUNE_C={R:'#cfd8e6',SR:'#7cc4ff',SSR:'#ffd27a',UR:'#e6c4ff'};
function runeFx(c){const rk=c.type!=='truename'&&typeof Battle!=="undefined"&&Battle.rankOf?Battle.rankOf(c):'',col=RUNE_C[rk]||'#5fe0ff',u='assets/ui-fx/fx_rune_draw.webp';
 return `<div class="eg-rune" style="--rc:${col}"><i style="-webkit-mask-image:url(${u});mask-image:url(${u})"></i><img src="${u}" alt=""></div>`;}
function seal(){if(E.sealing)return;E.sealing=true;const c=card();RPG.giveCard(c.id);const R=records.engraved||(records.engraved={});
 const r=R[c.id]||(R[c.id]={tries:0,whole:false,at:0});r.tries+=Math.max(1,E.tries);r.whole=r.whole||E.whole;r.at=r.at||Date.now();save();
 const w=E.box.querySelector('.eg');w.classList.add('sealing');SFX.play('engrave');
 setTimeout(()=>{if(!E)return;SFX.play('thud');SFX.play('vb_break');$('#egFx').innerHTML=runeFx(c)+`<div class="eg-sparks">${[...Array(16)].map(()=>`<i style="--x:${(Math.random()*2-1)*280}px;--y:${-20-Math.random()*120}px;--r:${Math.random()*180}deg"></i>`).join('')}</div>`;},300);
 setTimeout(()=>{if(!E)return;SFX.play('stamp');const st=$('#egStamp');if(st)st.innerHTML='<i class="dw-st new">刻印</i>';},800);
 setTimeout(()=>{if(!E)return;SFX.play('card');$('#egFx .eg-rune')?.classList.add('fold');$('#egFx').insertAdjacentHTML('beforeend',getFx(c));const rk=c.type!=='truename'&&typeof Battle!=="undefined"&&Battle.rankOf?Battle.rankOf(c):'';if(rk==='SSR'||rk==='UR')setTimeout(()=>E&&SFX.play('vb_combo'),520);},1050);
 setTimeout(()=>{if(!E)return;E.sealing=false;w.classList.remove('sealing');const nx=E.list.findIndex((x,j)=>j>E.i&&!has(x.id));if(nx>=0){E.i=nx;begin();}else finish();},tcg(c)?3400:2300);}
function finish(){const C=(window.CONCEPTS||[]).find(x=>x.id===E.concept);SFX.play('clear');
 E.box.innerHTML=`<div class="eg dw eg-end">${sheetFrame()}<div class="eg-done"><small>ENGRAVED</small><h3>${esc(C?.name||E.concept)}</h3>
  <div class="eg-fan">${E.list.map((c,i)=>`<div style="--i:${i};--n:${E.list.length}">${tcg(c)||cardFace(c)}${records.engraved?.[c.id]?.whole?'<i class="eg-whole-badge">직필</i>':''}</div>`).join('')}</div>
  <p>새긴 술식이 손에 익었다. 이제 사냥터에서 이 종족과 마주치면 맞설 수 있다.</p><button class="dw-go seal" data-x>계속 <kbd>Enter</kbd></button></div></div>`;
 E.box.querySelector('[data-x]').onclick=()=>close('done');setTimeout(()=>E?.box.querySelector('[data-x]')?.focus(),50);}
function close(r){if(!E)return;clearInterval(E.tw);const {box,prev,ok}=E;box.innerHTML='';RPG.handler=prev;E=null;ok(r);}
function keys(e){if(!E)return;if(e.target.closest?.('input'))return;
 if(RPG.isCancel(e)){e.preventDefault();close('quit');return;}
 if(e.key==='Tab'){e.preventDefault();toggleCodex();return;}
 if(E.step==='true'&&/^[1-4]$/.test(e.key)){e.preventDefault();pickTrue(+e.key-1);return;}
 if((E.step==='name'||E.step==='rune')&&/^[1-9]$/.test(e.key)){const t=E.tiles?.[+e.key-1];if(t){e.preventDefault();E.sel=E.sel===t.id?null:t.id;SFX.play('select');draw();}return;}
 if(e.key==='Enter'){e.preventDefault();const b=E.box.querySelector('[data-seal],[data-check],.eg-end [data-x]');b?.click();}}
return {open,core,isCore,done,holds,readWhole,sheetFrame,_e:()=>E};
})();
