/* ============================================================
   HOUSTON NEXUS — MUSIC.JS  v3
   Everything is still synthesized here. There are no audio files
   except Aria's voice clips, which play through VOICE.

   What changed from v2: nothing is synthesized while you listen.
   Every four bars of music, every weather loop and every sound
   effect is rendered once, in the background, and kept. After that
   the phone only plays finished recordings, two or three at a time.
   A slow phone may take longer to render. It can no longer fall
   behind while playing, and falling behind is what crackle is.

   MUSIC.play(name) .stop() .setMuted(m) .isMuted() .current()
        .heat(0..3)      storm / combat layers come in with heat
        .duck(level,s)   lower music + weather (1 = normal)
        .warm(name,h)    get a track ready before it is needed
        .setOn(bool)     music only        .health()  dropouts so far
   BED.set(name)         rain | roof | drip | wind | gale | channel | hum | off
      .setOn(bool)       weather only
   HUM.on() / .off()     the mains hum that sits under Aria
   VOICE.play(url)       -> Promise(seconds) ; VOICE.stop()
   SFX.<name>()          one-shots
   ============================================================ */
(function(){
"use strict";
var W=typeof window!=="undefined"?window:globalThis;

/* ---------- the live side. As small as it can be: players and volume knobs, no filters, no reverb ---------- */
var live=null,L={},SR=44100,muted=false,musicOn=true,bedOn=true;
function knob(v,to){var g=live.createGain();g.gain.value=v;g.connect(to);return g;}
function glide(p,v,s){var t=live.currentTime;p.cancelScheduledValues(t);p.setValueAtTime(p.value,t);p.linearRampToValueAtTime(v,t+s);}
function ensure(){
  if(live){if(live.state!=="running"&&!(W.document&&document.hidden)){try{var r=live.resume();if(r&&r.catch)r.catch(function(){});}catch(e){}}return true;}
  var AC=W.AudioContext||W.webkitAudioContext;if(!AC||!OAC)return false;
  try{live=new AC({latencyHint:"playback"});}catch(e){try{live=new AC();}catch(x){live=null;return false;}} /* playback: a longer buffer, so a busy phone has time */
  SR=live.sampleRate;L.out=knob(muted?0:.9,live.destination);L.duck=knob(1,L.out);L.music=knob(musicOn?1:0,L.duck);L.bed=knob(bedOn?1:0,L.duck);L.sfx=knob(1,L.out);L.hum=knob(0,L.out);return true;
}
function shoot(buf,v,to,rate){var s=live.createBufferSource(),g=knob(v,to);s.buffer=buf;if(rate)s.playbackRate.value=rate;s.connect(g);s.onended=function(){try{g.disconnect();}catch(e){}};s.start();return s;}

/* ---------- the shelf: what has been rendered already. Oldest goes first when it fills up ---------- */
var OAC=W.OfflineAudioContext||W.webkitOfflineAudioContext,shelf={},used=0,full=0,ROOM=42e6;
function want(key,pri,lane,job){
  var e=shelf[key];if(e){e.used=++used;if(e.job&&pri>e.job.pri)e.job.pri=pri;return e.p;}
  e=shelf[key]={used:++used,bytes:0,buf:null,job:job};job.pri=pri;job.key=key;
  e.p=new Promise(function(res,rej){job.res=res;job.rej=rej;});e.p.catch(function(){});lanes[lane].q.push(job);pump(lanes[lane]);return e.p;
}
function have(key){var e=shelf[key];if(e&&e.buf){e.used=++used;return e.buf;}return null;}
function keep(key,buf){var e=shelf[key];e.buf=buf;e.job=null;e.bytes=buf.length*buf.numberOfChannels*4;full+=e.bytes;
  while(full>ROOM){var old=null;for(var k in shelf)if(shelf[k].buf&&k!==key&&k.charAt(0)!=="s"&&(!old||shelf[k].used<shelf[old].used))old=k;if(!old)break;full-=shelf[old].bytes;delete shelf[old];}}

/* ---------- the darkroom: two lanes, so a long piece of music never holds up a short sound ---------- */
var lanes={music:{q:[],busy:false},small:{q:[],busy:false}};
function pump(l){if(l.busy||!l.q.length)return;l.q.sort(function(a,b){return b.pri-a.pri;});var j=l.q.shift();l.busy=true;
  var over=function(buf,err){l.busy=false;if(buf){keep(j.key,buf);j.res(buf);}else{delete shelf[j.key];j.rej(err||new Error("no render"));}setTimeout(function(){pump(l);},j.pri>2?0:40);};
  try{var c=new OAC(j.ch,Math.ceil(j.secs*SR),SR),st=j.stage(c),i=0,done=false,fin=function(b){if(done)return;done=true;try{over(j.post?j.post(b):b);}catch(e){over(null,e);}},bad=function(e){if(done)return;done=true;over(null,e);};
    (function slice(){var more;try{more=within(st,function(){return j.build(i++);});}catch(e){bad(e);return;}if(more){setTimeout(slice,j.pri>2?0:16);return;} /* a bar at a time, so the page never stutters */
      c.oncomplete=function(e){fin(e.renderedBuffer);};var p=c.startRendering();if(p&&p.then)p.then(fin,bad);})();
  }catch(e){over(null,e);}
}

/* ---------- inside a render ---------- */
var ctx=null,bus={},DEST=null,SEND=null,ECHO=null,noise=null,hall=null;
function within(st,fn){var a=[ctx,bus,DEST,SEND,ECHO];ctx=st.c;bus=st.bus;DEST=st.dest;SEND=st.send;ECHO=st.echo;try{return fn();}finally{ctx=a[0];bus=a[1];DEST=a[2];SEND=a[3];ECHO=a[4];}}
function G(v,to){var g=ctx.createGain();g.gain.value=v;if(to)g.connect(to);return g;}
function raw(){var i,d,n;if(noise)return;
  n=SR*2;noise=live.createBuffer(1,n,SR);d=noise.getChannelData(0);for(i=0;i<n;i++)d[i]=Math.random()*2-1;
  n=Math.floor(SR*1.5);hall=live.createBuffer(2,n,SR); /* one small concrete room, shared by everything */
  for(var c=0;c<2;c++){d=hall.getChannelData(c);var lp=0;for(i=0;i<n;i++){var k=i/n,w=(Math.random()*2-1)*Math.pow(1-k,3.1);lp+=(w-lp)*(.62-.48*k);d[i]=lp*(i<200?i/200:1);}}}
function glue(to){var c=ctx.createDynamicsCompressor();c.threshold.value=-15;c.ratio.value=3.2;c.attack.value=.006;c.release.value=.22;c.connect(to);return c;}
function lid(to){var c=ctx.createDynamicsCompressor();c.threshold.value=-9;c.knee.value=2;c.ratio.value=20;c.attack.value=.002;c.release.value=.11;c.connect(G(.50,to));return c;} /* nothing ever reaches the ceiling, so nothing can distort */
function wet(v,to){var cv=ctx.createConvolver();cv.buffer=hall;cv.connect(to);return G(v,cv);}
function bent(){var n=1025,c=new Float32Array(n);for(var i=0;i<n;i++){var x=i/(n-1)*2-1;c[i]=Math.tanh(3.4*x+.35)-Math.tanh(.35);}return c;}
/* A phone speaker plays almost nothing under 400 Hz. So the low end is trimmed a little, the middle comes forward,
   and everything low also gets its overtones, which a phone can play. Headphones still get the real bass. */
function desk(to,body,air,grit){var comp=glue(to),a=flt("peaking",1500,.45,comp),w=flt("lowshelf",170,0,a),cut=flt("highpass",36,.7,w),mix=G(1,cut),lo=flt("lowpass",210,.6),sh=ctx.createWaveShaper();
  a.gain.value=air;w.gain.value=body;sh.curve=bent();mix.connect(lo);lo.connect(sh);sh.connect(flt("bandpass",680,.5,G(grit,comp)));return mix;}
function studio(d){return function(c){raw();var st={c:c,bus:{}};within(st,function(){var b=st.bus;bus=b;
  var mix=G(.80,desk(lid(G(Math.pow(10,(d.trim||0)/20),c.destination)),-3,5,d.grit==null?.34:d.grit));
  st.dest=mix;st.send=b.rev=wet(.55,mix);
  var dl=c.createDelay(1.2),fb=G(.40),tone=flt("lowpass",2100,0,mix),dt=60/d.bpm*.75;dl.delayTime.value=dt>1.1?.5:dt;st.echo=b.echo=G(.5,dl);dl.connect(tone);tone.connect(fb);fb.connect(dl);
  b.choir=G(1);var co=G(1,mix);co.connect(b.rev);[[520,1],[1080,.5],[2500,.16]].forEach(function(F){b.choir.connect(flt("bandpass",F[0],5,G(F[1]*2.4,co)));});
  b.str=G(1);b.str.connect(flt("highpass",190,0,flt("lowpass",1900,0,mix)));});return st;};}
function booth(wetly,plain){return function(c){raw();var st={c:c,bus:{}};within(st,function(){var in_=plain?G(1,c.destination):G(.95,desk(lid(c.destination),-1,5,.55));st.dest=in_;st.send=wetly?wet(.55,in_):in_;st.echo=in_;});return st;};}
/* cut the silence off the end, and never end on an edge */
function trimmed(b,floor){var n=b.length,ch=b.numberOfChannels,last=0,c,d,i;for(c=0;c<ch;c++){d=b.getChannelData(c);for(i=n-1;i>last;i--)if(Math.abs(d[i])>(floor||.0004)){last=i;break;}}
  n=Math.min(n,last+Math.floor(SR*.02));var o=live.createBuffer(ch,Math.max(2,n),SR),f=Math.floor(SR*.012);for(c=0;c<ch;c++){d=o.getChannelData(c);d.set(b.getChannelData(c).subarray(0,o.length));for(i=0;i<f&&i<o.length;i++)d[o.length-1-i]*=i/f;}return o;}
/* a loop with no seam: the end fades into the beginning */
function looped(secs,x){return function(b){var n=Math.floor(secs*SR),f=Math.floor(x*SR),o=live.createBuffer(b.numberOfChannels,n,SR);for(var c=0;c<b.numberOfChannels;c++){var s=b.getChannelData(c),d=o.getChannelData(c);d.set(s.subarray(0,n));for(var i=0;i<f;i++){var k=i/f*Math.PI/2;d[i]=s[i]*Math.sin(k)+s[n+i]*Math.cos(k);}}return o;};}

/* ---------- pitch ---------- */
var SC={min:[0,2,3,5,7,8,10],maj:[0,2,4,5,7,9,11],phr:[0,1,3,5,7,8,10],dor:[0,2,3,5,7,9,10],har:[0,2,3,5,7,8,11]};
function semi(sc,d){var o=Math.floor(d/7);return sc[((d%7)+7)%7]+12*o;}
function prand(s){var x=Math.sin(s*127.1+311.7)*43758.5453;return x-Math.floor(x);}

/* ---------- instruments: (time, hz, seconds, volume, options) ---------- */
function env(t,a,pk,d,to){var g=ctx.createGain();g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(Math.max(.0002,pk),t+a);g.gain.exponentialRampToValueAtTime(.0001,t+Math.max(d,a+.01));g.connect(to||DEST);return g;}
function osc(type,f,t,d,to,det){var o=ctx.createOscillator();o.type=type;o.frequency.value=f;if(det)o.detune.value=det;o.connect(to);o.start(t);o.stop(t+d+.06);return o;}
function flt(type,f,q,to){var b=ctx.createBiquadFilter();b.type=type;b.frequency.value=f;if(q)b.Q.value=q;if(to)b.connect(to);return b;}
function nz(t,d,to,buf){var s=ctx.createBufferSource();s.buffer=buf||noise;s.loop=true;s.connect(to);s.start(t,prand(t*97)*1.5);s.stop(t+d+.03);return s;}
var V={
  kick:function(t,f,d,v){var g=env(t,.002,v,.30),o=osc("sine",150,t,.3,g);o.frequency.setValueAtTime(155,t);o.frequency.exponentialRampToValueAtTime(43,t+.11);},
  kick808:function(t,f,d,v){var g=env(t,.004,v,d||1.1),o=osc("sine",110,t,d||1.1,g);o.frequency.setValueAtTime((f||46)*2.4,t);o.frequency.exponentialRampToValueAtTime(f||46,t+.07);},
  snare:function(t,f,d,v){nz(t,.19,flt("bandpass",1850,.8,env(t,.001,v,.18)));osc("triangle",190,t,.09,env(t,.001,v*.5,.09));},
  clap:function(t,f,d,v){for(var i=0;i<3;i++)nz(t+i*.011,.12,flt("bandpass",1250,1.1,env(t+i*.011,.001,v*(i===2?1:.5),i===2?.22:.03)));var g=env(t,.002,v*.35,.2,SEND);nz(t,.2,flt("bandpass",1400,1,g));},
  hat:function(t,f,d,v){nz(t,.05,flt("highpass",7600,0,env(t,.001,v,.045)));},
  open:function(t,f,d,v){nz(t,.3,flt("highpass",7000,0,env(t,.001,v,.28)));},
  shaker:function(t,f,d,v){nz(t,.09,flt("bandpass",5600,1.6,env(t,.026,v,.085)));},
  guira:function(t,f,d,v){nz(t,d||.12,flt("bandpass",4300,3.2,env(t,.012,v,d||.12)));},
  rim:function(t,f,d,v){osc("square",1650,t,.025,flt("bandpass",1700,5,env(t,.001,v,.03)));var g=env(t,.001,v*.8,.04,ECHO);osc("square",1650,t,.025,flt("bandpass",1700,5,g));},
  tom:function(t,f,d,v){var g=env(t,.002,v,.42),o=osc("sine",f||90,t,.42,g);o.frequency.setValueAtTime((f||90)*1.7,t);o.frequency.exponentialRampToValueAtTime(f||90,t+.09);nz(t,.05,flt("lowpass",900,0,env(t,.001,v*.35,.05)));},
  tank:function(t,f,d,v){var r=[1,2.76,5.4,8.93];for(var i=0;i<4;i++){var g=env(t,.001,v/(1+i*1.4),1.5/(1+i));osc("sine",(f||104)*r[i],t,1.5,g);}var s=env(t,.001,v*.5,1.2,SEND);osc("sine",(f||104)*2.76,t,1.2,s);},
  bass:function(t,f,d,v,o){o=o||{};var g=env(t,.010,v,d);osc(o.w||"sawtooth",f,t,d,flt("lowpass",o.fc||480,o.q||4,g));if(o.sub)osc("sine",f/2,t,d,env(t,.012,v*.8,d));},
  sub:function(t,f,d,v){osc("sine",f,t,d,env(t,.03,v,d));},
  pluck:function(t,f,d,v,o){o=o||{};var g=env(t,.006,v,d);osc(o.w||"square",f,t,d,o.fc?flt("lowpass",o.fc,1,g):g);if(o.echo){var e=env(t,.006,v*o.echo,d*.7,ECHO);osc(o.w||"square",f,t,d*.7,flt("lowpass",o.fc||2600,1,e));}},
  bell:function(t,f,d,v,o){var m=ctx.createOscillator(),mg=ctx.createGain(),g=env(t,.003,v,d),s=env(t,.003,v*.5,d,SEND);var c=osc("sine",f,t,d,g);c.connect(s);m.frequency.value=f*((o&&o.r)||3.01);mg.gain.setValueAtTime(f*1.1,t);mg.gain.exponentialRampToValueAtTime(.5,t+d*.5);m.connect(mg);mg.connect(c.frequency);m.start(t);m.stop(t+d+.05);},
  ep:function(t,f,d,v){var g=env(t,.008,v,d),s=env(t,.02,v*.35,d,SEND),c=osc("sine",f,t,d,g);c.connect(s);osc("sine",f*2,t,d*.6,env(t,.006,v*.22,d*.5));var m=ctx.createOscillator(),mg=ctx.createGain();m.frequency.value=f*7;mg.gain.setValueAtTime(f*.5,t);mg.gain.exponentialRampToValueAtTime(.3,t+.16);m.connect(mg);mg.connect(c.frequency);m.start(t);m.stop(t+.3);},
  nylon:function(t,f,d,v){var g=env(t,.004,v,d),lp=flt("lowpass",Math.min(5200,f*7),.6,g);lp.frequency.setValueAtTime(Math.min(5200,f*7),t);lp.frequency.exponentialRampToValueAtTime(Math.max(220,f*1.4),t+d*.6);osc("triangle",f,t,d,lp);osc("sawtooth",f,t,d,lp,4);},
  squeeze:function(t,f,d,v){var g=ctx.createGain();g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+.035);g.gain.setValueAtTime(v*.86,t+Math.max(.04,d*.8));g.gain.linearRampToValueAtTime(.0001,t+d);g.connect(DEST);var s=ctx.createGain();s.gain.value=.22;g.connect(s);s.connect(SEND);var b=flt("lowpass",2400,.5,flt("highpass",260,.4,g));osc("sawtooth",f,t,d,b,-9);osc("square",f,t,d,b,8);},
  organ:function(t,f,d,v){var g=ctx.createGain();g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+.09);g.gain.setValueAtTime(v,t+Math.max(.1,d-.18));g.gain.linearRampToValueAtTime(.0001,t+d);g.connect(DEST);g.connect(SEND);[[.5,.5],[1,1],[2,.55],[3,.30],[4,.22]].forEach(function(h){osc("sine",f*h[0],t,d,G(h[1]*.4,g));});},
  horn:function(t,f,d,v){var g=ctx.createGain();g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+d*.22);g.gain.setValueAtTime(v,t+d*.62);g.gain.linearRampToValueAtTime(.0001,t+d);g.connect(DEST);g.connect(SEND);var lp=flt("lowpass",300,1,g);lp.frequency.setValueAtTime(170,t);lp.frequency.linearRampToValueAtTime(620,t+d*.4);lp.frequency.linearRampToValueAtTime(220,t+d);osc("sawtooth",f,t,d,lp,-6);osc("sawtooth",f*1.498,t,d,G(.5,lp),5);},
  pad:function(t,f,d,v,o){o=o||{};var g=ctx.createGain();g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+d*.36);g.gain.linearRampToValueAtTime(.0001,t+d*1.08);g.connect(DEST);var b=flt("lowpass",o.fc||820,.4,g);osc(o.w||"sawtooth",f,t,d*1.08,b,-7);osc(o.w||"sawtooth",f,t,d*1.08,b,7);},
  choir:function(t,f,d,v){var g=ctx.createGain();g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+d*.4);g.gain.linearRampToValueAtTime(.0001,t+d*1.05);g.connect(bus.choir);osc("sawtooth",f,t,d*1.05,g,-6);osc("sawtooth",f,t,d*1.05,g,7);},
  strings:function(t,f,d,v){osc("sawtooth",f,t,d,env(t,.03,v*1.7,d*1.1,bus.str),prand(t*31)*14-7);},
  swell:function(t,f,d,v){var b=ctx.createBiquadFilter();b.type="lowpass";b.frequency.setValueAtTime(260,t);b.frequency.exponentialRampToValueAtTime(4200,t+d*.6);b.frequency.exponentialRampToValueAtTime(240,t+d);b.connect(env(t,d*.5,v,d));nz(t,d,b);},
  glitch:function(t,f,d,v){var g=flt("lowpass",1500,.5,env(t,.006,v,d));osc("square",f,t,d,g);osc("triangle",f*1.51,t,d,g);}
};

/* ---------- tracks ----------
   part = {v:instrument, p:pattern (16ths; numbers are scale degrees, null rests), o:octave, d:length in steps,
           g:volume, on:[...] which 4-bar blocks it plays in, h:minimum heat, b:every n bars, x:instrument options, ch:play whole chord}  */
var _=null,X=1;
var T={
neon_rain:{trim:2.6,bpm:100,root:110,sc:"min",ch:[0,-4,3,-2],parts:[
  {v:"bass",p:[0,_,0,_,0,_,0,_,0,_,0,_,0,_,7,_],d:1.9,g:.30,on:[0,1,1,1,1,0,1,1]},
  {v:"pluck",p:[0,2,4,7,9,7,4,2,0,2,4,7,9,12,9,7],d:2.1,g:.075,x:{w:"square",fc:2600,echo:.3},on:[1,1,1,0,1,1,0,1]},
  {v:"pluck",p:[12,9,7,4,2,4,7,9,12,14,12,9,7,4,2,0],d:2.1,g:.07,x:{w:"triangle",echo:.5},on:[0,0,0,1,0,0,1,0]},
  {v:"pad",ch:[0,2,4,7],b:1,g:.014},{v:"bell",p:[_,_,_,_,14,_,_,_,_,_,_,_,11,_,9,_],d:7,g:.035,on:[0,0,1,0,0,1,0,1]},
  {v:"kick",p:[X,_,_,_,X,_,_,_,X,_,_,_,X,_,_,_],g:.62,on:[0,1,1,1,1,0,1,1]},{v:"snare",p:[_,_,_,_,X,_,_,_,_,_,_,_,X,_,_,_],g:.28,on:[0,1,1,1,1,0,1,1]},
  {v:"hat",p:[X,_,X,_,X,_,X,_,X,_,X,_,X,_,X,_],g:.07,on:[0,1,1,1,1,1,1,1]},{v:"open",p:[_,_,_,_,_,_,_,_,_,_,X,_,_,_,_,_],g:.05,on:[0,0,1,1,0,0,1,1]}]},
/* the Wards run slow: a Houston tape, pitched down */
slab:{trim:4,grit:.60,bpm:66,root:87.31,sc:"min",ch:[0,0,-4,-2],swing:.10,parts:[
  {v:"kick808",p:[0,_,_,_,_,_,_,0,_,_,0,_,_,_,_,_],o:-1,d:6,g:.62,pitched:1},{v:"clap",p:[_,_,_,_,X,_,_,_,_,_,_,_,X,_,_,_],g:.24},
  {v:"hat",p:[X,_,X,_,X,_,X,X,X,_,X,_,X,X,X,X],g:.055,on:[1,1,0,1]},{v:"ep",p:[0,_,_,_,_,_,4,_,_,_,2,_,_,_,_,_],o:1,d:7,g:.125},{v:"ep",p:[_,_,_,_,7,_,_,_,_,_,9,_,7,_,_,_],o:1,d:6,g:.075,on:[0,1,1,0]},
  {v:"pad",ch:[0,2,4,6],b:2,g:.026,x:{fc:760}},{v:"nylon",p:[_,_,_,_,_,_,_,_,11,_,9,_,7,_,4,_],o:1,d:4,g:.06,on:[0,0,1,1]}]},
/* Marrow's: a fan, a squeezebox, somebody's grandfather's cumbia */
cantina:{trim:-1,bpm:88,root:110,sc:"har",ch:[0,0,3,4],parts:[
  {v:"guira",p:[X,_,X,X,X,_,X,X,X,_,X,X,X,_,X,X],g:.045},{v:"tom",p:[_,_,_,_,X,_,_,_,_,_,_,_,X,_,X,_],g:.20,f:120},{v:"kick",p:[X,_,_,_,_,_,_,_,X,_,_,_,_,_,_,_],g:.42},
  {v:"nylon",p:[0,_,_,_,4,_,_,_,0,_,_,_,4,_,7,_],o:-1,d:4,g:.26},{v:"nylon",p:[_,_,2,_,_,_,4,_,_,_,2,_,_,_,4,_],o:1,d:2.2,g:.05,also:[2,4]},
  {v:"squeeze",p:[7,_,_,8,7,_,4,_,_,_,2,_,4,_,_,_, 0,_,_,_,2,_,4,_,7,_,_,_,_,_,_,_, 9,_,_,8,7,_,8,_,_,_,7,_,4,_,_,_, 2,_,1,_,2,_,4,_,0,_,_,_,_,_,_,_],o:1,d:2.7,g:.042,abs:1,on:[0,1,1,0,1,1]},
  {v:"squeeze",p:[4,_,_,5,4,_,2,_,_,_,0,_,2,_,_,_, -3,_,_,_,0,_,2,_,4,_,_,_,_,_,_,_, 7,_,_,5,4,_,5,_,_,_,4,_,2,_,_,_, 0,_,-1,_,0,_,2,_,-3,_,_,_,_,_,_,_],o:1,d:2.7,g:.026,abs:1,on:[0,0,1,0,0,1]}]},
/* under the old line: mostly space */
metro:{trim:3.5,bpm:82,root:82.41,sc:"phr",ch:[0,0,1,0],echo:.36,parts:[
  {v:"sub",p:[0,_,_,_,_,_,_,_,_,_,_,_,_,_,_,_, _,_,_,_,_,_,_,_,0,_,_,_,_,_,1,_],o:-1,d:11,g:.34},{v:"rim",p:[_,_,_,_,X,_,_,_,_,_,_,_,_,_,X,_],g:.13},{v:"kick",p:[X,_,_,_,_,_,_,_,_,_,X,_,_,_,_,_],g:.48,on:[0,1,1,1]},
  {v:"bell",p:[_,_,_,_,_,_,_,_,_,_,_,7,_,_,_,_, _,_,_,_,_,_,8,_,_,_,_,_,_,_,_,_, _,_,4,_,_,_,_,_,_,_,_,_,_,_,_,_, _,_,_,_,_,_,_,_,_,11,_,_,_,_,_,_],o:2,d:9,g:.030,x:{r:2.76}},
  {v:"pad",ch:[0,1,4],b:2,g:.020,x:{fc:420}},{v:"pluck",p:[_,_,_,0,_,_,_,_,_,_,3,_,_,1,_,_],o:1,d:1.4,g:.045,x:{w:"sawtooth",fc:900,echo:.9},on:[0,0,1,1]},{v:"shaker",p:[_,_,X,_,_,_,X,_,_,_,X,_,_,_,X,_],g:.03,on:[0,1,0,1]}]},
helix:{trim:0.5,bpm:90,root:110,sc:"min",ch:[0,-4,5,-2],parts:[
  {v:"sub",p:[0,_,_,_,_,_,_,_,_,_,_,_,_,_,_,_],d:14,g:.26},{v:"bell",p:[7,_,_,_,12,_,_,_,9,_,_,14,_,_,16,_],o:1,d:6,g:.036},{v:"bell",p:[19,_,_,_,16,_,_,_,14,_,_,12,_,_,9,_],o:1,d:6,g:.028,on:[0,0,1,0]},
  {v:"pad",ch:[0,4,7,11],b:2,g:.011,x:{fc:1300,w:"triangle"}},{v:"choir",ch:[0,4],b:2,g:.010,o:1,on:[0,1,0,1]},{v:"kick",p:[X,_,_,_,_,_,_,_,X,_,_,_,_,_,_,_],g:.34,on:[0,1,1,1]},{v:"hat",p:[_,_,X,_,_,_,X,_,_,_,X,_,_,_,X,_],g:.04}]},
saints:{trim:2.5,bpm:110,root:82.41,sc:"min",ch:[0,0,5,7],parts:[
  {v:"bass",p:[0,_,0,_,3,_,0,_,5,_,3,_,2,_,1,_],d:1.8,g:.30,x:{fc:430,sub:1}},{v:"tom",p:[_,_,_,X,_,_,X,_,_,_,_,X,_,X,_,_],g:.24,f:98},{v:"tank",p:[_,_,_,_,X,_,_,_,_,_,_,_,X,_,_,_],g:.07,f:196,on:[0,1,1,1]},
  {v:"nylon",p:[0,_,0,3,_,0,_,6,_,5,_,3,_,2,1,0],o:1,d:2,g:.08,on:[1,1,0,1]},{v:"squeeze",ch:[0,2,4],p:[X,_,_,_,_,_,X,_,_,_,_,_,_,_,_,_],o:1,d:4,g:.016,on:[0,1,0,1]},{v:"pad",ch:[0,2,4,6],b:2,g:.014},
  {v:"kick",p:[X,_,_,_,_,_,X,_,X,_,_,_,_,_,X,_],g:.58},{v:"snare",p:[_,_,_,_,X,_,_,_,_,_,_,_,X,_,_,_],g:.24},{v:"shaker",p:[X,_,X,X,_,X,X,_,X,_,X,X,_,X,X,_],g:.055}]},
static:{trim:1.5,bpm:100,root:110,raw:1,ch:[0],parts:[
  {v:"bass",p:[0,_,_,1,_,_,_,6,_,_,0,_,_,11,_,_],d:1.9,g:.24},{v:"pad",ch:[0,1,6],b:4,g:.022},{v:"swell",p:[X,_,_,_,_,_,_,_,_,_,_,_,_,_,_,_],d:16,g:.07,on:[1,0]},{v:"glitch",gen:1,d:1.2,g:.045}]},
machina:{trim:3.5,bpm:112,root:82.41,sc:"min",ch:[0,-2,-4,-2],parts:[
  {v:"bass",p:[0,0,0,0,0,0,0,0,0,0,0,0,0,0,3,2],d:.95,g:.32,x:{fc:620,q:6}},{v:"pluck",p:[12,_,_,_,_,_,12,_,_,_,15,_,14,_,12,_],d:3,g:.06,x:{w:"sawtooth",fc:1800,echo:.5},on:[0,1,1,1]},{v:"choir",ch:[0,2,4],b:2,g:.014,o:1,on:[0,0,1,1]},{v:"pad",ch:[0,2,4],b:2,g:.013},
  {v:"kick",p:[X,_,_,_,X,_,_,_,X,_,_,_,X,_,_,_],g:.62},{v:"snare",p:[_,_,_,_,X,_,_,_,_,_,_,_,X,_,_,_],g:.25,on:[0,1,1,1]},{v:"hat",p:[_,_,X,_,_,_,X,_,_,_,X,_,_,_,X,_],g:.08},{v:"tank",p:[_,_,_,_,_,_,_,_,_,_,_,_,_,_,X,_],g:.05,f:164,on:[0,1]}]},
/* the first major key in the game. She asked for a room. */
quiet:{trim:4,bpm:52,root:87.31,sc:"maj",ch:[0,-3,5,4],parts:[
  {v:"ep",ch:[0,2,4,8],b:1,g:.050,d:14,o:1},{v:"sub",p:[0,_,_,_,_,_,_,_,_,_,_,_,_,_,_,_],d:14,g:.20},{v:"ep",p:[_,_,_,_,_,_,9,_,_,_,11,_,_,_,_,_, _,_,_,_,7,_,_,_,_,_,_,_,_,_,_,_, _,_,_,_,_,_,11,_,13,_,_,_,_,_,_,_, _,_,9,_,_,_,_,_,_,_,_,_,_,_,_,_],o:2,d:7,g:.036,abs:1,on:[0,1,1]}]},
channel:{trim:3.5,bpm:72,root:73.42,sc:"min",ch:[0,0,-4,-2],parts:[
  {v:"horn",p:[0,_,_,_,_,_,_,_,_,_,_,_,_,_,_,_, _,_,_,_,_,_,_,_,_,_,_,_,_,_,_,_],d:13,g:.11,o:0},{v:"tank",p:[_,_,_,_,X,_,_,_,_,_,_,X,_,_,_,_],g:.10,f:146},{v:"tank",p:[_,_,_,_,_,_,_,_,_,_,_,_,_,_,X,_],g:.06,f:220,on:[0,1,1]},
  {v:"tom",p:[X,_,_,_,_,_,X,_,_,_,X,_,_,_,_,_],g:.30,f:62},{v:"bass",p:[0,_,_,_,_,_,0,_,_,_,0,_,_,_,-1,_],d:3,g:.24,x:{fc:300}},{v:"nylon",p:[_,_,7,_,_,9,_,_,11,_,_,9,_,_,7,_],o:1,d:4,g:.045,on:[0,0,1,1]},{v:"pad",ch:[0,4,9],b:2,g:.017,x:{fc:560}},{v:"hat",p:[_,_,_,_,_,_,_,_,X,_,_,_,_,_,X,_],g:.04,on:[0,1]}]},
/* kept dry, kept perfect, and nobody is praying */
chapel:{trim:4,bpm:56,root:138.59,sc:"min",ch:[0,-4,-2,-3],parts:[
  {v:"organ",ch:[0,2,4],b:1,g:.052,d:15.6},{v:"organ",p:[0,_,_,_,_,_,_,_,_,_,_,_,_,_,_,_],o:-1,d:15.6,g:.10},{v:"bell",p:[7,_,_,_,9,_,_,_,11,_,_,_,9,_,_,_],o:1,d:5,g:.022,on:[0,1]}]},
romance:{trim:4,bpm:68,root:73.42,sc:"maj",ch:[0,5,3,4],parts:[
  {v:"ep",ch:[0,2,4,6],b:1,g:.052,d:13,o:1},{v:"sub",p:[0,_,_,_,_,_,4,_,_,_,7,_,_,_,_,_],d:5,g:.22},{v:"shaker",p:[_,_,X,_,_,_,X,_,_,_,X,_,_,_,X,_],g:.022},{v:"nylon",p:[_,_,_,_,9,_,_,11,_,_,_,_,9,_,7,_, _,_,_,_,_,_,4,_,_,_,7,_,_,_,_,_],o:1,d:6,g:.065,abs:1,on:[0,1,1,0]}]},
/* Marisol. heat 0 far out, 1 outer bands, 2 the wall, 3 landfall */
storm:{trim:3,bpm:96,root:73.42,sc:"min",ch:[0,0,-4,-2],parts:[
  {v:"horn",p:[0,_,_,_,_,_,_,_,_,_,_,_,_,_,_,_, _,_,_,_,_,_,_,_,_,_,_,_,_,_,_,_, _,_,_,_,_,_,_,_,_,_,_,_,_,_,_,_, _,_,_,_,_,_,_,_,_,_,_,_,_,_,_,_],d:20,g:.08},{v:"pad",ch:[0,4,8],b:2,g:.015,x:{fc:500}},{v:"tom",p:[X,_,_,X,_,_,X,_,_,_,X,_,_,_,_,_],g:.28,f:58},
  {v:"bass",p:[0,_,0,0,_,0,_,0,0,_,0,0,_,0,3,1],d:1.1,g:.24,x:{fc:380,sub:1},h:1},{v:"rim",p:[_,_,_,_,X,_,_,X,_,_,_,_,X,_,_,_],g:.10,h:1},{v:"strings",p:[0,0,4,0,0,5,0,4,0,0,4,0,7,0,5,4],o:1,d:.9,g:.034,h:1,on:[0,1,1,1]},
  {v:"kick",p:[X,_,_,X,_,_,X,_,X,_,_,_,X,_,_,_],g:.60,h:2},{v:"snare",p:[_,_,_,_,X,_,_,_,_,_,_,_,X,_,_,X],g:.26,h:2},{v:"strings",p:[7,_,_,_,9,_,_,_,11,_,_,_,9,_,8,_],o:1,d:3.6,g:.034,h:2,on:[0,1]},{v:"choir",ch:[0,2,4],b:1,g:.020,o:1,h:3},{v:"hat",p:[X,X,X,X,X,X,X,X,X,X,X,X,X,X,X,X],g:.05,h:3}]},
combat:{trim:3,bpm:140,root:82.41,sc:"min",ch:[0,0,-4,-2],parts:[
  {v:"bass",p:[0,0,12,0,0,12,0,0,0,0,12,0,3,2,1,0],d:.95,g:.30,x:{fc:560,q:5}},{v:"pluck",p:[0,_,0,3,_,2,0,_,0,_,5,_,3,2,1,2],o:1,d:1.2,g:.065,x:{w:"sawtooth",fc:2400},on:[0,1,1,0]},{v:"strings",p:[12,_,12,15,_,14,12,_,12,_,17,_,15,14,13,14],d:1.1,g:.045,h:1},
  {v:"pad",ch:[0,2,4],b:2,g:.010},{v:"kick",p:[X,_,_,X,_,_,X,_,X,_,_,X,_,_,X,_],g:.64},{v:"snare",p:[_,_,_,_,X,_,_,X,_,_,_,_,X,_,_,_],g:.30},{v:"hat",p:[X,X,X,X,X,X,X,X,X,X,X,X,X,X,X,X],g:.055},{v:"choir",ch:[0,4],b:2,g:.016,o:1,h:2},{v:"tom",p:[_,_,_,_,_,_,_,_,_,_,_,_,_,X,X,X],g:.30,f:88,on:[0,0,0,1]}]},
combat_under:{trim:3.5,bpm:124,root:73.42,sc:"phr",ch:[0,0,1,0],parts:[
  {v:"bass",p:[0,_,0,0,_,0,0,_,0,_,0,0,_,1,0,_],d:1,g:.32,x:{fc:420,q:6,sub:1}},{v:"tank",p:[_,_,_,_,X,_,_,_,_,_,_,_,X,_,_,X],g:.11,f:174},{v:"rim",p:[_,_,X,_,_,X,_,_,_,_,X,_,_,X,_,_],g:.11},{v:"kick",p:[X,_,_,_,_,_,X,_,X,_,_,X,_,_,_,_],g:.62},
  {v:"pluck",p:[7,_,_,8,_,_,7,_,_,_,4,_,_,3,1,_],o:1,d:1.4,g:.055,x:{w:"sawtooth",fc:1500,echo:.5},on:[0,1,1,1]},{v:"choir",ch:[0,1],b:2,g:.015,o:1,h:1},{v:"hat",p:[_,_,X,_,_,_,X,_,_,_,X,_,_,_,X,_],g:.07}]},
ending:{trim:3,bpm:76,root:110,sc:"min",ch:[0,-4,3,-2],parts:[
  {v:"ep",p:[0,_,2,_,4,_,7,_,4,_,2,_,0,_,_,_],o:1,d:5,g:.060},{v:"sub",p:[0,_,_,_,_,_,_,_,_,_,_,_,_,_,_,_],d:14,g:.24},{v:"pad",ch:[0,2,4,7],b:1,g:.014},{v:"bell",p:[_,_,_,_,_,_,_,_,14,_,_,_,11,_,_,_],d:8,g:.030,on:[0,1,1]},{v:"choir",ch:[0,4],b:2,g:.012,o:1,on:[0,0,1]},{v:"kick",p:[X,_,_,_,_,_,_,_,_,_,_,_,_,_,_,_],g:.30,on:[0,0,1,1]}]}
};
/* the Static writes her own part */
(function(){var c=[0,1,6,11,13,18,6,1],g=T["static"].parts[3],p=[];for(var i=0;i<64;i++)p.push(prand(i*3+1)<.42?c[Math.floor(prand(i*7+2)*8)]:_);g.p=p;})();

/* ---------- the balance: drums and hiss step back, tunes step forward ---------- */
var MIX={kick:.62,kick808:.66,snare:.70,clap:.72,hat:.55,open:.55,shaker:.55,guira:.62,rim:.75,tom:.80,tank:1,bass:.85,sub:.85,pluck:1.55,bell:1.6,ep:1.5,nylon:1.45,squeeze:1.35,organ:1.2,horn:1.3,pad:1.75,choir:1.7,strings:1.5,swell:.45,glitch:.55};

/* ---------- sequencer: writes one 16th into the render ---------- */
function step(d,n,t,h){
  var len=60/d.bpm/4,bar=Math.floor(n/16),s=n%16,q=n%64,chd=d.ch[bar%d.ch.length],sc=SC[d.sc||"min"],block=Math.floor(bar/4);
  if(d.swing&&s%2)t+=len*d.swing;
  for(var i=0;i<d.parts.length;i++){var p=d.parts[i];
    if((p.h||0)>h)continue;if(p.on&&!p.on[block%p.on.length])continue;
    var hz=function(deg){var sm=d.raw?deg:(p.abs?semi(sc,deg):chd+semi(sc,deg));return d.root*Math.pow(2,(sm+12*(p.o||0))/12);},du=(p.d||1)*len,g=p.g*(MIX[p.v]||1),hum=1+.10*(prand(q*13+i*7)-.5);
    if(p.ch&&p.v!=="squeeze"){if(s===0&&bar%(p.b||1)===0)for(var k=0;k<p.ch.length;k++)V[p.v](t+k*(p.v==="ep"?.014:0),hz(p.ch[k]),p.d?du:len*16*(p.b||1),g,p.x);continue;}
    if(!p.p)continue;var x=p.p[n%p.p.length];if(x===_||x===undefined)continue;
    if(p.v==="squeeze"&&p.ch){for(k=0;k<p.ch.length;k++)V.squeeze(t,hz(p.ch[k]),du,g);continue;}
    V[p.v](t,p.f||(/^(kick|snare|clap|hat|open|shaker|guira|rim|swell)$/.test(p.v)?0:hz(x)),du,g*hum,p.x);
    if(p.also)for(k=0;k<p.also.length;k++)V[p.v](t+.012*(k+1),hz(x+p.also[k]),du,g*.8,p.x);
  }
}
/* four bars are one block. Blocks with the same instruments in them are the same recording */
var TAIL=3.4;
function blockLen(d){return Math.round(64*60/d.bpm/4*SR)/SR;}
function sig(d,h,n){var s="";d.parts.forEach(function(p,i){if((p.h||0)<=h&&(!p.on||p.on[n%p.on.length]))s+=i+".";});return s;}
function block(name,h,n,pri){var d=T[name],len=60/d.bpm/4,secs=blockLen(d);
  return want("m|"+name+"|"+sig(d,h,n),pri,"music",{ch:2,secs:secs+TAIL,stage:studio(d),build:function(i){for(var s=0;s<16;s++)step(d,n*64+i*16+s,(i*16+s)*len,h);return i<3;},
    post:function(b){return trimmed(b,.0002);}});}

/* ---------- transport ---------- */
var cur=null,wantName=null,heatWant=0,token=0,heatT=0;
function audible(){return !muted&&musicOn;}
function lay(st,buf,at,off,fade){var s=live.createBufferSource(),g=live.createGain();s.buffer=buf;s.connect(g);g.connect(st.g);if(fade){g.gain.value=0;g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(1,at+fade);}s.start(at,off||0);s.onended=function(){try{g.disconnect();}catch(e){}};return{s:s,g:g};}
function feed(st){if(st!==cur||st.wait||st.next-live.currentTime>2.5)return;st.wait=true;
  block(st.name,st.h,st.n,3).then(function(b){st.wait=false;if(st!==cur)return;var at=Math.max(st.next,live.currentTime+.05);st.now=lay(st,b,at);st.at=at;st.was=st.n;st.next=at+st.len;st.n++;block(st.name,st.h,st.n,2);},function(){st.wait=false;});}
function kill(st,f){if(!st)return;clearInterval(st.timer);glide(st.g.gain,0,f);setTimeout(function(){try{st.g.disconnect();}catch(e){}},f*1000+200);}
function roll(name){var t=++token,quick=name.indexOf("combat")===0,h=heatWant;
  block(name,h,0,4).then(function(b){if(t!==token||!audible())return;kill(cur,quick?.5:1.6);
    var st=cur={name:name,h:h,n:1,len:blockLen(T[name]),g:knob(0,L.music),wait:false},at=live.currentTime+.06;glide(st.g.gain,1,quick?.2:1.4);st.now=lay(st,b,at);st.at=at;st.was=0;st.next=at+st.len;st.timer=setInterval(function(){feed(st);},400);block(name,h,1,2);});}
/* more or less storm in the same song: the other version of these four bars takes over on the next bar line */
function reheat(){var st=cur,h=heatWant;if(!st||st.h===h||st.name!==wantName)return;var d=T[st.name];if(sig(d,st.h,st.was)===sig(d,h,st.was)&&sig(d,st.h,st.was+1)===sig(d,h,st.was+1)){st.h=h;return;}
  block(st.name,h,st.was,4).then(function(){if(st!==cur||heatWant!==h)return;var bar=st.len/4,t=live.currentTime+.12,k=Math.ceil((t-st.at)/bar);st.h=h;if(k>=4||k<0||st.wait)return;
    block(st.name,h,st.was,4).then(function(b){if(st!==cur)return;var at=st.at+k*bar,old=st.now;if(at<live.currentTime+.02)return;st.now=lay(st,b,at,k*bar,.05);old.g.gain.setValueAtTime(1,at);old.g.gain.linearRampToValueAtTime(0,at+.5);});});}

var MUSIC={
  play:function(name){if(!T[name]||!ensure())return false;if(wantName===name)return true;wantName=name;if(audible())roll(name);return true;},
  stop:function(){token++;wantName=null;kill(cur,1.5);cur=null;},
  heat:function(h){heatWant=Math.max(0,Math.min(3,h|0));clearTimeout(heatT);heatT=setTimeout(reheat,80);},
  duck:function(v,s){if(live)glide(L.duck.gain,v,s||.8);},
  warm:function(name,h){if(T[name]&&audible()&&ensure())block(name,h||0,0,1);},
  setMuted:function(m){muted=!!m;if(live)glide(L.out.gain,muted?0:.9,.2);wake();},
  setOn:function(v){musicOn=!!v;if(live)glide(L.music.gain,musicOn?1:0,.3);wake();},
  isMuted:function(){return muted;},current:function(){return wantName;},tracks:function(){return Object.keys(T);},
  health:function(){try{var p=live.playbackStats;return p?{drops:p.underrunEvents|0,secs:Math.round(live.currentTime)}:null;}catch(e){return null;}},
  _block:function(n,h,k){ensure();return block(n,h,k,4);},_shelf:function(){return{mb:full/1e6,items:Object.keys(shelf).length};},_T:T,_playing:function(){return cur&&cur.name;}
};
/* switched off means off: nothing plays and nothing renders */
function wake(){if(!audible()){token++;kill(cur,.3);cur=null;}else if(wantName&&!cur&&live)roll(wantName);BED._wake();}

/* ---------- weather & rooms ----------
   Built for a small speaker: soft and round, well under the music. No hiss, and no clicking drops. Both turn into static on a phone. */
function pair(to){var m=ctx.createChannelMerger(2);m.connect(to);return[0,1].map(function(k){var g=G(1);g.connect(m,0,k);return g;});}
function sway(p,by,hz,ph){var o=ctx.createOscillator();o.frequency.value=hz;o.connect(G(by,p));o.start(0);return o;}
function hush(D,hz,v,deep){pair(DEST).forEach(function(to,k){var s=ctx.createBufferSource();s.buffer=noise;s.loop=true;s.playbackRate.value=k?1.03:.96;var g=G(v,to);s.connect(flt("lowpass",hz,.5,flt("lowpass",hz*1.5,.5,g)));sway(g.gain,v*(deep||.1),.09+.05*k);s.start(0,k*.9);});}
function gust(D,hz,q,v){pair(DEST).forEach(function(to,k){var s=ctx.createBufferSource();s.buffer=noise;s.loop=true;s.playbackRate.value=k?.93:1.05;var g=G(v,to),f=flt("bandpass",hz,q,flt("lowpass",hz*2.4,.5,g));s.connect(f);sway(g.gain,v*.55,.11+.06*k);sway(f.frequency,hz*.28,.07+.04*k);s.start(0,k*.7+.2);});}
function drops(D,rate,lo,hi,v,len,room){var to=pair(DEST),t=.02;while(t<D-len-.05){var f=lo*Math.pow(hi/lo,Math.random()),g=env(t,.005,v*(.3+.7*Math.pow(Math.random(),2)),len*(.7+.6*Math.random()),room?SEND:to[Math.random()<.5?0:1]),o=osc("sine",f,t,len*1.3,g);o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f*1.3,t+len*.8);t+=-Math.log(1-Math.random())/rate;}}
var SKY={
  rain:function(D){hush(D,700,.042,.15);drops(D,6,480,1150,.016,.07);},
  roof:function(D){hush(D,420,.062,.15);drops(D,9,210,520,.030,.06);},
  drip:function(D){hush(D,130,.060,.25);drops(D,.8,620,1500,.030,.10,1);},
  wind:function(D){gust(D,300,.8,.075);gust(D,520,1.4,.014);},
  gale:function(D){gust(D,250,.7,.150);gust(D,480,1.1,.035);hush(D,520,.030,.3);},
  channel:function(D){hush(D,110,.110,.35);gust(D,380,.7,.012);[2.1,6.4].forEach(function(t){V.tank(t,392,1,.012);});},
  hum:function(D){[60,120,180].forEach(function(f,i){osc("sine",f,0,D,G(.016/(1+i*1.5),DEST));});}
};
var bedWant="off",bedCur=null,bedTok=0,LOOP=11,SEAM=2;
function bake(n,pri){return want("b|"+n,pri,"small",{ch:2,secs:LOOP+SEAM,stage:booth(true,true),build:function(){SKY[n](LOOP+SEAM);return false;},post:looped(LOOP,SEAM)});}
function strike(b,f){if(!b)return;glide(b.g.gain,0,f);setTimeout(function(){try{b.s.stop();b.g.disconnect();}catch(e){}},f*1000+200);}
function hang(){var n=bedWant,t=++bedTok;if(n==="off"||muted||!bedOn){strike(bedCur,1.8);bedCur=null;return;}
  bake(n,3).then(function(b){if(t!==bedTok)return;strike(bedCur,2.2);var s=live.createBufferSource(),g=knob(0,L.bed);s.buffer=b;s.loop=true;s.connect(g);s.start(0,Math.random()*LOOP);glide(g.gain,1,2.6);bedCur={s:s,g:g,n:n};},function(){});}
var BED={set:function(n){if(!SKY[n])n="off";if(n===bedWant)return;if(n!=="off"&&!ensure())return;bedWant=n;hang();},
  warm:function(n){if(SKY[n]&&bedOn&&!muted&&ensure())bake(n,1);},current:function(){return bedWant;},
  setOn:function(v){bedOn=!!v;if(live)glide(L.bed.gain,bedOn?1:0,.4);BED._wake();},_wake:function(){if(live&&(muted||!bedOn?bedCur:!bedCur&&bedWant!=="off"))hang();},_bake:function(n){ensure();return bake(n,4);},_names:Object.keys(SKY)};

/* ---------- the hum under her: one second, drawn once, looped ---------- */
var humO=null,humB=null;
var HUM={on:function(v){if(muted||!ensure())return;if(!humB){humB=live.createBuffer(1,SR,SR);var d=humB.getChannelData(0),P=[[60,1],[120,.40],[180,.18],[300,.05]];for(var i=0;i<SR;i++){var x=0;for(var k=0;k<4;k++)x+=P[k][1]*Math.sin(2*Math.PI*P[k][0]*i/SR);d[i]=x;}}
    if(!humO){humO=live.createBufferSource();humO.buffer=humB;humO.loop=true;humO.connect(L.hum);humO.start();}glide(L.hum.gain,v||.045,1.1);},
  off:function(){if(!live||!humO)return;var o=humO;humO=null;glide(L.hum.gain,0,1.2);setTimeout(function(){try{o.stop();o.disconnect();}catch(e){}},1400);}};

/* ---------- her voice ----------
   Some phones (iPhones above all) only let a tap start a sound, and she speaks a moment after the tap.
   So the first tap opens two players with a breath of silence, and every line of hers reuses them. */
var vEl=null,vPool=[],vn=0,vt=0;
function unlock(){if(vPool.length||!W.Audio)return;var u="data:audio/wav;base64,"+btoa("RIFF\xb4\x01\x00\x00WAVEfmt \x10\x00\x00\x00\x01\x00\x01\x00\x40\x1f\x00\x00\x40\x1f\x00\x00\x01\x00\x08\x00data\x90\x01\x00\x00"+new Array(401).join("\x80"));
  for(var i=0;i<2;i++){var a=new Audio();a.preload="auto";a.src=u;vPool.push(a);try{var p=a.play();if(p&&p.catch)p.catch(function(){});}catch(e){}}}
if(W.document&&document.addEventListener)document.addEventListener("click",unlock,{capture:true,once:true});
var VOICE={play:function(url,vol){VOICE.stop();return new Promise(function(res,rej){
    if(muted||!W.Audio){rej();return;}unlock();var a=vPool[vn++%2],t=++vt,lost=function(){if(t===vt)vEl=null;rej();};
    clearInterval(a._fade);a.onerror=a.onplaying=a.onended=null;a.pause();a.src=url;a.volume=Math.min(1,vol==null?1:vol);vEl=a;
    a.onerror=lost;a.onplaying=function(){res(a.duration||0);};a.onended=function(){if(t!==vt)return;vEl=null;if(VOICE.onend)VOICE.onend();};
    var p=a.play();if(p&&p.catch)p.catch(lost);});},
  stop:function(){if(!vEl)return;var a=vEl,n=0;vEl=null;vt++;a.onended=a.onerror=null;a._fade=setInterval(function(){a.volume=Math.max(0,a.volume-.18);if(++n>6){clearInterval(a._fade);a.pause();}},22);},
  speaking:function(){return !!vEl;},onend:null};

/* ---------- one-shots: [recipe, seconds, uses the room]. Rendered in quiet moments, or the first time they are asked for ---------- */
function bl(t,f,d,w,v,to,at){t+=at||0;var g=env(t,.002,v,d),o=osc(w||"sine",f,t,d,g);if(to){o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(to,t+d);}return o;}
function nh(t,d,type,f,q,v,to){var g=env(t,.001,v,d),b=ctx.createBiquadFilter();b.type=type;b.Q.value=q||.7;b.frequency.setValueAtTime(f,t);if(to)b.frequency.exponentialRampToValueAtTime(to,t+d);b.connect(g);nz(t,d,b);return g;}
var RECIPES={
  metroStep:[function(t){bl(t,109,.13,"sine",.09,48);nh(t+.026,.16,"bandpass",820,1,.08,210);},.4],
  metroShift:[function(t){bl(t,146,.45,"sine",.085,587);bl(t+.07,440,.44,"triangle",.045,220);},.7],
  metroPing:[function(t){for(var i=0;i<3;i++)bl(t+i*.14,880,.24,"sine",.08/(1+i*2),876);},.7],
  metroNear:[function(t){for(var i=0;i<3;i++)bl(t+i*.08,1320,.16,"sine",.075/(1+i*2),1316);},.5],
  uiHover:[function(t){bl(t,2100,.035,"sine",.05);},0.6],
  land:[function(t,w){bl(t,64,.16,"sine",.10*(w||1),38);nh(t,.03,"lowpass",420,.5,.030*(w||1));bl(t,230,.08,"triangle",.035*(w||1),140);},0.6],
  dice:[function(t){for(var i=0;i<6;i++)nh(t+i*.055+.02*Math.random(),.03,"bandpass",1400+1500*Math.random(),5,.40);bl(t+.36,560,.07,"triangle",.14,330);bl(t+.36,180,.07,"triangle",.09,120);},0.9],
  hit:[function(t){nh(t,.14,"lowpass",1500,.6,.34,300);bl(t,135,.20,"sine",.36,46);nh(t,.06,"bandpass",1050,.8,1.7,480);bl(t,520,.10,"triangle",.42,150);},0.6],
  volt:[function(t){for(var i=0;i<5;i++)nh(t+i*.026,.03,"bandpass",2200+3200*Math.random(),6,.62);bl(t,920,.22,"sawtooth",.16,70);bl(t,96,.24,"sine",.24,44);},0.7],
  humhit:[function(t){bl(t,60,.7,"sine",.34,58);bl(t,62.5,.7,"sine",.26);bl(t,360,.5,"triangle",.16,355);bl(t,540,.45,"triangle",.11,532);bl(t,720,.3,"sine",.06,708);},1.2],
  miss:[function(t){nh(t,.26,"bandpass",3300,1.6,.95,480);},0.6],
  crit:[function(t){nh(t,.20,"lowpass",2600,.6,.40,240);bl(t,150,.30,"sine",.42,38);bl(t+.02,1568,.28,"square",.045);bl(t+.06,2093,.34,"square",.035);},0.8],
  seam:[function(t){nh(t,.09,"highpass",3600,1,.42);bl(t,1244,.12,"square",.14,622);},0.6],
  split:[function(t){nh(t,.42,"highpass",1500,.7,.26,5200);bl(t,622,.36,"sawtooth",.08,78);bl(t,52,.5,"sine",.40,36);for(var i=0;i<4;i++)nh(t+.05+i*.05,.03,"bandpass",3000+900*i,7,.2);},1.2],
  windup:[function(t){var g=env(t,.5,.11,.72),o=osc("sawtooth",70,t,.72,flt("lowpass",900,3,g));o.frequency.setValueAtTime(58,t);o.frequency.exponentialRampToValueAtTime(230,t+.66);},1.0],
  guard:[function(t){bl(t,210,.16,"triangle",.16,150);bl(t,640,.12,"triangle",.24,430);nh(t,.06,"bandpass",900,2,.95);},0.6],
  fall:[function(t){bl(t,1800,.42,"sine",.07,40);bl(t,90,.6,"sine",.28,30);nh(t+.05,.4,"lowpass",900,.7,.13,120);},1.0],
  tick:[function(t){nh(t,.018,"bandpass",2900,9,.46);bl(t,1450,.03,"sine",.04);},0.6],
  tick7:[function(t){for(var i=0;i<7;i++){nh(t+i*.085,.02,"bandpass",2500+140*i,9,.24+.05*i);bl(t+i*.085,1200+70*i,.03,"sine",.03+.006*i);}bl(t+.62,58,1.1,"sine",.30,56);bl(t+.62,348,.9,"triangle",.07,336);},2.1],
  ask:[function(t){bl(t,56,1.9,"sine",.34,54);bl(t,112.4,1.6,"sine",.10);nh(t,.9,"bandpass",240,1.2,.07,90);bl(t,336,1.6,"sine",.06,324);bl(t,504,1.2,"sine",.03,486);},2.3],
  heard:[function(t){[220,277.2,329.6,440].forEach(function(f,i){V.bell(t+i*.10,f*2,1.5,.028);});bl(t,55,.9,"sine",.2);},2.9,1],
  levelup:[function(t){[523.25,659.25,783.99,1046.5].forEach(function(f,i){V.bell(t+i*.10,f,.8,.034);});},2.6,1],
  repUp:[function(t){bl(t,660,.12,"sine",.05);bl(t,990,.20,"sine",.05,0,.10);},0.6],
  repDown:[function(t){bl(t,330,.16,"triangle",.10,220);bl(t,220,.24,"triangle",.10,138,.12);bl(t,660,.14,"sine",.035,440);bl(t,440,.2,"sine",.035,276,.12);},0.6],
  glitch:[function(t){for(var i=0;i<8;i++)bl(t,180+Math.random()*3000,.028,"square",.034,0,i*.04);nh(t,.22,"lowpass",3000,.7,.09);},0.8],
  doorSlam:[function(t){bl(t,74,.42,"sine",.42,33);nh(t,.22,"lowpass",520,.7,.34);nh(t,.10,"bandpass",760,.8,.55,300);},0.8],
  cashRegister:[function(t){bl(t,987.8,.10,"square",.030);bl(t,1318.5,.42,"square",.030,0,.10);nh(t+.10,.05,"highpass",5000,1,.05);},0.9],
  stim:[function(t){nh(t,.10,"highpass",5200,1,.10);bl(t+.06,440,.5,"sine",.08,880);bl(t+.12,660,.46,"sine",.045,1320);},1.0],
  paper:[function(t){nh(t,.09,"bandpass",3400,.8,.10,5200);nh(t+.07,.07,"bandpass",4200,.8,.06);},0.6],
  zip:[function(t){for(var i=0;i<14;i++)nh(t+i*.014,.012,"bandpass",2600+110*i,6,.11);},0.6],
  equip:[function(t){nh(t,.04,"bandpass",2200,4,.42);bl(t+.03,340,.07,"triangle",.09,240);bl(t+.03,170,.09,"triangle",.13,120);},0.6],
  bowl:[function(t){V.tank(t,880,1,.035);bl(t+.02,190,.1,"triangle",.08);},2.6,1],
  join:[function(t){[293.7,370,440,587.3].forEach(function(f,i){V.nylon(t+i*.075,f,1.3,.048);});},1.9],
  rat:[function(t){bl(t,2600,.05,"sine",.06,3500);bl(t,2900,.06,"sine",.05,2300,.08);},0.6],
  cat:[function(t){var g=env(t,.05,.07,.34),o=osc("sawtooth",520,t,.34,flt("bandpass",1200,3,g));o.frequency.setValueAtTime(480,t);o.frequency.linearRampToValueAtTime(720,t+.12);o.frequency.linearRampToValueAtTime(430,t+.33);},0.6],
  hound:[function(t){for(var i=0;i<2;i++){var a=t+i*.16,g=env(a,.006,.18,.11),o=osc("sawtooth",230,a,.11,flt("bandpass",620,1.6,g));o.frequency.exponentialRampToValueAtTime(120,a+.1);}},0.6],
  crow:[function(t){for(var i=0;i<2;i++){var a=t+i*.22,g=env(a,.01,.09,.16);osc("sawtooth",560-40*i,a,.16,flt("bandpass",1500,2.5,g));nh(a,.15,"bandpass",1700,2,.07);}},0.8],
  thunder:[function(t){nh(t,2.6,"lowpass",210,.6,.42,60);nh(t,.12,"lowpass",1800,.5,.10,200);nh(t+.04,1.5,"lowpass",760,.5,.16,180);},3.0]
};
var SFX={},ORDER=Object.keys(RECIPES);
function cook(n,pri){var r=RECIPES[n];return want("s|"+n,pri,"small",{ch:r[2]?2:1,secs:r[1]+(r[2]?1.2:0)+.1,stage:booth(!!r[2]),build:function(){r[0](.003,1);return false;},post:trimmed});}
ORDER.forEach(function(n){SFX[n]=function(v){if(muted||!ensure()||live.state!=="running")return;var go=function(b){shoot(b,typeof v==="number"?v:1,L.sfx,.97+.06*Math.random());},b=have("s|"+n),t=live.currentTime;
  if(b)go(b);else cook(n,4).then(function(x){if(live.currentTime-t<.3)go(x);},function(){});};}); /* a late sound is worse than none */
/* there is no typing sound any more: on a phone speaker, eighteen ticks a second are static */

/* get ready early: the title's music and weather while the page opens, the small sounds just after */
function early(){if(muted||!ensure())return;MUSIC.warm("neon_rain");BED.warm("rain");ORDER.forEach(function(n){cook(n,0);});}


/* the first real tap starts the sound. Then it goes silent with the screen */
if(W.document&&document.addEventListener){document.addEventListener("click",function(){if(!muted)ensure();},true);
  document.addEventListener("visibilitychange",function(){if(!live)return;try{if(document.hidden){live.suspend();if(vEl)vEl.pause();}else{live.resume();if(vEl)vEl.play().catch(function(){});}}catch(e){}});
  if(document.readyState==="complete")setTimeout(early,300);else W.addEventListener("load",function(){setTimeout(early,300);});}

W.MUSIC=MUSIC;W.SFX=SFX;W.BED=BED;W.HUM=HUM;W.VOICE=VOICE;W.__nxAudio=ensure;SFX._cook=function(n){ensure();return cook(n,4);};SFX._names=ORDER;
if(typeof module!=="undefined"&&module.exports)module.exports={MUSIC:MUSIC,SFX:SFX,TRACKS:T};
})();
