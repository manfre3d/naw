import { spawn } from 'node:child_process';
import fs from 'node:fs';
const [out, exp] = [process.argv[2], process.argv[3] || '1.1'];
const chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ['--headless=new','--remote-debugging-port=9351','--use-angle=swiftshader','--enable-unsafe-swiftshader',`--user-data-dir=${out}.prof`,'about:blank'],{stdio:'ignore'});
const sleep = ms => new Promise(r=>setTimeout(r,ms));
for (let i=0;i<40;i++){ try { await fetch('http://127.0.0.1:9351/json/version'); break; } catch { await sleep(500); } }
const t = (await (await fetch('http://127.0.0.1:9351/json')).json()).find(t=>t.type==='page');
const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise(r=>ws.onopen=r);
let id=0; const p=new Map(); ws.onmessage=e=>{const m=JSON.parse(e.data); if(m.id&&p.has(m.id)){p.get(m.id)(m.result);p.delete(m.id);}};
const send=(method,params={})=>new Promise(r=>{const i=++id;p.set(i,r);ws.send(JSON.stringify({id:i,method,params}));});
const ev = async x => (await send('Runtime.evaluate',{expression:x,returnByValue:true})).result.value;
await send('Page.navigate',{url:`http://localhost:4302/tools/portrait-fallback/?exp=${exp}`});
let r; for (let i=0;i<120 && !(r = await ev('window.RESULT||null')); i++) await sleep(500);
if (!r || r.startsWith('ERR')) { console.error(r || 'timeout'); } else fs.writeFileSync(out, Buffer.from(r.split(',')[1],'base64'));
ws.close(); chrome.kill();
