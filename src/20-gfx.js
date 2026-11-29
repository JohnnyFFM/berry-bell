/* ---------- 3D: renderer, materials, the clearing with its tree-stump table, fruit, plates, animals ---------- */
const DEG=Math.PI/180,PI=Math.PI,GY=-1;                       // the table top is y=0, the grass lies at GY
const cv=$('cv');
const renderer=new THREE.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'});
renderer.outputEncoding=THREE.sRGBEncoding;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(34,1,1,300);
const C=h=>new THREE.Color(h).convertSRGBToLinear();
scene.background=C(0x2c6a38);scene.fog=new THREE.Fog(0,46,120);scene.fog.color=C(0x2c6a38);
const mats={};
function M(c,o){const k=c+'|'+(o?JSON.stringify(o):'');if(mats[k])return mats[k];const p=Object.assign({color:C(c),roughness:.8,metalness:0},o||{});if(p.emissive!==undefined)p.emissive=C(p.emissive);return mats[k]=new THREE.MeshStandardMaterial(p);}
const GEO={sph:new THREE.SphereGeometry(1,28,18),sphL:new THREE.SphereGeometry(1,12,9),box:new THREE.BoxGeometry(1,1,1),cyl:new THREE.CylinderGeometry(1,1,1,20),
  cone:new THREE.ConeGeometry(1,1,20),cone4:new THREE.ConeGeometry(1,1,4),dome:new THREE.SphereGeometry(1,32,14,0,PI*2,0,PI/2)};
function P(geo,mat,x,y,z,sx,sy,sz,par){const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);if(sx!==undefined)m.scale.set(sx,sy===undefined?sx:sy,sz===undefined?sx:sz);if(par)par.add(m);return m;}
const UP=new THREE.Vector3(0,1,0),_a=new THREE.Vector3(),_b=new THREE.Vector3(),_v=new THREE.Vector3();
function setLimb(m,ax,ay,az,bx,by,bz,r){_a.set(ax,ay,az);_b.set(bx,by,bz);const l=_a.distanceTo(_b);m.position.copy(_a).add(_b).multiplyScalar(.5);m.scale.set(r,l,r);m.quaternion.setFromUnitVectors(UP,_b.sub(_a).normalize());}
const limb=(mat,ax,ay,az,bx,by,bz,r,par)=>{const m=new THREE.Mesh(GEO.cyl,mat);setLimb(m,ax,ay,az,bx,by,bz,r);if(par)par.add(m);return m;};
const cast=g=>{g.traverse(o=>{if(o.isMesh)o.castShadow=true;});return g;};
const lathe=(pts,seg)=>new THREE.LatheGeometry(pts.map(p=>new THREE.Vector2(p[0],p[1])),seg||24);

/* textures made on a canvas */
function canvasTex(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=4;return t;}
const glowTex=canvasTex(128,128,(x,w)=>{const g=x.createRadialGradient(w/2,w/2,0,w/2,w/2,w/2);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.25,'rgba(255,255,255,.55)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,w,w);});
function glow(color,size,op){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,color:new THREE.Color(color),blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:op===undefined?1:op,fog:false}));s.scale.set(size,size,1);return s;}

/* ---------- light ---------- */
const hemi=new THREE.HemisphereLight(0xfff4dc,0x6fa860,.78);scene.add(hemi);
const sun=new THREE.DirectionalLight(0xfff0d8,.92);sun.position.set(7,20,9);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
{const s=sun.shadow.camera;s.left=-11;s.right=11;s.top=11;s.bottom=-11;s.near=1;s.far=50;sun.shadow.bias=-.0012;sun.shadow.radius=3;}
scene.add(sun);scene.add(sun.target);

/* particles: one shader for sparkles (additive) and for puffs (normal) */
function makeParts(n,additive){
  const g=new THREE.BufferGeometry(),pos=new Float32Array(n*3),col=new Float32Array(n*3),sa=new Float32Array(n*2);
  g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('color',new THREE.BufferAttribute(col,3));g.setAttribute('sa',new THREE.BufferAttribute(sa,2));
  const mat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:additive?THREE.AdditiveBlending:THREE.NormalBlending,uniforms:{k:{value:600}},
    vertexShader:'attribute vec3 color;attribute vec2 sa;varying vec3 vc;varying float va;uniform float k;void main(){vc=color;va=sa.y;vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=sa.x*k/-mv.z;gl_Position=projectionMatrix*mv;}',
    fragmentShader:'varying vec3 vc;varying float va;void main(){float d=length(gl_PointCoord-.5);float a=smoothstep(.5,'+(additive?'.05':'.3')+',d)*va;if(a<.01)discard;gl_FragColor=vec4(vc,a);}'});
  const pts=new THREE.Points(g,mat);pts.frustumCulled=false;pts.renderOrder=5;scene.add(pts);
  const v=new Float32Array(n*3),life=new Float32Array(n),max=new Float32Array(n),grav=new Float32Array(n),size=new Float32Array(n);let head=0;
  return {mat,emit(x,y,z,vx,vy,vz,l,s,c,gr){const i=head;head=(head+1)%n;pos[i*3]=x;pos[i*3+1]=y;pos[i*3+2]=z;v[i*3]=vx;v[i*3+1]=vy;v[i*3+2]=vz;life[i]=max[i]=l;size[i]=s;grav[i]=gr||0;col[i*3]=c.r;col[i*3+1]=c.g;col[i*3+2]=c.b;},
    update(dt){for(let i=0;i<n;i++){if(life[i]<=0){sa[i*2+1]=0;continue;}life[i]-=dt;const j=i*3;v[j+1]-=grav[i]*dt;pos[j]+=v[j]*dt;pos[j+1]+=v[j+1]*dt;pos[j+2]+=v[j+2]*dt;const f=Math.max(0,life[i]/max[i]);sa[i*2]=size[i]*(additive?(.4+.6*f):(1.6-.6*f));sa[i*2+1]=additive?f:f*.85;}
      g.attributes.position.needsUpdate=g.attributes.color.needsUpdate=g.attributes.sa.needsUpdate=true;}};
}
const SPK=makeParts(500,true),PUF=makeParts(200,false);
const _c=new THREE.Color();
function burst(x,y,z,hex,n,sp,size){_c.set(hex);for(let i=0;i<n;i++){const a=rnd(PI*2),s=rnd(.3,1)*(sp||5);SPK.emit(x,y,z,Math.cos(a)*s,rnd(.5,1)*s*.9+1,Math.sin(a)*s,rnd(.4,.9),(size||.5)*rnd(.6,1.2),_c,9);}}
function puff(x,y,z,hex,n,sp,size){_c.set(hex);for(let i=0;i<n;i++){const a=rnd(PI*2),s=rnd(.3,1)*(sp||2.5);PUF.emit(x+rnd(-.2,.2),y,z+rnd(-.2,.2),Math.cos(a)*s,rnd(.3,.9),Math.sin(a)*s,rnd(.4,.8),(size||.6)*rnd(.7,1.3),_c,2);}}

/* ---------- the clearing ---------- */
const WORLD=new THREE.Group();scene.add(WORLD);
(function buildWorld(){
  const gt=canvasTex(1024,1024,(x,w)=>{
    const g=x.createRadialGradient(w/2,w/2,w*.04,w/2,w/2,w*.5);g.addColorStop(0,'#8fd05e');g.addColorStop(.3,'#74bf52');g.addColorStop(.62,'#4f9c45');g.addColorStop(1,'#2c6a38');x.fillStyle=g;x.fillRect(0,0,w,w);
    for(let i=0;i<260;i++){const a=rnd(PI*2),r=Math.sqrt(Math.random())*w*.5,px=w/2+Math.cos(a)*r,py=w/2+Math.sin(a)*r,s=rnd(10,46);x.fillStyle=Math.random()<.5?'rgba(170,230,110,.10)':'rgba(20,80,40,.10)';x.beginPath();x.ellipse(px,py,s,s*rnd(.5,1),rnd(3),0,PI*2);x.fill();}
    x.lineCap='round';for(let i=0;i<2600;i++){const a=rnd(PI*2),r=Math.sqrt(Math.random())*w*.5,px=w/2+Math.cos(a)*r,py=w/2+Math.sin(a)*r;x.strokeStyle=Math.random()<.5?'rgba(200,245,140,.22)':'rgba(25,90,45,.2)';x.lineWidth=rnd(1,2.2);x.beginPath();x.moveTo(px,py);x.lineTo(px+rnd(-3,3),py-rnd(3,8));x.stroke();}
  });
  const gr=new THREE.Mesh(new THREE.CircleGeometry(60,48),new THREE.MeshStandardMaterial({map:gt,roughness:1}));gr.rotation.x=-PI/2;gr.position.y=GY;gr.receiveShadow=true;WORLD.add(gr);
  /* the stump: year rings on top, bark around */
  const top=canvasTex(1024,1024,(x,w)=>{
    const g=x.createRadialGradient(w/2,w/2,0,w/2,w/2,w/2);g.addColorStop(0,'#f3d9a6');g.addColorStop(.75,'#e6bd83');g.addColorStop(.93,'#d19c62');g.addColorStop(1,'#8a5a34');x.fillStyle=g;x.fillRect(0,0,w,w);
    for(let r=14;r<w*.47;r+=rnd(9,20)){x.strokeStyle='rgba(140,84,40,'+rnd(.12,.3)+')';x.lineWidth=rnd(1.5,4);x.beginPath();const ph=rnd(6),am=rnd(1,4);for(let i=0;i<=72;i++){const a=i/72*PI*2,rr=r+Math.sin(a*3+ph)*am+Math.sin(a*7+ph*2)*am*.4;const px=w/2+Math.cos(a)*rr,py=w/2+Math.sin(a)*rr;i?x.lineTo(px,py):x.moveTo(px,py);}x.closePath();x.stroke();}
    for(let i=0;i<9;i++){const a=rnd(PI*2),r0=rnd(.1,.3)*w,r1=r0+rnd(.08,.2)*w;x.strokeStyle='rgba(120,70,30,.22)';x.lineWidth=rnd(1.5,3);x.beginPath();x.moveTo(w/2+Math.cos(a)*r0,w/2+Math.sin(a)*r0);x.lineTo(w/2+Math.cos(a+.03)*r1,w/2+Math.sin(a+.03)*r1);x.stroke();}
  });
  const bark=canvasTex(512,128,(x,w,h)=>{x.fillStyle='#7a4f2c';x.fillRect(0,0,w,h);for(let i=0;i<150;i++){x.strokeStyle=Math.random()<.5?'rgba(50,28,12,.45)':'rgba(170,120,70,.3)';x.lineWidth=rnd(2,6);const px=rnd(w);x.beginPath();x.moveTo(px,rnd(-10,h*.4));x.bezierCurveTo(px+rnd(-8,8),h*.4,px+rnd(-8,8),h*.7,px+rnd(-6,6),h+10);x.stroke();}});
  bark.wrapS=THREE.RepeatWrapping;bark.repeat.set(3,1);
  const stump=new THREE.Mesh(new THREE.CylinderGeometry(5.7,6.05,1.02,64),[new THREE.MeshStandardMaterial({map:bark,roughness:.95}),new THREE.MeshStandardMaterial({map:top,roughness:.7}),M(0x7a4f2c)]);
  stump.position.y=-.51;stump.receiveShadow=true;stump.castShadow=true;WORLD.add(stump);
  for(let i=0;i<7;i++){const a=i/7*PI*2+rnd(.5);const r=P(GEO.sph,M(0x70482a,{roughness:.95}),Math.sin(a)*6.15,GY+.05,Math.cos(a)*6.15,rnd(.5,.9),.3,rnd(.9,1.5),WORLD);r.rotation.y=a;r.castShadow=true;}
  for(let i=0;i<10;i++){const a=rnd(PI*2);P(GEO.sphL,M(0x5aa84a,{roughness:1}),Math.sin(a)*5.75,rnd(-.5,-.12),Math.cos(a)*5.75,rnd(.25,.5),rnd(.12,.2),rnd(.25,.5),WORLD);}
  /* flowers: flat blossoms seen from above, two draw calls */
  const ft=canvasTex(128,128,(x,w)=>{x.translate(w/2,w/2);x.fillStyle='#fff';for(let i=0;i<5;i++){x.rotate(PI*2/5);x.beginPath();x.ellipse(0,-30,17,27,0,0,PI*2);x.fill();}});
  const NF=110,fl=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),new THREE.MeshStandardMaterial({map:ft,alphaTest:.5,roughness:.9,side:THREE.DoubleSide}),NF),
    fc=new THREE.InstancedMesh(new THREE.SphereGeometry(.14,10,8),M(0xffc93a,{roughness:.6}),NF),o=new THREE.Object3D(),cols=[0xffffff,0xffe26a,0xff9ec4,0xc9a4ff,0xffffff,0xffb07a];
  for(let i=0;i<NF;i++){const a=rnd(PI*2),r=rnd(8.7,24),s=rnd(.5,.95);o.position.set(Math.sin(a)*r,GY+rnd(.12,.3),Math.cos(a)*r);o.rotation.set(-PI/2+rnd(-.25,.25),0,rnd(6));o.scale.setScalar(s);o.updateMatrix();fl.setMatrixAt(i,o.matrix);fl.setColorAt(i,C(pick(cols)));
    o.rotation.set(0,0,0);o.scale.set(s,s*.6,s);o.updateMatrix();fc.setMatrixAt(i,o.matrix);}
  WORLD.add(fl,fc);
  /* bushes, stones, toadstools, trees */
  const leaf=[0x3f9a48,0x4dab4f,0x358a44];
  for(let i=0;i<11;i++){const a=i/11*PI*2+rnd(.4),r=rnd(10.5,14),g=new THREE.Group();for(let k=0;k<4;k++)P(GEO.sphL,M(leaf[k%3],{roughness:1}),rnd(-.8,.8),rnd(.3,.7),rnd(-.8,.8),rnd(.7,1.1),rnd(.6,.9),rnd(.7,1.1),g);
    if(i%2)for(let k=0;k<5;k++)P(GEO.sphL,M([0xe8283c,0x3565e0][i%4>1?1:0],{roughness:.4}),rnd(-.9,.9),rnd(.7,1.3),rnd(-.9,.9),.12,.12,.12,g);
    g.position.set(Math.sin(a)*r,GY,Math.cos(a)*r);cast(g);WORLD.add(g);}
  for(let i=0;i<9;i++){const a=rnd(PI*2),r=rnd(8.6,13);const s=P(GEO.sphL,M(0x9aa3a8,{roughness:.9,flatShading:true}),Math.sin(a)*r,GY+.05,Math.cos(a)*r,rnd(.3,.6),rnd(.2,.35),rnd(.3,.5),WORLD);s.rotation.y=rnd(3);s.castShadow=true;}
  for(let i=0;i<8;i++){const a=rnd(PI*2),r=rnd(8.4,11.5),g=new THREE.Group(),s=rnd(.5,.9);P(GEO.cyl,M(0xf6ecd6),0,.22,0,.11,.44,.11,g);P(GEO.dome,M(0xe8423c,{roughness:.4}),0,.4,0,.36,.3,.36,g);
    for(let k=0;k<5;k++){const b=k/5*PI*2;P(GEO.sph,M(0xffffff),Math.cos(b)*.2,.6,Math.sin(b)*.2,.06,.03,.06,g);}g.scale.setScalar(s);g.position.set(Math.sin(a)*r,GY,Math.cos(a)*r);cast(g);WORLD.add(g);}
  for(let i=0;i<14;i++){const a=i/14*PI*2+rnd(.3),r=rnd(18,26),g=new THREE.Group(),h=rnd(4,7);P(GEO.cyl,M(0x6b4a2b),0,h/2,0,.5,h,.5,g);
    for(let k=0;k<4;k++)P(GEO.sphL,M(leaf[k%3],{roughness:1}),rnd(-1.4,1.4),h+rnd(-.4,1.6),rnd(-1.4,1.4),rnd(2,3),rnd(1.7,2.4),rnd(2,3),g);g.position.set(Math.sin(a)*r,GY,Math.cos(a)*r);cast(g);WORLD.add(g);}
})();
/* butterflies */
const FLY=[0xffe26a,0xff9ec4,0x9ad8ff].map((c,i)=>{const g=new THREE.Group(),m=new THREE.MeshStandardMaterial({color:C(c),side:THREE.DoubleSide,roughness:.6,emissive:C(c),emissiveIntensity:.25});
  const w=[-1,1].map(s=>{const p=new THREE.Group(),q=new THREE.Mesh(new THREE.CircleGeometry(.24,10),m);q.rotation.x=-PI/2;q.position.x=.2*s;q.scale.set(1,1.3,1);p.add(q);g.add(p);return p;});
  P(GEO.sph,M(0x3a2a22),0,0,0,.04,.04,.16,g);scene.add(g);return {g,w,ph:i*2.1,r:7.5+i*1.6,sp:.22+i*.05};});
function fliesUpdate(t){for(const f of FLY){const a=t*f.sp+f.ph,r=f.r+Math.sin(t*.7+f.ph)*1.6;f.g.position.set(Math.sin(a)*r,1.2+Math.sin(t*1.3+f.ph)*.7,Math.cos(a)*r);f.g.rotation.y=a+PI/2;const fl=Math.sin(t*16+f.ph)*.9;f.w[0].rotation.z=fl;f.w[1].rotation.z=-fl;}}

/* ---------- fruit: every kind is about one unit wide and stands on y=0 ---------- */
const seedTex=canvasTex(128,128,(x,w,h)=>{const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'#ff4a55');g.addColorStop(1,'#d81e36');x.fillStyle=g;x.fillRect(0,0,w,h);x.fillStyle='#ffe58a';for(let r=0;r<7;r++)for(let c=0;c<8;c++){x.beginPath();x.ellipse(c*16+(r%2?8:0)+4,r*17+14,2.6,4,0,0,PI*2);x.fill();}});
const FGEO={straw:lathe([[0,0],[.14,.04],[.31,.26],[.42,.52],[.44,.7],[.36,.86],[.2,.94],[0,.96]],28),
  pear:lathe([[0,0],[.26,.02],[.42,.18],[.45,.38],[.36,.6],[.24,.78],[.19,.95],[.1,1.06],[0,1.08]],28)};
const greenM=M(0x3fa34d,{roughness:.7}),stemM=M(0x7a5232);
const strawM=new THREE.MeshStandardMaterial({map:seedTex,roughness:.42});
function leafOn(par,x,y,z,s,ry,rz){const l=P(GEO.sph,greenM,x,y,z,.22*s,.035*s,.11*s,par);l.rotation.set(0,ry||0,rz||0);return l;}
function makeFruit(k){
  const g=new THREE.Group(),n=new THREE.Group();g.add(n);
  if(k==='straw'){n.add(new THREE.Mesh(FGEO.straw,strawM));
    for(let i=0;i<6;i++){const a=i/6*PI*2;const l=P(GEO.sph,greenM,Math.cos(a)*.2,.95,Math.sin(a)*.2,.2,.04,.085,n);l.rotation.y=-a;l.rotation.z=-.35;}
    limb(stemM,0,.94,0,.03,1.12,0,.03,n);n.rotation.x=1.05;n.position.set(0,.34,-.42);}
  else if(k==='blue'){P(GEO.sph,M(0x3565e0,{roughness:.42}),0,0,0,.44,.42,.44,n);P(GEO.sph,M(0x6f93ff,{roughness:.6}),-.12,.14,.27,.2,.18,.14,n);
    const cr=P(new THREE.TorusGeometry(.13,.045,8,16),M(0x1d3690),0,.4,0,1,1,1,n);cr.rotation.x=PI/2;P(GEO.sph,M(0x16286e),0,.39,0,.1,.03,.1,n);n.rotation.x=.65;n.position.y=.42;}
  else if(k==='lemon'){const m=M(0xffd92e,{roughness:.5});P(GEO.sph,m,0,0,0,.54,.4,.4,n);for(const s of [-1,1])P(GEO.sph,m,.53*s,0,0,.13,.11,.11,n);leafOn(n,-.5,.2,.1,1.1,.5,.5);n.position.y=.4;}
  else if(k==='pear'){n.add(new THREE.Mesh(FGEO.pear,M(0xa8d84a,{roughness:.5})));P(GEO.sph,M(0xd9ee7a,{roughness:.6}),-.14,.42,.3,.2,.26,.14,n);limb(stemM,0,1.05,0,.07,1.27,0,.03,n);leafOn(n,.2,1.2,0,1,0,.4);n.scale.setScalar(.84);n.rotation.z=.16;}
  else if(k==='orange'){P(GEO.sph,M(0xff8f1f,{roughness:.62}),0,0,0,.47,.45,.47,n);P(GEO.sph,M(0xffb866,{roughness:.7}),-.14,.16,.3,.18,.16,.12,n);P(GEO.sph,M(0x2f7a3a),0,.44,0,.06,.03,.06,n);leafOn(n,.16,.46,0,1.05,.3,.25);n.position.y=.45;n.rotation.x=.3;}
  else{P(GEO.sph,M(0x9a3fc2,{roughness:.28}),0,0,0,.38,.46,.38,n);P(GEO.sph,M(0xc98bea,{roughness:.5}),-.11,.16,.25,.14,.18,.1,n);const s=P(new THREE.TorusGeometry(.385,.014,6,20,PI),M(0x6a2590),0,0,0,1,1.19,1,n);s.rotation.y=PI/2;
    limb(stemM,0,.44,0,.05,.66,0,.028,n);leafOn(n,.19,.6,0,.9,0,.4);n.position.y=.46;n.rotation.z=.2;}
  return cast(g);
}
/* where the fruit sits on a plate, and how large, for one to five pieces */
const LAYOUT=[null,{s:1.2,p:[[0,0]]},{s:.86,p:[[-.44,0],[.44,0]]},{s:.76,p:[[0,-.48],[-.45,.3],[.45,.3]]},{s:.68,p:[[-.4,-.4],[.4,-.4],[-.4,.4],[.4,.4]]},{s:.6,p:[[-.5,-.5],[.5,-.5],[-.5,.5],[.5,.5],[0,0]]}];

/* ---------- plates ---------- */
const plateTop=canvasTex(256,256,(x,w)=>{const g=x.createRadialGradient(w/2,w/2,0,w/2,w/2,w/2);g.addColorStop(0,'#fffaf0');g.addColorStop(.72,'#f7ecd6');g.addColorStop(.76,'#e3cfa8');g.addColorStop(.84,'#fbf3e2');g.addColorStop(1,'#e9d7b4');x.fillStyle=g;x.fillRect(0,0,w,w);});
const plateBack=canvasTex(256,256,(x,w)=>{const g=x.createRadialGradient(w/2,w/2,0,w/2,w/2,w/2);g.addColorStop(0,'#4fb866');g.addColorStop(1,'#2a8a4a');x.fillStyle=g;x.fillRect(0,0,w,w);
  x.translate(w/2,w/2);x.strokeStyle='rgba(255,255,255,.85)';x.lineWidth=7;x.beginPath();x.arc(0,0,98,0,PI*2);x.stroke();x.fillStyle='rgba(255,255,255,.9)';for(let i=0;i<8;i++){x.rotate(PI/4);x.beginPath();x.ellipse(0,-46,13,30,0,0,PI*2);x.fill();}x.fillStyle='#ffd24a';x.beginPath();x.arc(0,0,17,0,PI*2);x.fill();});
const PLATE_H=.1,plateGeo=new THREE.CylinderGeometry(1.28,1.19,PLATE_H,44),
  plateMats=[M(0xd9b98a,{roughness:.6}),new THREE.MeshStandardMaterial({map:plateTop,roughness:.45}),new THREE.MeshStandardMaterial({map:plateBack,roughness:.6})];
function makePlate(){const g=new THREE.Group(),d=new THREE.Mesh(plateGeo,plateMats);d.castShadow=true;d.receiveShadow=true;g.add(d);return {g,d,fruit:null};}
function dressPlate(pl,card){const f=new THREE.Group(),L=LAYOUT[card.c],tw=card.c===1;f.position.y=PLATE_H/2;
  for(const q of L.p){const m=makeFruit(FRUITS[card.f]);m.position.set(q[0]*1.23,0,q[1]*1.23);m.scale.setScalar(L.s*1.28);m.rotation.y=rnd(-.5,.5);f.add(m);}
  pl.g.add(f);pl.fruit=f;return f;}

/* ---------- the bell in the middle ---------- */
const BELL=(()=>{const g=new THREE.Group(),gold=M(0xffcb3a,{metalness:.3,roughness:.24,emissive:0xa86a00,emissiveIntensity:.5});
  P(GEO.cyl,M(0x8a5a34,{roughness:.6}),0,.07,0,.98,.14,.98,g);P(GEO.cyl,M(0x5c3a1e),0,.16,0,.86,.05,.86,g);
  const dome=new THREE.Group();dome.position.y=.18;g.add(dome);P(GEO.dome,gold,0,0,0,.8,.62,.8,dome);
  const rim=P(new THREE.TorusGeometry(.8,.05,8,36),gold,0,.02,0,1,1,1,dome);rim.rotation.x=PI/2;
  P(GEO.cyl,M(0xd9d2c4,{metalness:.6,roughness:.3}),0,.66,0,.07,.14,.07,dome);const knob=P(GEO.sph,M(0xe8283c,{roughness:.3}),0,.8,0,.2,.17,.2,dome);
  const hi=P(GEO.sph,new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.75}),-.3,.42,.38,.16,.07,.1,dome);hi.rotation.set(-.6,0,.5);
  const gl=glow(0xffd24a,5,0);gl.position.y=.6;g.add(gl);
  const wave=new THREE.Mesh(new THREE.RingGeometry(.86,1,48),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide}));wave.rotation.x=-PI/2;wave.position.y=.04;g.add(wave);
  cast(g);gl.castShadow=false;wave.castShadow=false;g.traverse(o=>{if(o.isMesh)o.receiveShadow=true;});wave.receiveShadow=false;scene.add(g);
  return {g,dome,knob,gl,wave,t:9,good:true,
    ring(color,good){this.t=0;this.good=good;wave.material.color.set(color);},
    update(dt){this.t+=dt;const t=this.t,k=Math.exp(-t*4.5);dome.scale.set(1+Math.sin(t*38)*.07*k,1-Math.sin(t*38)*.1*k-(t<.12?.18*(1-t/.12):0),1+Math.sin(t*38)*.07*k);dome.rotation.z=Math.sin(t*30)*.05*k;
      gl.material.opacity=this.good?k*.9:0;const w=clamp(t/.7,0,1);wave.scale.setScalar(1+w*5.5);wave.material.opacity=(1-w)*.75;}};})();

/* ---------- the four animals: they sit on the grass, look over the table edge and face +z ---------- */
const eyeM=M(0x1c1c22,{roughness:.25}),whiteM=M(0xffffff,{roughness:.5});
function eyes(head,x,y,z,r){for(const s of [-1,1]){P(GEO.sph,eyeM,x*s,y,z,r,r*1.1,r*.8,head);P(GEO.sph,whiteM,x*s+r*.3,y+r*.4,z+r*.62,r*.32,r*.32,r*.2,head);}}
function makeAnimal(i){
  const k=ANIMALS[i].k,g=new THREE.Group(),body=new THREE.Group(),head=new THREE.Group();g.add(body);body.add(head);head.position.set(0,1.02,.2);
  let main,light,paw;
  if(k==='fox'){main=M(0xf5822a);light=M(0xfff3e0);paw=M(0x4a2c1a);
    P(GEO.sph,main,0,0,0,.86,.74,.8,head);for(const s of [-1,1]){P(GEO.sph,light,.4*s,-.2,.42,.42,.32,.36,head);
      const e=P(GEO.cone,main,.5*s,.72,-.05,.3,.62,.2,head);e.rotation.z=-.28*s;const e2=P(GEO.cone,paw,.5*s,.7,.05,.17,.4,.1,head);e2.rotation.z=-.28*s;}
    P(GEO.sph,light,0,-.2,.66,.3,.24,.34,head);P(GEO.sph,eyeM,0,-.1,.98,.1,.08,.08,head);eyes(head,.31,.14,.68,.1);
    const tl=P(GEO.sph,main,.75,GY+.45,-.75,.34,.36,.72,g);tl.rotation.y=-.8;const tt=P(GEO.sph,light,1.18,GY+.5,-1.18,.25,.26,.3,g);tt.rotation.y=-.8;}
  else if(k==='frog'){main=M(0x5cc24a);light=M(0xd8f2a0);paw=main;
    P(GEO.sph,main,0,-.05,0,.95,.66,.82,head);for(const s of [-1,1]){P(GEO.sph,main,.46*s,.52,.2,.32,.32,.32,head);P(GEO.sph,whiteM,.46*s,.57,.34,.24,.24,.22,head);P(GEO.sph,eyeM,.46*s,.6,.52,.12,.13,.08,head);P(GEO.sph,whiteM,.5*s,.67,.58,.04,.04,.03,head);
      P(GEO.sph,M(0xff8fa0,{roughness:.9}),.6*s,-.12,.52,.14,.09,.06,head);}
    const mo=P(new THREE.TorusGeometry(.42,.035,8,20,PI*.8),M(0x2c7a30),0,.02,.6,1,1,1,head);mo.rotation.set(-.35,0,PI*1.1);}
  else if(k==='pig'){main=M(0xffa2be);light=M(0xffc4d6);paw=M(0xe86f97);
    P(GEO.sph,main,0,0,0,.88,.8,.8,head);const sn=P(GEO.cyl,paw,0,-.12,.8,.31,.22,.26,head);sn.rotation.x=PI/2;for(const s of [-1,1]){P(GEO.sph,M(0x9a3a5e),.11*s,-.12,.92,.05,.07,.03,head);
      const e=P(GEO.cone4,paw,.56*s,.62,.12,.26,.42,.12,head);e.rotation.set(.5,0,-.75*s);P(GEO.sph,M(0xff8fa8,{roughness:.9}),.58*s,-.16,.5,.15,.1,.06,head);}
    eyes(head,.3,.16,.7,.095);const tl=P(new THREE.TorusGeometry(.16,.05,8,16,PI*1.6),paw,0,GY+.8,-.82,1,1,1,g);tl.rotation.y=PI/2;}
  else{main=M(0x3fa0f0);light=M(0xeaf6ff);paw=M(0x2b7fd0);
    P(GEO.sph,main,0,0,0,.84,.8,.8,head);P(GEO.sph,light,0,-.2,.38,.6,.46,.46,head);const bk=P(GEO.cone,M(0xffb52e,{roughness:.4}),0,-.06,.9,.2,.42,.16,head);bk.rotation.x=PI/2;
    for(let q=0;q<3;q++){const c=P(GEO.cone,paw,(q-1)*.16,.88-Math.abs(q-1)*.06,-.1,.1,.44,.1,head);c.rotation.z=-(q-1)*.35;c.rotation.x=-.3;}
    eyes(head,.33,.14,.66,.105);P(GEO.cone4,paw,0,GY+.6,-.85,.3,.7,.1,g).rotation.x=-1.2;}
  P(GEO.sph,main,0,GY+.82,0,.82,.9,.76,body);P(GEO.sph,light,0,GY+.86,.3,.58,.66,.56,body);
  /* arms reach to the table edge */
  const arms=[-1,1].map(s=>{const a=new THREE.Mesh(GEO.cyl,main);body.add(a);const h=P(GEO.sph,paw,0,0,0,.2,.15,.24,body);return {a,h,s};});
  cast(g);
  const A={g,body,head,arms,i,t:rnd(9),mood:'',mt:9,turn:false,
    set(m){A.mood=m;A.mt=0;},
    update(dt,T){A.t+=dt;A.mt+=dt;const t=A.t;let y=Math.sin(t*2.1)*.03,hx=-.3+Math.sin(t*1.3)*.03,hz=Math.sin(t*.9)*.05,hy=0,up=0,lean=0;
      if(A.turn){y+=Math.abs(Math.sin(T*4.2))*.14;hz+=Math.sin(T*4.2)*.07;}
      if(A.mood==='cheer'&&A.mt<1.5){const q=A.mt/1.5;y+=Math.abs(Math.sin(q*PI*3))*.7*(1-q*.4);up=Math.sin(q*PI);hx-=.2*up;}
      else if(A.mood==='sad'&&A.mt<1.7){const q=A.mt/1.7,e=Math.sin(q*PI);hx+=.42*e;hy=Math.sin(A.mt*13)*.3*e;y-=.1*e;}
      else if(A.mood==='ring'&&A.mt<.4){lean=Math.sin(A.mt/.4*PI);}
      body.position.y=y;body.position.z=lean*.5;body.rotation.x=lean*.22;head.rotation.set(hx,hy,hz);
      for(const m of arms){const px=.5*m.s*(1+up*.6),py=.14+up*1.9+(A.turn?Math.abs(Math.sin(T*4.2+m.s))*.12:0),pz=1.5-up*.7;setLimb(m.a,.5*m.s,GY+1.25,.3,px,py,pz,.15);m.h.position.set(px,py,pz+.08);}
    }};
  return A;
}
/* the toadstool every player rings with */
function makeShroom(col){const g=new THREE.Group(),cap=new THREE.Group();P(GEO.cyl,M(0xf6ecd6,{roughness:.7}),0,.14,0,.3,.28,.3,g);P(GEO.cyl,M(0xe6d6b4),0,.03,0,.42,.06,.42,g);
  cap.position.y=.24;g.add(cap);const cm=new THREE.MeshStandardMaterial({color:C(col),roughness:.3,emissive:C(col),emissiveIntensity:.12});P(GEO.dome,cm,0,0,0,.78,.56,.78,cap);P(GEO.cyl,M(0xf6ecd6),0,-.01,0,.76,.04,.76,cap);
  for(let k=0;k<7;k++){const a=k/7*PI*2+.3,r=k===0?0:.46,x=Math.cos(a)*r,z=Math.sin(a)*r,y=.56*Math.sqrt(Math.max(0,1-(r/.78)*(r/.78)));const d=P(GEO.sph,whiteM,x,y,z,k?.1:.14,.035,k?.1:.14,cap);d.lookAt(x*3,y*3+2.2,z*3);d.rotation.x+=PI/2;}
  cast(g);return {g,cap,cm,t:9,press(){this.t=0;},update(dt,dim){this.t+=dt;const k=this.t<.28?Math.sin(this.t/.28*PI):0;cap.position.y=.24-k*.14;cap.scale.set(1+k*.1,1-k*.3,1+k*.1);cm.emissiveIntensity=dim?0:.12+k*.6;cm.opacity=1;}};}
/* a flat ring on the table in a player's colour (their stack stands on it) */
const markGeo=new THREE.RingGeometry(1.32,1.52,48),spotGeo=new THREE.PlaneGeometry(2.9,2.9);
function makeMark(col){const m=new THREE.Mesh(markGeo,new THREE.MeshBasicMaterial({color:new THREE.Color(col),transparent:true,opacity:.5,depthWrite:false}));m.rotation.x=-PI/2;m.position.y=.012;m.renderOrder=1;return m;}
const spotTex=canvasTex(128,128,(x,w)=>{const g=x.createRadialGradient(w/2,w/2,w*.3,w/2,w/2,w/2);g.addColorStop(0,'rgba(255,255,255,.34)');g.addColorStop(.8,'rgba(255,255,255,.2)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,w,w);});
const spotM=new THREE.MeshBasicMaterial({map:spotTex,transparent:true,depthWrite:false});
function makeSpot(){const m=new THREE.Mesh(spotGeo,spotM);m.rotation.x=-PI/2;m.position.y=.01;m.renderOrder=1;return m;}

/* ---------- camera: looks down on the table; the distance is found so that everything fits the screen ---------- */
let W=1,H=1;
const CAM={e:60*DEG,d:30,yaw:0,ty:0,te:60*DEG,td:30,tyaw:0,tty:0,gameE:60*DEG,gameD:30,snap:true};
function placeCam(e,yaw,d,ty){cam.position.set(Math.sin(yaw)*Math.cos(e)*d,Math.sin(e)*d+ty,Math.cos(yaw)*Math.cos(e)*d);cam.lookAt(0,ty,0);}
function fitCam(e){const pts=[];for(let i=0;i<20;i++){const a=i/20*PI*2;pts.push([Math.sin(a)*8.05,GY,Math.cos(a)*8.05],[Math.sin(a)*8.05,1.2,Math.cos(a)*8.05],[Math.sin(a)*7.55,1.9,Math.cos(a)*7.55]);   /* tall things near the edge reach further out on the screen than the grass below them */}
  const ok=d=>{placeCam(e,0,d,0);cam.updateMatrixWorld();for(const p of pts){_v.set(p[0],p[1],p[2]).project(cam);if(Math.abs(_v.x)>.99||_v.y>.93||_v.y<-.985)return false;}return true;};
  let lo=8,hi=140;for(let i=0;i<22;i++){const m=(lo+hi)/2;if(ok(m))hi=m;else lo=m;}return hi;}
function camUpdate(dt){const k=CAM.snap?1:Math.min(1,dt*2.6);CAM.snap=false;CAM.e=lerp(CAM.e,CAM.te,k);CAM.d=lerp(CAM.d,CAM.td,k);CAM.yaw=lerp(CAM.yaw,CAM.tyaw,k);CAM.ty=lerp(CAM.ty,CAM.tty,k);placeCam(CAM.e,CAM.yaw,CAM.d,CAM.ty);cam.updateMatrixWorld();}
function toScreen(x,y,z){_v.set(x,y,z).project(cam);return {x:(_v.x*.5+.5)*W,y:(-_v.y*.5+.5)*H};}
/* frames that take too long lower the resolution, then the shadows */
const QUAL={lv:0,dpr:2,acc:0,n:0,feed(dt){this.acc+=dt;if(++this.n<90)return;const avg=this.acc/this.n;this.acc=this.n=0;if(avg>.028&&this.lv<3){this.lv++;this.apply();try{localStorage.setItem('berryQ',this.lv);}catch(e){}}},
  apply(){this.dpr=[2,1.5,1.15,1][this.lv];renderer.shadowMap.enabled=sun.castShadow=this.lv<3;sun.shadow.mapSize.set(this.lv?1024:2048,this.lv?1024:2048);if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null;}resize();}};
function resize(){W=window.innerWidth;H=window.innerHeight;renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,QUAL.dpr));renderer.setSize(W,H,false);cam.aspect=W/H;cam.updateProjectionMatrix();
  SPK.mat.uniforms.k.value=PUF.mat.uniforms.k.value=H*renderer.getPixelRatio()*.9;if(typeof onResize==='function')onResize();}
