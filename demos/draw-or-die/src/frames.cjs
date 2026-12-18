const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),assert=require('node:assert/strict');
const root=__dirname, file=n=>path.join(root,n);
const shell=process.env.CHROME_HEADLESS_SHELL || 'chrome-headless-shell';
const html=fs.readFileSync(file('Draw or Die.html'),'utf8').replace('<head>',"<head><meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'; script-src 'unsafe-inline';style-src 'unsafe-inline'\">");
const tmp=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'draw-die-'));
function render(code,job){
  const filename=path.join(tmp,job+'.html');
  fs.writeFileSync(filename,html.replace('</body>',()=>'<script>'+code+'</script></body>'));
  const r=cp.spawnSync(shell,['--user-data-dir='+path.join(tmp,'profile'),'--disable-background-networking','--disable-extensions','--disable-gpu','--dump-dom',require('url').pathToFileURL(filename).href],{encoding:'utf8',windowsHide:true,timeout:65000,maxBuffer:120e6});
  const data=r.stdout?.match(/IMAGES([A-Za-z0-9+\/=|]+)ENDIMAGES/);
  if (!data)throw Error(String(r.error||'')+r.stderr?.slice(-1000));
  return data[1].split('|').map(v=>Buffer.from(v,'base64'));
}
function drawFrames(start,end){
  const f=document.getElementById('filmCanvas'),api=window.DRAW_OR_DIE;
  api.setRenderResolution(3840,2160);
  if(f.width!==3840||f.height!==2160)throw Error('Wrong backing size');
  const data=[];
  for(let n=start;n<end;n++){
    api.renderFrame(n);
    data.push(f.toDataURL('image/jpeg',1).split(',')[1]);
  }
  document.body.textContent='IMAGES'+data.join('|')+'ENDIMAGES';
}
function checks(){
  const f=document.getElementById('filmCanvas'),api=window.DRAW_OR_DIE;
  api.setRenderResolution(3840,2160);
  const c=document.createElement('canvas'),ctx=c.getContext('2d');
  const grid=(times,rect,w,h,cols)=>{
    c.width=w*cols;c.height=(h+20)*Math.ceil(times.length/cols);
    times.forEach((v,i)=>{
      const x=i%cols*w,y=Math.floor(i/cols)*(h+20);
      api.renderFrame(Math.round(v*60));ctx.drawImage(f,...rect.map(a=>a*2),x,y,w,h);
      ctx.fillStyle='white';ctx.font='16px sans-serif';ctx.fillText(v+' s',x+6,y+h+16);
    });
    return c.toDataURL('image/jpeg',.97).split(',')[1];
  };
  document.body.textContent='IMAGES'+[
    grid([2.68,2.77,2.85,2.93,3,3.05,3.1,3.2,3.3,3.37,3.4,3.5,3.64,3.78,3.85,4.15],[278,305,640,520],380,309,4),
    grid([10.88,11.13,11.25,11.33,11.45,11.55,11.68,11.8,12.05,12.37,12.7,13.07,13.13,13.22,13.36,13.46],[620,330,820,400],430,210,4)
  ].join('|')+'ENDIMAGES';
}
if(process.argv[2]==='check'){
  render('('+checks.toString()+')()','check').forEach((img,i)=>fs.writeFileSync(file('check'+i+'.jpg'),img));
} else if(process.argv[2]==='frames'){
  const dest=process.argv[3],lane=Number(process.argv[4]);
  for(let n=lane*10;n<1080;n+=30){
    const data=render('('+drawFrames.toString()+')('+n+','+(n+10)+')',n);
    assert.equal(data.length,10);
    data.forEach((img,i)=>fs.writeFileSync(path.join(dest,(n+i)+'.jpg'),img,{flag:'wx'}));
    if(n%150<30)console.log(n,Date.now());
  }
} else if(process.argv[2]==='all'){
  const dest=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'draw-frames-'));console.log(dest);
  fs.writeFileSync(file('render.json'),JSON.stringify({dest,started:new Date(),width:3840,height:2160,frames:1080,fps:60}));
  for(let i=0;i<3;i++){
    const child=cp.spawn(process.execPath,[__filename,'frames',dest,String(i)],{stdio:'inherit',windowsHide:true});
    child.on('exit',code=>{if(code)process.exitCode=1;});
  }
}
