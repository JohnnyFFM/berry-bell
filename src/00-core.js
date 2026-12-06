'use strict';
const VERSION='0.2.0',BUILT='2026-12-06 13:18 UTC';
const $=id=>document.getElementById(id);
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,ss=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x);};
const rnd=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a),pick=a=>a[Math.random()*a.length|0];
const back=t=>{t=clamp(t,0,1);const c=1.70158;return 1+(c+1)*Math.pow(t-1,3)+c*Math.pow(t-1,2);};
const easeOut=t=>1-Math.pow(1-clamp(t,0,1),3),easeIO=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
const ANDROID=/Android/i.test(navigator.userAgent);

/* ---------- saved state ----------
   seats: one entry per animal, 0 not playing, 1 computer, 2 child. len 0..2 game length. skill 0..1 how quick the computer rings (0 slowest); the game moves it by itself, up when the children win and down when they lose.
   side: two children sit next to each other (true) or across the table (false). hint: matching fruit wiggles after a while. */
const SAVE=(()=>{let s={};try{s=JSON.parse(localStorage.getItem('berryBell1')||'{}')||{};}catch(e){}
  const v=Object.assign({seats:[2,1,0,0],len:1,side:true,hint:true,sound:true,music:true,voice:true,lang:'',told:0},s);
  if(typeof v.skill!=='number'||!(v.skill>=0&&v.skill<=1))v.skill=[.31,.66,1][v.cpu|0]||.31;   /* versions before 0.2 had three fixed speeds; the one chosen there is where the game starts from */
  delete v.cpu;return v;})();
const persist=()=>{try{localStorage.setItem('berryBell1',JSON.stringify(SAVE));}catch(e){}};
const LANG=(()=>{const q=(location.search.match(/[?&]lang=([a-z]{2})/)||[])[1];
  for(const l of [q,SAVE.lang].concat(navigator.languages||[navigator.language||'en'])){const c=String(l||'').slice(0,2).toLowerCase();if(c==='en'||c==='de')return c;}return 'en';})();

const ANIMALS=[{k:'fox',e:'🦊',c:'#ff8a2e',d:'#c95f10'},{k:'frog',e:'🐸',c:'#4fbf4a',d:'#2f8f33'},{k:'pig',e:'🐷',c:'#ff7fb0',d:'#d9558a'},{k:'bird',e:'🐦',c:'#3d9cf0',d:'#2372c4'}];
const FRUITS=['straw','blue','lemon','pear','orange','plum'];

/* ---------- texts ---------- */
const TXT={
en:{play:'Play',settings:'Settings',sub:'The speedy fruit and bell game',back:'Back',again:'Play again',menu:'Menu',go:"Let's go!",
  who:'Who is playing?',need2:'Tap an animal, please',modes:['Two the same','Exactly five'],
  paused:'Pause',resume:'Keep playing',quit:'Stop game',sound:'Sound',music:'Music',voice:'Voice',lang:'Language',on:'On',off:'Off',
  len:'Game length',lens:['Short','Medium','Long'],seat:'Two children sit',seats:['Side by side','Face to face'],hint:'Show a hint',
  names:['Fox','Frog','Piggy','Birdie'],wins:'wins!',tie:'A draw!',right:['Right!','Super!','Great!'],wrong:['Oops!','Too early!'],
  plates:'plates',presentsBy:'presents',tap:'Tap to start',hold:'Parents: press and hold for 3 seconds'},
de:{play:'Spielen',settings:'Einstellungen',sub:'Das flinke Früchte-Glockenspiel',back:'Zurück',again:'Nochmal',menu:'Menü',go:'Los geht’s!',
  who:'Wer spielt mit?',need2:'Bitte ein Tier antippen',modes:['Zwei gleiche','Genau fünf'],
  paused:'Pause',resume:'Weiterspielen',quit:'Spiel beenden',sound:'Töne',music:'Musik',voice:'Stimme',lang:'Sprache',on:'An',off:'Aus',
  len:'Spiellänge',lens:['Kurz','Mittel','Lang'],seat:'Zwei Kinder sitzen',seats:['Nebeneinander','Gegenüber'],hint:'Hilfe zeigen',
  names:['Fuchs','Frosch','Schweinchen','Vogel'],wins:'gewinnt!',tie:'Unentschieden!',right:['Richtig!','Super!','Klasse!'],wrong:['Ups!','Zu früh!'],
  plates:'Teller',presentsBy:'präsentiert',tap:'Tippen zum Starten',hold:'Eltern: 3 Sekunden gedrückt halten'}};
const T=TXT[LANG];
/* every spoken line: id -> [text, speaker]. voice-lines.js reads this block (it must stay plain JSON). */
/*VOICE-START*/
const VL={
"en":{
"t0":["Berry Bell! The speedy fruit and bell game.","nar"],
"s0":["Who is playing? Tap the animals.","nar"],
"r_twin":["Take turns and flip your plates. Can you see the same fruit twice? Then quickly smack your mushroom!","nar"],
"r_five":["Take turns and flip your plates. Are there exactly five of one fruit on the table? Then quickly smack your mushroom!","nar"],
"u0":["Fox, it is your turn! Tap your stack.","nar"],
"u1":["Frog, it is your turn! Tap your stack.","nar"],
"u2":["Piggy, it is your turn! Tap your stack.","nar"],
"u3":["Birdie, it is your turn! Tap your stack.","nar"],
"y0":["Right! The fox gets all the plates.","nar"],
"y1":["Right! The frog gets all the plates.","nar"],
"y2":["Right! The piggy gets all the plates.","nar"],
"y3":["Right! The birdie gets all the plates.","nar"],
"g0":["Super!","nar"],
"g1":["Well spotted!","nar"],
"g2":["Great ringing!","nar"],
"x0":["Oops, that was too early!","nar"],
"x1":["Not yet! Look closely.","nar"],
"h_twin":["Look closely. Two of them are the same!","nar"],
"h_five":["Look closely. There are exactly five!","nar"],
"e0":["All the plates are flipped.","nar"],
"w0":["The fox wins! Congratulations!","nar"],
"w1":["The frog wins! Congratulations!","nar"],
"w2":["The piggy wins! Congratulations!","nar"],
"w3":["The birdie wins! Congratulations!","nar"],
"wt":["It is a draw! You were all brilliant.","nar"]
},
"de":{
"t0":["Berry Bell! Das flinke Früchte-Glockenspiel.","nar"],
"s0":["Wer spielt mit? Tippt auf die Tiere.","nar"],
"r_twin":["Deckt der Reihe nach eure Teller auf. Seht ihr zweimal die gleiche Frucht? Dann haut schnell auf euren Pilz!","nar"],
"r_five":["Deckt der Reihe nach eure Teller auf. Liegen von einer Frucht genau fünf auf dem Tisch? Dann haut schnell auf euren Pilz!","nar"],
"u0":["Fuchs, du bist dran! Tippe auf deinen Stapel.","nar"],
"u1":["Frosch, du bist dran! Tippe auf deinen Stapel.","nar"],
"u2":["Schweinchen, du bist dran! Tippe auf deinen Stapel.","nar"],
"u3":["Vogel, du bist dran! Tippe auf deinen Stapel.","nar"],
"y0":["Richtig! Der Fuchs bekommt alle Teller.","nar"],
"y1":["Richtig! Der Frosch bekommt alle Teller.","nar"],
"y2":["Richtig! Das Schweinchen bekommt alle Teller.","nar"],
"y3":["Richtig! Der Vogel bekommt alle Teller.","nar"],
"g0":["Super!","nar"],
"g1":["Gut aufgepasst!","nar"],
"g2":["Klasse geklingelt!","nar"],
"x0":["Ups, das war zu früh!","nar"],
"x1":["Noch nicht! Schau genau hin.","nar"],
"h_twin":["Schaut genau hin. Da sind zwei gleiche!","nar"],
"h_five":["Schaut genau hin. Da liegen genau fünf!","nar"],
"e0":["Alle Teller sind aufgedeckt.","nar"],
"w0":["Der Fuchs hat gewonnen! Herzlichen Glückwunsch!","nar"],
"w1":["Der Frosch hat gewonnen! Herzlichen Glückwunsch!","nar"],
"w2":["Das Schweinchen hat gewonnen! Herzlichen Glückwunsch!","nar"],
"w3":["Der Vogel hat gewonnen! Herzlichen Glückwunsch!","nar"],
"wt":["Unentschieden! Ihr wart alle spitze.","nar"]
}};
/*VOICE-END*/
const VT=VL[LANG];
