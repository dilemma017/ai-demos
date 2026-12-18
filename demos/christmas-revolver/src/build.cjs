const fs = require('node:fs');
const path = require('node:path');
const esbuild = require('esbuild');
const result = esbuild.buildSync({
  entryPoints: [path.join(__dirname, 'scene3.js')],
  bundle: true, format: 'iife', target: 'es2020', write: false
});
const head = '<!DOCTYPE html><html><head><meta charset="utf-8"><title>Christmas Revolver - skin preview</title><style>html,body{margin:0;background:#000}</style></head><body><script>';
fs.writeFileSync(path.join(__dirname, '..', 'rebuilt.html'), head + '\n' + result.outputFiles[0].text + '</script></body></html>\n');
