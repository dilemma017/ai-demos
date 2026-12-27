import base64,json,sys,os
b=lambda p:base64.b64encode(open(p,'rb').read()).decode()
js='\n'.join(open('src/'+f).read() for f in ['core.js','shaders.js','world.js','sim.js','render.js','hud.js','shots.js','film.js','game.js'] if os.path.exists('src/'+f))
snd=''
if os.path.exists('out/gamesnd.json'): snd=open('out/gamesnd.json').read()
html=open('src/index.html').read().replace('/*FONT5*/',b('src/barlow-condensed-latin-500-normal.woff2')).replace('/*FONT7*/',b('src/barlow-condensed-latin-700-normal.woff2')).replace('/*ATID*/',b('out/id.webp')).replace('/*ATLI*/',b('out/li.webp')).replace('/*PEOPLE*/',open('out/people.json').read()).replace('/*SND*/',snd or '{}').replace('/*JS*/',js)
open('out/the-rectangle-final.html','w').write(html);print(len(html)//1024,'KB')
