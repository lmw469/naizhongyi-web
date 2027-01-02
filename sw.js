/* 奶中医 Web/PWA — Service Worker（离线缓存 + 新版本检测）
 * 每次发版请把 CACHE 版本号 +1。 */
const CACHE = 'nzy-web-2.3.0';
// 预缓存首屏必需资源（约 0.5MB）；中药习题题库 data/quiz.json（约 1MB）不预缓存，由 App 后台按需加载并经运行时缓存，避免拖慢首次打开
const ASSETS = [
  './', './index.html', './style.css', './core.js', './logic.js', './ui.js', './ui-more.js', './main.js',
  './manifest.webmanifest', './icons/icon-180.png', './icons/icon-192.png', './icons/icon-512.png',
  './data/cards.json', './data/cloze.json', './data/compare.json', './data/quick.json', './data/exam.json'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE).then(cache => cache.addAll(ASSETS)).catch(() => {})
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', event => {
  if (event.data && event.data.type === 'SKIP_WAITING') { self.skipWaiting(); }
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  let url;
  try { url = new URL(req.url); } catch (e) { return; }
  if (url.origin !== location.origin) return; // 数据镜像 / 云同步等跨域请求不走缓存

  if (req.mode === 'navigate') {
    // 页面导航：缓存优先秒开（弱网/无网也能打开旧版，不再等网络超时）；
    // 同时在后台拉一次最新 index.html 更新缓存。新版本靠 SW 版本号（CACHE）与“发现新版本”提示切换。
    event.respondWith(
      caches.match('./index.html').then(cached => {
        const net = fetch(req).then(res => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then(cache => cache.put('./index.html', copy)).catch(() => {});
          }
          return res;
        }).catch(() => null);
        if (cached) return cached;
        return net.then(res => res || caches.match('./') || Response.error());
      })
    );
    return;
  }

  event.respondWith(
    caches.match(req).then(hit => {
      if (hit) return hit;
      return fetch(req).then(res => {
        if (res && res.status === 200 && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE).then(cache => cache.put(req, copy)).catch(() => {});
        }
        return res;
      }).catch(() => caches.match('./index.html'));
    })
  );
});
