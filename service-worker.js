// העלאת גרסה מוחקת את ה-cache הישן של מבקרים חוזרים
const CACHE_NAME = 'mashiim-calc-v2';
const ASSETS = [
  '/',
  '/index.html',
  'https://cdnjs.cloudflare.com/ajax/libs/Chart.js/4.4.1/chart.umd.js',
  'https://fonts.googleapis.com/css2?family=Heebo:wght@300;400;500;600;700;800&display=swap'
];

// התקנה – שמור קבצים ב-cache
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => {
      return cache.addAll(ASSETS).catch(err => {
        console.log('Cache failed for some assets:', err);
      });
    })
  );
  self.skipWaiting();
});

// הפעלה – מחק cache ישן
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
    )
  );
  self.clients.claim();
});

function putInCache(request, response) {
  if (response && response.status === 200 && response.type !== 'opaque') {
    const clone = response.clone();
    caches.open(CACHE_NAME).then(cache => cache.put(request, clone));
  }
  return response;
}

// דפי האתר: רשת קודם, כדי שמבקרים חוזרים יקבלו תמיד את הגרסה העדכנית. ה-cache משמש רק כשאין חיבור.
// קבצים חיצוניים (גרפים, גופנים): cache קודם, כי הם לא משתנים.
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const isPage = req.mode === 'navigate' || (url.origin === self.location.origin &&
    (url.pathname === '/' || url.pathname.endsWith('.html')));

  if (isPage) {
    event.respondWith(
      fetch(req)
        .then(res => putInCache(req, res))
        .catch(() => caches.match(req).then(c => c || caches.match('/index.html')))
    );
    return;
  }

  event.respondWith(
    caches.match(req).then(cached => {
      if (cached) return cached;
      return fetch(req).then(res => putInCache(req, res));
    })
  );
});
