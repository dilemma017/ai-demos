(function(G,T){
'use strict';
G.createView=function(canvas){
 const mobile=matchMedia('(pointer:coarse)').matches||Math.min(innerWidth,innerHeight)<560;
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance',stencil:false});
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(56,1,.015,2500);
 const sun=new T.DirectionalLight(0xffefd0,2.1);sun.position.set(-.69,.67,-.29);
 scene.add(sun,new T.HemisphereLight(0xe4f4ff,0xd4e59e,1.83));
 scene.background=new T.Color(0x5ca4c8);
 const coast=document.querySelector('#coast');
 let initial=coast?G.firstView(camera,coast):null;
 let sf,course,gear,full=false;
 const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
 const ready=(async()=>{
   try{
     if(initial)await pause(60);
     sf=G.makeSurface(scene,mobile);
     // Decode the large local maps off the draw path. Upload them separately so
     // a drag already in progress can keep receiving pointer events.
     const maps=sf.ready.then(async()=>{
       const textures=['skyMap','waveMap','rockMap','bumpMapRaw','turfMap'].map(k=>sf.uniforms[k].value);
       await Promise.all(textures.map(async t=>{
         try{await t.image?.decode?.()}catch{} // A failed map keeps its procedural fallback.
       }));
       for(const t of textures){
         if(full)break;
         renderer.initTexture(t);
         await pause(9);
       }
     });
     // Keep the same environment clock as the full renderer from time zero.
     const opening=new G.Course();
     sf.update(opening,camera,opening.b);
     if(initial)await pause(8);
     course=await G.makeCourse(scene,sf,mobile);
     if(initial)await pause(10);
     gear=G.makeEquipment(scene,sf,mobile);
     await renderer.compileAsync(scene,camera);
     await Promise.race([maps,pause(105)]);
     // The procedural sea and turf remain playable if finer maps are delayed.
     full=true;return sf.ready;
   }catch(error){document.getElementById('problem').hidden=false;throw error}
 })();
 const info={renderer,camera,ready,get detailed(){return full},
   resize(w,h){
     const desired=Math.min(mobile?1.4:1.75,devicePixelRatio||1);
     renderer.setPixelRatio(Math.min(desired,Math.sqrt((mobile?1200000:8294400)/(w*h))));
     renderer.setSize(w,h,false);camera.aspect=w/h;
   },
   draw(c,s,b){
     G.placeCamera(camera,c,s,b);
     if(initial&&(!full||(c.time<.24&&!c.stroke))){
       if(sf)sf.update(c,camera,b);
       initial.draw(renderer,c,s,b,canvas.height);return;
     }
     if(!full)return;
     if(initial){initial.dispose();initial=null}
     sf.update(c,camera,b);course.update(c,camera);gear.update(c,s,b,canvas.height,camera.aspect);
     renderer.render(scene,camera);
   }
 };
 return info;
};
})(Green,THREE);
