'use strict';
// Sound effects: Web Audio 합성음 + 녹음 효과음 8종(assets/se, SE 표). SFX.play(name) from code or "@sfx name" in scripts.
const SFX=(()=>{
 const KEY='orpheia-sfx-v1';
 let set={volume:.6,muted:false};
 try{Object.assign(set,JSON.parse(localStorage.getItem(KEY)||'{}'));}catch{}
 const persist=()=>{try{localStorage.setItem(KEY,JSON.stringify(set));}catch{}};
 let ctx=null,master=null,noiseBuf=null;
 function init(){
  // Safari는 다른 소리(배경음 audio 태그)가 나거나 탭을 오가면 'interrupted'로 멈추고 저절로 돌아오지 않는다. running이 아니면 무조건 깨운다.
  if(ctx)return ctx.state!=='running'?ctx.resume().catch(()=>{}):null;
  const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
  ctx=new AC();master=ctx.createGain();master.gain.value=set.muted?0:set.volume;master.connect(ctx.destination);loadSE();
  noiseBuf=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
 }
 for(const ev of ['pointerdown','pointerup','click','touchend','keydown'])document.addEventListener(ev,init,{capture:true});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&ctx&&ctx.state!=='running')ctx.resume().catch(()=>{});});
 // Building blocks: a shaped tone and a filtered noise burst.
 function tone(f,t0,dur,{type='sine',vol=.3,to=null,attack=.005,release=null}={}){
  const o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime+t0;
  o.type=type;o.frequency.setValueAtTime(f,t);if(to)o.frequency.exponentialRampToValueAtTime(to,t+dur);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+attack);g.gain.exponentialRampToValueAtTime(.0001,t+(release??dur));
  o.connect(g).connect(master);o.start(t);o.stop(t+(release??dur)+.05);
 }
 function noise(t0,dur,{vol=.2,freq=1800,q=.8,type='bandpass',sweep=null}={}){
  const s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain(),t=ctx.currentTime+t0;
  s.buffer=noiseBuf;s.loop=dur>.5;f.type=type;f.frequency.setValueAtTime(freq,t);if(sweep)f.frequency.exponentialRampToValueAtTime(sweep,t+dur);f.Q.value=q;
  g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+dur);
  s.connect(f).connect(g).connect(master);s.start(t,Math.random()*.5);s.stop(t+dur+.05);
 }
 const SOUNDS={
  // UI
  select:()=>tone(1320,0,.06,{type:'triangle',vol:.12}),
  confirm:()=>{tone(880,0,.08,{type:'triangle',vol:.16});tone(1320,.06,.12,{type:'triangle',vol:.14});},
  save:()=>{[1047,1319,1568].forEach((f,i)=>tone(f,i*.07,.25,{type:'sine',vol:.14}));},
  card:()=>{noise(0,.6,{vol:.12,freq:400,sweep:2400,q:.6});tone(220,0,.6,{type:'sine',vol:.08,to:440});},
  // Story
  alarm:()=>{for(let i=0;i<3;i++){tone(988,i*.42,.18,{type:'square',vol:.09});tone(740,i*.42+.2,.18,{type:'square',vol:.09});}},
  stamp:()=>{tone(90,0,.25,{type:'sine',vol:.5,to:45});noise(0,.12,{vol:.35,freq:600,type:'lowpass'});},
  phone:()=>{tone(400,0,.12,{type:'sine',vol:.25,to:1400});tone(1760,.11,.1,{type:'sine',vol:.12});},
  flash:()=>{[2093,2637,3136,3951].forEach((f,i)=>tone(f,i*.04,.4,{type:'sine',vol:.05}));},
  // Radio and dispatch
  radio:()=>{noise(0,.18,{vol:.18,freq:2200,q:1.2});tone(1450,.16,.09,{type:'sine',vol:.12});},
  transmit:()=>{tone(1200,0,.07,{type:'square',vol:.06});tone(1600,.08,.07,{type:'square',vol:.06});},
  correct:()=>{[784,988,1175,1568].forEach((f,i)=>tone(f,i*.08,.35,{type:'triangle',vol:.13}));},
  wrong:()=>{tone(196,0,.45,{type:'sawtooth',vol:.12,to:130});tone(185,.02,.45,{type:'sawtooth',vol:.08,to:123});},
  rewind:()=>{tone(300,0,.7,{type:'sine',vol:.18,to:1800});noise(0,.7,{vol:.12,freq:3000,sweep:300,q:1});[1568,1319,1047].forEach((f,i)=>tone(f,.5+i*.06,.2,{type:'sine',vol:.08}));},
  clear:()=>{[523,659,784,1047,1319].forEach((f,i)=>tone(f,i*.09,.5,{type:'triangle',vol:.12}));tone(1568,.5,.9,{type:'sine',vol:.08});},
  // 묵 배틀
  vb_start:()=>{tone(55,0,1.4,{type:'sine',vol:.55,to:40});noise(0,.9,{vol:.3,freq:180,type:'lowpass'});[110,165,220].forEach(f=>tone(f,0,1.6,{type:'sawtooth',vol:.04}));noise(.15,1.1,{vol:.12,freq:400,sweep:6000,q:.7});[0,.18,.36].forEach((t,i)=>{tone(70,t+.9,.22,{type:'sine',vol:.5,to:40});noise(t+.9,.12,{vol:.25,freq:300,type:'lowpass'});});},
  vb_go:()=>{noise(0,.25,{vol:.25,freq:900,sweep:5000,q:1.2});tone(660,0,.12,{type:'square',vol:.07});tone(990,.08,.2,{type:'square',vol:.07});},
  vb_break:()=>{noise(0,.18,{vol:.45,freq:7000,sweep:1200,q:1.5,type:'bandpass'});tone(90,0,.35,{type:'sine',vol:.6,to:40});[2637,3520,4186].forEach((f,i)=>tone(f,.03+i*.01,.6,{type:'triangle',vol:.05}));},
  vb_rip:()=>{for(let i=0;i<7;i++)noise(i*.035,.05,{vol:.25-i*.02,freq:2500+i*300,q:3,type:'bandpass'});noise(.25,.2,{vol:.1,freq:5000,type:'highpass'});},
  vb_finish:()=>{tone(45,0,1.2,{type:'sine',vol:.7,to:30});noise(0,.5,{vol:.5,freq:250,type:'lowpass'});noise(0,.3,{vol:.4,freq:8000,sweep:900,q:1.2});[523,784,1047,1568,2093].forEach((f,i)=>tone(f,.35+i*.07,1.2,{type:'triangle',vol:.06}));},
  vb_ink:()=>{tone(150,0,.3,{type:'sine',vol:.35,to:60});noise(0,.25,{vol:.3,freq:500,type:'lowpass'});for(let i=0;i<5;i++)tone(300+Math.random()*500,.1+i*.06,.08,{type:'sine',vol:.08,to:900});tone(233,.15,.5,{type:'sawtooth',vol:.05,to:110});},
  vb_combo:()=>{[1175,1568,2093].forEach((f,i)=>tone(f,i*.05,.18,{type:'square',vol:.05}));},
  vb_purify:()=>{[1047,1319,1568,2093,2637].forEach((f,i)=>tone(f,i*.12,1.6,{type:'sine',vol:.06}));noise(0,1.4,{vol:.04,freq:6000,type:'highpass'});},
  vb_bell:()=>{[220,330,440].forEach((f,i)=>tone(f,0,3.2,{type:'sine',vol:.12/(i+1)}));tone(659,.02,2.6,{type:'sine',vol:.03});},
  vb_ko:()=>{tone(50,0,1.4,{type:'sine',vol:.6,to:35});[392,523,659,784,1047].forEach((f,i)=>tone(f,.2+i*.1,1.4,{type:'triangle',vol:.08}));tone(1568,.8,2,{type:'sine',vol:.05});},
  vb_glitch:()=>{for(let i=0;i<9;i++){tone(200+Math.random()*1800,i*.045,.04,{type:'square',vol:.07});}noise(0,.5,{vol:.2,freq:3500,q:4,sweep:600});tone(880,.42,.25,{type:'square',vol:.06,to:110});tone(60,0,.3,{type:'sawtooth',vol:.15,to:30});},
  // 호러·긴장(@sfx 또는 @fx와 함께)
  thud:()=>{tone(70,0,.45,{vol:.75,to:32});noise(0,.16,{vol:.5,freq:280,type:'lowpass'});},
  heartbeat:()=>{[0,.85].forEach(t=>{tone(58,t,.18,{vol:.75,to:40});tone(52,t+.2,.22,{vol:.55,to:36});});},
  hum:()=>{tone(60,0,4,{type:'sawtooth',vol:.035,attack:.9,release:4});tone(120,0,4,{type:'sine',vol:.05,attack:.9,release:4});},
  hiss:()=>noise(0,3,{vol:.05,freq:4500,type:'highpass'}),
  dial:()=>{for(let i=0;i<7;i++)noise(.05+i*.085,.02,{vol:.3,freq:2600,q:2});tone(180,0,.75,{type:'sawtooth',vol:.02});},
  knock:()=>{[0,.26,.48].forEach(t=>{tone(105,t,.13,{vol:.55,to:68});noise(t,.06,{vol:.3,freq:900,type:'lowpass'});});},
  tick:()=>{for(let i=0;i<4;i++){tone(2300,i*.9,.025,{type:'square',vol:.05});noise(i*.9,.02,{vol:.12,freq:3000,q:3});}},
  ring:()=>{for(let r=0;r<2;r++)for(let i=0;i<14;i++)tone(i%2?1250:960,r*2.4+i*.07,.06,{type:'triangle',vol:.07});},
  vb_end:()=>{[392,494,587].forEach((f,i)=>tone(f,i*.1,.6,{type:'triangle',vol:.09}));},
  // 전투 타격 단계(2026.12.03): 세기에 따라 1 가벼움 → 4 결정타(engine/battle.js impact)
  hit1:()=>{noise(0,.07,{vol:.28,freq:2600,q:1.1});tone(180,0,.08,{vol:.25,to:110});},
  hit2:()=>{noise(0,.12,{vol:.4,freq:1800,sweep:700,q:.9});tone(140,0,.16,{vol:.45,to:70});tone(900,0,.05,{type:'square',vol:.05});},
  hit3:()=>{noise(0,.2,{vol:.5,freq:3200,sweep:500,q:.8});tone(110,0,.3,{vol:.65,to:45});tone(70,.02,.35,{vol:.4,to:35});noise(.04,.25,{vol:.18,freq:6000,type:'highpass'});},
  hit4:()=>{tone(60,0,.9,{vol:.8,to:28});noise(0,.35,{vol:.6,freq:2400,sweep:300,q:.7});noise(.05,.6,{vol:.22,freq:7000,type:'highpass'});[1568,2093,2637].forEach((f,i)=>tone(f,.06+i*.04,.5,{type:'triangle',vol:.06}));},
  overkill:()=>{tone(45,0,1.3,{vol:.7,to:25});noise(0,.9,{vol:.35,freq:900,sweep:120,q:.5,type:'lowpass'});[523,784,1047,1568].forEach((f,i)=>tone(f,.1+i*.06,.7,{type:'sawtooth',vol:.035}));},
  // 속성 덧소리
  el_rul:()=>{[2400,2400,3200].forEach((f,i)=>tone(f,i*.05,.03,{type:'square',vol:.05}));},
  el_steel:()=>{[523,1245,2093].forEach(f=>tone(f,0,.6,{type:'triangle',vol:.07,release:.6}));noise(0,.05,{vol:.25,freq:5000,q:3});},
  el_fire:()=>{noise(0,.5,{vol:.25,freq:900,sweep:3000,q:.4,type:'lowpass'});for(let i=0;i<6;i++)noise(.05+Math.random()*.35,.02,{vol:.18,freq:3500,q:2});},
  el_water:()=>{noise(0,.35,{vol:.3,freq:600,sweep:2200,q:1.4});tone(500,.02,.2,{vol:.12,to:1400});tone(700,.12,.18,{vol:.08,to:1800});},
  el_wind:()=>{noise(0,.55,{vol:.3,freq:400,sweep:3500,q:2.5});noise(.15,.4,{vol:.15,freq:3000,sweep:600,q:2});},
  el_thunder:()=>{for(let i=0;i<8;i++)tone(200+Math.random()*2200,i*.025,.03,{type:'sawtooth',vol:.09});noise(.18,.4,{vol:.35,freq:300,type:'lowpass'});},
  el_crystal:()=>{[2093,2637,3136,4186].forEach((f,i)=>tone(f,i*.035,.7,{type:'sine',vol:.06}));},
  el_forge:()=>{tone(220,0,.5,{type:'triangle',vol:.12,release:.5});tone(660,0,.4,{type:'triangle',vol:.06});noise(0,.04,{vol:.4,freq:3000,q:2});noise(.06,.35,{vol:.1,freq:1200,type:'lowpass'});},
 };
 // Text blips ("뽁뽁뽁"): each speaker has a voice pitch; spaces and punctuation stay silent,
 // narration is softer; only every other character sounds so fast text does not turn into a buzz.
 const VOICE={orpheia:[880,'triangle'],harin:[700,'square'],instructor:[330,'triangle'],jian:[560,'sine'],sangcheol:[440,'square'],other:[520,'triangle'],narration:[620,'sine',.035]};
 let blipN=0,lastBlip=0;
 function blip(who,ch){
  if(set.muted||set.blip===false||!ctx||ctx.state!=='running')return;
  if(!ch||/[\s.,!?…~·\-—"“”'()「」\[\]]/.test(ch))return;
  const now=performance.now();if(now-lastBlip<38||(blipN++%2))return;lastBlip=now;
  const [f,type,vol=.07]=VOICE[who]||VOICE.other;
  tone(f*(.94+Math.random()*.12),0,.045,{type,vol,attack:.002});
 }
 function setBlip(on){set.blip=on;persist();}
 // 녹음 효과음(assets/se/se_<이름>.mp3): 받아 둔 것이 있으면 그 파일로, 아직이거나 없으면 위의 합성음으로.
 // max = 그 길이에서 잘라 fade로 줄임(파일 뒤 꼬리·긴 반주가 다음 소리를 덮지 않게), fb = 파일이 없을 때 대신 낼 합성음.
 const SE={correct:{max:1.6},wrong:{max:1.2},save:{max:3.8},engrave:{max:3.9,fb:'vb_break'},levelup:{max:3.9,fb:'clear'},
  victory:{max:4.5,fb:'clear'},weak:{max:2.2,fb:'vb_combo'},allout:{max:3.2,fb:'vb_ko'}};
 const seBuf={},seNow={};let seAsked=false;
 function loadSE(){if(seAsked||!ctx)return;seAsked=true;
  for(const n of Object.keys(SE))fetch((typeof asset==='function'?asset:(x=>'assets/'+x))(`se/se_${n}.mp3`)).then(r=>r.ok?r.arrayBuffer():Promise.reject())
   .then(b=>new Promise((ok,no)=>ctx.decodeAudioData(b,ok,no))).then(buf=>{seBuf[n]=buf;}).catch(()=>{});}
 function playSE(name){const b=seBuf[name],o=SE[name];if(!b)return false;
  try{seNow[name]?.stop();}catch{}
  const src=ctx.createBufferSource(),g=ctx.createGain(),t=ctx.currentTime,len=Math.min(b.duration,o.max||b.duration),fade=Math.min(.35,len*.25);
  src.buffer=b;g.gain.setValueAtTime(o.vol??.85,t);g.gain.setValueAtTime(o.vol??.85,t+len-fade);g.gain.linearRampToValueAtTime(0,t+len);
  src.connect(g).connect(master);src.start(t);src.stop(t+len+.02);seNow[name]=src;src.onended=()=>{if(seNow[name]===src)delete seNow[name];};return true;}
 function fire(name){if(playSE(name))return;const f=SOUNDS[name]||SOUNDS[SE[name]?.fb];if(f)try{f();}catch{}}
 function play(name){if(set.muted||!ctx||!(SOUNDS[name]||SE[name]))return;loadSE();
  if(ctx.state!=='running'){ctx.resume().then(()=>{if(ctx.state==='running')fire(name);}).catch(()=>{});return;}
  fire(name);}
 function setVolume(v){set.volume=v;persist();if(master)master.gain.value=set.muted?0:v;}
 function setMuted(m){set.muted=m;persist();if(master)master.gain.value=m?0:set.volume;}
 return {blip,setBlip,play,setVolume,setMuted,settings:()=>({...set}),names:[...new Set([...Object.keys(SOUNDS),...Object.keys(SE)])]};
})();
