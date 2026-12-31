/** Original synthesized cues and subtle lounge music. No external sound assets, network requests or autoplay. */
export type AudioSettings={muted:boolean;volume:number;ambient:boolean;music:boolean};
export const AUDIO_DEFAULTS:AudioSettings={muted:false,volume:.55,ambient:true,music:true};
const KEY="aurelia-audio-v1";
export function normalizeAudioSettings(value:unknown):AudioSettings{
 const v=value as Partial<AudioSettings>|null;
 return {
  muted:typeof v?.muted==="boolean"?v.muted:AUDIO_DEFAULTS.muted,
  ambient:typeof v?.ambient==="boolean"?v.ambient:AUDIO_DEFAULTS.ambient,
  music:typeof v?.music==="boolean"?v.music:AUDIO_DEFAULTS.music,
  volume:typeof v?.volume==="number"&&Number.isFinite(v.volume)?Math.max(0,Math.min(1,v.volume)):AUDIO_DEFAULTS.volume,
 };
}
export function readAudioSettings():AudioSettings{
 try{return normalizeAudioSettings(JSON.parse(window.localStorage.getItem(KEY)||"null"));}catch{return {...AUDIO_DEFAULTS};}
}
let settings=readAudioSettings();
let ctx:AudioContext|null=null,master:GainNode|null=null;
let ambient:{source:AudioBufferSourceNode;gain:GainNode;filter:BiquadFilterNode}|null=null;
let musicBus:BiquadFilterNode|null=null;
let musicTimer:number|null=null;
let musicStep=0;
let musicAllowed=false;
let noise:AudioBuffer|null=null;
let ambientLevel=0;
const last=new Map<string,number>();
// Warm pentatonic lounge progression (Cmaj9 -> Fmaj7 -> Am7 -> G6)
const MUSIC_CHORDS:readonly (readonly number[])[]=[
 [261.63,329.63,392.0,493.88,587.33],
 [174.61,220.0,261.63,329.63,392.0],
 [220.0,261.63,329.63,392.0,493.88],
 [196.0,246.94,293.66,329.63,392.0],
];
const MELODY_PATTERN:readonly number[]=[1,3,2,-1,4,2,3,-1,1,2,4,-1,3,2,1,-1];
function updateMaster(){
 if(!ctx||!master)return;
 master.gain.setTargetAtTime(settings.muted?0:settings.volume,ctx.currentTime,.025);
}
export function setAudioSettings(next:AudioSettings){
 settings=normalizeAudioSettings(next);
 try{window.localStorage.setItem(KEY,JSON.stringify(settings));}catch{/* storage unavailable */}
 updateMaster();syncAmbient();syncMusic();
}
export function unlockAudio(){
 if(typeof window==="undefined")return;
 try{
  const Ctx=window.AudioContext||(window as unknown as {webkitAudioContext?:typeof AudioContext}).webkitAudioContext;
  if(!Ctx)return;
  if(!ctx){
   ctx=new Ctx();master=ctx.createGain();master.gain.value=settings.muted?0:settings.volume;
   const limiter=ctx.createDynamicsCompressor();limiter.threshold.value=-16;limiter.ratio.value=5;
   master.connect(limiter);limiter.connect(ctx.destination);
  }
  if(ctx.state==="suspended")void ctx.resume().then(()=>{syncAmbient();syncMusic();}).catch(()=>{});
  else{syncAmbient();syncMusic();}
 }catch{/* Unsupported audio must not interrupt gameplay. */}
}
function noiseBuffer(c:AudioContext){
 if(noise)return noise;
 noise=c.createBuffer(1,Math.floor(c.sampleRate*1.5),c.sampleRate);
 const data=noise.getChannelData(0);let x=12345,previous=0;
 for(let i=0;i<data.length;i++){x=(Math.imul(x,1664525)+1013904223)|0;previous=.88*previous+.12*(x/2147483648);data[i]=previous;}
 return noise;
}
function ready(){return !!ctx&&ctx.state==="running"&&!!master&&!settings.muted&&settings.volume>0;}
function cue(key:string,gap:number,play:(c:AudioContext,out:GainNode,t:number)=>void){
 if(!ready()||!ctx||!master)return;
 const t=ctx.currentTime;if(t-(last.get(key)??-Infinity)<gap)return;last.set(key,t);
 try{play(ctx,master,t);}catch{/* audio fallback */}
}
function tone(c:AudioContext,out:AudioNode,t:number,freq:number,end:number,duration:number,level:number,type:OscillatorType="sine"){
 const osc=c.createOscillator(),gain=c.createGain();osc.type=type;
 osc.frequency.setValueAtTime(freq,t);osc.frequency.exponentialRampToValueAtTime(end,t+duration);
 gain.gain.setValueAtTime(.0001,t);gain.gain.linearRampToValueAtTime(level,t+Math.min(.015,duration/3));gain.gain.exponentialRampToValueAtTime(.0001,t+duration);
 osc.connect(gain);gain.connect(out);osc.onended=()=>{osc.disconnect();gain.disconnect();};
 osc.start(t);osc.stop(t+duration+.01);
}
function texture(c:AudioContext,out:AudioNode,t:number,freq:number,duration:number,level:number){
 const src=c.createBufferSource(),filter=c.createBiquadFilter(),gain=c.createGain();
 src.buffer=noiseBuffer(c);filter.type="bandpass";filter.frequency.value=freq;filter.Q.value=.8;
 gain.gain.setValueAtTime(level,t);gain.gain.exponentialRampToValueAtTime(.0001,t+duration);
 src.connect(filter);filter.connect(gain);gain.connect(out);src.onended=()=>{src.disconnect();filter.disconnect();gain.disconnect();};
 src.start(t);src.stop(t+duration+.01);
}
export function blip(freq=540){cue("blip",.075,(c,o,t)=>tone(c,o,t,freq,freq*.9,.09,.04));}
export function soundClick(){cue("click",.065,(c,o,t)=>{tone(c,o,t,460,180,.055,.047,"triangle");texture(c,o,t,1600,.045,.045);});}
export function soundCash(){cue("cash",.24,(c,o,t)=>{[784,1046,1318].forEach((f,i)=>tone(c,o,t+i*.045,f,f*.998,.24,.055));texture(c,o,t,2400,.065,.028);});}
export function soundSuccess(){cue("success",.4,(c,o,t)=>{[392,494,587,784].forEach((f,i)=>tone(c,o,t+i*.07,f,f,.38,.045,"triangle"));});}
export function soundLevelUp(){cue("level",.4,(c,o,t)=>{[440,554,659,880].forEach((f,i)=>tone(c,o,t+i*.065,f,f,.3,.045));});}
export function soundWarning(){cue("warning",.65,(c,o,t)=>{tone(c,o,t,340,270,.14,.045,"triangle");tone(c,o,t+.13,240,220,.19,.04);});}
export function soundBuild(){cue("build",.28,(c,o,t)=>{texture(c,o,t,410,.13,.16);tone(c,o,t,145,78,.17,.08,"triangle");tone(c,o,t+.12,392,420,.15,.035);});}
export function soundInstall(){cue("install",.28,(c,o,t)=>{texture(c,o,t,1850,.075,.09);tone(c,o,t,260,175,.12,.065,"triangle");tone(c,o,t+.1,660,700,.16,.038);});}
export function soundTransfer(){cue("transfer",.35,(c,o,t)=>{texture(c,o,t,750,.23,.09);tone(c,o,t+.08,330,440,.17,.035);});}
// M5.4c — Dedicated synthesized cues for partnerships, prototyping, own-product launches, strategic dilemmas and milestones.
export function soundPartnership(){cue("partnership",.45,(c,o,t)=>{[330,440,554.37,659.25].forEach((f,i)=>tone(c,o,t+i*.075,f,f,.34,.042,"triangle"));texture(c,o,t+.08,2100,.08,.024);});}
export function soundPrototype(){cue("prototype",.35,(c,o,t)=>{tone(c,o,t,523.25,523.25,.14,.04,"sine");tone(c,o,t+.08,659.25,783.99,.22,.042,"triangle");texture(c,o,t+.06,1800,.05,.022);});}
export function soundLaunch(){cue("launch",.6,(c,o,t)=>{[392,493.88,587.33,783.99,987.77].forEach((f,i)=>tone(c,o,t+i*.065,f,f*1.003,.42,.048,"triangle"));texture(c,o,t+.15,2800,.14,.025);});}
export function soundDecision(){cue("decision",.8,(c,o,t)=>{tone(c,o,t,440,440,.22,.045,"triangle");tone(c,o,t+.16,329.63,329.63,.3,.04,"sine");});}
export function soundMilestone(){cue("milestone",.6,(c,o,t)=>{[523.25,659.25,783.99,1046.5].forEach((f,i)=>tone(c,o,t+i*.08,f,f,.44,.046,"sine"));});}
// TECH.7 — Dedicated synthesized cues for confirmed technology unlocks and mastery.
export function soundTechUnlock(revealedCount=0){cue("tech-unlock",.5,(c,o,t)=>{
 [523.25,659.25,783.99,1046.5].forEach((f,i)=>tone(c,o,t+i*.06,f,f*1.002,.32,.048,"triangle"));
 if(revealedCount>0){tone(c,o,t+.24,1318.51,1318.51,.28,.028,"sine");texture(c,o,t+.22,2900,.1,.02);}
});}
export function soundTechMastery(){cue("tech-mastery",.6,(c,o,t)=>{
 [440,554.37,659.25,880,1108.73].forEach((f,i)=>tone(c,o,t+i*.065,f,f*1.001,.44,i>=3?.032:.044,i%2?"triangle":"sine"));
 texture(c,o,t+.18,2600,.12,.022);
});}
export function setCampusAmbience(active:boolean,workload:number){
 ambientLevel=active?Math.min(1,Math.max(0,Number.isFinite(workload)?workload:0)):0;
 syncAmbient();
}
export function setCampusMusicActive(active:boolean){
 musicAllowed=active;
 syncMusic();
}
export function isCampusMusicPlaying():boolean{
 return musicTimer!==null;
}
function syncAmbient(){
 if(!ctx||!master||ctx.state!=="running")return;
 const level=settings.ambient&&!settings.muted?ambientLevel:0;
 if(level>0&&!ambient){
  const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain();
  source.buffer=noiseBuffer(ctx);source.loop=true;filter.type="lowpass";filter.frequency.value=220;gain.gain.value=0;
  source.connect(filter);filter.connect(gain);gain.connect(master);source.start();ambient={source,filter,gain};
 }
 if(ambient){
  ambient.gain.gain.setTargetAtTime(level*.12,ctx.currentTime,.2);
  ambient.filter.frequency.setTargetAtTime(170+level*240,ctx.currentTime,.25);
 }
}
function stopMusic(){
 if(typeof window!=="undefined"&&musicTimer!==null){
  window.clearInterval(musicTimer);
  musicTimer=null;
 }
}
function playMusicBeat(){
 if(!ctx||!master||ctx.state!=="running"||!settings.music||settings.muted||settings.volume<=0||!musicAllowed){
  stopMusic();
  return;
 }
 if(!musicBus){
  musicBus=ctx.createBiquadFilter();
  musicBus.type="lowpass";
  musicBus.frequency.value=1800;
  musicBus.Q.value=.6;
  musicBus.connect(master);
 }
 const chord=MUSIC_CHORDS[Math.floor(musicStep/4)%MUSIC_CHORDS.length]!;
 const t=ctx.currentTime;
 try{
  if(musicStep%4===0){
   // Warm mid-register chord pad + gentle bass root (audible on mobile speakers).
   tone(ctx,musicBus,t,chord[0]!,chord[0]!,2.8,.048,"sine");
   tone(ctx,musicBus,t+.06,chord[2]!,chord[2]!,2.6,.036,"sine");
   tone(ctx,musicBus,t+.02,chord[0]!/2,chord[0]!/2,2.4,.032,"sine");
  }
  // Gentle rotating pentatonic lounge pluck.
  const idx=MELODY_PATTERN[musicStep%MELODY_PATTERN.length]!;
  if(idx>=0){
   const note=chord[idx]!;
   const level=musicStep%2===0?.062:.044;
   tone(ctx,musicBus,t,note,note*.999,.62,level,"triangle");
  }
 }catch{/* audio fallback */}
 musicStep=(musicStep+1)%16;
}
function syncMusic(){
 if(typeof window==="undefined")return;
 const active=!!ctx&&ctx.state==="running"&&settings.music&&!settings.muted&&settings.volume>0&&musicAllowed;
 if(!active){stopMusic();return;}
 if(musicTimer===null){
  playMusicBeat();
  musicTimer=window.setInterval(playMusicBeat,750);
 }
}
export function releaseCampusAudio(){
 ambientLevel=0;
 musicAllowed=false;
 stopMusic();
 if(ambient){try{ambient.source.stop();}catch{/* already stopped */}ambient.source.disconnect();ambient.filter.disconnect();ambient.gain.disconnect();ambient=null;}
 if(musicBus){musicBus.disconnect();musicBus=null;}
}
