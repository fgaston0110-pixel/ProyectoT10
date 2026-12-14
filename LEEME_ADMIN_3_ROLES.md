# Turnero completo — administrador, profesional y paciente

Esta versión parte de **ProyectoT_nombres_actualizados.zip** (el proyecto completo del turnero). Se agregaron tres roles funcionales **dentro de la interfaz**, sin reducir ni reemplazar los módulos de pacientes y profesionales.

## Qué se agregó

- **Administrador (rol 1):** `frontend/html/admin.html` con menú lateral, tablero de métricas, consulta de usuarios, cambio de roles y alta de especialidades.
- **Profesional (rol 3):** mantiene agenda, horarios dinámicos y registro de atenciones, ahora con autenticación y control de rol en las rutas de uso habitual.
- **Paciente (rol 2):** mantiene reserva, consulta y cancelación de sus turnos, con autenticación y comprobaciones de pertenencia.
- **Autenticación:** JWT verificado contra el usuario y su rol actual en PostgreSQL en cada solicitud protegida. Sin JWT: `401`; con rol incorrecto: `403`.
- **Seguridad básica:** los nuevos registros almacenan las contraseñas usando `scrypt` con sal aleatoria. El login admite temporalmente contraseñas antiguas en texto plano para no romper cuentas previas, pero deben migrarse antes de producción. No se devuelven contraseñas en los listados de usuarios.
- **Roles en base nueva:** el servidor crea los tres registros `Rol` si no existen.

## Instalación

1. Hacé una copia de seguridad de tu proyecto y de la base de datos. Descomprimí este ZIP en otra carpeta.
2. Recuperá **tu** `backend/.env` local (no viene en el ZIP). Debe tener `DB_USER`, `DB_PASSWORD`, `DB_HOST`, `JWT_SECRET` (mínimo 32 caracteres). No subas el `.env` a GitHub.
3. En la terminal: `cd backend`, `npm install`, `node app.js`.
4. Desde VS Code, abrí `frontend/html/inicio_sesion.html` con **Live Server** (no `file:///`).
5. Si todavía no hay una cuenta administradora, detené Node y ejecutá `node crear_admin.js` dentro de `backend`. Escribí nombre de usuario, un DNI **ficticio** no repetido y una contraseña de al menos 8 caracteres. Volvé a iniciar `node app.js`.
6. Iniciá sesión como ese administrador: el login te dirigirá a `admin.html`. Desde allí podés consultar usuarios, cambiar roles y dar de alta especialidades.

**Importante:** `crear_admin.js` crea una persona de prueba de apellido "Prueba" y edad 30 para la cuenta administrativa. No es un registro real. Si ya existe administrador, no necesitás ejecutar ese script.

## Archivos fundamentales

- `backend/app.js`: middleware JWT/roles, rutas de administración, restricciones de rol y login.
- `backend/crear_admin.js`: creación local de la primera cuenta administradora; no es una ruta pública.
- `frontend/js/auth.js`: agrega el token a `fetch()` y redirige al login si falta sesión en las pantallas protegidas.
- `frontend/html/admin.html`: estructura de panel con frames.
- `frontend/html/menu_administrador.html`: menú lateral.
- `frontend/admin/panel_administrador.html`, `usuarios.html`, `especialidades.html`: interfaz de administración.

## Demostración de permisos para el profesor

1. **Administrador:** entra a su panel y consulta `GET /admin/usuarios` con JWT; cambia un rol con `PATCH /admin/usuarios/:id/rol`.
2. **Paciente:** entra a su panel y reserva turnos; si intenta consultar `/admin/usuarios` con su JWT, recibe **403**. Si intenta usar un `id_paciente` ajeno en `POST /turnos`, recibe **403**.
3. **Profesional:** genera horarios y registra atenciones; no tiene acceso a la administración ni puede guardar atenciones de otro profesional.
4. **Sin sesión:** una ruta protegida responde **401**. Abrirla directamente en el navegador tampoco reemplaza la verificación del token.

## Limitaciones que deben conocer para defenderlo

- El registro público original todavía permite elegir **Profesional**. Para un centro médico real se necesita que el administrador apruebe esa cuenta y valide la matrícula. Esta entrega mantiene ese flujo para no romper el registro existente, **pero todavía no implementa aprobación de profesionales**.
- El proyecto usa `sequelize.sync({alter:false})`; crea tablas ausentes, pero no cambia la estructura de las existentes. No se incorporaron columnas nuevas.
- Algunas rutas públicas de creación (`POST /personas`, `POST /profesional`) siguen disponibles para conservar el registro en dos etapas; antes de uso real habría que unificar el registro en una transacción y aplicar protección adicional.
- Los registros médicos son información sensible: para producción faltan ajustes de autorización más específicos, auditoría de accesos, protección contra abuso, y despliegue HTTPS. Esta versión es para pruebas con datos ficticios y exposición académica.
- No se probó el flujo con tu PostgreSQL: se comprobó sintaxis de los scripts y referencias, pero deben hacer la prueba funcional local antes de subir a GitHub.

## Tabla de permisos para estudiar

| Acción | Administrador | Profesional | Paciente |
| --- | --- | --- | --- |
| Consultar usuarios y cambiar roles | Sí | No | No |
| Crear especialidades | Sí | No | No |
| Generar horarios | No | Sí | No |
| Registrar atenciones | No | Sí | No |
| Reservar/cancelar turnos propios | No | No | Sí |
| Consultar mis atenciones | No | No | Sí |

**Definiciones:** autenticación = comprobar quién sos (login + JWT); autorización = comprobar qué acciones podés realizar según tu rol (RBAC); `401` = sin sesión válida; `403` = sesión válida, pero sin permiso.
