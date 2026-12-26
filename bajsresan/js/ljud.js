/* Ljud: röster ur v/, allt annat görs direkt i webbläsaren. */
const $=i=>document.getElementById(i),TAU=Math.PI*2,R=Math.random,sin=Math.sin,cos=Math.cos;
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t,rnd=(a,b)=>a+R()*(b-a),pick=a=>a[R()*a.length|0],mjuk=t=>t*t*(3-2*t);

/* ===== Anpassa för en kund: byt namn och färg här ===== */
const KUND={namn:'Ert vattenbolag',farg:'#1769c9'};

/* Repliker. Samma nyckel som ljudfilen. b_ Bosse, s_ servetten, t_ topsen, annars Rut. */
const RAD={
  dra:'Dra med tummen och fånga toapapper!',
  hoppa:'Papperet löser upp sig! Tryck för att hoppa!',
  peta:'Peta på servetten! Går den sönder?',
  petapapper:'Peta på toapappret! Vad händer nu?',
  valj:'Nu bestämmer du! Vad får spolas?',
  rut:'Hej, jag heter Rut! Tryck, tryck, tryck, så drar vi loss proppen!',
  xservett:'Våtservetten löser inte upp sig. Den ska i sopkorgen.',
  xtops:'Topsen kan fastna i rören. Den ska i sopkorgen.',
  xplaster:'Plåstret löser inte upp sig. Det ska i sopkorgen.',
  xpapper:'Toapapper löser upp sig i vatten. Det får spolas!',
  xkiss:'Kiss får spolas!',
  xbajs:'Bajs får spolas! Det tar reningsverket hand om.',
  xhar:'Hår trasslar ihop sig i rören. Det ska i sopkorgen.',
  xrondell:'Bomull löser inte upp sig. Den ska i sopkorgen.',
  minns:'Kommer du ihåg? Vilka tre får spolas?',
  ja:'Ja! Kiss, bajs och toapapper. Inget annat!',
  precis:'Precis! Det får spolas.',
  ratt:'Rätt! Den ska i sopkorgen.',
  valkommen:'Välkommen till reningsverket, Bosse!',
  galler:'Först kommer gallret. Dra bort allt skräp!',
  sand:'Sand och grus följer med i rören. Det är tungt och sjunker. Tryck på sanden!',
 sandbort:'Bra! Annars hade sanden slitit på våra pumpar!',
  bakterier:'Mina små bakterier äter upp smutsen. Tryck, så får de luft!',
  titta:'Titta! Nu får vattnet åka hem till naturen. Men drick det inte!',
  biogas:'Och Bosse då? Av det som blir kvar gör vi biogas. Den kan värma hus och driva bussar!',
  hemma:'Testa hemma! Lägg toapapper i en burk med vatten, och en våtservett i en annan. Skaka! Vad händer?',
  loser:'Toapapper löser upp sig i vatten. Det gör inte våtservetter!',
  alla:'Nu spolas inget skräp längre! Då kan vi dra loss proppen!',
  b_namn:'Jag heter Bosse. Bosse Bajs!',
  b_ursakta:'Oj! Ursäkta mig.',
  b_hjalp:'Hjääälp! Vad kul!',
  b_surf:'Toapapper! Världens bästa surfbräda!',
  b_flytta:'Flytta på dig!',
  b_inte:'Den löser inte upp sig!',
  b_later:'Vad är det som låter?',
  b_fast:'Nu sitter alla fast! Vem är det som spolar?',
  b_fri:'Jag är fri!',
  b_kittlas:'Hihi, det kittlas!',
  b_buss:'Nu hjälper jag bussen att köra! Tut, tut!',
  s_hej:'Hej. Jag är en våtservett.',
  s_nej:'Nej.',
  s_naha:'Nähä. Jag sitter bra här.',
  s_kittlas:'Hihi, det kittlas! Men jag stannar.',
  t_hej:'Tjena! Jag är en tops. Jag fastnade också.'
};

let ac,out,mus,dst,noiseB,on=true;const RAW={},BUF={};let vo=null,talkT=0,talker='';for(const k in RAD)RAW[k]=fetch('v/'+k+'.mp3').then(r=>r.ok?r.arrayBuffer():null).catch(()=>null);
try{on=localStorage.bajsljud!=='av'}catch{}
function audio(){if(!ac){try{ac=new(window.AudioContext||webkitAudioContext)}catch{return}
  out=ac.createGain();out.gain.value=on?.8:0;const c=ac.createDynamicsCompressor();out.connect(c);c.connect(ac.destination);mus=ac.createGain();mus.connect(out);dst=out;for(const k in RAW)if(!BUF[k])RAW[k].then(b=>b&&!BUF[k]&&ac.decodeAudioData(b.slice(0))).then(b=>{if(b)BUF[k]=b}).catch(()=>{});
  noiseB=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);const d=noiseB.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=R()*2-1}
  if(ac.state!=='running')ac.resume()}
function tone(f1,f2,dur,type='sine',vol=.3,at=0){if(!ac)return;const t=ac.currentTime+at,o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f1,t);o.frequency.exponentialRampToValueAtTime(f2,t+dur);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol,t+.008);g.gain.exponentialRampToValueAtTime(.0008,t+dur);o.connect(g);g.connect(dst);o.start(t);o.stop(t+dur+.02)}
function noise(dur,f1,f2,vol=.3,q=1,at=0){if(!ac)return;const t=ac.currentTime+at,s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();s.buffer=noiseB;s.loop=true;f.type='bandpass';f.Q.value=q;f.frequency.setValueAtTime(f1,t);f.frequency.exponentialRampToValueAtTime(f2,t+dur);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol,t+Math.min(.08,dur/4));g.gain.linearRampToValueAtTime(.0001,t+dur);s.connect(f);f.connect(g);g.connect(out);s.start(t,R());s.stop(t+dur+.02)}
function fart(dur=.35,p=95,vol=.5,at=0){if(!ac)return;const t=ac.currentTime+at,o=ac.createOscillator(),f=ac.createBiquadFilter(),g=ac.createGain();o.type='sawtooth';f.type='lowpass';f.frequency.value=rnd(500,1000);f.Q.value=7;
  o.frequency.setValueAtTime(p,t);g.gain.setValueAtTime(0,t);let k=0;while(k<dur){const u=k/dur,step=rnd(.018,.04);o.frequency.linearRampToValueAtTime(p*rnd(.82,1.25)*(1+.5*u*u),t+k);g.gain.linearRampToValueAtTime(vol*(1-u*u*.7),t+k+step*.4);g.gain.linearRampToValueAtTime(vol*.06,t+k+step);k+=step}
  g.gain.linearRampToValueAtTime(0,t+dur+.03);o.connect(f);f.connect(g);g.connect(out);o.start(t);o.stop(t+dur+.05)}
const plop=(v=1)=>{tone(190,760,.11,'sine',.5*v);tone(120,420,.09,'sine',.3*v,.05)},boing=()=>{tone(150,420,.12,'triangle',.4);tone(420,170,.22,'triangle',.3,.1);tone(170,300,.16,'triangle',.18,.3)},squeak=()=>tone(700,1500,.13,'triangle',.16),splash=()=>{noise(.5,1800,350,.4,.7);plop()},
 flush=()=>{noise(3.3,350,1100,.5,.6);noise(2.6,900,180,.4,1.5,1.3);for(let i=0;i<9;i++)tone(rnd(90,170),rnd(200,360),.1,'sine',.3,2.4+i*.13)},ding=n=>tone(523*2**([0,2,4,7,9,12,14,16][n%8]/12),523*2**([0,2,4,7,9,12,14,16][n%8]/12),.28,'triangle',.22),
 babble=(txt,p)=>{const n=Math.min(12,txt.length/3|0);for(let i=0;i<n;i++){const f=p*rnd(.8,1.3);tone(f,f*rnd(.8,1.3),.07,'square',.05,i*.075)}},
 fanfare=()=>[0,4,7,12,7,12].forEach((n,i)=>{const f=392*2**(n/12);tone(f,f,i>4?.6:.16,'square',.12,i*.13);tone(f/2,f/2,i>4?.6:.16,'triangle',.25,i*.13)});
/* röster: musiken dämpas medan någon pratar */
function tala(id){const b=BUF[id];try{vo?.stop()}catch{}vo=null;const l=b?b.duration:RAD[id].length*.065+.5;talkT=l;talker=id[1]==='_'?id[0]:'r';if(!ac||!b){if(ac)babble(RAD[id],talker==='r'?300:210);return l}
  const s=ac.createBufferSource(),g=ac.createGain();g.gain.value=1.5;s.buffer=b;s.connect(g);g.connect(out);s.start();vo=s;const t=ac.currentTime;mus.gain.cancelScheduledValues(t);mus.gain.setTargetAtTime(.35,t,.06);mus.gain.setTargetAtTime(1,t+l,.25);return l}
/* tuba-musik */
let beat=0,nextB=0,groove=0;setInterval(()=>{if(!ac||ac.state!=='running'||document.hidden||!groove)return;if(nextB<ac.currentTime)nextB=ac.currentTime+.05;while(nextB<ac.currentTime+.25){dst=mus;const at=nextB-ac.currentTime,s=beat%16,root=[0,0,5,7][(beat>>4)%4],f=n=>98*2**((root+n)/12);
  if(s%4===0)tone(f(s%8?7-12:0),f(s%8?7-12:0)*.97,.2,'triangle',.3,at);if(s%4===2){tone(f(16),f(16),.07,'square',.035,at);tone(f(19),f(19),.07,'square',.035,at)}
  const m=[12,-1,16,-1,19,16,-1,12,-1,14,-1,16,14,-1,7,-1][s];if(groove>1&&m>=0)tone(f(m+12),f(m+12),.12,'triangle',.09,at);nextB+=groove>1?.125:.15;beat++;dst=out}},90);
function setSnd(v){on=v;$('snd').setAttribute('aria-pressed',v);if(out)out.gain.value=v?.8:0;try{localStorage.bajsljud=v?'på':'av'}catch{}}setSnd(on);
$('snd').onclick=()=>{audio();setSnd(!on)};
document.addEventListener('visibilitychange',()=>{if(ac)document.hidden?ac.suspend():ac.resume()});

