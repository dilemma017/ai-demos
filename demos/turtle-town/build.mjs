import fs from 'node:fs';
import {build} from 'esbuild';
const r=await build({entryPoints:['src/main.js'],bundle:true,minify:true,format:'esm',write:false,absWorkingDir:import.meta.dirname});
const js=r.outputFiles[0].text.replaceAll('</script','<\\/script');
fs.writeFileSync(new URL('Turtle Town.html',import.meta.url),`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Turtle Town, a hand-cranked walking village</title><style>
*{box-sizing:border-box}html,body{margin:0;height:100%;background:#1a0f0b;overflow:hidden;color:#fbeed6;font:15px/1.45 "Segoe UI",system-ui,sans-serif}canvas{position:fixed;inset:0;display:block;touch-action:none}
#fade{position:fixed;inset:0;background:#120a07;pointer-events:none}
.hero{position:fixed;left:max(5vw,24px);bottom:max(7vh,28px);max-width:min(440px,88vw);transition:opacity .6s}h1{font:600 clamp(38px,5.4vw,68px)/1 Georgia,"Times New Roman",serif;margin:0 0 12px;letter-spacing:-.02em;text-shadow:0 2px 24px #000a}p{margin:0 0 20px;text-shadow:0 1px 12px #000c}
button{font:inherit;color:inherit;cursor:pointer;border:0;border-radius:10px}button:focus-visible,input:focus-visible{outline:3px solid #ffc766;outline-offset:2px}
.b{padding:12px 22px;background:#f0b24e;color:#2a160c;font-weight:650;margin-right:8px}.b:hover{background:#ffc766}.g{padding:12px 18px;background:#2a170ed9}.g:hover{background:#4a2b1a}
.bar{position:fixed;right:18px;top:18px;display:flex;gap:8px}.bar .g{padding:8px 14px;font-size:14px}
#panel{position:fixed;left:18px;top:18px;width:262px;max-height:calc(100vh - 36px);overflow:auto;background:#23130bea;border-radius:14px;padding:16px 16px 12px}#panel label{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:0 0 10px}#panel input{accent-color:#f0b24e}#ex{width:130px}#panel small{display:block;color:#d9bf9b;margin:10px 0 8px}
#leg button{display:flex;align-items:center;width:100%;gap:9px;padding:4px 6px;background:none;text-align:left;font-size:13px;border-radius:6px}#leg button:hover{background:#4a2b1a}#leg i{width:14px;height:14px;border-radius:4px;flex:none}#leg b{margin-left:auto;font-weight:400;color:#d9bf9b}
body:not([data-mode=idle]) .hero{opacity:0;pointer-events:none}body:not([data-mode=shop]) #panel{display:none}body[data-mode=idle] .bar{display:none}body[data-mode=film] .bar{opacity:.0;transition:opacity .3s}body[data-mode=film]:hover .bar,body[data-mode=film] .bar:focus-within{opacity:.85}
@media(max-width:640px){#panel{top:auto;bottom:12px;left:12px;right:12px;width:auto;max-height:34vh}}
</style></head><body data-mode="idle"><div id="fade"></div>
<div class="hero"><h1>Turtle Town</h1><p>One crank walks the turtle, runs the tram and turns the windmill.</p><button class="b" id="go">Try it</button><button class="g" id="ws">Open the workshop</button></div>
<div class="bar"><button class="g" id="re">Try it</button><button class="g" id="ws2">Workshop</button><button class="g" id="mu">Sound on</button></div>
<div id="panel"><label>Take apart<input id="ex" type="range" min="0" max="1" step=".01" value="0"></label><label>Show shell<input id="sh" type="checkbox" checked></label><label>Crank by itself<input id="au" type="checkbox" checked></label><small>Drag the crank to turn it yourself. Click a colour to download its STL files.</small><div id="leg"></div></div>
<script type="module">${js}</script></body></html>`);
console.log('html',fs.statSync(new URL('Turtle Town.html',import.meta.url)).size);
