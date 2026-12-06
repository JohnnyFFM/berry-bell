/* ---------- the game: seats, turns, flipping plates, ringing ---------- */
const TW=[];
function tween(dur,fn,done,delay){const w={t:-(delay||0),dur,fn,done};TW.push(w);return w;}
function after(sec,fn){tween(sec,()=>{},fn);}
function tweensUpdate(dt){for(let i=TW.length-1;i>=0;i--){const w=TW[i];w.t+=dt;if(w.t<0)continue;const k=w.dur>0?Math.min(1,w.t/w.dur):1;w.fn(k);if(k>=1){const j=TW.indexOf(w);if(j>=0)TW.splice(j,1);if(w.done)w.done();}}}

const SLOT={S:0,N:PI,E:PI/2,W:-PI/2,SW:-.72,SE:.72,NE:PI-.72,NW:PI+.72};
const SEATING={side:[0,0,['SW','SE'],['SW','SE','N'],['SW','SE','NE','NW']],opp:[0,0,['S','N'],['S','N','E'],['S','N','E','W']]};
const seatPos=(a,r,side)=>new THREE.Vector3(Math.sin(a)*r+Math.cos(a)*side,0,Math.cos(a)*r-Math.sin(a)*side);
const GG=new THREE.Group();scene.add(GG);
const G={on:false,demo:false,id:0,players:[],turn:-1,phase:'idle',mode:'five',match:-1,matchT:0,hinted:false,hintSaid:false,paused:false,flipping:false,idleT:0,endT:0,clock:0,claims:0,first:true};
/* how many seconds the computer takes to ring once five lie on the table. It follows SAVE.skill: 6 to 9 seconds at 0, about 1 to 1.5 at 1.
   The game sets the skill by itself (learn): every ring and every game a child wins makes the computer a little quicker, every one the computer wins makes it slower.
   The steps down are larger than the steps up, so it settles where the children win about five rings of eight. */
const cpuT=()=>{const m=7.5*Math.pow(1.25/7.5,G.demo?.66:SAVE.skill);return [m*.8,m*1.2];};
function learn(d){if(G.demo||!G.players.some(p=>p.human)||!G.players.some(p=>!p.human))return;SAVE.skill=clamp(SAVE.skill+d,0,1);persist();}
const gs=(n,a)=>{if(!G.demo)sfx(n,a);};
const say=(id,how)=>{if(!G.demo)VO.say(id,how);};

function floatText(txt,x,y,z,cls){if(G.demo)return;const p=toScreen(x,y,z),e=document.createElement('div');e.className='ft '+(cls||'');e.textContent=txt;e.style.left=p.x+'px';e.style.top=p.y+'px';$('float').append(e);setTimeout(()=>e.remove(),1400);}
function badge(p,pop){p.badge.querySelector('b').textContent=p.score;if(pop){p.badge.classList.remove('pop');void p.badge.offsetWidth;p.badge.classList.add('pop');}}

function camForGame(){const top=G.players.some(p=>p.human&&Math.cos(p.a)<-.2);CAM.gameE=(top?70:W>H?57:65)*DEG;CAM.gameD=fitCam(CAM.gameE);}
function camMode(title){if(title){CAM.te=36*DEG;CAM.td=CAM.gameD*.74;CAM.tty=.5;}else{CAM.te=CAM.gameE;CAM.td=CAM.gameD;CAM.tyaw=0;CAM.tty=0;}}

function newGame(demo){
  G.id++;TW.length=0;G.demo=!!demo;G.paused=false;
  for(const p of G.players){p.sh.cm.dispose();p.mark.material.dispose();}
  while(GG.children.length)GG.remove(GG.children[0]);$('seats').innerHTML='';$('float').innerHTML='';$('hand').hidden=true;
  const seats=demo?[1,1,1,1]:SAVE.seats,list=[];
  seats.forEach((s,i)=>{if(s===2)list.push({ai:i,human:true});});seats.forEach((s,i)=>{if(s===1)list.push({ai:i,human:false});});
  const n=list.length,humans=list.filter(p=>p.human).length,lay=SEATING[(humans===1||(humans===2&&!SAVE.side))?'opp':'side'][n];
  G.mode='five';const per=RULES.PER[demo?1:SAVE.len],dl=Math.min(demo?.012:.03,1.7/(per*n));G.gap=Math.min(PLATE_H*1.03,1.5/per);   /* long games: the plates sit closer so the stack stays low, and the deal takes no longer */
  list.forEach((p,k)=>{
    const a=SLOT[lay[k]],col=ANIMALS[p.ai].c;
    Object.assign(p,{a,stack:[],sm:[],open:null,top:null,pileN:0,score:0,lock:0,ringAt:0,flipAt:0,pS:seatPos(a,3.95,-1.9),pO:seatPos(a,2.45,0),pB:seatPos(a,4.2,1.65),pA:seatPos(a,7.2,0)});
    p.an=makeAnimal(p.ai);p.an.g.position.copy(p.pA);p.an.g.rotation.y=a+PI;GG.add(p.an.g);
    p.sh=makeShroom(col);p.sh.g.position.copy(p.pB);GG.add(p.sh.g);
    p.mark=makeMark(col);p.mark.position.x=p.pS.x;p.mark.position.z=p.pS.z;GG.add(p.mark);
    const sp=makeSpot();sp.position.x=p.pO.x;sp.position.z=p.pO.z;GG.add(sp);
    p.badge=document.createElement('div');p.badge.className='badge';p.badge.style.setProperty('--c',col);p.badge.innerHTML='<span>'+ANIMALS[p.ai].e+'</span><b>0</b>';
    p.flip=p.human&&Math.cos(a)<-.2;p.bp=seatPos(a,7.35,1.75);$('seats').append(p.badge);
  });
  /* play goes clockwise as seen from above */
  list.sort((p,q)=>((q.a+PI*2)%(PI*2))-((p.a+PI*2)%(PI*2)));
  G.players=list;G.on=true;G.phase='deal';G.turn=-1;G.match=-1;G.matchT=0;G.hinted=false;G.hintSaid=false;G.flipping=false;G.clock=0;G.endT=0;G.claims=0;G.land=null;
  $('seats').hidden=!!demo;
  /* deal: the plates fly out of the middle onto the stacks */
  let k=0;for(let r=0;r<per;r++)for(const p of list){
    const pl=makePlate(),h=PLATE_H/2+r*G.gap,tx=p.pS.x+rnd(-.05,.05),tz=p.pS.z+rnd(-.05,.05);pl.g.rotation.set(PI,rnd(6),0);pl.g.position.set(0,-2,0);pl.g.visible=false;GG.add(pl.g);
    p.stack.push(0);p.sm.push(pl);
    tween(.3,t=>{pl.g.visible=true;const e=easeOut(t);pl.g.position.set(tx*e,h*e+1.2+Math.sin(t*PI)*1.6-1.2*e,tz*e);},(k%Math.ceil(.09/dl)===0)?()=>gs('deal'):null,.35+k*dl);k++;
  }
  camForGame();camMode(demo);
  const start=Math.max(0,list.findIndex(p=>p.human));
  after(.35+k*dl+.4,()=>{G.phase='play';setTurn(start);evaluate();});
  if(!demo){MUS.want='game';if(G.first||SAVE.told<4){VO.say('r_'+G.mode,0);SAVE.told++;persist();}G.first=false;}
}

function evaluate(){
  const m=RULES.match(G.mode,G.players.map(p=>p.top));G.match=m;G.matchT=0;G.hinted=false;G.endT=0;
  const sp=cpuT();
  for(const p of G.players){p.ringAt=0;if(p.human)continue;if(m>=0)p.ringAt=G.clock+rnd(sp[0],sp[1]);else if(!G.demo&&SAVE.skill<.8&&Math.random()<.03)p.ringAt=G.clock+rnd(1.1,1.9);}
}
function setTurn(j){G.turn=j;G.idleT=0;G.players.forEach((p,i)=>{p.an.turn=i===j;p.badge.classList.toggle('turn',i===j);});
  if(j>=0&&!G.players[j].human)G.players[j].flipAt=G.clock+rnd(1,1.7)*(G.demo?.7:1);}
function nextTurn(from){const n=G.players.length;for(let k=1;k<=n;k++){const j=(from+k)%n;if(G.players[j].stack.length){setTurn(j);return;}}setTurn(-1);}

function flip(p){
  if(G.flipping||G.phase!=='play'||!p.stack.length)return;
  const pl=p.sm.pop(),idx=G.players.indexOf(p),id=G.id,card=RULES.next(G.mode,G.players.length,G.players.map(q=>q.top),idx);p.stack.pop();G.flipping=true;   /* what is on a plate is decided when it is turned over */
  const from=pl.g.position.clone(),to=p.pO.clone();to.y=PLATE_H/2;
  const dx=to.x-from.x,dz=to.z-from.z,l=Math.hypot(dx,dz)||1,axis=new THREE.Vector3(dz/l,0,-dx/l),f=dressPlate(pl,card);f.visible=false;
  gs('flip');
  /* the new plate counts from the moment it leaves the stack, not when it has landed: whoever rings while it is in the air is judged by the new table */
  p.top=card;evaluate();
  const land=()=>{if(G.land!==land)return;G.land=null;const j=TW.indexOf(tw);if(j>=0)TW.splice(j,1);if(id!==G.id)return;
    if(p.open)GG.remove(p.open.g);
    pl.g.position.copy(to);pl.g.quaternion.identity();f.visible=true;f.scale.setScalar(1);p.open=pl;p.pileN++;G.flipping=false;
    gs('land');puff(to.x,.12,to.z,0xf3e2c0,6,1.6,.4);};
  G.land=land;
  const tw=tween(.44,t=>{const e=easeIO(t);pl.g.position.lerpVectors(from,to,e);pl.g.position.y+=Math.sin(t*PI)*1.7+PLATE_H*1.2;
    pl.g.quaternion.setFromAxisAngle(axis,PI*(1-e));f.visible=e>.5;f.scale.setScalar(.6+.4*back(clamp((t-.5)*2,0,1)));},()=>{
    if(G.land!==land||id!==G.id)return;   /* a right ring has put the plate down already and decides who is next */
    land();nextTurn(idx);
  });
}

/* a toadstool answers every hit at once with a squash and a thump, whatever the game is doing */
function ring(p){
  if(!G.on||G.phase==='end')return;
  p.sh.press();gs('hit');
  if(G.phase!=='play')return;
  p.an.set('ring');
  if(G.match>=0)claim(p);else wrong(p);
}
function claim(p){
  if(G.land)G.land();   /* a plate still in the air is put down at once and is won with the others */
  G.phase='claim';const col=ANIMALS[p.ai].c,idx=G.players.indexOf(p),id=G.id;
  BELL.ring(col,true);gs('ding');gs('win');burst(0,1.3,0,0xffe08a,44,6,.6);burst(0,1.3,0,col,24,4.5,.5);
  let total=0,k=0;
  for(const q of G.players){q.ringAt=0;if(!q.open)continue;total+=q.pileN;const pl=q.open,from=pl.g.position.clone(),to=p.pA.clone(),kk=k;to.y=1.1;q.open=null;q.top=null;q.pileN=0;
    tween(.55,t=>{const e=easeIO(t);pl.g.position.lerpVectors(from,to,e);pl.g.position.y+=Math.sin(t*PI)*2.4;pl.g.scale.setScalar(1-e*.7);pl.g.rotation.y+=.22;},()=>{GG.remove(pl.g);if(id!==G.id)return;gs('count',kk*2);burst(to.x,1.4,to.z,col,10,3,.45);},.3+k*.16);k++;}
  G.match=-1;G.claims++;learn(p.human?.03:-.05);
  after(.3,()=>p.an.set('cheer'));
  after(.45+k*.16,()=>{if(id!==G.id)return;p.score+=total;badge(p,true);floatText('+'+total,p.pA.x,2.6,p.pA.z,'good');});
  floatText(pick(T.right),0,2.2,0,'big');
  if(G.claims===1||Math.random()<.5)say('y'+p.ai,0);else say('g'+(Math.random()*3|0),0);
  after(1.25+k*.16,()=>{if(id!==G.id)return;G.phase='play';if(p.stack.length)setTurn(idx);else nextTurn(idx);evaluate();});
}
/* a wrong ring: one plate from the own stack goes to every other player (from the won plates once the stack is empty).
   The toadstool stays live; hammering on it costs at most one round of plates every 1.2 seconds. */
function wrong(p){
  BELL.ring('#8a8a8a',false);gs('bonk');
  if(p.lock>0)return;
  p.lock=1.2;p.an.set('sad');floatText(pick(T.wrong),p.pA.x,2.6,p.pA.z,'bad');
  const id=G.id,idx=G.players.indexOf(p);let k=0;
  for(const q of G.players){if(q===p)continue;
    if(p.stack.length){p.stack.pop();const pl=p.sm.pop(),from=pl.g.position.clone(),to=q.pA.clone();to.y=1.1;q.score++;
      tween(.5,t=>{const e=easeIO(t);pl.g.position.lerpVectors(from,to,e);pl.g.position.y+=Math.sin(t*PI)*2.2;pl.g.scale.setScalar(1-e*.7);},()=>{GG.remove(pl.g);if(id!==G.id)return;gs('count',0);badge(q,true);},k*.12);k++;}
    else if(p.score>0){p.score--;q.score++;badge(p,true);badge(q,true);}}
  if(G.turn===idx&&!p.stack.length&&!G.flipping)nextTurn(idx);
  if(p.human&&!VO.busy())say(pick(['x0','x1']),0);
}
function endGame(){
  G.phase='end';setTurn(-1);const id=G.id;
  if(G.demo){after(2.5,()=>{if(id===G.id)newGame(true);});return;}
  const max=Math.max(...G.players.map(p=>p.score)),win=G.players.filter(p=>p.score===max);
  if(win.every(p=>p.human))learn(.06);else if(win.every(p=>!p.human))learn(-.1);
  for(const p of win){p.an.set('cheer');after(1.5,()=>p.an.set('cheer'));burst(p.pA.x,2,p.pA.z,ANIMALS[p.ai].c,40,6,.6);}
  sfx('fanfare');VO.say(win.length===1?'w'+win[0].ai:'wt',0);MUS.want='title';
  after(2.2,()=>{if(id===G.id)showResult(win);});
}

function gameUpdate(dt,T){
  BELL.update(dt);
  for(const p of G.players){p.an.update(dt,T);p.sh.update(dt,false);}
  if(!G.on||G.paused)return;
  G.clock+=dt;tweensUpdate(dt);
  const pls=G.players,cur=pls[G.turn];
  for(let i=0;i<pls.length;i++){const p=pls[i],mine=i===G.turn&&G.phase==='play';p.lock=Math.max(0,p.lock-dt);
    p.mark.material.opacity=mine?.6+.35*Math.sin(T*6):.28;p.mark.scale.setScalar(mine?1+.05*Math.sin(T*6):1);
    if(p.open&&p.open.fruit){const hop=G.hinted&&G.match>=0&&p.top&&p.top.f===G.match;p.open.fruit.children.forEach((m,j)=>{m.position.y=hop?Math.abs(Math.sin(T*6+j*.7))*.32:0;});}}
  if(G.phase!=='play')return;
  if(G.match>=0){G.matchT+=dt;
    if(SAVE.hint&&!G.hinted&&G.matchT>3.2){G.hinted=true;if(!G.hintSaid&&!VO.busy()&&pls.some(p=>p.human)){G.hintSaid=true;say('h_'+G.mode,0);}}}
  for(const p of pls)if(p.ringAt&&G.clock>=p.ringAt){p.ringAt=0;ring(p);if(G.phase!=='play')return;}
  if(!cur){if(G.flipping)return;if(G.match<0){G.endT+=dt;if(G.endT>1.7)endGame();}else if(G.matchT>Math.max(11,cpuT()[1]+2.5))endGame();return;}
  if(!cur.human){if(G.clock>=cur.flipAt&&!G.flipping&&(G.match<0||G.matchT>Math.max(8,cpuT()[1]+1.5)))flip(cur);}
  else{G.idleT+=dt;if(G.idleT>10&&G.match<0){G.idleT=-8;if(!VO.busy())say('u'+cur.ai,0);}}
}
/* the things that live on top of the picture: score badges and the pointing hand */
function overlayUpdate(T){
  for(const p of G.players){const s=toScreen(p.bp.x,.4,p.bp.z);if(!p.bw){p.bw=p.badge.offsetWidth/2+6;p.bh=p.badge.offsetHeight/2+6;}   // a badge never leaves the screen
    const x=clamp(s.x,p.bw,W-p.bw),y=clamp(s.y,p.bh,H-p.bh);p.badge.style.transform='translate(-50%,-50%) translate('+x.toFixed(1)+'px,'+y.toFixed(1)+'px) rotate('+(p.flip?180:0)+'deg)';}
  const cur=G.players[G.turn],h=$('hand'),show=!!cur&&cur.human&&G.on&&!G.demo&&!G.paused&&G.phase==='play'&&G.idleT>2.2&&!G.flipping;
  if(show){const s=toScreen(cur.pS.x,1.2+cur.stack.length*G.gap,cur.pS.z),b=Math.sin(T*5)*8;h.style.transform='translate(-50%,-50%) translate('+s.x.toFixed(1)+'px,'+(s.y+(cur.flip?-b:b)).toFixed(1)+'px) rotate('+(cur.flip?0:180)+'deg)';}
  h.hidden=!show;
}
/* a finger went down at x,y: the nearest stack or toadstool of a child counts */
function tapAt(x,y){
  if(!G.on||G.demo||G.paused||G.phase==='end')return;
  let best=null,bd=1e9;
  G.players.forEach((p,i)=>{if(!p.human)return;for(const t of [[p.pS,'s'],[p.pB,'b']]){const c=toScreen(t[0].x,.3,t[0].z),e=toScreen(t[0].x+1.6,.3,t[0].z),r=Math.max(38,Math.hypot(e.x-c.x,e.y-c.y)),d=Math.hypot(x-c.x,y-c.y);if(d<r&&d<bd){bd=d;best=[p,t[1],i];}}});
  if(!best)return;const p=best[0];
  if(best[1]==='b')ring(p);else if(best[2]===G.turn&&G.phase==='play'){if(!G.flipping)flip(p);}else if(G.phase==='play')sfx('no');
}
