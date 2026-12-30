// ZERO 알림 전용. 파일 캐시는 하지 않는다.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

self.addEventListener('push', e => {
  let d = {};
  try { d = e.data.json(); } catch (_) {}
  e.waitUntil(self.registration.getNotifications({ tag: 'zero-now' }).then(old => {
    old.forEach(n => n.close());
    return self.registration.showNotification(d.title || 'ZERO', {
      body: d.body || '시간이 다 됐어.',
      icon: 'icons/icon-192.png',
      tag: 'zero-step',
    });
  }));
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    const open = list.find(c => 'focus' in c);
    return open ? open.focus() : self.clients.openWindow('./');
  }));
});
