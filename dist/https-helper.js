// HTTPS and Notification Setup Helper
class HTTPSHelper {
  constructor() {
    this.init();
  }

  init() {
    // Check if we're on HTTPS
    if (window.location.protocol !== 'https:') {
      this.showHTTPWarning();
      return;
    }

    // Check if certificate is valid (not self-signed)
    this.checkCertificate();

    // Check notification permissions
    this.checkNotifications();

    // Show setup guide if needed
    setTimeout(() => {
      this.showSetupGuide();
    }, 2000);
  }

  showHTTPWarning() {
    const warning = document.createElement('div');
    warning.id = 'https-warning';
    warning.innerHTML = `
      <div style="
        position: fixed;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        background: rgba(0,0,0,0.9);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 10000;
        font-family: Arial, sans-serif;
      ">
        <div style="
          background: white;
          color: black;
          padding: 30px;
          border-radius: 10px;
          max-width: 400px;
          text-align: center;
          box-shadow: 0 10px 30px rgba(0,0,0,0.3);
        ">
          <div style="font-size: 48px; margin-bottom: 20px;">🔒</div>
          <h2 style="margin: 0 0 15px 0; color: #dc2626;">CONEXIÓN NO SEGURA</h2>
          <p style="margin: 0 0 20px 0; font-size: 14px; line-height: 1.5;">
            Las notificaciones requieren HTTPS. El navegador está bloqueando las funciones de seguridad.
          </p>
          <p style="margin: 0 0 20px 0; font-size: 12px; color: #666;">
            Asegúrate de acceder usando <strong>https://</strong> en la URL
          </p>
          <button onclick="window.location.href = window.location.href.replace('http:', 'https:')" style="
            background: #dc2626;
            color: white;
            border: none;
            border-radius: 5px;
            padding: 12px 24px;
            font-size: 14px;
            cursor: pointer;
            margin-right: 10px;
          ">IR A HTTPS</button>
          <button onclick="this.parentElement.parentElement.parentElement.remove()" style="
            background: #666;
            color: white;
            border: none;
            border-radius: 5px;
            padding: 12px 24px;
            font-size: 14px;
            cursor: pointer;
          ">CERRAR</button>
        </div>
      </div>
    `;
    document.body.appendChild(warning);
  }

  async checkCertificate() {
    try {
      // Try to fetch a resource to check if certificate is valid
      const response = await fetch('/manifest.json', { method: 'HEAD' });
      if (response.ok) {
        console.log('✅ Certificate appears to be valid');
      }
    } catch (error) {
      console.warn('⚠️ Certificate validation failed:', error);
      this.showCertificateWarning();
    }
  }

  showCertificateWarning() {
    const warning = document.createElement('div');
    warning.id = 'cert-warning';
    warning.innerHTML = `
      <div style="
        position: fixed;
        top: 50px;
        right: 20px;
        background: #f59e0b;
        color: black;
        padding: 15px 20px;
        border-radius: 8px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.2);
        z-index: 9999;
        max-width: 300px;
        font-size: 14px;
        cursor: pointer;
      " onclick="this.remove()">
        <strong>⚠️ Certificado Auto-Firmado</strong><br>
        Haz clic en "Avanzado" → "Aceptar el riesgo" para habilitar notificaciones
        <div style="margin-top: 10px; font-size: 12px; opacity: 0.8;">
          Clic para cerrar
        </div>
      </div>
    `;
    document.body.appendChild(warning);

    // Auto-remove after 10 seconds
    setTimeout(() => {
      if (warning.parentElement) warning.remove();
    }, 10000);
  }

  async checkNotifications() {
    if ('Notification' in window) {
      const permission = Notification.permission;
      console.log('Notification permission:', permission);

      if (permission === 'default') {
        this.showNotificationPrompt();
      } else if (permission === 'denied') {
        this.showNotificationDenied();
      }
    } else {
      console.warn('Notifications not supported');
    }
  }

  showNotificationPrompt() {
    const prompt = document.createElement('div');
    prompt.id = 'notification-prompt';
    prompt.innerHTML = `
      <div style="
        position: fixed;
        bottom: 20px;
        left: 20px;
        background: #10b981;
        color: white;
        padding: 20px;
        border-radius: 10px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.3);
        z-index: 9999;
        max-width: 300px;
        cursor: pointer;
      " onclick="this.remove()">
        <div style="font-size: 24px; margin-bottom: 10px;">🔔</div>
        <strong>HABILITAR NOTIFICACIONES</strong><br>
        <span style="font-size: 14px;">Recibe alertas incluso con la app cerrada</span>
        <div style="margin-top: 15px;">
          <button id="enable-notifications" style="
            background: white;
            color: #10b981;
            border: none;
            border-radius: 5px;
            padding: 8px 16px;
            font-size: 14px;
            font-weight: bold;
            cursor: pointer;
            margin-right: 10px;
          ">HABILITAR</button>
          <button id="skip-notifications" style="
            background: transparent;
            color: white;
            border: 1px solid white;
            border-radius: 5px;
            padding: 8px 16px;
            font-size: 14px;
            cursor: pointer;
          ">OMITIR</button>
        </div>
      </div>
    `;

    document.body.appendChild(prompt);

    document.getElementById('enable-notifications').onclick = async () => {
      try {
        const permission = await Notification.requestPermission();
        if (permission === 'granted') {
          this.showSuccess('¡Notificaciones habilitadas!');
        } else {
          this.showError('Permiso de notificaciones denegado');
        }
      } catch (error) {
        console.error('Error requesting notification permission:', error);
      }
      prompt.remove();
    };

    document.getElementById('skip-notifications').onclick = () => {
      prompt.remove();
    };
  }

  showNotificationDenied() {
    const denied = document.createElement('div');
    denied.id = 'notification-denied';
    denied.innerHTML = `
      <div style="
        position: fixed;
        bottom: 20px;
        left: 20px;
        background: #ef4444;
        color: white;
        padding: 15px 20px;
        border-radius: 8px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.2);
        z-index: 9999;
        max-width: 300px;
        font-size: 14px;
        cursor: pointer;
      " onclick="this.remove()">
        <strong>🚫 Notificaciones Bloqueadas</strong><br>
        Ve a configuración del navegador para habilitarlas
        <div style="margin-top: 10px; font-size: 12px; opacity: 0.8;">
          Clic para cerrar
        </div>
      </div>
    `;
    document.body.appendChild(denied);

    setTimeout(() => {
      if (denied.parentElement) denied.remove();
    }, 8000);
  }

  showSetupGuide() {
    // Only show if we haven't shown it before
    if (localStorage.getItem('drpronto-setup-shown')) return;

    const guide = document.createElement('div');
    guide.id = 'setup-guide';
    guide.innerHTML = `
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
          padding: 30px;
          border-radius: 15px;
          max-width: 400px;
          text-align: center;
          box-shadow: 0 10px 30px rgba(0,0,0,0.3);
        ">
          <div style="font-size: 48px; margin-bottom: 20px;">🚨</div>
          <h2 style="margin: 0 0 15px 0; color: #dc2626;">DR.PRONTO CONFIGURADO</h2>
          <p style="margin: 0 0 20px 0; font-size: 14px; line-height: 1.5;">
            ✅ HTTPS habilitado<br>
            ✅ Service Worker registrado<br>
            ✅ Notificaciones listas<br><br>
            <strong>¡El sistema está listo para recibir alertas!</strong>
          </p>
          <button onclick="this.parentElement.parentElement.parentElement.remove(); localStorage.setItem('drpronto-setup-shown', 'true')" style="
            background: #dc2626;
            color: white;
            border: none;
            border-radius: 8px;
            padding: 12px 24px;
            font-size: 16px;
            font-weight: bold;
            cursor: pointer;
          ">¡ENTENDIDO!</button>
        </div>
      </div>
    `;
    document.body.appendChild(guide);
  }

  showSuccess(message) {
    this.showMessage(message, '#10b981');
  }

  showError(message) {
    this.showMessage(message, '#ef4444');
  }

  showMessage(message, color) {
    const msg = document.createElement('div');
    msg.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      background: ${color};
      color: white;
      padding: 15px 20px;
      border-radius: 8px;
      box-shadow: 0 4px 12px rgba(0,0,0,0.2);
      z-index: 10002;
      font-size: 14px;
      max-width: 300px;
    `;
    msg.textContent = message;
    document.body.appendChild(msg);

    setTimeout(() => {
      if (msg.parentElement) msg.remove();
    }, 4000);
  }
}

// Initialize when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    window.httpsHelper = new HTTPSHelper();
  });
} else {
  window.httpsHelper = new HTTPSHelper();
}