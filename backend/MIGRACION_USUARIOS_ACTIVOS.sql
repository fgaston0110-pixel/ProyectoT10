-- EJECUTAR UNA VEZ en pgAdmin 4, conectado a la base de datos hospital.
-- No elimina cuentas ni registros: agrega el estado activo a los usuarios.
-- El proyecto utiliza sequelize.sync({ alter: false }), por eso esta migración es necesaria.
ALTER TABLE "Usuarios"
ADD COLUMN IF NOT EXISTS "activo" BOOLEAN NOT NULL DEFAULT TRUE;

-- Comprobar el estado tras ejecutar la migración:
SELECT id_usuario, nombre, activo FROM "Usuarios" ORDER BY id_usuario;
