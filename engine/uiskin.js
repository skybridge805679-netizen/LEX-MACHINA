'use strict';
// UI 테마(회화창·일시정지 모양) — 설정에서 고른다. <html data-ui="…">로 넣고 모양은 engine/uiskin.css.
//  그림(모서리·구분 장식·넘김 보석·문양·바탕판)은 assets/ui-skin/<테마>/ — 2026.12.02 이 세션에서 NAI로 뽑아 검수한 것(주문서 밖, 다시 뽑을 땐 UI 전용 화풍으로).
//  홀로그램은 그림 없이 CSS만(선과 빛이라 그림이 오히려 뭉개진다).
const UISkin=(()=>{
const KEY='orpheia-mech-ui';
const LIST=[
 {id:'brass',name:'황동 마법공학',sw:'linear-gradient(90deg,#0c1c38 60%,#c9a24e 60% 75%,#4fd8ff 75%)'},
 {id:'arcane',name:'보라 마도서',sw:'linear-gradient(90deg,#1b1030 60%,#c9c6dc 60% 75%,#b48cff 75%)'},
 {id:'parch',name:'양피지 모험록',sw:'linear-gradient(90deg,#f3e2bc 60%,#7a4e24 60% 75%,#c8902c 75%)'},
 {id:'crystal',name:'수정 백금',sw:'linear-gradient(90deg,#e8f2fd 60%,#8ea6c2 60% 75%,#3fa6ff 75%)'},
 {id:'holo',name:'청사진 홀로그램',sw:'linear-gradient(90deg,#03141f 60%,#4fd8ff 60% 75%,#0b3b52 75%)'},
];
function get(){try{const v=localStorage.getItem(KEY);if(LIST.some(x=>x.id===v))return v;}catch{}return 'brass';}
function apply(v=get()){document.documentElement.dataset.ui=v;}
function set(v){if(!LIST.some(x=>x.id===v))return;try{localStorage.setItem(KEY,v);}catch{}apply(v);}
function html(){const cur=get();return `<div class="ui-skins">${LIST.map(x=>`<button type="button" data-skin="${x.id}" class="${x.id===cur?'on':''}"><i style="background:${x.sw}"></i>${x.name}</button>`).join('')}</div>`;}
function wire(box){box.querySelectorAll('[data-skin]').forEach(b=>b.onclick=e=>{e.preventDefault();e.stopPropagation();set(b.dataset.skin);try{SFX.play('select');}catch{}box.querySelectorAll('[data-skin]').forEach(x=>x.classList.toggle('on',x===b));});}
apply();
return {LIST,get,set,apply,html,wire};
})();
