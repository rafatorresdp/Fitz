// ================================================
// Fitz — Service Worker
// Responsável por: cache offline, instalação PWA
// ================================================

const CACHE_NAME = "fitz-v1";

// Arquivos que serão guardados em cache (funcionam sem internet)
const FILES_TO_CACHE = [
  "./index.html",
  "./style.css",
  "./script.js",
  "./manifest.json",
  "./icons/icon-192x192.png",
  "./icons/icon-512x512.png",
  // Chart.js (carregado externamente — cached na primeira visita)
  "https://cdn.jsdelivr.net/npm/chart.js",
  // Fontes Google
  "https://fonts.googleapis.com/css2?family=Syne:wght@400;600;700;800&family=DM+Sans:ital,wght@0,300;0,400;0,500;0,700;1,300&display=swap"
];

// INSTALL — acontece uma vez quando o SW é registrado
// Guarda todos os arquivos no cache
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(FILES_TO_CACHE);
    })
  );
  // Ativa imediatamente sem esperar fechar outras abas
  self.skipWaiting();
});

// ACTIVATE — limpa caches antigos quando a versão muda
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keyList) =>
      Promise.all(
        keyList.map((key) => {
          if (key !== CACHE_NAME) {
            return caches.delete(key);
          }
        })
      )
    )
  );
  self.clients.claim();
});

// FETCH — intercepta toda requisição de rede
// Estratégia: Cache First (tenta o cache, se falhar vai na rede)
self.addEventListener("fetch", (event) => {
  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      // Se tiver no cache, usa direto (funciona offline)
      if (cachedResponse) return cachedResponse;

      // Se não tiver, busca na rede e guarda no cache para próxima vez
      return fetch(event.request).then((networkResponse) => {
        // Só cacheia respostas válidas
        if (
          !networkResponse ||
          networkResponse.status !== 200 ||
          networkResponse.type === "opaque"
        ) {
          return networkResponse;
        }

        const responseToCache = networkResponse.clone();
        caches.open(CACHE_NAME).then((cache) => {
          cache.put(event.request, responseToCache);
        });

        return networkResponse;
      }).catch(() => {
        // Sem cache e sem rede: retorna o index como fallback
        return caches.match("./index.html");
      });
    })
  );
});
