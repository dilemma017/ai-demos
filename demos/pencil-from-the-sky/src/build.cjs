// Run with Node.js. The original HTML acts as the offline asset library.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const read = file => fs.readFileSync(path.resolve(__dirname, file), 'utf8');
const original = read('../original/pencil-from-the-sky.html');
const assets = original.match(/data:(?:font\/woff|image\/webp|audio\/mpeg);base64,[A-Za-z0-9+\/=]+/g);
if (assets?.length !== 19) throw new Error('Expected the original game with its 19 embedded assets.');
const page = read('page.html');
const marker = '/* GAME_SCRIPT */';
if (page.split(marker).length !== 2) throw new Error('Missing or duplicated script marker.');
const expand = text => text.replace(/__PENCIL_ASSET_(\d+)__/g, (_, index) => {
    if (!assets[index]) throw new Error('Unknown asset ' + index);
    return assets[index];
});
const script = expand(read('game.js'));
new vm.Script(script);
const output = path.join(__dirname, '..', 'pencil-local.html');
fs.writeFileSync(output, expand(page).replace(marker, () => script));
console.log('Open ' + output);
