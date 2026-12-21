import fs from 'node:fs';
import crypto from 'node:crypto';
const assets = fs.readdirSync('dist/assets').map((x) => 'assets/' + x);
const files = [
  './',
  'index.html',
  'manifest.webmanifest',
  'icons/icon-180.png',
  'icons/icon-512.png',
  'icons/icon-1024.png',
  'THREE-LICENSE.txt',
  'THIRD_PARTY_NOTICES.txt',
  ...fs.readdirSync('dist/licenses').map((x) => 'licenses/' + x),
  ...assets,
];
const hash = crypto.createHash('sha256');
for (const name of files.slice(1)) hash.update(name).update(fs.readFileSync(`dist/${name}`));
const version = hash.digest('hex').slice(0, 12);
fs.writeFileSync(
  'dist/sw.js',
  `const PREFIX='pip-island:'+self.registration.scope+':';const CACHE=PREFIX+'${version}';const FILES=${JSON.stringify(files)};const ROOT=new URL('./',self.location.href);self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES.map(f=>new URL(f,ROOT).href))).then(()=>self.skipWaiting()));});self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(PREFIX)&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==ROOT.origin||!u.pathname.startsWith(ROOT.pathname))return;e.respondWith(caches.open(CACHE).then(cache=>cache.match(u.href,{ignoreSearch:true})).then(hit=>hit||fetch(e.request).catch(()=>e.request.mode==='navigate'?caches.match(new URL('index.html',ROOT).href):Response.error())));});`,
);
