function design(info) {
  var nodes = [], members = [], H = 100, W = 36, S = W / 2, X0 = 70, NT = 4;
  function N(x, y, anchor, gusset) { nodes.push({ x: x, y: y, anchor: !!anchor, gusset: !!gusset }); return nodes.length - 1; }
  function M(a, b, type) { members.push({ a: a, b: b, type: type }); }
  [-1, 1].forEach(function (s) {
    var base = [], top = [];
    for (var k = 0; k <= NT; k++) base.push(N(s * (X0 + W * k), 0, true, false));
    for (var k = 0; k < NT; k++) top.push(N(s * (X0 + S + W * k), H, false, true));
    for (var k = 0; k < NT; k++) { M(base[k], top[k], 'beam'); M(top[k], base[k + 1], 'beam'); }
    for (var k = 0; k < NT - 1; k++) M(top[k], top[k + 1], 'beam');
    for (var k = 0; k < NT; k++) M(base[k], base[k + 1], 'rope');
  });
  return { egg: { y: 34 }, nodes: nodes, members: members };
}
function tick(state) {
  if (state.round.phase !== 'break' || state.repairKits < 1) return null;
  var best = -1, hp = 0.75;
  for (var i = 0; i < state.members.length; i++) {
    var m = state.members[i];
    if (!m.broken && m.health < hp) { hp = m.health; best = i; }
  }
  return best < 0 ? null : { repair: [best] };
}
