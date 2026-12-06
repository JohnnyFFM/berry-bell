/* ---------- screens, input, start ---------- */
let mode='splash',TT=0,lastT=performance.now();
const SCREENS=['title','setup','result','pause','settings'];
function show(name){for(const s of SCREENS)$(s).hidden=s!==name;$('hPause').hidden=!(name===null&&mode==='play');}
function logoInto(el,text,gold){el.innerHTML='';text.split('').forEach((ch,i)=>{const s=document.createElement('span');s.textContent=ch===' '?' ':ch;s.style.animationDelay=(i*.07)+'s';if(i>=gold)s.className='g';el.append(s);});}
const click=(id,fn)=>$(id).addEventListener('click',()=>{initAudio();sfx('ui');fn();});

function toTitle(){
  mode='title';MUS.want='title';MUS.soft=1;VO.stop();newGame(true);show('title');logoInto($('tLogo'),'Berry Bell',6);
  $('tSub').textContent=T.sub;$('tPlay').textContent='▶ '+T.play;$('tSet').setAttribute('aria-label',T.hold);$('tVer').textContent='v'+VERSION+(BUILT?'  ·  '+BUILT:'');
}
function openSetup(){
  mode='setup';show('setup');$('uH').textContent=T.who;$('uBack').textContent=T.back;$('uGo').textContent='▶ '+T.go;
  const box=$('uSeats');box.innerHTML='';
  /* how quick the computer is: three pictures, only there while a computer sits at the table */
  const cb=$('uCpu');cb.innerHTML='<span class="rb">🤖</span>';
  const upC=()=>{const n=SAVE.seats.filter(x=>x>0).length;cb.classList.toggle('none',!(SAVE.seats.includes(1)||(n===1&&SAVE.seats.includes(2))));   /* a child alone gets a computer, so the choice shows then too */cb.querySelectorAll('button').forEach((b,j)=>b.classList.toggle('on',j===SAVE.cpu));};
  ['🐢','🐇','🐆'].forEach((e,j)=>{const b=document.createElement('button');b.className='lv';b.innerHTML='<span class="e">'+e+'</span>'+T.cpus[j];
    b.addEventListener('click',()=>{initAudio();SAVE.cpu=j;persist();upC();sfx('seat',j);});cb.append(b);});
  ANIMALS.forEach((a,i)=>{const b=document.createElement('button');b.className='seat';b.style.setProperty('--c',a.c);
    const up=()=>{const s=SAVE.seats[i];b.classList.toggle('on',s>0);b.innerHTML='<span class="e">'+a.e+'</span><span class="st">'+(s===2?'🧒':s===1?'🤖':'💤')+'</span>'+T.names[i];};
    b.addEventListener('click',()=>{initAudio();SAVE.seats[i]=[2,0,1][SAVE.seats[i]];persist();up();upC();sfx('seat',SAVE.seats[i]);});up();box.append(b);});
  upC();
  VO.say('s0',0);
}
function startGame(){
  /* a child alone gets a computer to play against */
  if(SAVE.seats.filter(s=>s>0).length===1&&SAVE.seats.includes(2)){SAVE.seats[(SAVE.seats.indexOf(2)+1)%4]=1;persist();}
  if(SAVE.seats.filter(s=>s>0).length<2){sfx('no');const p=$('uSeats');p.classList.remove('shake');void p.offsetWidth;p.classList.add('shake');$('uH').textContent=T.need2;return;}
  mode='play';MUS.soft=.6;show(null);newGame(false);
}
function showResult(win){
  mode='result';show('result');$('rFace').textContent=win.map(p=>ANIMALS[p.ai].e).join(' ')+' 🏆';$('rH').textContent=win.length===1?T.names[win[0].ai]+' '+T.wins:T.tie;
  const rows=$('rRows');rows.innerHTML='';
  G.players.slice().sort((a,b)=>b.score-a.score).forEach((p,i)=>{const r=document.createElement('div');r.className='rrow'+(win.includes(p)?' win':'');r.style.animationDelay=(.25+i*.18)+'s';
    r.innerHTML='<span class="e">'+ANIMALS[p.ai].e+'</span><span class="n">'+T.names[p.ai]+'</span><span class="s">'+p.score+' 🍽️</span>';rows.append(r);setTimeout(()=>{if(mode==='result')sfx('star',2-Math.min(2,i));},250+i*180);});
  $('rAgain').textContent='▶ '+T.again;$('rMenu').textContent=T.menu;
}
function pause(){if(mode!=='play'||!G.on)return;G.paused=true;mode='pause';show('pause');$('pH').textContent=T.paused;$('pResume').textContent='▶ '+T.resume;$('pQuit').textContent=T.quit;$('pVer').textContent='v'+VERSION;if(AC)AC.suspend();}
function resume(){if(AC)AC.resume();G.paused=false;mode='play';show(null);}
function openSettings(){
  show('settings');$('sH').textContent=T.settings;$('sBack').textContent=T.back;$('sVer').textContent='Berry Bell v'+VERSION+(BUILT?' · '+BUILT:'')+' · '+Math.round(FPS)+' fps · Q'+QUAL.lv;   /* frames per second and the picture quality the tablet settled on (0 best, 3 lowest) */const l=$('sList');l.innerHTML='';
  const row=(label,get,flip)=>{const r=document.createElement('div');r.className='srow';const s=document.createElement('span');s.textContent=label;const b=document.createElement('button');const up=()=>{const v=get();b.textContent=v===true?T.on:v===false?T.off:v;b.className=v===false?'off':'';};b.addEventListener('click',()=>{initAudio();flip();persist();up();sfx('ui');});up();r.append(s,b);l.append(r);};
  row(T.len,()=>T.lens[SAVE.len],()=>{SAVE.len=(SAVE.len+1)%3;});
  row(T.cpu,()=>T.cpus[SAVE.cpu],()=>{SAVE.cpu=(SAVE.cpu+1)%3;});
  row(T.seat,()=>T.seats[SAVE.side?0:1],()=>{SAVE.side=!SAVE.side;});
  row(T.hint,()=>SAVE.hint,()=>{SAVE.hint=!SAVE.hint;});
  row(T.sound,()=>SAVE.sound,()=>{SAVE.sound=!SAVE.sound;});
  row(T.music,()=>SAVE.music,()=>{SAVE.music=!SAVE.music;});
  row(T.voice,()=>SAVE.voice,()=>{SAVE.voice=!SAVE.voice;if(!SAVE.voice)VO.stop();else VO.keep();});
  row(T.lang,()=>LANG==='de'?'Deutsch':'English',()=>{SAVE.lang=LANG==='de'?'en':'de';persist();location.reload();});
}
click('tPlay',openSetup);
/* the settings are for parents: only holding the gear for three seconds opens them, a tap does nothing */
{const b=$('tSet');let t=0;const off=()=>{clearTimeout(t);t=0;b.classList.remove('on');};
  b.addEventListener('pointerdown',()=>{off();b.classList.add('on');t=setTimeout(()=>{off();if(mode==='title'){sfx('ui');openSettings();}},3000);});
  for(const e of ['pointerup','pointercancel','pointerleave'])b.addEventListener(e,off);}
click('uBack',()=>{VO.stop();mode='title';show('title');});
$('uGo').addEventListener('click',()=>{initAudio();sfx('ui');VO.stop();startGame();});
click('rAgain',()=>{VO.stop();startGame();});click('rMenu',toTitle);
$('hPause').addEventListener('click',e=>{e.stopPropagation();initAudio();pause();});
$('pResume').addEventListener('click',()=>{resume();sfx('ui');});
$('pQuit').addEventListener('click',()=>{if(AC)AC.resume();sfx('ui');toTitle();});
$('sBack').addEventListener('click',()=>{sfx('ui');show('title');});

/* ---------- input: every finger counts on its own, so two children can tap at the same moment ---------- */
window.addEventListener('pointerdown',e=>{initAudio();if(mode==='play'&&e.target===cv)tapAt(e.clientX,e.clientY);});
/* keyboard for the desk: A/S, K/L, F/G, H/J are flip/ring for the first to fourth child */
const KEYS=['as','kl','fg','hj'];
window.addEventListener('keydown',e=>{if(e.repeat)return;const k=e.key.toLowerCase();
  if(k==='escape'||k==='p'){if(mode==='play')pause();else if(mode==='pause')resume();return;}
  if(mode!=='play'||G.paused)return;const hs=G.players.filter(p=>p.human);
  KEYS.forEach((q,i)=>{const p=hs[i];if(!p)return;if(k===q[0]){if(G.players[G.turn]===p)flip(p);else sfx('no');}else if(k===q[1])ring(p);});});
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(mode==='play')pause();else if(AC)AC.suspend();}else if(AC&&mode!=='pause')AC.resume();});
function onResize(){camForGame();camMode(G.demo);CAM.snap=true;}
window.addEventListener('resize',resize);window.addEventListener('orientationchange',()=>setTimeout(resize,250));
document.addEventListener('contextmenu',e=>e.preventDefault());

/* ---------- the loop ---------- */
let pollen=0,FPS=60;
function frame(now){
  requestAnimationFrame(frame);const raw=(now-lastT)/1000;lastT=now;if(document.hidden)return;const dt=Math.min(.1,raw);if(raw>0)FPS=lerp(FPS,1/raw,.03);TT+=dt;QUAL.feed(Math.min(.1,raw));
  music();
  if(G.demo&&!ICON)CAM.tyaw=Math.sin(TT*.17)*.6;
  gameUpdate(dt,TT);if(ICON){placeCam(50*DEG,.25,location.hash==='#iconm'?15:11,.7);cam.updateMatrixWorld();}else camUpdate(dt);overlayUpdate(TT);fliesUpdate(TT);
  pollen-=dt;if(pollen<0){pollen=.12;const a=rnd(PI*2),r=rnd(2,11);SPK.emit(Math.sin(a)*r,rnd(.3,2.5),Math.cos(a)*r,rnd(-.2,.2),rnd(.1,.4),rnd(-.2,.2),rnd(2,3.5),rnd(.12,.24),_c.set(0xfff2b0),0);}
  SPK.update(dt);PUF.update(dt);
  renderer.render(scene,cam);
}

/* ---------- start ---------- */
const ICON=/^#icon/.test(location.hash);
{let q=0;try{q=+localStorage.getItem('berryQ')||0;}catch(e){}QUAL.lv=clamp(q,0,3);QUAL.dpr=[2,1.5,1.15,1][QUAL.lv];renderer.shadowMap.enabled=sun.castShadow=QUAL.lv<3;}
resize();
if(ICON){ /* the app icon is a picture of the game itself: index.html#icon (and #iconm with more room around it for the maskable one) */
  document.body.classList.add('icon');for(const f of FLY)f.g.visible=false;BELL.g.scale.setScalar(1.9);
  [['straw',-2.1,.9,1.5],['blue',2.05,1.25,1.35],['lemon',1.5,-1.75,1.3],['pear',-1.6,-1.6,1.35]].forEach(q=>{const f=makeFruit(q[0]);f.position.set(q[1],0,q[2]);f.scale.setScalar(q[3]*1.25);f.rotation.y=.4;GG.add(f);});
  requestAnimationFrame(frame);
}else{
  newGame(true);camUpdate(0);requestAnimationFrame(frame);
  $('spSub').textContent=T.presentsBy;
  const sp=$('splash');let done=false;
  const fin=()=>{if(done)return;done=true;initAudio();VO.pre(['t0','s0']);sp.classList.add('out');setTimeout(()=>{sp.hidden=true;},950);
    if(location.hash==='#play'){mode='play';MUS.soft=.6;show(null);newGame(false);}else{toTitle();setTimeout(()=>{if(mode==='title')VO.say('t0',0);},600);}};
  sp.addEventListener('click',fin);window.addEventListener('keydown',fin,{once:true});
  /* where the browser lets sound start without a tap (the installed app on Android), the logo blends straight into the game */
  setTimeout(()=>{if(done)return;let pr=null;try{pr=new (window.AudioContext||window.webkitAudioContext)();if(pr.state!=='running')pr.resume().catch(()=>{});}catch(e){return;}
    const t0=performance.now(),end=()=>{try{pr.close();}catch(e){}},chk=()=>{if(done){end();return;}if(pr.state==='running'&&!document.hidden){end();sp.classList.add('auto');setTimeout(fin,Math.max(0,2400-performance.now()));}else if(performance.now()-t0<1200)setTimeout(chk,100);else end();};chk();},300);
}
if('serviceWorker' in navigator&&location.protocol!=='file:')window.addEventListener('load',()=>{navigator.serviceWorker.register('sw.js').catch(()=>{});});
