// Part of the service worker (see vite.config.ts). Shows notifications while Daybook is closed.
self.addEventListener('push', (event) => {
  let message = {};
  try {
    message = event.data.json();
  } catch {
    // Still show something: iPhones stop delivering to apps that stay silent.
  }
  event.waitUntil(
    self.registration.showNotification(message.title || 'Daybook', { body: message.body || 'Open Daybook to see what is due.', icon: '/icon-192.png' }),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windows) =>
      windows.length ? windows[0].focus() : self.clients.openWindow('/'),
    ),
  );
});
