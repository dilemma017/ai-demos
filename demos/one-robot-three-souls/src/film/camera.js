// Continuous camera rail within each take. The mirror is ray-matched to the
// moving lens and rendered from a physically reflected viewpoint.
const cuts=[3,4.0666666667,7,9,10.9666666667,14.7666666667,17.1666666667,21.0333333333,22.9666666667,25.4666666667,26.7166666667,30.0666666667,31.9833333333,34,36,37.4833333333,38,40.6,44.4333333333,47.6,51.8333333333,54.2833333333,58]
function take(t){return Math.max(0,cuts.findLastIndex(c=>c<=t+.000001))}
function optics(t){
 const j=take(t),u=unit(cuts[j],cuts[j+1],t),q=smooth(u)
 const sliding=(a,b,k=.31)=>mix(a,b,mix(u,q,k))
 const pt=(...v)=>V(...v),pivot=(a,b)=>a.lerp(b,sliding(0,1))
 let a,d,h,fov,target,macro=0
 const L=lead
 switch(j){
 case 0:
  // Cut on the downbeat after the mirrored question.
  target=pivot(pt(-.073,.821,.54),pt(-.033,1.121,.312))
  d=sliding(1.032,1.797);a=sliding(-.895,-.394);h=sliding(.376,-.161);fov=sliding(35,38);macro=1-u*.6
  break
 case 1:
  target=pivot(pt(-.121,.747,.261),pt(-.032,1.021,.319))
  a=sliding(-.61,.744);d=sliding(3.125,2.095);h=sliding(-.421,.589);fov=38.6
  break
 case 2:
  target=pivot(pt(.113,.955,.452),pt(.075,.879,.545)).lerp(L.neck,.118)
  a=sliding(.822,.222);d=sliding(1.217,1.468);h=sliding(.055,-.067);fov=35.51;macro=.94
  break
 case 3:
  target=pivot(pt(-.024,.796,.472),pt(-.023,.697,.452))
  a=sliding(-.667,-.265);d=sliding(1.646,1.168);h=sliding(1.08,.43);fov=36.5;macro=.69
  break
 case 4:{
  const arrive=ease(11.053,12.573,t)
  target=pt(-.083-.352*bell(11.995,.469,t),.86-.597*arrive,.17)
  a=sliding(.41,-.526);d=2.866+2.113*arrive-.347*q;h=-.325+1.238*arrive;fov=39.69
  break}
 case 5:
  target=pivot(pt(-.036,1.271,.22),pt(-.077,1.398,.136)).lerp(L.eye,.316)
  a=sliding(-.928,.109);d=sliding(1.368,.786);h=sliding(-.044,.199);fov=34.55;macro=.89+.11*q
  break
 case 6:
  target=pivot(pt(-.124,.38,.089),pt(.039,.917,.328))
  a=sliding(.672,-.388);d=sliding(4.172,2.354);h=sliding(1.088,-.138);fov=38.76
  break
 case 7:
  target=pivot(pt(-.031,.798,.551),pt(-.082,.793,.49))
  a=sliding(.626,.136);d=sliding(.506,.981);h=sliding(.105,.18);fov=31.488;macro=.98
  break
 case 8:
  target=pt(-.076-.237*ease(24.61,25.32,t),.994+.04*q,.233)
  a=sliding(.522,-.185);d=sliding(2.31,1.966);h=sliding(-.126,.04);fov=39.318
  break
 case 9:
  target=pivot(pt(-.32,.132,.52),pt(-.225,.099,.441))
  a=sliding(-.542,-.028);d=sliding(.623,.881);h=sliding(.081,.014);fov=35.24;macro=.98
  break
 case 10:
  target=pivot(pt(-.147,.911,.25),pt(.08,.75,.21))
  a=sliding(-.694,.163);d=sliding(2.415,3.54);h=sliding(.064,.544);fov=39.21
  target.x+=.345*ease(29.37,30.154,t)
  break
 case 11:
  target=pivot(pt(-.711,.81,.18),pt(-.801,.95,.27))
  a=sliding(.261,-.34);d=sliding(3.11,2.59);h=sliding(.178,-.297);fov=39.01
  break
 case 12:
  target=pivot(pt(-.147,.968,.281),pt(.173,1.053,.226))
  a=sliding(-.607,.444);d=sliding(2.324,2.104);h=sliding(.158,-.164);fov=37.91
  break
 case 13:
  target=pivot(pt(.68,.967,.135),pt(.817,.786,.118))
  a=sliding(.347,-.186);d=sliding(2.63,3.26);h=sliding(-.226,.46);fov=38.91
  break
 case 14:
  target=pt(.476*sin((t-36.411)*4.0),.78+.019*q,.24)
  a=sliding(-.169,.179);d=sliding(4.107,3.42);h=sliding(.426,-.125);fov=39.06
  break
 case 15:
  target=pt(-.048,1.298,.122).lerp(L.eye,.418)
  a=sliding(-.41,-.17);d=sliding(1.532,1.02);h=sliding(-.093,.027);fov=35;macro=.875
  break
 case 16:
  target=pivot(pt(.0,.109,.13),pt(-.12,.707,.16))
  a=sliding(.403,-.169);d=sliding(4.935,3.325);h=sliding(.765,.1);fov=39.618
  break
 case 17:
  target=pivot(pt(-.043,1.012,.227),pt(.666,.835,.176))
  a=sliding(-.751,.244);d=sliding(2.053,3.426);h=sliding(-.192,.264);fov=38.02
  break
 case 18:
  target=pivot(pt(-.676,.869,.203),pt(-.029,.748,.209))
  a=sliding(-.384,.098);d=sliding(2.862,3.732);h=sliding(-.277,-.051);fov=40.97
  break
 case 19:{
  let whip=ease(47.59,47.884,t),pull=ease(48.042,49.294,t),fly=1-(1-pull)**2.1,crane=ease(48.516,50.306,t)
  let star=ease(49.583,51.855,t)
  target=pt(-.066,1.292,.219).lerp(L.eye,.613).lerp(pt(0,1.124+1.132*crane-.21*star,.093),fly)
  a=-.218+.167*whip-.127*fly+.38*star
  d=1.617-.865*whip+4.735*fly+.535*crane-.27*star
  h=mix(.133-.144*whip,.226-target.y+.157*star,fly)
  fov=34.041+17.45*fly+3.16*crane;macro=whip*(1-fly)
  break}
 case 20:
  target=pivot(pt(-.952,.873,.239),pt(-.069,1.041,.232))
  a=sliding(-.539,.229);d=sliding(2.683,2.137);h=sliding(-.381,.342);fov=38.11
  break
 case 21:{
  let glide=ease(54.282,55.087,t),down=ease(55.373,56.891,t),arrive=ease(55.981,57.84,t)
  target=pt(-.013,mix(1.278+.131*glide,.016,down),.132)
  a=.036*(1-down)
  d=4.632+.514*glide-.301*arrive
  h=mix(-.864-.146*glide,.561-.104*arrive,down)
  fov=mix(43.631,39.727,down)
  break}
 }
 camera.position.copy(target).add(pt(sin(a)*d,h,cos(a)*d))
 if(camera.position.y<=.01)throw Error('Floor crossing at '+t)
 camera.fov=fov;camera.lookAt(target)
 camera.updateProjectionMatrix();camera.updateMatrixWorld(true)
 reflectionCamera.position.copy(camera.position);reflectionCamera.position.y*=-1
 target.y*=-1;reflectionCamera.fov=fov;reflectionCamera.lookAt(target)
 reflectionCamera.updateProjectionMatrix();reflectionCamera.updateMatrixWorld(true)
 ui.eye.value.copy(camera.position);ui.lens.value=Math.tan(fov*PI/360)
 ui.baseDir.value.set(0,0,-1).applyQuaternion(camera.quaternion)
 ui.dX.value.set(1,0,0).applyQuaternion(camera.quaternion)
 ui.dY.value.set(0,1,0).applyQuaternion(camera.quaternion)
 ui.wide.value=ease(2.1,4.6,d);ui.macro.value=macro;ui.when.value=t
 return j
}
