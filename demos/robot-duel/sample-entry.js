// Robot Duel sample entry. It is valid, simple and deliberately weak:
// it leaves budget unspent, drives straight at the enemy and ignores every hazard.
const robot = {
  name: 'Tin Lunchbox',
  chassis: 'light',
  wheels: 'slick',
  armor: { front: 6 },
  weapons: [{ type: 'hammer', mount: 'front' }]
};

function control(state) {
  const { me, enemy } = state;
  const bearing = Math.atan2(enemy.y - me.y, enemy.x - me.x);
  let error = bearing - me.angle;
  while (error > Math.PI) error -= 2 * Math.PI;
  while (error < -Math.PI) error += 2 * Math.PI;

  return {
    throttle: 0.5,
    turn: Math.max(-0.6, Math.min(0.6, error)),
    fire: [state.tick % 150 === 0] // swings on a timer, whether or not anyone is there
  };
}
