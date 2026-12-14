// SCRIPT DE INSTALACIÓN: crea una cuenta administradora inicial para el sistema completo.
// Ejecutar desde backend con: node crear_admin.js (con la base y el .env configurados).
// Ejecutar UNA VEZ en desarrollo: node crear_admin.js
// Crea una persona y cuenta administradora sin permitir el registro público de rol 1.
require("dotenv").config();
const { scryptSync, randomBytes } = require("node:crypto");
const readline = require("node:readline");
const { sequelize, Persona, Usuario, Rol } = require("./modelos");
const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
function preguntar(p) { return new Promise(r => rl.question(p, r)); }
async function main() {
    const nombre = (await preguntar("Usuario administrador: ")).trim();
    const dni = (await preguntar("DNI ficticio para la persona administradora: ")).trim();
    const clave = await preguntar("Contraseña (mínimo 8 caracteres; no compartas el archivo): ");
    rl.close();
    if (!nombre || !dni || clave.length < 8)
        throw new Error("Faltan datos o contraseña muy corta.");
    await sequelize.authenticate();
    await sequelize.sync();
    await Rol.findOrCreate({ where: { id_rol: 1 }, defaults: { tipo_rol: "Administrador general" } });
    const sal = randomBytes(16).toString("hex");
    const hash = `scrypt:${sal}:${scryptSync(clave, sal, 64).toString("hex")}`;
    await sequelize.transaction(async (transaction) => {
        const persona = await Persona.create({ nombre: "Administrador general", apellido: "Prueba", dni, edad: 30 }, { transaction });
        await Usuario.create({ id_persona: persona.id_persona, nombre, contraseña: hash, id_rol: 1 }, { transaction });
    });
    console.log("Administrador creado. Podés ingresar desde inicio_sesion.html.");
}
main().catch(e => { console.error("No se pudo crear:", e.message); process.exitCode = 1; })
    .finally(() => sequelize.close());
