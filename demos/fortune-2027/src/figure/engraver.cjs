// An engraved celestial compass on a midnight-blue field. UVs are baked once,
// the embossed gilding is lit on a real piece of card in the puppet's fingers.
const fs=require('node:fs')
const {createCanvas,Path2D}=require('@napi-rs/canvas')
process.chdir(__dirname)
const img=createCanvas(1008,1376),c=img.getContext('2d')
const {sin,cos,PI:pi}=Math,tau=pi*2
c.scale(4,4);c.translate(126,172)
let seed=2027
function rnd(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
function gradient(g,p){for(const [k,col] of p.entries())g.addColorStop(k/(p.length-1),col);return g}
function gold(s=.35){return gradient(c.createLinearGradient(-53,-132,54,132),['#f5cb70','#b9672c','#ffebb3','#f8c46d','#f69f41','#fff0ad','#b3652c','#ffd58a'])}
function path(d,fill,stroke,lw=1){let p=new Path2D(d);if(fill){c.fillStyle=fill;c.fill(p)}if(stroke){c.lineWidth=lw;c.strokeStyle=stroke;c.stroke(p)}}
function ring(x,y,r,stroke,w=1,fill=null){c.beginPath();c.arc(x,y,r,0,tau);if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.lineWidth=w;c.strokeStyle=stroke;c.stroke()}}
function spark(x,y,r,clr){
 c.save();c.translate(x,y);c.scale(r,r)
 path('M0 -1Q.084 -.1 .85 0Q.092 .118 0 1Q-.12 .112 -.85 0Q-.1 -.12 0 -1',clr);c.restore()
}
c.fillStyle=gradient(c.createRadialGradient(-12,-22,14,-12,-22,182),['#224563','#173556','#101e42','#0c0e29'])
c.fillRect(-127,-173,254,346)
const brass=gold()
for (let i=0;i<21500;i++){
  const r=rnd()
  c.fillStyle=r>.75?'#d89b4016':'#0a010825';c.fillRect(-126+252*rnd(),-172+344*rnd(),.5+r*.4,.65+r)
}
for (const [d,w] of [[2.7,5.5],[8,1.3],[12,2.1],[20,.84]]) {
 c.strokeStyle=brass;c.lineWidth=w;c.beginPath();c.roundRect(-126+d,-172+d,252-2*d,344-2*d,6);c.stroke()
}
for(let i=0;i<134;i++){
 const x=(rnd()-.5)*208,y=(rnd()-.5)*299,r=rnd()**3*3+.4
 if(Math.hypot(x,y)>68)spark(x,y,r,'#ffd77acc')
}
for(let side of [-1,1]) {
 c.save();c.translate(0,side*0);c.scale(1,side)
 for(let s of [-1,1]){
    c.save();c.scale(s,1)
    path('M106 -84Q72 -115 106 -145 Q71 -116 44 -151M106 -54 C68 -73 72 -131 92 -128 C108 -126 89 -105 88 -119 M108 -63Q61 -117 12 -151',null,brass,2.8)
    path('M79 -142Q88 -157 105 -152Q105 -134 92 -133Q91 -146 79 -142',brass)
    path('M94 -104Q75 -111 79 -123Q62 -108 94 -104 M67 -135Q66 -125 49 -125Q58 -135 67 -135',brass)
    c.restore()
 }
 path('M-42 -149Q-17 -135 0 -99Q17 -135 42 -149Q17 -137 0 -141Q-17 -137 -42 -149Z',brass)
 ring(0,-139,6,'#a55620',2,'#0e203b');spark(0,-139,6,'#ffd570')
 for(let j=0;j<3;j++)spark((j-1)*38,-97-10*(j%2),j==1?10:4,'#ffec9e')
 c.restore()
}
ring(0,0,82,brass,1.9);ring(0,0,76,brass,1)
for(let i=0;i<60;i++){
 c.save();c.rotate(tau*i/60)
 c.fillStyle='#edb954';c.fillRect(-.72,77,1.48,i%5?2.54:4.2)
 c.restore()
}
for(let i=0;i<16;i++){
 c.save();c.rotate(i*tau/16)
 let r=i%2?54:i%4?85:106
 path('M-11 -24 L0 -'+r+' L11 -24 Z',brass,'#ffde82',1.0)
 path('M0 -'+r+'L10 -24 L0 -24Z','#9a4c1c')
 c.restore()
}
ring(0,0,40,'#ffda84',3,'#091734')
ring(0,0,35,'#d58a29',1.5)
path('M 14 -26 A 29 29 0 1 0 16 25 A 26 26 0 0 1 14 -26Z',brass)
spark(13,-3,15,'#fff0ac');spark(21,11,4,'#ffd373')
for(let x of [-1,1])for(let y of [-1,1])spark(87*x,84*y,6,'#ffec84')
fs.writeFileSync('compass.png',img.toBuffer('image/png'))
