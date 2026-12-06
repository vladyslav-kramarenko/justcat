import assert from 'node:assert/strict';
import {readFile,stat} from 'node:fs/promises';
import {resolve,join} from 'node:path';
const root=resolve('public');
const locales=[['uk','/','index.html'],['ru','/ru/','ru/index.html'],['en','/en/','en/index.html']];
const base='https://justcat.com.ua';
const sitemap=await readFile(join(root,'sitemap.xml'),'utf8');
for(const [lang,url,file] of locales){
 const html=await readFile(join(root,file),'utf8');
 assert(html.includes('<html lang="'+lang+'">'),file+' language');
 assert(html.includes('rel="canonical" href="'+base+url+'"'),file+' canonical');
 assert(sitemap.includes('<loc>'+base+url+'</loc>'),file+' sitemap');
 for(const [l,u] of locales)assert(html.includes('hreflang="'+l+'" href="'+base+u+'"'),file+' alternate '+l);
 assert(!/₴|historical-price|<form\b|<script\b|onerror=|wp-content|wp-json/i.test(html.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g,'')),file+' unexpected commerce or external dependency');
 const ids=new Set([...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]));
 for(const [,url] of html.matchAll(/\b(?:src|href)="([^"]+)"/g)){
  if(url.startsWith('#'))assert(ids.has(url.slice(1)),file+' broken anchor '+url);
  if(url.startsWith('/')){
   const asset=join(root,url.endsWith('/')?url+'index.html':url);
   assert((await stat(asset)).size>0,file+' missing '+url);
  }
 }
 for(const [,url] of html.matchAll(/<img\b[^>]*\bsrc="([^"]+)"/g))assert(url.startsWith('/images/'),file+' nonlocal image');
 console.log('PASS',file);
}
assert((await stat(join(root,'404.html'))).size>0,'missing 404');
console.log('All static checks passed without network access.');
