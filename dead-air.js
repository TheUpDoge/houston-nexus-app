/* 88.9 FM. Loaded after story2 so the original campaign stays playable. */
window.DeadAir = (() => {
  "use strict";
  const choice = (t,to,options={}) => ({t,to,...options});
  const add = (from,to,hint) => Object.assign(N[from].c.find(c=>c.to===to),{hint});
  add("wards","ch2_grid_001","Campaign · Chapter 2");
  add("wards","saints","Midnight route");
  add("wards","helix","Midnight route");
  add("safehouse","crossroads","Short endings");
  N.wards.c.unshift(choice("Answer the pay phone ringing under the bridge.","radio_call",{
    hint:"88.9 FM · Optional rescue",hideFlag:"radio"
  }));
  N.safehouse.c.push(choice("Let midnight pass. Keep the case for Marrow.","radio_dawn",{
    hint:"Campaign · Chapter 2"
  }));
  N.radio_dawn={t:"Rain Check",plate:"laundry",x:
`Midnight comes and goes. At twelve fifteen the woman minding the door turns her chair around so she can honestly say she never saw you leave.

Marrow picks up on the first ring. "You missed my man by a whole day."

"Still got the case."

A match strikes on the other end. "Same bench. First light. And if you know any prayers for people who have to make a second appointment with Helix, say one for me."`,
    c:[choice("Head for the overpass.","ch2_grid_001")]};
  N.radio_call={t:"Dead Air",plate:"interchange",x:
`The pay phone has been cut off at the knees. Somebody bolted it to a shopping cart. You have to crouch to answer.

"Can you see the donut?"

Across the feeder road a fiberglass pink donut rises out of the flood. Three people on the roof. One has a hand up.

"I'm Inez. That's my dad and that's his oxygen. The ferry listens to a little pirate station on eighty-eight nine. Can you get us on the air?"

Under the coin return, three red wheels turn on a strip of masking tape.`,
    petLines:{crow:"Murmur whistles the station jingle. Inez whistles the last two notes back.",hound:"Biscuit braces the cart with his shoulder.",rat:"Rusty comes out of the coin return chewing on a dime.",cat:"Wisp has found the only dry spot on the cart. It's the instructions."},
    c:[choice("Patch the handset into the transmitter.","radio_mesh",{cls:"go"}),
       choice("Leave the line open. Step away.","wards")]};
  N.radio_mesh={t:"Find the Carrier",plate:"under",tuner:true,x:
`A grease pencil note in the lid reads, “Set the wheels from left to right. Each one drags its neighbor on the right along with it. Nine rolls back to zero.”

"Still there?" Inez asks.`,
    c:[choice("Open the channel.","radio_live",{cls:"go",when:s=>s.flags.tuned}),
       choice("Buy a minute on the cab dispatch band.","radio_live",{cost:{crd:20},when:s=>!s.flags.tuned}),
       choice("Run the message to the ferry on foot.","radio_live",{hint:"−2 VIT",req:{vit:3},when:s=>!s.flags.tuned,fx:s=>s.vit-=2}),
       choice("Hang up for now.","wards")]};
  function route(key) {
    return s=>{
      s.flags.radio=key;
      if(key==="open"){s.rep++;toast("The Wards know your voice. +1 REP");}
      if(key==="paid"){s.crd+=65;toast("Dispatch fee. +65 CRD");}
      if(key==="quiet"){s.vit-=2;gainAttune(s,"ch1","The Static stays on the line. +1 attunement");}
      if(s.flags.tuned){s.ability++;toast("Clean signal. +1 ability charge");}
    };
  }
  N.radio_live={t:"The Other End",img:"npc-inez.jpg",imgcap:"Inez · 88.9 FM",x:s=>
    (s.flags.tuned?"The wheels click into place. Your voice comes out of a hundred dashboard speakers.": "You catch the ferry captain on his private line.")+
`

"Pink donut. Three on the roof. One on oxygen."

"Got 'em," he says. The ferry backs out of a garage where a man used to sell tires.

Then you hear the other calls. A whole street of them, stacked up behind Inez. The captain has two boats and a pencil. A Helix dispatcher offers a day's pay for the list.`,
    c:[choice("Read the addresses out to anyone with a boat.","radio_done",{hint:"+1 REP · public list",fx:route("open")}),
       choice("Sell dispatch the list. Get their fleet moving.","radio_done",{hint:"+65 CRD · Helix keeps the names",fx:route("paid")}),
       choice("Let the Static use your nerves to guide the boats in private.","radio_done",{req:{vit:3},hint:"−2 VIT · listen",fx:route("quiet")})]};
  const voices={
    open:["A jon boat. Two canoes. A man on an inflatable mattress with a broom. Houston has heard you.","Every boat on eighty-eight nine checks in by street name. One man still signs off as Mattress."],
    paid:["White hulls show up fast. A girl with a tablet photographs every face before it comes aboard.","The white hulls come back with last time's list. Inez is on it. The family that moved in next door isn't. She takes a pen to the margin."],
    quiet:["For ninety seconds your left arm is a map of a street you have never walked. One by one, the porch lights go out. Everybody aboard.","The old route prickles down your arm. This time a voice asks permission before it borrows the road."]
  };
  N.radio_done={t:"All Aboard",plate:"houseboat",x:s=>voices[s.flags.radio][0]+
`

Inez gets her father aboard, goes back for the tank, then goes back again for a white paper sack.

Ten minutes later a boy on a bike delivers it to you. Three warm donut holes and a phone number. Underneath, in powdered sugar, a thumbprint.`,
    c:[choice("Eat one on the walk back.","wards",{hint:"Recover up to 3 VIT",fx:s=>s.vit=Math.min(s.maxvit,s.vit+3)})]};
  N.ch4_e_clinic.c.unshift(choice("Call Inez on 88.9. Put the ferry against the roof.","ch4_e_clinic2",{
    showFlag:"radio",hint:"Dead Air · cash in the rescue",cls:"go",
    fx:s=>{s.flags.clinic_evacuated=true;s.flags.ferry=true;AU.good();}
  }));
  function echo(id){
    if(id==="ch4_e_clinic2"&&S.flags.ferry)return '\n\nThe captain still has the pencil. Inez is at the wheel. “We’re even,” she calls up to you, and brings the ferry around for one more pass.';
    const v=voices[S.flags.radio];
    if(!v)return "";
    if(id==="ch4_e_landfall")return "\n\nOn eighty-eight nine, a familiar voice cuts through the weather. “Inez here. Roll call.” "+v[1];
    if(id==="ch4_e_end")return "\n\nThe first business to reopen is a donut shop. Breakfast is on the house for anybody who can tell Inez where the pay phone went.";
    return "";
  }

  function tune(box){
    const f=S.flags;
    const d=f.dials || (f.dials=[6,5,7]);
    const target=[8,8,9];
    const panel=document.createElement("section");
    panel.className="receiver";
    panel.innerHTML='<header>KHNX <strong>88.9 FM</strong></header><div class="wave" aria-hidden="true"></div><div class="wheels"></div><p aria-live="polite"></p><button class="hint">Get a hint</button>';
    box.append(panel);
    const row=panel.querySelector(".wheels"), status=panel.querySelector("p"),hint=panel.querySelector(".hint");
    const wave=panel.querySelector(".wave");
    const bars=Array.from({length:48},()=>wave.appendChild(document.createElement("i")));
    const wheels=d.map((_,i)=>{
      const b=document.createElement("button");
      row.append(b);
      b.onclick=()=>{
        if(f.tuned||busy)return;
        AU.click();
        d[i]=(d[i]+1)%10;
        if(i<2)d[i+1]=(d[i+1]+1)%10;
        if(d.every((x,j)=>x===target[j])){
          f.tuned=true;AU.good();renderChoices(N.radio_mesh);
          box.querySelector(".ch").focus({preventScroll:true});
        }else paint();
        save(true,"auto");
      };
      return b;
    });
    function paint(){
      const matched=d.filter((x,i)=>x===target[i]).length;
      wheels.forEach((b,i)=>{
        b.textContent=d[i];b.disabled=!!f.tuned;
        b.classList.toggle("match",d[i]===target[i]);
        b.setAttribute("aria-label", "Wheel "+(i+1)+", "+d[i]+", target "+target[i]+". Advance");
      });
      bars.forEach((b,i)=>b.style.height=(10+Math.abs(Math.sin(i*.34)*Math.sin(i*.075))*85+(3-matched)*Math.sin(i*94.7+d[0])*3)+"%");
      status.textContent=f.tuned?"Signal locked · +1 charge after rescue":matched+"/3 matched · Tap a wheel to advance";
      hint.hidden=!!f.tuned;
    }
    hint.onclick=()=>{
      const i=d.findIndex((x,j)=>x!==target[j]);
      status.textContent="Tap the "+["left","middle","right"][i]+" wheel "+((target[i]-d[i]+10)%10)+"×. Then check the next digit.";
    };
    paint();
  }

  let busy=false;
  function lock(){
    busy=true;
    $("dock").inert=true;
    $("stage").inert=true;
    PROSE.stop();
  }
  function unlock(){
    busy=false;
    $("dock").inert=false;
    $("stage").inert=false;
  }
  function depart(ch){
    lock();
    if(ch.to==="__title")return;
    const {previous,...state}=S;
    S.previous=JSON.parse(JSON.stringify(state));
    const action=ch.tf?ch.tf(S):ch.t;
    S.trail=[...(S.trail||[]),[N[S.node].t,action]].slice(-32);
    delete S.endingRecorded;
  }
  const goals=[
    "",
    "Take Marrow’s job and follow the warm case to the Wards.",
    "Follow the core’s signal. Watch for lost pieces along the way.",
    "Reach Stack Seven and decide who gets to hear her.",
    "Prepare for landfall. Choose who walks with you."
  ];
  function objective(){
    if(S.node==="metro")return "Restore the two relays, then open the dispatch vault. Pulse gives the next move.";
    if(S.node==="ch4_e_end")return "Four chapters complete. The water is going down.";
    if(/^ch4_e/.test(S.node))return "Get your people through the storm.";
    if(/^radio_(?!dawn)/.test(S.node))return "Get Inez and her family off the roof.";
    if(S.node==="wards")return "Choose the bench for Chapter 2, or follow a faction to midnight.";
    if(S.node==="safehouse")return "Rest and resupply. Take the midnight drop or wait for dawn.";
    if(N[S.node].end)return S.chapter===3?"Continue into the storm or return to the title.":"This route ends here. Rewind to try another choice.";
    if(S.chapter===1&&S.flags.seen_wards)return "Keep the case safe. Find a way through the Wards.";
    return goals[S.chapter];
  }
  function arrive(id,n){
    unlock();
    const chapter=id.match(/^ch([1-4])/);
    S.chapter=chapter?+chapter[1]:S.chapter||1;
    $("journal").textContent="Ch. 0"+S.chapter+"  /  Run log  ›";
    $("journal").disabled=!!n.combat;
  }
  $("journal").onclick=()=>{
    const esc=NXUI.esc;
    const rows=(S.trail||[]).slice(-8).reverse().map(([t,a])=>'<li><small>'+esc(t)+'</small>'+esc(a)+'</li>').join("");
    const last=S.previous;
    const sheet=NXUI.sheet("runlog",`<small>CHAPTER 0${S.chapter} / 04</small><h3>${esc(N[S.node].t)}</h3>
      <p>${objective()}</p>
      <div class="meter">${[1,2,3,4].map(i=>'<i class="'+(i<=S.chapter?"lit":"")+'"></i>').join("")}</div>
      <p>${esc(S.clsName)} · ${esc(S.handle)} · ${S.pet?PETS[S.pet]?.name:"Solo"}</p>
      <p>TEC ${S.tec} · REP ${S.rep} · ${S.ability} charges<br>Attunement ${S.attune||0} · ${piecesCarried(S)}/6 pieces</p>
      ${S.flags.radio?"<p>88.9 FM · "+({paid:"Helix dispatch",open:"Public broadcast",quiet:"Private signal"})[S.flags.radio]+"</p>":""}
      <button class="main">Back to the street</button>
      ${last?'<button class="rewind">Rewind to '+esc(N[last.node]?.t||"last choice")+'</button>':""}
      ${rows?"<ol>"+rows+"</ol>":""}`);
    sheet.querySelector(".main").onclick=()=>NXUI.close();
    if(last)sheet.querySelector(".rewind").onclick=async()=>{
      NXUI.close();
      if(await NXUI.ask({t:"Undo your last decision?",b:"This restores your gear, money and progress at that choice. Your bookmark stays put.",yes:"Rewind",no:"Stay"})){
        S=last;go(S.node,true);
      }
    };
  };
  function step(which){
    $("classsel").scrollTop=0;
    const i=["class","origin","pet"].indexOf(which);
    $("steps").innerHTML=["Class","Origin","Partner"].map((v,j)=>'<span class="'+(i===j?"now":"")+'">0'+(j+1)+" "+v+"</span>").join("");
    if(i)$("classsel").querySelector(".cls-sub").textContent=S.clsName+(i===2?" / "+S.handle:"");
  }
  return {arrive,depart,lock,unlock,step,echo,tune,get busy(){return busy;}};
})();
