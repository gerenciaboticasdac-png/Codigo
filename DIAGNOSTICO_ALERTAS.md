# Diagnóstico y Prueba de Alertas en DR.PRONTO DAC

## Estado Actual del Sistema
- Las alertas se emiten localmente en la UI pero **no se guardan en PostgreSQL**
- El backend tiene endpoints listos pero **pool de PostgreSQL está NULL (no conectado)**

## Pasos para Solucionar

### 1. Verificar que PostgreSQL está corriendo
Abre una terminal y ejecuta:
```bash
psql -U postgres -d postgres -c "SELECT NOW();"
```
Si pide contraseña, escribe tu contraseña de PostgreSQL. Si funciona, PostgreSQL está corriendo.

### 2. Obtener datos de conexión
Debes tener:
- **Host**: `localhost` (o la IP del servidor si es remoto)
- **Puerto**: `5432` (default de PostgreSQL)
- **Usuario**: `postgres` (o el usuario que creaste)
- **Contraseña**: la que configuraste
- **Base de datos**: el nombre de la BD donde quieres guardar alertas (ej: `codigo`)

### 3. Crear la base de datos si no existe
En PostgreSQL:
```sql
CREATE DATABASE codigo;
```

### 4. Configurar conexión en la App
1. Abre la aplicación en tu navegador: `http://localhost:3011`
2. Ingresa un **ID HOSPITAL** (ej: `H001`)
3. Haz clic en **ACCESO DESPACHADOR**
4. Haz clic en el icono ⚙️ (AJUSTES) arriba a la derecha
5. Completa los campos de PostgreSQL:
   - **DB HOST**: `localhost`
   - **DB PUERTO**: `5432`
   - **DB USUARIO**: `postgres`
   - **DB CONTRASEÑA**: tu contraseña
   - **DB NOMBRE**: `codigo` (o el nombre de tu BD)
6. Haz clic en **VINCULAR POSTGRES** (debe decir "CONEXIÓN DAC EXITOSA")
7. Haz clic en **INICIALIZAR / REPARAR TABLAS DAC** para crear las tablas

### 5. Verificar conexión
En el Dashboard veras:
- **BD CONECTADA** (verde) = PostgreSQL conectado
- **BD DESCONECTADA** (rojo) = No hay conexión, revisa credenciales

### 6. Emitir una alerta de prueba
1. Selecciona un **PISO** (ej: PLANTA1)
2. Selecciona un **ÁREA** (ej: EMERGENCIA)
3. Haz clic en **EMITIR CÓDIGO ROJO**
4. La alerta debe guardarse en BD

### 7. Verificar que se guardó
En PostgreSQL, ejecuta:
```sql
SELECT * FROM active_alerts ORDER BY timestamp DESC LIMIT 5;
```
Deberías ver la alerta que acabas de emitir.

### 8. Ver alertas en otro dispositivo
1. Abre otra ventana/tab del navegador o abre en el celular
2. Ingresa el **MISMO ID HOSPITAL**
3. Configura **ACCESO TERMINAL MÉDICA**
4. Configura tu **PISO** y **ÁREA** iguales a los de la alerta que emitiste
5. Deberías ver la alerta automáticamente en la pantalla

## Logs para Debug

Mira la consola del servidor (donde ves los logs):
```
[DR.PRONTO] Broadcast: recibido para H001 alert AL-1234567890
[DR.PRONTO] Intentando insertar: id=AL-1234567890, floor=PLANTA1, area=EMERGENCIA
[DR.PRONTO] ✓ Alert guardada en BD: AL-1234567890 PLANTA1/EMERGENCIA
```

Si ves errores, son importantes para diagnosticar.

## Checklist de Verificación
- [ ] PostgreSQL está corriendo
- [ ] Base de datos "codigo" existe
- [ ] Configuración de BD completada en Settings
- [ ] Conexión es exitosa (BD CONECTADA en verde)
- [ ] Alertas se guardan en BD (verifica con SELECT)
- [ ] Otros dispositivos las ven automáticamente
