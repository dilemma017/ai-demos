import {V,P} from './kit.mjs';
import {angle,world} from './dial.mjs';
import {smooth,mix} from './score.mjs';
// Two quiet intervals within the walk allow a closer look. Each insert
// finishes before the hand is released for the next backwards step.
export function cameraBook(s){
  const cue=h=>s.phrases.find(p=>p.hour===h).f;
  const L=s.last,first=s.tutti[0];
  const shots=[];
  function take(name,h,start,end,a,b){
    shots.push({name,start,end,at(f){
      const t=smooth(start,end-1,f);
      const [x,y,z,u,v,w,fov,ap,tx=u,ty=v,tz=w]=a.map((x,i)=>mix(x,b[i],t));
      return {axis:h,args:[world(h,x,y,z),world(h,u,v,w),fov,ap,world(h,tx,ty,tz),.677]};
    }});
  }
  take('membrane',12,0,24,[-1.429,2.067,3.173,-1.857,1.312,1.85,21.77,.018,-1.891,1.208,1.87],
    [-1.706,2.025,3.496,-1.818,1.29,1.851,21.31,.021,-1.887,1.217,1.866]);
  take('first four',12,24,51,[-1.293,2.352,5.898,-1.085,1.521,1.581,26.99,.034,-.81,1.406,1.792],
    [.562,2.573,6.689,.547,1.472,1.559,26.76,.032,.563,1.385,1.862]);
  take('staircase',12,51,97,[1.197,6.667,9.255,.039,2.389,.074,31.178,.016],
    [-.86,6.31,9.134,.063,2.406,.113,31.381,.016]);
  take('sticks',12,97,145,[1.466,4.657,2.347,.774,3.701,-1.92,24.487,.032,.762,3.56,-1.776],
    [-1.786,4.439,2.423,-1.282,3.653,-1.954,24.854,.034,-1.12,3.57,-1.87]);
  take('gold sustained',5,cue(5)+86,cue(4)-39,[.855,6.661,5.697,.297,1.756,-.788,29.932,.031,.437,1.721,-.807],
    [-1.137,6.531,5.181,.312,1.804,-.754,30.369,.034,.195,1.809,-.91]);
  take('pear phrase',1,cue(1)+21,first-20,[-1.479,2.918,6.32,.049,2.45,.125,25.69,.041,.093,2.643,.084],
    [.722,3.08,8.071,.102,2.177,.022,31.18,.042,.044,2.479,.026]);
  take('last C',1,L-36,L+49,[-.518,2.946,5.186,.044,2.567,.086,23.447,.05,.166,2.576,.14],
    [.923,3.062,6.072,-.279,2.559,.03,25.69,.041,-.329,2.634,.019]);
  take('answer in gold',5,L+122,L+206,[-1.045,6.485,5.431,.388,1.804,-.782,30.127,.029,.285,1.784,-.807],
    [1.065,6.653,5.017,.347,1.771,-.74,30.778,.029,.458,1.856,-.878]);
  take('first pear',1,L+206,s.frames,[.836,2.956,5.278,.113,2.517,.101,24.334,.041,.287,2.579,.227],
    [.502,2.828,4.522,.185,2.509,.097,22.047,.042,.328,2.549,.285]);
  const all=shots.map(t=>[t.start,t.name]);
  for(const [f,k] of [[145,'ascent'],[336,'clock'],[cue(4)-39,'clock'],[first-20,'clock'],[L+49,'bow']])all.push([f,k]);
  // During an insert the border holds the last room exposure. Resolve it
  // from the shot list so random access is identical to sequential playback.
  const background=new Int32Array(s.frames);
  for(let f=0,previous=-1;f<s.frames;f++){
    if(!shots.some(c=>f>=c.start&&f<c.end))previous=f;
    background[f]=previous;
  }
  return {cuts:all.sort((a,b)=>a[0]-b[0]),background,at(f){
    const c=shots.find(x=>f>=x.start&&f<x.end);
    if(c)return {shot:c.name,wide:false,...c.at(f)};
    const t=smooth(154,331,f);
    const orbit=(f-331)/60;
    const phase=.175*orbit;
    const k=smooth(first-19,first+68,f)*(1-smooth(first+72,L+24,f));
    const distance=63.55+.744*Math.sin(phase)-.562*k;
    const pitch=1.338+.036*Math.sin(.209*orbit)+.039*k;
    const lead=Math.sin(t*P)**2;
    const z=mix(-11.907,.499,t)-1.973*lead;
    const aim=V(0,mix(2.368,.468,t)+.25*lead,z),elevation=mix(.417,pitch,t);
    const r=10.62*(distance/10.62)**t;
    const pos=aim.clone().add(V(mix(.675,.126*Math.sin(.324*orbit),t),Math.sin(elevation)*r,Math.cos(elevation)*r));
    const fov=mix(31.441,31.672,t);
    return {shot:f<336?'ascent':f>L?'bow':'clock',wide:f>=336,axis:12,room:true,
      args:[pos,aim,fov,.017*(1-smooth(175,257,f)),aim,mix(.68,.598,t)]};
  }};
}
