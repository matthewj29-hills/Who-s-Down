/**
 * Service Worker for Web Push Notifications
 * Handles push events and notification clicks
 */

// Handle incoming push notifications
self.addEventListener("push", (event) => {
  try {
    const data = event.data?.json() || {};
    const title = data.title || "Who's Down";
    const options = {
      body: data.body || "You have a new notification",
      icon: "/icon-192x192.png",
      badge: "/badge-72x72.png",
      data: {
        url: data.url || "/home",
      },
    };

    event.waitUntil(self.registration.showNotification(title, options));
  } catch (error) {
    console.error("Push event error:", error);
  }
});

// Handle notification clicks
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = event.notification.data?.url || "/home";
  event.waitUntil(
    clients.matchAll({ type: "window" }).then((clientList) => {
      // Check if window is already open
      for (let client of clientList) {
        if (client.url === url && "focus" in client) {
          return client.focus();
        }
      }
      // Open new window if not found
      if (clients.openWindow) {
        return clients.openWindow(url);
      }
    })
  );
});
