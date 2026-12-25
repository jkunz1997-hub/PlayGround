(() => {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  const startScreen = document.getElementById('startScreen');
  const endScreen = document.getElementById('endScreen');
  const toast = document.getElementById('toast');
  const keys = new Set();
  const world = { width: 2600, camera: 0 };
  const platforms = [
    {x:0,y:455,w:340,h:100},{x:390,y:405,w:190,h:24},{x:640,y:350,w:190,h:24},
    {x:900,y:410,w:190,h:24},{x:1140,y:345,w:190,h:24},{x:1415,y:395,w:190,h:24},
    {x:1670,y:325,w:190,h:24},{x:1935,y:385,w:190,h:24},{x:2180,y:325,w:180,h:24},{x:2420,y:440,w:180,h:100}
  ];
  const shards = [
    {x:220,y:395},{x:475,y:350},{x:725,y:295},{x:990,y:355},{x:1225,y:290},{x:1500,y:340},
    {x:1760,y:270},{x:2020,y:330},{x:2265,y:270},{x:2480,y:385},{x:1295,y:245},{x:1830,y:215}
  ].map(s => ({...s,got:false,phase:Math.random()*6}));
  const stars = Array.from({length:115}, (_,i) => ({x:(i*173+31)%W,y:(i*97+19)%330,r:(i%4)*.35+.55,a:.25+(i%6)*.1,phase:i*1.7}));
  let player, running=false, paused=false, camera=0, collected=0, lives=3, lastTime=0, sound=true, audio=null;
  let particles=[];
  const door={x:2528,y:365};
  function reset(){
    player={x:70,y:390,w:29,h:45,vx:0,vy:0,ground:false,face:1,invuln:0};
    camera=0;world.camera=0;collected=0;lives=3;particles=[];
    shards.forEach(s=>s.got=false);
    document.getElementById('shardCount').textContent='0'; updateHearts(); updateProgress();
  }
  function updateHearts(){document.getElementById('hearts').textContent='♥ '.repeat(lives).trim()||'♡';}
  function updateProgress(){document.getElementById('progressFill').style.width=`${Math.min(100,player?player.x/world.width*100:0)}%`;}
  function showToast(text){toast.textContent=text;toast.classList.add('show');clearTimeout(showToast.t);showToast.t=setTimeout(()=>toast.classList.remove('show'),1350);}
  function begin(){reset();running=true;paused=false;startScreen.classList.add('hidden');endScreen.classList.add('hidden');document.getElementById('pauseBtn').classList.remove('hidden');lastTime=performance.now();audio??=sound?new (window.AudioContext||window.webkitAudioContext)():null;requestAnimationFrame(loop);}
  function finish(win){running=false;paused=false;document.getElementById('pauseBtn').classList.add('hidden');document.getElementById('endIcon').textContent=win?'✦':'☾';document.getElementById('endEyebrow').textContent=win?'STERNENKLAR':'NOCH EIN VERSUCH';document.getElementById('endTitle').textContent=win?'Das Mondtor ist offen!':'Die Nacht wartet.';document.getElementById('endMessage').textContent=win?`Du hast ${collected} von 12 Sternensplittern gefunden. Die Nacht gehört dir, kleine Sternensucherin.`:'Ein kleiner Umweg! Sammle die Splitter und versuche es noch einmal.';endScreen.classList.remove('hidden');}
  function beep(freq=660,duration=.08){if(!sound||!audio)return;try{const o=audio.createOscillator(),g=audio.createGain();o.frequency.value=freq;o.type='sine';g.gain.setValueAtTime(.055,audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+duration);o.connect(g);g.connect(audio.destination);o.start();o.stop(audio.currentTime+duration)}catch{}}
  function jump(){if(!running||paused)return;if(player.ground){player.vy=-590;player.ground=false;beep(420,.09)}}
  function keyDown(e){if(['ArrowLeft','ArrowRight','ArrowUp',' ','KeyA','KeyD','KeyW','KeyP','Escape'].includes(e.code))e.preventDefault();keys.add(e.code);if((e.code==='Space'||e.code==='ArrowUp'||e.code==='KeyW')&&!e.repeat)jump();if((e.code==='KeyP'||e.code==='Escape')&&!e.repeat)togglePause();}
  function keyUp(e){keys.delete(e.code)}
  function togglePause(){if(!running)return;paused=!paused;document.getElementById('pauseBtn').textContent=paused?'▶':'Ⅱ';if(!paused){lastTime=performance.now();requestAnimationFrame(loop)}else showToast('PAUSIERT')}
  window.addEventListener('keydown',keyDown);window.addEventListener('keyup',keyUp);window.addEventListener('blur',()=>keys.clear());
  document.getElementById('startBtn').addEventListener('click',begin);document.getElementById('restartBtn').addEventListener('click',begin);document.getElementById('pauseBtn').addEventListener('click',togglePause);
  document.getElementById('soundToggle').addEventListener('click',e=>{sound=!sound;e.currentTarget.querySelector('span').textContent=sound?'TON AN':'TON AUS';if(sound){audio??=new (window.AudioContext||window.webkitAudioContext)();audio.resume()}});
  document.querySelectorAll('.touch-controls button').forEach(button=>{
    const k=button.dataset.key, code=k==='left'?'ArrowLeft':k==='right'?'ArrowRight':'Space';
    button.addEventListener('pointerdown',e=>{e.preventDefault();button.setPointerCapture(e.pointerId);if(k==='jump')jump();else keys.add(code)});
    ['pointerup','pointercancel','lostpointercapture'].forEach(ev=>button.addEventListener(ev,()=>keys.delete(code)));
  });
  function rounded(x,y,w,h,r){ctx.beginPath();ctx.roundRect(x,y,w,h,r);}
  function sky(t){
    const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#1a1740');g.addColorStop(.55,'#34305f');g.addColorStop(1,'#65527d');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
    for(const s of stars){const x=(s.x-camera*.1+W*2)%W;ctx.globalAlpha=s.a*(.72+.28*Math.sin(t*.001+s.phase));ctx.fillStyle='#fff5dc';ctx.beginPath();ctx.arc(x,s.y,s.r,0,Math.PI*2);ctx.fill()};ctx.globalAlpha=1;
    // moon and its haze
    const mx=760-camera*.035;ctx.fillStyle='rgba(238,211,255,.07)';ctx.beginPath();ctx.arc(mx,135,90,0,Math.PI*2);ctx.fill();ctx.fillStyle='#f0e2d5';ctx.beginPath();ctx.arc(mx,135,31,0,Math.PI*2);ctx.fill();ctx.fillStyle='rgba(195,175,222,.38)';ctx.beginPath();ctx.arc(mx+11,124,27,0,Math.PI*2);ctx.fill();ctx.fillStyle='#f0e2d5';ctx.beginPath();ctx.arc(mx+2,130,26,0,Math.PI*2);ctx.fill();
    drawCloud(150-camera*.22,282,1.3);drawCloud(520-camera*.17,230,.8);drawCloud(990-camera*.19,293,1.15);
    // far dreamy ridge
    ctx.fillStyle='#3d3664';ctx.beginPath();ctx.moveTo(0,405);for(let x=0;x<=W+40;x+=40)ctx.lineTo(x,355+Math.sin((x+camera*.12)*.013)*22+Math.sin(x*.03)*8);ctx.lineTo(W,H);ctx.lineTo(0,H);ctx.fill();
    ctx.fillStyle='#514271';ctx.beginPath();ctx.moveTo(0,436);for(let x=0;x<=W+30;x+=30)ctx.lineTo(x,395+Math.sin((x+camera*.2)*.012)*18+Math.sin(x*.04)*6);ctx.lineTo(W,H);ctx.lineTo(0,H);ctx.fill();
    // little floating lights
    for(let i=0;i<16;i++){let x=(i*83-camera*.32+W*3)%W,y=255+(i*53)%175;ctx.globalAlpha=.24+.2*Math.sin(t*.002+i);ctx.fillStyle='#ffd9e7';ctx.beginPath();ctx.arc(x,y,1.5,0,Math.PI*2);ctx.fill()}ctx.globalAlpha=1;
  }
  function drawCloud(x,y,scale){ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);ctx.fillStyle='rgba(220,204,238,.17)';for(const c of [[0,17,28],[26,5,26],[52,17,31],[79,21,24]]){ctx.beginPath();ctx.arc(c[0],c[1],c[2],0,Math.PI*2);ctx.fill()}ctx.fillRect(0,17,80,22);ctx.restore()}
  function drawPlatform(p){const x=p.x-camera;if(x+p.w< -10||x>W+10)return;ctx.fillStyle='rgba(19,17,43,.35)';rounded(x,p.y+9,p.w,p.h,7);ctx.fill();const grad=ctx.createLinearGradient(0,p.y,0,p.y+14);grad.addColorStop(0,'#e4c9e8');grad.addColorStop(1,'#b796d0');ctx.fillStyle=grad;rounded(x,p.y,p.w,12,6);ctx.fill();ctx.fillStyle='#6c537e';rounded(x,p.y+9,p.w,p.h,6);ctx.fill();ctx.fillStyle='rgba(247,219,239,.18)';ctx.fillRect(x+12,p.y+15,p.w-24,2);for(let i=0;i<Math.floor(p.w/35);i++){ctx.fillStyle='rgba(241,201,231,.26)';ctx.beginPath();ctx.arc(x+18+i*35,p.y+24+(i%2)*6,1.4,0,Math.PI*2);ctx.fill()}}
  function drawShard(s,t){if(s.got)return;const x=s.x-camera,y=s.y+Math.sin(t*.004+s.phase)*5;ctx.save();ctx.translate(x,y);ctx.rotate(Math.sin(t*.002+s.phase)*.18);ctx.shadowBlur=15;ctx.shadowColor='#ffe4a0';ctx.fillStyle='#ffe6a9';ctx.beginPath();ctx.moveTo(0,-11);ctx.lineTo(7,-2);ctx.lineTo(5,8);ctx.lineTo(0,11);ctx.lineTo(-5,8);ctx.lineTo(-7,-2);ctx.closePath();ctx.fill();ctx.fillStyle='#fff7d9';ctx.beginPath();ctx.arc(-1,-2,2,0,Math.PI*2);ctx.fill();ctx.restore()}
  function drawDoor(t){const x=door.x-camera,y=door.y;if(x< -40||x>W+50)return;ctx.save();ctx.shadowBlur=24;ctx.shadowColor='#d1b3ff';ctx.strokeStyle='#e3cbff';ctx.lineWidth=5;ctx.beginPath();ctx.arc(x,y,32,Math.PI,0);ctx.lineTo(x+32,y+70);ctx.lineTo(x-32,y+70);ctx.closePath();ctx.stroke();ctx.fillStyle='rgba(204,179,255,.13)';ctx.fill();ctx.strokeStyle='rgba(255,230,200,.55)';ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,y,23,Math.PI,0);ctx.stroke();ctx.fillStyle='#ffe6a9';ctx.beginPath();ctx.arc(x,y+21,4+Math.sin(t*.006)*1.5,0,Math.PI*2);ctx.fill();ctx.restore()}
  function drawPlayer(t){const x=player.x-camera,y=player.y;if(player.invuln>0&&Math.floor(t/90)%2===0)return;ctx.save();ctx.translate(x+player.w/2,y+player.h/2);ctx.scale(player.face,1);const bob=player.ground&&Math.abs(player.vx)>1?Math.sin(t*.018)*1.5:0;
    // hair silhouette and long locks
    ctx.fillStyle='#30213e';ctx.beginPath();ctx.ellipse(0,-10+bob,14,17,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#e99bb9';ctx.beginPath();ctx.ellipse(0,-12+bob,10,12,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#f7d8dd';ctx.beginPath();ctx.ellipse(1,-10+bob,8.5,10,0,0,Math.PI*2);ctx.fill();
    // hair fringe and braid
    ctx.fillStyle='#713b69';ctx.beginPath();ctx.arc(-1,-19+bob,11,Math.PI,Math.PI*2);ctx.lineTo(10,-10+bob);ctx.quadraticCurveTo(3,-14,-2,-10);ctx.lineTo(-4,-5);ctx.quadraticCurveTo(-9,-12,-11,-8);ctx.lineTo(-10,-19);ctx.fill();ctx.strokeStyle='#a95d87';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(11,-12);ctx.quadraticCurveTo(15,1,11,13);ctx.stroke();
    // dress, sleeves, legs
    ctx.fillStyle='#ba85c5';ctx.beginPath();ctx.moveTo(-7,-2+bob);ctx.lineTo(7,-2+bob);ctx.lineTo(11,14+bob);ctx.lineTo(-10,14+bob);ctx.closePath();ctx.fill();ctx.fillStyle='#f0c3dd';ctx.fillRect(-6,1+bob,12,2);ctx.strokeStyle='#f1c4d2';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-7,1);ctx.lineTo(-11,8);ctx.moveTo(7,1);ctx.lineTo(11,7);ctx.stroke();ctx.strokeStyle='#eecedb';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-5,13+bob);ctx.lineTo(-7,20+bob);ctx.moveTo(5,13+bob);ctx.lineTo(7,20+bob);ctx.stroke();ctx.fillStyle='#54406b';ctx.fillRect(-10,19+bob,7,3);ctx.fillRect(4,19+bob,7,3);
    // eye, star clip
    ctx.fillStyle='#60445f';ctx.beginPath();ctx.ellipse(4,-11+bob,1.3,1.8,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#ffdf95';ctx.beginPath();ctx.arc(-5,-19+bob,2.1,0,Math.PI*2);ctx.fill();ctx.restore()}
  function drawParticles(dt){particles=particles.filter(p=>p.life>0);for(const p of particles){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=250*dt;p.life-=dt;ctx.globalAlpha=Math.max(0,p.life/.6);ctx.fillStyle=p.color;ctx.beginPath();ctx.arc(p.x-camera,p.y,p.size,0,Math.PI*2);ctx.fill()}ctx.globalAlpha=1}
  function burst(x,y,color){for(let i=0;i<10;i++){let a=Math.random()*Math.PI*2,s=35+Math.random()*100;particles.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:.45+Math.random()*.25,size:1.5+Math.random()*2,color})}}
  function update(dt){if(!running||paused)return;const left=keys.has('ArrowLeft')||keys.has('KeyA'),right=keys.has('ArrowRight')||keys.has('KeyD');const target=(right?1:0)-(left?1:0);player.vx+=(target*245-player.vx)*Math.min(1,dt*11);if(target)player.face=target;player.vy+=1450*dt;player.vy=Math.min(player.vy,760);const oldY=player.y;player.x=Math.max(0,Math.min(world.width-player.w,player.x+player.vx*dt));player.y+=player.vy*dt;player.ground=false;
    if(player.vy>=0)for(const p of platforms){if(player.x+player.w>p.x&&player.x<p.x+p.w&&oldY+player.h<=p.y+4&&player.y+player.h>=p.y){player.y=p.y-player.h;player.vy=0;player.ground=true}}
    if(player.invuln>0)player.invuln-=dt;
    if(player.y>H+100){lives--;updateHearts();if(lives<=0){finish(false);return}player.x=Math.max(30,player.x-170);player.y=300;player.vy=0;player.invuln=1.5;showToast('SANFT GELANDET · NOCH EIN LEBEN');}
    for(const s of shards){if(!s.got&&Math.hypot(player.x+player.w/2-s.x,player.y+player.h/2-s.y)<25){s.got=true;collected++;document.getElementById('shardCount').textContent=collected;burst(s.x,s.y,'#ffe6a9');beep(740+collected*24,.12);showToast(['EIN STERN FÜR DICH','WUNDERSCHÖN GEFUNDEN','DAS LICHT WÄCHST'][collected%3]);}}
    if(player.x+player.w>door.x-20&&player.x<door.x+35&&player.y+player.h>door.y-30){finish(true);return}
    camera=Math.max(0,Math.min(world.width-W,player.x-W*.36));world.camera=camera;updateProgress();
  }
  function render(t,dt){sky(t);for(const p of platforms)drawPlatform(p);drawDoor(t);for(const s of shards)drawShard(s,t);if(player)drawPlayer(t);drawParticles(dt);}
  function loop(now){if(!running||paused)return;const dt=Math.min(.033,(now-lastTime)/1000||0);lastTime=now;update(dt);render(now,dt);if(running&&!paused)requestAnimationFrame(loop)}
  reset();render(0,0);
})();
