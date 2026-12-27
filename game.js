const canvas=document.getElementById('game'),ctx=canvas.getContext('2d');
const overlay=document.getElementById('overlay'),startBtn=document.getElementById('start');
const scoreEl=document.getElementById('score'),bestEl=document.getElementById('best'),titleEl=document.getElementById('title'),messageEl=document.getElementById('message'),yearEl=document.getElementById('year');
let W,H,dpr,state='ready',t=0,score=0,best=+localStorage.getItem('fluxBest')||0,scroll=0,speed=190;
let player,gates=[],particles=[],clouds=[],timeFlash=0,paused=false; bestEl.textContent=pad(best);
function pad(n){return String(Math.max(0,n)).padStart(4,'0')}
function resize(){dpr=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;canvas.width=W*dpr;canvas.height=H*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);if(!player)resetPlayer();else player.y=Math.min(player.y,H*.72)}
addEventListener('resize',resize);
function resetPlayer(){const scale=Math.max(.78,Math.min(1.12,Math.min(W,H)/720));player={x:Math.max(70,W*.18),y:H*.45,vy:0,r:25*scale,scale,angle:-.12,trails:[]}}
function reset(){scroll=0;score=0;speed=190;gates=[];particles=[];timeFlash=0;resetPlayer();for(let i=0;i<5;i++)gates.push(makeGate(W+300+i*300));scoreEl.textContent='0000'}
function makeGate(x){const margin=90,range=H*.58,gap=Math.max(145,Math.min(H*.30,180-score*.8));let center=margin+gap*.55+Math.random()*Math.max(60,range-gap);return{x,center,gap,w:92,passed:false}}
function flap(){if(state==='ready'||state==='over'){start()}else if(state==='play'){player.vy=-Math.min(430,Math.max(350,H*.55));for(let i=0;i<5;i++)particles.push({x:player.x-20,y:player.y+10,vx:-60-Math.random()*100,vy:(Math.random()-0.5)*80,life:.5,c:'#65e9ff'})}}
function start(){reset();state='play';overlay.classList.remove('visible')}
startBtn.addEventListener('click',e=>{e.stopPropagation();start()});
addEventListener('pointerdown',e=>{if(e.target===startBtn)return;if(state==='ready'||state==='over')start();else flap()});
addEventListener('keydown',e=>{if(e.code==='Space'||e.code==='ArrowUp'){e.preventDefault();flap()}});
addEventListener('visibilitychange',()=>{paused=document.hidden;if(document.hidden&&state==='play')state='ready',overlay.classList.add('visible'),titleEl.innerHTML='FLUX RUN<br><em>PAUSED</em>',messageEl.innerHTML='The timeline is waiting.<br>Press to resume.';});
function rectsOverlapCar(p,g){const inset=Math.max(5,p.r*.18);return p.x+p.r-inset>g.x&&p.x-p.r+inset<g.x+g.w&&(p.y-p.r+inset<g.center-g.gap/2||p.y+p.r-inset>g.center+g.gap/2)}
function update(dt){t+=dt;if(state==='ready')scroll+=30*dt;if(state==='play'){
 scroll+=speed*dt;speed+=4.5*dt;player.vy+=980*dt;player.y+=player.vy*dt;player.angle=Math.max(-.45,Math.min(.75,player.vy/560));
 player.trails.unshift({x:player.x-26,y:player.y+8,life:.35});if(player.trails.length>14)player.trails.pop();player.trails.forEach(q=>q.life-=dt);
 for(const g of gates){g.x-=speed*dt;if(!g.passed&&g.x+g.w<player.x){g.passed=true;score++;scoreEl.textContent=pad(score);timeFlash=.25;if(score>best){best=score;bestEl.textContent=pad(best)}}}
 if(gates[0]&&gates[0].x+gates[0].w<-40){gates.shift();gates.push(makeGate(gates[gates.length-1].x+290+Math.random()*80))}
 if(player.y-player.r<0||player.y+player.r>H*.82||gates.some(g=>rectsOverlapCar(player,g)))gameOver();
 }else if(state==='over')player.vy+=700*dt,player.y=Math.min(player.y+player.vy*dt,H*.78);
 timeFlash=Math.max(0,timeFlash-dt);particles.forEach(p=>{p.x+=p.vx*dt;p.y+=p.vy*dt;p.life-=dt});particles=particles.filter(p=>p.life>0);
}
function gameOver(){if(state==='over')return;state='over';localStorage.setItem('fluxBest',best);titleEl.innerHTML='TIME<br><em>PARADOX!</em>';messageEl.innerHTML=`Route complete: ${score} flux gates.<br>Ready for another timeline?`;yearEl.textContent=['OCT 26 1985','NOV 05 1955','OCT 21 2015'][score%3];startBtn.textContent='TRY AGAIN';overlay.classList.add('visible')}
function sky(){
 const grad=ctx.createLinearGradient(0,0,0,H);grad.addColorStop(0,'#07121f');grad.addColorStop(.38,'#173647');grad.addColorStop(.68,'#b2633d');grad.addColorStop(.82,'#d59a62');grad.addColorStop(1,'#19191c');ctx.fillStyle=grad;ctx.fillRect(0,0,W,H);
 // cinematic sunset glow
ctx.save();ctx.globalCompositeOperation='screen';const glow=ctx.createRadialGradient(W*.75,H*.53,10,W*.75,H*.53,H*.38);glow.addColorStop(0,'rgba(255,190,110,.75)');glow.addColorStop(.35,'rgba(255,130,74,.18)');glow.addColorStop(1,'rgba(255,100,40,0)');ctx.fillStyle=glow;ctx.fillRect(0,0,W,H);ctx.restore();
ctx.fillStyle='rgba(255,213,145,.22)';ctx.beginPath();ctx.arc(W*.75,H*.53,42,0,Math.PI*2);ctx.fill();
 // moving cloud banks
ctx.fillStyle='rgba(14,28,39,.38)';for(let i=0;i<7;i++){let x=((i*280-(scroll*.08)%1960)-250)% (W+500);ctx.beginPath();ctx.ellipse(x,H*(.26+(i%3)*.06),120,16,0,0,Math.PI*2);ctx.fill()}
 // Hill Valley-inspired 1955/1985 downtown silhouette
const base=H*.73;ctx.fillStyle='#0d1b20';ctx.fillRect(0,base,W,H-base);
for(let i=-1;i<Math.ceil(W/150)+2;i++){let x=i*150-(scroll*.16)%150;ctx.fillStyle=i%2?'#13242a':'#17272b';ctx.fillRect(x,base-75-Math.abs(i%3)*25,128,75+Math.abs(i%3)*25);ctx.fillStyle='#c69d58';for(let r=0;r<3;r++){ctx.globalAlpha=.45+.25*((r+i)%2);ctx.fillRect(x+18+r*34,base-58-Math.abs(i%3)*25,11,15)}ctx.globalAlpha=1}
 // roadside posts and wires
ctx.strokeStyle='rgba(210,218,205,.28)';ctx.lineWidth=2;for(let x=-((scroll*.32)%230);x<W+230;x+=230){ctx.beginPath();ctx.moveTo(x,base-30);ctx.lineTo(x,base);ctx.stroke();ctx.beginPath();ctx.moveTo(x,base-26);ctx.quadraticCurveTo(x+115,base-50,x+230,base-26);ctx.stroke()}
 // wet, reflective road
const road=ctx.createLinearGradient(0,base,0,H);road.addColorStop(0,'#334044');road.addColorStop(.12,'#1a2528');road.addColorStop(1,'#080d10');ctx.fillStyle=road;ctx.fillRect(0,base,W,H-base);
ctx.fillStyle='rgba(255,170,92,.12)';ctx.beginPath();ctx.moveTo(W*.63,base);ctx.lineTo(W*.83,base);ctx.lineTo(W*.95,H);ctx.lineTo(W*.72,H);ctx.closePath();ctx.fill();
 // perspective lane marks
ctx.strokeStyle='rgba(235,213,172,.35)';ctx.lineWidth=2;for(let x=-((scroll*.7)%100);x<W;x+=100){ctx.beginPath();ctx.moveTo(W*.5+(x-W*.5)*.08,base);ctx.lineTo(W*.5+(x-W*.5)*1.7,H);ctx.stroke()}for(let y=base;y<H;y+=(y-base)*.32+22){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke()}
}
function gate(g){const top=g.center-g.gap/2,bottom=g.center+g.gap/2;ctx.save();ctx.shadowColor='#ff7a1b';ctx.shadowBlur=22;
 // structural pylons
const metal=ctx.createLinearGradient(g.x,0,g.x+g.w,0);metal.addColorStop(0,'#26343a');metal.addColorStop(.25,'#9aa4a1');metal.addColorStop(.5,'#313e42');metal.addColorStop(.78,'#b0b8b3');metal.addColorStop(1,'#202a2d');ctx.fillStyle=metal;ctx.strokeStyle='#d8893f';ctx.lineWidth=5;ctx.fillRect(g.x,0,g.w,top);ctx.strokeRect(g.x,-3,g.w,top+3);ctx.fillRect(g.x,bottom,g.w,H*.82-bottom);ctx.strokeRect(g.x,bottom,g.w,H*.82-bottom);
 ctx.shadowBlur=0;ctx.fillStyle='#16252b';ctx.fillRect(g.x+10,8,g.w-20,Math.max(0,top-16));ctx.fillRect(g.x+10,bottom+8,g.w-20,H*.82-bottom-16);
 // energized plasma rails
ctx.strokeStyle='#69eaff';ctx.shadowColor='#69eaff';ctx.shadowBlur=14;ctx.lineWidth=3;for(let y=22;y<top;y+=34){ctx.beginPath();ctx.moveTo(g.x+13,y);ctx.lineTo(g.x+g.w-13,y+Math.sin(t*4+y)*3);ctx.stroke()}for(let y=bottom+22;y<H*.82;y+=34){ctx.beginPath();ctx.moveTo(g.x+13,y);ctx.lineTo(g.x+g.w-13,y+Math.sin(t*4+y)*3);ctx.stroke()}ctx.shadowBlur=0;
 // warning labels and bolts
ctx.fillStyle='#ffb52e';for(const y of [10,top-14,bottom+10,H*.82-18]){ctx.beginPath();ctx.arc(g.x+12,y,3,0,Math.PI*2);ctx.arc(g.x+g.w-12,y,3,0,Math.PI*2);ctx.fill()}ctx.restore();
 // bright energy seam
ctx.strokeStyle='#ffb13b';ctx.shadowColor='#ff741c';ctx.shadowBlur=18;ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(g.x,top);ctx.lineTo(g.x+g.w,top);ctx.moveTo(g.x,bottom);ctx.lineTo(g.x+g.w,bottom);ctx.stroke();ctx.shadowBlur=0;
}
function car(){ctx.save();ctx.translate(player.x,player.y);ctx.rotate(player.angle);ctx.scale(player.scale||1,player.scale||1);
 // volumetric exhaust and wake
for(let i=0;i<18;i++){let x=-42-i*5-Math.random()*4,y=(Math.random()-.5)*18,life=.5+Math.random()*.5;ctx.globalAlpha=.08*life;ctx.fillStyle=i%3?'#70ecff':'#fc8b3a';ctx.beginPath();ctx.ellipse(x,y,12+i*.7,3+i*.08,0,0,Math.PI*2);ctx.fill()}ctx.globalAlpha=1;
 for(const tr of player.trails){ctx.globalAlpha=Math.max(0,tr.life)*.38;ctx.strokeStyle='#79efff';ctx.lineWidth=8;ctx.beginPath();ctx.moveTo(tr.x-player.x-8,tr.y-player.y);ctx.bezierCurveTo(tr.x-player.x-30,tr.y-player.y-15,tr.x-player.x-55,tr.y-player.y+12,tr.x-player.x-85,tr.y-player.y);ctx.stroke()}ctx.globalAlpha=1;
 // tires and steel wheels
ctx.fillStyle='#07090a';ctx.strokeStyle='#252b2d';ctx.lineWidth=3;for(const x of [-20,20]){ctx.beginPath();ctx.ellipse(x,17,15,9,0,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.fillStyle='#9da5a3';ctx.beginPath();ctx.arc(x,17,5,0,Math.PI*2);ctx.fill();ctx.fillStyle='#07090a'}
 // undercar shadow and lower trim
ctx.fillStyle='rgba(0,0,0,.45)';ctx.beginPath();ctx.ellipse(0,21,43,7,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#171b1c';ctx.fillRect(-35,7,70,10);ctx.fillStyle='#777d78';ctx.fillRect(-31,5,62,3);
 // metallic gull-wing body
const metal=ctx.createLinearGradient(0,-20,0,16);metal.addColorStop(0,'#eef1e8');metal.addColorStop(.22,'#9fa9a5');metal.addColorStop(.48,'#dce1da');metal.addColorStop(.72,'#6f7b78');metal.addColorStop(1,'#384143');ctx.fillStyle=metal;ctx.strokeStyle='#2a3434';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-40,8);ctx.lineTo(-33,-8);ctx.quadraticCurveTo(-25,-17,-10,-16);ctx.lineTo(20,-12);ctx.quadraticCurveTo(31,-8,36,4);ctx.lineTo(38,10);ctx.lineTo(28,15);ctx.lineTo(-34,14);ctx.closePath();ctx.fill();ctx.stroke();
 // hood and doors
ctx.strokeStyle='rgba(30,38,38,.65)';ctx.beginPath();ctx.moveTo(-10,-15);ctx.lineTo(-5,12);ctx.moveTo(20,-11);ctx.lineTo(18,12);ctx.stroke();ctx.fillStyle='rgba(255,255,255,.35)';ctx.beginPath();ctx.moveTo(-31,-7);ctx.lineTo(-6,-14);ctx.lineTo(14,-12);ctx.lineTo(3,-5);ctx.closePath();ctx.fill();
 // blue-tinted windscreen
const glass=ctx.createLinearGradient(-12,-28,20,-7);glass.addColorStop(0,'#183541');glass.addColorStop(.5,'#78a0a0');glass.addColorStop(1,'#0d181c');ctx.fillStyle=glass;ctx.beginPath();ctx.moveTo(-12,-13);ctx.lineTo(2,-29);ctx.lineTo(20,-13);ctx.closePath();ctx.fill();ctx.strokeStyle='#30393a';ctx.lineWidth=2;ctx.stroke();ctx.strokeStyle='rgba(255,255,255,.45)';ctx.beginPath();ctx.moveTo(-8,-15);ctx.lineTo(2,-25);ctx.stroke();
 // bumper, rear red lamps and front lamp
ctx.fillStyle='#171a19';ctx.fillRect(-38,7,74,4);ctx.fillStyle='#ff3b20';ctx.shadowColor='#ff3b20';ctx.shadowBlur=12;ctx.fillRect(-36,2,6,5);ctx.fillRect(28,3,6,5);ctx.shadowBlur=0;
ctx.fillStyle='#fff5c4';ctx.shadowColor='#fff5c4';ctx.shadowBlur=10;ctx.beginPath();ctx.ellipse(35,-1,4,2.5,0,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;
 // door handle and time circuits
ctx.fillStyle='#cbd1c9';ctx.fillRect(8,-1,8,2);ctx.fillStyle='#86e8ff';ctx.fillRect(-29,-1,5,2);ctx.fillRect(-22,-1,3,2);ctx.restore()}
function draw(){ctx.clearRect(0,0,W,H);sky();for(const g of gates)gate(g);for(const p of particles){ctx.globalAlpha=p.life*2;ctx.fillStyle=p.c;ctx.beginPath();ctx.arc(p.x,p.y,3,0,Math.PI*2);ctx.fill()}ctx.globalAlpha=1;if(timeFlash>0){ctx.fillStyle=`rgba(101,233,255,${timeFlash*1.5})`;ctx.fillRect(0,0,W,H)}ctx.globalAlpha=1;car();}
function loop(now){const dt=Math.min(.032,(now-(loop.last||now))/1000);loop.last=now;update(dt);draw();requestAnimationFrame(loop)}
resize();reset();requestAnimationFrame(loop);
