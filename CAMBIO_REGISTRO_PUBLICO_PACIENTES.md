# Registro público exclusivo para pacientes

El formulario `frontend/html/cuenta.html` ahora registra solamente pacientes. No muestra un selector de roles ni solicita matrícula o especialidad.

**Seguridad en el backend:** `POST /usuarios` rechaza cualquier `id_rol` que no sea `2` (Paciente), aun si alguien modifica una solicitud desde Postman o la consola. `POST /profesional` ya no es público y exige autenticación con rol `1` (Administrador general). En `POST /admin/usuarios`, registrar un profesional también exige el rol `1`.

El Administrador general puede crear al profesional desde **Usuarios y roles → Crear usuario**, indicando matrícula y especialidad. Root puede seguir administrando otros tipos de cuentas según los permisos definidos, pero no crear perfiles profesionales.

## Instalación

Reemplazá los tres archivos del ZIP conservando la estructura de carpetas; reiniciá `node app.js` y actualizá el navegador con Ctrl+F5. No es necesario migrar PostgreSQL.

## Pruebas recomendadas

1. Abrí el registro público y comprobá que no aparezca Profesional.
2. Registrá un paciente y verificá que `id_rol` sea 2.
3. Probá enviar `POST /usuarios` con `id_rol: 3`: debe devolver HTTP 403.
4. Intentá `POST /profesional` sin token: debe responder HTTP 401.
5. Como Administrador general, registrá un profesional desde el panel y verificá su perfil.

**Nota:** se conservó el recorrido actual en dos pantallas (`registro.html` y `cuenta.html`). Para producción convendría unificar ambos pasos en una transacción del backend y evitar crear personas huérfanas si el alta de cuenta falla.
