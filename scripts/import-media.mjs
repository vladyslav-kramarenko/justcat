import { mkdir, writeFile, readFile, stat } from 'node:fs/promises';
const sources=JSON.parse(await readFile(new URL('../archive/media-sources.json',import.meta.url),'utf8'));
const dir=new URL('../public/images/',import.meta.url);
await mkdir(dir,{recursive:true});
for(const [name,url] of Object.entries(sources)){try { if ((await stat(new URL(name,dir))).size > 0) { console.log('Already archived',name); continue; } } catch {} const r=await fetch(url,{signal:AbortSignal.timeout(30000)});if(!r.ok||!r.headers.get('content-type')?.startsWith('image/'))throw new Error(name+': '+r.status);const bytes=Buffer.from(await r.arrayBuffer());if(!bytes.length)throw new Error('Empty image '+name);await writeFile(new URL(name,dir),bytes);console.log(name,bytes.length);}
