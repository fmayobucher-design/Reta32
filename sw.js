// O jogo sempre tenta a versão nova primeiro; sem internet, abre a última que ficou guardada
const C = 'r43-casca';
const LISTA = ["./", "site.js?v=171", "app.webmanifest", "icone-192.png", "lib/CopyShader.js", "lib/EffectComposer.js", "lib/GLTFLoader.js", "lib/LuminosityHighPassShader.js", "lib/RenderPass.js", "lib/ShaderPass.js", "lib/UnrealBloomPass.js", "lib/meshopt_decoder.js", "lib/three43.min.js", "m/arvores_p.webp", "m/asf_box.jpg", "m/asf_box_n.jpg", "m/asf_pista.jpg", "m/asf_pista_n.jpg", "m/asf_reta.jpg", "m/asf_reta_n.jpg", "m/bl_acustico.jpg", "m/bl_braid.jpg", "m/bl_chapa_xadrez.jpg", "m/bl_largada.jpg", "m/bl_piso_borracha.jpg", "m/brita.jpg", "m/concreto.jpg", "m/detalhe.jpg", "m/fa_com.webp", "m/fa_com_n.webp", "m/fa_pas.webp", "m/fa_pas_n.webp", "m/fa_sac.webp", "m/fa_sac_n.webp", "m/fa_sob.webp", "m/fa_sob_n.webp", "m/fa_ter.webp", "m/fa_ter_n.webp", "m/fa_vid.webp", "m/fa_vid_n.webp", "m/grama.jpg", "m/lavoura.webp", "m/mato_p.webp", "m/nuvem.jpg", "m/sky.jpg", "m/skyenv.jpg", "m/varia.jpg"];
self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(caches.open(C).then((c) => Promise.all(LISTA.map((u) => c.add(u).catch(() => 0))))); });
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
const guarda = async (q, r) => { if (r && (r.ok || r.type === 'opaque')) { const c = await caches.open(C); await c.put(q, r.clone()); } return r; };
self.addEventListener('fetch', (e) => {
  const q = e.request, u = new URL(q.url); if (q.method !== 'GET' || u.pathname.endsWith('/versao.json') || u.pathname.endsWith('/sw.js')) return;
  const meu = u.origin === location.origin, fonte = /^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname); if (!meu && !fonte) return;
  if (meu && /\/m\/[^/]+\.json$/.test(u.pathname)) return;   // os modelos o próprio jogo guarda
  if (q.mode === 'navigate') {
    e.respondWith((async () => { const c = await caches.open(C), chave = new URL('./', self.registration.scope).href; const rede = fetch(chave, { cache: 'no-cache' }).then(async (r) => { if (r.ok) await c.put(chave, r.clone()); return r; });
      const velho = await c.match(chave); if (!velho) return rede; return Promise.race([rede.catch(() => velho), new Promise((k) => setTimeout(() => k(velho.clone()), 8000))]).then((r) => (r.ok ? r : velho)); })()); return; }
  e.respondWith((async () => { const v = await caches.match(q); const rede = fetch(q).then((r) => guarda(q, r)); if (v) { e.waitUntil(rede.catch(() => 0)); return v; } return rede; })());
});
