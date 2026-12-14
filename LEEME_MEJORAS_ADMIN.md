# Administración de usuarios — mejoras del Sistema de Turnos Médicos

Esta versión conserva el turnero completo y el diseño oscuro. Amplía el panel **Usuarios y roles** para que el administrador (rol 1) pueda **crear**, **consultar y filtrar**, **editar**, **modificar roles**, **habilitar/deshabilitar** y **eliminar cuentas de prueba sin información médica vinculada**. Se agregaron comentarios explicativos para estudiar.

## Paso 1: respaldo y migración de PostgreSQL

1. Guardá una copia de tu proyecto y de la base de datos `hospital` antes de reemplazar archivos.
2. Iniciá pgAdmin 4, seleccioná **hospital** y abrí **Query Tool**.
3. Ejecutá el contenido de `backend/MIGRACION_USUARIOS_ACTIVOS.sql` una sola vez. El comando es repetible gracias a `IF NOT EXISTS`.
4. **No cambies `sequelize.sync({ alter: false })` a `alter: true`**. La columna `activo` se crea mediante el SQL anterior, evitando cambios automáticos en tablas existentes.
5. Conservá `backend/.env` con tus propias credenciales y `JWT_SECRET` (no viene incluido en este ZIP).

## Paso 2: iniciar el proyecto

```bash
cd backend
npm install
node app.js
```

Después abrí `frontend/html/inicio_sesion.html` mediante **Live Server**, ingresá con tu administrador y elegí **Usuarios y roles**.

## Funcionalidades nuevas

- **Crear:** carga datos personales, un nombre de usuario y contraseña (mínimo 8 caracteres). Para profesional solicita matrícula y especialidad. Persona, Usuario y perfil se crean juntos dentro de una transacción.
- **Editar:** permite corregir nombre de usuario y datos personales. No cambia contraseñas, roles ni historial médico.
- **Buscar:** filtra por usuario, nombre, apellido o DNI; también por rol y estado. El filtrado se realiza en el navegador sobre la lista autorizada.
- **Deshabilitar:** marca `activo = false`. No borra el historial, ni los turnos. Tanto el login como las rutas protegidas comprueban ese estado; un JWT antiguo deja de permitir el acceso a las rutas protegidas.
- **Habilitar:** permite recuperar el acceso sin borrar datos.
- **Cambiar rol:** respeta el perfil existente; un usuario no puede ser profesional si no tiene perfil profesional.
- **Eliminar:** solo cuando no tiene turnos, horarios ni atenciones médicas asociadas; pide escribir `ELIMINAR`.

## Rutas nuevas o actualizadas

| Método | Ruta | Acción |
|---|---|---|
| GET | `/admin/usuarios` | Lista usuarios sin contraseñas |
| POST | `/admin/usuarios` | Crea usuario y perfil |
| PATCH | `/admin/usuarios/:id` | Edita datos personales y nombre de usuario |
| PATCH | `/admin/usuarios/:id/estado` | Habilita o deshabilita |
| PATCH | `/admin/usuarios/:id/rol` | Cambia rol |
| DELETE | `/admin/usuarios/:id` | Borra usuario de prueba sin registros relacionados |

Todas esas rutas exigen **JWT de administrador** mediante el middleware global del backend. Un paciente con sesión válida recibe `403`. Si falta o no es válido el token, recibe `401` (una cuenta deshabilitada con token válido recibe `403`).

## Pruebas sugeridas para la defensa

1. Crear un paciente ficticio desde administración.
2. Buscar por DNI y editar su apellido.
3. Deshabilitar su cuenta e intentar iniciar sesión como ese paciente: se rechaza el ingreso.
4. Habilitarla e ingresar nuevamente.
5. Intentar `PATCH /admin/usuarios/:id/estado` con el JWT de paciente desde Postman: debe responder **403**.
6. Crear un profesional ficticio con matrícula y especialidad, y comprobar que aparezca como profesional.
7. Intentar eliminar un usuario con atenciones vinculadas: debe rechazarse para conservar datos.

## Importante

- No probamos esta actualización en tu PostgreSQL real. Se verificaron errores de sintaxis, pero probá primero en una copia.
- No se implementó edición de contraseñas, registro de auditoría ni validación externa de matrículas.
- **Aún es un proyecto académico**: el registro público de profesionales y otras rutas antiguas deben reforzarse antes de usar datos reales de pacientes. No cargues información clínica real.
- Las cuentas deshabilitadas **mantienen sus turnos existentes**; la desactivación no cancela citas automáticamente.
