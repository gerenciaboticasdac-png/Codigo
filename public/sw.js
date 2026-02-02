
self.addEventListener('install', (event) => {
  self.skipWaiting();
  console.log('Service Worker instalado');
});

self.addEventListener('activate', (event) => {
  event.waitUntil(clients.claim());
  console.log('Service Worker activado');
});

// Background sync para móviles
self.addEventListener('sync', (event) => {
  if (event.tag === 'background-alert-check') {
    event.waitUntil(checkForAlerts());
  }
});

async function checkForAlerts() {
  try {
    const response = await fetch('/api/alerts/current?hospital_code=GLOBAL');
    if (response.ok) {
      const alert = await response.json();
      if (alert && alert.status === 'PENDING') {
        // Mostrar notificación
        await self.registration.showNotification('🚨 CÓDIGO ROJO: ' + (alert.area || 'EMERGENCIA'), {
          body: alert.message || '¡ALERTA DE EMERGENCIA!',
          icon: 'https://cdn-icons-png.flaticon.com/512/822/822143.png',
          badge: 'https://cdn-icons-png.flaticon.com/512/822/822143.png',
          vibrate: [800, 100, 800, 100, 800, 100, 800],
          data: { url: self.location.origin, alertId: alert.id },
          tag: 'emergency-alert',
          renotify: true,
          requireInteraction: true,
          silent: false,
          actions: [
            { action: 'open', title: 'ABRIR TERMINAL' },
            { action: 'ack', title: 'CONFIRMAR' }
          ]
        });
      }
    }
  } catch (e) {
    console.error('Error checking alerts:', e);
  }
}

self.addEventListener('push', (event) => {
  const data = event.data ? event.data.json() : {};
  const options = {
    body: data.body || '¡ALERTA DE CÓDIGO ROJO!',
    icon: 'https://cdn-icons-png.flaticon.com/512/822/822143.png',
    badge: 'https://cdn-icons-png.flaticon.com/512/822/822143.png',
    vibrate: [800, 100, 800, 100, 800, 100, 800],
    data: { url: self.location.origin, alertId: data.id },
    tag: 'emergency-alert',
    renotify: true,
    requireInteraction: true,
    silent: false,
    actions: [
      { action: 'open', title: 'ABRIR TERMINAL' },
      { action: 'ack', title: 'CONFIRMAR' }
    ]
  };
  event.waitUntil(
    self.registration.showNotification('🚨 CÓDIGO ROJO: ' + (data.area || 'EMERGENCIA'), options)
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  if (event.action === 'ack' && event.notification.data?.alertId) {
    // Confirmar alerta
    event.waitUntil(
      fetch('/api/alerts/ack', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          alert_id: event.notification.data.alertId,
          terminal_id: 'MOBILE-' + Date.now()
        })
      }).catch(e => console.error('Error acknowledging alert:', e))
    );
  }

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      if (clientList.length > 0) {
        let client = clientList[0];
        for (let c of clientList) {
          if (c.focused) client = c;
        }
        return client.focus();
      }
      return clients.openWindow('/');
    })
  );
});

// Handle messages from the main thread
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SHOW_ALERT') {
    const alert = event.data.alert;
    checkForAlerts().then(() => {
      // Force show notification even if already shown
      self.registration.showNotification('🚨 CÓDIGO ROJO: ' + (alert.area || 'EMERGENCIA'), {
        body: alert.message || '¡ALERTA DE EMERGENCIA!',
        icon: 'https://cdn-icons-png.flaticon.com/512/822/822143.png',
        badge: 'https://cdn-icons-png.flaticon.com/512/822/822143.png',
        vibrate: [800, 100, 800, 100, 800, 100, 800],
        data: { url: self.location.origin, alertId: alert.id },
        tag: 'emergency-alert',
        renotify: true,
        requireInteraction: true,
        silent: false,
        actions: [
          { action: 'open', title: 'ABRIR TERMINAL' },
          { action: 'ack', title: 'CONFIRMAR' }
        ]
      });
    });
  }
});
