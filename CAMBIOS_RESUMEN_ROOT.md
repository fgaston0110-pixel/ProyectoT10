# Estadísticas del panel Root y Administrador general

Se actualizó `GET /admin/resumen` para contar **cuentas por id_rol**, evitando mezclar cuentas con perfiles de pacientes/profesionales. Ahora devuelve total de usuarios, cuentas activas e inactivas, los seis roles y las cantidades de turnos y atenciones.

Se actualizó `frontend/admin/panel_administrador.html` para mostrar tres secciones: estado de cuentas, distribución entre seis roles y actividad del turnero. La descripción se adapta al rol Root o Administrador general. No se modificaron los modelos ni la base de datos.

## Instalación

- Reemplazá `backend/app.js` y `frontend/admin/panel_administrador.html` con los archivos de este paquete.
- Reiniciá Node.js con `node app.js` y actualizá el navegador (`Ctrl + F5`).
- Ingresá como Root y comprobá los resultados. Las estadísticas reflejan la base de datos local; no se asignaron cantidades ficticias.

## Comprobación

- Total usuarios = activos + deshabilitados.
- Total usuarios = suma de los seis roles (si todos los usuarios tienen un id_rol válido de los seis definidos).
- Los turnos y las atenciones se cuentan por registros, no por personas.

El backend valida el JWT y permite esta ruta únicamente a Root (id_rol=4) y Administrador general (id_rol=1).
