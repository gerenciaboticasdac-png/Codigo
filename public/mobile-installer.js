// Mobile PWA Installation and Notification Setup Guide

class MobileInstaller {
  constructor() {
    this.deferredPrompt = null;
    this.init();
  }

  init() {
    // Listen for the beforeinstallprompt event
    window.addEventListener('beforeinstallprompt', (e) => {
      console.log('PWA install prompt available');
      e.preventDefault();
      this.deferredPrompt = e;

      // Show install button
      this.showInstallButton();
    });

    // Listen for successful installation
    window.addEventListener('appinstalled', (evt) => {
      console.log('PWA was installed successfully');
      this.hideInstallButton();
      this.showNotificationSetup();
    });

    // Check if already installed
    if (window.matchMedia('(display-mode: standalone)').matches) {
      console.log('PWA is already installed');
      this.showNotificationSetup();
    }

    // Check notification permissions
    this.checkNotificationPermissions();
  }

  showInstallButton() {
    const installButton = document.createElement('button');
    installButton.id = 'pwa-install-btn';
    installButton.innerHTML = '📱 INSTALAR APP';
    installButton.style.cssText = `
      position: fixed;
      bottom: 20px;
      right: 20px;
      background: #dc2626;
      color: white;
      border: none;
      border-radius: 50px;
      padding: 12px 20px;
      font-size: 14px;
      font-weight: bold;
      box-shadow: 0 4px 12px rgba(220, 38, 38, 0.3);
      z-index: 10000;
      cursor: pointer;
      animation: pulse 2s infinite;
    `;

    installButton.onclick = () => this.installPWA();

    // Add pulse animation
    const style = document.createElement('style');
    style.textContent = `
      @keyframes pulse {
        0% { transform: scale(1); }
        50% { transform: scale(1.05); }
        100% { transform: scale(1); }
      }
    `;
    document.head.appendChild(style);

    document.body.appendChild(installButton);
  }

  hideInstallButton() {
    const btn = document.getElementById('pwa-install-btn');
    if (btn) btn.remove();
  }

  async installPWA() {
    if (!this.deferredPrompt) return;

    this.deferredPrompt.prompt();
    const { outcome } = await this.deferredPrompt.userChoice;

    if (outcome === 'accepted') {
      console.log('User accepted the install prompt');
    } else {
      console.log('User dismissed the install prompt');
    }

    this.deferredPrompt = null;
  }

  async checkNotificationPermissions() {
    if ('Notification' in window) {
      const permission = Notification.permission;
      console.log('Notification permission:', permission);

      if (permission === 'default') {
        // Show notification setup guide
        setTimeout(() => this.showNotificationSetup(), 2000);
      } else if (permission === 'granted') {
        console.log('Notifications already enabled');
      }
    }
  }

  showNotificationSetup() {
    const setupDiv = document.createElement('div');
    setupDiv.id = 'notification-setup';
    setupDiv.innerHTML = `
      <div style="
        position: fixed;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        background: rgba(0,0,0,0.8);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 10001;
        font-family: Arial, sans-serif;
      ">
        <div style="
          background: white;
          color: black;
          padding: 20px;
          border-radius: 10px;
          max-width: 300px;
          text-align: center;
        ">
          <h3 style="margin: 0 0 15px 0; color: #dc2626;">🚨 CONFIGURACIÓN</h3>
          <p style="margin: 0 0 20px 0; font-size: 14px;">
            Para recibir alertas incluso con la app cerrada, habilita las notificaciones.
          </p>
          <button id="enable-notifications" style="
            background: #dc2626;
            color: white;
            border: none;
            border-radius: 5px;
            padding: 10px 20px;
            font-size: 14px;
            cursor: pointer;
            margin-right: 10px;
          ">HABILITAR</button>
          <button id="skip-notifications" style="
            background: #666;
            color: white;
            border: none;
            border-radius: 5px;
            padding: 10px 20px;
            font-size: 14px;
            cursor: pointer;
          ">OMITIR</button>
        </div>
      </div>
    `;

    document.body.appendChild(setupDiv);

    document.getElementById('enable-notifications').onclick = () => {
      this.requestNotificationPermission();
      setupDiv.remove();
    };

    document.getElementById('skip-notifications').onclick = () => {
      setupDiv.remove();
    };
  }

  async requestNotificationPermission() {
    try {
      const permission = await Notification.requestPermission();
      if (permission === 'granted') {
        console.log('Notification permission granted');

        // Register service worker if not already done
        if ('serviceWorker' in navigator) {
          const registration = await navigator.serviceWorker.register('/sw.js');
          console.log('Service Worker registered:', registration);

          // Register for push notifications
          this.registerForPush();
        }

        // Show success message
        this.showSuccessMessage('¡Notificaciones habilitadas! Recibirás alertas incluso con la app cerrada.');
      } else {
        console.log('Notification permission denied');
        this.showSuccessMessage('Las notificaciones fueron rechazadas. Puedes habilitarlas más tarde en la configuración del navegador.');
      }
    } catch (error) {
      console.error('Error requesting notification permission:', error);
    }
  }

  async registerForPush() {
    try {
      const registration = await navigator.serviceWorker.ready;
      const vapidKey = await this.getVapidKey();

      if (vapidKey) {
        const subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: this.urlBase64ToUint8Array(vapidKey)
        });

        // Register subscription with server
        await this.registerPushSubscription(subscription);
        console.log('Push subscription registered');
      }
    } catch (error) {
      console.error('Error registering for push:', error);
    }
  }

  async getVapidKey() {
    try {
      const response = await fetch('/api/vapid');
      const data = await response.json();
      return data.publicKey;
    } catch (error) {
      console.error('Error getting VAPID key:', error);
      return null;
    }
  }

  async registerPushSubscription(subscription) {
    const hospitalCode = localStorage.getItem('dp-hosp-id') || 'GLOBAL';
    const termCfg = localStorage.getItem('dp-term-config');
    let tcfg = null;
    try { tcfg = termCfg ? JSON.parse(termCfg) : null; } catch(e) { tcfg = null; }

    try {
      await fetch('/api/push/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subscription: {
            endpoint: subscription.endpoint,
            keys: {
              p256dh: btoa(String.fromCharCode(...new Uint8Array(subscription.getKey('p256dh')))),
              auth: btoa(String.fromCharCode(...new Uint8Array(subscription.getKey('auth'))))
            }
          },
          hospital_code: hospitalCode,
          floor: tcfg?.floor,
          area: tcfg?.area
        })
      });
    } catch (error) {
      console.error('Error registering push subscription:', error);
    }
  }

  urlBase64ToUint8Array(base64String) {
    const padding = '='.repeat((4 - base64String.length % 4) % 4);
    const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
    const rawData = window.atob(base64);
    const outputArray = new Uint8Array(rawData.length);
    for (let i = 0; i < rawData.length; ++i) {
      outputArray[i] = rawData.charCodeAt(i);
    }
    return outputArray;
  }

  showSuccessMessage(message) {
    const msgDiv = document.createElement('div');
    msgDiv.style.cssText = `
      position: fixed;
      top: 20px;
      left: 50%;
      transform: translateX(-50%);
      background: #10b981;
      color: white;
      padding: 15px 20px;
      border-radius: 5px;
      box-shadow: 0 2px 10px rgba(0,0,0,0.2);
      z-index: 10002;
      font-size: 14px;
      max-width: 300px;
      text-align: center;
    `;
    msgDiv.textContent = message;

    document.body.appendChild(msgDiv);

    setTimeout(() => {
      msgDiv.remove();
    }, 5000);
  }
}

// Initialize when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    window.mobileInstaller = new MobileInstaller();
  });
} else {
  window.mobileInstaller = new MobileInstaller();
}