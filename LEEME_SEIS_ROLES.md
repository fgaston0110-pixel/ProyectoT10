# Sistema de turnos médicos — 6 roles

Esta es una versión de **prueba**, preparada a partir del turnero completo. Conserva los identificadores existentes para no romper las cuentas: **1 Administrador general, 2 Paciente, 3 Profesional, 4 Root, 5 Administrativo y 6 Enfermería**.

## Instalación y seguridad

1. **Hacé una copia de seguridad de tu base `hospital`.** Usá esta versión en una copia de prueba y conservá la versión anterior del proyecto.
2. En `backend/.env`, configurá `DB_USER`, `DB_PASSWORD`, `DB_HOST` y `JWT_SECRET` (mínimo 32 caracteres). **No compartas ni subas `.env` a GitHub.**
3. Ejecutá `npm install` y `node app.js` desde `backend/`. La sincronización con `alter: false` crea la tabla nueva `ControlEnfermeria` sin modificar las tablas ya existentes; los roles se crean/actualizan al iniciar.
4. Para crear una cuenta **Root**, detené el backend si no querés tener varias terminales, ejecutá `node crear_root.js` desde `backend/` e ingresá sus datos. **Solo crea una cuenta Root si todavía no existe ninguna.** No aparece en el registro público ni se asigna mediante el panel.
5. Abrí `frontend/html/inicio_sesion.html` mediante **Live Server**. Ingresá como Root y, desde «Usuarios y roles», creá una cuenta **Administrador general**, una **Administrativo** y otra **Enfermería**. También podés crear pacientes y profesionales.
6. Iniciá sesión con las diferentes cuentas para comprobar su panel. No mezcles el `.env` de otra PC; cada compañero configura su PostgreSQL.

## Funciones y permisos

| Rol | Acciones permitidas |
| --- | --- |
| Root (4) | Gestionar cuentas y roles, incluida la creación de administradores generales; sin acceso clínico automático. |
| Administrador general (1) | Crear/editar cuentas operativas, gestionar roles no privilegiados y especialidades. No crea Root. |
| Administrativo (5) | Genera y retira horarios de los profesionales, visualiza las agendas; no puede diagnosticar. |
| Enfermería (6) | Consulta turnos y carga peso, altura (cm en pantalla), temperatura, presión arterial y frecuencia cardíaca. |
| Profesional (3) | Ve sus horarios asignados, registra asistencia, atención e historial de sus propios pacientes. No genera agendas. |
| Paciente (2) | Reserva turnos, consulta sus reservas y sus atenciones. |

Los cambios no se limitan a esconder botones: `backend/app.js` verifica JWT y roles en las rutas protegidas. Intentar hacer `POST /horarios/generar` con una cuenta de profesional debe devolver `403`; intentar `POST /enfermeria/controles` con un paciente también debe devolver `403`.

## Estructura de las nuevas pantallas

- `frontend/html/root.html` → Root (reutiliza el panel de gestión, con permisos propios en backend).
- `frontend/html/panel_administrativo.html` y `frontend/administrativo/agenda.html` → programación de turnos.
- `frontend/html/panel_enfermeria.html` y `frontend/enfermeria/control.html` → controles previos.
- `frontend/profesional/horarios.html` → consulta de horarios, sin modificación.
- `frontend/profesional/asistencia.html` → botón para ver el control previo.
- `backend/modelos/ControlEnfermeria.js` → nuevo modelo de Sequelize.
- `backend/crear_root.js` → creación inicial de Root.

## Explicación de rutas principales

1. `POST /login`: valida las credenciales, consulta `Usuario` y `Rol`, verifica `activo`, entrega JWT y el rol para elegir el panel.
2. `POST /admin/usuarios`: solo Root y administrador general; Root puede crear un administrador general. No permite crear Root desde la API.
3. `PATCH /admin/usuarios/:id/rol`: solo Root puede asignar rol administrador general; nunca permite asignar Root mediante esta ruta.
4. `POST /horarios/generar`: **solo Administrativo (5)**, crea horarios vinculados a un profesional en PostgreSQL.
5. `DELETE /horario/:id`: **solo Administrativo (5)**, no elimina horarios que comprometan reservas.
6. `GET /horario/profesional/:id`: profesional titular o Administrativo.
7. `GET /enfermeria/turnos`: solo Enfermería (6).
8. `POST /enfermeria/controles`: solo Enfermería (6), registra o actualiza los signos vitales asociados a un turno.
9. `GET /enfermeria/controles/turno/:id`: Enfermería o el profesional responsable del turno.

## Pruebas recomendadas

Con datos **ficticios**: registrar paciente, profesional, Administrativo, Enfermería y Root. Iniciar sesión en cada rol, generar 10 horarios desde Administrativo, confirmar que el Profesional los puede ver pero no modificar, reservar desde Paciente, registrar el control desde Enfermería y verlo desde Profesional.

**Alcance y limitaciones:** es una versión de desarrollo que requiere pruebas integrales con PostgreSQL. Los horarios todavía se basan en el día de la semana, como en el modelo anterior; para habilitar *fechas únicas* en lugar de recurrencia semanal hace falta una modificación adicional del esquema. El sistema no debe utilizar datos clínicos reales sin reforzar privacidad, auditoría y permisos de acceso a información médica.

## Ajustes de la interfaz (última actualización)

- El usuario **Root** puede elegir **Administrador general** en el formulario «Crear usuario» dentro de **Usuarios y roles**. Las demás cuentas no ven esa opción.
- Enfermería ahora muestra **peso (kg), altura (cm), temperatura corporal (°C), presión sistólica y diastólica (mmHg) y frecuencia cardíaca (lpm)**. Se quitó la saturación de la interfaz y del modelo de la aplicación.
- Para conservar compatibilidad con los controles ya almacenados, **la altura sigue guardándose en metros en PostgreSQL**, pero se convierte a centímetros al mostrarla o editarla. No se debe ejecutar ninguna migración sobre la columna existente para este cambio.
- La columna antigua `saturacion_oxigeno` puede permanecer en una base existente, sin utilizarse. **No es necesario borrarla** ni activar `alter: true`.
- Los HTML y scripts se reorganizaron con saltos de línea e indentación para facilitar la lectura en VS Code.
