const cp=require("child_process"),fs=require('fs');const path = require('node:path');
const out = path.resolve(__dirname, '../out');
fs.mkdirSync(out, { recursive: true });
process.chdir(out);
const execute=(exe,...args)=>{const r=cp.spawnSync(exe,args,{stdio:"inherit"});if(r.error)throw r.error;if(r.status!==0)process.exit(r.status||1)};
execute(process.env.CSC_PATH || path.join(process.env.SystemRoot || 'C:/Windows','Microsoft.NET/Framework64/v4.0.30319/csc.exe'),'/nologo','/unsafe','/optimize+','/platform:x64','/out:Film.exe',...['Motion.cs','Materials.cs','Street.cs','Camera.cs'].map(f=>path.join(__dirname,f)));
execute(path.join(out,'Film.exe'),...process.argv.slice(2));
