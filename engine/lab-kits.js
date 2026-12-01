'use strict';
// LAB 장치 2차(7단계 내용 채우기, 2026.12.01) — engine/lab.js의 KIT에 19종을 더한다(계단표 LABS의 25종 모두).
//  장치마다 손잡이(params)를 넉넉히 두고, 개념별 목표(data/labs.js)가 set으로 나머지를 고정한다(고정한 손잡이는 화면에 안 나옴).
//  계측이 많은 장치는 목표의 show로 그 개념에 쓰는 계측만 보여 준다. 글자 계측은 {t:'이름', v:번호}.
(()=>{
const {f,arrow,hatch}=Lab.h;
const R=Math.PI/180;
// 작은 그림 도우미: 눈금 막대 게이지(x, 위 y, 높이 h, 값/최대, 단위 글)
const gauge=(x,y,h,r,cls='')=>`<rect class="o" x="${x}" y="${y}" width="22" height="${h}"/><rect class="gf ${cls}" x="${x+3}" y="${y+h-Math.max(0,Math.min(1,r))*h}" width="16" height="${Math.max(0,Math.min(1,r))*h}" style="fill:var(--amb);opacity:.75"/>`;
const FEC=['오스테나이트','페라이트 + 오스테나이트','오스테나이트 + 시멘타이트','페라이트 + 펄라이트','펄라이트','펄라이트 + 시멘타이트'];
const COOL=['펄라이트','소르바이트','트루스타이트','마텐자이트'];
const ENDS=[[.25,'일단 고정 · 타단 자유'],[1,'양단 핀'],[2,'일단 고정 · 타단 핀'],[4,'양단 고정']];
Object.assign(Lab.KIT,{
 // 비틀리는 축: 토크 T, 지름 d, 길이 L (G = 80 GPa)
 torsion:{name:'비틀림 시험대',params:[{key:'T',label:'토크',unit:'N·m',min:10,max:3000,step:10,def:500},{key:'d',label:'축 지름',unit:'mm',min:10,max:100,step:1,def:40},{key:'L',label:'축 길이',unit:'m',min:.2,max:3,step:.1,def:1}],
  measure:p=>{const Ip=Math.PI*p.d**4/32,th=p.T*1000*p.L*1000/(80000*Ip);return {tau:{v:16*p.T*1000/(Math.PI*p.d**3),u:'MPa',l:'최대 전단응력 τ'},th:{v:th/R,u:'°',l:'비틀림각 θ'},Ip:{v:Ip,u:'mm⁴',l:'극관성모멘트',hide:1}};},
  svg:(p,m)=>{const h=Math.max(16,p.d*1.6),x0=150,x1=x0+Math.min(500,p.L*170),tw=Math.min(m.th.v,60);
   let lines='';for(let i=0;i<6;i++){const y=230-h/2+i*h/5;lines+=`<line class="t" x1="${x0}" y1="${y}" x2="${x1}" y2="${y+Math.sin(tw*R)*h*.9*(i%2?1:-1)*.5}"/>`;}
   return `${hatch(80,230-h/2-30,70,h+60)}<rect class="o fill" x="${x0}" y="${230-h/2}" width="${x1-x0}" height="${h}"/>${lines}
    <line class="o hl" x1="${x0}" y1="${230-h/2}" x2="${x1}" y2="${230-h/2+Math.min(h,tw*1.5)}" style="stroke-width:2.5"/>
    <path class="o" d="M${x1+30} ${230-h/2-20} a ${h/2+20} ${h/2+20} 0 0 1 0 ${h+40}" marker-end="url(#lbA)"/><text class="lb a" x="${x1+60}" y="230" text-anchor="start">T = ${p.T} N·m</text>
    <line class="dm" x1="${x0}" y1="${260+h/2}" x2="${x1}" y2="${260+h/2}" marker-start="url(#lbD)" marker-end="url(#lbD)"/><text class="tx c" x="${(x0+x1)/2}" y="${282+h/2}">L = ${f(p.L)} m · d = ${p.d} mm</text>
    <text class="lb hl" x="${(x0+x1)/2}" y="${200-h/2}">비틀림각 ${f(m.th.v,2)}°</text>`;}},
 // 단면: 바닥판 b×t 위 가운데에 세운 판 w×h(ㅗ자). w = 0이면 직사각형 b×t
 section:{name:'단면 조립대',params:[{key:'b',label:'바닥판 너비 b',unit:'mm',min:10,max:200,step:5,def:100},{key:'t',label:'바닥판 두께 t',unit:'mm',min:5,max:200,step:5,def:20},{key:'w',label:'세운 판 두께 w',unit:'mm',min:0,max:60,step:5,def:10},{key:'h',label:'세운 판 높이 h',unit:'mm',min:0,max:200,step:5,def:100}],
  measure:p=>{const A1=p.b*p.t,A2=p.w*p.h,A=A1+A2,y1=p.t/2,y2=p.t+p.h/2,yb=(A1*y1+A2*y2)/A,I=p.b*p.t**3/12+A1*(yb-y1)**2+p.w*p.h**3/12+A2*(y2-yb)**2,ym=Math.max(yb,p.t+(A2?p.h:0)-yb);
   return {A:{v:A,u:'mm²',l:'넓이'},yb:{v:yb,u:'mm',l:'도심 높이 ȳ(바닥에서)'},I:{v:I,u:'mm⁴',l:'단면 2차 모멘트 I'},Z:{v:I/ym,u:'mm³',l:'단면계수 Z'}};},
  svg:(p,m)=>{const s=1.4,cx=400,by=400,H=(p.t+(p.w?p.h:0))*s,yb=by-m.yb.v*s;
   return `<rect class="o fill" x="${cx-p.b*s/2}" y="${by-p.t*s}" width="${p.b*s}" height="${p.t*s}"/>${p.w&&p.h?`<rect class="o fill" x="${cx-p.w*s/2}" y="${by-p.t*s-p.h*s}" width="${p.w*s}" height="${p.h*s}"/>`:''}
    <line class="c" x1="${cx-180}" y1="${yb}" x2="${cx+180}" y2="${yb}"/><circle class="ptr" cx="${cx}" cy="${yb}" r="6"/><text class="lb hl" x="${cx+190}" y="${yb+5}" text-anchor="start">ȳ = ${f(m.yb.v)} mm</text>
    <line class="dm" x1="${cx-p.b*s/2}" y1="${by+22}" x2="${cx+p.b*s/2}" y2="${by+22}" marker-start="url(#lbD)" marker-end="url(#lbD)"/><text class="tx c" x="${cx}" y="${by+42}">b = ${p.b}</text>
    <line class="o" x1="${cx-260}" y1="${by}" x2="${cx-260}" y2="${by-H}"/><text class="tx" x="${cx-300}" y="${by-H/2}">${f(H/s)} mm</text>`;}},
 // 모어원: σx, σy, τxy
 mohr:{name:'모어원',params:[{key:'sx',label:'σx',unit:'MPa',min:-200,max:200,step:5,def:80},{key:'sy',label:'σy',unit:'MPa',min:-200,max:200,step:5,def:-20},{key:'txy',label:'τxy',unit:'MPa',min:0,max:150,step:5,def:40}],
  measure:p=>{const c=(p.sx+p.sy)/2,r=Math.hypot((p.sx-p.sy)/2,p.txy);return {s1:{v:c+r,u:'MPa',l:'최대 주응력 σ₁'},s2:{v:c-r,u:'MPa',l:'최소 주응력 σ₂'},tmax:{v:r,u:'MPa',l:'최대 전단응력'},c:{v:c,u:'MPa',l:'원의 중심',hide:1}};},
  svg:(p,m)=>{const s=.9,cx=400,cy=230,X=v=>cx+v*s,r=m.tmax.v*s;
   return `<line class="o" x1="${X(-260)}" y1="${cy}" x2="${X(260)}" y2="${cy}"/><line class="o" x1="${cx}" y1="30" x2="${cx}" y2="430"/><text class="tx" x="${X(250)}" y="${cy-8}">σ</text><text class="tx" x="${cx+8}" y="40">τ</text>
    <circle class="o hl" cx="${X(m.c.v)}" cy="${cy}" r="${r}"/><line class="b" x1="${X(p.sx)}" y1="${cy-p.txy*s}" x2="${X(p.sy)}" y2="${cy+p.txy*s}"/>
    <circle class="ptr" cx="${X(p.sx)}" cy="${cy-p.txy*s}" r="5"/><circle class="ptr" cx="${X(p.sy)}" cy="${cy+p.txy*s}" r="5"/>
    <text class="lb b" x="${X(m.s1.v)}" y="${cy+24}">σ₁ ${f(m.s1.v)}</text><text class="lb b" x="${X(m.s2.v)}" y="${cy+24}">σ₂ ${f(m.s2.v)}</text><text class="lb a" x="${X(m.c.v)}" y="${cy-r-10}">τmax ${f(m.tmax.v)}</text>`;}},
 // 기둥: 둥근 강 기둥(E = 200 GPa), 길이 L, 지름 d, 끝 조건
 column:{name:'좌굴 시험대',params:[{key:'L',label:'기둥 길이',unit:'m',min:.5,max:4,step:.1,def:2},{key:'d',label:'지름',unit:'mm',min:10,max:80,step:1,def:30},{key:'e',label:'끝 조건(1 자유 · 2 핀 · 3 고정-핀 · 4 고정)',unit:'',min:1,max:4,step:1,def:2}],
  measure:p=>{const n=ENDS[p.e-1][0],I=Math.PI*p.d**4/64,P=n*Math.PI**2*200000*I/(p.L*1000)**2,k=p.d/4;return {n:{v:n,u:'',l:'끝 조건 계수 n',t:`${ENDS[p.e-1][1]} (n = ${n})`},Pcr:{v:P/1000,u:'kN',l:'좌굴하중 Pcr'},lam:{v:p.L*1000/k,u:'',l:'세장비 L/k'}};},
  svg:(p,m)=>{const H=Math.min(340,p.L*85),x=400,y0=420-H,bw=Math.min(40,6+p.d*.3);
   return `${hatch(300,420,200,18)}${p.e>=3||p.e===1?hatch(330,420-0,140,0):''}<path class="o hl" d="M${x} ${y0} Q ${x+60} ${y0+H/2} ${x} 420" style="stroke-width:${bw/3}"/><line class="c" x1="${x}" y1="${y0-20}" x2="${x}" y2="430"/>
    ${p.e===4||p.e===3?hatch(340,y0-18,120,18):p.e===1?'':`<circle class="o fill" cx="${x}" cy="${y0}" r="8"/>`}${arrow(x,y0-80,x,y0-22)}<text class="lb a" x="${x+16}" y="${y0-50}" text-anchor="start">Pcr = ${f(m.Pcr.v)} kN</text>
    <text class="tx" x="560" y="300">L = ${f(p.L)} m</text><text class="tx" x="560" y="320">d = ${p.d} mm</text><text class="tx" x="560" y="340">${ENDS[p.e-1][1]}</text>`;}},
 // p-V 선도: 공기(R = 0.287, k = 1.4) — pVⁿ = 일정 과정 + 카르노·오토 효율
 pv:{name:'p-V 선도',params:[{key:'p1',label:'처음 압력 p₁',unit:'kPa',min:50,max:1000,step:10,def:100},{key:'V1',label:'처음 부피 V₁',unit:'m³',min:.1,max:2,step:.05,def:.5},{key:'r',label:'부피비 V₂/V₁',unit:'',min:.1,max:4,step:.05,def:2},{key:'n',label:'지수 n(0 정압·1 등온·1.4 단열)',unit:'',min:0,max:2,step:.05,def:1},{key:'T1',label:'처음 온도 T₁',unit:'K',min:250,max:900,step:5,def:300},{key:'TH',label:'고온 TH',unit:'K',min:300,max:1500,step:10,def:900},{key:'TL',label:'저온 TL',unit:'K',min:250,max:600,step:5,def:300}],
  measure:p=>{const {p1,V1,r,n}=p,V2=V1*r,p2=p1*Math.pow(1/r,n),W=Math.abs(n-1)<1e-9?p1*V1*Math.log(r):(p1*V1-p2*V2)/(n-1),T2=p.T1*Math.pow(1/r,n-1),m=p1*V1/(.287*p.T1),dU=m*.718*(T2-p.T1);
   return {p2:{v:p2,u:'kPa',l:'나중 압력 p₂'},W:{v:W,u:'kJ',l:'한 일 W(넓이)'},T2:{v:T2,u:'K',l:'나중 온도 T₂'},m:{v:m,u:'kg',l:'공기 질량 m = pV/(RT)'},dU:{v:dU,u:'kJ',l:'내부에너지 변화 ΔU'},Q:{v:dU+W,u:'kJ',l:'받은 열 Q = ΔU + W'},
    eta:{v:(1-p.TL/p.TH)*100,u:'%',l:'카르노 효율'},otto:{v:(1-Math.pow(1/(1/r),.4))*100,u:'%',l:'오토 효율(압축비 = V₁/V₂)'},dS:{v:m*1.005*Math.log(p.TH/p.TL),u:'kJ/K',l:'정압 가열 엔트로피 변화(TL → TH)'}};},
  svg:(p,m)=>{const ox=120,oy=400,sx=280/Math.max(p.V1,p.V1*p.r),sy=320/Math.max(p.p1,m.p2.v),pts=[];
   for(let i=0;i<=40;i++){const V=p.V1*(1+(p.r-1)*i/40),pp=p.p1*Math.pow(p.V1/V,p.n);pts.push([ox+V*sx,oy-pp*sy]);}
   return `<line class="o" x1="${ox}" y1="${oy}" x2="${ox+330}" y2="${oy}"/><line class="o" x1="${ox}" y1="${oy}" x2="${ox}" y2="50"/><text class="tx" x="${ox+336}" y="${oy+4}">V</text><text class="tx" x="${ox-8}" y="44">p</text>
    <polygon class="area" points="${pts[0][0]},${oy} ${pts.map(q=>q.join(',')).join(' ')} ${pts[40][0]},${oy}"/><polyline class="o hl" points="${pts.map(q=>q.join(',')).join(' ')}" style="stroke-width:2.5;fill:none"/>
    <circle class="ptr" cx="${pts[0][0]}" cy="${pts[0][1]}" r="5"/><text class="lb" x="${pts[0][0]}" y="${pts[0][1]-12}">1</text><circle class="ptr" cx="${pts[40][0]}" cy="${pts[40][1]}" r="5"/><text class="lb" x="${pts[40][0]}" y="${pts[40][1]-12}">2</text>
    <text class="lb a" x="${(pts[0][0]+pts[40][0])/2}" y="${oy-16}">W = ${f(m.W.v)} kJ</text>
    <rect class="o fill" x="520" y="90" width="80" height="${p.TH/1500*260}" style="opacity:.6"/><text class="tx c" x="560" y="80">TH ${p.TH} K</text><rect class="o fill" x="630" y="${90+260-p.TL/1500*260}" width="80" height="${p.TL/1500*260}" style="opacity:.6"/><text class="tx c" x="670" y="${80+260-p.TL/1500*260}">TL ${p.TL} K</text>`;}},
 // 증기표: 1 MPa 포화(hf 762.8, hfg 2015.3 kJ/kg, vf 0.001127, vg 0.1944 m³/kg)
 steam:{name:'증기 건도계',params:[{key:'x',label:'건도 x',unit:'',min:0,max:1,step:.01,def:.5}],
  measure:p=>({h:{v:762.8+p.x*2015.3,u:'kJ/kg',l:'엔탈피 h = hf + x·hfg'},v:{v:.001127+p.x*(.1944-.001127),u:'m³/kg',l:'비체적 v',d:4},liq:{v:(1-p.x)*100,u:'%',l:'물방울 몫'}}),
  svg:(p,m)=>{const H=280,lv=H*(1-p.x)*.35;let dots='';for(let i=0;i<Math.round(p.x*40);i++)dots+=`<circle class="t" cx="${300+((i*53)%200)}" cy="${110+((i*37)%(H-lv-40))}" r="3"/>`;
   return `<rect class="o fill" x="290" y="90" width="220" height="${H}"/><rect class="area" x="291" y="${90+H-lv}" width="218" height="${lv}"/>${dots}<text class="lb b" x="400" y="${85}">1 MPa 포화 · 179.9 ℃</text>
    <text class="lb a" x="400" y="${90+H+30}">x = ${f(p.x,2)} → h = ${f(m.h.v)} kJ/kg</text>${gauge(560,90,H,p.x)}<text class="tx" x="590" y="100">x</text>`;}},
 // 냉동 사이클: 엔탈피 h₁(증발기 출구)·h₂(압축기 출구)·h₄(= h₃, 팽창밸브 뒤)와 냉매 유량
 fridge:{name:'냉동 사이클(p-h)',params:[{key:'h1',label:'증발기 출구 h₁',unit:'kJ/kg',min:350,max:420,step:1,def:400},{key:'h2',label:'압축기 출구 h₂',unit:'kJ/kg',min:410,max:480,step:1,def:430},{key:'h4',label:'팽창밸브 뒤 h₄ = h₃',unit:'kJ/kg',min:200,max:300,step:1,def:250},{key:'mf',label:'냉매 유량',unit:'kg/s',min:.01,max:1,step:.01,def:.1}],
  measure:p=>({qL:{v:p.h1-p.h4,u:'kJ/kg',l:'냉동 효과 h₁ − h₄'},w:{v:p.h2-p.h1,u:'kJ/kg',l:'압축 일 h₂ − h₁'},cop:{v:(p.h1-p.h4)/(p.h2-p.h1),u:'',l:'성적계수 COP'},QL:{v:p.mf*(p.h1-p.h4),u:'kW',l:'냉동 능력'}}),
  svg:(p,m)=>{const X=h=>100+(h-180)*1.7,yl=330,yh=130;
   return `<line class="o" x1="90" y1="400" x2="720" y2="400"/><line class="o" x1="90" y1="400" x2="90" y2="60"/><text class="tx" x="700" y="420">h (kJ/kg)</text><text class="tx" x="70" y="56">p</text>
    <path class="c" d="M${X(200)} 400 Q ${X(320)} 40 ${X(430)} 400" style="fill:none"/><text class="tx" x="${X(250)}" y="300">포화선</text>
    <polygon class="area" points="${X(p.h4)},${yl} ${X(p.h1)},${yl} ${X(p.h2)},${yh} ${X(p.h4)},${yh}"/>
    <line class="b" x1="${X(p.h4)}" y1="${yl}" x2="${X(p.h1)}" y2="${yl}"/><line class="a" x1="${X(p.h1)}" y1="${yl}" x2="${X(p.h2)}" y2="${yh}"/><line class="b" x1="${X(p.h2)}" y1="${yh}" x2="${X(p.h4)}" y2="${yh}"/><line class="b dsh" x1="${X(p.h4)}" y1="${yh}" x2="${X(p.h4)}" y2="${yl}"/>
    <text class="lb" x="${X(p.h1)+12}" y="${yl+20}">1 증발기 출구</text><text class="lb" x="${X(p.h2)+12}" y="${yh-8}">2 압축기 출구</text><text class="lb" x="${X(p.h4)-12}" y="${yh-8}">3</text><text class="lb" x="${X(p.h4)-12}" y="${yl+20}">4</text>
    <text class="lb a" x="${(X(p.h4)+X(p.h1))/2}" y="${yl-14}">증발(냉동 효과)</text>`;}},
 // 벽: 두 겹 벽(넓이 1 m²) — 전도율 k, 두께 L, 안팎 온도 차
 wall:{name:'두 겹 벽',params:[{key:'k1',label:'바깥 벽 k₁',unit:'W/(m·K)',min:.02,max:2,step:.01,def:.8},{key:'L1',label:'바깥 벽 두께 L₁',unit:'mm',min:10,max:400,step:5,def:200},{key:'k2',label:'단열재 k₂',unit:'W/(m·K)',min:.02,max:2,step:.01,def:.04},{key:'L2',label:'단열재 두께 L₂',unit:'mm',min:0,max:200,step:5,def:0},{key:'dT',label:'안팎 온도 차',unit:'K',min:5,max:60,step:1,def:20}],
  measure:p=>{const Rt=p.L1/1000/p.k1+p.L2/1000/p.k2;return {R:{v:Rt,u:'m²·K/W',l:'열저항 ΣL/k',d:3},q:{v:p.dT/Rt,u:'W/m²',l:'열 흐름 q'}};},
  svg:(p,m)=>{const w1=Math.max(8,p.L1*.6),w2=p.L2*.6,x0=300;let ar='';const n=Math.max(1,Math.min(8,Math.round(m.q.v/15)));for(let i=0;i<n;i++)ar+=arrow(160,120+i*30,x0-12,120+i*30);
   return `<rect class="o fill" x="${x0}" y="90" width="${w1}" height="280"/>${w2?`<rect class="area" x="${x0+w1}" y="90" width="${w2}" height="280"/>`:''}${ar}<text class="lb a" x="160" y="100">안 (따뜻)</text><text class="lb b" x="${x0+w1+w2+90}" y="100">밖 (차가움)</text>
    <text class="lb hl" x="${x0+(w1+w2)/2}" y="400">q = ${f(m.q.v)} W/m²</text><text class="tx c" x="${x0+w1/2}" y="80">k₁ ${p.k1}</text>${w2?`<text class="tx c" x="${x0+w1+w2/2}" y="80">k₂ ${p.k2}</text>`:''}`;}},
 // 탱크와 액주계: 깊이 h의 압력(비중 s)
 manometer:{name:'물탱크 압력계',params:[{key:'h',label:'깊이 h',unit:'m',min:0,max:30,step:.5,def:5},{key:'s',label:'액체 비중 s',unit:'',min:.6,max:13.6,step:.1,def:1}],
  measure:p=>({pg:{v:9.8*p.s*p.h,u:'kPa',l:'게이지압 γh'},pa:{v:9.8*p.s*p.h+101.3,u:'kPa',l:'절대압(대기 101.3 더함)'}}),
  svg:(p,m)=>{const y=100+p.h/30*280;return `<rect class="o fill" x="200" y="90" width="300" height="300"/><rect class="area" x="201" y="100" width="298" height="289"/><line class="b dsh" x1="200" y1="100" x2="500" y2="100"/><text class="tx" x="510" y="104">수면</text>
    <circle class="ptr" cx="350" cy="${y}" r="7"/><line class="dm" x1="540" y1="100" x2="540" y2="${y}" marker-start="url(#lbD)" marker-end="url(#lbD)"/><text class="tx" x="550" y="${(100+y)/2}">h = ${f(p.h)} m</text>
    <text class="lb a" x="350" y="${y-14}">p = ${f(m.pg.v)} kPa</text><text class="tx" x="210" y="420">비중 ${f(p.s)}</text>`;}},
 // 수문: 폭 b, 높이 H인 세운 직사각형 수문, 윗변이 수면 아래 y₀
 tank:{name:'수문',params:[{key:'y0',label:'윗변 깊이 y₀',unit:'m',min:0,max:6,step:.1,def:0},{key:'H',label:'수문 높이 H',unit:'m',min:.5,max:4,step:.1,def:2},{key:'b',label:'수문 폭 b',unit:'m',min:.5,max:4,step:.1,def:1}],
  measure:p=>{const yc=p.y0+p.H/2,A=p.b*p.H;return {F:{v:9.8*yc*A,u:'kN',l:'수문이 받는 힘 F = γh̄A'},yp:{v:yc+p.b*p.H**3/12/(yc*A),u:'m',l:'압력중심 깊이'},yc:{v:yc,u:'m',l:'도심 깊이 h̄'}};},
  svg:(p,m)=>{const s=40,y0=80,gy=y0+p.y0*s,gh=p.H*s;return `<rect class="area" x="120" y="${y0}" width="300" height="${Math.min(380,(p.y0+p.H)*s+20)}"/><line class="b dsh" x1="120" y1="${y0}" x2="420" y2="${y0}"/>
    <rect class="o fill hl" x="420" y="${gy}" width="14" height="${gh}"/>${arrow(330,y0+m.yp.v*s,416,y0+m.yp.v*s)}<text class="lb a" x="320" y="${y0+m.yp.v*s-10}" text-anchor="end">F = ${f(m.F.v)} kN</text>
    <line class="c" x1="400" y1="${y0+m.yc.v*s}" x2="470" y2="${y0+m.yc.v*s}"/><text class="tx" x="476" y="${y0+m.yc.v*s+4}">도심 ${f(m.yc.v,2)} m</text><text class="tx" x="476" y="${y0+m.yp.v*s+18}">압력중심 ${f(m.yp.v,2)} m</text>`;}},
 // 관로: 굵은 관(d₁) → 가는 관(d₂), 물(ρ 1000, ν 1.0 × 10⁻⁶), 수평
 pipe:{name:'관로',params:[{key:'Q',label:'유량',unit:'L/s',min:.1,max:50,step:.1,def:5},{key:'d1',label:'굵은 관 d₁',unit:'mm',min:20,max:300,step:5,def:100},{key:'d2',label:'가는 관 d₂',unit:'mm',min:10,max:300,step:5,def:50},{key:'L',label:'가는 관 길이',unit:'m',min:1,max:500,step:1,def:100},{key:'fr',label:'관마찰계수 f',unit:'',min:.01,max:.08,step:.001,def:.02},{key:'K',label:'밸브 손실계수 K',unit:'',min:0,max:20,step:.5,def:0}],
  measure:p=>{const Q=p.Q/1000,A1=Math.PI*(p.d1/1000)**2/4,A2=Math.PI*(p.d2/1000)**2/4,V1=Q/A1,V2=Q/A2,Re=V2*p.d2/1000/1e-6;
   return {V1:{v:V1,u:'m/s',l:'굵은 관 속도 V₁'},V2:{v:V2,u:'m/s',l:'가는 관 속도 V₂'},dp:{v:1000*(V2*V2-V1*V1)/2/1000,u:'kPa',l:'베르누이 압력 강하 p₁ − p₂'},hL:{v:p.fr*p.L/(p.d2/1000)*V2*V2/19.6,u:'m',l:'관마찰 손실수두 hL'},hK:{v:p.K*V2*V2/19.6,u:'m',l:'밸브 손실수두 K·V²/2g'},Re:{v:Re,u:'',l:'레이놀즈수(가는 관)',d:0}};},
  svg:(p,m)=>{const h1=Math.max(10,p.d1*.6),h2=Math.max(6,p.d2*.6),cy=230;let dots='';for(let i=0;i<6;i++)dots+=arrow(100+i*30,cy,100+i*30+Math.min(24,m.V1.v*6),cy,'b');for(let i=0;i<6;i++)dots+=arrow(440+i*45,cy,440+i*45+Math.min(40,m.V2.v*4),cy,'b');
   return `<rect class="o fill" x="80" y="${cy-h1/2}" width="300" height="${h1}"/><polygon class="o fill" points="380,${cy-h1/2} 430,${cy-h2/2} 430,${cy+h2/2} 380,${cy+h1/2}"/><rect class="o fill" x="430" y="${cy-h2/2}" width="300" height="${h2}"/>${dots}
    <rect class="o" x="200" y="${cy-h1/2-120}" width="10" height="120"/><rect class="area" x="201" y="${cy-h1/2-Math.min(118,40+m.dp.v*2)}" width="8" height="${Math.min(118,40+m.dp.v*2)}"/><rect class="o" x="580" y="${cy-h2/2-120}" width="10" height="120"/><rect class="area" x="581" y="${cy-h2/2-40}" width="8" height="40"/>
    <text class="lb b" x="230" y="${cy+h1/2+30}">V₁ ${f(m.V1.v,2)} m/s</text><text class="lb b" x="580" y="${cy+h2/2+30}">V₂ ${f(m.V2.v,2)} m/s</text>${p.K?`<polygon class="o fill hl" points="640,${cy-18} 660,${cy+18} 660,${cy-18} 640,${cy+18}"/>`:''}`;}},
 // 레이놀즈 실험: 관 지름 d, 유속 V, 동점성계수 ν
 reynolds:{name:'레이놀즈 실험',params:[{key:'V',label:'유속',unit:'m/s',min:.01,max:2,step:.01,def:.05},{key:'d',label:'관 지름',unit:'mm',min:5,max:100,step:1,def:20},{key:'nu',label:'동점성계수 ν(× 10⁻⁶)',unit:'m²/s',min:.5,max:100,step:.5,def:1}],
  measure:p=>{const Re=p.V*p.d/1000/(p.nu*1e-6),z=Re<2100?0:Re<4000?1:2;return {Re:{v:Re,u:'',l:'레이놀즈수 Re',d:0},z:{v:z,t:['층류','천이','난류'][z],l:'흐름'}};},
  svg:(p,m)=>{const z=m.z.v;let path=`M120 230`;for(let x=120;x<=700;x+=10){const a=z===0?0:z===1?(x>420?8*Math.sin(x/9):0):12*Math.sin(x/5)+6*Math.sin(x/2.3);path+=` L${x} ${230+a}`;}
   return `<rect class="o fill" x="100" y="${230-Math.max(14,p.d*1.4)}" width="620" height="${2*Math.max(14,p.d*1.4)}"/><path class="o hl" d="${path}" style="fill:none;stroke-width:2"/><polygon class="o fill" points="90,200 120,230 90,260"/>
    <text class="lb a" x="410" y="${230+Math.max(14,p.d*1.4)+36}">Re = ${f(m.Re.v,0)} — ${m.z.t}</text>`;}},
 // 분류: 물줄기(지름 d, 속도 V)가 판에 부딪쳐 θ만큼 꺾인다, 판 속도 u
 jet:{name:'분류와 날개',params:[{key:'V',label:'물줄기 속도',unit:'m/s',min:1,max:40,step:.5,def:10},{key:'d',label:'물줄기 지름',unit:'mm',min:5,max:100,step:1,def:50},{key:'th',label:'꺾이는 각',unit:'°',min:0,max:180,step:5,def:90},{key:'u',label:'판이 물러나는 속도',unit:'m/s',min:0,max:20,step:.5,def:0}],
  measure:p=>{const A=Math.PI*(p.d/1000)**2/4,w=Math.max(0,p.V-p.u);return {F:{v:1000*A*w*w*(1-Math.cos(p.th*R)),u:'N',l:'판을 미는 힘 F'},Q:{v:A*p.V*1000,u:'L/s',l:'유량'}};},
  svg:(p,m)=>{const t=p.th*R,ex=500+90*Math.cos(Math.PI-t),ey=230-90*Math.sin(Math.PI-t);return `<rect class="area" x="120" y="${230-p.d*.4}" width="360" height="${p.d*.8}"/>${arrow(140,230,460,230,'b')}
    <line class="o hl" x1="500" y1="140" x2="500" y2="320" style="stroke-width:6"/><line class="b" x1="490" y1="226" x2="${ex}" y2="${ey}" marker-end="url(#lbAb)"/><line class="b" x1="490" y1="234" x2="${ex}" y2="${460-ey}" marker-end="url(#lbAb)"/>
    ${arrow(510,230,510+Math.min(200,m.F.v/10),230)}<text class="lb a" x="560" y="210" text-anchor="start">F = ${f(m.F.v)} N</text>${p.u?arrow(500,350,500+p.u*6,350):''}`;}},
 // 철-탄소 상태도(강 쪽만, 간단히): 탄소량·온도 → 조직 / 식히는 빠르기 → 조직
 fec:{name:'철-탄소 상태도',params:[{key:'C',label:'탄소량',unit:'%C',min:0,max:2,step:.01,def:.4},{key:'T',label:'온도',unit:'℃',min:600,max:1000,step:5,def:800},{key:'rate',label:'식히는 빠르기',unit:'℃/s',min:.1,max:300,step:.1,def:.5}],
  measure:p=>{const A3=912-(912-727)*Math.min(p.C,.77)/.77,Acm=727+(1148-727)*(p.C-.77)/(2.11-.77);let z;
   if(p.T>=727)z=p.C<=.77?(p.T>=A3?0:1):(p.T>=Acm?0:2);else z=Math.abs(p.C-.77)<.02?4:p.C<.77?3:5;
   const cz=p.rate>=150?3:p.rate>=20?2:p.rate>=2?1:0;
   return {z:{v:z,t:FEC[z],l:'평형 조직'},cz:{v:cz,t:COOL[cz],l:'식힌 뒤 조직'},A3:{v:p.C<=.77?A3:Acm,u:'℃',l:p.C<=.77?'A₃선 온도':'Acm선 온도',hide:p.C>2}};},
  svg:(p,m,g)=>{const X=c=>120+c/2*560,Y=t=>420-(t-600)/400*360;
   return `<line class="o" x1="120" y1="420" x2="690" y2="420"/><line class="o" x1="120" y1="420" x2="120" y2="50"/>${[0,.5,.77,1,1.5,2].map(c=>`<text class="tx c" x="${X(c)}" y="440">${c}</text>`).join('')}${[600,727,800,900,1000].map(t=>`<text class="tx" x="80" y="${Y(t)+4}">${t}</text>`).join('')}
    <polyline class="o" points="${X(0)},${Y(912)} ${X(.77)},${Y(727)} ${X(.77+(1000-727)*1.34/421)},${Y(1000)}" style="fill:none"/><text class="tx" x="${X(1.5)}" y="${Y(960)}">Acm</text><text class="tx" x="${X(.2)}" y="${Y(880)}">A₃</text><line class="o" x1="${X(0)}" y1="${Y(727)}" x2="${X(2)}" y2="${Y(727)}"/><line class="c" x1="${X(.77)}" y1="${Y(727)}" x2="${X(.77)}" y2="420"/>
    <text class="tx" x="${X(.15)}" y="${Y(950)}">γ (오스테나이트)</text><text class="tx" x="${X(.05)}" y="${Y(650)}">α + P</text><text class="tx" x="${X(1.3)}" y="${Y(650)}">P + Fe₃C</text>
    <circle class="ptr" cx="${X(p.C)}" cy="${Y(p.T)}" r="7"/><text class="lb a" x="${X(p.C)+12}" y="${Y(p.T)-10}" text-anchor="start">${g?.show?.includes('cz')?m.cz.t:m.z.t}</text>`;}},
 // 유압: 잭(작은 피스톤 → 큰 피스톤)과 실린더(펌프 유량·압력)
 hydraulic:{name:'유압 장치',params:[{key:'F1',label:'작은 피스톤을 누르는 힘',unit:'N',min:10,max:1000,step:10,def:200},{key:'d1',label:'작은 피스톤 지름',unit:'mm',min:10,max:60,step:1,def:20},{key:'d2',label:'큰 피스톤(실린더) 지름',unit:'mm',min:30,max:200,step:5,def:100},{key:'Q',label:'펌프 유량',unit:'L/min',min:1,max:100,step:1,def:20},{key:'p',label:'릴리프 설정 압력',unit:'MPa',min:1,max:21,step:.5,def:7},{key:'eta',label:'펌프 전효율',unit:'%',min:50,max:95,step:1,def:85}],
  measure:p=>{const A1=Math.PI*p.d1**2/4,A2=Math.PI*p.d2**2/4;return {F2:{v:p.F1*A2/A1,u:'N',l:'큰 피스톤이 드는 힘'},Fc:{v:p.p*A2/1000,u:'kN',l:'실린더 최대 힘(릴리프 압력 × 넓이)'},v:{v:p.Q/1000/(A2/1e6),u:'m/min',l:'실린더 속도 Q/A'},L:{v:p.p*p.Q/60/(p.eta/100),u:'kW',l:'펌프 축동력 pQ/η'}};},
  svg:(p,m)=>{const w1=p.d1*.8,w2=p.d2*.8;return `<rect class="o fill" x="${200-w1/2}" y="200" width="${w1}" height="160"/><rect class="o fill" x="${520-w2/2}" y="200" width="${w2}" height="160"/><rect class="area" x="${200-w1/2+1}" y="240" width="${w1-2}" height="120"/><rect class="area" x="${520-w2/2+1}" y="240" width="${w2-2}" height="120"/>
    <rect class="o" x="${200+w1/2}" y="340" width="${520-w2/2-200-w1/2}" height="20"/><rect class="o fill hl" x="${200-w1/2}" y="228" width="${w1}" height="12"/><rect class="o fill hl" x="${520-w2/2}" y="228" width="${w2}" height="12"/>
    ${arrow(200,150,200,224)}<text class="lb a" x="200" y="140">${p.F1} N</text>${arrow(520,224,520,150)}<text class="lb a" x="520" y="140">${f(m.F2.v)} N</text>
    <text class="tx c" x="200" y="380">d₁ ${p.d1} mm</text><text class="tx c" x="520" y="380">d₂ ${p.d2} mm</text>`;}},
 // 선반: 공작물 지름 D, 회전수 N, 이송 f, 깎는 길이 L, 공구 끝 반지름 r
 lathe:{name:'선반',params:[{key:'D',label:'공작물 지름',unit:'mm',min:10,max:300,step:5,def:80},{key:'N',label:'회전수',unit:'rpm',min:50,max:3000,step:10,def:500},{key:'fd',label:'이송',unit:'mm/rev',min:.05,max:1,step:.01,def:.2},{key:'L',label:'깎는 길이',unit:'mm',min:10,max:600,step:10,def:200},{key:'r',label:'공구 끝 반지름',unit:'mm',min:.2,max:2,step:.1,def:.8}],
  measure:p=>({V:{v:Math.PI*p.D*p.N/1000,u:'m/min',l:'절삭속도 V'},T:{v:p.L/(p.fd*p.N),u:'min',l:'가공 시간'},Ra:{v:p.fd**2/(8*p.r)*1000,u:'μm',l:'이론 거칠기 f²/(8r)'}}),
  svg:(p,m)=>{const h=Math.max(10,p.D*.6),l=Math.min(400,p.L*.8);let th='';for(let x=200;x<200+l;x+=Math.max(4,p.fd*30))th+=`<line class="t" x1="${x}" y1="${230-h/2}" x2="${x+3}" y2="${230+h/2}"/>`;
   return `${hatch(80,150,80,160)}<rect class="o fill" x="160" y="${230-h/2}" width="${l+60}" height="${h}"/>${th}<polygon class="o fill hl" points="${200+l},${230+h/2} ${230+l},${230+h/2+50} ${260+l},${230+h/2+50}"/>
    <path class="o" d="M120 ${230-h/2-30} a 30 30 0 1 1 0 ${h+60}" marker-end="url(#lbA)"/><text class="lb a" x="110" y="${230-h/2-40}">${p.N} rpm</text><text class="lb hl" x="${200+l/2}" y="${230+h/2+80}">V = ${f(m.V.v)} m/min</text>`;}},
 // 스프링-질량-댐퍼: 질량 m, 스프링 k, 감쇠 c, 떨림 진동수 fd
 spring:{name:'스프링-질량-댐퍼',params:[{key:'m',label:'질량',unit:'kg',min:1,max:100,step:1,def:10},{key:'k',label:'스프링 상수',unit:'N/m',min:500,max:50000,step:500,def:4000},{key:'c',label:'감쇠계수',unit:'N·s/m',min:0,max:2000,step:10,def:0},{key:'fd',label:'바닥 떨림 진동수',unit:'Hz',min:.5,max:30,step:.1,def:5}],
  measure:p=>{const wn=Math.sqrt(p.k/p.m),fn=wn/(2*Math.PI),z=p.c/(2*Math.sqrt(p.m*p.k)),r=p.fd/fn,TR=Math.sqrt((1+(2*z*r)**2)/((1-r*r)**2+(2*z*r)**2));
   return {fn:{v:fn,u:'Hz',l:'고유진동수 fn'},z:{v:z,u:'',l:'감쇠비 ζ'},r:{v:r,u:'',l:'진동수비 r'},TR:{v:TR,u:'',l:'전달률 TR'},T:{v:1/fn,u:'s',l:'주기',hide:1}};},
  svg:(p,m)=>{const amp=Math.min(60,m.TR.v*12);let z='';for(let i=0;i<10;i++)z+=`${i%2?370:390},${150+i*14} `;
   let wave='M520 200';for(let x=520;x<=740;x+=4)wave+=` L${x} ${200-amp*Math.exp(-m.z.v*(x-520)/40)*Math.sin((x-520)/12)}`;
   return `${hatch(300,90,160,16)}<polyline class="o" points="380,106 380,150 ${z}380,290" style="fill:none"/><rect class="o" x="415" y="120" width="20" height="100"/><line class="o" x1="425" y1="106" x2="425" y2="120"/><line class="o" x1="425" y1="200" x2="425" y2="290"/>
    <rect class="o fill hl" x="350" y="290" width="110" height="${40+Math.min(50,p.m/2)}"/><text class="lb" x="405" y="${320+Math.min(25,p.m/4)}">${p.m} kg</text>
    <path class="o hl" d="${wave}" style="fill:none"/><text class="lb a" x="630" y="290">TR = ${f(m.TR.v,2)}</text><text class="tx" x="530" y="120">fn = ${f(m.fn.v,2)} Hz</text>`;}},
 // 기어열: 두 단(Z₁ → Z₂ = Z₃ → Z₄), 모듈 m
 gear:{name:'기어열',params:[{key:'N1',label:'첫 기어 회전수',unit:'rpm',min:100,max:3000,step:50,def:1200},{key:'Z1',label:'Z₁',unit:'',min:10,max:80,step:1,def:20},{key:'Z2',label:'Z₂',unit:'',min:10,max:120,step:1,def:60},{key:'Z3',label:'Z₃',unit:'',min:10,max:80,step:1,def:20},{key:'Z4',label:'Z₄',unit:'',min:10,max:120,step:1,def:40},{key:'mo',label:'모듈',unit:'',min:1,max:10,step:.5,def:3}],
  measure:p=>({N2:{v:p.N1*p.Z1/p.Z2,u:'rpm',l:'둘째 축 회전수'},N4:{v:p.N1*p.Z1/p.Z2*p.Z3/p.Z4,u:'rpm',l:'마지막 회전수'},C:{v:p.mo*(p.Z1+p.Z2)/2,u:'mm',l:'첫 단 중심거리'},i:{v:p.Z2/p.Z1*p.Z4/p.Z3,u:'',l:'감속비',hide:1}}),
  svg:(p,m)=>{const s=1.6,g=(cx,cy,Z,cls='')=>`<circle class="o fill ${cls}" cx="${cx}" cy="${cy}" r="${Z*s}"/><circle class="o" cx="${cx}" cy="${cy}" r="6"/><text class="tx c" x="${cx}" y="${cy-Z*s-8}">Z ${Z}</text>`;
   const x1=120+p.Z1*s,x2=x1+(p.Z1+p.Z2)*s,x3=x2,x4=x3+(p.Z3+p.Z4)*s;
   return `<g transform="scale(${Math.min(1,700/(x4+p.Z4*s+10),430/(360+p.Z4*s+10))})">${g(x1,170,p.Z1,'hl')}${g(x2,170,p.Z2)}${g(x3,360,p.Z3)}${g(x4,360,p.Z4,'hl')}<line class="c" x1="${x2}" y1="170" x2="${x3}" y2="360"/></g>
    <text class="lb a" x="120" y="440" text-anchor="start">${p.N1} rpm → ${f(m.N4.v)} rpm</text>`;}},
 // 벨트: 긴장측 T₁, 마찰계수 μ, 감긴 각 θ, 속도 v
 belt:{name:'벨트 전동',params:[{key:'T1',label:'긴장측 장력 T₁',unit:'N',min:100,max:5000,step:50,def:1500},{key:'mu',label:'마찰계수 μ',unit:'',min:.1,max:.6,step:.01,def:.3},{key:'th',label:'감긴 각 θ',unit:'°',min:90,max:270,step:5,def:180},{key:'v',label:'벨트 속도',unit:'m/s',min:1,max:40,step:.5,def:10}],
  measure:p=>{const e=Math.exp(p.mu*p.th*R),T2=p.T1/e;return {ratio:{v:e,u:'',l:'장력비 T₁/T₂ = e^(μθ)'},T2:{v:T2,u:'N',l:'이완측 장력 T₂'},Te:{v:p.T1-T2,u:'N',l:'유효장력'},P:{v:(p.T1-T2)*p.v/1000,u:'kW',l:'전달 동력'}};},
  svg:(p,m)=>`<circle class="o fill" cx="220" cy="230" r="80"/><circle class="o fill" cx="580" cy="230" r="80"/><line class="o hl" x1="220" y1="150" x2="580" y2="150" style="stroke-width:${2+m.ratio.v}"/><line class="o" x1="220" y1="310" x2="580" y2="310"/>
   <path class="o hl" d="M220 150 A 80 80 0 0 0 220 310" style="fill:none;stroke-width:4"/><text class="lb a" x="400" y="138">T₁ = ${p.T1} N</text><text class="lb b" x="400" y="336">T₂ = ${f(m.T2.v)} N</text><text class="tx c" x="220" y="236">θ ${p.th}°</text>`},
});
})();
