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
// ── 화면 말(만드는 쪽 말 없이 — 의식의 이름으로)
const PH={name:['이름의 계약','NAMING','기호 결정을 골라, 그 뜻이 새겨진 고리에 끼우세요'],rune:['술식 각인','INSCRIPTION','결정을 골라 마법진 한가운데 소켓에 새기세요'],
 whole:['술식 각인 · 직필','INSCRIPTION','뼈대 없이, 술식을 통째로 써 넣으세요'],num:['수치 각인','INSCRIPTION','빈 눈금에 들어갈 수를 새기세요'],res:['차원 공명','RESONANCE','양변의 단위가 같은 소리로 울리는지 확인하고 봉인하세요'],
 true:['진명 호출','TRUE NAME','룬이 가리키는 참 이름을 부르세요'],ack:['기술 전수','TRANSFER','판서를 읽고 손에 새기세요']};
const TYPE={spell:'SPELL · 술식',convert:'CONVERT · 변환',truename:'TRUE NAME · 진명',ability:'ABILITY · 능력',support:'SUPPORT · 보조'};
function phasesOf(c){return c.type==='spell'?['name','rune','res']:c.type==='convert'?['num','res']:c.type==='truename'?['true']:['ack'];}
// 마법진: 카드 자신의 술식을 둘레에 새긴다
function circleSvg(c){const lb=Board.labelsOf(c);let f=c.name;try{if(c.lhs)f=Spell.pretty(c.lhs,lb)+' = '+Spell.pretty(c.rhs,lb);}catch{}
 let ins='';while(ins.length<170)ins+=` ${f}  ✦  ${c.name}  ✦ `;
 const R='ΣΔΩπτσμρηθλω∫∂√∞ΦΨ';let r2='';while(r2.length<90)r2+=R;r2=[...r2].join(' ');
 const tk=[...Array(144)].map((_,i)=>{const a=i*2.5*Math.PI/180,r1=i%12?468:452;return `<line x1="${500+Math.cos(a)*r1}" y1="${500+Math.sin(a)*r1}" x2="${500+Math.cos(a)*482}" y2="${500+Math.sin(a)*482}"/>`;}).join('');
 const gear=[...Array(36)].map((_,i)=>`<rect x="493" y="112" width="14" height="18" transform="rotate(${i*10} 500 500)"/>`).join('');
 const P=(r,n,o=0)=>[...Array(n)].map((_,i)=>{const a=(i/n*360+o-90)*Math.PI/180;return `${500+Math.cos(a)*r},${500+Math.sin(a)*r}`;}).join(' ');
 const cp=(r)=>`M500,500 m-${r},0 a${r},${r} 0 1,1 ${2*r},0 a${r},${r} 0 1,1 -${2*r},0`;
 return `<svg class="eg-circle" viewBox="0 0 1000 1000" aria-hidden="true"><defs><path id="egP1" d="${cp(430)}"/><path id="egP2" d="${cp(318)}"/>
  <radialGradient id="egGlowG"><stop offset="0" stop-color="#4fd8ff" stop-opacity=".35"/><stop offset=".6" stop-color="#4fd8ff" stop-opacity=".06"/><stop offset="1" stop-color="#4fd8ff" stop-opacity="0"/></radialGradient></defs>
  <circle class="glow" cx="500" cy="500" r="300" fill="url(#egGlowG)"/>
  <g class="r1"><circle cx="500" cy="500" r="486"/><circle cx="500" cy="500" r="446"/>${tk}<text class="ins"><textPath href="#egP1">${esc(ins)}</textPath></text><circle cx="500" cy="500" r="412"/></g>
  <g class="r2">${gear}<circle cx="500" cy="500" r="380" stroke-dasharray="2 10"/><polygon points="${P(380,3)}"/><polygon points="${P(380,3,60)}"/></g>
  <g class="r3"><circle cx="500" cy="500" r="340"/><text class="rn"><textPath href="#egP2">${r2}</textPath></text><circle cx="500" cy="500" r="296"/><polygon points="${P(296,6)}"/></g>
  <g class="r4"><circle cx="500" cy="500" r="200" stroke-dasharray="40 14"/><polygon points="${P(200,4,45)}"/></g></svg>`;}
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
 E.msg={name:'이 술식의 기호들이에요. 각자 무슨 뜻인지부터 묶어 둬요.',num:'변환 술식은 「몇 번 곱하나」가 전부예요.',true:'이름을 바르게 부르면 진명이 응답해요.',ack:'이건 손에 익히는 기술이에요.'}[E.step]||'';
 shell();draw();}
function card(){return E.list[E.i];}
// 한 장마다 한 번 짓는 틀(마법진은 계속 돈다)
function shell(){const c=card(),C=(window.CONCEPTS||[]).find(x=>x.id===E.concept);
 E.box.innerHTML=`<div class="eg${E.codex?' codex':''}">
  <div class="eg-veil"></div>
  <header class="eg-top"><div class="eg-ttl"><small>RUNE ENGRAVING<i>◆</i>${esc(C?.name||E.concept)}</small><h2>${esc(c.name)}</h2><span class="eg-type">${TYPE[c.type]||''}</span></div>
   <div class="eg-phase" id="egPhase"></div>
   <div class="eg-tools"><span class="eg-count">${E.list.map((x,i)=>`<i class="${has(x.id)?'ok':i===E.i?'on':''}"></i>`).join('')}</span><button class="eg-tool" data-codex>판서 <kbd>Tab</kbd></button><button class="eg-tool" data-x>물러나기 <kbd>Esc</kbd></button></div></header>
  <aside class="eg-codex" id="egCodex"></aside>
  <main class="eg-stage"><div class="eg-ring" id="egRing">${circleSvg(c)}<div class="eg-core" id="egCore"></div></div><div class="eg-fx" id="egFx"></div></main>
  <footer class="eg-bottom"><div class="eg-say" id="egSay"></div><div class="eg-tray" id="egTray"></div><div class="eg-act" id="egAct"></div></footer>
  </div>`;
 const b=E.box;b.querySelector('[data-x]').onclick=()=>close('quit');b.querySelector('[data-codex]').onclick=toggleCodex;}
function toggleCodex(){E.codex=!E.codex;E.box.querySelector('.eg')?.classList.toggle('codex',E.codex);SFX.play('select');}
const sock=(i,p,lab,cls='')=>`<button class="eg-sock${p?' fill':''}${E.sel!=null&&!p?' ready':''}${E.bad?.has?.(i)?' bad':''}${E.locked.has(i)?' given':''}${cls}" data-slot="${i}"><b>${p?esc(lab):''}</b></button>`;
const crystal=t=>`<button class="eg-cry${E.sel===t.id?' sel':''}" data-tile="${t.id}"><span>${esc(t.label)}</span></button>`;
// 차원을 파형으로: 같은 차원이면 같은 물결
function wave(d,cls){const h=[...String(d)].reduce((s,ch)=>s+ch.charCodeAt(0),0),f=2+h%5,a=10+h%7;let p='';for(let x=0;x<=240;x+=4)p+=`${x?'L':'M'}${x},${30+Math.sin(x/240*Math.PI*2*f)*a}`;return `<path class="${cls}" d="${p}"/>`;}
function draw(){const c=card(),lb=Board.labelsOf(c),[nm,en,hint]=PH[E.step]||['','',''],seq=phasesOf(c);
 const at=Math.max(0,seq.indexOf(E.step==='whole'?'rune':E.step));
 $('#egPhase').innerHTML=`<div class="eg-ph-n"><small>PHASE ${String(at+1).padStart(2,'0')} / ${String(seq.length).padStart(2,'0')} · ${en}</small><b>${nm}</b></div><div class="eg-ph-bar">${seq.map((s,i)=>`<i class="${i<at?'ok':i===at?'on':''}"></i>`).join('')}</div><p>${hint}</p>`;
 $('#egCodex').innerHTML=Board.html(E.concept,{hl:E.hl,coreOnly:true});
 const ring=$('#egRing');ring.dataset.step=E.step;let core='',tray='',act='';
 if(E.step==='name'){const n=E.rows.length;
  const pos=E.rows.map((_,i)=>{const a=(i/n*360-90+(n===2?90:0))*Math.PI/180;return [50+Math.cos(a)*38,50+Math.sin(a)*38];});
  core=`<svg class="eg-links" viewBox="0 0 100 100">${pos.map(([x,y],i)=>`<line x1="50" y1="50" x2="${x}" y2="${y}" class="${E.place[i]?'lit':''}"/>`).join('')}</svg>
   <div class="eg-seal"><small>${esc(TYPE[c.type]||'')}</small><b>${esc(c.name)}</b></div>
   ${E.rows.map((k,i)=>{const s=c.sym[k],[x,y]=pos[i],p=E.place[i];return `<div class="eg-node${y<50?' up':''}" style="left:${x}%;top:${y}%">${sock(i,p,p?c.sym[p]?.label:'')}<div class="eg-plate"><b>${esc(s.name||'')}</b><em>${esc(s.unit||'무차원')}</em></div></div>`;}).join('')}`;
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
  core=`<div class="eg-formula lit"><div class="bo-math">${Board.math(c.lhs,null,lb)}<span class="m-eq">=</span>${Board.math(c.rhs,null,lb)}</div></div>
   <div class="eg-reso${r.ok?' ok':''}"><div class="eg-u"><div class="bo-math">${Board.math(c.lhs,un)}</div></div>
    <svg viewBox="0 0 240 60" class="eg-wave">${wave(dl,'a')}${wave(dr,'b')}</svg><div class="eg-u"><div class="bo-math">${Board.math(c.rhs,un)}</div></div>
    <p><b>${r.ok?'≡ RESONANCE':'≠ DISSONANCE'}</b>${esc(dl)}${r.ok?'':' ≠ '+esc(dr)}</p></div>
   ${c.nodim?'<small class="eg-sub">단위가 섞인 실무식 — 정해진 단위로 넣을 때만 맞는다</small>':''}`;}
 $('#egCore').innerHTML=core;
 $('#egTray').innerHTML=tray;$('#egTray').classList.toggle('none',!tray);
 const whole=(E.step==='name'||E.step==='rune')?`<button class="eg-btn ghost" data-whole>✍ 직필</button>`:E.step==='whole'?`<button class="eg-btn ghost" data-unwhole>뼈대로</button>`:'';
 act=whole+(E.step==='res'||E.step==='ack'?`<button class="eg-btn seal" data-seal>봉인 <kbd>Enter</kbd></button>`:E.step==='true'?'':`<button class="eg-btn" data-check>새기기 <kbd>Enter</kbd></button>`);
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
  E.tries++;E.step='rune';E.place=[];E.sel=null;E.locked=new Set();E.bad=null;E.miss=0;E.tiles=null;E.msg='이름이 묶였어요. 이제 술식을 새겨요!';SFX.play('correct');fx('surge');return draw();}
 if(E.step==='rune'){const L=tree(c.lhs),R=tree(c.rhs),nl=leaves(L).length,all=[...leaves(L),...leaves(R)];
  if(all.some((_,i)=>!E.place[i]))return wrong(new Set(all.map((_,i)=>E.place[i]?-1:i).filter(i=>i>=0)),'빈칸이 남았어요.');
  const l2=subst(L,E.place.slice(0,nl)),r2=subst(R,E.place.slice(nl));
  const ok=(()=>{try{return Spell.same(l2,L,Object.keys(c.sym))&&Spell.same(r2,R,Object.keys(c.sym));}catch{return false;}})();
  if(!ok)return wrong(new Set(all.map((k,i)=>E.place[i]===k?-1:i).filter(i=>i>=0)),E.place.some(p=>p?.[0]==='~')?'이 식에 없는 기호가 섞였어요 — 헷갈리는 짝 카드의 기호예요.':'자리가 엇갈렸어요. 분수선 위는 「나누어지는 것」, 아래는 「나누는 것」이에요.');
  E.tries++;toRes('룬이 다 들어갔어요. 마지막으로 공명을 확인해요!');return;}
 if(E.step==='num'){const N=[...nums(tree(c.lhs)),...nums(tree(c.rhs))];const bad=new Set(N.map((v,i)=>Math.abs(readNum(E.place[i])-v)<=1e-9*Math.max(1,Math.abs(v))?-1:i).filter(i=>i>=0));
  if(bad.size)return wrong(bad,'몇 번 곱하는지(몇 자리인지) 다시 세어 봐요.');E.tries++;toRes('숫자가 맞았어요!');return;}
 if(E.step==='whole'){const eq=readWhole(c,E.wtext);if(!eq){E.bad=true;E.msg='식으로 읽을 수 없어요. 「=」 하나와 판서의 기호 글자로 적어 주세요.';SFX.play('wrong');return draw();}
  if(!holds(c,eq)){E.tries++;E.bad=true;E.hl=c.id;E.msg='값을 넣어 보니 등식이 서지 않아요. 판서의 밝아진 줄과 비교해 봐요.';SFX.play('vb_glitch');fx('shake');return draw();}
  E.tries++;E.whole=true;toRes('통째로 적었는데 정확해요! 역시 주인님♪');}}
function pickTrue(i){const c=card(),o=E.opts[i];if(E.gone.has(o))return;
 if(o!==c.name){E.gone.add(o);return wrong(new Set([i]),`「${o}」는 다른 이름이에요. 룬의 낱말을 다시 봐요.`);}
 E.tries++;SFX.play('confirm');seal();}
function toRes(m){E.step='res';E.bad=null;E.msg=m;SFX.play('correct');fx('surge');draw();}
// ── 봉인: 마법진이 폭주하고, 카드가 튀어나와 마도서로
function cardFace(c){const lb=Board.labelsOf(c);let f='';try{if(c.lhs)f=`<div class="bo-math">${Board.math(c.lhs,null,lb)}<span class="m-eq">=</span>${Board.math(c.rhs,null,lb)}</div>`;}catch{}
 return `<div class="eg-cardf t-${c.type}"><small>${esc(TYPE[c.type]||'')}</small><b>${esc(c.name)}</b><div class="eg-cardf-art">${f||`<p>${esc((c.keys||[]).join(' · ')||c.effect||'')}</p>`}</div><em>${esc(c.note||'')}</em></div>`;}
function seal(){if(E.sealing)return;E.sealing=true;const c=card();RPG.giveCard(c.id);const R=records.engraved||(records.engraved={});
 const r=R[c.id]||(R[c.id]={tries:0,whole:false,at:0});r.tries+=Math.max(1,E.tries);r.whole=r.whole||E.whole;r.at=r.at||Date.now();save();
 const w=E.box.querySelector('.eg');w.classList.add('sealing');SFX.play('vb_purify');
 setTimeout(()=>{if(!E)return;SFX.play('card');$('#egFx').innerHTML=`<div class="eg-flash"></div><div class="eg-reveal">${cardFace(c)}<p>마도서에 각인했다</p></div>`;},650);
 setTimeout(()=>{if(!E)return;E.sealing=false;w.classList.remove('sealing');const nx=E.list.findIndex((x,j)=>j>E.i&&!has(x.id));if(nx>=0){E.i=nx;begin();}else finish();},1900);}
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
