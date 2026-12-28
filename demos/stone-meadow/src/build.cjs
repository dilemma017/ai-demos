// Run with Node.js. The game itself needs no build step or server.
const fs = require('node:fs');
const path = require('node:path');
const read = file => fs.readFileSync(path.join(__dirname, file), 'utf8');
const parts = ['game.js', 'geometry.js', 'assets.js', 'meadow.js', 'sound.js', 'controls.js'];
const code = parts.map(read).join('');
const html = read('page.html').replace('/* INSERT_GAME_HERE */', () => code);
fs.writeFileSync(path.join(__dirname, '..', 'stone-meadow.html'), html);
