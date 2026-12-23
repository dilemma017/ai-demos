import base64,os,subprocess,sys,glob
B=os.path.dirname(os.path.abspath(__file__));A=B+'/assets'
F=B+'/fonts/node_modules/@fontsource'
sub={'Era0':('sora/files/sora-latin-200-normal','0123456789'),'Era1':('barlow-condensed/files/barlow-condensed-latin-800-normal','0123456789'),'Era2':('orbitron/files/orbitron-latin-900-normal','0123456789'),'Era3':('racing-sans-one/files/racing-sans-one-latin-400-normal','0123456789')}
d=lambda p,m:'data:%s;base64,%s'%(m,base64.b64encode(open(p,'rb').read()).decode())
os.makedirs(A+'/font',exist_ok=True);fo=[]
for k,(p,t) in sub.items():
    o=f'{A}/font/{k}.woff2'
    if not os.path.exists(o):subprocess.check_call(['pyftsubset',f'{F}/{p}.woff2',f'--text={t}','--flavor=woff2',f'--output-file={o}'])
    fo.append(f"{k}:'{d(o,'font/woff2')}'")
im=[f"{k}:'{d(f'{A}/{k}.webp','image/webp')}'" for k in('sky','noise','rock','asph','water','leaf')]
au=[f"{os.path.basename(p)[:-4]}:'{d(p,'audio/mpeg')}'" for p in sorted(glob.glob(A+'/snd/*.mp3'))]
code='const ASSETS={img:{%s},font:{%s},snd:{%s}};\n'%(','.join(im),','.join(fo),','.join(au))
for f in('hud','world','models','shaders','gl','retro','wave','audio','main'):code+=open(f'{B}/src/{f}.js').read()+'\n'
h=open(B+'/src/index.tpl.html').read().replace('/*CODE*/',code);open(B+'/out/ten-years-per-hit.html','w').write(h);print(len(h)/1e6,'MB')
