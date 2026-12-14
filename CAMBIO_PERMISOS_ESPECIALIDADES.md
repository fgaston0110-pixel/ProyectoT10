# Separación de funciones: Root y Administrador general

## Cambio realizado

- **Root (rol 4):** puede gestionar cuentas y roles administrativos, pero **no puede crear especialidades**. El botón *Especialidades* deja de aparecer en su menú.
- **Administrador general (rol 1):** conserva el acceso a *Especialidades* y es el único que puede registrar nuevas mediante `POST /especialidades`.
- **Otros roles:** no pueden registrar especialidades.
- `GET /especialidades` sigue funcionando sin autenticación porque el registro de profesionales y otras pantallas necesitan consultar el catálogo.

## Archivos modificados

- `backend/app.js`: permisos de `POST /especialidades`.
- `frontend/html/menu_administrador.html`: oculta el acceso para Root.
- `frontend/admin/especialidades.html`: redirige a Root si intenta abrir la página directamente.

## Prueba recomendada

1. Iniciar el backend con `node app.js`.
2. Entrar como Root: no aparece el botón *Especialidades*.
3. Probar `POST /especialidades` con el JWT de Root: debe responder **403**.
4. Entrar como Administrador general: aparece el botón, y puede registrar una especialidad ficticia.
5. Confirmar que el registro de un profesional sigue cargando las especialidades (`GET /especialidades`).

No se modifican las tablas de PostgreSQL ni hace falta ejecutar migraciones.
