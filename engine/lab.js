'use strict';
// LAB — 1단 「느끼기」의 현장 장치(학습-장치-설계 ①, 작업 계획 4-3). 맵 이벤트 {kind:'lab', concept} · 명령 ['lab', 개념].
//  한 판 = ① 예측(물음 하나, 맞든 틀리든 진행 — 고른 것만 기록) → ② 실험(손잡이를 움직여 목표 맞추기, 횟수·시간 제한 없음) → ③ 정리(예측 ↔ 결과 + 한 줄)
//  이미 해 본 장치는 실험 전에 「계산 도전」을 고를 수 있다(값을 계산해 넣고 실험으로 확인, 맞으면 ★).
//  장치(KIT)마다: params(손잡이) · measure(값 → 계측) · svg(그림). 목표는 data/labs.js의 LAB_GOALS.
//  기록 records.lab[개념] = {done, guess, calc, at} — 조건 글 'lab:개념'.
const Lab=(()=>{
const f=(v,d=1)=>(+v).toFixed(d).replace(/\.0+$/,'').replace(/(\.\d*?)0+$/,'$1');
const arrow=(x1,y1,x2,y2,cls='a')=>`<line class="${cls}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" marker-end="url(#lbA${cls==='b'?'b':''})"/>`;
const hatch=(x,y,w,h)=>`<rect class="o" x="${x}" y="${y}" width="${w}" height="${h}"/><rect class="h" x="${x}" y="${y}" width="${w}" height="${h}"/>`;
const KIT={
 // 저울: 용수철 저울에 짐을 건다 — 무게 W = m·g를 N·kN·kgf로
 scale:{name:'용수철 저울',params:[{key:'m',label:'짐의 질량',unit:'kg',min:.5,max:200,step:.5,def:20}],
  measure:p=>({W:{v:p.m*9.8,u:'N',l:'무게'},kN:{v:p.m*9.8/1000,u:'kN',l:'무게',d:3},kgf:{v:p.m,u:'kgf',l:'중력 단위'}}),
  svg:(p,m)=>{const W=Math.min(m.W.v,2000),ext=W/2000*120,top=110+ext,py=118+W/2000*150;
   let z='';for(let i=0;i<10;i++)z+=`${i%2?394:406},${30+i*(40+ext*.6)/10+8} `;
   const tk=[...Array(11)].map((_,i)=>`<line class="t" x1="470" y1="${118+i*15}" x2="${i%5?480:486}" y2="${118+i*15}"/>${i%5?'':`<text class="tx" x="492" y="${122+i*15}">${i*200}</text>`}`).join('');
   return `${hatch(300,8,200,18)}<polyline class="o" points="400,26 ${z}400,${78+ext*.6}"/>
    <rect class="o fill" x="372" y="${80+ext*.6}" width="56" height="190"/><line class="o" x1="466" y1="112" x2="466" y2="276"/>${tk}<text class="tx" x="492" y="292">N</text>
    <polygon class="ptr" points="430,${py} 462,${py-6} 462,${py+6}"/><line class="ptr" x1="400" y1="${py}" x2="430" y2="${py}"/>
    <path class="o" d="M400 ${270+ext*.6} v18 a10 10 0 1 1 -10 10"/><rect class="o fill" x="350" y="${300+ext*.6}" width="100" height="${40+Math.min(60,p.m/3.5)}"/><text class="lb" x="400" y="${328+ext*.6+Math.min(60,p.m/3.5)/2}">${f(p.m)} kg</text>`;}},
 // 지렛대: 받침점 왼쪽 0.6 m에 40 N, 오른쪽에 30 N 추 — 팔 길이 d를 옮긴다
 lever:{name:'지렛대',params:[{key:'d',label:'오른쪽 추의 자리',unit:'m',min:.1,max:1.2,step:.05,def:.4},{key:'W',label:'오른쪽 추의 무게',unit:'N',min:5,max:120,step:5,def:30}],
  measure:p=>{const L=40*.6,R=p.W*p.d;return {ML:{v:L,u:'N·m',l:'왼쪽 돌림'},MR:{v:R,u:'N·m',l:'오른쪽 돌림'},net:{v:R-L,u:'N·m',l:'차이',hide:1}};},
  svg:(p,m)=>{const s=260,ang=Math.max(-8,Math.min(8,m.net.v*.8)),dx=p.d*s;
   return `${hatch(80,388,640,22)}<polygon class="o fill" points="400,250 364,388 436,388"/>
    <g transform="rotate(${ang} 400 250)"><rect class="o fill" x="80" y="238" width="640" height="12"/>
     <line class="o" x1="${400-.6*s}" y1="250" x2="${400-.6*s}" y2="280"/><rect class="o fill" x="${400-.6*s-28}" y="280" width="56" height="44"/><text class="lb" x="${400-.6*s}" y="308">40 N</text>
     <line class="o hl" x1="${400+dx}" y1="250" x2="${400+dx}" y2="274"/><rect class="o hl fill" x="${400+dx-22}" y="274" width="44" height="34"/><text class="lb hl" x="${400+dx}" y="297">${p.W} N</text>
     <line class="dm" x1="${400-.6*s}" y1="222" x2="400" y2="222" marker-start="url(#lbD)" marker-end="url(#lbD)"/><text class="tx c" x="${400-.3*s}" y="214">0.6 m</text>
     <line class="dm hl" x1="400" y1="222" x2="${400+dx}" y2="222" marker-start="url(#lbD)" marker-end="url(#lbD)"/><text class="tx c hl" x="${400+dx/2}" y="214">${f(p.d,2)} m</text></g>
    <line class="c" x1="400" y1="170" x2="400" y2="420"/>`;}},
 // 힘 화살표: 100 N으로 수레를 끄는 줄의 각도 θ — 앞으로 끄는 몫 Fx, 드는 몫 Fy
 vector:{name:'힘 화살표',params:[{key:'th',label:'줄의 각도',unit:'°',min:0,max:80,step:1,def:20}],
  measure:p=>{const r=p.th*Math.PI/180;return {Fx:{v:100*Math.cos(r),u:'N',l:'앞으로 끄는 몫 Fx'},Fy:{v:100*Math.sin(r),u:'N',l:'드는 몫 Fy'}};},
  svg:(p,m)=>{const r=p.th*Math.PI/180,ox=330,oy=300,L=260,ex=ox+L*Math.cos(r),ey=oy-L*Math.sin(r),fx=ox+L*Math.cos(r)*1,fy=oy;
   return `${hatch(60,370,680,18)}<rect class="o fill" x="150" y="270" width="170" height="70"/><circle class="o fill" cx="190" cy="350" r="20"/><circle class="o fill" cx="280" cy="350" r="20"/>
    <line class="o" x1="${ox}" y1="${oy}" x2="${ex}" y2="${ey}" style="stroke-width:1.5"/>${arrow(ox,oy,ex,ey)}
    <line class="b" x1="${ox}" y1="${oy}" x2="${fx}" y2="${fy}" marker-end="url(#lbAb)"/><line class="b dsh" x1="${fx}" y1="${fy}" x2="${ex}" y2="${ey}" marker-end="url(#lbAb)"/>
    <path class="o" d="M${ox+60} ${oy} A60 60 0 0 0 ${ox+60*Math.cos(r)} ${oy-60*Math.sin(r)}"/><text class="tx" x="${ox+70}" y="${oy-12}">θ ${p.th}°</text>
    <text class="lb a" x="${ex+6}" y="${ey-8}" text-anchor="start">F = 100 N</text><text class="lb b" x="${(ox+fx)/2}" y="${oy+28}">Fx = ${f(m.Fx.v)} N</text>
    <text class="lb b" x="${fx+10}" y="${(fy+ey)/2}" text-anchor="start">Fy = ${f(m.Fy.v)} N</text>`;}},
 // 그래프: 멈춘 수레가 가속도 a로 3초 — 속도-시간 그래프의 넓이 = 간 거리
 graph:{name:'속도-시간 그래프',params:[{key:'a',label:'가속도',unit:'m/s²',min:0,max:8,step:.5,def:2},{key:'v0',label:'처음 속도',unit:'m/s',min:0,max:10,step:.5,def:0}],
  measure:p=>({v:{v:(p.v0||0)+p.a*3,u:'m/s',l:'3초 뒤 속도'},s:{v:(p.v0||0)*3+.5*p.a*9,u:'m',l:'3초 동안 간 거리'}}),
  svg:(p,m)=>{const sx=60+Math.min(m.s.v,36)/36*300,gx=470,gy=380,W=260,H=280,vy=gy-Math.min(m.v.v,24)/24*H;
   const tk=[0,1,2,3].map(t=>`<line class="t" x1="${gx+t*W/3}" y1="${gy}" x2="${gx+t*W/3}" y2="${gy+6}"/><text class="tx c" x="${gx+t*W/3}" y="${gy+20}">${t}</text>`).join('')+[0,8,16,24].map(v=>`<line class="t" x1="${gx-6}" y1="${gy-v/24*H}" x2="${gx}" y2="${gy-v/24*H}"/><text class="tx" x="${gx-30}" y="${gy-v/24*H+4}">${v}</text>`).join('');
   return `${hatch(40,330,340,14)}${[...Array(7)].map((_,i)=>`<line class="t" x1="${60+i*50}" y1="344" x2="${60+i*50}" y2="352"/><text class="tx c" x="${60+i*50}" y="368">${i*6}</text>`).join('')}<text class="tx" x="372" y="368">m</text>
    <rect class="o fill hl" x="${sx-34}" y="290" width="68" height="34"/><circle class="o fill" cx="${sx-18}" cy="326" r="6"/><circle class="o fill" cx="${sx+18}" cy="326" r="6"/>
    <polygon class="area" points="${gx},${gy} ${gx},${gy-Math.min(p.v0||0,24)/24*H} ${gx+W},${vy} ${gx+W},${gy}"/><line class="o" x1="${gx}" y1="${gy}" x2="${gx}" y2="${gy-H-10}"/><line class="o" x1="${gx}" y1="${gy}" x2="${gx+W+14}" y2="${gy}"/>${tk}
    <line class="o hl" x1="${gx}" y1="${gy-Math.min(p.v0||0,24)/24*H}" x2="${gx+W}" y2="${vy}" style="stroke-width:2.5"/><text class="tx" x="${gx-6}" y="${gy-H-16}">v (m/s)</text><text class="tx" x="${gx+W+18}" y="${gy+4}">t (s)</text>
    <text class="lb hl" x="${gx+W*.68}" y="${gy-12}">넓이 = ${f(m.s.v)} m</text>`;}},
 // 봉: 인장 시험기 — 하중 P, 지름 d → 응력 σ = P/A, 250 MPa를 넘으면 끊어진다
 bar:{name:'인장 시험기',params:[{key:'P',label:'당기는 하중',unit:'kN',min:0,max:120,step:1,def:20},{key:'d',label:'봉 지름',unit:'mm',min:10,max:40,step:1,def:20},{key:'L',label:'봉 길이',unit:'m',min:.2,max:3,step:.1,def:1},{key:'E',label:'세로탄성계수',unit:'GPa',min:50,max:250,step:5,def:200}],
  measure:p=>{const A=Math.PI*p.d*p.d/4,sig=p.P*1000/A,eps=sig/((p.E||200)*1000),dL=eps*(p.L||1)*1000,z=sig>250?3:sig>=240?2:sig>=200?1:0;
   return {A:{v:A,u:'mm²',l:'단면적'},sig:{v:sig,u:'MPa',l:'응력 σ'},eps:{v:eps,u:'',l:'변형률 ε',d:5},dL:{v:dL,u:'mm',l:'늘어난 길이 δ',d:3},U:{v:p.P*dL/2,u:'J',l:'저장된 변형에너지 Pδ/2'},zone:{v:z,t:['비례한도 안(곧은 선)','항복 — 힘을 더 안 줘도 늘어남','극한강도 근처 — 목이 생김','파단'][z],l:'선도 위 자리'}};},
  svg:(p,m)=>{const s=m.sig.v,broke=s>250,w=p.d*2.2,st=Math.min(s,250)/250*16,col=broke?'bad':s>200?'hl':'';
   const neck=broke?`<polygon class="o fill bad" points="${400-w/2},${120+st} ${400+w/2},${120+st} ${400+w/2},${222} ${400-w*.12},${230} ${400+w*.1},${236} ${400-w/2},${244}"/><polygon class="o fill bad" points="${400-w/2},${252} ${400+w*.12},${250} ${400+w/2},${258} ${400+w/2},${330-st} ${400-w/2},${330-st}"/><text class="lb bad" x="${400+w/2+16}" y="244" text-anchor="start">파단!</text>`
    :`<rect class="o fill ${col}" x="${400-w/2}" y="${120+st}" width="${w}" height="${210-2*st}"/>`;
   return `${hatch(200,30,400,40)}${hatch(200,380,400,40)}<rect class="o" x="220" y="70" width="26" height="310"/><rect class="o" x="554" y="70" width="26" height="310"/>
    <rect class="o fill" x="${400-50}" y="70" width="100" height="${50+st}"/><rect class="o fill" x="${400-50}" y="${330-st}" width="100" height="${50+st}"/>${neck}
    ${arrow(400,28,400,2)}${arrow(400,422,400,454)}<text class="lb a" x="612" y="24" text-anchor="start">P = ${p.P} kN</text>
    <rect class="o" x="680" y="80" width="26" height="300"/><rect class="gz ok" x="681" y="${380-250/300*300}" width="24" height="${10/300*300}"/><rect class="gz bad" x="681" y="81" width="24" height="${50/300*300-1}"/>
    <rect class="gf ${col}" x="684" y="${380-Math.min(s,300)/300*300}" width="18" height="${Math.min(s,300)/300*300}"/>
    ${[0,100,200,250,300].map(v=>`<line class="t" x1="706" y1="${380-v}" x2="714" y2="${380-v}"/><text class="tx" x="718" y="${384-v}">${v}</text>`).join('')}<text class="tx" x="676" y="70">σ MPa</text>
    <line class="dm" x1="${400-w/2}" y1="356" x2="${400+w/2}" y2="356"/><text class="tx c" x="400" y="372" style="display:none"></text>
    <text class="tx" x="${400+w/2+14}" y="190">d = ${p.d} mm</text>`;}},
 // 보: 길이 4 m 단순보 위 10 kN — 짐의 자리 a에 따라 두 받침이 나눠 드는 힘
 beam:{name:'단순보',params:[{key:'a',label:'짐의 자리(왼쪽 받침에서)',unit:'m',min:0,max:4,step:.1,def:2},{key:'h',label:'보 높이(폭 50 mm)',unit:'mm',min:50,max:300,step:5,def:100},{key:'sup',label:'받침(1 단순 · 2 양 끝 고정)',unit:'',min:1,max:2,step:1,def:1}],
  measure:p=>{const a=p.a,b=4-a,h=p.h||100,I=50*h**3/12,fx=(p.sup||1)===2,RA=fx?10*b*b*(3*a+b)/64:10*b/4,M=10*b/4*a,dl=fx?1e4*(a*1000)**3*(b*1000)**3/(3*2e5*I*4000**3):1e4*(a*1000)**2*(b*1000)**2/(3*2e5*I*4000);
   return {RA:{v:RA,u:'kN',l:'왼쪽 받침 R_A'},RB:{v:10-RA,u:'kN',l:'오른쪽 받침 R_B'},M:{v:M,u:'kN·m',l:'가장 큰 굽힘(단순보)'},sig:{v:M*1e6/(50*h*h/6),u:'MPa',l:'굽힘응력 σ = M/Z'},dl:{v:dl,u:'mm',l:'짐 아래 처짐'}};},
  svg:(p,m)=>{const x0=130,s=135,x=x0+p.a*s,ra=m.RA.v*9,rb=m.RB.v*9,mh=m.M.v*9;
   return `<rect class="o fill" x="${x0}" y="180" width="${4*s}" height="16"/><polygon class="o fill" points="${x0},196 ${x0-18},230 ${x0+18},230"/>${hatch(x0-30,230,60,10)}
    <polygon class="o fill" points="${x0+4*s},196 ${x0+4*s-18},222 ${x0+4*s+18},222"/><circle class="o fill" cx="${x0+4*s-9}" cy="227" r="5"/><circle class="o fill" cx="${x0+4*s+9}" cy="227" r="5"/>${hatch(x0+4*s-30,232,60,8)}
    ${arrow(x,90,x,176)}<text class="lb a" x="${x}" y="82">10 kN</text>
    ${ra>2?arrow(x0,250+ra,x0,248,'b'):''}<text class="lb b" x="${x0}" y="${270+ra}">R_A ${f(m.RA.v,2)}</text>${rb>2?arrow(x0+4*s,250+rb,x0+4*s,248,'b'):''}<text class="lb b" x="${x0+4*s}" y="${270+rb}">R_B ${f(m.RB.v,2)}</text>
    <line class="dm" x1="${x0}" y1="150" x2="${x}" y2="150" marker-start="url(#lbD)" marker-end="url(#lbD)"/><text class="tx c" x="${(x0+x)/2}" y="142">a = ${f(p.a)} m</text>
    <line class="o" x1="${x0}" y1="${390}" x2="${x0+4*s}" y2="390" style="stroke-width:1"/><polygon class="area" points="${x0},390 ${x},${390-mh} ${x0+4*s},390"/><text class="tx" x="${x0-10}" y="${394}" text-anchor="end">BMD</text>`;}},
};
const defs=`<defs><pattern id="lbH" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="7"/></pattern>
 <marker id="lbA" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto"><path d="M0,1 L10,5 L0,9z" class="ma"/></marker>
 <marker id="lbAb" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto"><path d="M0,1 L10,5 L0,9z" class="mb"/></marker>
 <marker id="lbD" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,1.5 L10,5 L0,8.5z" class="md"/></marker></defs>`;
let L=null;
const goalOf=c=>(window.LAB_GOALS||{})[c];
function met(g,m){const t=g.target,v=m[t.key]?.v;if(v==null)return false;if(t.eq!=null)return v===t.eq;if(t.lo!=null)return v>=t.lo&&v<=t.hi;if(t.abs!=null)return Math.abs(v-t.val)<=t.abs;return Math.abs(v-t.val)<=t.tol*Math.abs(t.val);}
// open(개념) = 계단표 LAB 목표 · open({목표 객체}) = 공방 제작 같은 바깥 쓰임(기록 records.lab에 안 남김). 목표 manual:1 = 자동 완료 없이 「완성」을 눌러 끝냄(정밀도 등급용), noGuess:1 = 예측 건너뜀
//  끝난 뒤 Lab.last = {err(목표 계측과의 상대 오차), v(그 계측 값), p(손잡이)}
function open(concept){return new Promise(ok=>{const g=typeof concept==='object'?concept:goalOf(concept),kit=g&&KIT[g.lab];if(!kit){toast('이 개념의 현장 장치가 아직 없어요');return ok('none');}
 const box=RPG.layer(),prev=RPG.handler,rec=typeof concept==='string'?(records.lab||{})[concept]:null;
 const p={};for(const q of kit.params)p[q.key]=q.def;Object.assign(p,g.set||{});
 L={concept,g,kit,box,prev,ok,p,step:g.noGuess?'run':'guess',guess:null,again:!g.noGuess&&!!rec?.done,calc:null,hit:false};
 RPG.handler=keys;SFX.play('hum');draw();});}
// 계측 표시: 목표(g.show — 그 개념에 쓰는 계측만 고를 때)가 있으면 그것만. 글자 계측(r.t)은 이름 그대로(조직·흐름 상태 등)
function readouts(m,g){const ks=g?.show?new Set([...g.show,g.target.key]):null;return Object.entries(m).filter(([k,r])=>!r.hide&&(!ks||ks.has(k))).map(([k,r])=>`<div class="lb-r"><span>${esc(r.l)}</span><b>${r.t!=null?esc(r.t):f(r.v,r.d??(Math.abs(r.v)<10?2:1))}</b><em>${esc(r.u||'')}</em></div>`).join('');}
function draw(){const {g,kit,p,step}=L,m=kit.measure(p),C=(window.CONCEPTS||[]).find(x=>x.id===L.concept),S=(window.STAIRS||{})[L.concept]||{};
 const ph=[['guess','예측'],['run','실험'],['sum','정리']],at=ph.findIndex(x=>x[0]===step||(step==='calc'&&x[0]==='run'));
 let side='';
 if(step==='guess')side=`<div class="lb-card"><div class="dw-cap">먼저 짐작해 보기</div><p class="lb-q">${esc(g.guess.q)}</p><div class="lb-ch">${g.guess.ch.map((c,i)=>`<button class="dw-btn" data-g="${i+1}"><kbd>${i+1}</kbd>${esc(c)}</button>`).join('')}</div><small class="lb-s">맞든 틀리든 그대로 실험으로 넘어가요.</small></div>`;
 else if(step==='calc')side=`<div class="lb-card"><div class="dw-cap">계산 도전</div><p class="lb-q">${esc(g.calc)}</p><div class="lb-in"><input id="lbCalc" autocomplete="off" placeholder="계산한 값"><span>${esc(g.unit||'')}</span></div>
  <div class="lb-ch row"><button class="dw-go" data-cc>넣고 확인</button><button class="dw-btn" data-skip>그냥 실험</button></div>${L.calcMsg?`<small class="lb-s bad">${esc(L.calcMsg)}</small>`:''}</div>`;
 else if(step==='run')side=`<div class="lb-card"><div class="dw-cap">손잡이</div>${kit.params.filter(q=>!(g.set&&q.key in g.set)).map(q=>`<label class="lb-k"><span>${esc(q.label)}<b>${f(p[q.key],2)} ${esc(q.unit)}</b></span><input type="range" min="${q.min}" max="${q.max}" step="${q.step}" value="${p[q.key]}" data-k="${q.key}"></label>`).join('')}
  ${L.calc!=null?`<small class="lb-s">계산값 ${esc(String(L.calcIn))} ${esc(g.unit||'')} 넣음 — 실험으로 확인해요</small>`:''}</div>
  <div class="lb-card"><div class="dw-cap">오르페이아 계측</div>${readouts(m,g)}</div>${g.manual?'<button class="dw-go" data-finish>완성 — 이대로 마친다</button>':''}`;
 else side=`<div class="lb-card"><div class="dw-cap">예측 ↔ 결과</div><div class="lb-vs"><div><small>예측</small><b class="${L.guess===g.guess.a?'ok':'no'}">${esc(g.guess.ch[L.guess-1]||'—')}</b></div><i>→</i><div><small>실제</small><b>${esc(g.guess.ch[g.guess.a-1])}</b></div></div>
  <p class="lb-ex">${esc(g.explain||S.talk||'')}</p>${L.calc!=null?`<p class="lb-s ${L.calc?'ok':''}">${L.calc?'★ 계산 도전 성공 — 계산이 실험과 맞았어요.':'계산값은 빗나갔지만, 실험으로 답을 찾았어요.'}</p>`:''}<button class="dw-go" data-end>정리 끝 <kbd>Enter</kbd></button></div>`;
 L.box.innerHTML=`<div class="lb dw${L.hit?' hit':''}">${Engrave.sheetFrame()}
  <header class="eg-top"><div class="eg-ttl"><small>FIELD LAB<i>/</i>${esc(kit.name)}<i>/</i>${esc(typeof L.concept==='string'?(C?.name||L.concept):(g.title||'공방 제작'))}</small><h2>${esc(kit.name)}</h2></div>
   <div class="eg-phase"><small>STEP ${at+1} OF 3</small><b>${ph[at][1]}</b><div class="eg-ph-bar">${ph.map((x,i)=>`<i class="${i<at?'ok':i===at?'on':''}"></i>`).join('')}</div></div>
   <div class="eg-tools">${L.again&&step==='guess'?'<span class="lb-again">다시 만지는 장치</span>':''}<button class="dw-btn" data-x>물러나기 <kbd>Esc</kbd></button></div></header>
  <div class="lb-goal${step==='guess'?' dim':''}"><span>목표</span>${esc(g.ask)}${L.hit?'<b>달성!</b>':''}</div>
  <main class="lb-main"><div class="lb-rig"><svg viewBox="0 0 800 460" class="lb-svg">${defs}${kit.svg(p,m,g)}</svg></div><aside class="lb-side">${side}</aside></main></div>`;
 wire();}
function wire(){const b=L.box;
 b.querySelector('[data-x]').onclick=()=>close('quit');
 b.querySelectorAll('[data-g]').forEach(x=>x.onclick=()=>pick(+x.dataset.g));
 b.querySelector('[data-cc]')?.addEventListener('click',calcCheck);
 b.querySelector('[data-skip]')?.addEventListener('click',()=>{L.step='run';draw();});
 b.querySelector('[data-end]')?.addEventListener('click',()=>close('done'));
 b.querySelector('[data-finish]')?.addEventListener('click',()=>close('done'));
 const ci=$('#lbCalc');if(ci){ci.value=L.calcIn||'';ci.focus();ci.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();calcCheck();}};}
 b.querySelectorAll('input[type=range]').forEach(r=>r.oninput=()=>{L.p[r.dataset.k]=+r.value;update();});}
// 손잡이를 움직일 때는 그림·계측만 다시(슬라이더를 다시 그리지 않아 끌기가 끊기지 않게)
function update(){const {kit,p,g}=L,m=kit.measure(p);
 L.box.querySelector('.lb-svg').innerHTML=defs+kit.svg(p,m,g);
 L.box.querySelectorAll('.lb-k').forEach(k=>{const r=k.querySelector('input'),q=kit.params.find(x=>x.key===r.dataset.k);k.querySelector('b').textContent=`${f(p[q.key],2)} ${q.unit}`;});
 const ro=L.box.querySelectorAll('.lb-side .lb-card')[1];if(ro)ro.innerHTML=`<div class="dw-cap">오르페이아 계측</div>${readouts(m,g)}`;
 if(!g.manual&&!L.hit&&met(g,m)){L.hit=true;SFX.play('correct');L.box.querySelector('.lb')?.classList.add('hit');const gl=L.box.querySelector('.lb-goal');if(gl)gl.insertAdjacentHTML('beforeend','<b>달성!</b>');
  setTimeout(()=>{if(!L)return;L.step='sum';SFX.play('clear');draw();},1100);}}
function pick(i){if(L.step!=='guess')return;L.guess=i;SFX.play('select');L.step=L.again?'calc':'run';draw();}
function calcCheck(){const g=L.g,v=parseFloat(String($('#lbCalc')?.value||'').replace(',','.'));if(!isFinite(v)){L.calcMsg='숫자로 넣어 주세요.';return draw();}
 L.calcIn=v;L.calc=Math.abs(v-g.solve.val)<=Math.max(.02*Math.abs(g.solve.val),1e-9);
 if(L.calc){L.p[g.solve.key]=v;SFX.play('confirm');}else SFX.play('select');
 L.step='run';draw();if(L.calc)update();}
let last=null;
function close(r){if(!L)return;const {box,prev,ok,concept,guess,calc}=L;
 {const m=L.kit.measure(L.p),t=L.g.target,v=m[t.key]?.v;last={err:t.val?Math.abs(v-t.val)/Math.abs(t.val):Math.abs(v-(t.val||0)),v,p:{...L.p}};}
 if(r==='done'&&typeof concept==='string'){const R=records.lab||(records.lab={});const o=R[concept]||(R[concept]={done:false,guess:null,calc:false,at:0});o.done=true;o.guess=o.guess??guess;o.calc=o.calc||!!calc;o.at=o.at||Date.now();save();}
 box.innerHTML='';RPG.handler=prev;L=null;ok(r);}
function keys(e){if(!L)return;if(e.target.closest?.('input:not([type=range])'))return;
 if(RPG.isCancel(e)){e.preventDefault();close('quit');return;}
 if(L.step==='guess'&&/^[1-4]$/.test(e.key)){e.preventDefault();pick(+e.key);return;}
 if(L.step==='sum'&&e.key==='Enter'){e.preventDefault();close('done');}}
return {open,KIT,met,get last(){return last;},h:{f,arrow,hatch},_l:()=>L,set:(k,v)=>{if(L){L.p[k]=v;update();}}};
})();
