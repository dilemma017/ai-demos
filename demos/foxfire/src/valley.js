// The last shot is a separate landscape. Every luminous contour is sown with flowers.
function pine(x,y,s,p){
 save(x,y,s,s)
 blade(0,0,0,-98,4,p,0)
 for(let i=0;i<14;i++){
 let h=-91+i*5.7,w=(i+3)*rand(1.38,2.1)
 trace([[0,h-11],[-w,h+14],[-w*.4,h+10],[0,h+16],[w*.5,h+9],[w,h+12]],p,1,true)
 }
 back()
}
function mountains(){
 seed=34
 box(0,0,1600,900,grad(0,0,0,900,'#10123b','#355699','#75d1cf','#234e77','#101435'))
 glow(376,157,610,440,'#539fc9',.91)
 for(let i=0;i<850;i++)dust(rand(0,1600),rand(0,298),rand(.18,1.4),'#d0fffec7')
 glow(387,162,243,216,'#b3fff7',.76)
 dot(387,162,79,79,grad(0,81,0,243,'#ffffe4','#fff0bc'))
 save();c.beginPath();c.arc(387,162,79,0,TAU);c.clip();for(let i=0;i<198;i++)dot(rand(296,463),rand(98,245),rand(2,17),rand(1,9),'#efae7422',rand(0,3));back()
 for(let i=0;i<44;i++){
 let x=rand(-180,1550),y=rand(63,275)
 blade(x,y,rand(135,511),rand(-6,4),rand(1,12),pick(['#b9ebee57','#83cee84d','#fff0bd45']))
 }
 for(let n=0;n<6;n++){
 let col=['#497db0','#33558c','#273e73','#182e5d','#12244c','#101938'][n]
 let curve=x=>211+69*n+sin(x*.012+n*8)*38+sin(x*.031+n*4)*16+sin(x*.004+1.35*n)*43+sin(x*.061)*6-abs(x-800)*(.11+n*.007)
 let points=[[-5,914]]
 for(let x=-5;x<1611;x+=3)points.push([x,curve(x)+rand(-5,5)])
 points.push([1611,919]);trace(points,grad(0,135+n*54,0,388+n*62,col,'#36699a'),1,true)
 for(let i=0;i<184;i++){
 let x=rand(0,1600),y=curve(x)
 blade(x,y+14,rand(-158,36),rand(13,157),rand(3,43),pick(['#09183829','#93ecf624','#070f2c28']),rand(-.5,.9))
 }
 if(n>1)for(let i=0;i<480;i++){
 let x=rand(0,1600),y=curve(x)
 pine(x,y+15,rand(.06,.11*n),col)
 }
 for(let i=0;i<40;i++){let x=rand(-208,1610),y=rand(217,308)+n*70
 glow(x,y,rand(116,441),rand(7,51),'#76c9eb',rand(.04,.24))}
 }
 box(0,373,1600,530,grad(0,373,0,903,'#0c1a4200','#0d2044c9','#101535'))
 path('M699 418 Q891 421 796 470 C665 534 1279 517 1168 572 C1034 619 606 585 690 673 Q747 739 1259 930 L959 939 Q620 736 631 679 C611 572 1035 613 1132 570 C1210 539 669 532 783 469 Q879 421 699 418',grad(0,421,0,907,'#325980','#4fbbd0','#215191','#14254e'))
 for(let i=0;i<8400;i++){
 let x=rand(0,1600),y=rand(435,900)
 dot(x,y,rand(1,7),rand(1,5),pick(['#070e2c36','#0e24475a','#3e74a435','#22648826']))
 }
 for(let i=0;i<320;i++){
 let x=rand(0,1600),y=rand(517,894)
 if(abs(x-899)>332)pine(x,y,rand(.11,.84),pick(['#0b1936','#102043','#10294b']))
 }
 texture(1600,900,77000,['#02082715','#91c9fc11','#aee0ff0c'],5)
}
const lines=[
 // Rising sweep of tail
 ['M758 423 C625 405 554 458 430 427 S231 277 129 304 Q190 310 266 411 C400 588 592 508 749 477',1.18],
 ['M711 437 C557 410 502 544 307 399 Q393 492 500 492 C581 492 596 441 722 449',.61],
 ['M625 477 Q430 601 263 417 Q409 610 641 491',.62],
 ['M490 455 Q326 415 268 317 Q310 405 382 445',.69],
 ['M405 421 Q316 295 192 290 Q259 291 312 346',.4],
 // Spine, long ears, face and chest
 ['M620 460 C708 363 801 397 902 391 Q1016 380 1082 321 L1051 331 L1101 293 Q1079 237 1078 184 Q1133 211 1163 256 Q1181 252 1199 258 Q1220 223 1248 204 Q1250 231 1240 279 Q1270 294 1300 336 L1365 353 Q1367 366 1341 379 L1275 394 Q1232 432 1165 451 L1190 452 Q1157 487 1077 506',1.1],
 ['M1100 218 L1152 276 L1121 270 Z M1210 266 L1238 226 L1230 273',.57],
 ['M1349 363 Q1283 357 1238 377 Q1190 405 1110 371 L1146 399 L1090 401 L1137 422 Q1064 426 1024 466',.67],
 ['M1189 302 Q1220 283 1256 310 M1191 314 Q1246 304 1260 335 Q1226 345 1191 314',.8],
 ['M1051 373 Q1057 411 1008 452 Q982 485 1010 511',.4],
 // Outstretched forelegs
 ['M1078 505 Q1163 505 1273 500 L1387 517 Q1415 525 1418 536 Q1427 555 1390 549 L1362 539 L1248 541 Q1043 566 986 524',1],
 ['M1150 499 Q1218 443 1337 445 L1416 453 Q1451 450 1462 471 Q1464 488 1432 484 L1411 479 L1325 481 Q1279 481 1244 500',.8],
 ['M1012 536 Q884 465 803 501 L759 527',1.05],
 // Hocks, long rear legs and sparks
 ['M815 454 Q787 516 722 531 Q661 533 593 562 L498 629 Q469 671 447 662 Q430 653 455 631 L558 530 Q586 510 658 467',1],
 ['M724 534 L642 607 L555 650 Q511 684 512 661 Q512 648 545 630 L641 555',.7],
 ['M660 477 Q765 396 817 428 M885 418 Q962 428 1031 368',.46]]
function constellation(){
 seed=299
 let stars=[]
 c.globalCompositeOperation='lighter'
 for(let [d,w] of lines){
 let curve=document.createElementNS('http://www.w3.org/2000/svg','path');curve.setAttribute('d',d)
 let len=curve.getTotalLength()
 for(let [r,col] of [[95,'#ff11100a'],[46,'#ff101016'],[19,'#ff251135'],[6,'#ff621b62'],[1.65,'#ffee83ab']])path(d,null,col,r*w)
 for(let z=0;z<len;z+=rand(.94,2.4)){
 let {x,y}=curve.getPointAtLength(z),a=rand(0,TAU),r=rand()**3*23*w
 x+=cos(a)*r;y+=sin(a)*r
 let h=rand(.65,3.8)*w
 dot(x,y,h,h,pick(['#ff150edb','#ff3025bf','#ff8619ea','#ffc85d9f']))
 if(rand()<.15){let q=rand(5,14)*w;stars.push([x,y,q]);glow(x,y,q*2,q*2,'#ff2516',.4)}
 if(rand()<.33)dot(x+rand(-27,27),y+rand(-26,26),rand(.35,2.2),rand(.4,2),'#ff7327cc')
 }
 }
 c.globalCompositeOperation='source-over'
 for(let [x,y,q] of stars){
 save(x,y,q/80);show(lilies[Math.floor(rand(0,3))],-89,-94,178,171);back()
 }
 for(let [d,w] of lines)path(d,null,'#fff5a9a8',1.17*w)
}
function crag(){
 seed=621
 path('M-25 662 L80 686 L147 679 L213 711 L312 695 L411 696 L484 677 L561 697 L522 754 L467 786 L431 850 L385 950 L-50 930Z',grad(0,677,0,900,'#213856','#0a1435','#090e28'))
 path('M-25 662 L80 686 L147 679 L213 711 L312 695 L411 696 L484 677 L561 697 L401 722 L227 738 L-30 707Z','#3c6382')
 path('M247 726 L364 701 L441 700 L491 685 L550 695 L429 704Z','#8cb4c7')
 path('M401 722 L561 697 L522 754 L483 733 L444 756 L377 835Z','#131d39')
 for(let i=0;i<156;i++){
 let x=rand(0,498),y=rand(733,945)
 if(x<467-.56*(y-760))blade(x,y,rand(-72,17),rand(8,106),rand(4,21),pick(['#07102d','#151d3c','#09112a','#263955']))
 }
 for(let i=0;i<90;i++)blade(rand(0,250),rand(686,815),rand(-50,50),rand(-148,-21),rand(3,9),pick(['#193051','#101635','#39718c']))
 for(let i=0;i<7;i++)pine(rand(1416,1698),rand(917,1100),rand(1.8,4.76),'#080e28')
}
function valleyInit(){
 window.rangeArt=art(1600,900,mountains)
 window.fireArt=art(1600,900,constellation)
 window.cliff=art(1600,900,crag)
}
function vista(t){
 let age=t-end,pan=1-Math.exp(-age*.94),z=1.014+.64*(1-pan),reveal=ss(.14,3.84,age),headX=-40+1720*reveal
 save(800,450,z);c.translate(-lerp(537,800,pan),-lerp(573,452,pan))
 show(rangeArt,0,0,1600,900)
 for(let i=0;i<11;i++){let x=mod(i*313+t*19,2170)-230
 glow(x,212+mod(43*i,389),360,20+13*sin(i),'#86cdfc',.19)}
 light(739,459,930,296,'#ff3828',reveal*.17)
 // Feathery moving edge of the blossoming wave.
 save()
 let intensity=.92+.07*sin(age*4)
 let edge=clip(headX-69,0,1600)
 function band(x,w,a){
 w=min(w,1600-x);if(w<=0)return
 c.globalAlpha=intensity*a
 c.drawImage(fireArt,x*U,0,w*U,H,x,0,w,900)
 }
 band(0,edge,1)
 for(let i=0;i<36;i++){let x=edge+i*4;band(x,4,ss(headX+66,headX-68,x))}
 back()
 seed=991
 for(let i=0;i<1290;i++){
 let x=rand(132,1448),y=rand(295,593)-mod(rand(0,201)+t*rand(20,54),211)+108,r=rand(.2,2.2),a=rand(0,7)
 if(x>headX+44)continue
 c.globalAlpha=(.49+.46*sin(a+t*3.2))*ss(headX+44,headX-47,x)
 dust(x+sin(i+2*t)*16,y,r,i%4?'#ff8b38':'#fff79d')
 }
 c.globalAlpha=1
 if(headX<1520){light(headX,427,148,250,'#ff3e10',.64*reveal+.19);light(headX,442,56,136,'#ff7b37',.4)}
 let eye=ss(2.84,3.44,age),flash=Math.exp(-((age-3.49)**2)/.086)
 light(1232,324,74+flash*161,48+flash*104,'#ff8e27',eye*.86)
 light(1232,324,431,6,'#ffca57',flash)
 c.globalAlpha=eye
 dot(1232,324,10,7,'#fffed0',.33)
 dust(1232,324,4+flash*7,'#fffde4');c.globalAlpha=1
 show(cliff,0,0,1600,900)
 glow(308,708,84,6,"#040921",.94);save(303,657,.36)
 fox(t,.54,0,0,1);back()
 for(let i=0;i<10;i++)blossom(21+i*21,722+sin(i)*28,.56+.27*sin(i*7),age+1+i*.11,i%3)
 back()
 petals(t,age*64,115,true)
}
