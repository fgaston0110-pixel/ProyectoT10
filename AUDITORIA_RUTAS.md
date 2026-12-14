# Revisión de rutas HTTP — Sistema de Turnos Médicos

Se revisó `backend/app.js` y se buscaron llamadas en los archivos del frontend de esta versión. **No es una prueba automática de uso en ejecución**: algunas rutas pueden consumirse desde Postman, scripts o clientes externos. Por eso no se eliminaron rutas adicionales.

## Rutas directamente utilizadas desde la interfaz

| Método y ruta | Función / pantalla |
|---|---|
| POST `/personas` | Registro de datos personales (`registro.html`). |
| POST `/usuarios` | Creación de cuenta (`cuenta.html`). |
| POST `/profesional` | Alta de profesional en el registro (`cuenta.html`). |
| POST `/login` | Inicio de sesión. |
| GET `/profesional/persona/:id_persona` | Identifica el perfil del profesional después del login. |
| GET `/especialidades` | Lista especialidades para registro y selección de médico. |
| GET `/profesional` | Lista profesionales. |
| GET `/horario` | Horarios disponibles para pacientes. |
| GET `/turnos` | Ocupación de horarios. |
| POST `/turnos` | Reserva de un turno. |
| GET `/turnos/paciente/:id_paciente` | Turnos del paciente. |
| DELETE `/turnos/:id` | Cancelación del turno del paciente. |
| GET `/horario/profesional/:id_profesional` | Horarios del profesional. |
| POST `/horarios/generar` | Generación automática de bloques horarios. |
| DELETE `/horario/:id` | Elimina un bloque horario. |
| GET `/turnos/profesional/:id_profesional` | Lista de turnos del profesional. |
| PATCH `/turnos/:id/estado` | Actualiza el estado de atención. |
| POST `/atenciones` | Guarda la atención médica. |
| GET `/atenciones/paciente/:id_paciente` | Historial para el profesional. |
| GET `/mis-atenciones` | Historial del paciente autenticado. |
| GET `/admin/usuarios` | Consulta de cuentas. |
| POST `/admin/usuarios` | Alta administrativa. |
| PATCH `/admin/usuarios/:id` | Edición de datos y cuenta. |
| PATCH `/admin/usuarios/:id/rol` | Cambio de rol. |
| PATCH `/admin/usuarios/:id/estado` | Habilitar/deshabilitar. |
| DELETE `/admin/usuarios/:id` | Borrado administrativo permitido. |
| GET `/admin/resumen` | Resumen de estadísticas. |
| POST `/especialidades` | Alta de especialidad en el panel. |

## Rutas presentes en backend sin llamadas directas detectadas en el frontend

| Ruta | Qué hace | Qué conviene decidir |
|---|---|---|
| POST `/rol` | Alta de rol. | Podría reservarse para inicialización/administración; no borrar sin revisar procesos. |
| GET `/roles` | Consulta de roles. | Útil para prueba o integración externa. |
| GET `/personas` | Lista personas. | Útil para administración o Postman; contiene datos personales. |
| GET `/usuarios` | Lista cuentas. | El panel usa `/admin/usuarios`; revisar si sobra y si expone datos. |
| POST `/horario` | Crea un horario individual. | El profesional ahora usa `/horarios/generar`; puede servir para carga manual. |
| GET `/horario/:id` | Consulta un horario específico. | Útil para comprobaciones o cliente externo. |
| POST `/pacientes` | Registra un perfil de paciente. | Normalmente el registro público lo crea indirectamente al crear usuario. |
| GET `/pacientes` | Lista pacientes. | Consulta administrativa o clínica, revisar protección. |
| GET `/pacientes/:id_persona` | Obtiene paciente por persona. | Consultar si es usada por otros clientes. |
| GET `/atenciones` | Lista atenciones. | Revisar exposición de datos clínicos y necesidad de la ruta. |

> La ausencia de una llamada directa en HTML/JS **no prueba que una ruta no se use**. Para retirar otras rutas conviene revisar clientes externos, Postman y hacer pruebas de los tres roles.

## Ruta y modelo retirados

Se quitaron **GET `/salas`**, **POST `/salas`**, el modelo `Sala`, sus importaciones, asociación con Horario y la mención en la lista de permisos. Se conservaron todas las demás rutas.

## Base de datos

**No se borró ninguna tabla de PostgreSQL**: el ZIP contiene código, no cambia los datos existentes. Para quitar posteriormente la tabla `"Salas"`, verificar antes el nombre real, claves foráneas, dependencias y hacer backup. No ejecutar `DROP TABLE ... CASCADE` a ciegas. Con `sequelize.sync({alter:false})`, dejar de definir un modelo no elimina automáticamente su tabla.
