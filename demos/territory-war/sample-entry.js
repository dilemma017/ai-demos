/* Territory War sample entry. Deliberately weak: it shows the API and little else.
   It never splits, never scouts, ignores enemies, mines and crates,
   and spreads its reinforcements without a plan. */
function strategy(state, memory) {
  const orders = [];
  const points = state.map.points;

  // Each squad walks to one fixed capture point and stays there forever.
  if (!memory.sent) {
    memory.sent = true;
    state.squads.forEach((squad, i) => {
      const goal = points[i % points.length];
      orders.push({ type: "move", squad: squad.id, x: goal.x, y: goal.y });
    });
  }

  // Now and then, add a few units to whichever squad is listed first.
  if (state.me.supply >= 40 && state.squads.length > 0) {
    orders.push({ type: "reinforce", squad: state.squads[0].id, count: 40 });
  } else if (state.squads.length === 0 && state.me.supply >= 10) {
    orders.push({ type: "reinforce", count: 40, x: points[0].x, y: points[0].y });
  }

  return orders;
}
