import * as T from 'three';
// colour groups: [label, colour, grain strength, roughness, extras]
export const MATS={
 skin:['Turtle, sage green','#7c9a4e',.55,.58],shell:['Shell rim, dark walnut','#5b3420',.9,.5],scuteA:['Scutes, honey','#dc9a45',.9,.45],scuteB:['Scutes, amber red','#b8562a',.85,.45],scuteC:['Scutes, moss','#5d7a3c',.7,.5],
 frame:['Chassis, walnut','#8f5f3a',1,.6],shaft:['Shafts, charcoal','#4b3a33',.6,.5],gearA:['Big gears, golden birch','#eeb04c',.8,.42],gearB:['Pinions and linkages, brick','#c24a2c',.6,.45],handle:['Hand crank, cherry','#8e3322',.9,.4],knob:['Crank knob, cream','#f3dfb8',.6,.38],
 stone:['Stonework, sand','#d9c3a0',.35,.8],grass:['Grass terrace','#8fb04f',.3,.85],rail:['Rails and lamps','#4a4348',.2,.42],sleeper:['Sleepers and cap','#7d5233',.9,.65],cream:['Cream trim','#f7ead0',.25,.6],glow:['Windows','#ffc766',0,.4,{emissive:'#ff9d2e',ei:.85}],
 coral:['Coral houses','#ea8264',.3,.65],blue:['Blue houses','#6fa3b5',.3,.65],mustard:['Mustard house','#eab746',.3,.65],cream2:['Cream houses','#f4e2bd',.3,.65],roof:['Roofs, terracotta','#b9402a',.5,.6],door:['Doors and trunks','#6e4024',.9,.6],flower:['Flowers','#f0567a',0,.6],
 leafA:['Round trees','#86ac45',.35,.75],leafB:['Pines','#3f7a55',.35,.75],brass:['Brass details','#e0a83c',.1,.3],water:['Fountain water','#7cc4cf',0,.15],sail:['Sails','#fff3da',.2,.7],tram:['Tram','#d33b2c',.25,.35],tramroof:['Tram roof','#f3e3c0',.25,.5],ink:['Ink details','#241c1a',0,.22]};
const noise=`
varying vec3 vWp;uniform float uSeed,uGrain,uSc;
float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float wood(vec3 p){p=p*uSc+vec3(uSeed*17.3,uSeed*5.1,uSeed*9.7);vec3 q=vec3(p.x*.12,p.y,p.z);float w=n3(q*.16)*2.2+n3(q*.05)*3.;float r=length(vec2(p.y+7.,p.z-11.)*.42+w);float ring=fract(r*.55);ring=smoothstep(0.,.75,ring)*(1.-smoothstep(.86,1.,ring));float fib=n3(vec3(p.x*.22,p.y*3.4,p.z*3.4));float pore=smoothstep(.72,.95,n3(vec3(p.x*.35,p.y*6.,p.z*6.)));return ring*.62+fib*.42-pore*.35;}
`;
export function woodMat(hex,grain,rough,x={},seed=0,sc=1){
 const m=new T.MeshPhysicalMaterial({color:hex,roughness:rough,metalness:0,clearcoat:grain>.4?.25:.12,clearcoatRoughness:.45,emissive:x.emissive??'#000',emissiveIntensity:x.ei??1});
 m.onBeforeCompile=s=>{s.uniforms.uSeed={value:seed};s.uniforms.uGrain={value:grain};s.uniforms.uSc={value:sc};
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWp;').replace('#include <begin_vertex>','#include <begin_vertex>\nvWp=position;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\n'+noise)
  .replace('#include <color_fragment>',`#include <color_fragment>
  float wv=wood(vWp);float wfade=1.-smoothstep(.5,2.2,fwidth(wv)*2.);float wg=(wv-.45)*uGrain*mix(.35,1.,wfade);
  diffuseColor.rgb*=1.+wg*.62;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.08,.95,.8),clamp(-wg*1.6,0.,1.));`)
  .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor-wg*.16,.08,1.);')
  .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
  {vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);float hx=dFdx(wv),hy=dFdy(wv);vec3 R1=cross(sy,normal),R2=cross(normal,sx);float dt=dot(sx,R1);vec3 gr=sign(dt)*(hx*R1+hy*R2);normal=normalize(abs(dt)*normal-gr*.07*uGrain*wfade*smoothstep(.1,.5,abs(dot(normal,normalize(vViewPosition)))));}`)};
 m.customProgramCacheKey=()=>'wood';return m}
export function backdrop(){
 const c=document.createElement('canvas');c.width=2048;c.height=1024;const g=c.getContext('2d');let l=g.createLinearGradient(0,0,0,1024);l.addColorStop(0,'#2a1811');l.addColorStop(.36,'#6b4229');l.addColorStop(.52,'#94603a');l.addColorStop(1,'#1c100a');g.fillStyle=l;g.fillRect(0,0,2048,1024);
 let s=7;const r=()=>(s=(s*16807)%2147483647)/2147483647;g.filter='blur(14px)';
 for(let k=0;k<4;k++){const y=300+k*64;g.fillStyle='#3a2114';g.fillRect(0,y,2048,12);for(let x=0;x<2048;){const w=16+r()*46,h=22+r()*30;g.fillStyle=['#7a3b22','#a56a34','#40523a','#84502c','#c79a5a','#4a3a3a','#96502f'][Math.floor(r()*7)];g.globalAlpha=.9;if(r()>.25)g.fillRect(x,y-h,w,h);x+=w+r()*26}}g.globalAlpha=1;
 g.filter='blur(26px)';for(const x of[330,1330]){g.fillStyle='#ffd9a0';g.fillRect(x,250,210,220);g.fillStyle='#8a5c36';g.fillRect(x+98,250,14,220);g.fillRect(x,354,210,12)}
 g.filter='blur(3px)';for(let i=0;i<70;i++){const x=r()*2048,y=375+Math.sin(x*.012)*24+r()*95,R=7+r()*15;const q=g.createRadialGradient(x,y,R*.3,x,y,R);q.addColorStop(0,'rgba(255,190,96,.34)');q.addColorStop(.85,'rgba(255,205,130,.42)');q.addColorStop(1,'rgba(255,180,90,0)');g.fillStyle=q;g.beginPath();g.arc(x,y,R,0,7);g.fill()}
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=T.RepeatWrapping;return t}
