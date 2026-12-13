// 당직표 서비스워커 v34
// 페이지는 저장본으로 바로 열고 뒤에서 최신본으로 갱신 · 새 버전은 서비스워커 교체 때 자동 새로 고침
const CACHE = "dangjik-v1916";
const SHELL = ["./", "manifest.webmanifest", "icons/icon-192.png", "icons/icon-512.png", "icons/apple-touch-icon.png", "icons/logo.svg", "games.js"];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: "reload" })))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== "nt-nav").map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
  if (req.mode === "navigate" || req.destination === "document") {
    // 빠른 시작: 저장본을 바로 보여 주고, 뒤에서 최신본을 받아 저장 (새 버전 배포 시엔 서비스워커가 바뀌며 자동으로 새로 고침)
    const net = fetch(req.url, { cache: "no-store", credentials: "same-origin" })
      .then(res => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put("./", copy)); } return res; });
    e.respondWith(caches.match("./").then(hit => { if (hit) { e.waitUntil(net.catch(() => {})); return hit; } return net.catch(() => caches.match("./")); }));
    return;
  }
  // games.js?v=버전 → 설치 때 같이 저장해 둔 것 (오프라인에서도 게임 열림)
  e.respondWith(caches.match(req, { ignoreSearch: /\/games\.js$/.test(new URL(req.url).pathname) }).then(hit => hit || fetch(req)));
});
// 푸시 알림: 채팅·참여·댓글
self.addEventListener("push", e => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch (x) { d = { title: "NexTime", body: e.data && e.data.text() }; }
  // 같은 방(같은 tag) 알림은 하나로 묶어서 최근 내용을 줄줄이 보여 줌 (카톡처럼 · 펼치면 다 보임)
  // 앱 아이콘 배지: 채팅·댓글·모임 일정 알림이 오면 +1 (앱을 열면 실제 안 읽은 수로 다시 맞춤)
  const bump = /^(meet|post|gev|room)-/.test(d.tag || "") ? caches.open("nt-nav").then(c => c.match("badge").then(r => r ? r.text() : "0").then(t => { const n = (+t || 0) + 1;
    return c.put("badge", new Response(String(n))).then(() => self.navigator.setAppBadge && self.navigator.setAppBadge(n)); })).catch(() => {}) : Promise.resolve();
  e.waitUntil(bump.then(() => d.tag ? self.registration.getNotifications({ tag: d.tag }) : []).then(old => {
    const prev = old[0] && old[0].data && old[0].data.lines || [], lines = prev.concat(d.body || "").slice(-8), n = (old[0] && old[0].data && old[0].data.n || 0) + 1;
    old.forEach(x => x.close());
    return self.registration.showNotification(n > 1 ? `${d.title || "NexTime"} (${n})` : (d.title || "NexTime"), {
      body: n > 1 ? lines.slice().reverse().join("\n") : (d.body || ""), tag: d.tag, renotify: true, icon: "icons/icon-192.png", badge: "icons/icon-192.png",
      data: { url: d.url || "./", lines, n } });
  }));
});
self.addEventListener("message", e => { if (e.data && e.data.clearTag) self.registration.getNotifications().then(ns => ns.forEach(x => { if (x.tag === e.data.clearTag || (e.data.clearTag.endsWith("*") && (x.tag || "").startsWith(e.data.clearTag.slice(0, -1)))) x.close(); })); });
self.addEventListener("notificationclick", e => {
  e.notification.close(); const url = new URL((e.notification.data && e.notification.data.url) || "./", self.registration.scope).href;
  // 앱이 어떤 상태든 이동할 곳을 남겨 두고(앱이 켜지면 읽음), 열려 있으면 바로 알려 줌
  e.waitUntil(caches.open("nt-nav").then(c => c.put("pending", new Response(JSON.stringify({ url, at: Date.now() })))).then(() =>
    self.clients.matchAll({ type: "window", includeUncontrolled: true })).then(cs => {
      for (const c of cs) if (c.url.startsWith(self.registration.scope)) { c.postMessage({ nav: url }); return c.focus(); }
      return self.clients.openWindow(url);
    }));
});
