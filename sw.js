/* Agrovel — service worker com caminhos relativos ao escopo.
   Funciona tanto em https://agrovel.agr.br/ quanto em
   https://marcialps.github.io/Beto/. */
const CACHE_NAME = 'agrovel-v31';
// Cache separado para as imagens do catalogo. Ele NAO e apagado quando a
// versao do app muda: assim o visitante recorrente nao baixa tudo de novo.
const IMAGE_CACHE_NAME = 'agrovel-images-v1';
const SCOPE = self.registration.scope;
const STATIC_PATHS = [
  'index.html',
  'app.js',
  'firebase-config.js',
  'admin-config.js',
  'bombastico.js',
  'css/bombastico.css',
  'css/style.css',
  'img/logo.webp'
];
const STORAGE_HOSTS = ['firebasestorage.googleapis.com', 'storage.googleapis.com'];

function scopeUrl(path) {
  return new URL(path, SCOPE).href;
}

async function openCache() {
  return caches.open(CACHE_NAME);
}

async function openImageCache() {
  return caches.open(IMAGE_CACHE_NAME);
}

function isStorageRequest(url) {
  return STORAGE_HOSTS.indexOf(url.hostname) !== -1;
}

// Diferencia download de imagem de listagem/metadados do Storage.
// Metadados (getDownloadURL, listas, upload) NAO entram no cache de imagens.
function isStorageImageRequest(url, request) {
  if (!isStorageRequest(url)) return false;
  if (request.destination === 'image') return true;
  return url.searchParams.get('alt') === 'media';
}

// Aceita tambem respostas "opaque": <img> sem crossorigin faz uma requisicao
// no-cors, cuja resposta nao expoe status. Sem isso o service worker nunca
// conseguiria guardar as fotos do Firebase Storage.
function canCacheImage(response) {
  if (!response) return false;
  if (response.type === 'opaque') return true;
  return response.ok && (response.type === 'basic' || response.type === 'cors');
}

function supportsMediaCache(url) {
  return url.hostname === 'cdnjs.cloudflare.com' || url.hostname === 'fonts.gstatic.com';
}

// Adiciona ao cache com timeout: em rede lenta um arquivo grande nao pode
// pendurar a instalacao do service worker para sempre.
function cacheAddTimed(cache, url, ms) {
  // cache:'reload' ignora o cache HTTP e garante que a instalacao guarde a
  // versao recem-publicada (GitHub Pages costuma responder com max-age).
  const fresh = fetch(url, { cache: 'reload' }).then(function (response) {
    if (response && response.ok) return cache.put(url, response);
  }).catch(function () {});
  return Promise.race([
    fresh,
    new Promise(function (res) { setTimeout(res, ms); })
  ]);
}

// Serve do cache IMEDIATAMENTE e atualiza o cache em segundo plano.
// Usado apenas para o shell/CDNs, nunca para as fotos do catalogo.
async function staleWhileRevalidate(request, fallbackUrl) {
  const cache = await openCache();
  let cached = await cache.match(request);
  if (!cached && fallbackUrl) {
    cached = await cache.match(fallbackUrl);
  }

  const networkFetch = fetch(request).then(function (response) {
    if (response && response.ok && (response.type === 'basic' || response.type === 'cors')) {
      try { cache.put(request, response.clone()); } catch (e) {}
    }
    return response;
  }).catch(function () {
    return cached || OFFLINE_RESPONSE;
  });

  if (cached) {
    networkFetch.then(function () {});
    return cached;
  }
  return networkFetch;
}

// Imagens do catalogo: cache-first de verdade.
// Se a imagem esta no cache, devolve na hora e NAO chama a rede. Isso evita
// que cada visualizacao do produto conte como um novo download no Storage.
async function cacheFirstImage(request) {
  const cache = await openImageCache();
  let cached = await cache.match(request);
  if (cached) return cached;

  // Reaproveita imagens que ainda estao no cache antigo (antes da separacao).
  cached = await caches.match(request);
  if (cached) {
    try { await cache.put(request, cached.clone()); } catch (e) {}
    return cached;
  }

  try {
    const response = await fetch(request);
    if (canCacheImage(response)) {
      try { await cache.put(request, response.clone()); } catch (e) {}
    }
    return response;
  } catch (e) {
    return OFFLINE_IMAGE_RESPONSE;
  }
}

// Placeholder 1x1 transparente para quando a rede falha e a imagem nao esta
// no cache. Evita devolver HTML no lugar de uma imagem.
const OFFLINE_IMAGE_RESPONSE = new Response(
  Uint8Array.from(
    atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII='),
    function (c) { return c.charCodeAt(0); }
  ),
  { headers: { 'Content-Type': 'image/png', 'Cache-Control': 'no-store' } }
);

// Fallback minimo quando nao ha cache e a rede falhou.
const OFFLINE_RESPONSE = new Response(
  '<!DOCTYPE html><html lang="pt-BR"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Offline</title>' +
  '<style>body{font-family:system-ui,sans-serif;background:#f0fdf4;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;color:#14532d}.box{text-align:center;padding:24px}.c{width:36px;height:36px;border:4px solid #bbf7d0;border-top-color:#16a34a;border-radius:50%;animation:s 1s linear infinite;margin:0 auto 16px}@keyframes s{to{transform:rotate(360deg)}}</style></head>' +
  '<body><div class="box"><div class="c"></div><h2>Sem conex&atilde;o</h2><p style="color:#166534">Conecte-se &agrave; internet e tente novamente.</p><button onclick="location.reload()" style="margin-top:12px;background:#16a34a;color:#fff;border:none;padding:10px 18px;border-radius:10px;font-weight:600;cursor:pointer">Tentar novamente</button></div></body></html>',
  { headers: { 'Content-Type': 'text/html; charset=utf-8' } }
);

// Navegacao: rede primeiro. O HTML estatico gerado pelo build (com title,
// description e canonical da propria rota) tem prioridade. O index.html da
// home fica apenas como fallback offline, nunca como resposta para uma URL
// de produto/categoria/blog que existe no servidor.
async function networkFirstNavigation(request) {
  const cache = await openCache();
  try {
    const response = await fetch(request);
    if (response && response.ok) {
      try { cache.put(request, response.clone()); } catch (e) {}
    }
    return response;
  } catch (e) {
    const cached = await cache.match(request);
    if (cached) return cached;
    const shell = await cache.match(scopeUrl('index.html'));
    if (shell) return shell;
    return OFFLINE_RESPONSE;
  }
}

// Copia as imagens que estavam no cache antigo (que misturava app + fotos)
// para o cache definitivo de imagens. Sem isso, a primeira atualizacao
// apagaria as fotos e todos os visitantes recorrentes baixariam tudo de novo.
async function migrateLegacyImageCaches() {
  const keys = await caches.keys();
  const oldKeys = keys.filter(function (key) {
    return key !== CACHE_NAME && key !== IMAGE_CACHE_NAME;
  });
  if (!oldKeys.length) return;

  const imageCache = await openImageCache();

  for (let k = 0; k < oldKeys.length; k++) {
    let oldCache;
    try { oldCache = await caches.open(oldKeys[k]); } catch (e) { continue; }

    let requests;
    try { requests = await oldCache.keys(); } catch (e) { continue; }

    const storageRequests = requests.filter(function (req) {
      try { return isStorageImageRequest(new URL(req.url), req); } catch (e) { return false; }
    });

    // Em blocos para nao prender a ativacao em uma unica fila enorme.
    for (let i = 0; i < storageRequests.length; i += 20) {
      const chunk = storageRequests.slice(i, i + 20);
      await Promise.allSettled(chunk.map(async function (req) {
        try {
          if (await imageCache.match(req)) return;
          const response = await oldCache.match(req);
          if (response) await imageCache.put(req, response);
        } catch (e) {}
      }));
    }
  }
}

self.addEventListener('install', function (event) {
  event.waitUntil(
    openCache().then(function (cache) {
      return Promise.allSettled(
        STATIC_PATHS.map(function (path) {
          return cacheAddTimed(cache, scopeUrl(path), 15000);
        })
      );
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', function (event) {
  event.waitUntil((async function () {
    // Primeiro preserva as fotos do cache antigo; depois limpa apenas os
    // caches de shell. O IMAGE_CACHE_NAME nunca entra na lista de exclusao.
    try { await migrateLegacyImageCaches(); } catch (e) {}

    const keys = await caches.keys();
    await Promise.all(
      keys.filter(function (key) {
        return key !== CACHE_NAME && key !== IMAGE_CACHE_NAME;
      }).map(function (key) {
        return caches.delete(key);
      })
    );
  })());
  self.clients.claim();
});

self.addEventListener('fetch', function (event) {
  const url = new URL(event.request.url);

  if (event.request.method !== 'GET') return;
  if (isStorageRequest(url) && /(uploadType=resumable|\/upload\?)/.test(event.request.url)) return;

  // Imagens do catalogo (Firebase Storage): cache-first, sem revalidacao.
  if (isStorageImageRequest(url, event.request)) {
    event.respondWith(cacheFirstImage(event.request));
    return;
  }

  // Navegacao: busca a pagina real na rede primeiro (HTML estatico da rota).
  // O shell do index.html so e usado quando a rede falha e nao ha cache da URL.
  if (event.request.mode === 'navigate') {
    event.respondWith(networkFirstNavigation(event.request));
    return;
  }

  // CDNs estaveis (Font Awesome / fontes) e assets locais: cache + revalidacao.
  if (supportsMediaCache(url) || url.origin === self.location.origin) {
    event.respondWith(staleWhileRevalidate(event.request, null));
    return;
  }
});
