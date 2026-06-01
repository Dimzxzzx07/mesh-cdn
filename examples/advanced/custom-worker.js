const CACHE_NAME = "mesh-cdn-advanced-v1";
const MESH_ENDPOINTS = [];

self.addEventListener("install", (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  const isStaticAsset = /\.(jpg|jpeg|png|webp|mp4|gif)$/i.test(url.pathname);
  
  if (isStaticAsset) {
    event.respondWith(handleMeshFetch(event.request));
  }
});

async function handleMeshFetch(request) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(request);
  
  if (cached) {
    const cachedAt = parseInt(cached.headers.get("x-cached-at") || "0", 10);
    if (Date.now() - cachedAt < 3600000) {
      return cached;
    }
  }
  
  const peerResponse = await tryFetchFromPeers(request.url);
  if (peerResponse) {
    await cache.put(request, peerResponse.clone());
    return peerResponse;
  }
  
  const networkResponse = await fetch(request);
  if (networkResponse.ok) {
    const responseToCache = networkResponse.clone();
    const headers = new Headers(responseToCache.headers);
    headers.set("x-cached-at", Date.now().toString());
    
    const cachedResponse = new Response(responseToCache.body, {
      status: responseToCache.status,
      statusText: responseToCache.statusText,
      headers: headers
    });
    
    await cache.put(request, cachedResponse);
  }
  
  return networkResponse;
}

async function tryFetchFromPeers(url) {
  const clients = await self.clients.matchAll();
  for (const client of clients) {
    client.postMessage({
      type: "FETCH_FROM_PEERS",
      url: url
    });
  }
  return null;
}