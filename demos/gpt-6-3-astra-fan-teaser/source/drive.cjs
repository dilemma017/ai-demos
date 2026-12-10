// usage:
//   node drive.cjs png out_dir n1 n2 ...      → PNG stills of given frames
//   node drive.cjs seg out.mp4 start end      → encode frames [start,end) to H.264 segment
//   node drive.cjs export hits.json           → dump HITS + typing schedule for the SFX synth
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const { spawn } = require('child_process');
const fs = require('fs');
const W = 1920, H = 1080;
const ENC = ['-c:v', 'libx264', '-profile:v', 'high', '-level:v', '4.2', '-preset', 'slow', '-crf', '16', '-maxrate', '100M', '-bufsize', '200M',
  '-tune', 'grain', '-x264-params', 'aq-mode=3:chroma-qp-offset=-3', '-pix_fmt', 'yuv420p',
  '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-r', '60'];
const VF = 'vflip,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p';

function ff(args) { const p = spawn('ffmpeg', args, { stdio: ['pipe', 'inherit', 'inherit'] }); const done = new Promise((r, j) => p.on('close', c => c === 0 ? r() : j(new Error('ffmpeg ' + c)))); return { p, done }; }
async function write(stream, buf) { if (!stream.write(buf)) await new Promise(r => stream.once('drain', r)); }

(async () => {
  const [mode, out, ...rest] = process.argv.slice(2);
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-background-timer-throttling'] });
  const p = await b.newPage({ viewport: { width: W, height: H } });
  p.on('console', m => console.log('PAGE:', m.text()));
  p.on('pageerror', e => { console.log('PAGE ERROR:', e.message.slice(0, 4000)); process.exit(1); });
  await p.goto('file://' + __dirname + '/render.html');
  await p.waitForFunction(() => window.READY === true, null, { timeout: 180000 });
  const t0 = Date.now();
  if (mode === 'export') {
    fs.writeFileSync(out, JSON.stringify(await p.evaluate(() => window.EXPORT), null, 1));
  } else if (mode === 'png') {
    fs.mkdirSync(out, { recursive: true });
    for (const s of rest) {
      const n = +s; const t1 = Date.now();
      const data = Buffer.from(await p.evaluate(n => window.grab(n), n), 'base64');
      const e = ff(['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${W}x${H}`, '-i', '-', '-vf', 'vflip', '-frames:v', '1', `${out}/f${String(n).padStart(3, '0')}.png`]);
      e.p.stdin.end(data); await e.done;
      console.log('frame', n, (Date.now() - t1) + 'ms');
    }
  } else if (mode === 'raw') {          // raw dir a b shard nshard  → bottom-up RGB24 frames
    fs.mkdirSync(out, { recursive: true });
    const a = +rest[0], z = +rest[1], sh = +(rest[2] || 0), ns = +(rest[3] || 1);
    const LIST = process.env.FRAMES ? process.env.FRAMES.split(',').map(Number) : null;
    for (let n = a; n < z; n++) {
      if (LIST && !LIST.includes(n)) continue;
      if (n % ns !== sh) continue;
      const f = `${out}/f${String(n).padStart(4, '0')}.rgb`;
      if (fs.existsSync(f)) continue;
      fs.writeFileSync(f + '.part', Buffer.from(await p.evaluate(n => window.grab(n), n), 'base64')); fs.renameSync(f + '.part', f);
      if (n % 20 < ns) console.log('raw', n, ((Date.now() - t0) / 1000).toFixed(0) + 's');
    }
  } else if (mode === 'seg') {
    const a = +rest[0], z = +rest[1]; const tmp = out.replace(/\.mp4$/, '.part.mp4');
    const e = ff(['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${W}x${H}`, '-r', '30', '-i', '-', '-vf', VF, ...ENC, tmp]);
    for (let n = a; n < z; n++) {
      const data = Buffer.from(await p.evaluate(n => window.grab(n), n), 'base64');
      await write(e.p.stdin, data);
      if ((n - a) % 10 === 0) console.log(out, 'frame', n, ((Date.now() - t0) / 1000).toFixed(0) + 's');
    }
    e.p.stdin.end(); await e.done; fs.renameSync(tmp, out);
  }
  console.log('done', ((Date.now() - t0) / 1000).toFixed(1) + 's');
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
