# Cambios: calendario administrativo y control de enfermería

## IMPORTANTE: ejecutar primero la migración SQL

En pgAdmin, dentro de la base `hospital`, ejecutá `MIGRACION_FECHA_AGENDA.sql` antes de arrancar el backend actualizado. El proyecto utiliza `sequelize.sync({ alter: false })`, por eso Sequelize no agregará solo el campo `fecha`. Hacé previamente un respaldo de la base.

## Enfermería

- El selector solo incluye turnos en estado `reservado` con fecha de hoy o posterior.
- `atendido`, `no_asistio`, cancelados y consultas en curso no aparecen.
- El backend también rechaza guardar controles en turnos que ya no estén reservados.

## Administrativo

- Aparece un reloj con la fecha y hora de la computadora (se actualiza cada segundo).
- El calendario permite seleccionar **mañana o cualquier fecha posterior** y muestra su día de la semana.
- La generación guarda la **fecha exacta** de atención (`Horario.fecha`), no todos los mismos días de semanas posteriores.
- La API valida la fecha aun si alguien intenta evitar la restricción del navegador.

## Paciente

- Ve horarios solo para su fecha concreta (también puede mostrar fechas concretas programadas para más adelante).
- Los horarios antiguos con `fecha = NULL` mantienen el comportamiento semanal anterior. Si no los necesitás, podés desactivarlos desde Administrativo, siempre que no tengan reservas pendientes.
- Un horario generado para el 16/12 no podrá reservarse el 23/12.

## Archivos cambiados

- `backend/modelos/Horario`
- `backend/app.js`
- `frontend/enfermeria/control.html`
- `frontend/administrativo/agenda.html`
- `frontend/paciente/turnos.html`
- `frontend/profesional/asistencia.html`

Probá en una copia del proyecto y con datos ficticios. Las pantallas reciben el reloj del dispositivo; el backend contrasta la fecha con el reloj del servidor.
