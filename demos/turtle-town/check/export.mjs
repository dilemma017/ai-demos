// writes STLs (assembled pose), link poses for the Blender collision check, mass + balance report
import fs from 'fs';import * as T from 'three';import {parts} from '../src/parts1.js';import '../src/town.js';import {pose} from '../src/pose.js';import * as K from '../src/kin.js';import {volume} from '../src/geo.js';
const root=new URL('..',import.meta.url),W=(p,d)=>fs.writeFileSync(new URL(p,root),d);
fs.mkdirSync(new URL('stl',root),{recursive:true});
let open=0;const rep=[],man=[];const box=new T.Box3(),P0=pose(0);let mass=0,cm=[0,0,0];
for(const p of parts){const g=p.geo,pos=g.attributes.position.array,ix=g.index.array,e=new Map();
 for(let i=0;i<ix.length;i+=3)for(let k=0;k<3;k++){const a=ix[i+k],b=ix[i+(k+1)%3];const key=a+'_'+b,rk=b+'_'+a;if(e.has(rk)&&e.get(rk)>0)e.set(rk,e.get(rk)-1);else e.set(key,(e.get(key)||0)+1)}
 let bad=0;for(const v of e.values())bad+=v;if(bad){open++;rep.push(`OPEN ${p.name} ${bad}`)}
 for(const v of pos)if(!Number.isFinite(v)){rep.push('NaN '+p.name);break}
 const n=ix.length/3,b=Buffer.alloc(84+50*n);b.writeUInt32LE(n,80);for(let i=0;i<n;i++)for(let k=0;k<3;k++)for(let c=0;c<3;c++)b.writeFloatLE(pos[ix[i*3+k]*3+[0,2,1][c]]*(c===1?-1:1),84+50*i+12+12*k+4*c);
 const file=`stl/${p.group}__${p.name.replace(/[^\w]+/g,'-')}.stl`;W(file,b);man.push({name:p.name,link:p.link,group:p.group,file,tram:!!p.tram});
 const h=g.clone().applyMatrix4(P0[p.link]);h.computeBoundingBox();box.union(h.boundingBox);const v=volume(h);const m=v.v*1.24e-3*.62;mass+=m;v.c.forEach((c,i)=>cm[i]+=c*m)}
cm=cm.map(c=>c/mass);const s=box.getSize(new T.Vector3());
rep.push(`parts ${parts.length}, not watertight ${open}`,`size L ${s.x.toFixed(1)} H ${s.y.toFixed(1)} W ${s.z.toFixed(1)} mm (with crank), min y ${box.min.y.toFixed(2)}`,`mass ~${mass.toFixed(0)} g (PLA, 62% effective fill), CoM ${cm.map(x=>x.toFixed(1))}`,`stride ${K.STRIDE.toFixed(1)} mm per leg cycle = ${(K.STRIDE/2).toFixed(1)} mm per crank turn`);
// static balance: distance from CoM to the edge of the support polygon (contact lines z 42.8..63 at each loaded foot)
let worst=1e9,avg=0,neg=0;const N=720;for(let i=0;i<N;i++){const c=K.DIR*i/N*2*Math.PI,f=K.LEGS.map(L=>({L,...K.fb(c+L.ph)})),lo=Math.min(...f.map(q=>q.py)),pts=[];for(const q of f)if(q.py-lo<.25)for(const z of[44,66.6])pts.push([q.L.x+q.px,q.L.s*z]);
 pts.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const cr=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);const hf=Q=>{const h=[];for(const p of Q){while(h.length>1&&cr(h.at(-2),h.at(-1),p)<=0)h.pop();h.push(p)}h.pop();return h};const H=[...hf(pts),...hf([...pts].reverse())];
 let d=1e9;for(let k=0;k<H.length;k++){const a=H[k],b=H[(k+1)%H.length];d=Math.min(d,cr(a,b,[cm[0],cm[2]])/Math.hypot(b[0]-a[0],b[1]-a[1]))}worst=Math.min(worst,d);avg+=d/N;if(d<0)neg++}
rep.push(`static balance margin: worst ${worst.toFixed(1)} mm, mean ${avg.toFixed(1)} mm, outside ${(neg/N*100).toFixed(1)}% of the cycle`);
// 12 crank turns = tram x2, axles x6; frames: coarse over 12 turns + fine over one pinion tooth
const fr=[];for(let i=0;i<360;i++)fr.push(i/360*24*Math.PI);for(let i=0;i<30;i++)fr.push(i/30*2*Math.PI/10);
W('check/anim.json',JSON.stringify({man,frames:fr.map(q=>{const p=pose(q);return Object.fromEntries(Object.entries(p).map(([k,m])=>[k,m.elements]))}),q:fr}));
W('check/report.txt',rep.join('\n'));console.log(rep.join('\n'));
console.log('rocking max pitch/roll deg',K.MAXTILT,'rest',JSON.stringify([0,3,6,9].map(q=>K.rest(q))));
