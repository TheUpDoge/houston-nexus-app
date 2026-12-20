const assert = require("node:assert/strict");
const battle = require("../nexus-battle.js");
let tested = 0;
for (const cls of ["ronin","ghostjacker","fixer","shaman"]) {
  for (const node of Object.keys(battle.FIGHTS)) {
    for(let seed=1;seed<=24;seed++){
      const S={cls,vit:16,maxvit:16,rep:2,tec:3,ability:2,flags:{},inv:[]};
      const fight=battle.start({S,node,seed,guests:[],gear:{}});
      const u=battle.unit(fight,"you"), f=battle.living(fight,"foe")[0];
      if(cls==="ronin"){
        assert.ok(battle.ability(fight));
        assert.equal(battle.ability(fight),null);
        assert.equal(fight.ability,1);
      }
      if(seed%2===0) f.st.mark=1;
      if(seed%3===0) f.st.open=1;
      if(seed%5===0) u.st.clean=1;
      const [lo,hi]=battle.forecast(u,f,battle.SK.strike);
      const hit=battle.act(fight,u.id,"strike",f.id).find(e=>e.t==="hit");
      assert.ok(hit.n>=lo&&hit.n<=hi);
      tested++;
    }
  }
}
assert.ok(tested>0);
console.log(tested,"strike forecasts passed");
