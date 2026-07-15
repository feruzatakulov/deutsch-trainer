// TELC Trainer — service worker
// Стратегия: stale-while-revalidate. Открываем мгновенно из кэша (в том числе офлайн),
// и в фоне обновляем кэш из сети, если она есть. Никаких внешних CDN — кэшировать
// нужно только сам файл приложения и иконки/манифест.

var CACHE_NAME = "telc-trainer-v1";
var APP_SHELL = [
  "./",
  "./TELC_Buchstaben_Trainer.html",
  "./manifest.json",
  "./icon-192.png",
  "./icon-512.png",
  "./icon-512-maskable.png"
];

self.addEventListener("install", function(event){
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then(function(cache){
      return cache.addAll(APP_SHELL);
    })
  );
});

self.addEventListener("activate", function(event){
  event.waitUntil(
    caches.keys().then(function(names){
      return Promise.all(
        names.filter(function(name){ return name !== CACHE_NAME; })
             .map(function(name){ return caches.delete(name); })
      );
    }).then(function(){ return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function(event){
  // Only handle GET requests for same-origin app files.
  if(event.request.method !== "GET") return;

  event.respondWith(
    caches.open(CACHE_NAME).then(function(cache){
      return cache.match(event.request).then(function(cached){
        var networkFetch = fetch(event.request).then(function(response){
          if(response && response.status === 200){
            cache.put(event.request, response.clone());
          }
          return response;
        }).catch(function(){
          // Офлайн и нет сети — отдаём то, что есть в кэше (может быть undefined,
          // тогда браузер сам покажет стандартную офлайн-ошибку для этого запроса).
          return cached;
        });
        // Отдаём кэш сразу, если он есть (быстро + работает офлайн);
        // сеть тем временем обновляет кэш в фоне для следующего открытия.
        return cached || networkFetch;
      });
    })
  );
});
