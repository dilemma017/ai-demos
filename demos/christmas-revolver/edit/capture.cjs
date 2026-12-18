const fs = require('node:fs');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const pp = require('puppeteer-core');

async function main() {
  const name = process.argv.includes('--rebuilt') ? 'rebuilt.html' : 'index.html';
  const file = path.join(__dirname, '..', name);
  const html = fs.readFileSync(file, 'utf8');
  const plain = html.replace(/bgGroup\.visible\s*=\s*false/, 'bgGroup.visible = true');
  if (plain === html) throw Error('Missing bare background switch');
  if (!process.env.CHROME_PATH) throw Error('Set CHROME_PATH to a WebGL2 Chrome executable');
  const browser = await pp.launch({
    executablePath: process.env.CHROME_PATH, headless: true, pipe: true,
    args: ['--disable-background-networking', '--enable-gpu'],
    defaultViewport: {width: 1920, height: 1080, deviceScaleFactor: 1}
  });
  const test = process.argv.includes('--test');
  try {
    for (const bare of [false, true]) {
      const page = await browser.newPage();
      const output = path.join(__dirname, bare ? 'plain-frames' : 'gpu-frames');
      if (!test) fs.mkdirSync(output, {recursive: true});
      const errors = [];
      page.on('pageerror', err => errors.push(err.message));
      await page.setRequestInterception(true);
      page.on('request', req => {
        if (req.isNavigationRequest()) return req.respond({contentType: 'text/html', body: bare ? plain : html});
        return req.url().startsWith('data:') ? req.continue() : req.abort();
      });
      await page.goto(pathToFileURL(file).href + (bare ? '?render&bare' : '?render'), {timeout: 120000});
      const state = await page.evaluate(() => [window.READY, window.FRAMES, window.ZERO_NORMALS]);
      if (!state[0] || state[1] !== 540 || state[2] !== 0) throw Error(JSON.stringify({state, errors}));
      const frames = test ? (bare ? [0, 42] : [0, 170, 306, 450]) :
        Array.from({length: bare ? 43 : 495}, (_, i) => i);
      for (const frame of frames) {
        const image = await page.evaluate(f => window.grab(f, 0.96), frame);
        const bytes = Buffer.from(image.split(',')[1], 'base64');
        if (bytes.length < 12000 || errors.length) throw Error('Frame ' + frame + ' failed ' + errors.join(', '));
        if (test) console.log({bare, frame, bytes: bytes.length});
        else fs.writeFileSync(path.join(output, String(frame).padStart(4, '0') + '.jpg'), bytes, {flag: 'wx'});
      }
      await page.close();
    }
  } finally { await browser.close(); }
}
main().catch(e => { console.error(e); process.exitCode = 1; });
