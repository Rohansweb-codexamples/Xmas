(() => {
'use strict';
const canvas=document.getElementById('film'),ctx=canvas.getContext('2d');
const $=id=>document.getElementById(id);
const ui={opening:$('opening'),end:$('filmEnd'),loading:$('loading'),subtitle:$('subtitle'),chapter:$('chapter'),line:$('line'),play:$('play'),seek:$('seek'),clock:$('clock'),progress:$('progress'),music:$('music'),mute:$('mute')};
const W=1920,H=1080,DURATION=84;
let time=0,playing=false,last=0,raf=0,muted=true,started=false;
const assets={village:new Image(),elf:new Image(),deer:new Image(),penguin:new Image()};
assets.village.src='../Whimsical North Pole Christmas Village.png';
assets.elf.src='../02-christmas-elf.png';assets.deer.src='../01-reindeer.png';assets.penguin.src='../14-christmas-penguin.png';
const chapters=[
{start:0,end:10,name:'THE NORTH POLE',caption:'At the very top of the world, Christmas was almost ready. But something was missing…',scene:'wide'},
{start:10,end:21,name:'SANTA’S WORKSHOP',caption:'Pip the elf discovered the golden star had vanished from the great village tree.',scene:'workshop'},
{start:21,end:33,name:'THE SEARCH BEGINS',caption:'With Comet the young reindeer by his side, Pip followed a trail into the snowy woods.',scene:'woods'},
{start:33,end:45,name:'A CLUE IN THE SNOW',caption:'Tiny footprints curved away from the path, towards a frozen lake hidden between the pines.',scene:'lake'},
{start:45,end:57,name:'A SURPRISE FRIEND',caption:'There, shivering beside a snowdrift, a little penguin guarded the missing star.',scene:'meet'},
{start:57,end:70,name:'HOMEWARD BOUND',caption:'Together, the friends carried the star home through the glowing village streets.',scene:'return'},
{start:70,end:84,name:'CHRISTMAS EVE',caption:'The star found its place again. And the North Pole shone brighter than ever.',scene:'finale'}
];
function clamp(v,a,b){return Math.max(a,Math.min(b,v))}
function ease(v){v=clamp(v,0,1);return v*v*(3-2*v)}
function chapterAt(t){return chapters.findIndex(c=>t>=c.start&&t<c.end)}
function text(str,x,y,size,color='#fff',align='center'){ctx.save();ctx.textAlign=align;ctx.fillStyle=color;ctx.font='700 '+size+'px "DM Sans",sans-serif';ctx.fillText(str,x,y);ctx.restore()}
function roundRect(x,y,w,h,r,fill){ctx.fillStyle=fill;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill()}
function star(x,y,r,rotation=0){ctx.save();ctx.translate(x,y);ctx.rotate(rotation);ctx.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,rr=i%2?r*.43:r;ctx.lineTo(Math.cos(a)*rr,Math.sin(a)*rr)}ctx.closePath();ctx.fillStyle='#ffe69a';ctx.shadowColor='#ffe69a';ctx.shadowBlur=45;ctx.fill();ctx.restore()}
function snow(t,amount=115){for(let i=0;i<amount;i++){const x=(i*173.71+Math.sin(t*.4+i)*35)%W,y=(i*97.13+t*(22+i%5)*2.2)%H,r=1+(i%4)*.65;ctx.globalAlpha=.25+(i%5)*.1;ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill()}ctx.globalAlpha=1}
function sky(t,warm=false){const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,warm?'#152c4a':'#081b35');g.addColorStop(.55,warm?'#54768a':'#244760');g.addColorStop(1,warm?'#e7cba2':'#a9c4d0');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);for(let i=0;i<95;i++){const x=(i*233)%W,y=(i*127)%570;ctx.globalAlpha=.25+(i%4)*.13;ctx.fillStyle='#fff';ctx.fillRect(x,y,3,3)}ctx.globalAlpha=1;const glow=ctx.createRadialGradient(1500,210,10,1500,210,380);glow.addColorStop(0,'#fff1c9aa');glow.addColorStop(1,'#fff1c900');ctx.fillStyle=glow;ctx.fillRect(1050,0,870,650);ctx.beginPath();ctx.arc(1500,205,66,0,Math.PI*2);ctx.fillStyle='#fff0ca';ctx.shadowColor='#fff0ca';ctx.shadowBlur=70;ctx.fill();ctx.shadowBlur=0}
function pine(x,base,s=1,shade='#164d48'){ctx.save();ctx.translate(x,base);ctx.scale(s,s);ctx.fillStyle='#684a36';ctx.fillRect(-15,-110,30,120);for(let i=0;i<4;i++){ctx.beginPath();ctx.moveTo(0,-430+i*90);ctx.lineTo(-125+i*12,-190+i*75);ctx.lineTo(125-i*12,-190+i*75);ctx.closePath();ctx.fillStyle=i%2?shade:'#1b5a50';ctx.fill();ctx.strokeStyle='#d9edf0';ctx.lineWidth=7;ctx.beginPath();ctx.moveTo(-85+i*9,-215+i*75);ctx.lineTo(0,-430+i*90);ctx.lineTo(85-i*9,-215+i*75);ctx.stroke()}ctx.restore()}
function house(x,y,s=1,lit=true){ctx.save();ctx.translate(x,y);ctx.scale(s,s);ctx.fillStyle='#9b4f43';ctx.fillRect(-160,-230,320,230);ctx.beginPath();ctx.moveTo(-195,-230);ctx.lineTo(0,-390);ctx.lineTo(195,-230);ctx.closePath();ctx.fillStyle='#30465a';ctx.fill();ctx.strokeStyle='#f2eee1';ctx.lineWidth=22;ctx.beginPath();ctx.moveTo(-190,-235);ctx.lineTo(0,-390);ctx.lineTo(190,-235);ctx.stroke();for(const xx of [-105,55]){ctx.fillStyle=lit?'#ffd77c':'#253c50';ctx.fillRect(xx,-175,62,78);if(lit){ctx.fillStyle='#fff0b5';ctx.fillRect(xx+27,-175,7,78);ctx.fillRect(xx,-139,62,7)}}ctx.fillStyle='#493a34';ctx.fillRect(-35,-110,70,110);ctx.restore()}
function ground(){ctx.fillStyle='#eaf2ee';ctx.beginPath();ctx.moveTo(0,790);ctx.bezierCurveTo(380,690,610,850,980,760);ctx.bezierCurveTo(1330,660,1570,800,1920,700);ctx.lineTo(1920,1080);ctx.lineTo(0,1080);ctx.fill();ctx.fillStyle='#fff';ctx.globalAlpha=.45;ctx.fillRect(0,900,W,180);ctx.globalAlpha=1}
function villageBackdrop(t){sky(t);if(assets.village.complete&&assets.village.naturalWidth)ctx.drawImage(assets.village,0,180,W,850);ctx.fillStyle='#081a2b22';ctx.fillRect(0,0,W,H);ground();for(let i=0;i<11;i++)pine(i*205-30,820+(i%3)*25,.55+(i%3)*.12,i%2?'#16463f':'#205d50');house(420,850,.9);house(1510,840,1.1);house(1120,870,.7);text('NORTH POLE',960,170,25,'#fff1c9')}
function workshop(t){sky(t,true);ground();for(let i=0;i<6;i++)pine(i*380-70,820,.7,'#28584d');ctx.fillStyle='#8d4939';ctx.fillRect(500,330,920,500);ctx.beginPath();ctx.moveTo(420,340);ctx.lineTo(960,80);ctx.lineTo(1500,340);ctx.closePath();ctx.fillStyle='#35485a';ctx.fill();ctx.strokeStyle='#f7eee0';ctx.lineWidth=28;ctx.stroke();ctx.fillStyle='#ffe4a0';ctx.font='800 45px "DM Sans"';ctx.textAlign='center';ctx.fillText('SANTA’S WORKSHOP',960,430);for(let i=0;i<4;i++){ctx.fillStyle='#ffd77a';ctx.shadowColor='#ffd77a';ctx.shadowBlur=35;ctx.fillRect(590+i*190,500,110,105);ctx.shadowBlur=0;ctx.fillStyle='#fff2be';ctx.fillRect(640+i*190,500,10,105);ctx.fillRect(590+i*190,548,110,9)}ctx.fillStyle='#55392f';ctx.fillRect(850,650,220,180);ctx.fillStyle='#e6b96c';ctx.fillRect(870,670,180,160);text('TOYS · TINSEL · MAGIC',960,900,22,'#fff2d6')}
function forest(t,ice=false){sky(t);for(let i=0;i<14;i++)pine(i*155-70,840+(i%4)*25,.7+(i%4)*.18,i%2?'#123f3e':'#1b594f');ground();if(ice){ctx.fillStyle='#b8d9e4';ctx.beginPath();ctx.ellipse(960,870,620,190,0,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#fff';ctx.lineWidth=9;ctx.beginPath();ctx.ellipse(960,870,570,160,0,0,Math.PI*2);ctx.stroke();for(let i=0;i<15;i++){ctx.strokeStyle='#fff9';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(500+i*65,800+(i%3)*35);ctx.lineTo(570+i*65,780+(i%4)*40);ctx.stroke()}}}
function drawChar(img,x,y,w,h,scale=1,flip=false){if(!img.complete||!img.naturalWidth)return;ctx.save();ctx.translate(x,y);if(flip)ctx.scale(-1,1);ctx.shadowColor='#07162488';ctx.shadowBlur=24;ctx.shadowOffsetY=14;ctx.drawImage(img,-w*scale/2,-h*scale,w*scale,h*scale);ctx.restore()}
function drawScene(t,index){const c=chapters[index],local=t-c.start,p=ease(local/Math.max(1,c.end-c.start));ctx.save();ctx.clearRect(0,0,W,H);
let zoom=1.02+Math.sin(t*.12)*.018,pan=Math.sin(t*.18)*20;ctx.translate(W/2,H/2);ctx.scale(zoom,zoom);ctx.translate(-W/2+pan,-H/2);
if(c.scene==='wide'||c.scene==='return'||c.scene==='finale'){villageBackdrop(t)}else if(c.scene==='workshop'){workshop(t)}else if(c.scene==='woods'){forest(t)}else if(c.scene==='lake'){forest(t,true)}else if(c.scene==='meet'){forest(t,true)}
const bob=Math.sin(t*3)*9;
if(c.scene==='workshop'){drawChar(assets.elf,760,825,210,350,1);if(local>5)drawChar(assets.deer,1120,850,340,330,1)}
if(c.scene==='woods'){drawChar(assets.elf,820+local*18,840+bob,205,350);drawChar(assets.deer,1110+local*16,850-bob,360,340)}
if(c.scene==='lake'){drawChar(assets.elf,690,850+bob,210,350);drawChar(assets.deer,1050,850,340,330)}
if(c.scene==='meet'){drawChar(assets.elf,650,850+bob,210,350);drawChar(assets.deer,990,850-bob,340,330);drawChar(assets.penguin,1290,870+bob,190,260);star(1300,575,48,t*.3)}
if(c.scene==='return'){drawChar(assets.elf,720+local*10,850+bob,210,350);drawChar(assets.deer,1010+local*10,850-bob,340,330);drawChar(assets.penguin,1280+local*10,875+bob,190,260);star(1280+local*10,585,42,t)}
if(c.scene==='finale'){drawChar(assets.elf,650,850+bob,210,350);drawChar(assets.deer,940,850-bob,340,330);drawChar(assets.penguin,1240,875+bob,190,260);star(960,255,90,t*.15);for(let i=0;i<5;i++){ctx.globalAlpha=.7;star(500+i*230,330+(i%2)*80,16,t+i)}} 
snow(t,c.scene==='workshop'?65:145);
const fadeIn=ease(local/.9),fadeOut=ease((c.end-t)/.8);ctx.fillStyle='#06101d';ctx.globalAlpha=1-Math.min(fadeIn,fadeOut);ctx.fillRect(0,0,W,H);ctx.restore();
}
function updateUI(){const i=chapterAt(Math.min(time,DURATION-.001)),c=chapters[Math.max(0,i)];if(c){ui.chapter.textContent=c.name;ui.line.textContent=c.caption;ui.subtitle.classList.add('visible')}else ui.subtitle.classList.remove('visible');ui.seek.value=time;ui.progress.style.width=(time/DURATION*100)+'%';ui.clock.textContent=stamp(time);ui.play.textContent=playing?'Ⅱ':'▶'}
function stamp(v){return String(Math.floor(v/60)).padStart(2,'0')+':'+String(Math.floor(v%60)).padStart(2,'0')}
function frame(now){if(!playing)return;const dt=Math.min(.05,(now-last)/1000||0);last=now;time=clamp(time+dt,0,DURATION);const i=chapterAt(Math.min(time,DURATION-.001));drawScene(time,Math.max(0,i));updateUI();if(time>=DURATION){playing=false;ui.end.classList.remove('hidden');updateUI();return}raf=requestAnimationFrame(frame)}
function start(){started=true;ui.opening.classList.add('hidden');ui.loading.classList.add('done');playing=true;last=performance.now();if(!muted)ui.music.play().catch(()=>{});cancelAnimationFrame(raf);raf=requestAnimationFrame(frame)}
function pause(){playing=false;cancelAnimationFrame(raf);ui.music.pause();updateUI()}
function toggle(){if(!started){start();return}if(playing)pause();else{playing=true;last=performance.now();if(!muted)ui.music.play().catch(()=>{});raf=requestAnimationFrame(frame);updateUI()}}
$('begin').addEventListener('click',start);ui.play.addEventListener('click',toggle);$('again').addEventListener('click',()=>{time=0;ui.end.classList.add('hidden');start()});
ui.seek.addEventListener('input',e=>{time=Number(e.target.value);drawScene(time,Math.max(0,chapterAt(Math.min(time,DURATION-.001))));updateUI()});
ui.mute.addEventListener('click',()=>{muted=!muted;ui.mute.textContent=muted?'SOUND OFF':'SOUND ON';if(muted)ui.music.pause();else if(playing)ui.music.play().catch(()=>{})});
$('fullscreen').addEventListener('click',()=>{if(!document.fullscreenElement)document.getElementById('cinema').requestFullscreen?.();else document.exitFullscreen?.()});
window.addEventListener('keydown',e=>{if(e.code==='Space'){e.preventDefault();toggle()}if(e.code==='ArrowRight'){time=clamp(time+5,0,DURATION);drawScene(time,Math.max(0,chapterAt(Math.min(time,DURATION-.001))));updateUI()}if(e.code==='ArrowLeft'){time=clamp(time-5,0,DURATION);drawScene(time,Math.max(0,chapterAt(Math.min(time,DURATION-.001))));updateUI()}});
Promise.all(Object.values(assets).map(img=>new Promise(resolve=>{if(img.complete)return resolve();img.onload=resolve;img.onerror=resolve}))).then(()=>{drawScene(0,0);ui.loading.classList.add('done')});
})();
