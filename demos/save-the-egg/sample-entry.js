// Save the Egg: deliberately weak sample entry.
// Two thin legs and a flat roof. It has no diagonals, so it folds sideways,
// and nothing holds the egg. Use it to check the format, then beat it.

function design(info) {
  return {
    egg: { y: 34 },
    nodes: [
      { x: -90, y: 0 },
      { x: 90, y: 0 },
      { x: -90, y: 130 },
      { x: 90, y: 130 },
      { x: 0, y: 130 }
    ],
    members: [
      { a: 0, b: 2, type: 'beam' },
      { a: 1, b: 3, type: 'beam' },
      { a: 2, b: 4, type: 'beam' },
      { a: 4, b: 3, type: 'beam' }
    ]
  };
}

function tick(state) {
  return null;
}
