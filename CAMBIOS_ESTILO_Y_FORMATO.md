# Cambios visuales y formato del código

Esta versión parte de `ProyectoT_completo_tres_roles_admin.zip`.

## Cambios
- Nuevo `frontend/css/administrador.css` con paleta oscura, tarjetas, formularios y tablas para los tres paneles de administración.
- `frontend/admin/panel_administrador.html`, `usuarios.html` y `especialidades.html` comparten ese archivo CSS (se retiró el estilo claro repetido que tenían dentro del HTML).
- Se dio formato legible a las etiquetas HTML en esas tres pantallas y en `frontend/html/registro.html`, `cuenta.html` e `inicio_sesion.html`.
- Se indentó y comentó el JavaScript de registro, creación de cuenta e inicio de sesión, manteniendo sus rutas, campos y comportamiento.
- No se modificaron `backend/`, los modelos, los endpoints, los nombres de las páginas ni las variables del `.env`.

## Cómo probar
1. Descomprimí el proyecto en una carpeta nueva, sin mezclarlo con una versión anterior.
2. Configurá `backend/.env` con tus propias credenciales.
3. En `backend/`, ejecutá `npm install` y `node app.js`.
4. Abrí `frontend/html/inicio_sesion.html` con Live Server.
5. Probá administrador → Inicio, Usuarios y roles, Especialidades; luego ingreso como paciente y profesional.

## Comprobaciones
Se comprobó con `node --check` la sintaxis de los scripts JavaScript incluidos en las seis páginas modificadas. No se pudo realizar una prueba funcional contra tu base PostgreSQL local desde aquí.
