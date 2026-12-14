// Crea la primera cuenta Root para gestionar los roles administrativos.
// Ejecutar desde backend con: node crear_root.js.
// No permite duplicar cuentas Root desde este script.
// Crea una persona y una cuenta Root sin permitir su registro público.
require("dotenv").config();
const { scryptSync, randomBytes } = require("node:crypto");
const readline = require("node:readline");
const { sequelize, Persona, Usuario, Rol } = require("./modelos");
const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
function preguntar(p) { return new Promise(r => rl.question(p, r)); }
async function main() {
    const nombre = (await preguntar("Usuario Root: ")).trim();
    const dni = (await preguntar("DNI ficticio para la persona Root: ")).trim();
    const clave = await preguntar("Contraseña (mínimo 8 caracteres; no compartas el archivo): ");
    rl.close();
    if (!nombre || !dni || clave.length < 8)
        throw new Error("Faltan datos o contraseña muy corta.");
    await sequelize.authenticate();
    await sequelize.sync({ alter: false });
    const raiz = await Usuario.findOne({ where: { id_rol: 4 } });
    if (raiz)
        throw new Error("Ya existe una cuenta Root. No se creó otra.");
    await Rol.findOrCreate({ where: { id_rol: 4 }, defaults: { tipo_rol: "Root" } });
    const sal = randomBytes(16).toString("hex");
    const hash = `scrypt:${sal}:${scryptSync(clave, sal, 64).toString("hex")}`;
    await sequelize.transaction(async (transaction) => {
        const persona = await Persona.create({ nombre: "Root", apellido: "Prueba", dni, edad: 30 }, { transaction });
        await Usuario.create({ id_persona: persona.id_persona, nombre, contraseña: hash, id_rol: 4 }, { transaction });
    });
    console.log("Root creado. Podés ingresar desde inicio_sesion.html.");
}
main().catch(e => { console.error("No se pudo crear:", e.message); process.exitCode = 1; })
    .finally(() => sequelize.close());
