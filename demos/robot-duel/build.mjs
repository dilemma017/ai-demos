// Assembles arena.html from src/. Run: node build.mjs
import fs from 'fs';
const rd = f => fs.readFileSync(new URL('src/' + f, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const side = (i, c) => `<div class="side ${c}"><div class="nm c${c}" id="hn${i}"></div><div class="hp"><div class="lag" id="lag${i}"></div><div class="fill" id="hp${i}"></div><span id="pc${i}"></span></div><div class="low"><svg id="parts${i}" viewBox="0 0 60 60"><rect data-p="core" x="19" y="15" width="22" height="30"/><rect data-p="wheel:left" x="10" y="14" width="7" height="32"/><rect data-p="wheel:right" x="43" y="14" width="7" height="32"/><rect data-p="panel:front" x="12" y="4" width="36" height="7"/><rect data-p="panel:rear" x="12" y="49" width="36" height="7"/><rect data-p="panel:left" x="1" y="12" width="7" height="36"/><rect data-p="panel:right" x="52" y="12" width="7" height="36"/></svg><div class="wps" id="wp${i}"></div></div></div>`;
const card = (i, c) => `<div class="card ${c}"><label>Entry ${'AB'[i]} name<input type="text" id="name${i}" maxlength="32" placeholder="Entry ${'AB'[i]}" autocomplete="off"></label><label class="pick">Choose entry file<input type="file" id="file${i}" accept=".js,text/javascript"></label><div class="stat" id="stat${i}">No file loaded</div></div>`;
const page = rd('page.html').replace('/*SIDES*/', () => side(0, 'a') + side(1, 'b')).replace('/*CARDS*/', () => card(0, 'a') + card(1, 'b'));
const js = ['sim.js', 'runner.js', 'audio.js', 'view.js', 'main.js'].map(rd).join('\n');
const html = page + '<script>' + rd('three.bundle.js') + '</script>\n<script>\n' + js + '</script>\n</body>\n</html>\n';
if (process.argv.includes('--check')) {
  const saved = fs.readFileSync(new URL('arena.html', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
  if (saved !== html) throw Error('arena.html differs from src');
  console.log('arena.html matches src');
} else {
  fs.writeFileSync(new URL('arena.html', import.meta.url), html);
}
