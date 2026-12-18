  // "Just In Pencil" — original miniature for plucked strings, wood bars,
  // breathy reed and brushes. One 4/4 bar takes 1.5 s, the launch is bar 11.
  function pencilScore(sr=48000) {
    const n=18*sr, left=new Float32Array(n), right=new Float32Array(n);
    const tau=Math.PI*2, sin=Math.sin, exp=Math.exp;
    const random=mulberry32(83165), white=()=>2*random()-1;
    const hz=key=>440*2**((key-69)/12);
    function voice(t,key,inst,amp,pan,dur) {
      let start=Math.round(t*sr), phase=0, lp=0, prev=0;
      const f=hz(key), dl=Math.sqrt((1-pan)*.5)*amp, dr=Math.sqrt((1+pan)*.5)*amp;
      const count=Math.min(Math.floor(dur*sr),n-start);
      const detune=1+white()*.0018;
      for(let j=0;j<count;j++){
        const s=j/sr, k=start+j, w=white();
        lp+=.36*(w-lp);
        const p=tau*f*s*detune, a=Math.min(1,(count-j)/(sr*.016));
        let v=0;
        if(inst==='bar'){
          // Tuned wooden bar with two short, inharmonic modes.
          v=(1-exp(-1700*s))*(sin(p)*exp(-9*s)+.28*sin(p*3.98)*exp(-31*s)+.13*sin(p*9.12)*exp(-66*s))+.32*lp*exp(-330*s);
        } else if(inst==='reed'){
          phase+=tau*f/sr*(1-.025*exp(-s*135)+.0045*sin(33*s));
          v=(1-exp(-80*s))*Math.min(1,(count-j)/(.056*sr))*(.77*sin(phase)+.23*sin(phase*3)+.09*sin(phase*2)+.036*sin(phase*5)+.043*lp);
        } else if(inst==='brush'){
          v=(w-prev)*.46*exp(-s*50)+lp*.25*exp(-s*28);
        } else if(inst==='tap'){
          v=(sin(tau*165*s+4*(1-exp(-s*60)))+.27*lp)*exp(-37*s);
        } else {
          const bass=inst==='bass', e=bass?6.6:12;
          const q=p+.105*(1-exp(-90*s));
          v=(1-exp(-s*850))*(.78*sin(q)*exp(-e*s)+.54*sin(q*2.001)*exp(-e*1.32*s)+.24*sin(q*3.004)*exp(-e*1.95*s)+.16*sin(q*4.009)*exp(-e*2.4*s)+.13*sin(q*5.018)*exp(-e*3.1*s)+.08*sin(q*7.028)*exp(-e*4*s))+.26*lp*exp(-s*124);
        }
        prev=w;
        left[k]+=v*a*dl;right[k]+=v*a*dr;
      }
    }
    const b=.375;
    const chordBook={
      F:[41,48,57,60,65], D:[38,45,57,60,65], B:[34,41,53,58,62],
      G:[43,38,53,59,62], C:[36,43,52,58,64], A:[33,40,55,61,64],
      g:[43,38,53,58,62], c:[36,43,55,60,64]
    };
    function band(t,ch,weight=1){
      const [root,fifth,...triad]=chordBook[ch];
      for(let k=0;k<4;k++){
        const at=t+k*b;
        if(k%2===0) {
          voice(at,k?fifth:root,'bass',.083*weight,-.05,.51);
          voice(at,54,'tap',.031*weight,0,.135);
        } else {
          triad.forEach((v,i)=>voice(at+i*.008,v,'plucked',(.037+i*.004)*weight,-.37+i*.15,.27));
        }
        voice(at+.211,60,'brush',.025*weight,.38,.105);
        if(k%2)voice(at,60,'brush',.034*weight,-.27,.105);
      }
    }
    // Eight slots per bar. A gap lets the previous note ring or breathe.
    function phrase(t,notes,inst,vel=1){
      notes.forEach((key,i)=>{
        if(!key)return;
        const at=t+b*(Math.floor(i/2)+(i%2 ? .556:0));
        const strong=i%2===0, duration=inst==='reed'?(notes[i+1] ? .145:.295):.40;
        voice(at,key,inst,(strong ? .081:.062)*vel,inst==='bar' ? .22:-.17,duration);
        if(strong&&inst==='bar')voice(at+.009,key-12,'plucked',.045*vel,-.28,.27);
      });
    }
    ['F','D','B','C','F','A'].forEach((ch,i)=>band(i*1.5,ch,i===5 ? .73:.91));
    phrase(.012,[72,69,72,77,0,76,77,0],'bar');
    phrase(1.5,[81,0,77,74,0,72,74,69],'reed',.84);
    phrase(3,[70,0,74,0,77,79,81,82],'bar');
    phrase(4.5,[79,76,84,0,0,82,79,76],'reed',.81);
    phrase(6,[77,0,0,72,69,0,72,0],'bar',.87);
    phrase(7.5,[73,76,79,0,81,0,85,0],'bar',.84);
    // Cut off for the broken point and the two bounces.
    voice(10.27,62,'plucked',.062,-.25,.36);
    voice(10.68,69,'bar',.052,.24,.31);
    voice(10.97,73,'bar',.042,.17,.22);
    voice(11.25,74,'bar',.072,.2,.39);
    voice(11.25,38,'bass',.07,0,.6);
    band(12,'g',.74);band(13.5,'C',.85);
    phrase(12,[70,67,0,70,74,0,67,70],'bar',.85);
    phrase(13.5,[72,0,76,79,82,81,79,76],'plucked',1.05);
    [60,64,67,70,72,76,79,82].forEach((key,i)=>voice(14.25+i*.09375,key,'bar',.025+.003*i,.24,.23));
    band(15,'F',1);
    phrase(15,[81,0,84,0,81,79,77,0],'reed',.9);
    phrase(15,[77,81,84,89,0,0,0,0],'bar',.74);
    [36,52,58,67,76].forEach((key,i)=>voice(16.5+i*.006,key,'plucked',.061,-.27+i*.12,.34));
    voice(16.72,79,'bar',.063,.21,.33);
    [41,53,60,65,69,77].forEach((key,i)=>voice(17.06+.012*i,key,i<2?'bass':'plucked',.066,-.33+i*.12,.77));
    voice(17.13,81,'bar',.065,.23,.48);
    voice(17.44,89,'bar',.054,.19,.54);
    // Short, quiet stereo early reflections, then a soft tail.
    for(const [ms,amp] of [[37,.105],[67,.087],[113,.057],[183,.042]]){
      const m=Math.round(ms*sr/1000);
      for(let i=n-1;i>m+239;i--){
        left[i]+=amp*right[i-m];right[i]+=amp*left[i-m-239];
      }
    }
    for(let i=0;i<n;i++){
      const t=i/sr;
      const hush=t<9.18?Math.min(1,(9.18-t)/.107):Math.max(0,Math.min(1,(t-10.13)/.12));
      const gain=.64*hush*Math.min(1,(n-i)/(.101*sr));
      left[i]*=gain;right[i]*=gain;
    }
    return [left,right];
  }
  // Use one sample clock for music and Helium's original event list.
  function filmAudio() {
    const sr=48000, tau=2*Math.PI, random=mulberry32(12701);
    const [l,r]=pencilScore(sr), fx=new Float32Array(l.length);
    let at=0;
    function biquad(freq,q,lowpass=false){
      const w=tau*freq/sr, c=Math.cos(w), alpha=Math.sin(w)/(2*q);
      const b0=lowpass?(1-c)/2:alpha, b1=lowpass?1-c:0, b2=lowpass?b0:-alpha;
      let p=0,pp=0;
      return function(x){
        const v=(x+2*c*p-(1-alpha)*pp)/(1+alpha);
        const y=b0*v+b1*p+b2*pp; pp=p;p=v; return y;
      }
    }
    function sound(dur,vol,next){
      const count=Math.floor(sr*dur);
      for(let j=0;j<count;j++)fx[at+j]+=vol*(.001/vol)**(j/count)*next(j/count);
    }
    function playTone(lo,hi,dur,vol){
      let phase=0;
      sound(dur,vol,u=>{const sample=Math.sin(phase);phase+=tau*lo/sr*(hi/lo)**u;return sample;});
    }
    function playNoiseBurst(dur,f,q,vol){
      const filter=biquad(f,q);
      sound(dur,vol,()=>filter(random()*2-1));
    }
  const AUDIO_EVENTS = [
    { t: 0.25, fn: () => { playTone(820, 620, 0.16, 0.22); playNoiseBurst(0.14, 1400, 1.8, 0.2); } },
    { t: 1.04, fn: () => playNoiseBurst(0.32, 3200, 2.2, 0.18) },
    { t: 1.32, fn: () => playTone(145, 58, 0.08, 0.28) },
    { t: 2.68, fn: () => playNoiseBurst(0.35, 3400, 2.2, 0.16) },
    { t: 3.68, fn: () => playNoiseBurst(0.4, 3000, 2.0, 0.18) },
    { t: 5.56, fn: () => playNoiseBurst(0.42, 3300, 2.2, 0.18) },
    { t: 6.22, fn: () => { playTone(150, 56, 0.1, 0.3); playNoiseBurst(0.38, 1200, 1.2, 0.2); } },
    { t: 7.55, fn: () => playNoiseBurst(0.48, 3500, 2.4, 0.18) },
    { t: 9.18, fn: () => { playTone(2000, 920, 0.09, 0.34); playNoiseBurst(0.06, 4200, 3.0, 0.35); } },
    { t: 9.62, fn: () => playTone(620, 280, 0.05, 0.16) },
    { t: 9.88, fn: () => playTone(520, 240, 0.04, 0.12) },
    { t: 11.80, fn: () => playNoiseBurst(0.38, 2800, 2.1, 0.18) },
    { t: 12.52, fn: () => playNoiseBurst(0.36, 2900, 2.1, 0.18) },
    { t: 13.10, fn: () => { playTone(110, 48, 0.12, 0.26); playNoiseBurst(0.14, 900, 1.2, 0.2); } },
    { t: 13.28, fn: () => { playTone(120, 52, 0.12, 0.26); playNoiseBurst(0.14, 950, 1.2, 0.2); } },
    { t: 15.00, fn: () => playNoiseBurst(1.1, 520, 0.9, 0.26) },
    { t: 15.75, fn: () => playTone(1340, 690, 0.42, 0.22) }
  ];
    for(const ev of AUDIO_EVENTS){at=Math.round(sr*ev.t); ev.fn()}
    const soften=biquad(5200,1.12,true), mix=new Float32Array(2*fx.length);
    for(let i=0;i<fx.length;i++){
      const effect=soften(fx[i])*.46;
      mix[2*i]=l[i]+effect;
      mix[2*i+1]=r[i]+effect;
    }
    return mix;
  }
  let musicSource, songBuffer;
  function startMusic(){
    if(!audioCtx)return;
    if(musicSource)musicSource.stop();
    if(!songBuffer){
      songBuffer=audioCtx.createBuffer(2,18*48000,48000);
      const mix=filmAudio();
      for(let c=0;c<2;c++){
        const ch=songBuffer.getChannelData(c);
        for(let i=0;i<ch.length;i++)ch[i]=mix[2*i+c];
      }
    }
    musicSource=audioCtx.createBufferSource();
    musicSource.buffer=songBuffer;
    musicSource.connect(audioCtx.destination);
    musicSource.start();
  }
