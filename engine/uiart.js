'use strict';
// 화면 그림 — 아이콘·카드 틀·효과·장식(2026.12.03 NAI로 뽑아 고름)
//  assets/ui-icon/ico_el_<속성>·ico_st_<상태>·ico_it_<물건> · assets/ui-card/cf_<종류> · assets/ui-fx/fx_* · assets/ui-deco/ui_*
//  그림이 없으면(지워졌거나 아직 없으면) 아이콘은 대신 글자(alt)로 바뀐다.
//  효과(fx_*)는 검은 바탕 빛 그림 — 밝기를 투명도로 바꿔 얹는다(color를 주면 그 색으로 물들이고, 없으면 원래 색 그대로).
const UIArt=(()=>{
 const P={icon:'assets/ui-icon/',card:'assets/ui-card/',fx:'assets/ui-fx/',deco:'assets/ui-deco/'};
 const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 const ico=(name,alt,cls='')=>`<img class="ua-ico ${cls}" src="${P.icon}${name}.webp" alt="${esc(alt)}" title="${esc(alt)}" draggable="false" onerror="this.replaceWith(document.createTextNode(this.alt))">`;
 const hanja=e=>typeof Elements!=='undefined'?Elements.get(e).hanja:e;
 const el=(e,cls='')=>e?ico('ico_el_'+e,hanja(e),'ua-el '+cls):'無';
 const ST={burn:'burn',weak:'weak',slow:'slow',guard:'guard',regen:'regen',disg:'disg',stun:'down',down:'down'};
 const ST_NAME={burn:'화상',weak:'침식',slow:'늦춤',guard:'방어',regen:'장벽 재생',disg:'단위 위장',stun:'제동',down:'탈진'};
 const st=(k,cls='')=>ST[k]?ico('ico_st_'+ST[k],ST_NAME[k]||k,'ua-st '+cls):'';
 const it=(k,alt='',cls='')=>ico('ico_it_'+k,alt||k,'ua-it '+cls);
 const card=t=>`url('${new URL(P.card+'cf_'+t+'.webp',document.baseURI).href}')`;
 const deco=n=>`${P.deco}${n}.webp`;
 const cache={};
 function tinted(name,color){const k=name+(color||'');if(cache[k])return cache[k];
  return cache[k]=new Promise(ok=>{const im=new Image();im.onload=()=>{try{const c=document.createElement('canvas');c.width=im.width;c.height=im.height;const x=c.getContext('2d');x.drawImage(im,0,0);
    const d=x.getImageData(0,0,c.width,c.height),p=d.data,h=(color||'#ffffff').replace('#',''),r=parseInt(h.slice(0,2),16),g=parseInt(h.slice(2,4),16),b=parseInt(h.slice(4,6),16);
    if(color)for(let i=0;i<p.length;i+=4){const l=Math.max(p[i],p[i+1],p[i+2])/255,w=Math.pow(l,1.6);p[i]=r+(255-r)*w*.8;p[i+1]=g+(255-g)*w*.8;p[i+2]=b+(255-b)*w*.8;p[i+3]=Math.min(255,l*300);}
    else for(let i=0;i<p.length;i+=4){const m=Math.max(p[i],p[i+1],p[i+2]),a=Math.min(255,m*1.15);if(a>0){const u=255/Math.max(m,1);p[i]=Math.min(255,p[i]*u);p[i+1]=Math.min(255,p[i+1]*u);p[i+2]=Math.min(255,p[i+2]*u);}p[i+3]=a;}
    x.putImageData(d,0,0);ok(c.toDataURL());}catch(e){ok(P.fx+name+'.webp');}};im.onerror=()=>ok(null);im.src=P.fx+name+'.webp';});}
 // host 안 (x, y)에 효과 한 장을 잠깐 띄운다
 async function burst(host,x,y,name,o={}){if(!host)return;const src=await tinted(name,o.color);if(!src||!host.isConnected)return;
  const im=document.createElement('img');im.className='ua-fx '+(o.cls||'');im.src=src;im.alt='';
  im.style.cssText=`left:${x}px;top:${y}px;width:${o.size||360}px;--ms:${o.ms||650}ms;--r0:${o.r0||0}deg;--r1:${o.r1||0}deg;--o:${o.op||1}`;
  host.appendChild(im);setTimeout(()=>im.remove(),(o.ms||650)+50);}
 // 쓰기 전에 미리 불러 두기(첫 타격이 늦지 않게)
 function preload(list){for(const [n,c] of list)tinted(n,c);}
 return {P,ico,el,st,it,card,deco,burst,tinted,preload};
})();
