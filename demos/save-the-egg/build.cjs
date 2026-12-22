const fs = require('fs'), r = f => fs.readFileSync(__dirname + '/src/' + f, 'utf8');
fs.writeFileSync(__dirname + '/arena.html', r('page.html').replace('/*SIM*/', () => r('sim.js')).replace('/*APP*/', () => r('host.js') + r('draw.js') + r('audio.js') + r('app.js')));
