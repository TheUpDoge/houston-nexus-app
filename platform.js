/* Platform Zero • two superimposed survey maps. World coordinates stay fixed on shift. */
window.Platform = (() => {
  "use strict";
  const grids=[
    ["#########","#A..#C..#","###.#.#.#","#...#.#.#","#.###.#.#","#L.H..#.#","#.#####.#","#...S...#","#########"],
    ["#########","#...#..V#","#.#.###.#","#.#...#.#","#.###.#.#","#..R#...#","###.#.###","#B..#...#","#########"]
  ];
  const directions=[[0,-1],[1,0],[0,1],[-1,0]], names=["North","East","South","West"];
  const cell=(p,x,y)=>grids[p][y]?.[x]||"#";
  const tile=d=>cell(d.p,d.x,d.y);
  const fresh=()=>({x:4,y:7,p:0,dir:3,seen:[{},{}],turns:0,
    note:"Find A in the flood and B in the echo. Then open V. Pulse points the way."});
  const here=()=>S.metro;
  const mark=d=>{
    const seen=d.seen[d.p];
    seen[d.y*9+d.x]=2;
    for(const [dx,dy] of directions){
      for(let i=1;i<=8;i++){
        const x=d.x+dx*i,y=d.y+dy*i;
        seen[y*9+x] ||= 1;
        if(cell(d.p,x,y)==="#")break;
      }
    }
  };
  const completed=(d,t)=>({L:d.duet,R:d.duet,A:d.A,B:d.B,H:d.H,C:d.C})[t];
  const symbols={L:"West plate",R:"East plate",A:"Relay A",B:"Relay B",V:"Dispatch vault",H:"Inspector",C:"First aid",S:"Street ladder"};
  // Breadth-first over both maps. The pulse gives only the next turn, even at a seam.
  function pulse(d){
    const queue=[[d.p,d.x,d.y,[]]], seen=new Set();
    for(const [p,x,y,path] of queue){
      const key=p*81+y*9+x;
      if(seen.has(key)||cell(p,x,y)==="#")continue;
      seen.add(key);
      const t=cell(p,x,y);
      if((t==="A"&&!d.A)||(t==="B"&&!d.B)||(t==="V"&&d.A&&d.B))
        return {t,path};
      directions.forEach(([a,b],i)=>queue.push([p,x+a,y+b,path.concat(i)]));
      queue.push([1-p,x,y,path.concat(4)]);
    }
  }
  function enter(s,from){
    s.metro ||= fresh();
    s.metro.back=from;
    mark(s.metro);
  }
  for(const from of ["deaddrop","wards","safehouse"]){
    N[from].c.push({t:"Descend to Platform Zero.",tf:s=>s.metro?"Return to Platform Zero.":"Descend to Platform Zero.",
      hint:"First-person dungeon · optional",cls:"go",to:"metro",hideFlag:"metroDone",fx:s=>enter(s,from)});
  }
  N.deaddrop.c.unshift(N.deaddrop.c.pop());
  N.metro={t:"Platform Zero",score:["neon_rain","drip"],x:"",fx:s=>{if(!s.metro)enter(s,"wards");},c:[]};
  NexusBattle.FOES.inspector={name:"Fare Inspector",hp:8,weak:"volt",wired:1,seams:2,fig:"inspector",
    moves:[{id:"ticket",name:"Punch ticket",k:"hit",dmg:[2,4],type:"steel",w:5},
      {id:"validate",name:"Read fare",k:"mark",w:2,cd:2}]};
  NexusBattle.FIGHTS.metro_guard={name:"Fare Inspector",line:"The last fare on record was paid forty years ago.",foes:["inspector"],slots:1,fiber:1,built:.7,ch:"ch1"};
  N.metro_guard={t:"Fare Inspector",x:"A brass tag swings from the machine’s throat. If found, return to Lost Property.",
    combat:{reward:{crd:60},win:"metro",lose:"metro",flee:"metro",fx(s,r){
      const d=s.metro;
      if(r.how==="win"){d.H=true;d.note="The inspector drops a brass pass. +60 CRD. The pass fits the vault.";}
      else{if(r.how==="down")payForIt(0);d.note="The inspector returns to its post. You can walk past.";}
    }}};
  const finish=(key,fn)=>s=>{s.flags.metroDone=key;fn(s);};
  N.metro_vault={t:"Last Train In",plate:"under",x:`The dispatch console still has a lunch bag hanging from it. Inside, an orange has dried to the weight of a ping-pong ball.

A loop plays on the speaker. "Car six, hold the doors. I can see them running."

The voice in your case goes quiet. Then she plays the next three seconds, the part the station lost. A hundred wet shoes clatter over the threshold.

The battery can print one track plan or wake the pumps. A brass staff pass would let you draw power from the third rail.`,
    c:[
      {t:"Bridge the rail. Keep the plan and start the pumps.",when:s=>s.metro.H,hint:"Brass pass · both rewards",to:"metro_out",fx:finish("both",s=>{s.vit=s.maxvit;s.rep++;s.ability++;s.flags.metroPlan=true;})},
      {t:"Print the maintenance routes.",hint:"+1 charge · storm shortcut",to:"metro_out",fx:finish("plan",s=>{s.flags.metroPlan=true;s.ability++;})},
      {t:"Wake the pumps under the Wards.",hint:"+1 REP · restore VIT",to:"metro_out",fx:finish("pumps",s=>{s.rep++;s.vit=s.maxvit;})},
      {t:"Go back for the inspector’s pass.",when:s=>!s.metro.H,to:"metro"}]};
  N.metro_out={t:"Above the Waterline",plate:"interchange",x:s=>{

    return (s.flags.metroPlan?"The printer coughs up a blue strip of paper. Someone has drawn a little boat beside the emergency cutoff. You fold it into your jacket. One charge restored.\n\n":"")+
      (s.flags.metroDone!=="plan"?"A bathtub ring appears around every building on the block. From a basement window a man waves his dry socks like flags. Full VIT. Reputation up one.\n\n":"")+
      "On the way out, you hear the doors close behind the last pair of shoes.";
  },c:["deaddrop","wards","safehouse"].map(to=>({t:"Climb back to "+N[to].t+".",to,when:s=>s.metro.back===to}))};
  N.ch4_e_substation.c.unshift({t:"Follow the blue plan to the dry cutoff. Throw the switch.",hint:"Platform Zero · no dive",showFlag:"metroPlan",to:"ch4_e_clinic",fx:s=>{s.flags.junction_saved=true;toast("The little boat marks the right panel. Power holds.");}});
  const texture=new Image();
  texture.src=typeof bundled==="function"?bundled("bulkhead.webp"):"bulkhead.webp";
  function draw(view,d){
    const ctx=view.getContext("2d"), W=320,H=166,mid=83;
    ctx.imageSmoothingEnabled=false;
    const [fx,fy]=directions[d.dir], tint=d.p?"#ff62b3":"#56f3ff";
    const sky=ctx.createLinearGradient(0,0,0,H);
    sky.addColorStop(0,"#11202e");sky.addColorStop(.5,"#01030b");sky.addColorStop(1,d.p?"#461539":"#06425a");
    ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
    const depth=[];
    // Grid DDA with perpendicular distance, perspective-correct wall samples and wet reflections.
    for(let i=0;i<W;i++){
      const u=(i-160)/144,rx=fx-fy*u,ry=fy+fx*u;
      const dx=Math.abs(1/rx),dy=Math.abs(1/ry);
      let ax=dx/2,ay=dy/2,x=d.x,y=d.y,z,side;
      do{
        side=ax>ay;
        if(side){y+=Math.sign(ry);z=ay;ay+=dy;}
        else{x+=Math.sign(rx);z=ax;ax+=dx;}
      }while(cell(d.p,x,y)!=="#");
      depth[i]=z;
      const h=Math.round(126/z),top=mid-(h>>1),base=top+h;
      const sample=.5+z*(side?rx:ry), f=sample-Math.floor(sample);
      ctx.fillStyle=side?"#223d50":"#33516e";ctx.fillRect(i,top,1,h);
      if(texture.naturalWidth)ctx.drawImage(texture,Math.floor(f*texture.naturalWidth),0,1,texture.naturalHeight,i,top,1,h);
      ctx.fillStyle=d.p?"#bc155b55":"#0065a329";ctx.fillRect(i,top,1,h);
      ctx.fillStyle="rgba(1,4,16,"+Math.min(.93,.06+z*.128+(side?.1:0))+")";ctx.fillRect(i,top,1,h);
      if(f<.012||f>.988){ctx.fillStyle="#041020";ctx.fillRect(i,top,1,h);}
      ctx.fillStyle=tint;ctx.globalAlpha=Math.min(1,1.8/z);
      if(f>.12&&f<.88){ctx.fillRect(i,top+h*.12,1,Math.max(1,h*.017));ctx.fillRect(i,base-h*.1,1,1);}
      if(f>.42&&f<.58)ctx.fillRect(i,base-h*.16,1,Math.max(1,h*.03));
      ctx.globalAlpha=1;
    }
    // Reflect the tunnel across the waterline, breaking the image into offset ripples.
    ctx.save();
    for(let y=mid+1;y<H;y++){
      const dist=63/(y-mid),offset=Math.round((y-mid)*.055*(Math.sin(y*33)+Math.sin(y*5.3)));
      ctx.globalAlpha=.46+.17*Math.cos(y*5);
      let start=-1;
      for(let x=0;x<=W;x++){
        if(x<W&&depth[x]>=dist){
          if(start<0)start=x;
        }else if(start>=0){
          ctx.drawImage(view,start+offset,H-y,x-start,1,start,y,x-start,1);
          start=-1;
        }
      }
    }
    ctx.restore();
    for(let j=0;j<165;j++){
      const x=j*71%320,y=mid+1+j*47%82;
      if(depth[x]<63/(y-mid))continue;
      ctx.fillStyle=d.p?"#ff9ac54a":"#72eff551";ctx.fillRect(x,y,1+j%7,1);
    }
    for(let k=1;k<=7;k++){
      if(k>depth[160])break;
      const width=122/k,y=mid-55/k;
      ctx.fillStyle="#000818";ctx.fillRect(160-width/2,y,width,4/k+1);
      ctx.fillStyle=tint;ctx.fillRect(160-width*.27,y,width*.54,Math.max(1,3/k));
    }
    // Floating waymarks disappear behind walls.
    for(let k=7;k>=1;k--){
      const t=cell(d.p,d.x+k*fx,d.y+k*fy);
      if(!symbols[t]||completed(d,t)||depth[160]<k)continue;
      const size=Math.round(39/k);
      ctx.fillStyle="#031120";ctx.strokeStyle=t==="H"?"#ff6969":"#ffce75";
      ctx.fillRect(160-size/2,mid-size/2,size,size);ctx.strokeRect(160-size/2,mid-size/2,size,size);
      ctx.font="bold "+Math.round(size*.73)+"px monospace";ctx.textAlign="center";ctx.fillStyle=ctx.strokeStyle;
      ctx.fillText(t,160,mid+size*.25);
    }
  }
  function mount(box){
    const d=here();
    box.innerHTML=`<section id="platform">
      <div class="p-head"><b></b><span></span><strong></strong></div>
      <canvas width="320" height="166" aria-label="First-person tunnel view"></canvas>
      <div class="p-lower"><div class="survey" aria-label="Survey map, north up"></div>
      <div><b id="pSpot"></b><p role="status"></p></div></div>
      <div class="p-action"><button data-act="use"></button><small></small></div>
      <div class="p-pad">
        <button data-act="left">↶ Left</button><button data-act="step">↑ Step</button><button data-act="right">Right ↷</button>
        <button data-act="pulse">Pulse</button><button data-act="back">↓ Back</button><button data-act="shift">Shift</button>
      </div>
      <div class="p-foot"><button data-act="help">Field guide</button><button data-act="exit">Surface ↗</button></div>
    </section>`;
    const el=$("platform"),get=k=>el.querySelector(k),view=get("canvas");
    function paint(){
      const t=tile(d);
      el.classList.toggle("echo",!!d.p);
      get(".p-head b").textContent=d.p?"02 ECHO":"01 FLOOD";
      get(".p-head span").textContent=names[d.dir]+" · "+d.x+","+d.y;
      get(".p-head strong").textContent=(d.A?"◆":"◇")+" A  "+(d.B?"◆":"◇")+" B";
      draw(view,d);
      get(".survey").innerHTML=Array.from({length:81},(_,i)=>{
        const x=i%9,y=Math.floor(i/9),s=cell(d.p,x,y),v=d.seen[d.p][i],you=x===d.x&&y===d.y;
        const type=you?"you":!v?"":s==="#"?"wall":v===2?"walk":"open";
        return '<i class="'+type+'">'+(you?"↑→↓←"[d.dir]:v&&symbols[s]&&!completed(d,s)?s:"")+'</i>';
      }).join("");
      const paths=names.filter((_,j)=>cell(d.p,d.x+directions[j][0],d.y+directions[j][1])!=="#");
      $("pSpot").textContent=(symbols[t]||"Track "+String(d.turns).padStart(2,"0"))+" · "+paths.join(" / ");
      get("p").textContent=d.note;
      const use=get('[data-act="use"]');
      const action={A:"Restore relay A",B:"Restore relay B",H:"Fight inspector · brass pass",C:"Open first aid · +5 VIT",V:d.A&&d.B?"Open dispatch vault":"Vault locked · find A and B"}[t];
      use.hidden=!action||!!completed(d,t);
      use.textContent=action||"";
      get(".p-action small").textContent=use.hidden?
        (d.A&&d.B?"V  ·  Vault online in the northeast echo":"A  ·  Flood     /     B  ·  Echo"):"";
      use.disabled=t==="V"&&!(d.A&&d.B);
      get('[data-act="shift"]').disabled=cell(1-d.p,d.x,d.y)==="#";
      view.setAttribute("aria-label",names[d.dir]+" facing. "+$("pSpot").textContent);
    }
    function act(k){
      if(DeadAir.busy||S.node!=="metro"||!el.isConnected||NXUI.isOpen())return;
      AU.init();
      if(!["step","back","shift","pulse"].includes(k))AU.click();
      const t=tile(d);
      if(k==="help"){
        const w=NXUI.sheet("runlog",`<h3>Platform Zero</h3><p>The map stays north up. The arrow is you. Pale squares show where you’ve walked. Turn, then step. Back walks in reverse.</p>
        <p>Shift between the flooded station and its memory anywhere both have floor. A dim Shift means a wall occupies this spot on the other side.</p>
        <p>Restore A in the flood and B in the echo. Open V in the northeast echo. Pulse gives the next move. Shift on L or R to leave your echo standing there. Reach the other plate without shifting again to open a locker.</p><p>In the flood, H guards a pass and C holds first aid. Both are optional.</p>
        <p>Surface at any time. You’ll keep your position. Keyboard controls use arrows or WASD, Q to shift, E to interact and P to pulse.</p><button class="main">Return</button>`);
        w.querySelector("button").onclick=()=>NXUI.close();return;
      }
      if(k==="exit")return doChoice({t:"Surface from Platform Zero.",to:d.back});
      if(k==="use"){
        if(completed(d,t))return;
        if(t==="V"&&d.A&&d.B)return doChoice({t:"Open the dispatch vault.",to:"metro_vault"});
        if(t==="H")return doChoice({t:"Fight the fare inspector.",to:"metro_guard"});
        if(t==="C"){d.C=true;S.vit=Math.min(S.maxvit,S.vit+5);hud();d.note="The bandage smells of wintergreen. The tin is empty.";}
        if(t==="A"||t==="B"){
          d[t]=true;AU.good();
          d.note=(t==="A"?"A voice says, “Hold the doors.”":"Someone runs for the train.")+(d.A&&d.B?" Vault online. Follow Pulse to V.":" Find the other relay.");
        }
      }
      if(k==="pulse"){
        const {t:goal,path}=pulse(d);
        if(path.length<=3)SFX.metroNear();else SFX.metroPing();
        const i=path[0],turn=(i-d.dir+4)%4;
        d.note=symbols[goal]+" · "+(!path.length?"Here. Use the gold button.":(i===4?"Shift now":["Step forward","Turn right","Step back","Turn left"][turn])+" · "+path.length+" moves away.");
      }
      if(k==="shift"){
        if(cell(1-d.p,d.x,d.y)==="#")d.note="Solid steel in the other station. Try a different tile.";
        else{SFX.metroShift();d.weight=t==="L"||t==="R"?t:null;d.p=1-d.p;d.turns++;d.note=d.p?"Before the flood. Your boots still drip.":"The water remembers your weight.";}
      }
      if(k==="left"||k==="right")d.dir=(d.dir+(k==="left"?3:1))%4;
      if(k==="step"||k==="back"){
        const [dx,dy]=directions[(d.dir+(k==="back"?2:0))%4];
        const next=cell(d.p,d.x+dx,d.y+dy);
        if(next==="#")d.note="Bulkhead. Turn or shift to find a way through.";
        else{
          SFX.metroStep();d.x+=dx;d.y+=dy;d.turns++;
          d.note=completed(d,next)?"Already cleared.":({
            H:"The machine guards a staff pass. Fight or walk past.",
            A:"The breaker hums under a coat of rust.",
            B:"A second hand reaches for the switch inside your reflection.",
            C:"The first aid tin is still sealed.",
            V:d.A&&d.B?"Two green lamps. The lock gives.":"Both relays must be online.",
            S:"Your old footprints circle the ladder."
          })[next]||((cell(1-d.p,d.x,d.y)==="#")?"No floor here in the other station.":"Shift here to cross between stations.");
        }
      }
      const plate=tile(d);
      if(!d.duet&&(k==="step"||k==="back"||k==="shift")){
        if(plate==="L"||plate==="R"){
          if(d.weight&&d.weight!==plate){
            d.duet=true;d.weight=null;
            S.vit++;S.maxvit++;hud();AU.good();
            d.note="Two clicks. One locker. A spare heart regulator still ticks inside. +1 max VIT.";
          }else d.note="Shift on this plate. Leave your echo here and walk "+(plate==="L"?"east to R":"west to L")+" to open the locker.";
        }else if(d.weight&&k==="shift")d.note="Your echo holds "+d.weight+". Walk "+(d.weight==="L"?"east to R":"west to L")+" without shifting.";
      }
      mark(d);paint();save(true,"auto");
    }
    el.onclick=e=>{const b=e.target.closest("[data-act]");if(b)act(b.dataset.act);};
    if(!texture.complete)texture.addEventListener("load",()=>{if(el.isConnected)paint();},{once:true});
    paint();
  }
  document.addEventListener("keydown",e=>{
    if(e.altKey||e.ctrlKey||e.metaKey||e.repeat||!$("platform")||$("gamewrap").hidden||NXUI.isOpen()||NexusPockets.isOpen()||document.querySelector('#optmodal:not([hidden]),#codexmodal:not([hidden]),#helpmodal:not([hidden])'))return;
    const k={arrowup:"step",w:"step",arrowdown:"back",s:"back",a:"left",arrowleft:"left",d:"right",arrowright:"right",p:"pulse",e:"use",q:"shift"}[e.key.toLowerCase()];
    if(k){e.preventDefault();$("platform").querySelector('[data-act="'+k+'"]:not([hidden])')?.click();}
  });
  return {mount,pulse,grids};
})();
