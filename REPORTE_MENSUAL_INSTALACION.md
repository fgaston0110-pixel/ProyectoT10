# Reporte mensual e impresión — Sistema de Turnos Médicos

Esta **versión de prueba** es una copia completa del proyecto con una sola función nueva: el informe mensual imprimible. **Tu proyecto anterior queda intacto**: probá primero este ZIP en una carpeta separada.

**Para ver el diseño sin configurar PostgreSQL:** abrí `VISTA_PREVIA_REPORTE.html` desde la carpeta principal. Contiene cantidades ficticias señaladas como ejemplo y permite probar la impresión. El informe real está en el panel del Administrador general.

## Cómo verlo

1. Descomprimí el ZIP en otra carpeta y abrila en VS Code.
2. Copiá tu archivo `backend/.env` de la versión que ya funciona. No lo subas a GitHub.
3. En `backend/`, ejecutá `npm install` (si es una instalación nueva) y `node app.js`.
4. Abrí `frontend/html/inicio_sesion.html` con Live Server.
5. Iniciá sesión **como Administrador general (rol 1)** y entrá a **📊 Reporte mensual** en el menú.
6. Elegí un mes, presioná **Consultar** y después **🖨️ Imprimir / Guardar PDF**.

En el cuadro de impresión del navegador podés seleccionar **Guardar como PDF**. El diseño de impresión es blanco, tamaño A4, sin el menú ni los botones del turnero.

## Qué muestra el informe

- Turnos programados en el mes (incluyendo su estado actual).
- Reservados, en espera, en consulta, atendidos y no asistidos.
- Atenciones efectivamente registradas durante el mes.
- Número de pacientes distintos que tuvieron una atención en ese mes.
- Cantidad de atenciones registradas por profesional.

**Las cifras son reales**, obtenidas de tu PostgreSQL local. Si elegís un mes sin actividad, aparecerán ceros. No hay datos de demostración inventados.

### Aclaración sobre fechas y cancelaciones

- Los turnos se agrupan según `Turno.fecha_turno` (fecha programada).
- Las atenciones se agrupan según `Atencion.fecha_atencion` (fecha de registro de la consulta).
- Por eso la cantidad de turnos con estado `atendido` puede diferir de la cantidad de atenciones registradas en ese mismo mes.
- El modelo actual **elimina algunos turnos cancelados**. Como no hay registro histórico de esas eliminaciones, no se informan cancelaciones mensuales: sería incorrecto inventar una cifra.
- Los límites mensuales se calculan para el horario de Argentina (UTC-03:00).

## Archivos modificados o agregados

| Archivo | Cambio |
|---|---|
| `backend/app.js` | Agregada `GET /admin/reportes/mensual?mes=AAAA-MM`, protegida para el rol 1. |
| `frontend/admin/reporte_mensual.html` | Pantalla de filtro, tarjetas, tablas y botón de impresión. |
| `frontend/css/reporte_mensual.css` | Diseño oscuro de pantalla y hoja A4 clara para imprimir. |
| `frontend/html/menu_administrador.html` | Enlace visible solo para Administrador general. |
| `frontend/js/ayuda.js` | Texto de ayuda contextual (?) y F1 del reporte. |

**No cambia modelos ni estructura de PostgreSQL**. No requiere migraciones.

## Probar los permisos

- **Administrador general:** puede consultar el reporte.
- **Root:** no ve la opción y el backend debe responder `403` si intenta pedir el reporte directamente.
- **Paciente/Profesional/Enfermería/Administrativo:** tampoco pueden usar esa ruta.
- **Sin token:** el backend debe responder `401`.

## Limitaciones de esta versión de prueba

Esta implementación está pensada para presentar el informe en la materia. Requiere validación con tu base real y pruebas visuales de impresión antes de adoptar la nueva carpeta como proyecto principal. No imprime historias clínicas ni datos identificatorios de pacientes.
