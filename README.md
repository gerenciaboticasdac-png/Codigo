# DR.PRONTO - Sistema de Alertas Médicas

## � **IMPORTANTE: CONFIGURACIÓN HTTPS**

### Para que las notificaciones funcionen correctamente:

1. **El servidor se ejecuta automáticamente en HTTPS**
2. **Acepta el certificado auto-firmado:**
   - Cuando veas "Su conexión no es privada" o "No es seguro"
   - Haz clic en "Avanzado" → "Continuar a localhost (no seguro)" o similar
   - Esto habilita las notificaciones push

3. **Si aún marca como no seguro:**
   - Asegúrate de acceder con `https://` en la URL
   - El navegador mostrará guías automáticas para aceptar el certificado

## 🚨 INSTALACIÓN EN MÓVIL

### Para recibir notificaciones incluso con la app cerrada:

1. **Accede desde tu móvil:**
   - Abre Chrome, Firefox o Safari
   - Ve a: `https://TU_IP_LOCAL:3011` (IMPORTANTE: usa HTTPS)
   - Acepta el certificado cuando aparezca la advertencia

2. **Instala la aplicación:**
   - Aparecerá un botón "📱 INSTALAR APP" en la esquina inferior derecha
   - Toca el botón y sigue las instrucciones para instalar la PWA

3. **Configura notificaciones:**
   - Después de instalar, aparecerá una guía para habilitar notificaciones
   - Toca "HABILITAR" y concede permisos de notificación
   - Las notificaciones funcionarán incluso con la app cerrada

### Características en móvil:
- ✅ Notificaciones push cuando la app está cerrada
- ✅ Polling en segundo plano cuando la app está abierta
- ✅ Interfaz optimizada para móviles
- ✅ Funciona sin conexión a internet (alertas locales)
- ✅ Vibración y sonidos de emergencia

## 💻 INSTALACIÓN EN PC

### Requisitos:
- Node.js
- PostgreSQL
- NSSM (para instalar como servicio)

### Instalación:

1. **Instalar dependencias:**
   ```bash
   npm install
   ```

2. **Configurar base de datos:**
   ```bash
   node seed.js
   ```

3. **Instalar servicio de notificaciones:**
   ```bash
   .\install-notifier.ps1
   ```

4. **Ejecutar la aplicación:**
   ```bash
   npm run dev
   ```

### Características en PC:
- ✅ Servicio de Windows que monitorea alertas 24/7
- ✅ Notificaciones de escritorio persistentes
- ✅ Maximiza ventana automáticamente
- ✅ Abre navegador si está cerrado

## 🔧 CONFIGURACIÓN

### Variables de entorno:
- `PGHOST`: Host de PostgreSQL (default: localhost)
- `PGPORT`: Puerto de PostgreSQL (default: 5432)
- `PGUSER`: Usuario de PostgreSQL
- `PGPASSWORD`: Contraseña de PostgreSQL
- `PGDATABASE`: Base de datos (default: postgres)

### Configuración de terminal:
- Hospital Code: Código del hospital
- Floor: Piso (opcional)
- Area: Área (opcional)

## 📱 USO EN MÓVIL

1. Instala la PWA siguiendo los pasos arriba
2. Configura tu terminal en Settings
3. Recibirás notificaciones para alertas que coincidan con tu configuración
4. Las notificaciones incluyen acciones para abrir la app o confirmar alertas

## 🖥️ USO EN PC

1. El servicio se ejecuta automáticamente al iniciar Windows
2. Las alertas aparecen como notificaciones de escritorio
3. La ventana del navegador se maximiza automáticamente
4. Las alertas se confirman automáticamente al mostrarlas

## 🔄 SINCRONIZACIÓN

- Las alertas se sincronizan automáticamente entre todos los dispositivos
- Los reconocimientos (acks) se propagan en tiempo real
- La configuración se guarda localmente y se sincroniza con el servidor

## 🛠️ SOLUCIÓN DE PROBLEMAS

### HTTPS y Certificados SSL

**Problema:** "El sitio no es seguro" o "Conexión no privada"
- **Solución:** Acepta el certificado auto-firmado en tu navegador
- Ejecuta `npm run https-helper` para obtener instrucciones detalladas
- Para producción, instala certificados SSL válidos

**Problema:** Notificaciones push no funcionan
- **Causa:** Las notificaciones push requieren HTTPS
- **Solución:** Asegúrate de que la app esté corriendo en HTTPS

### Notificaciones

**Problema:** No recibo notificaciones en PC
- **Solución:** Verifica que el servicio `drpronto-notifier` esté ejecutándose
- Ejecuta `nssm start drpronto-notifier` para iniciarlo manualmente

**Problema:** No recibo notificaciones en móvil
- **Solución:** Instala la PWA desde el navegador móvil
- Asegúrate de que las notificaciones estén habilitadas en la configuración del navegador

**Problema:** Las notificaciones aparecen pero la ventana no se maximiza
- **Solución:** Verifica que PowerShell tenga permisos para ejecutar scripts
- Ejecuta PowerShell como administrador

### Base de Datos

**Problema:** Error de conexión a PostgreSQL
- **Solución:** Verifica que PostgreSQL esté ejecutándose
- Cambia la autenticación a `trust` en `pg_hba.conf` para desarrollo local

**Problema:** Error "SCRAM authentication failed"
- **Solución:** Modifica `pg_hba.conf` para usar autenticación `trust` en lugar de SCRAM

### Compilación y Ejecución

**Problema:** Errores de compilación en React
- **Solución:** Verifica la sintaxis de template literals (usa backticks)
- Ejecuta `npm run build` para verificar errores

**Problema:** El servidor no inicia
- **Solución:** Verifica que los puertos 3010 y 3011 estén libres
- Ejecuta `npm run dev:server` y `npm run dev:client` por separado

### Instalación PWA

**Problema:** No puedo instalar la PWA en móvil
- **Solución:** Accede desde un navegador móvil compatible (Chrome, Edge, Safari)
- Asegúrate de que la app esté en HTTPS
- Busca la opción "Agregar a pantalla de inicio" o "Instalar app"

### Servicio Windows

**Problema:** El servicio no se instala correctamente
- **Solución:** Ejecuta el comando de instalación como administrador
- Verifica que NSSM esté instalado correctamente

### Logs y Depuración

Para ver logs del servidor:
```bash
npm run dev:server
```

Para ver logs del servicio:
```bash
nssm edit drpronto-notifier
# Ve a la pestaña "I/O" para ver archivos de log
```

Para reiniciar todo el sistema:
```bash
npm run restart
```
