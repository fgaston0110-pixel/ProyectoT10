# Agenda y turnos en una sola pantalla

El profesional ahora tiene un único acceso **Agenda y turnos** en el menú lateral.

- `frontend/html/menu_profesional.html`: combina los dos botones anteriores en uno.
- `frontend/profesional/asistencia.html`: muestra los horarios asignados encima de los turnos de pacientes, con la agenda agrupada por día. Incluye un botón para actualizar la agenda y permite contraerla. Se conservan los controles de enfermería obligatorios y las funciones de atención existentes.
- `frontend/profesional/principal2.html`: deja un solo acceso a la nueva sección.
- `frontend/profesional/horarios.html`: redirige a la sección unificada para no romper enlaces viejos.

**No se modificó el backend ni la base de datos.**

Para probar: iniciar `node app.js`, abrir con Live Server, iniciar sesión como profesional, ingresar en **Agenda y turnos**, comprobar horarios, reservas y bloqueo por control de enfermería.
