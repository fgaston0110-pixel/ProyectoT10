# Ajustes del sistema de turnos

Esta versión conserva los seis roles y el funcionamiento previo, con estos cambios:

1. **Código legible:** se reorganizaron con sangría y saltos de línea los archivos HTML, JavaScript y CSS del proyecto. La estructura funcional no se rediseñó.
2. **Root:** en `frontend/admin/usuarios.html`, cuando ingresa una cuenta Root, el formulario «Crear usuario» ahora muestra **Administrador general** como rol disponible. Las cuentas con otros roles no ven esa opción. `backend/app.js` ya comprueba que solo Root pueda dar de alta ese rol.
3. **Enfermería:** en `frontend/enfermeria/control.html` se muestran únicamente **peso (kg), altura (cm), temperatura corporal (°C), presión arterial sistólica y diastólica (mmHg), y frecuencia cardíaca (lpm)**. Se quitó el campo de saturación de oxígeno.
4. **Altura en centímetros:** el formulario convierte los centímetros a metros antes de enviar la solicitud; el backend conserva el formato anterior de la base de datos (metros). Al editar un control o verlo desde el profesional, la altura se muestra nuevamente en cm. No se requiere migración.
5. **Modelo y backend:** la saturación dejó de formar parte del modelo `ControlEnfermeria` y del procesamiento de nuevos controles. Si la columna antigua continúa en PostgreSQL, puede quedar sin uso; no es necesario eliminarla.

## Para probar

- Hacé una copia de la base y del proyecto antes de reemplazar archivos.
- Conservá el archivo personal `backend/.env` (no se incluye en este ZIP).
- En `backend/`, ejecutá `npm install` si todavía no instalaste dependencias; luego `node app.js`.
- Abrí `frontend/html/inicio_sesion.html` con Live Server.
- Entrá como Root y verificá la opción **Administrador general** al crear una cuenta ficticia.
- Entrá como Enfermería y verificá las unidades y campos del formulario. Registrá un control ficticio y comprobá su visualización desde el Profesional.

**Verificación realizada:** se comprobó la sintaxis de los scripts JS y la conservación de los identificadores HTML clave. No se ejecutaron pruebas integrales con una base PostgreSQL activa.
