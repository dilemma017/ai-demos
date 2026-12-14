const H=W*9/16,U=W/1600
function surface(w,h,opaque=false){let a=document.createElement('canvas');a.width=Math.ceil(w);a.height=Math.ceil(h);return a}
const canvas=surface(W,H)
let c=canvas.getContext('2d',{alpha:false,willReadFrequently:true})
function art(w,h,f,s=U){let a=surface(w*s,h*s),prev=c;c=a.getContext('2d');c.scale(s,s);f();c=prev;return a}
function show(a,x,y,w,h){c.drawImage(a,x,y,w,h)}
function save(x=0,y=0,s=1,sy=s,rot=0){c.save();c.translate(x,y);if(rot)c.rotate(rot);if(s!==1||sy!==1)c.scale(s,sy)}
function back(){c.restore()}
let seed=1
function rand(a=0,b=1){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return a+(b-a)*(seed/4294967296)}
function pick(a){return a[Math.floor(rand(0,a.length))]}
function fill(p){c.fillStyle=p;c.fill()}
function box(x,y,w,h,p){c.fillStyle=p;c.fillRect(x,y,w,h)}
function dot(x,y,w,h,p,a=0){c.beginPath();c.ellipse(x,y,abs(w),abs(h),a,0,TAU);fill(p)}
function grad(x,y,a,b,...colors){let g=c.createLinearGradient(x,y,a,b);colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g}
function path(d,p,l,w=1){let a=typeof d=='string'?new Path2D(d):d;if(p){c.fillStyle=p;c.fill(a)}if(l){c.lineWidth=w;c.strokeStyle=l;c.stroke(a)}return a}
function trace(pts,p,w=1,inside=false){c.beginPath();c.moveTo(...pts[0]);for(let i=1;i<pts.length;i++){let a=pts[i];if(a.length===2)c.lineTo(...a);else if(a.length===4)c.quadraticCurveTo(...a);else c.bezierCurveTo(...a)}if(inside)fill(p);else{c.strokeStyle=p;c.lineWidth=w;c.stroke()}}
function glow(x,y,r,h,col,op=1){save(x,y,r,h);let g=c.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,col+'ff');g.addColorStop(.28,col+'89');g.addColorStop(.62,col+'29');g.addColorStop(1,col+'00');c.globalAlpha*=op;box(-1,-1,2,2,g);back()}
function light(x,y,r,h,col,op){c.save();c.globalCompositeOperation='lighter';glow(x,y,r,h,col,op);back()}
function blade(x,y,dx,dy,w,col,b=.2){let m=hypot(dx,dy)||1,nx=dy*w/m,ny=-dx*w/m,px=x+dx*.42+nx*b,py=y+dy*.42+ny*b;trace([[x,y],[px+nx,py+ny,x+dx,y+dy],[px-nx,py-ny,x,y]],col,1,true)}
function dust(x,y,s,p){dot(x,y,s,s,p);if(s>1.8){blade(x,y,0,-s*4,s*.4,p,0);blade(x,y,0,s*4,s*.4,p,0)}}
function texture(w,h,n,cols,size){for(let i=0;i<n;i++){let x=rand(0,w),y=rand(0,h),s=rand(.3,size);dot(x,y,s,s*rand(.04,.52),pick(cols),rand(-.6,.6))}}
