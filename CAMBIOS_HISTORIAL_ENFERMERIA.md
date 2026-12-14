# Mis atenciones: control de enfermería

La ruta `GET /mis-atenciones` ahora devuelve cada atención con una propiedad adicional `control_enfermeria`. Busca los controles **por el mismo `id_turno`** y limita la consulta al `id_paciente` obtenido de la autenticación JWT. Los datos médicos no se consultan por un identificador elegido desde el navegador.

En `frontend/paciente/mis_atenciones.html`, cada consulta conserva sus campos habituales y agrega una sección plegable «Ver control de enfermería» con peso, altura en centímetros, temperatura corporal, presión arterial y frecuencia cardíaca. Cuando no hay control asociado, muestra un aviso.

## Instalación

Reemplazá `backend/app.js` y `frontend/paciente/mis_atenciones.html` (o usá el ZIP completo). Conservá tu `.env`. Reiniciá Node.js y actualizá la página con Ctrl+F5. No hace falta modificar PostgreSQL.

## Pruebas recomendadas

1. Abrí Mis atenciones con un paciente que tenga una atención médica y control de enfermería para el **mismo turno**. Comprobá los valores y que 1,70 m aparece como 170 cm.
2. Abrí una atención sin control asociado. Verificá el mensaje de ausencia de control.
3. Comprobá que las consultas y mediciones de otro paciente no aparezcan en la cuenta actual.
4. Verificá que el profesional siga pudiendo registrar atenciones y que el histórico siga funcionando.

Esta actualización no fue probada contra tu PostgreSQL local; se verificó la sintaxis de JavaScript.
