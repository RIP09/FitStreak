/* FitStreak service worker. It exists only for scheduled reminders: it
   receives a push and shows the notification. It does not cache pages and it
   makes no network requests of its own, so the app's offline and no-tracker
   behaviour is unchanged. */
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (event) { event.waitUntil(self.clients.claim()); });

self.addEventListener('push', function (event) {
  var data = {};
  try { data = event.data ? event.data.json() : {}; } catch (e) { data = {}; }
  var title = data.title || 'FitStreak reminder';
  var body = data.body || 'Open FitStreak to log today.';
  event.waitUntil(self.registration.showNotification(title, {
    body: body,
    tag: data.tag || 'fitstreak-reminder',
    icon: '/assets/logo.png',
    badge: '/assets/logo.png',
    data: { url: data.url || '/' }
  }));
});

self.addEventListener('notificationclick', function (event) {
  event.notification.close();
  var url = (event.notification.data && event.notification.data.url) || '/';
  event.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (list) {
    for (var i = 0; i < list.length; i++) {
      if (list[i].url.indexOf(self.location.origin) === 0 && 'focus' in list[i]) return list[i].focus();
    }
    if (self.clients.openWindow) return self.clients.openWindow(url);
  }));
});
