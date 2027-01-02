(function(G){
'use strict';
const by=id=>document.getElementById(id);
function meters(d){
  if(d===0)return 'Ace';
  return d<1?Math.max(1,Math.round(d*100))+' cm':d.toFixed(2)+' m';
}
function sideOf(b){
  const z=b.z-G.FLAG;
  return Math.abs(b.x)>Math.abs(z)?(b.x>0?'right':'left'):(z<0?'short':'long');
}
G.createHud=function(sound){
  const ids='tips weather aim pull fill gauge readout phase yards needle speed subtitle result outcome score feedback mute'.split(' ');
  const n=Object.fromEntries(ids.map(id=>[id,by(id)]));
  const set=(el,text)=>{if(el.textContent!==text)el.textContent=text};
  function show(el,yes){if(el.hidden===Boolean(yes))el.hidden=!yes}
  let first=true;
  const sync=()=>{n.mute.classList.toggle('off',!!sound?.muted);n.mute.setAttribute('aria-label',sound?.muted?'Enable sounds':'Mute sounds')};
  function toggleMute(){sound?.toggle();sync()}
  n.mute.addEventListener('click',toggleMute);sync();
  by('next').addEventListener('click',()=>game.retry());
  return {
    toggleMute,
    strike(){first=false},
    retry(){show(n.result,false)},
    draw(c,s,b,best,won){
      const onTee=c.state==='tee',done=c.finish!==null,ready=done&&c.time-c.finish>.34;
      const wind=G.wind(c.time,0,0,G.TEE);
      const record=Number.isFinite(best)?'BEST  '+meters(best).toUpperCase():'ONE SHOT';
      set(n.subtitle,record+'  ·  155 M');
      show(n.weather,onTee);show(n.tips,onTee&&!s.active&&first);
      show(n.aim,onTee&&s.active);show(n.pull,onTee&&s.lock);
      show(n.readout,!onTee&&!done);show(n.result,ready);
      if(onTee){
        set(n.speed,Math.hypot(wind.x,wind.z).toFixed(1));
        n.needle.setAttribute('transform','rotate('+(Math.atan2(wind.x,wind.z)-s.aim)*57.29578+' 30 30)');
        if(s.lock){
          n.fill.style.transform='scaleX('+s.draw/1.48+')';
          set(n.gauge,Math.round(Math.min(1.48,s.deep/.208)*100)+'%');
        }
      }else if(!done){
        set(n.phase,c.landing?'TO THE PIN':'CARRY');
        set(n.yards,c.landing?meters(G.range(b.x,b.z)):Math.round(Math.hypot(b.x,b.z))+' m');
      }else if(ready){
        const water=c.state==='water',ace=c.state==='hole';
        set(n.outcome,water?'IN THE WATER':ace?'LAST GREEN':won?'PERSONAL BEST':'ON THE GREEN');
        set(n.score,water?(c.left?'Rolled off':'Splash'):ace?'Hole in one':meters(c.distance));
        const direction=sideOf(b);
        const miss=c.left?(direction==='left'||direction==='right'?'Off the '+direction+' edge. Aim '+(direction==='right'?'left':'right')+'.':'Find a softer landing'):direction==='short'?'Add a little power':direction==='long'?'Ease up on the swing':'Aim a little '+(direction==='right'?'left':'right');
        const near=direction==='short'?'short':direction==='long'?'past':'to the '+direction;
        set(n.feedback,water?miss:ace?'Straight into the cup.':near==='past'?'Past the pin':near[0].toUpperCase()+near.slice(1)+' of the pin');
      }
    }
  };
};
})(Green);
