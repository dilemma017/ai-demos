'use strict';
TJ.panels=function(A){
 const T=TJ,P=A.profile,O=P.opts,el=id=>document.getElementById(id),layer=el('overlay'),modal=el('modal');
 const tag=(act,name,cls='',attr='')=>'<button class="'+cls+'" data-act="'+act+'" '+attr+'>'+name+'</button>';
 const brand='<div class="brand"><img src="media/tankjolt.svg" alt="TankJolt"></div>';
 const money=n=>'<span class="coins">⬡ '+Number(n).toLocaleString('en-US')+'</span>';
 let pick,category='h',news=[],marks=[],hint='',panel='records';
 function progress(){
  const rank=T.rank(P.xp),next=T.xpSteps[rank+1],floor=T.xpSteps[rank],ratio=next?(P.xp-floor)/(next-floor):1;
  return '<div class="milestone"><span><i class="badge tier'+Math.floor(rank/4)+'">'+'❯'.repeat(rank%4+1)+'</i> '+T.ranks[rank]+' · '+P.xp.toLocaleString('en-US')+' XP</span><span>'+(next?(next-P.xp).toLocaleString('en-US')+' TO '+T.ranks[rank+1]:'MAX RANK')+'</span></div>'+
   '<div class="meter"><div style="width:'+Math.min(100,ratio*100)+'%"></div></div>'
 }
 const ui={dialog:'',reset(){news=[];marks=[];hint='';this.dialog='';pick={...P.equip}},
 event(e){
  if(e.k==='kill'){
   let tanks=A.world.tanks;
   news.unshift({...e,killer:tanks[e.by].name,victim:tanks[e.id].name});news.length=Math.min(3,news.length)
  }
  if(e.k==='gold'||e.k==='assist'||e.id===0||e.by===0||e.k==='kill')marks.push(e);
  if(marks.length>70)marks.shift()
 },
 feed(){return {news,marks}},
 render(){
  const m=A.mode;document.body.dataset.mode=m;document.body.classList.toggle('touch',A.touch);
  document.body.classList.toggle('dialog',!!this.dialog);modal.hidden=!this.dialog;
  if(this.dialog){modal.innerHTML=dialogBody();return}
  modal.innerHTML='';
  if(m==='play'||m==='pause'){layer.innerHTML='';return}
  if(m==='entry'){
   layer.innerHTML='<header>'+brand+'<nav>'+tag('garage','GARAGE')+tag('settings','SETTINGS')+'</nav></header>'+
   '<div class="entry"><small>DRYDOCK 01 &nbsp; / &nbsp; FREE FOR ALL &nbsp; / &nbsp; 04:00</small>'+
   tag('start',A.touch?'TAP TO BATTLE':'PRESS ANY KEY TO BATTLE','primary')+
   '<div>'+(A.touch?'Left to drive &nbsp; / &nbsp; Right to aim & fire':O.classic?'WASD &nbsp; Drive &nbsp; / &nbsp; ← → &nbsp; Turret &nbsp; / &nbsp; ↓ &nbsp; Align &nbsp; / &nbsp; Space &nbsp; Fire':'WASD &nbsp; Drive &nbsp; / &nbsp; Mouse &nbsp; Aim &nbsp; / &nbsp; Left Click &nbsp; Fire')+'</div></div>';return
  }
  if(m==='garage'){layer.innerHTML=garage();return}
  const R=A.world.results,me=A.world.player;
  layer.innerHTML='<div class="end"><section class="interactive"><small>DRYDOCK 01 &nbsp; / &nbsp; AFTER ACTION</small><h1>'+R.list[0].name+(R.place===1?' WIN':' WINS')+'</h1>'+
    '<div class="row cap"><span>FINAL STANDINGS</span><span>K</span><span>D</span><span>A</span></div>'+
    R.list.map((t,i)=>'<div class="row '+(t.id?'':'lit')+'"><strong>'+(i+1)+' &nbsp; '+t.name+'</strong><span>'+t.kills+'</span><span>'+t.deaths+'</span><span>'+t.assists+'</span></div>').join('')+
    '<p class="fine">Ties favor fewer deaths, more assists, then earlier last kill and callsign.</p>'+
    '<div class="pay">'+money(R.cash)+' &nbsp; +'+R.xp+' XP'+(R.record?' &nbsp; PERSONAL BEST':'')+'</div>'+
    '<p><b>CR</b> &nbsp; Finish '+R.base+' · Kills '+me.kills*10+' · Assists '+me.assists*5+' · Place '+R.bonus+' · Gold '+R.gold+'</p>'+
    '<p><b>XP</b> &nbsp; Kills '+me.kills*100+' · Assists '+me.assists*40+' · Win '+(R.place===1&&R.base?300:0)+' · Gold '+me.gold*150+' · Bonuses '+(R.xp-me.kills*100-me.assists*40-me.gold*150-(R.place===1&&R.base?300:0))+'</p>'+progress()+
    '<p>Top streak '+P.stats.streak+' &nbsp; / &nbsp; You vs Ghost '+(me.frags.Ghost||0)+'–'+(R.list.find(t=>t.name==='Ghost')?.frags.YOU||0)+'</p>'+
    '<nav>'+tag('start','PLAY AGAIN','primary')+tag('garage','GARAGE')+tag('profile','RECORDS')+'</nav></section></div>'
 },
 action(a){
  const [op,key,n]=a.split('.');
  if(op==='settings'||op==='pause'){A.modal('settings');return}
  if(op==='profile'){A.modal(panel);return}
  if(op==='page'){panel=key;A.modal(panel);return}
  if(op==='center'){A.angle=A.world.player.a;A.pitch=0;return}
  if(op==='close'){
   this.dialog='';if(A.mode==='pause'){A.start();return}
  }
  if(op==='toggle'){O[key]=!O[key];A.save();A.audio?.configure()}
  if(op==='set'){O[key]=n;A.save();A.view?.quality?.(n)}
  if(op==='garage'){
   pick={...P.equip};A.mode='garage';this.dialog='';category='h';A.clear();A.unlock();
   A.view?.assemble?.(pick);A.audio?.start();A.audio?.mode('garage');
  }
  if(op==='category')category=key;
  if(op==='try'&&A.mode==='garage'){
   const old=pick[key];category=key;pick[key]=Number(n);
   if(old!==pick[key]){
    A.garage.swap=key==='h'||key==='w'?1:0;A.garage.kind=key;
    A.view?.assemble?.(pick,key);A.audio?.event({k:'hoist',id:0},A.world)
   }else A.garage.swap=0
  }
  if(op==='buy'&&T.buy(P,category,pick[category])){A.save();A.toast('Unlocked • '+T.products[category][pick[category]][0])}
  if(op==='equip'&&owned()){P.equip={...pick};A.save();A.toast('Loadout equipped')}
  if(op==='start'){if(A.mode==='garage'&&owned()){P.equip={...pick};A.save()}A.start();return}
  if(op==='reset'){pick={...P.equip};A.view?.assemble?.(pick);A.garage.swap=0}
  if(op==='skip')A.garage.swap=0;
  if(op==='rescue')return;
  this.render()
 },
 draw(){
   el('touch').classList.toggle('flipped',!!A.world.player.flip);
   if(T.hud)T.hud(A,news,marks);
   else if(A.mode==='play')layer.textContent=Math.ceil(240-A.world.time)+' s / '+Math.round(A.world.player.hp)+' HP'
 }};
 function owned(){return Object.keys(pick).every(k=>P.owned[k].includes(pick[k]))}
 function pickList(k){
  return T.products[k].map(([name,price],i)=>{
    const has=P.owned[k].includes(i),active=pick[k]===i;
    return tag('try.'+k+'.'+i,'<b>'+name+'</b><small>'+(P.equip[k]===i?'EQUIPPED':has?'✓ OWNED':price<0?'9 GOLD MEDALS':money(price))+'</small>',
     'part '+(active?'active':''),'aria-pressed="'+active+'"')
  }).join('')
 }
 function garage(){
  const [name,price]=T.products[category][pick[category]],can=owned(),have=P.owned[category].includes(pick[category]);
  const hull=T.hulls[pick.h],gun=T.guns[pick.w],old=T.hulls[P.equip.h],prev=T.guns[P.equip.w];
  const stat=(l,v,v0,s='',reverse=1)=>'<span>'+l+' <b class="'+(v===v0?'':(v-v0)*reverse>0?'plus':'less')+'">'+v+s+'</b>'+(v===v0?'':' <del>'+v0+'</del>')+'</span>';
  const cosmetic=category==='paint'||category==='trim';
  return '<header>'+brand+'<nav>'+money(P.credits)+tag('profile',T.ranks[T.rank(P.xp)]+ ' / '+P.xp+' XP','rank')+tag('settings','SETTINGS')+'</nav></header>'+
   '<div class="g-tabs interactive">'+Object.entries({h:'Hull',w:'Weapon',paint:'Paint',trim:'Markings'}).map(([k,v])=>tag('category.'+k,v,category===k?'active':'')).join('')+'</div>'+
   (cosmetic?'<section class="parts cosmetics interactive">'+pickList(category)+'</section>':
    '<section class="parts left interactive '+(category==='h'?'show':'')+'"><small>01 / HULL</small>'+pickList('h')+'</section>'+
    '<section class="parts right interactive '+(category==='w'?'show':'')+'"><small>02 / WEAPON</small>'+pickList('w')+'</section>')+
   '<footer class="interactive"><div class="compare">'+stat('HP',hull.hp,old.hp)+stat('KM/H',hull.speed,old.speed)+stat('PIVOT',hull.pivot,old.pivot,'s',-1)+stat('MASS',hull.mass,old.mass,'t')+
   stat(gun===T.guns[1]?'DPS':'HIT',gun.damage,gun===T.guns[1]||prev===T.guns[1]?gun.damage:prev.damage)+stat('TURN',gun.turn,prev.turn,'°/s')+'</div><nav>'+
   tag('reset','RESET')+tag('skip','SKIP','skip')+
   (have?(can?tag('equip','EQUIP'):tag('reset','LOCKED PREVIEW')):price<0?'<b>9 GOLD MEDALS</b>':price>P.credits?'<b>NEED '+(price-P.credits)+' MORE</b>':tag('buy','BUY '+name+' · '+price,'buy'))+
   tag('start',can?'BATTLE':'USE EQUIPPED','primary')+'</nav></footer>'
 }
 function dialogBody(){
  let k=ui.dialog,i=T.rank(P.xp);
  const close=tag('close',A.mode==='pause'?'RESUME':'BACK','primary');
  let content='';
  if(k==='settings'){
   const switcher=(name,prop,a,b)=>tag('toggle.'+prop,name+'<b>'+(O[prop]?a:b)+'</b>','setting');
   const slider=(name,prop,max=1)=>'<label>'+name+'<input type="range" min="0.05" max="'+max+'" value="'+O[prop]+'" step="0.01" data-option="'+prop+'"></label>';
   content='<h2>SETTINGS</h2>'+switcher('Desktop controls','classic','Classic','Modern')+
   '<p>'+(A.touch?'Drag on the left to drive. Aim or drag fire on the right.':O.classic?'WASD drive · ← → rotate · ↓ align · Space fire':'WASD drive · Mouse aim · Left fire · Right zoom · C align')+'</p>'+
   '<p>R after 3 s overturned · M map · P pause · Hold Longshot 1.2 s, release to fire. Full charge auto-releases after 3 s.</p>'+
   '<nav>'+['Ultra','High','Mobile'].map(v=>tag('set.quality.'+v,v,O.quality===v?'active':'')).join('')+'</nav>'+
   switcher('Minimap','map','On','Off')+switcher('Sound','mute','Muted','On')+slider('Effects','sfx')+(TJ.recordings?.service?slider('Garage music','music'):'')+slider('Aim speed','sensitivity',2)
  }else{
   content='<nav>'+['records','mastery','rivals','ranks'].map(v=>tag('page.'+v,v,v===k?'active':'')).join('')+'</nav>';
   if(k==='records'){
    const s=P.stats,best=P.medals.map(m=>m.rounds),n=best.indexOf(Math.max(...best));
    content+=progress()+'<h2>ASSIGNMENTS <small>+100 XP EACH</small></h2>'+P.quests.map(([j,v])=>'<p>'+T.tasks[j][0]+' <b>'+Math.floor(v)+' / '+T.tasks[j][1]+'</b></p>').join('')+
    '<h2>PERSONAL BESTS</h2><p>Rounds '+s.rounds+' · Wins '+s.wins+' · Kills '+s.total+' · Gold drops '+s.gold+'</p><p>Kills / round '+s.kills+' · Streak '+s.streak+' · Win streak '+s.chain+'</p><p>Shot '+s.longest+' m · Jump '+s.jump+' m · Ram '+s.ram+'</p><p>Favorite '+(s.rounds?T.hulls[Math.floor(n/3)].name+' / '+T.guns[n%3].name:'—')+'</p>'
   }else if(k==='ranks')content+='<div class="ranks">'+T.ranks.map((v,j)=>'<p class="'+(i===j?'lit':'')+'"><i class="badge tier'+Math.floor(j/4)+'">'+'❯'.repeat(j%4+1)+'</i> '+v+' · '+T.xpSteps[j].toLocaleString('en-US')+'</p>').join('')+'</div>';
   else if(k==='mastery')content+='<p>Bronze 10 kills · Silver 30 and 1 win · Gold 60, 3 wins and feat · 9 gold unlock Iron Legend</p>'+
    P.medals.map((m,j)=>'<p><b>'+['—','BRONZE','SILVER','GOLD'][T.medal(m)]+' / '+T.hulls[Math.floor(j/3)].name+' · '+T.guns[j%3].name+'</b> '+m.kills+' K / '+m.wins+' W<br>'+(m.feat?'✓ ':'')+T.feats[j]+'</p>').join('');
   else content+=Object.entries(P.history).map(([n,h])=>'<p><b>'+n+' · '+h.meet+' rounds</b><br>You '+h.for+' vs '+h.against+' · Rival wins '+h.wins+' · Last duel '+h.latest+'</p>').join('')||'<p>Finish a round to open the rivalry ledger.</p>'
  }
  return '<section class="interactive">'+content+'<div class="return">'+close+'</div></section>'
 }
 document.addEventListener('click',e=>{const b=e.target.closest('button[data-act]');if(!b)return;b.blur();ui.action(b.dataset.act)});
 modal.addEventListener('input',e=>{const k=e.target.dataset.option;if(!k)return;O[k]=+e.target.value;A.save();A.audio?.configure()});
 return ui
};
