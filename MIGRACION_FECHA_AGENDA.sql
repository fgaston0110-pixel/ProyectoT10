-- Ejecutar una sola vez en pgAdmin, conectado a la base hospital.
-- Conserva todos los horarios anteriores, que continúan siendo semanales (fecha NULL).
ALTER TABLE "Horarios" ADD COLUMN IF NOT EXISTS "fecha" DATE NULL;

-- Verificar las fechas programadas:
SELECT id_horario, id_profesional, dia, fecha, hora_inicio, hora_fin
FROM "Horarios" ORDER BY fecha NULLS FIRST, hora_inicio;
