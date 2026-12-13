function smooth(value) {
  const t=Math.min(1,Math.max(0,value));
  return t*t*(3-2*t);
}

export function windSchedule({random=Math.random,demo=false}={}) {
  const between=(low,high)=>low+(high-low)*random();
  function pulse(minGap,maxGap,minDuration,maxDuration,firstStart) {
    let start=firstStart ?? between(minGap,maxGap);
    let duration=between(minDuration,maxDuration);
    let strength=between(.76,1);
    return seconds=>{
      while(seconds>=start+duration) {
        start+=between(minGap,maxGap);
        duration=between(minDuration,maxDuration);
        strength=between(.76,1);
      }
      const elapsed=(seconds-start)/duration;
      return smooth(elapsed/.23)*smooth((1-elapsed)/.30)*strength;
    };
  }
  const gust=pulse(15,25,3,5,demo ? .6 : undefined);
  const surge=pulse(60,180,12,20);
  return seconds=>({gust:gust(seconds),surge:surge(seconds)});
}

export function flightAudio({analyse=false}={}) {
  const Audio=globalThis.AudioContext || globalThis.webkitAudioContext;
  let context,master,ambient,ambientFilter,rush,rushFilter,analyser,samples;
  let requested=false,nextUpdate=0,attempt=0,preparingCalls=false;
  const clips=[];
  async function loadCalls() {
    if(preparingCalls || clips.length) return;
    preparingCalls=true;
    const results=await Promise.allSettled([1,2,3].map(async(i)=>{
      const response=await fetch(`./audio/gull-${i}.mp3`);
      if(!response.ok) throw Error('Gull call '+response.status);
      return context.decodeAudioData(await response.arrayBuffer());
    }));
    for(const item of results) if(item.status==='fulfilled') clips.push(item.value);
    preparingCalls=false;
  }
  function create() {
    context=new Audio();
    const rate=context.sampleRate;
    const buffer=context.createBuffer(1,rate*3,rate);
    const noise=buffer.getChannelData(0);
    let drift=0;
    for(let i=0;i<noise.length;i++) {
      const white=Math.random()*2-1;
      drift=.974*drift+.11*white;
      noise[i]=.40*white+.58*drift;
    }
    const source=context.createBufferSource();
    source.buffer=buffer;source.loop=true;
    ambientFilter=context.createBiquadFilter();
    ambientFilter.type='lowpass';ambientFilter.frequency.value=400;
    ambientFilter.Q.value=.35;
    rushFilter=context.createBiquadFilter();
    rushFilter.type='bandpass';rushFilter.frequency.value=880;
    rushFilter.Q.value=.58;
    ambient=context.createGain();ambient.gain.value=0;
    rush=context.createGain();rush.gain.value=0;
    master=context.createGain();master.gain.value=0;
    source.connect(ambientFilter).connect(ambient).connect(master);
    source.connect(rushFilter).connect(rush).connect(master);
    if(analyse) {
      analyser=context.createAnalyser();
      analyser.fftSize=1024;
      samples=new Float32Array(analyser.fftSize);
      master.connect(analyser).connect(context.destination);
    } else master.connect(context.destination);
    source.start();
  }
  async function setEnabled(value) {
    requested=value;
    const id=++attempt;
    if(!value) {
      master?.gain.setTargetAtTime(0,context.currentTime,.055);
      return false;
    }
    if(!Audio) return false;
    try {
      if(!context) create();
      if(context.state!=='running') await context.resume();
      if(id!==attempt) return playing();
      if(context.state!=='running') return false;
      master.gain.setTargetAtTime(.57,context.currentTime,.095);
      nextUpdate=0;
      void loadCalls();
      return true;
    } catch(error) {
      if(id===attempt) requested=false;
      return false;
    }
  }
  function playing() {return requested && context?.state==='running';}
  function update(groundWind,airspeed,gust,surge) {
    if(!playing() || context.currentTime<nextUpdate) return;
    const time=context.currentTime;
    nextUpdate=time+.045;
    const wind=Math.min(1,groundWind/30), flight=Math.min(1,airspeed/48);
    ambient.gain.setTargetAtTime(.23+.34*wind+.12*flight+.37*surge,time,.14);
    ambientFilter.frequency.setTargetAtTime(250+530*wind+240*surge,time,.19);
    rush.gain.setTargetAtTime(.028+.82*gust+.28*surge,time,.10);
    rushFilter.frequency.setTargetAtTime(590+650*gust+165*wind,time,.11);
  }
  function playGull(volume,balance) {
    if(!playing() || !clips.length || volume<=0) return false;
    const player=context.createBufferSource();
    player.buffer=clips[Math.floor(Math.random()*clips.length)];
    player.playbackRate.value=.93+Math.random()*.16;
    const gain=context.createGain();
    gain.gain.value=volume;
    player.connect(gain);
    if(context.createStereoPanner) {
      const pan=context.createStereoPanner();
      pan.pan.value=balance*.85;
      gain.connect(pan).connect(master);
    } else gain.connect(master);
    player.start();
    return true;
  }
  function rms() {
    if(!analyser || !playing()) return 0;
    analyser.getFloatTimeDomainData(samples);
    return Math.sqrt(samples.reduce((sum,n)=>sum+n*n,0)/samples.length);
  }
  return {supported:Boolean(Audio),setEnabled,playing,update,playGull,rms,clips:()=>clips.length};
}
