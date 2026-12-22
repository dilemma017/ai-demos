const { clamp, sm, rng } = SIM, L = SIM.LIM;
const COL = ['#ff7a59', '#b6a1ff'];

// The worker source is prelude + entry + postlude. The entry sees no network, clock or messaging API.
const PRELUDE = `'use strict';(()=>{
const post=self.postMessage.bind(self),on=self.addEventListener.bind(self),J=JSON,str=J.stringify,par=J.parse,clock=performance.now.bind(performance),freeze=Object.freeze,vals=Object.values,rnd=Math;
const deep=o=>{if(o&&typeof o==='object'){vals(o).forEach(deep);freeze(o)}return o};
let api=null;
Object.defineProperty(self,'__egg_register__',{configurable:true,value:a=>{api=a;delete self.__egg_register__;post({k:'ready',design:typeof a.design,tick:typeof a.tick})}});
on('message',ev=>{const d=ev.data;let r=null,err=null;const t0=clock();
 if(d.k==='seed'){let s=d.seed>>>0;rnd.random=()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};return}
 try{r=api[d.k](deep(d.v));r=r===undefined?null:str(r);if(r&&r.length>200000)throw Error('reply is larger than 200 kB');r=r===undefined?null:par(r)}catch(e){err=String(e&&e.message||e).slice(0,200);r=null}
 post({k:d.k,id:d.id,r,err,ms:clock()-t0})});
for(const n of ['postMessage','onmessage','addEventListener','fetch','XMLHttpRequest','WebSocket','WebTransport','EventSource','importScripts','indexedDB','caches','BroadcastChannel','MessageChannel','Worker','SharedWorker','navigator','performance','Date','crypto','setTimeout','setInterval','requestAnimationFrame','close','Atomics','SharedArrayBuffer','Temporal']){
 for(let o=self;o;o=Object.getPrototypeOf(o)){try{delete o[n]}catch(e){}}
 try{Object.defineProperty(self,n,{value:undefined,writable:false,configurable:false})}catch(e){}}
})();\n`;
const POSTLUDE = `\n;__egg_register__({design:typeof design==='function'?design:undefined,tick:typeof tick==='function'?tick:undefined});`;

class Host {
  constructor(src, seed) {
    this.id = 0; this.strikes = 0; this.off = false; this.wait = new Map(); this.note = '';
    const url = URL.createObjectURL(new Blob([PRELUDE + src + POSTLUDE], { type: 'text/javascript' }));
    this.w = new Worker(url);
    this.ready = new Promise((ok, no) => {
      const t = setTimeout(() => { this.kill(); no(Error('script did not finish loading within 2000 ms')); }, 2000);
      this.w.onmessage = e => {
        const d = e.data;
        if (d.k === 'ready') { clearTimeout(t); URL.revokeObjectURL(url); d.design === 'function' ? ok() : (this.kill(), no(Error('entry must define function design(info)'))); this.hasTick = d.tick === 'function'; return; }
        const p = this.wait.get(d.id); if (p) { this.wait.delete(d.id); p(d); }
      };
      this.w.onerror = e => { e.preventDefault(); clearTimeout(t); this.kill(); no(Error(`script error: ${e.message || 'could not load'} (line ${Math.max(1, (e.lineno || 1) - PRELUDE.split('\n').length + 1)})`)); };
    });
    this.w.postMessage({ k: 'seed', seed });
  }
  call(k, v, ms) {
    return new Promise(res => {
      const id = ++this.id; let t = 0;
      this.wait.set(id, d => { clearTimeout(t); res(d); });
      this.w.postMessage({ k, id, v });
      // A reply that is already queued still counts, so a busy main thread cannot cause a strike.
      t = setTimeout(() => setTimeout(() => { if (this.wait.delete(id)) res({ late: true }); }, 0), ms);
    });
  }
  async design() {
    await this.ready;
    const d = await this.call('design', SIM.info(), L.designMs);
    if (d.late) throw Error(`design() exceeded ${L.designMs} ms`);
    if (d.err) throw Error(`design() threw: ${d.err}`);
    const v = SIM.validate(d.r); if (!v.ok) throw Error(v.reason);
    return v;
  }
  async tick(view) {
    if (this.off || !this.hasTick) return null;
    const d = await this.call('tick', view, L.hangMs);
    if (!d.late && d.ms > L.tickMs) d.late = true;
    if (!d.late && !d.err) return d.r;
    this.note = d.late ? `tick() exceeded ${L.tickMs} ms` : `tick() threw: ${d.err}`;
    if (++this.strikes >= L.maxStrikes) { this.off = true; this.kill(); this.note += ', control switched off after 3 strikes'; }
    return null;
  }
  kill() { this.w.terminate(); }
}

const ENT = [null, null];
async function loadEntry(slot, name, src) {
  ENT[slot] = null; let h;
  try { h = new Host(src, 1); const v = await h.design(); ENT[slot] = { src, file: name, cost: v.cost, bp: v.blueprint }; return { ok: true, cost: v.cost }; }
  catch (e) { return { ok: false, reason: e.message }; }
  finally { if (h) h.kill(); }
}
const sideOf = (seed, slot) => seed % 2 === 0 ? 1 - slot : slot;
async function simulate(seed, onProgress) {
  const hosts = ENT.map(e => new Host(e.src, seed));
  try {
    const v = [];
    for (let i = 0; i < 2; i++) try { v[i] = await hosts[i].design(); } catch (e) { throw Error(`${names()[i]} rejected: ${e.message}`); }
    const slots = [sideOf(seed, 0), sideOf(seed, 1)];
    const m = await SIM.runMatch(seed, slots.map(s => v[s].blueprint), (side, view) => hosts[slots[side]].tick(view), onProgress);
    m.slots = slots; m.winSlot = m.winner < 0 ? -1 : slots[m.winner]; m.notes = hosts.map(h => h.note); m.strikes = hosts.map(h => h.strikes);
    m.surv = [0, 1].map(s => Math.max(0, Math.min(m.deaths[slots.indexOf(s)], m.duration) - SIM.SETTLE)); m.alive = [0, 1].map(s => m.deaths[slots.indexOf(s)] === Infinity);
    return m;
  } finally { hosts.forEach(h => h.kill()); }
}
