# Control previo de enfermería obligatorio

Para que el profesional pueda **iniciar una consulta**, enfermería debe guardar primero un control completo del mismo turno: peso (kg), altura (en cm en el formulario, guardada en metros), temperatura (°C), presión sistólica y diastólica (mmHg) y frecuencia cardíaca (lpm).

## Flujo
1. El profesional registra la llegada del paciente: el turno queda `en_espera`.
2. Si falta el control, el botón muestra **Pendiente de enfermería** y permanece deshabilitado.
3. Enfermería registra los seis valores y pulsa **Guardar control**.
4. El profesional pulsa **Actualizar turnos**. Si el control está completo, se habilita **Iniciar consulta**.
5. Recién entonces puede registrar y finalizar la atención médica.

El backend también verifica esta condición en `PATCH /turnos/:id/estado` cuando el estado nuevo es `en_consulta` o `atendido`, y en `POST /atenciones`. Si falta el control responde **409** y no realiza la operación. Así no se puede saltear la regla enviando una petición HTTP manual.

## Archivos modificados
- `backend/app.js`: comprobación del control antes de iniciar, registrar y finalizar la atención, y obligatoriedad de los seis campos al guardar el control.
- `frontend/profesional/asistencia.html`: botón de inicio deshabilitado hasta que exista un control completo.
- `frontend/enfermeria/control.html`: entradas obligatorias en el formulario.

No se agregaron tablas ni columnas. Los controles antiguos que tengan mediciones incompletas deberán completarse desde enfermería.

Probar en una copia de la base de datos antes de usar con pacientes reales. La regla implementada corresponde a este flujo de trabajo del turnero y no debe impedir la atención médica urgente en un sistema clínico real.
