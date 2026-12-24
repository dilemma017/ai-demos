const fs=require('node:fs'),path=require('node:path');
const get=(...parts)=>path.join(__dirname,'..',...parts);
for(const p of ['out','checks']) fs.mkdirSync(get(p),{recursive:true});
module.exports={
  get, ffmpeg:process.env.FFMPEG_PATH || 'ffmpeg',
  chrome:process.env.CHROME_PATH,
  three:path.resolve(path.dirname(require.resolve('three')),'..'),
  puppeteer:require('puppeteer-core')
};
