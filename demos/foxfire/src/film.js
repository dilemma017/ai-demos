forestInit()
valleyInit()
seed=53
const paper=art(1600,900,()=>{
 let g=c.createRadialGradient(832,418,224,832,418,947)
 g.addColorStop(0,'#00031a00');g.addColorStop(.63,'#01062432');g.addColorStop(1,'#040622ac')
 box(0,0,1600,900,g)
 texture(1600,900,137000,['#ffffed0b','#12082714','#d9ffff0b'],3.8)
})
function draw(t){
 c.setTransform(U,0,0,U,0,0);seed=12
 if(t<end)run(t);else vista(t)
 if(abs(t-end)<.46){
 let x=800-(t-end)*5400
 save(x,450,1,1,-.19)
 box(-1000,-1000,2000,2000,grad(-1000,0,1000,0,'#08143200','#08142b','#050c24','#040b23','#050c24','#08142b','#04132700'))
 for(let i=0;i<6;i++)box(i*300-920,-1000,215,2000,grad(0,0,170,0,'#040921','#0d1533','#0b1b38'))
 back()
 }
 c.globalAlpha=.74;show(paper,0,0,1600,900);c.globalAlpha=1
}
