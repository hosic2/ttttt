// 당직표 서비스워커 v34
// 페이지(index.html)는 항상 네트워크에서 캐시 없이 최신본을 받고, 실패할 때만 저장본으로 오프라인 표시
const CACHE = "dangjik-v102";
const SHELL = ["./", "manifest.webmanifest", "icons/icon-192.png", "icons/icon-512.png", "icons/apple-touch-icon.png", "icons/logo.svg"];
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
    e.respondWith(fetch(req.url, { cache: "no-store", credentials: "same-origin" })
      .then(res => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put("./", copy)); } return res; })
      .catch(() => caches.match("./")));
    return;
  }
  e.respondWith(caches.match(req).then(hit => hit || fetch(req)));
});
// 푸시 알림: 채팅·참여·댓글
self.addEventListener("push", e => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch (x) { d = { title: "NexTime", body: e.data && e.data.text() }; }
  // 같은 방(같은 tag) 알림은 하나로 묶어서 최근 내용을 줄줄이 보여 줌 (카톡처럼 · 펼치면 다 보임)
  e.waitUntil((d.tag ? self.registration.getNotifications({ tag: d.tag }) : Promise.resolve([])).then(old => {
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
self.addEventListener("message", e => { if (e.data && e.data.clearTag) self.registration.getNotifications().then(ns => ns.forEach(x => { if (x.tag === e.data.clearTag || (e.data.clearTag.endsWith("*") && (x.tag || "").startsWith(e.data.clearTag.slice(0, -1)))) x.close(); })); });
self.addEventListener("notificationclick", e => {
  e.notification.close(); const url = new URL((e.notification.data && e.notification.data.url) || "./", self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(cs => {
    for (const c of cs) if (c.url.startsWith(self.registration.scope)) { c.postMessage({ nav: url }); return c.focus(); }
    return self.clients.openWindow(url);
  }));
});
