const canvas=document.getElementById('game'),ctx=canvas.getContext('2d');
const overlay=document.getElementById('overlay'),startBtn=document.getElementById('start');
const scoreEl=document.getElementById('score'),bestEl=document.getElementById('best'),titleEl=document.getElementById('title'),messageEl=document.getElementById('message'),yearEl=document.getElementById('year');
let W,H,dpr,state='ready',t=0,score=0,best=+localStorage.getItem('fluxBest')||0,scroll=0,speed=190;
let player,gates=[],particles=[],clouds=[],timeFlash=0; bestEl.textContent=pad(best);
function pad(n){return String(Math.max(0,n)).padStart(4,'0')}
function resize(){dpr=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;canvas.width=W*dpr;canvas.height=H*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);if(!player)resetPlayer();else player.y=Math.min(player.y,H*.72)}
addEventListener('resize',resize);
function resetPlayer(){player={x:Math.max(80,W*.18),y:H*.45,vy:0,r:25,angle:-.12,trails:[]}}
function reset(){scroll=0;score=0;speed=190;gates=[];particles=[];timeFlash=0;resetPlayer();for(let i=0;i<5;i++)gates.push(makeGate(W+300+i*300));scoreEl.textContent='0000'}
function makeGate(x){const margin=90,range=H*.58,gap=Math.max(145,Math.min(H*.30,180-score*.8));let center=margin+gap*.55+Math.random()*Math.max(60,range-gap);return{x,center,gap,w:92,passed:false}}
function flap(){if(state==='ready'||state==='over'){start()}else if(state==='play'){player.vy=-Math.min(430,Math.max(350,H*.55));for(let i=0;i<5;i++)particles.push({x:player.x-20,y:player.y+10,vx:-60-Math.random()*100,vy:(Math.random()-0.5)*80,life:.5,c:'#65e9ff'})}}
function start(){reset();state='play';overlay.classList.remove('visible')}
startBtn.addEventListener('click',e=>{e.stopPropagation();start()});
addEventListener('pointerdown',e=>{if(e.target===startBtn)return;if(state==='ready'||state==='over')start();else flap()});
addEventListener('keydown',e=>{if(e.code==='Space'||e.code==='ArrowUp'){e.preventDefault();flap()}});
function rectsOverlapCar(p,g){return p.x+p.r>g.x&&p.x-p.r<g.x+g.w&&(p.y-p.r<g.center-g.gap/2||p.y+p.r>g.center+g.gap/2)}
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
function sky(){const grad=ctx.createLinearGradient(0,0,0,H);grad.addColorStop(0,'#071724');grad.addColorStop(.55,'#18384a');grad.addColorStop(.82,'#9a5a37');grad.addColorStop(1,'#241e25');ctx.fillStyle=grad;ctx.fillRect(0,0,W,H);
 // sunset
ctx.globalAlpha=.65;ctx.fillStyle='#f28a48';ctx.beginPath();ctx.arc(W*.72,H*.48,70,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;
 // far skyline
ctx.fillStyle='#10212b';ctx.beginPath();ctx.moveTo(0,H*.68);for(let x=-((scroll*.12)%180);x<W+180;x+=70){ctx.lineTo(x,H*.68-Math.random()*0-60-(x%3)*18);ctx.lineTo(x+55,H*.68-Math.random()*0-90)}ctx.lineTo(W,H*.82);ctx.lineTo(0,H*.82);ctx.fill();
 // speed grid road
ctx.fillStyle='#18262b';ctx.fillRect(0,H*.82,W,H*.18);ctx.strokeStyle='rgba(255,181,70,.24)';ctx.lineWidth=1;for(let x=-((scroll*.7)%80);x<W;x+=80){ctx.beginPath();ctx.moveTo(x,H*.82);ctx.lineTo(W*.5+(x-W*.5)*2,H);ctx.stroke()}for(let y=H*.82;y<H;y+=(y-H*.82)*.35+18){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke()}}
function gate(g){const top=g.center-g.gap/2,bottom=g.center+g.gap/2;ctx.save();ctx.shadowColor='#ff7a1b';ctx.shadowBlur=18;
 ctx.fillStyle='#101a20';ctx.strokeStyle='#ff8a24';ctx.lineWidth=6;ctx.fillRect(g.x,0,g.w,top);ctx.strokeRect(g.x,-4,g.w,top+4);ctx.fillRect(g.x,bottom,g.w,H*.82-bottom);ctx.strokeRect(g.x,bottom,g.w,H*.82-bottom);
 ctx.shadowBlur=0;ctx.fillStyle='#55dded';for(let y=18;y<top;y+=38){ctx.fillRect(g.x+10,y,6,18);ctx.fillRect(g.x+76,y,6,18)}for(let y=bottom+18;y<H*.82;y+=38){ctx.fillRect(g.x+10,y,6,18);ctx.fillRect(g.x+76,y,6,18)}ctx.restore();
 // gate warning lights
ctx.fillStyle='#ffcf49';ctx.beginPath();ctx.arc(g.x+g.w/2,top-8,7,0,Math.PI*2);ctx.arc(g.x+g.w/2,bottom+8,7,0,Math.PI*2);ctx.fill()}
function car(){ctx.save();ctx.translate(player.x,player.y);ctx.rotate(player.angle); 
 for(const tr of player.trails){ctx.globalAlpha=Math.max(0,tr.life)*.45;ctx.strokeStyle='#65efff';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(tr.x-player.x-5,tr.y-player.y);ctx.lineTo(tr.x-player.x-35,tr.y-player.y);ctx.stroke()}ctx.globalAlpha=1;
 // wheels
ctx.fillStyle='#080b0d';ctx.beginPath();ctx.ellipse(-18,16,13,8,0,0,Math.PI*2);ctx.ellipse(19,16,13,8,0,0,Math.PI*2);ctx.fill();
 // body
ctx.fillStyle='#b9c1b8';ctx.strokeStyle='#30383a';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-38,8);ctx.lineTo(-31,-7);ctx.lineTo(-12,-14);ctx.lineTo(18,-12);ctx.lineTo(35,2);ctx.lineTo(34,12);ctx.lineTo(-35,15);ctx.closePath();ctx.fill();ctx.stroke();
 // glass / roof
ctx.fillStyle='#182f38';ctx.beginPath();ctx.moveTo(-12,-12);ctx.lineTo(5,-27);ctx.lineTo(20,-11);ctx.closePath();ctx.fill();ctx.stroke();
 // rear deck details
ctx.fillStyle='#c8d1c7';ctx.fillRect(-34,-3,12,5);ctx.fillStyle='#ff5528';ctx.fillRect(-38,3,5,5);ctx.fillStyle='#b0edf5';ctx.fillRect(26,-2,7,4);
 // flux trail
ctx.fillStyle='#ff7a29';ctx.shadowColor='#55ddff';ctx.shadowBlur=18;ctx.beginPath();ctx.moveTo(-35,10);ctx.lineTo(-75,5);ctx.lineTo(-52,16);ctx.closePath();ctx.fill();ctx.restore()}
function draw(){ctx.clearRect(0,0,W,H);sky();for(const g of gates)gate(g);for(const p of particles){ctx.globalAlpha=p.life*2;ctx.fillStyle=p.c;ctx.beginPath();ctx.arc(p.x,p.y,3,0,Math.PI*2);ctx.fill()}ctx.globalAlpha=1;if(timeFlash>0){ctx.fillStyle=`rgba(101,233,255,${timeFlash*1.5})`;ctx.fillRect(0,0,W,H)}ctx.globalAlpha=1;car();}
function loop(now){const dt=Math.min(.032,(now-(loop.last||now))/1000);loop.last=now;update(dt);draw();requestAnimationFrame(loop)}
resize();reset();requestAnimationFrame(loop);
