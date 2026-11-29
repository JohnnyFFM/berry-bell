/* ---------- the rules, free of graphics so they can be tested with node (test-rules.js) ----------
   A plate is {f: fruit index, c: how many}. Two ways to play:
   twin - ring when two open plates show the same fruit (one fruit per plate)
   five - ring when exactly five of one fruit lie open, counted over all open plates */
const RULES={
  PER:[8,12,14],                       // plates per player for the three game lengths
  kinds(mode,n){return mode==='five'?4:(n<=2?5:6);},
  deck(mode,n,per,rand){
    rand=rand||Math.random;const total=n*per,k=RULES.kinds(mode,n);let d=[];
    if(mode==='five'){const counts=[1,1,1,1,1,2,2,2,3,3,3,4,4,5];for(let f=0;f<k;f++)for(const c of counts)d.push({f,c});}
    else for(let i=0;i<total;i++)d.push({f:i%k,c:1});
    for(let i=d.length-1;i>0;i--){const j=rand()*(i+1)|0,t=d[i];d[i]=d[j];d[j]=t;}
    return d.slice(0,total);
  },
  /* tops: the open plate of every player (null for none). Returns the fruit that is worth ringing for, or -1. */
  match(mode,tops){
    const sum=[0,0,0,0,0,0],seen=[0,0,0,0,0,0];
    for(const t of tops)if(t){sum[t.f]+=t.c;seen[t.f]++;}
    for(let f=0;f<6;f++)if(mode==='five'?sum[f]===5:seen[f]>=2)return f;
    return -1;
  }
};
if(typeof module!=='undefined')module.exports=RULES;
