'use strict';
// Background music: tracks live in assets/bgm/<name>.mp3.
// Scenes pick a track from their background; quizzes switch to the exam theme;
// a script can override with "@bgm name" until the next background change.
const BGM=(()=>{
 const KEY='orpheia-bgm-v1';
 const SONGS=['song_ch01','song_ch02','song_ch03','song_ch04','song_ch05','song_ch06','song_ch07','song_ch08','song_ch09','song_ch10','song_ch11','song_ch12','song_ch13','song_ch14','song_ch15','song_ch16','song_ch17','song_ch18','song_ch19','song_ch20','song_ch21','song_ch22','song_ch23','song_ep'];
 const ERA=['bgm_era_ancient','bgm_era_goryeo','bgm_era_joseon','bgm_era_joseon_late','bgm_era_modern','bgm_era_colonial','bgm_era_contemporary'];
 // LEX MACHINA 새 BGM 55곡 (2026.12.04 전면 개편)
 const TRACKS=[
  'bgm_approach','bgm_battle','bgm_battle2','bgm_battle_first','bgm_bond','bgm_boss','bgm_comedy',
  'bgm_daily','bgm_daily_vocal','bgm_duel','bgm_duel_crystal','bgm_duel_fire','bgm_duel_forge',
  'bgm_duel_rul','bgm_duel_steel','bgm_duel_thunder','bgm_duel_water','bgm_duel_wind',
  'bgm_dungeon','bgm_dungeon_deep','bgm_ending','bgm_exam','bgm_field','bgm_final','bgm_gameover',
  'bgm_greenhouse','bgm_intimate_dark','bgm_intimate_sultry','bgm_intimate_tune','bgm_intimate_warm',
  'bgm_night','bgm_noble','bgm_ominous','bgm_op','bgm_orpheia','bgm_reactor',
  'bgm_region_crystal','bgm_region_fire','bgm_region_forge','bgm_region_steel','bgm_region_thunder',
  'bgm_region_water','bgm_region_wind','bgm_result','bgm_romance','bgm_sad','bgm_sanctuary',
  'bgm_shop','bgm_study','bgm_tension','bgm_throne','bgm_title','bgm_town','bgm_workshop','bgm_world'
 ];
 // 옛 한국사판 트랙 이름 및 미생성 곡 자동 폴백
 const FB={
  bgm_challenge:'bgm_battle',bgm_outing:'bgm_field',bgm_night_shift:'bgm_night',bgm_tragic:'bgm_sad',
  bgm_horror:'bgm_ominous',bgm_exorcist:'bgm_boss',bgm_muk:'bgm_duel',bgm_sayeon:'bgm_tension',
  bgm_babies:'bgm_comedy',bgm_jealous:'bgm_comedy',bgm_family:'bgm_greenhouse',bgm_clinic:'bgm_daily',
  bgm_contract:'bgm_sanctuary',song_end_hero:'bgm_romance',song_end_muk:'bgm_orpheia',
  song_end_orpheia:'bgm_ending',song_end_fail:'bgm_gameover',
  ...Object.fromEntries(ERA.map(e=>[e,'bgm_field']))
 };
 // 배경 이름 규칙: 표에 없으면 접두어로 고른다(새 장을 써도 BGM 표를 고칠 필요가 없게).
 const TRAGIC=/ugeumchi|jeju_43|gwangju_1980|heungnam|samjeondo|gyeongbokgung_ruin|okhoru|jungmyeongjeon|harbin|kokumin_school|bupyeong|tomak|namhansanseong|jinju_1862|pyeongyang_fall|hwangsan|myeonghakso|cg_ch02_dallae_siege|cg_ch03_(gungnae_messenger|hanseong_refugees)|cg_ch06_poseokjeong|cg_ch07_dongbuk|cg_ch11_ruin|cg_ch12_choa_jeongju|cg_ch14_imo|cg_ch17_survey|cg_ch20_school|cg_ch21_(jeju|tentschool)|cg_ch22_bomnae_sitin/;
 const ROMANCE=/kiln|drying|cinema(?!_spill)|farewell|yakgwa|dano_wink|cg_ch12_(seola_dance|seola_secret)|cg_ch13_bada_abalone|cg_ch15_ellie_organ|cg_ch19_date|cg_ch20_saebyeok_(hood_off|dawn)/;
 const COMEDY=/^cg_yeoul_(fall|father|market)$|^cg_ch01_(firespirit|noeul_pounce)$|^cg_ch02_(noeul_tackle|dallae_fall)$|^cg_ch03_(capsize|eunsil|campfire)$|^cg_ch04_(gaon|ara)$|^cg_ch05_haerang_(carry|wet)$|^cg_ch06_(seasick|sara_mask|sara)$|^cg_ch07_(maru|gwageo_caught)$|^cg_ch08_(soebyeol|fashion|fashion_fall)$|^cg_ch09_yeoul_duel$|^cg_ch10_(crossdress|hide_hug|sodam_books)$|^cg_ch11_(recoil|tsubaki)$|^cg_ch12_(hwaseon_fall|choryeon_string|seola_screen|sisters|choa)$|^cg_ch13_(catch|bada)$|^cg_ch14_garam$|^cg_ch15_ellie$|^cg_ch16_rivals_fall$|^cg_ch17_(bori_spill|chunmei)$|^cg_ch18_measure$|^cg_ch19_cinema_spill$|^cg_ch20_tangle$|^cg_ch22_bomnae$|^cg_ch23_moa$/;
 const eraOf=ch=>{return '';};
 const byRule=n=>{
  if(/^cg_mv_(ch\d\d)/.test(n))return 'song_'+n.match(/^cg_mv_(ch\d\d)/)[1];
  if(n==='cg_ep_release'||n==='cg_ep_all')return 'bgm_ending';
  if(n==='cg_end_orpheia')return 'bgm_ending';
  if(n==='cg_end_fail')return 'bgm_gameover';
  // LEX MACHINA 친밀·조율 장면 자동 분기
  if(/^cg_h_.*(tessa|torca|philia|calorie|entro|vespa|mer|berna|cavita|marten|pasca|melty|micra|zaira|rezona|shafty|geary|pixie|slime|dragon|scorpion|gargoyle|kitsune)/.test(n))return 'bgm_intimate_tune';
  if(/^cg_h_.*(celestia|vivian|silvia|throne|demon|interrog)/.test(n))return 'bgm_intimate_dark';
  if(/^cg_h_.*(victoria|leona|ariana|twins|charlotte|claudia|sofa|armory|mirror|lap)/.test(n))return 'bgm_intimate_sultry';
  if(/^cg_h_/.test(n))return 'bgm_intimate_warm';
  if(/orpheia|dive_hand|timeline_dive/.test(n))return 'bgm_orpheia';
  if(/_h\d+$|^cg_sp_nt2?_/.test(n))return 'bgm_intimate_warm';
  if(/^cg_kk_/.test(n))return 'bgm_romance';
  if(TRAGIC.test(n))return 'bgm_sad';
  if(ROMANCE.test(n))return 'bgm_romance';
  if(COMEDY.test(n))return 'bgm_comedy';
  if(/^(bg_era_|cg_ch\d\d_)/.test(n))return 'bgm_field';
  return '';
 };
 const SCENE={
  bg_study_room:'bgm_night',bg_training_room:'bgm_daily',bg_training_room_night:'bgm_night',bg_center_lobby:'bgm_daily',bg_cafeteria:'bgm_daily',bg_break_room:'bgm_night',
  bg_cherry_street:'bgm_field',bg_riverside_day:'bgm_field',bg_snow_street:'bgm_field',bg_spring_cherry:'bgm_orpheia',
  bg_exam_hall:'bgm_exam',bg_exam_room:'bgm_exam',bg_my_room_night:'bgm_night',bg_lecture_room:'bgm_study',bg_study_cafe:'bgm_study',bg_street_evening:'bgm_night',bg_museum_hall:'bgm_sanctuary',
  // LEX MACHINA 왕도 아르카디아 장면 매핑
  bg_arcadia_guild:'bgm_daily',bg_arcadia_market:'bgm_town',bg_arcadia_greenhouse:'bgm_greenhouse',
  bg_arcadia_archive:'bgm_study',bg_arcadia_noble:'bgm_noble',bg_arcadia_salon:'bgm_noble',
  bg_arcadia_opera:'bgm_noble',bg_arcadia_manor_study:'bgm_noble',bg_arcadia_fortress:'bgm_region_steel',
  bg_arcadia_furnace:'bgm_region_fire',bg_arcadia_smithy:'bgm_region_forge',bg_arcadia_canal:'bgm_region_water',
  bg_arcadia_steam_bath:'bgm_intimate_sultry',bg_arcadia_barracks:'bgm_region_steel',
 };
 let set={volume:.5,muted:false};
 try{Object.assign(set,JSON.parse(localStorage.getItem(KEY)||'{}'));}catch{}
 const persist=()=>{try{localStorage.setItem(KEY,JSON.stringify(set));}catch{}};
 const ready=new Set(),src=n=>asset(`bgm/${n}.mp3`);
 // 파일 확인: HEAD가 404면 없음. HEAD를 막는 서버(405·403 등)나 네트워크 오류면 Range GET으로 한 번 더 보고, 그래도 판단이 안 되면 있다고 보고 재생을 시도한다(실패하면 그때 제외).
 const exists=async n=>{
  if(location.protocol==='file:')return true;
  try{const h=await fetch(src(n),{method:'HEAD'});if(h.ok)return true;if(h.status===404)return false;}catch{}
  try{const c=new AbortController(),g=await fetch(src(n),{headers:{Range:'bytes=0-0'},signal:c.signal});c.abort();return g.ok||g.status===206;}catch{return true;}
 };
 const probed=Promise.all(TRACKS.map(n=>exists(n).then(ok=>{if(ok)ready.add(n);})));
 const decks=[new Audio(),new Audio()];decks.forEach(a=>{a.loop=true;a.preload='none';a.volume=0;});
 let front=0,cur='',wanted='',unlocked=false;
 // 앞 곡의 play()가 늦게 끝나도(네트워크 지연) 그 사이 다른 곡으로 바뀌었으면 그 덱은 멈춘다. 예전엔 늦게 끝난 play가 볼륨을 다시 올려 두 곡이 겹쳤다.
 // 덱마다 페이드는 하나만 돈다: 새 페이드가 시작되면 그 덱의 이전 페이드(와 끝난 뒤의 pause)는 취소된다.
 // (곡이 0.7초 안에 연달아 바뀔 때, 앞 곡 페이드아웃의 pause가 방금 시작한 새 곡을 멈추던 문제를 막는다.)
 function fade(a,to,ms,done){const id=a._f=(a._f||0)+1,from=a.volume,t0=performance.now();const step=t=>{if(a._f!==id)return;const k=Math.min(1,(t-t0)/ms);a.volume=Math.max(0,Math.min(1,from+(to-from)*k));if(k<1)requestAnimationFrame(step);else done?.();};requestAnimationFrame(step);}
 const level=()=>set.muted?0:set.volume;
 function play(name){
  wanted=name||'';
  if(!unlocked)return;
  if(name&&!ready.has(name)&&FB[name])name=FB[name];
  if((name||'')===cur)return;
  const old=decks[front];cur=name||'';
  fade(old,0,700,()=>{if(old!==decks[front])old.pause();});
  if(!cur||!ready.has(cur))return;
  try{api.onplay&&api.onplay(cur);}catch{}
  front^=1;const a=decks[front];a._f=(a._f||0)+1;a.src=src(cur);a.currentTime=0;a.volume=0;   // a._f 증가: 이 덱에서 돌던 이전 페이드를 끊는다
  a.play().then(()=>{if(a!==decks[front]||cur!==name){a.pause();return;}fade(a,level(),900);decks.forEach(d=>{if(d!==a&&!d.paused&&d.volume===0)d.pause();});}).catch(e=>{console.warn('bgm',name,e.name);if(e.name==='NotSupportedError')ready.delete(name);if(e.name==='NotAllowedError'){unlocked=false;arm();}if(cur===name)cur='';});
 }
 const scene=bg=>{const n=String(bg||'').replace(/\.(png|webp)$/,'');if(/^cg_ev_/.test(n)||n==='bg_black')return;   // 역사 장면 CG·암전 배경은 지금 흐르는 곡을 그대로 둔다
 let t=SCENE[n]||byRule(n)||'bgm_daily';if(t.startsWith('song_')&&!ready.has(t))t='bgm_result';play(t);};
 // Browsers only allow audio after a user gesture.
 const unlock=()=>{if(unlocked)return;unlocked=true;probed.then(()=>{const w=wanted;cur='';play(w);});};
 // Shift·Ctrl 같은 키나 Esc는 브라우저가 「사용자 조작」으로 안 쳐 줘서 재생이 거부될 수 있다(NotAllowedError). 그러면 다시 잠그고 다음 클릭·키 입력 때 재시도한다.
 const arm=()=>{for(const ev of ['pointerdown','keydown'])document.addEventListener(ev,unlock,{once:true,capture:true});};
 arm();
 probed.then(()=>{if(unlocked){const w=wanted;cur='';play(w);}});
 function setVolume(v){set.volume=v;persist();decks[front].volume=level();}
 function setMuted(m){set.muted=m;persist();decks[front].volume=level();}
 const status=()=>({found:ready.size,total:TRACKS.length,current:cur,unlocked});
 const api={current:()=>cur,play,scene,setVolume,setMuted,settings:()=>({...set}),tracks:TRACKS,songs:SONGS,ready,status,whenReady:()=>probed,onplay:null,chapter:''};
 return api;
})();
