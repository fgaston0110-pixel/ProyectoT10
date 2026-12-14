# Guía de lectura del código comentado

Se agregaron comentarios didácticos a los archivos del proyecto completo, manteniendo la lógica original. Estos comentarios explican el objetivo de cada pantalla, la función de los modelos y las rutas principales.

## Orden recomendado para estudiar

1. `frontend/html/registro.html`: los datos personales se envían a `/personas`.
2. `frontend/html/cuenta.html`: la cuenta se registra y se le asocia un rol.
3. `frontend/html/inicio_sesion.html`: se envían las credenciales a `/login`.
4. `backend/app.js`: contiene la API Express, el inicio de sesión, middleware y validación de permisos.
5. `backend/modelos/*.js`: cada `sequelize.define()` representa una entidad y sus campos; `index.js` conecta las asociaciones.
6. `frontend/admin`, `frontend/profesional` y `frontend/paciente`: las interfaces para cada rol.

## Conceptos esenciales

- **GET**: consulta registros. **POST**: crea o procesa una solicitud. **PATCH**: modifica parcialmente. **DELETE**: elimina o cancela, según la ruta.
- **`async`**: declara una función que devuelve una promesa; **`await`** espera un resultado sin bloquear todo Node.js.
- **`req`**: petición del cliente; **`res`**: respuesta del servidor.
- **`DataTypes`**: tipos de datos de los campos del modelo.
- **`sequelize.define()`**: declara un modelo; **`module.exports`**: permite usarlo desde otros archivos.
- **`autenticar`**: verifica la sesión; **`permitirRoles`**: comprueba permisos en el backend.

**Aviso:** agregar comentarios no corrige problemas funcionales o de seguridad preexistentes. Antes de exponer, probá los tres roles y sus permisos en una base de prueba.
