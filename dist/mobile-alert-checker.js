// Mobile background alert checker
// This script runs in the mobile browser to check for alerts even when the app is in background

class MobileAlertChecker {
  constructor() {
    this.checkInterval = 30000; // 30 seconds
    this.lastAlertId = null;
    this.isVisible = !document.hidden;
    this.init();
  }

  init() {
    // Register service worker if not already registered
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js')
        .then(registration => {
          console.log('Service Worker registered for mobile alerts');

          // Request notification permission
          if ('Notification' in window) {
            Notification.requestPermission().then(permission => {
              if (permission === 'granted') {
                console.log('Notification permission granted');
              }
            });
          }

          // Register for background sync if supported
          if ('serviceWorker' in navigator && 'sync' in window.ServiceWorkerRegistration.prototype) {
            registration.sync.register('background-alert-check');
          }

          // Register for periodic sync if supported (Chrome only)
          if ('periodicSync' in window.ServiceWorkerRegistration.prototype) {
            registration.periodicSync.register('alert-check', {
              minInterval: 30000 // 30 seconds
            }).catch(err => {
              console.log('Periodic sync not supported or permission denied');
            });
          }
        })
        .catch(error => {
          console.error('Service Worker registration failed:', error);
        });
    }

    // Start polling with adaptive interval
    this.startPolling();

    // Handle visibility changes - adjust polling frequency
    document.addEventListener('visibilitychange', () => {
      this.isVisible = !document.hidden;
      if (this.isVisible) {
        console.log('App became visible, checking for alerts immediately...');
        this.checkInterval = 5000; // More frequent when visible
        this.restartPolling();
        this.checkForAlerts();
      } else {
        console.log('App went to background, reducing polling frequency');
        this.checkInterval = 30000; // Less frequent when hidden
        this.restartPolling();
      }
    });

    // Handle page unload/reload
    window.addEventListener('beforeunload', () => {
      this.stopPolling();
    });

    // Handle online/offline
    window.addEventListener('online', () => {
      console.log('Connection restored, resuming alert checks');
      this.startPolling();
    });

    window.addEventListener('offline', () => {
      console.log('Connection lost, pausing alert checks');
      this.stopPolling();
    });
  }

  startPolling() {
    this.intervalId = setInterval(() => {
      this.checkForAlerts();
    }, this.checkInterval);
    console.log('Mobile alert polling started with interval:', this.checkInterval);
  }

  stopPolling() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
    console.log('Mobile alert polling stopped');
  }

  restartPolling() {
    this.stopPolling();
    this.startPolling();
  }

  async checkForAlerts() {
    try {
      const hospitalCode = localStorage.getItem('dp-hosp-id') || 'GLOBAL';
      const response = await fetch(`/api/alerts/current?hospital_code=${encodeURIComponent(hospitalCode)}`);

      if (response.ok) {
        const alert = await response.json();

        if (alert && alert.id && alert.status === 'PENDING') {
          if (alert.id !== this.lastAlertId) {
            this.lastAlertId = alert.id;

            // Check terminal configuration
            const termCfg = localStorage.getItem('dp-term-config');
            let tcfg = null;
            try { tcfg = termCfg ? JSON.parse(termCfg) : null; } catch(e) { tcfg = null; }

            const alertFloor = (alert.floor || '').trim().toUpperCase();
            const alertArea = (alert.area || '').trim().toUpperCase();
            const configFloor = (tcfg?.floor || '').trim().toUpperCase();
            const configArea = (tcfg?.area || '').trim().toUpperCase();

            // Check if alert matches terminal configuration
            const floorMatch = !configFloor || alertFloor === configFloor;
            const areaMatch = !configArea || alertArea === configArea;

            if (floorMatch && areaMatch) {
              this.showAlert(alert);
            }
          }
        } else {
          this.lastAlertId = null;
        }
      }
    } catch (error) {
      console.error('Error checking for alerts:', error);
    }
  }

  showAlert(alert) {
    // If app is visible, show overlay
    if (this.isVisible) {
      // Dispatch custom event for the app to handle
      window.dispatchEvent(new CustomEvent('emergencyAlert', { detail: alert }));
    } else {
      // If app is in background, show notification via service worker
      if ('serviceWorker' in navigator && 'Notification' in window) {
        navigator.serviceWorker.ready.then(registration => {
          registration.active.postMessage({
            type: 'SHOW_ALERT',
            alert: alert
          });
        });
      }
    }

    // Acknowledge the alert
    this.acknowledgeAlert(alert.id);
  }

  async acknowledgeAlert(alertId) {
    try {
      const terminalId = localStorage.getItem('dp-term-id') || 'MOBILE-' + Date.now();
      await fetch('/api/alerts/ack', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          alert_id: alertId,
          terminal_id: terminalId
        })
      });
    } catch (error) {
      console.error('Error acknowledging alert:', error);
    }
  }
}

// Initialize when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    window.mobileAlertChecker = new MobileAlertChecker();
  });
} else {
  window.mobileAlertChecker = new MobileAlertChecker();
}

// Export for use in other scripts
if (typeof module !== 'undefined' && module.exports) {
  module.exports = MobileAlertChecker;
}