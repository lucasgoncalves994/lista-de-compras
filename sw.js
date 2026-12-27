/* Rede primeiro (até 3,5 s), cópia guardada depois: atualiza sozinho e abre sem internet. */
const CACHE = 'lista-compras-local-v1';
const BASICOS = ['./', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
const FONTES = ['fonts.googleapis.com', 'fonts.gstatic.com'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(BASICOS)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys()
  .then(ks => Promise.all(ks.filter(k => k.startsWith('lista-compras-local-') && k !== CACHE).map(k => caches.delete(k))))
  .then(() => self.clients.claim())));
async function buscar(req, evento){
  const c = await caches.open(CACHE);
  const guardada = await c.match(req, { ignoreSearch: req.mode === 'navigate' });
  const rede = fetch(req).then(async r => { if(r.ok || r.type === 'opaque') await c.put(req, r.clone()); return r; });
  evento.waitUntil(rede.catch(() => {}));
  if(!guardada) return rede;
  return Promise.race([rede.catch(() => guardada), new Promise(ok => setTimeout(() => ok(guardada), 3500))]);
}
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if(e.request.method !== 'GET') return;
  if(u.origin === location.origin || FONTES.includes(u.hostname)) e.respondWith(buscar(e.request, e));
});
