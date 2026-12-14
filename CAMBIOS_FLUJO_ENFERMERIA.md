# Agenda del profesional: control de enfermería antes de la consulta

- Los turnos `reservado` muestran **🔵 Reservado**.
- No aparece más **Marcar llegada**.
- Mientras no haya control completo, **Pendiente de enfermería** aparece como botón deshabilitado.
- Después de guardar el control, presioná **Actualizar turnos** para habilitar **Iniciar consulta**.
- Los turnos anteriores en estado `en_espera` siguen admitidos y se muestran como reservados mientras no se haya iniciado la consulta.
- La ruta PATCH `/turnos/:id/estado` admite `reservado -> en_consulta`, pero sigue rechazando ese cambio con HTTP 409 si falta el control de enfermería.
- No hay cambios en las tablas de PostgreSQL.

Archivos modificados: `backend/app.js` y `frontend/profesional/asistencia.html`.
La sintaxis se comprobó con Node.js. Falta realizar la prueba funcional conectada a PostgreSQL.
