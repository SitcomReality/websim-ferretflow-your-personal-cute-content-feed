// Service Worker for FerretFlow - enables offline functionality

const CACHE_NAME = 'ferretflow-cache-v1';
const ASSETS_TO_CACHE = [
  '/',
  '/index.html',
  '/style.css',
  '/main.js',
  '/config.js',
  '/preferenceLearner.js',
  '/contentGenerator.js',
  '/service-worker.js',
  'https://unpkg.com/vue@3/dist/vue.esm-browser.js'
];

// Install event - cache initial assets
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => {
        return cache.addAll(ASSETS_TO_CACHE);
      })
  );
});

// Activate event - clean up old caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.filter((cacheName) => {
          return cacheName !== CACHE_NAME;
        }).map((cacheName) => {
          return caches.delete(cacheName);
        })
      );
    })
  );
});

// Fetch event - serve from cache if possible, otherwise fetch and cache
self.addEventListener('fetch', (event) => {
  // Skip non-GET requests
  if (event.request.method !== 'GET') return;
  
  // Skip cross-origin requests
  if (!event.request.url.startsWith(self.location.origin) && 
      !event.request.url.startsWith('https://unpkg.com/')) {
    return;
  }
  
  event.respondWith(
    caches.match(event.request)
      .then((cachedResponse) => {
        if (cachedResponse) {
          return cachedResponse;
        }
        
        return fetch(event.request)
          .then((response) => {
            // Don't cache responses with errors
            if (!response || response.status !== 200 || response.type !== 'basic') {
              return response;
            }
            
            // Cache the fetched response
            const responseToCache = response.clone();
            caches.open(CACHE_NAME)
              .then((cache) => {
                cache.put(event.request, responseToCache);
              });
              
            return response;
          })
          .catch(() => {
            // Return fallback for image requests
            if (event.request.url.match(/\.(jpg|jpeg|png|gif|svg)$/)) {
              return caches.match('/offline-image.jpg');
            }
            return caches.match('/offline.html');
          });
      })
  );
});

// Cache user post data for offline viewing
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'CACHE_POSTS') {
    const posts = event.data.posts;
    
    caches.open(CACHE_NAME + '-posts').then((cache) => {
      // Store posts data
      cache.put(new Request('/saved-posts'), new Response(JSON.stringify(posts)));
      
      // Cache all image URLs
      posts.forEach(post => {
        if (post.imageUrl) {
          fetch(post.imageUrl).then(response => {
            cache.put(new Request(post.imageUrl), response);
          }).catch(error => {
            console.error('Failed to cache image:', error);
          });
        }
      });
    });
  }
});