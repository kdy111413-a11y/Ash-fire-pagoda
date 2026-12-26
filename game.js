(() => {
'use strict';
const canvas=document.getElementById('game'),ctx=canvas.getContext('2d');
const W=960,H=600,T=32,MAPS=['uupfuwdur','fpfpulpfd','wfwuwlwdw','rcrurcldr','cfcucwcpc','lulfldlpl','uuwuulduu','dpupdpulp','rfrlrurfr','ulcpwrdlu'];
const $=id=>document.getElementById(id);
let state='title',floor=1,seed=1,map=[],spawns=[],doorX=0,camera=0,player=null,enemies=[],augments=[],choices=[],keys={},touch={},last=0,elapsed=0,particles=[],toast='',toastTime=0;
const AUG=[
['날 선 검','공격력 +3',s=>s.damage+=3],['빠른 손','공격 속도 25% 증가',s=>s.attackRate*=.75],['긴 칼날','공격 범위 35% 증가',s=>s.range*=1.35],['매의 눈','치명타 확률 +10%',s=>s.crit+=.10],['처형자','체력 30% 이하 적에게 피해 50% 증가',s=>s.execute=true],['검기','공격이 짧은 검기를 발사',s=>s.wave=true],['광전사','체력이 낮을수록 공격력 증가',s=>s.berserk=true],
['불꽃 검','공격에 화염 피해 5 추가',s=>s.fire=true],['서리 검','공격한 적의 이동 속도 감소',s=>s.frost=true],['묵직한 일격','공격력 +8, 공격 속도 25% 감소',s=>{s.damage+=8;s.attackRate*=1.25;}],
['잿불 심장','최대 체력 +25',s=>{s.maxHp+=25;s.hp+=25;}],['흡혈','공격 피해의 12% 회복',s=>s.vamp=true],['돌 피부','받는 피해 20% 감소',s=>s.armor*=.8],['가시 갑옷','피격 시 주변 적에게 8 피해',s=>s.thorns=true],['재생','5초마다 체력 3 회복',s=>s.regen=true],
['바람 장화','이동 속도 18% 증가',s=>s.speed*=1.18],['깃털 날개','점프 높이 증가 및 2단 점프',s=>s.double=true],['그림자 걸음','회피 거리와 무적 시간 증가',s=>{s.dodge*=1.35;s.dodgeTime+=.18;}],['돌진 베기','회피 직후 공격 피해 2배',s=>s.dashSlash=true],['보물 사냥꾼','층 클리어 시 체력 10 추가 회복',s=>s.treasure=true]
];
const baseStats=()=>({damage:12,attackRate:.34,range:58,crit:.05,execute:false,wave:false,berserk:false,fire:false,frost:false,vamp:false,armor:1,thorns:false,regen:false,speed:220,double:false,dodge:105,dodgeTime:0,dashSlash:false,treasure:false});
function rng(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
function generate(s){
 const rand=rng(s),rnd=n=>rand()*n|0,R=22,cols=92,m=Array.from({length:R},()=>Array(cols).fill(0)),fill=(x,y,v)=>{if(m[y]&&x>=0&&x<cols)m[y][x]=v;},ground=(x,w,y)=>{for(let i=x;i<x+w;i++)for(let j=y;j<R;j++)fill(i,j,1);},plank=(x,y,w)=>{for(let i=0;i<w;i++)fill(x+i,y,2);};
 const type=MAPS[rnd(MAPS.length)],sp=[],ch=[];let gy=18,x=8;ground(0,8,gy);
 for(let i=0;x<cols-14;i++){const c=type[i%type.length],w=c==='p'?5:6+rnd(2);if(c==='u')gy=Math.max(10,gy-2);if(c==='d')gy=Math.min(18,gy+2);ground(x,w,gy);
 if(c==='p'){for(let k=1;k<4;k++){for(let j=gy;j<gy+3;j++)fill(x+k,j,0);fill(x+k,gy+2,3);}plank(x+2,gy-2,1);}
 else{if(c==='w')ground(x+2,2,gy-2);if(c==='r'){ground(x+1,3,gy-1);ground(x+2,1,gy-2);}if(c==='l'){plank(x+1,gy-3,4);if(rnd(2))ch.push({x:x+3,y:gy-3});}if(c==='c')for(let j=1;j<=gy-6;j++)for(let k=1;k<w-1;k++)fill(x+k,j,1);sp.push({x:x+w-1,y:gy});}x+=w;}
 ground(x,cols-x,gy);for(let i=0;i<cols;i++)fill(i,0,1);for(let j=0;j<R;j++){fill(0,j,1);fill(cols-1,j,1);}
 return{map:m,spawns:sp,chests:ch,door:{x:cols-4,y:gy}};
}
function startFloor(){
 seed=(floor*9187+0xA51F)|0;const g=generate(seed);map=g.map;spawns=g.spawns;doorX=g.door.x*T;camera=0;
 player.x=2*T;player.y=12*T;player.vx=0;player.vy=0;player.hp=Math.min(player.maxHp,player.hp);player.grounded=false;player.jumps=0;player.attackCd=0;player.combo=0;player.comboTimer=0;player.invuln=0;player.dodgeTimer=0;player.dodgeCd=0;player.facing=1;
 enemies=[];const rand=rng(seed^0x778899);
 if(floor%5===0){enemies.push(makeEnemy('golem',doorX-230,18*T));}
 else{for(const p of spawns){if(p.x*T<doorX-100&&rand()<(floor<3?.72:.9)){const r=rand();const type=r<.42?'slime':r<.72?'bat':'skeleton';enemies.push(makeEnemy(type,p.x*T,Math.max(4*T,(p.y-1)*T)));}}}
 state='play';$('main-btn').classList.remove('hidden');$('overlay').classList.add('hidden');$('hud').classList.remove('hidden');$('choices').innerHTML='';showToast(floor+'층 시작');}
function makeEnemy(type,x,y){const scale=Math.pow(1.08,floor-1),data={slime:[18,28,58],bat:[12,23,50],skeleton:[30,26,66],golem:[190,46,110]}[type];return{x,y,hp:Math.round(data[0]*(type==='golem'?1:scale)),maxHp:Math.round(data[0]*(type==='golem'?1:scale)),w:type==='golem'?58: type==='bat'?34:38,h:type==='golem'?68: type==='bat'?26:34,type,vx:0,vy:0,dir:-1,attack:0,hit:0,grounded:false,phase:0};}
function newRun(){floor=1;augments=[];player={x:64,y:300,vx:0,vy:0,w:26,h:42,hp:100,maxHp:100,grounded:false,jumps:0,facing:1,attackCd:0,combo:0,comboTimer:0,invuln:0,dodgeTimer:0,dodgeCd:0,stats:baseStats(),regenClock:0};startFloor();}
function tile(x,y){const tx=Math.floor(x/T),ty=Math.floor(y/T);return map[ty]?.[tx]||0;}
function solid(x,y){const t=tile(x,y);return t===1||t===2;}
function movePlayer(dt){
 const p=player,s=p.stats;const left=keys.ArrowLeft||keys.a||touch.left,right=keys.ArrowRight||keys.d||touch.right,jump=keys.Space||keys.ArrowUp||keys.w||touch.jump,atk=keys.j||keys.z||touch.atk,dodge=keys.Shift||keys.k||touch.dodge;
 p.attackCd=Math.max(0,p.attackCd-dt);p.comboTimer=Math.max(0,p.comboTimer-dt);if(p.comboTimer===0)p.combo=0;p.invuln=Math.max(0,p.invuln-dt);p.dodgeCd=Math.max(0,p.dodgeCd-dt);p.dodgeTimer=Math.max(0,p.dodgeTimer-dt);
 if(left){p.vx=-s.speed;p.facing=-1;}else if(right){p.vx=s.speed;p.facing=1;}else p.vx*=Math.pow(.0008,dt);
 if(jump&&!p.jumpHeld){if(p.grounded){p.vy=-440;p.grounded=false;p.jumps=1;}else if(s.double&&p.jumps<2){p.vy=-420;p.jumps++;}}p.jumpHeld=!!jump;if(!jump&&p.vy< -130)p.vy+=520*dt;
 if(dodge&&!p.dodgeHeld&&p.dodgeCd<=0){p.dodgeTimer=.22+s.dodgeTime;p.dodgeCd=.72;p.vx=p.facing*s.dodge*4.1;p.vy=0;}p.dodgeHeld=!!dodge;
 if(p.dodgeTimer>0){p.vx=p.facing*s.dodge*4.1;p.invuln=Math.max(p.invuln,.04);}else p.vy+=1050*dt;
 if(atk&&!p.attackHeld&&p.attackCd<=0){p.combo=(p.combo%3)+1;p.comboTimer=.8;p.attackCd=s.attackRate;attack();}
 p.attackHeld=!!atk;
 let nx=p.x+p.vx*dt,ny=p.y+p.vy*dt;
 if(p.vx>0&&(solid(nx+p.w/2,p.y-p.h/2)||solid(nx+p.w/2,p.y+p.h/2-3)))nx=Math.floor((nx+p.w/2)/T)*T-p.w/2-.1;
 if(p.vx<0&&(solid(nx-p.w/2,p.y-p.h/2)||solid(nx-p.w/2,p.y+p.h/2-3)))nx=(Math.floor((nx-p.w/2)/T)+1)*T+p.w/2+.1;
 if(p.vy>=0&&(solid(nx-p.w/2+3,ny+p.h/2)||solid(nx+p.w/2-3,ny+p.h/2))){ny=Math.floor((ny+p.h/2)/T)*T-p.h/2;p.vy=0;p.grounded=true;p.jumps=0;}else p.grounded=false;
 if(p.vy<0&&(solid(nx-p.w/2+3,ny-p.h/2)||solid(nx+p.w/2-3,ny-p.h/2))){ny=(Math.floor((ny-p.h/2)/T)+1)*T+p.h/2;p.vy=0;}
 p.x=nx;p.y=ny;
 if(tile(p.x,p.y+p.h/2+5)===3)hurt(14);
 if(p.y>H+200)hurt(1000);
 if(s.regen){p.regenClock+=dt;if(p.regenClock>=5){p.regenClock=0;p.hp=Math.min(p.maxHp,p.hp+3);}}
 camera=Math.max(0,Math.min(map[0].length*T-W,p.x-W*.42));
 if(p.x>doorX&&enemies.length===0)clearFloor();
}
function attack(){
 const p=player,s=p.stats;let dmg=s.damage*(p.combo===3?1.7:1);if(s.berserk&&p.hp<p.maxHp*.5)dmg*=1.35;if(s.dashSlash&&p.dashBuff>0)dmg*=2;
 const crit=Math.random()<s.crit;if(crit)dmg*=2;let hit=false;
 for(const e of enemies){if(Math.abs(e.x-p.x)<s.range+e.w/2&&Math.abs(e.y-p.y)<72&&Math.sign(e.x-p.x)===p.facing){let d=dmg;if(s.execute&&e.hp/e.maxHp<=.3)d*=1.5;e.hp-=d;e.hit=.15;if(s.frost)e.slow=2;if(s.fire){e.burn=2;e.burnTick=0;}if(s.vamp)p.hp=Math.min(p.maxHp,p.hp+d*.12);hit=true;burst(e.x,e.y,'#ffcb73',8);}}
 if(s.wave){const x=p.x+p.facing*68;particles.push({x,y:p.y-8,vx:p.facing*390,life:.32,w:48,h:18,kind:'wave',dmg:dmg*.65});}
 if(hit&&p.dashBuff>0)p.dashBuff=0;
}
function hurt(dmg){const p=player;if(!p||p.invuln>0||p.dodgeTimer>0)return;p.hp-=dmg*p.stats.armor;p.invuln=1;burst(p.x,p.y,'#e95b5b',12);if(p.stats.thorns)for(const e of enemies)if(Math.abs(e.x-p.x)<85)e.hp-=8;if(p.hp<=0)die();}
function die(){const next=Math.floor((floor-1)/5)*5+1;floor=next;augments=[];player.stats=baseStats();player.maxHp=100;player.hp=100;state='dead';$('overlay').classList.remove('hidden');$('hud').classList.add('hidden');$('overlay-title').textContent='쓰러졌습니다';$('overlay-text').textContent='다음 도전은 '+floor+'층부터 시작합니다. 증강은 모두 사라졌습니다.';$('main-btn').textContent='다시 도전';}
function clearFloor(){state='choose';player.hp=Math.min(player.maxHp,player.hp+25+(player.stats.treasure?10:0));choices=[];const pool=AUG.filter(a=>!augments.includes(a[0]));while(choices.length<3&&pool.length){const i=Math.random()*pool.length|0;choices.push(pool.splice(i,1)[0]);}$('overlay').classList.remove('hidden');$('hud').classList.add('hidden');$('overlay-title').textContent=floor+'층 돌파!';$('overlay-text').textContent='증강 하나를 선택하세요 · 체력 회복 +'+(25+(player.stats.treasure?10:0));$('choices').innerHTML='';choices.forEach((a,i)=>{const b=document.createElement('button');b.className='choice';b.innerHTML='<b>'+a[0]+'</b><small>'+a[1]+'</small>';b.onclick=()=>{a[2](player.stats);augments.push(a[0]);floor++;startFloor();};$('choices').appendChild(b);});$('main-btn').classList.add('hidden');}
function dieToRestart(){newRun();$('main-btn').classList.remove('hidden');}
function updateEnemies(dt){for(const e of enemies){e.hit=Math.max(0,e.hit-dt);e.attack=Math.max(0,e.attack-dt);if(e.slow)e.slow=Math.max(0,e.slow-dt);if(e.burn){e.burnTick+=dt;if(e.burnTick>.5){e.burnTick=0;e.hp-=2;}e.burn-=dt;}
 const dx=player.x-e.x,dist=Math.abs(dx),aggro=105+(e.type==='golem'?400:0);if(dist<aggro){e.dir=Math.sign(dx)||e.dir;const speed=(e.type==='golem'?75:e.type==='bat'?100:e.type==='skeleton'?125:82)*(e.slow?.5:1);if(e.type==='bat'){e.x+=e.dir*speed*dt;e.y+=Math.sin(elapsed*5+e.x*.01)*35*dt;}else if(e.type==='golem'){e.phase+=dt;if(e.attack<=0&&dist<155){e.attack=2.1;e.vy=-420;}e.vy+=950*dt;e.y+=e.vy*dt;if(e.y>18*T-e.h/2){e.y=18*T-e.h/2;e.vy=0;}e.x+=e.dir*speed*.45*dt;if(e.attack>1.55&&e.attack<1.7&&dist<230)hurt(18);}else{e.x+=e.dir*speed*dt;if(e.type==='slime')e.y=18*T-e.h/2-Math.max(0,Math.sin(elapsed*4+e.x*.02))*18;}}
 if(dist<36&&Math.abs(player.y-e.y)<55&&e.attack<=0){e.attack=e.type==='golem'?1.2:.9;hurt(e.type==='golem'?20:e.type==='skeleton'?12:8);}
 }enemies=enemies.filter(e=>e.hp>0);}
function updateParticles(dt){for(const p of particles){p.x+=p.vx*dt;p.life-=dt;if(p.kind==='wave'){for(const e of enemies){if(!p.hit&&Math.abs(e.x-p.x)<e.w/2+p.w/2&&Math.abs(e.y-p.y)<45){e.hp-=p.dmg;e.hit=.1;p.hit=true;}}}}particles=particles.filter(p=>p.life>0);}
function burst(x,y,color,n){for(let i=0;i<n;i++)particles.push({x,y,vx:(Math.random()-.5)*220,vy:(Math.random()-.5)*220,life:.25+Math.random()*.35,color,kind:'dot'});}
function showToast(t){toast=t;toastTime=1.5;}
function update(dt){if(state!=='play')return;elapsed+=dt;movePlayer(dt);updateEnemies(dt);updateParticles(dt);toastTime=Math.max(0,toastTime-dt);$('hp').textContent=Math.max(0,Math.ceil(player.hp))+' / '+player.maxHp;$('floor').textContent=floor+'층';$('aug').textContent=augments.length?augments.join(' · '):'없음';$('hpbar').style.width=Math.max(0,player.hp/player.maxHp*100)+'%';}
function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),w,h);}
function render(){ctx.clearRect(0,0,W,H);const bg=ctx.createLinearGradient(0,0,0,H);bg.addColorStop(0,'#100e1c');bg.addColorStop(1,'#281927');ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
 for(let i=0;i<9;i++){const x=((i*170-camera*.18)%1100+1100)%1100;rect(x,90+(i%3)*44,70,250,'#171626');}
 const start=Math.max(0,Math.floor(camera/T)),end=Math.min(map[0].length,Math.ceil((camera+W)/T));
 for(let y=0;y<map.length;y++)for(let x=start;x<end;x++){const t=map[y][x],sx=x*T-camera,sy=y*T;if(t===1){rect(sx,sy,T,T,'#554454');rect(sx,sy,T,5,'#b17c58');rect(sx+3,sy+8,26,3,'#70566a');}else if(t===2){rect(sx,sy+8,T,8,'#a47a55');rect(sx,sy+16,T,4,'#594050');}else if(t===3){ctx.fillStyle='#e56d47';ctx.beginPath();ctx.moveTo(sx,sy+T);ctx.lineTo(sx+T/2,sy+3);ctx.lineTo(sx+T,sy+T);ctx.fill();}}
 const door=doorX-camera;rect(door,18*T-100,18,100,enemies.length?'#4d3438':'#d9a45e');rect(door+5,18*T-92,8,90,enemies.length?'#261f2c':'#f8d98b');
 for(const e of enemies){const x=e.x-camera,y=e.y;if(x<-100||x>W+100)continue;const c=e.hit>0?'#fff':e.type==='slime'?'#82b77c':e.type==='bat'?'#9b85bd':e.type==='skeleton'?'#d5c9aa':'#8e8c91';rect(x-e.w/2,y-e.h/2,e.w,e.h,c);if(e.type==='golem'){rect(x-e.w/2+7,y-e.h/2+12,e.w-14,12,'#55525b');rect(x-12,y-e.h/2+16,6,5,'#ffad58');rect(x+6,y-e.h/2+16,6,5,'#ffad58');}else{rect(x-8,y-5,5,5,'#241c2b');rect(x+4,y-5,5,5,'#241c2b');}rect(x-e.w/2,y-e.h/2-9,e.w,4,'#3b2731');rect(x-e.w/2,y-e.h/2-9,e.w*Math.max(0,e.hp/e.maxHp),4,'#d95d58');}
 const p=player;if(p){const x=p.x-camera,y=p.y;ctx.globalAlpha=p.invuln>0&&Math.floor(elapsed*18)%2===0?.45:1;rect(x-p.w/2,y-p.h/2,p.w,p.h,'#e6c18a');rect(x-p.w/2,y-p.h/2,p.w,10,'#9e654f');rect(x+p.facing*4-3,y-p.h/2+13,5,5,'#241c2b');if(p.attackCd>safelyZero()){}ctx.globalAlpha=1;if(p.dodgeTimer>0){ctx.globalAlpha=.25;rect(x-p.facing*32,y-10,35,20,'#8bb9dc');ctx.globalAlpha=1;}}
 for(const q of particles){if(q.kind==='wave'){rect(q.x-camera-q.w/2,q.y-q.h/2,q.w,q.h,'#ffca70');}else{ctx.globalAlpha=Math.max(0,q.life*2);rect(q.x-camera,q.y,4,4,q.color);ctx.globalAlpha=1;}}
 if(state==='play'&&enemies.length===0){ctx.fillStyle='#e9c98d';ctx.font='16px sans-serif';ctx.fillText('출구가 열렸습니다 →',W-210,48);}else if(state==='play'&&floor%5===0){ctx.fillStyle='#ffb86c';ctx.font='bold 18px sans-serif';ctx.fillText('GOLEM BOSS',W/2-65,32);}
 if(toastTime>0){ctx.fillStyle='#f4d59b';ctx.font='bold 22px sans-serif';ctx.textAlign='center';ctx.fillText(toast,W/2,76);ctx.textAlign='left';}
}
function safelyZero(){return 0;}
function loop(t){const dt=Math.min(.033,(t-last)/1000||0);last=t;update(dt);render();requestAnimationFrame(loop);}
$('main-btn').onclick=()=>{if(state==='dead')dieToRestart();else newRun();};
$('title-btn').onclick=()=>newRun();
document.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight','ArrowUp','Space'].includes(e.code))e.preventDefault();keys[e.key]=true;keys[e.code]=true;});
document.addEventListener('keyup',e=>{keys[e.key]=false;keys[e.code]=false;});
document.querySelectorAll('[data-control]').forEach(b=>{const k=b.dataset.control;b.addEventListener('pointerdown',e=>{e.preventDefault();touch[k]=true;b.setPointerCapture(e.pointerId);});['pointerup','pointercancel','lostpointercapture'].forEach(ev=>b.addEventListener(ev,()=>touch[k]=false));});
$('title-btn').addEventListener('click',()=>{$('overlay-title').textContent='';});
$('main-btn').classList.remove('hidden');$('overlay').classList.remove('hidden');$('hud').classList.add('hidden');
requestAnimationFrame(loop);
})();