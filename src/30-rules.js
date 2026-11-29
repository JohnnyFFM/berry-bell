/* ---------- the rules, free of graphics so they can be tested with node (test-rules.js) ----------
   A plate is {f: fruit index, c: how many}. Two ways to play:
   twin - ring when two open plates show the same fruit (one fruit per plate)
   five - ring when exactly five of one fruit lie open, counted over all open plates */
const RULES={
  PER:[8,12,14],                       // plates per player for the three game lengths
  LUCK:0,                              // how often a plate is chosen on purpose so that it brings a chance to ring (0 = pure chance, .3 = about every third plate)
  COUNTS:[1,1,1,1,1,2,2,2,3,3,3,4,4,5],
  kinds(mode,n){return mode==='five'?4:(n<=2?5:6);},
  /* The plate a player turns over. The stacks lie face down, so the plate is made up at that moment: mostly by chance,
     but now and then on purpose one that fits the open plates of the others, so that no game goes by without something to ring for.
     tops: the open plate of every player (null for none), who: the player who turns one over (their old plate gets covered). */
  next(mode,n,tops,who,rand){
    rand=rand||Math.random;const k=RULES.kinds(mode,n),others=tops.filter((t,i)=>t&&i!==who);
    if(others.length&&rand()<RULES.LUCK){let opts=[];
      if(mode==='five'){const sum=[0,0,0,0,0,0];for(const t of others)sum[t.f]+=t.c;
        for(let f=0;f<k;f++)if(sum[f]>0&&sum[f]<5)opts.push({f,c:5-sum[f]});}        // adds up to five with what lies there
      else opts=others.map(t=>({f:t.f,c:1}));
      if(opts.length)return opts[rand()*opts.length|0];}
    return {f:rand()*k|0,c:mode==='five'?RULES.COUNTS[rand()*RULES.COUNTS.length|0]:1};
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
