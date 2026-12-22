// Save the Egg entry: a low braced plate shell with sprung outer supports, found by evolutionary search
// against the arena physics, with a controller that presets springs and ropes per attack and spends repair kits.
const BLUEPRINT = {"egg":{"y":34},"nodes":[{"x":-161,"y":0,"anchor":true,"gusset":true},{"x":161,"y":0,"anchor":true,"gusset":true},{"x":-149,"y":87,"anchor":false,"gusset":false},{"x":149,"y":87,"anchor":false,"gusset":false},{"x":-98,"y":0,"anchor":true,"gusset":true},{"x":98,"y":0,"anchor":true,"gusset":true},{"x":-155,"y":89,"anchor":false,"gusset":false},{"x":155,"y":89,"anchor":false,"gusset":false},{"x":-67,"y":186,"anchor":false,"gusset":false},{"x":67,"y":186,"anchor":false,"gusset":false},{"x":-149,"y":87,"anchor":false,"gusset":true},{"x":149,"y":87,"anchor":false,"gusset":true},{"x":-63,"y":128,"anchor":false,"gusset":false},{"x":63,"y":128,"anchor":false,"gusset":false},{"x":-157,"y":91,"anchor":false,"gusset":false},{"x":157,"y":91,"anchor":false,"gusset":false},{"x":-67,"y":186,"anchor":false,"gusset":false},{"x":67,"y":186,"anchor":false,"gusset":false},{"x":-63,"y":128,"anchor":false,"gusset":false},{"x":63,"y":128,"anchor":false,"gusset":false}],"members":[{"a":0,"b":4,"type":"plate"},{"a":1,"b":5,"type":"plate"},{"a":2,"b":0,"type":"plate"},{"a":3,"b":1,"type":"plate"},{"a":4,"b":2,"type":"plate"},{"a":5,"b":3,"type":"plate"},{"a":8,"b":10,"type":"rope","rest":1},{"a":9,"b":11,"type":"rope","rest":1},{"a":10,"b":0,"type":"plate"},{"a":11,"b":1,"type":"plate"},{"a":4,"b":10,"type":"plate"},{"a":5,"b":11,"type":"plate"},{"a":12,"b":15,"type":"rope","rest":1},{"a":13,"b":14,"type":"rope","rest":1},{"a":16,"b":2,"type":"rope","rest":1},{"a":17,"b":3,"type":"rope","rest":1},{"a":18,"b":7,"type":"rope","rest":1},{"a":19,"b":6,"type":"rope","rest":1},{"a":18,"b":10,"type":"plate"},{"a":19,"b":11,"type":"plate"},{"a":18,"b":8,"type":"rope","rest":0.946},{"a":19,"b":9,"type":"rope","rest":0.946}]};
const control = (function makeTick(ctl,rp){
  return s=>{const r=s.round,out={tension:[],repair:[]};
    const k=r.index<0?-1:r.index===9?3:['press','ball','quake'].indexOf(r.kind);
    if(k>=0) for(const [i,sc] of ctl){const m=s.members[i];if(m&&!m.broken&&sc[k]!=null)out.tension.push({member:i,scale:sc[k]})}
    if(r.phase!=='attack'&&r.index>=0&&s.repairKits>0){
      const th=r.index>=rp[0]?0.995:rp[1];let best=[];
      s.members.forEach((m,i)=>{if(m.broken)return;const h=Math.min(m.health,s.nodes[m.a].health,s.nodes[m.b].health);if(h<th)best.push([h-Math.abs(m.force)*1e-9,i])});
      best.sort((a,b)=>a[0]-b[0]);if(best.length)out.repair=[best[0][1]];}
    return out;};
})([[6,[1,1.14,1,1]],[7,[1,1.14,1,1]],[12,[1,1.14,0.75,1]],[13,[1,1.14,0.75,1]],[14,[1,1.14,1,1]],[15,[1,1.14,1,1]],[16,[1,1.14,0.75,1]],[17,[1,1.14,0.75,1]],[20,[1,1,1.04,1.17]],[21,[1,1,1.04,1.17]]], [8,0.8657275914516018]);

function design(info) { return BLUEPRINT; }
function tick(state) { return control(state); }
