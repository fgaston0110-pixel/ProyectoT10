// recibe peticiones HTTP, valida datos y consulta PostgreSQL mediante Sequelize.
// Importa Express para crear las rutas HTTP que utiliza el frontend.
const express = require("express");
// Permite configurar solicitudes entre Live Server (frontend) y Express (backend).
const cors = require("cors");
// Importa operadores de Sequelize para filtros y condiciones SQL.
const { Op } = require("sequelize");
// Importa las funciones para firmar y verificar tokens JWT.
const jwt = require("jsonwebtoken");
const { scryptSync, randomBytes, timingSafeEqual } = require("node:crypto");
// Carga desde .env las credenciales y claves de configuración sin escribirlas en el código.
require("dotenv").config();
if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    throw new Error("Falta JWT_SECRET (mínimo 32 caracteres) en .env");
}
const { sequelize, Rol, Persona, Usuario, Especialidad, Profesional, Horario, Paciente, Atencion, Turno, ControlEnfermeria, } = require("./modelos");
// Crea el servidor de aplicación utilizando Express.
const app = express();
const DURACION_TURNO_MINUTOS = 30;
// Los IDs existentes 1, 2 y 3 se conservan para no alterar cuentas anteriores.
const ROLES = Object.freeze({ GENERAL: 1, PACIENTE: 2, PROFESIONAL: 3, ROOT: 4, ADMINISTRATIVO: 5, ENFERMERIA: 6 });
// Activa CORS para permitir solicitudes del frontend en otro puerto.
app.use(cors());
// Traduce el JSON recibido en req.body para usar sus valores desde las rutas.
app.use(express.json());
// ================================================================
// AUTENTICACIÓN, ROLES Y PERMISOS (JWT + RBAC)
// Roles: 1 Administrador general, 2 Paciente, 3 Profesional, 4 Root, 5 Administrativo, 6 Enfermería.
// Los permisos se comprueban en el servidor, no solo ocultando opciones en la página.
// ================================================================
// Genera un hash con sal para no guardar la contraseña en texto plano.
function protegerClave(clave) {
    // Genera un valor aleatorio (sal) para almacenar contraseñas de forma más segura.
    const sal = randomBytes(16).toString("hex");
    // Deriva un hash de la contraseña con la sal; no guarda la clave legible.
    const hash = scryptSync(clave, sal, 64).toString("hex");
    return `scrypt:${sal}:${hash}`;
}
// Compara la contraseña recibida con el valor almacenado en la base.
function comprobarClave(ingresada, guardada) {
    // Comprueba el tipo de dato antes de intentar comparar contraseñas.
    if (typeof guardada !== "string")
        return false;
    // Mantiene compatibilidad con cuentas antiguas que todavía usan otro formato.
    if (!guardada.startsWith("scrypt:")) {
        // Compatibilidad temporal con usuarios del proyecto original.
        const a = Buffer.from(String(ingresada));
        const b = Buffer.from(guardada);
        return a.length === b.length && timingSafeEqual(a, b);
    }
    const partes = guardada.split(":");
    if (partes.length !== 3)
        return false;
    const esperado = Buffer.from(partes[2], "hex");
    const calculado = scryptSync(ingresada, partes[1], esperado.length);
    return esperado.length === calculado.length && timingSafeEqual(esperado, calculado);
}
// Middleware: verifica el JWT y recupera la cuenta actual desde la base de datos.
async function autenticar(req, res, next) {
    try {
        // Lee la cabecera Authorization enviada por el frontend.
        const encabezado = req.headers.authorization || "";
        // Separa la palabra Bearer del JWT recibido en la petición.
        const [tipo, token] = encabezado.split(" ");
        // Rechaza accesos que no presentan un token de sesión en el formato esperado.
        if (tipo !== "Bearer" || !token)
            return res.status(401).json({ mensaje: "Iniciá sesión para continuar." });
        let datos;
        // Comprueba la firma y el vencimiento del JWT usando JWT_SECRET.
        try {
            datos = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ["HS256"] });
        }
        catch {
            return res.status(401).json({ mensaje: "Sesión inválida o vencida. Volvé a iniciar sesión." });
        }
        // Busca la cuenta actual en PostgreSQL para no confiar solamente en el navegador.
        const usuario = await Usuario.findByPk(datos.id_usuario, { include: [Rol] });
        // Verifica que la cuenta exista y coincida con la identidad firmada en el token.
        if (!usuario || Number(usuario.id_persona) !== Number(datos.id_persona)) {
            return res.status(401).json({ mensaje: "No se encontró una sesión válida." });
        }
        // La cuenta puede ser deshabilitada después de emitir el JWT.
        // Verificar aquí evita que tokens anteriores sigan funcionando.
        // Bloquea cuentas deshabilitadas aunque conserven un token anterior.
        if (!usuario.activo)
            return res.status(403).json({ mensaje: "Esta cuenta está deshabilitada. Contactá al administrador." });
        // Deja disponible la cuenta autenticada para las rutas posteriores.
        req.usuarioAutenticado = usuario;
        // Obtiene desde la base de datos el rol con el cual se verificarán permisos.
        req.rolAutenticado = Number(usuario.id_rol); // Se comprueba en BD, no desde localStorage.
        // Permite continuar hacia el siguiente middleware o ruta si se cumplieron las condiciones.
        next();
    }
    catch (error) {
        next(error);
    }
}
// Middleware: solo deja continuar si el rol de la sesión está permitido.
function permitirRoles(...roles) {
    return (req, res, next) => {
        // Revisa si el rol actual está en la lista de roles autorizados.
        if (!roles.includes(req.rolAutenticado)) {
            return res.status(403).json({ mensaje: "Tu rol no tiene permiso para realizar esta acción." });
        }
        // Permite continuar hacia el siguiente middleware o ruta si se cumplieron las condiciones.
        next();
    };
}
// Comprueba que un paciente/profesional use su propio ID.
// Impide que una cuenta acceda a datos de otra persona manipulando un ID.
async function comprobarPropiedad(req, res, next) {
    try {
        // Identifica la ruta HTTP solicitada para aplicar controles de propiedad.
        const r = req.path;
        // Identifica si se trata de GET, POST, PATCH o DELETE.
        const metodo = req.method;
        // Aplica restricciones específicas al paciente (rol 2).
        if (req.rolAutenticado === 2) {
            // Busca el perfil que pertenece a la persona autenticada.
            const paciente = await Paciente.findOne({ where: { id_persona: req.usuarioAutenticado.id_persona } });
            if (!paciente)
                return res.status(403).json({ mensaje: "No existe tu perfil de paciente." });
            let id = null;
            if (metodo === "POST" && r === "/turnos")
                id = req.body.id_paciente;
            if (metodo === "DELETE" && /^\/turnos\/\d+$/.test(r))
                id = req.query.id_paciente;
            if (metodo === "GET" && /^\/turnos\/paciente\/\d+$/.test(r))
                id = r.split("/").pop();
            if (id !== null && Number(id) !== Number(paciente.id_paciente)) {
                return res.status(403).json({ mensaje: "Solo podés administrar tus propios turnos." });
            }
        }
        // Aplica restricciones específicas al profesional (rol 3).
        if (req.rolAutenticado === 3) {
            // Busca el perfil profesional asociado a la cuenta autenticada.
            const profesional = await Profesional.findOne({ where: { id_persona: req.usuarioAutenticado.id_persona } });
            if (!profesional)
                return res.status(403).json({ mensaje: "No existe tu perfil profesional." });
            let id = null;
            if (metodo === "POST" && ["/horario", "/horarios/generar"].includes(r))
                id = req.body.id_profesional;
            if (metodo === "PATCH" && /^\/turnos\/\d+\/estado$/.test(r))
                id = req.body.id_profesional;
            if (metodo === "DELETE" && /^\/horario\/\d+$/.test(r))
                id = req.query.id_profesional;
            if (metodo === "GET" && /^\/(turnos|horario)\/profesional\/\d+$/.test(r))
                id = r.split("/").pop();
            if (metodo === "GET" && /^\/atenciones\/paciente\/\d+$/.test(r))
                id = req.query.id_profesional;
            if (id !== null && Number(id) !== Number(profesional.id_profesional)) {
                return res.status(403).json({ mensaje: "Solo podés gestionar tus propios horarios y atenciones." });
            }
            if (metodo === "POST" && r === "/atenciones") {
                const turno = await Turno.findByPk(req.body.id_turno, { include: [Horario] });
                if (!turno || Number(turno.Horario?.id_profesional) !== Number(profesional.id_profesional)) {
                    return res.status(403).json({ mensaje: "No podés registrar la atención de otro profesional." });
                }
            }
        }
        // Permite continuar hacia el siguiente middleware o ruta si se cumplieron las condiciones.
        next();
    }
    catch (error) {
        next(error);
    }
}
// Las cuentas públicas se registran como pacientes.
// Los perfiles profesionales los crea el Administrador general desde su panel.
app.use(async (req, res, next) => {
    // Permite solicitudes preflight del navegador utilizadas por CORS.
    if (req.method === "OPTIONS")
        return next();
    // Guarda la ruta y el método para decidir qué roles pueden acceder.
    const r = req.path, m = req.method;
    if ((m === "POST" && ["/login", "/personas", "/usuarios"].includes(r)) ||
        (m === "GET" && ["/roles", "/especialidades", "/profesional"].includes(r)) ||
        (m === "GET" && /^\/profesional\/persona\/\d+$/.test(r)))
        return next();
    // Primero comprueba el JWT antes de verificar permisos y propiedad.
    await autenticar(req, res, () => {
        // Se rechazan por defecto los roles nuevos en rutas antiguas no revisadas.
        let roles = [ROLES.GENERAL, ROLES.PACIENTE, ROLES.PROFESIONAL];
        // El informe mensual es exclusivo del Administrador general.
        if (m === "GET" && r === "/admin/reportes/mensual")
            roles = [ROLES.GENERAL];
        else if (r.startsWith("/admin/"))
            roles = [ROLES.GENERAL, ROLES.ROOT];
        else if (r.startsWith("/administrativo/"))
            roles = [ROLES.ADMINISTRATIVO];
        else if (r.startsWith("/enfermeria/"))
            roles = [ROLES.ENFERMERIA, ROLES.PROFESIONAL];
        else if (m === "GET" && ["/usuarios", "/personas"].includes(r))
            roles = [ROLES.GENERAL, ROLES.ROOT];
        // La gestión de especialidades corresponde solo al Administrador general.
        // Root mantiene la administración de cuentas y roles, pero no modifica este catálogo.
        else if (m === "POST" && r === "/especialidades")
            roles = [ROLES.GENERAL];
        // Solo el Administrador general puede dar de alta perfiles profesionales.
        else if (m === "POST" && r === "/profesional")
            roles = [ROLES.GENERAL];
        else if (m === "POST" && r === "/rol")
            roles = [ROLES.GENERAL, ROLES.ROOT];
        else if (m === "POST" && ["/horario", "/horarios/generar"].includes(r))
            roles = [ROLES.ADMINISTRATIVO];
        else if (m === "DELETE" && /^\/horario\/\d+$/.test(r))
            roles = [ROLES.ADMINISTRATIVO];
        else if ((m === "POST" && r === "/atenciones") ||
            (m === "PATCH" && /^\/turnos\/\d+\/estado$/.test(r)) ||
            (m === "GET" && /^\/atenciones\/paciente\/\d+$/.test(r)))
            roles = [ROLES.PROFESIONAL];
        else if (m === "GET" && /^\/(turnos|horario)\/profesional\/\d+$/.test(r))
            roles = [ROLES.PROFESIONAL, ROLES.ADMINISTRATIVO];
        else if ((m === "POST" && r === "/turnos") ||
            (m === "DELETE" && /^\/turnos\/\d+$/.test(r)) ||
            (m === "GET" && /^\/turnos\/paciente\/\d+$/.test(r)) ||
            (m === "GET" && r === "/mis-atenciones"))
            roles = [ROLES.PACIENTE];
        else if (m === "GET" && ["/atenciones", "/pacientes"].includes(r))
            roles = [ROLES.GENERAL, ROLES.PROFESIONAL];
        else if (m === "GET" && r === "/horario")
            roles = [ROLES.PACIENTE, ROLES.PROFESIONAL, ROLES.ADMINISTRATIVO];
        else if (m === "GET" && r === "/turnos")
            roles = [ROLES.PACIENTE, ROLES.PROFESIONAL];
        // Valida el rol y después la propiedad de los datos antes de ejecutar la ruta.
        return permitirRoles(...roles)(req, res, () => comprobarPropiedad(req, res, next));
    });
});
// ==================== ADMINISTRACIÓN (SOLO ROL 1) ====================
// GET /admin/usuarios: Devuelve las cuentas al panel del administrador.
app.get("/admin/usuarios", async (req, res) => {
    try {
        // Consulta las cuentas desde PostgreSQL con Sequelize.
        const usuarios = await Usuario.findAll({
            // Excluye el campo de contraseña de la respuesta de la API.
            attributes: { exclude: ["contraseña"] },
            include: [Persona, Rol], order: [["id_usuario", "ASC"]]
        });
        res.json(usuarios);
    }
    catch (error) {
        res.status(500).json({ mensaje: "Error al consultar usuarios." });
    }
});
// PATCH /admin/usuarios/:id/rol: Actualiza el rol de un usuario con validaciones.
app.patch("/admin/usuarios/:id/rol", async (req, res) => {
    try {
        // Toma de la URL el identificador del registro a modificar.
        const id = Number(req.params.id), nuevoRol = Number(req.body.id_rol);
        // Root solo se crea con un script local y no puede asignarse desde la interfaz.
        if (![1, 2, 3, 5, 6].includes(nuevoRol))
            return res.status(400).json({ mensaje: "Rol inválido." });
        if (nuevoRol === 1 && req.rolAutenticado !== ROLES.ROOT)
            return res.status(403).json({ mensaje: "Solo Root puede asignar administradores generales." });
        // Busca un usuario por su clave primaria antes de editarlo.
        const usuario = await Usuario.findByPk(id);
        if (!usuario)
            return res.status(404).json({ mensaje: "Usuario inexistente." });
        if (Number(usuario.id_rol) === ROLES.ROOT)
            return res.status(403).json({ mensaje: "Las cuentas Root no se modifican desde este panel." });
        if (Number(usuario.id_rol) === ROLES.GENERAL && req.rolAutenticado !== ROLES.ROOT && nuevoRol !== ROLES.GENERAL)
            return res.status(403).json({ mensaje: "Solo Root modifica el rol de otro administrador general." });
        if (id === req.usuarioAutenticado.id_usuario && nuevoRol !== 1) {
            return res.status(400).json({ mensaje: "No podés quitarte tu propio rol de administrador." });
        }
        // Nunca permitir dejar al sistema sin un administrador activo.
        if (Number(usuario.id_rol) === 1 && nuevoRol !== 1) {
            const administradores = await Usuario.count({ where: { id_rol: 1, activo: true } });
            if (administradores <= 1 && usuario.activo) {
                return res.status(409).json({ mensaje: "No podés quitar el rol al último administrador activo." });
            }
        }
        // Un usuario solo puede tomar el rol paciente/profesional si tiene el perfil correspondiente.
        if (nuevoRol === 2 && !await Paciente.findOne({ where: { id_persona: usuario.id_persona } })) {
            return res.status(400).json({ mensaje: "Primero debe existir el perfil de paciente." });
        }
        if (nuevoRol === 3 && !await Profesional.findOne({ where: { id_persona: usuario.id_persona } })) {
            return res.status(400).json({ mensaje: "Primero debe existir el perfil profesional." });
        }
        // Actualiza el rol del usuario en PostgreSQL.
        await usuario.update({ id_rol: nuevoRol });
        res.json({ mensaje: "Rol actualizado correctamente.", id_usuario: id, id_rol: nuevoRol });
    }
    catch (error) {
        res.status(500).json({ mensaje: "No se pudo actualizar el rol." });
    }
});
// DELETE /admin/usuarios/:id: Elimina una cuenta de prueba y su persona.
// Por seguridad NO elimina registros con turnos, horarios ni atenciones médicas:
// la información clínica no debe desaparecer accidentalmente por borrar una cuenta.
// Esta operación requiere JWT de administrador (rol 1) mediante el middleware global.
app.delete("/admin/usuarios/:id", async (req, res) => {
    // Toma de la URL el identificador del registro a modificar.
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ mensaje: "El ID del usuario no es válido." });
    }
    if (id === Number(req.usuarioAutenticado.id_usuario)) {
        return res.status(400).json({ mensaje: "No podés eliminar tu propia cuenta de administrador." });
    }
    try {
        // Ejecutamos toda la eliminación en una transacción: o se borra todo, o nada.
        // Ejecuta cambios relacionados como una transacción: todos se guardan o se revierten.
        await sequelize.transaction(async (transaction) => {
            // Busca un usuario por su clave primaria antes de editarlo.
            const usuario = await Usuario.findByPk(id, { transaction });
            if (!usuario) {
                const error = new Error("No existe ese usuario.");
                error.codigoHTTP = 404;
                throw error;
            }
            if (Number(usuario.id_rol) === ROLES.ROOT ||
                (Number(usuario.id_rol) === ROLES.GENERAL && req.rolAutenticado !== ROLES.ROOT)) {
                const error = new Error("No se permite eliminar esa cuenta administrativa.");
                error.codigoHTTP = 403;
                throw error;
            }
            // Impide eliminar el último administrador activo.
            if (Number(usuario.id_rol) === 1 && usuario.activo) {
                const otros = await Usuario.count({ where: { id_rol: 1, activo: true }, transaction });
                if (otros <= 1) {
                    const error = new Error("No se puede eliminar el último administrador activo.");
                    error.codigoHTTP = 409;
                    throw error;
                }
            }
            const idPersona = usuario.id_persona;
            const persona = await Persona.findByPk(idPersona, { transaction });
            // Busca el perfil que pertenece a la persona autenticada.
            const paciente = await Paciente.findOne({ where: { id_persona: idPersona }, transaction });
            // Busca el perfil profesional asociado a la cuenta autenticada.
            const profesional = await Profesional.findOne({ where: { id_persona: idPersona }, transaction });
            // Si existen datos médicos o citas vinculadas, no borramos nada.
            // En ese caso conviene desactivar la cuenta en vez de destruir el historial.
            const [turnos, atencionesPaciente, horarios, atencionesProfesional] = await Promise.all([
                paciente ? Turno.count({ where: { id_paciente: paciente.id_paciente }, transaction }) : 0,
                paciente ? Atencion.count({ where: { id_paciente: paciente.id_paciente }, transaction }) : 0,
                profesional ? Horario.count({ where: { id_profesional: profesional.id_profesional }, transaction }) : 0,
                profesional ? Atencion.count({ where: { id_profesional: profesional.id_profesional }, transaction }) : 0
            ]);
            if (turnos || atencionesPaciente || horarios || atencionesProfesional) {
                const error = new Error("No se puede eliminar: esta persona tiene turnos, horarios o atenciones vinculadas. Se conservaron todos los datos.");
                error.codigoHTTP = 409;
                throw error;
            }
            // Orden importante: primero las tablas con claves foráneas y luego Persona.
            await usuario.destroy({ transaction });
            if (paciente)
                await paciente.destroy({ transaction });
            if (profesional)
                await profesional.destroy({ transaction });
            if (persona)
                await persona.destroy({ transaction });
        });
        res.json({ mensaje: "Usuario, perfiles y persona eliminados correctamente." });
    }
    catch (error) {
        console.error("Error al eliminar el usuario:", error);
        res.status(error.codigoHTTP || 500).json({
            mensaje: error.codigoHTTP ? error.message : "No se pudo eliminar el usuario. No se modificaron los registros."
        });
    }
});
// ================================================================
// GESTIÓN DE USUARIOS DEL ADMINISTRADOR (CRUD)
// Estas rutas empiezan con /admin/: el middleware global exige rol 1.
// No se devuelve nunca la contraseña ni su hash al frontend.
// ================================================================
// Validadores reutilizables para evitar valores vacíos e IDs incorrectos.
const texto = (valor) => typeof valor === "string" ? valor.trim() : "";
const numeroId = (valor) => Number.isInteger(Number(valor)) && Number(valor) > 0;
function errorAdmin(res, error, mensaje) {
    if (error.name === "SequelizeUniqueConstraintError") {
        return res.status(409).json({ mensaje: "Ya existe un usuario, DNI o matrícula con ese valor." });
    }
    if (error.name === "SequelizeValidationError" || error.name === "SequelizeForeignKeyConstraintError") {
        return res.status(400).json({ mensaje: "Revisá los datos ingresados y sus relaciones." });
    }
    console.error(mensaje, error);
    return res.status(500).json({ mensaje });
}
// POST /admin/usuarios: crea Persona + Usuario + perfil en una sola transacción.
// Root puede crear administradores generales; las cuentas Root se crean por separado.
app.post("/admin/usuarios", async (req, res) => {
    const d = req.body || {};
    const rol = Number(d.id_rol);
    const edad = Number(d.edad);
    const usuario = texto(d.usuario);
    const clave = d.contraseña;
    // Los profesionales los registra el Administrador general, no el registro público ni Root.
    if (rol === ROLES.PROFESIONAL && req.rolAutenticado !== ROLES.GENERAL) {
        return res.status(403).json({ mensaje: "Solo el Administrador general puede registrar profesionales." });
    }
    if (![1, 2, 3, 5, 6].includes(rol) || (rol === 1 && req.rolAutenticado !== ROLES.ROOT)) {
        return res.status(403).json({ mensaje: "No tenés permiso para crear una cuenta con ese rol." });
    }
    if (!texto(d.nombre) || !texto(d.apellido) || !texto(d.dni) || !usuario ||
        usuario.length > 30 || texto(d.dni).length > 20 ||
        !Number.isInteger(edad) || edad < 0 || edad > 120 ||
        typeof clave !== "string" || clave.length < 8) {
        return res.status(400).json({ mensaje: "Completá nombre, apellido, DNI, edad válida, usuario y contraseña de 8 caracteres o más." });
    }
    if (rol === 3 && (!texto(d.matricula) || !numeroId(d.id_especialidad))) {
        return res.status(400).json({ mensaje: "El profesional necesita matrícula y especialidad." });
    }
    try {
        const nuevo = await sequelize.transaction(async (transaction) => {
            if (rol === 3 && !await Especialidad.findByPk(Number(d.id_especialidad), { transaction })) {
                const error = new Error("La especialidad seleccionada no existe.");
                error.codigoHTTP = 400;
                throw error;
            }
            const persona = await Persona.create({
                nombre: texto(d.nombre), apellido: texto(d.apellido), dni: texto(d.dni), edad,
                telefono: texto(d.telefono) || null,
                email: texto(d.email) || null,
                direccion: texto(d.direccion) || null,
                nacionalidad: texto(d.nacionalidad) || null,
                sexo: texto(d.sexo) || null
            }, { transaction });
            const cuenta = await Usuario.create({
                id_persona: persona.id_persona, nombre: usuario,
                contraseña: protegerClave(clave), id_rol: rol, activo: true
            }, { transaction });
            if (rol === 2) {
                await Paciente.create({ id_persona: persona.id_persona,
                    historial: "Sin antecedentes relevantes", obra_social: "Sin obra social",
                    condicion: "Estable", numero_turno: null }, { transaction });
            }
            else if (rol === 3) {
                await Profesional.create({ id_persona: persona.id_persona,
                    matricula: texto(d.matricula), id_especialidad: Number(d.id_especialidad)
                }, { transaction });
            }
            // Administrativo, Enfermería y Administrador general no usan perfil clínico.
            return cuenta.id_usuario;
        });
        res.status(201).json({ mensaje: "Usuario registrado correctamente.", id_usuario: nuevo });
    }
    catch (error) {
        if (error.codigoHTTP)
            return res.status(error.codigoHTTP).json({ mensaje: error.message });
        errorAdmin(res, error, "No se pudo registrar el usuario.");
    }
});
// PATCH /admin/usuarios/:id: modifica información básica, no cambia roles ni claves.
app.patch("/admin/usuarios/:id", async (req, res) => {
    // Toma de la URL el identificador del registro a modificar.
    const id = Number(req.params.id), d = req.body || {};
    const objetivo = await Usuario.findByPk(id);
    if (!objetivo)
        return res.status(404).json({ mensaje: "Usuario inexistente." });
    if (Number(objetivo.id_rol) === ROLES.ROOT ||
        (Number(objetivo.id_rol) === ROLES.GENERAL && req.rolAutenticado !== ROLES.ROOT)) {
        return res.status(403).json({ mensaje: "No tenés permiso para editar esta cuenta administrativa." });
    }
    if (!numeroId(id))
        return res.status(400).json({ mensaje: "ID inválido." });
    const edad = Number(d.edad);
    if (!texto(d.nombre) || !texto(d.apellido) || !texto(d.dni) || !texto(d.usuario) ||
        texto(d.usuario).length > 30 || texto(d.dni).length > 20 ||
        !Number.isInteger(edad) || edad < 0 || edad > 120) {
        return res.status(400).json({ mensaje: "Completá los campos obligatorios con valores válidos." });
    }
    try {
        await sequelize.transaction(async (transaction) => {
            const cuenta = await Usuario.findByPk(id, { transaction });
            if (!cuenta) {
                const e = new Error("Usuario inexistente.");
                e.codigoHTTP = 404;
                throw e;
            }
            const persona = await Persona.findByPk(cuenta.id_persona, { transaction });
            if (!persona) {
                const e = new Error("Persona no encontrada.");
                e.codigoHTTP = 404;
                throw e;
            }
            await persona.update({
                nombre: texto(d.nombre), apellido: texto(d.apellido), dni: texto(d.dni), edad,
                telefono: texto(d.telefono) || null,
                email: texto(d.email) || null,
                direccion: texto(d.direccion) || null
            }, { transaction });
            await cuenta.update({ nombre: texto(d.usuario) }, { transaction });
        });
        res.json({ mensaje: "Datos actualizados correctamente." });
    }
    catch (error) {
        if (error.codigoHTTP)
            return res.status(error.codigoHTTP).json({ mensaje: error.message });
        errorAdmin(res, error, "No se pudieron actualizar los datos.");
    }
});
// PATCH /admin/usuarios/:id/estado: suspende o reactiva la cuenta sin borrar datos.
app.patch("/admin/usuarios/:id/estado", async (req, res) => {
    // Toma de la URL el identificador del registro a modificar.
    const id = Number(req.params.id);
    if (!numeroId(id) || typeof req.body?.activo !== "boolean") {
        return res.status(400).json({ mensaje: "Enviá un ID correcto y el valor activo (true/false)." });
    }
    if (id === Number(req.usuarioAutenticado.id_usuario) && !req.body.activo) {
        return res.status(400).json({ mensaje: "No podés deshabilitar tu propia cuenta." });
    }
    try {
        await sequelize.transaction(async (transaction) => {
            const cuenta = await Usuario.findByPk(id, { transaction });
            if (!cuenta) {
                const e = new Error("Usuario inexistente.");
                e.codigoHTTP = 404;
                throw e;
            }
            if (Number(cuenta.id_rol) === ROLES.ROOT || (Number(cuenta.id_rol) === ROLES.GENERAL && req.rolAutenticado !== ROLES.ROOT)) {
                const e = new Error("No tenés permiso para modificar el estado de esa cuenta.");
                e.codigoHTTP = 403;
                throw e;
            }
            if (Number(cuenta.id_rol) === 1 && cuenta.activo && !req.body.activo) {
                const activos = await Usuario.count({ where: { id_rol: 1, activo: true }, transaction });
                if (activos <= 1) {
                    const e = new Error("No se puede deshabilitar al último administrador.");
                    e.codigoHTTP = 409;
                    throw e;
                }
            }
            await cuenta.update({ activo: req.body.activo }, { transaction });
        });
        res.json({ mensaje: req.body.activo ? "Cuenta habilitada." : "Cuenta deshabilitada." });
    }
    catch (error) {
        if (error.codigoHTTP)
            return res.status(error.codigoHTTP).json({ mensaje: error.message });
        errorAdmin(res, error, "No se pudo modificar el estado de la cuenta.");
    }
});
// Informe mensual: resumen sin diagnósticos ni datos identificatorios de pacientes.
// Consulta turnos por fecha de turno y atenciones por fecha de atención.
// La verificación del rol se realiza antes de llegar a esta ruta.
app.get("/admin/reportes/mensual", async (req, res) => {
    try {
        const periodo = String(req.query.mes || "");
        if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(periodo)) {
            return res.status(400).json({ mensaje: "Indicá un mes válido con el formato AAAA-MM." });
        }

        const [ano, mes] = periodo.split("-").map(Number);
        if (ano < 2000 || ano > 2100) {
            return res.status(400).json({ mensaje: "El año debe estar entre 2000 y 2100." });
        }

        // Las fechas del centro se interpretan en horario de Argentina (UTC-03).
        // El extremo final es exclusivo, por lo que no se mezcla el mes siguiente.
        const desde = new Date(Date.UTC(ano, mes - 1, 1, 3));
        const hasta = new Date(Date.UTC(ano, mes, 1, 3));
        const filtroTurnos = { fecha_turno: { [Op.gte]: desde, [Op.lt]: hasta } };
        const filtroAtenciones = { fecha_atencion: { [Op.gte]: desde, [Op.lt]: hasta } };

        // Seleccionamos únicamente los campos necesarios para el reporte.
        const [turnos, atenciones] = await Promise.all([
            Turno.findAll({
                attributes: ["id_turno", "estado"],
                where: filtroTurnos
            }),
            Atencion.findAll({
                attributes: ["id_profesional", "id_paciente"],
                where: filtroAtenciones,
                include: [{
                    model: Profesional,
                    attributes: ["id_profesional"],
                    include: [{ model: Persona, attributes: ["nombre", "apellido"] }]
                }]
            })
        ]);

        const estados = {
            reservado: 0,
            en_espera: 0,
            en_consulta: 0,
            atendido: 0,
            no_asistio: 0
        };
        for (const turno of turnos) {
            const estado = String(turno.estado || "");
            if (Object.prototype.hasOwnProperty.call(estados, estado)) {
                estados[estado] += 1;
            }
        }

        // Verificamos los turnos marcados como atendidos en este mes.
        // La comparación se hace por id_turno, no por fecha_atencion, porque una
        // consulta podría haberse registrado después del día del turno.
        const idsAtendidos = turnos
            .filter(turno => turno.estado === "atendido")
            .map(turno => turno.id_turno);
        const atencionesDeEsosTurnos = idsAtendidos.length
            ? await Atencion.findAll({
                attributes: ["id_turno"],
                where: { id_turno: { [Op.in]: idsAtendidos } }
            })
            : [];
        const idsConAtencion = new Set(
            atencionesDeEsosTurnos.map(atencion => Number(atencion.id_turno))
        );
        const atendidosConAtencion = idsAtendidos.filter(id => idsConAtencion.has(Number(id))).length;
        const atendidosSinAtencion = idsAtendidos.length - atendidosConAtencion;

        // Agrupamos las atenciones por profesional, sin enviar datos clínicos.
        const porProfesional = new Map();
        for (const atencion of atenciones) {
            const id = Number(atencion.id_profesional);
            const persona = atencion.Profesional?.Persona;
            const nombre = persona
                ? `${persona.nombre} ${persona.apellido}`.trim()
                : `Profesional #${id}`;
            const actual = porProfesional.get(id) || { id_profesional: id, profesional: nombre, total: 0 };
            actual.total += 1;
            porProfesional.set(id, actual);
        }

        // Una misma persona puede tener más de una atención en el mismo mes.
        const pacientesUnicos = new Set(atenciones.map(a => a.id_paciente).filter(id => id != null));
        res.json({
            periodo,
            fecha_generacion: new Date().toISOString(),
            turnos: {
                total: turnos.length,
                estados,
                atendidos_con_atencion: atendidosConAtencion,
                atendidos_sin_atencion: atendidosSinAtencion
            },
            atenciones: { total: atenciones.length, pacientes_unicos: pacientesUnicos.size },
            profesionales: [...porProfesional.values()].sort((a, b) => b.total - a.total || a.profesional.localeCompare(b.profesional, "es")),
            nota: "El conteo de turnos corresponde a la fecha programada. Las atenciones se cuentan por la fecha de consulta. Las cancelaciones eliminadas no pueden contarse con la estructura actual."
        });
    } catch (error) {
        console.error("Error al preparar el reporte mensual:", error);
        res.status(500).json({ mensaje: "No fue posible generar el reporte mensual." });
    }
});

// GET /admin/resumen: muestra las cuentas por rol y el estado de los usuarios.
// La autenticación permite acceder solamente a Root y Administrador general.
app.get("/admin/resumen", async (req, res) => {
    try {
        // Cuenta cada tipo de usuario de acuerdo con su rol actual en PostgreSQL.
        const [
            usuarios, activos, deshabilitados,
            root, administradoresGenerales, administrativos,
            enfermeria, profesionales, pacientes,
            turnos, atenciones
        ] = await Promise.all([
            Usuario.count(),
            Usuario.count({ where: { activo: true } }),
            Usuario.count({ where: { activo: false } }),
            Usuario.count({ where: { id_rol: ROLES.ROOT } }),
            Usuario.count({ where: { id_rol: ROLES.GENERAL } }),
            Usuario.count({ where: { id_rol: ROLES.ADMINISTRATIVO } }),
            Usuario.count({ where: { id_rol: ROLES.ENFERMERIA } }),
            Usuario.count({ where: { id_rol: ROLES.PROFESIONAL } }),
            Usuario.count({ where: { id_rol: ROLES.PACIENTE } }),
            Turno.count(),
            Atencion.count()
        ]);

        // Los conteos por rol representan cuentas, no perfiles de otras tablas.
        // Así, la suma de los seis roles debe coincidir con el total de usuarios.
        res.json({
            usuarios,
            activos,
            deshabilitados,
            roles: {
                root,
                administradoresGenerales,
                administrativos,
                enfermeria,
                profesionales,
                pacientes
            },
            turnos,
            atenciones
        });
    } catch (error) {
        console.error("Error al consultar las estadísticas:", error);
        res.status(500).json({ mensaje: "No se pudo obtener el resumen." });
    }
});
// ==================== ROLES ====================
// POST /rol: Permite registrar un rol.
app.post("/rol", (req, res) => {
    // Los roles son fijos y se crean al iniciar el servidor.
    res.status(405).json({ mensaje: "Los roles se configuran en el servidor." });
});
// GET /roles: Lista los roles de la base de datos.
app.get("/roles", async (req, res) => {
    try {
        const roles = await Rol.findAll();
        res.json(roles);
    }
    catch (error) {
        res.status(500).json({
            mensaje: error.message
        });
    }
});
// ==================== PERSONAS ====================
// POST /personas: Permite registrar o consultar los datos personales.
app.post("/personas", async (req, res) => {
    try {
        // Crea una persona en la tabla correspondiente mediante el ORM.
        const persona = await Persona.create(req.body);
        res.status(201).json(persona);
    }
    catch (error) {
        res.status(500).json({
            mensaje: error.message
        });
    }
});
// GET /personas: Permite registrar o consultar los datos personales.
app.get("/personas", async (req, res) => {
    try {
        const personas = await Persona.findAll();
        res.json(personas);
    }
    catch (error) {
        res.status(500).json({
            mensaje: error.message
        });
    }
});
// ==================== USUARIOS ====================
// POST /usuarios: Permite crear cuentas o consultar usuarios.
app.post("/usuarios", async (req, res) => {
    try {
        // Creamos el usuario
        const { id_persona, nombre, contraseña, id_rol } = req.body;
        if (Number(id_rol) !== ROLES.PACIENTE) {
            return res.status(403).json({ mensaje: "El registro público solo permite crear cuentas de pacientes." });
        }
        if (!nombre || typeof contraseña !== "string" || contraseña.length < 8) {
            return res.status(400).json({ mensaje: "Usuario y contraseña de al menos 8 caracteres son obligatorios." });
        }
        // Registra una cuenta asociada a la persona y su rol.
        const usuario = await Usuario.create({
            id_persona, nombre, contraseña: protegerClave(contraseña), id_rol: Number(id_rol)
        });
        // Si el rol es Paciente (id_rol = 2),
        // creamos automáticamente el paciente
        if (usuario.id_rol === 2) {
            await Paciente.create({
                id_persona: usuario.id_persona,
                historial: "Sin antecedentes relevantes",
                obra_social: "Sin obra social",
                condicion: "Estable",
                numero_turno: null
            });
        }
        res.status(201).json({ id_usuario: usuario.id_usuario, id_persona: usuario.id_persona, nombre: usuario.nombre, id_rol: usuario.id_rol });
    }
    catch (error) {
        res.status(500).json({
            mensaje: error.message
        });
    }
});
// GET /usuarios: Permite crear cuentas o consultar usuarios.
app.get("/usuarios", async (req, res) => {
    try {
        // Consulta las cuentas desde PostgreSQL con Sequelize.
        const usuarios = await Usuario.findAll({
            include: [Persona, Rol], attributes: { exclude: ["contraseña"] }
        });
        res.json(usuarios);
    }
    catch (error) {
        res.status(500).json({
            mensaje: error.message
        });
    }
});
// GET /profesional/persona/:id_persona: Busca el perfil profesional asociado a una persona.
app.get("/profesional/persona/:id_persona", async (req, res) => {
    try {
        const profesional = await Profesional.findOne({
            where: {
                id_persona: req.params.id_persona
            }
        });
        if (!profesional) {
            return res.status(404).json({
                mensaje: "Profesional no encontrado"
            });
        }
        res.json(profesional);
    }
    catch (error) {
        res.status(500).json({
            mensaje: error.message
        });
    }
});
// POST /especialidades: Registra una especialidad (solo Administrador general).
app.post("/especialidades", async (req, res) => {
    try {
        const especialidad = await Especialidad.create(req.body);
        res.status(201).json(especialidad);
    }
    catch (error) {
        res.status(500).json({
            mensaje: error.message
        });
    }
});
// GET /especialidades: Permite consultar o registrar especialidades.
app.get("/especialidades", async (req, res) => {
    try {
        const especialidades = await Especialidad.findAll();
        res.json(especialidades);
    }
    catch (error) {
        res.status(500).json({
            mensaje: error.message
        });
    }
});
// POST /profesional: Permite registrar o consultar profesionales.
app.post("/profesional", async (req, res) => {
    try {
        const profesional = await Profesional.create(req.body);
        res.status(201).json(profesional);
    }
    catch (error) {
        res.status(500).json({
            mensaje: error.message
        });
    }
});
// GET /profesional: Permite registrar o consultar profesionales.
app.get("/profesional", async (req, res) => {
    try {
        const profesionales = await Profesional.findAll({
            include: [Especialidad, Persona]
        });
        res.json(profesionales);
    }
    catch (error) {
        res.status(500).json({
            mensaje: error.message
        });
    }
});
// POST /horario: Gestiona los bloques horarios de los profesionales.
app.post("/horario", async (req, res) => {
    try {
        const idProfesional = Number(req.body.id_profesional);
        const { dia, hora_inicio, hora_fin } = req.body;
        const diasValidos = [
            "Lunes",
            "Martes",
            "Miércoles",
            "Jueves",
            "Viernes",
            "Sábado",
            "Domingo"
        ];
        const formatoHoraValido = (hora) => typeof hora === "string" &&
            /^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/.test(hora);
        if (!Number.isInteger(idProfesional) ||
            idProfesional <= 0 ||
            !diasValidos.includes(dia) ||
            !formatoHoraValido(hora_inicio) ||
            !formatoHoraValido(hora_fin)) {
            return res.status(400).json({
                mensaje: "Profesional, día y rango horario válidos son obligatorios"
            });
        }
        const minutosDesdeMedianoche = (hora) => {
            const [horas, minutos] = hora.split(":").map(Number);
            return horas * 60 + minutos;
        };
        const inicioNuevo = minutosDesdeMedianoche(hora_inicio);
        const finNuevo = minutosDesdeMedianoche(hora_fin);
        if (inicioNuevo >= finNuevo) {
            return res.status(400).json({
                mensaje: "La hora de fin debe ser posterior a la hora de inicio"
            });
        }
        const profesional = await Profesional.findByPk(idProfesional);
        if (!profesional) {
            return res.status(404).json({
                mensaje: "El profesional no existe"
            });
        }
        const horariosDelDia = await Horario.findAll({
            where: {
                id_profesional: idProfesional,
                dia,
                disponible: true
            }
        });
        const haySuperposicion = horariosDelDia.some((horario) => {
            const inicioExistente = minutosDesdeMedianoche(horario.hora_inicio);
            const finExistente = minutosDesdeMedianoche(horario.hora_fin);
            return inicioNuevo < finExistente && finNuevo > inicioExistente;
        });
        if (haySuperposicion) {
            return res.status(409).json({
                mensaje: "Ese horario se superpone con otro horario del mismo día"
            });
        }
        const horario = await Horario.create({
            id_profesional: idProfesional,
            dia,
            hora_inicio,
            hora_fin,
            disponible: true
        });
        res.status(201).json(horario);
    }
    catch (error) {
        res.status(500).json({
            mensaje: error.message
        });
    }
});
// Genera bloques individuales de 30 minutos dentro de una jornada.
// No borra horarios anteriores ni turnos reservados.
// POST /horarios/generar: Genera varios horarios según jornada y cantidad solicitada.
app.post("/horarios/generar", async (req, res) => {
    const idProfesional = Number(req.body.id_profesional);
    const { hora_inicio, hora_fin, fecha } = req.body;
    const cantidad = Number(req.body.cantidad_turnos);
    // Se utiliza una fecha concreta; no se generan turnos recurrentes cada semana.
    const patronFecha = /^\d{4}-\d{2}-\d{2}$/;
    const fechaElegida = typeof fecha === "string" && patronFecha.test(fecha)
        ? new Date(`${fecha}T12:00:00`)
        : null;
    const fechaValida = fechaElegida && !Number.isNaN(fechaElegida.getTime()) &&
        `${fechaElegida.getFullYear()}-${String(fechaElegida.getMonth() + 1).padStart(2, "0")}-${String(fechaElegida.getDate()).padStart(2, "0")}` === fecha;
    const manana = new Date();
    manana.setHours(0, 0, 0, 0);
    manana.setDate(manana.getDate() + 1);
    const dia = fechaValida ? ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"][fechaElegida.getDay()] : "";
    const dias = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];
    const formatoHora = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
    const aMinutos = (hora) => {
        const [h, m] = hora.split(":").map(Number);
        return h * 60 + m;
    };
    const aHora = (m) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
    const PASO = 5;
    if (!Number.isInteger(idProfesional) || idProfesional <= 0 ||
        !fechaValida || fechaElegida < manana || !dias.includes(dia) ||
        typeof hora_inicio !== "string" || !formatoHora.test(hora_inicio) ||
        typeof hora_fin !== "string" || !formatoHora.test(hora_fin) ||
        !Number.isInteger(cantidad) || cantidad < 1 || cantidad > 288) {
        return res.status(400).json({ mensaje: "Ingresá un profesional, día, horario y cantidad válidos." });
    }
    const inicio = aMinutos(hora_inicio);
    const fin = aMinutos(hora_fin);
    const minutosJornada = fin - inicio;
    if (minutosJornada < PASO || inicio % PASO !== 0 || fin % PASO !== 0) {
        return res.status(400).json({ mensaje: "La jornada debe ser posterior al inicio y usar múltiplos de 5 minutos." });
    }
    const totalBloques = minutosJornada / PASO;
    if (cantidad > totalBloques) {
        return res.status(400).json({
            mensaje: `En esa jornada entran como máximo ${totalBloques} turnos de ${PASO} minutos.`
        });
    }
    // Duración estimada por consulta: se redondea hacia abajo a múltiplos de 5.
    // Los minutos restantes se reparten como pausas entre los turnos.
    const bloquesPorConsulta = Math.floor(totalBloques / cantidad);
    const duracionMinutos = bloquesPorConsulta * PASO;
    const bloquesLibres = totalBloques - bloquesPorConsulta * cantidad;
    const nuevos = Array.from({ length: cantidad }, (_, i) => {
        const pausaAcumulada = cantidad === 1 ? 0 :
            Math.round(i * bloquesLibres / (cantidad - 1));
        const desde = inicio + (i * bloquesPorConsulta + pausaAcumulada) * PASO;
        return {
            id_profesional: idProfesional,
            dia,
            fecha,
            hora_inicio: aHora(desde),
            hora_fin: aHora(desde + duracionMinutos),
            disponible: true
        };
    });
    try {
        const creados = await sequelize.transaction(async (transaction) => {
            await sequelize.query("SELECT pg_advisory_xact_lock(CAST(:idProfesional AS BIGINT))", { replacements: { idProfesional }, transaction });
            const profesional = await Profesional.findByPk(idProfesional, { transaction });
            if (!profesional) {
                const error = new Error("El profesional no existe.");
                error.status = 404;
                throw error;
            }
            const existentes = await Horario.findAll({
                // Los horarios antiguos (sin fecha) también se consideran para evitar cruces.
                where: {
                    id_profesional: idProfesional,
                    dia,
                    disponible: true,
                    [Op.or]: [{ fecha }, { fecha: null }]
                },
                transaction
            });
            const hayCruce = nuevos.some(nuevo => existentes.some(existente => aMinutos(nuevo.hora_inicio) < aMinutos(existente.hora_fin) &&
                aMinutos(nuevo.hora_fin) > aMinutos(existente.hora_inicio)));
            if (hayCruce) {
                const error = new Error("Ya hay horarios activos que se superponen ese día. No se guardó ninguno.");
                error.status = 409;
                throw error;
            }
            return Horario.bulkCreate(nuevos, { transaction });
        });
        res.status(201).json({
            mensaje: `${creados.length} turnos generados de aproximadamente ${duracionMinutos} minutos cada uno.`,
            duracion_minutos: duracionMinutos,
            horarios: creados
        });
    }
    catch (error) {
        console.error("Error al generar horarios:", error);
        res.status(error.status || 500).json({
            mensaje: error.status ? error.message : "No se pudieron generar los horarios."
        });
    }
});
// GET /horario: Gestiona los bloques horarios de los profesionales.
app.get("/horario", async (req, res) => {
    try {
        const horarios = await Horario.findAll({
            include: [Profesional]
        });
        res.json(horarios);
    }
    catch (error) {
        res.status(500).json({
            mensaje: error.message
        });
    }
});
// GET /horario/profesional/:id_profesional: Devuelve los horarios de un profesional específico.
app.get("/horario/profesional/:id_profesional", async (req, res) => {
    try {
        const idProfesional = Number(req.params.id_profesional);
        if (!Number.isInteger(idProfesional) || idProfesional <= 0) {
            return res.status(400).json({
                mensaje: "El identificador del profesional no es válido"
            });
        }
        const horarios = await Horario.findAll({
            where: {
                id_profesional: idProfesional,
                disponible: true
            },
            order: [
                ["dia", "ASC"],
                ["hora_inicio", "ASC"]
            ]
        });
        res.json(horarios);
    }
    catch (error) {
        res.status(500).json({
            mensaje: error.message
        });
    }
});
// Retira un horario de la agenda sin perder el registro histórico.
// Si ya hay turnos vinculados, se impide retirarlo para no afectar reservas.
// ==========================================
// QUITAR HORARIO DEL PROFESIONAL
// ==========================================
// DELETE /horario/:id: Consulta o elimina un horario identificado por su ID.
app.delete("/horario/:id", async (req, res) => {
    const idHorario = Number(req.params.id);
    const idProfesional = Number(req.query.id_profesional);
    if (!Number.isInteger(idHorario) ||
        idHorario <= 0 ||
        !Number.isInteger(idProfesional) ||
        idProfesional <= 0) {
        return res.status(400).json({
            mensaje: "Horario y profesional válidos son obligatorios."
        });
    }
    try {
        // Ejecuta cambios relacionados como una transacción: todos se guardan o se revierten.
        await sequelize.transaction(async (transaction) => {
            // Bloquear modificaciones simultáneas
            await sequelize.query("SELECT pg_advisory_xact_lock(CAST(:idProfesional AS BIGINT))", {
                replacements: { idProfesional },
                transaction
            });
            // Buscar el horario
            const horario = await Horario.findByPk(idHorario, {
                transaction,
                lock: transaction.LOCK.UPDATE
            });
            if (!horario ||
                Number(horario.id_profesional) !== idProfesional ||
                !horario.disponible) {
                const error = new Error("No se encontró ese horario activo.");
                error.status = 404;
                throw error;
            }
            // Buscar reservas que todavía NO están finalizadas
            const reservasPendientes = await Turno.count({
                where: {
                    id_horario: idHorario,
                    estado: {
                        [Op.notIn]: [
                            "atendido",
                            "no_asistio"
                        ]
                    }
                },
                transaction
            });
            // Si existen reservas pendientes, no permitir quitarlo
            if (reservasPendientes > 0) {
                const error = new Error(`Este horario tiene ${reservasPendientes} ` +
                    `turno(s) pendiente(s). ` +
                    "Primero debés resolver esas reservas.");
                error.status = 409;
                throw error;
            }
            // Desactivar el horario
            // Sin borrar el historial médico
            await horario.update({
                disponible: false
            }, {
                transaction
            });
        });
        res.json({
            mensaje: "Horario quitado correctamente. " +
                "Las atenciones anteriores se conservaron."
        });
    }
    catch (error) {
        console.error("Error al quitar horario:", error);
        res.status(error.status || 500).json({
            mensaje: error.status
                ? error.message
                : "No se pudo quitar el horario."
        });
    }
});
// GET /horario/:id: Consulta o elimina un horario identificado por su ID.
app.get("/horario/:id", async (req, res) => {
    try {
        const horario = await Horario.findByPk(req.params.id);
        if (!horario) {
            return res.status(404).json({
                mensaje: "Horario no encontrado"
            });
        }
        res.json(horario);
    }
    catch (error) {
        res.status(500).json({
            mensaje: error.message
        });
    }
});
// POST /pacientes: Permite registrar o consultar pacientes.
app.post("/pacientes", async (req, res) => {
    try {
        const paciente = await Paciente.create(req.body);
        res.status(201).json(paciente);
    }
    catch (error) {
        res.status(500).json({
            mensaje: error.message
        });
    }
});
// GET /pacientes: Permite registrar o consultar pacientes.
app.get("/pacientes", async (req, res) => {
    try {
        const pacientes = await Paciente.findAll({
            include: [Persona]
        });
        res.json(pacientes);
    }
    catch (error) {
        res.status(500).json({
            mensaje: error.message
        });
    }
});
// GET /pacientes/:id_persona: Localiza un paciente a partir de su persona.
app.get("/pacientes/:id_persona", async (req, res) => {
    try {
        // Busca el perfil que pertenece a la persona autenticada.
        const paciente = await Paciente.findOne({
            where: {
                id_persona: req.params.id_persona
            },
            include: [Persona]
        });
        if (!paciente) {
            return res.status(404).json({
                mensaje: "Paciente no encontrado"
            });
        }
        res.json(paciente);
    }
    catch (error) {
        res.status(500).json({
            mensaje: error.message
        });
    }
});
// Un turno puede pasar a consulta solo si enfermería registró sus mediciones.
// La comprobación se realiza en el servidor para que no pueda omitirse desde el navegador.
async function tieneControlEnfermeriaCompleto(idTurno) {
    const control = await ControlEnfermeria.findOne({ where: { id_turno: idTurno } });
    if (!control) return false;

    const campos = [
        "peso", "altura", "temperatura", "presion_sistolica",
        "presion_diastolica", "frecuencia_cardiaca"
    ];
    return campos.every(campo => control[campo] !== null &&
        control[campo] !== undefined && Number.isFinite(Number(control[campo])));
}

// ==========================================
// REGISTRAR ATENCIÓN MÉDICA
// ==========================================
// POST /atenciones: Permite registrar o listar atenciones médicas.
app.post("/atenciones", async (req, res) => {
    try {
        const { id_turno, motivo_consulta, diagnostico, observacion, indicaciones } = req.body;
        const idTurno = Number(id_turno);
        // Validar identificador
        if (!Number.isInteger(idTurno) || idTurno <= 0) {
            return res.status(400).json({
                mensaje: "El turno no es válido"
            });
        }
        // Buscar turno con su horario
        const turno = await Turno.findByPk(idTurno, {
            include: [Horario]
        });
        if (!turno || !turno.Horario) {
            return res.status(404).json({
                mensaje: "Turno no encontrado"
            });
        }
        // Solo registrar consultas iniciadas o finalizadas
        if (turno.estado !== "en_consulta" &&
            turno.estado !== "atendido") {
            return res.status(400).json({
                mensaje: "Primero debe iniciarse la consulta"
            });
        }
        // No se puede guardar una atención sin haber registrado primero el control previo.
        if (!await tieneControlEnfermeriaCompleto(idTurno)) {
            return res.status(409).json({
                mensaje: "Enfermería debe registrar el control completo antes de la atención médica."
            });
        }
        // Evitar atenciones duplicadas
        const existente = await Atencion.findOne({
            where: {
                id_turno: idTurno
            }
        });
        if (existente) {
            return res.status(409).json({
                mensaje: "Este turno ya tiene una atención registrada"
            });
        }
        // Validar campos obligatorios
        if (typeof motivo_consulta !== "string" ||
            !motivo_consulta.trim() ||
            typeof diagnostico !== "string" ||
            !diagnostico.trim()) {
            return res.status(400).json({
                mensaje: "Completá el motivo de consulta y el diagnóstico"
            });
        }
        // Crear atención médica
        const atencion = await Atencion.create({
            id_turno: idTurno,
            id_paciente: turno.id_paciente,
            id_profesional: turno.Horario.id_profesional,
            motivo_consulta: motivo_consulta.trim(),
            diagnostico: diagnostico.trim(),
            observacion: typeof observacion === "string"
                ? observacion.trim()
                : "",
            indicaciones: typeof indicaciones === "string"
                ? indicaciones.trim()
                : "",
            fecha_atencion: new Date()
        });
        res.status(201).json({
            mensaje: "Atención médica registrada correctamente",
            atencion: atencion
        });
    }
    catch (error) {
        console.error("Error al registrar atención:", error);
        if (error.name === "SequelizeUniqueConstraintError") {
            return res.status(409).json({
                mensaje: "Este turno ya tiene una atención registrada"
            });
        }
        res.status(500).json({
            mensaje: "No se pudo registrar la atención médica"
        });
    }
});
// ==========================================
// HISTORIAL DE ATENCIONES DE UN PACIENTE
// ==========================================
// GET /atenciones/paciente/:id_paciente: Consulta las atenciones vinculadas a un paciente.
app.get("/atenciones/paciente/:id_paciente", async (req, res) => {
    try {
        const idPaciente = Number(req.params.id_paciente);
        const idProfesional = Number(req.query.id_profesional);
        // Validar identificadores
        if (!Number.isInteger(idPaciente) ||
            idPaciente <= 0 ||
            !Number.isInteger(idProfesional) ||
            idProfesional <= 0) {
            return res.status(400).json({
                mensaje: "Identificadores no válidos"
            });
        }
        // Buscar atenciones del paciente con este profesional
        const atenciones = await Atencion.findAll({
            where: {
                id_paciente: idPaciente,
                id_profesional: idProfesional
            },
            order: [
                ["fecha_atencion", "DESC"]
            ]
        });
        res.json(atenciones);
    }
    catch (error) {
        console.error("Error al consultar historial:", error);
        res.status(500).json({
            mensaje: "No se pudo consultar el historial médico"
        });
    }
});
// GET /atenciones: Permite registrar o listar atenciones médicas.
app.get("/atenciones", async (req, res) => {
    try {
        const atenciones = await Atencion.findAll({
            include: [Paciente, Profesional]
        });
        res.json(atenciones);
    }
    catch (error) {
        res.status(500).json({
            mensaje: error.message
        });
    }
});
// POST /turnos: Permite reservar o consultar turnos.
app.post("/turnos", async (req, res) => {
    try {
        const idPaciente = Number(req.body.id_paciente);
        const idHorario = Number(req.body.id_horario);
        const fecha = new Date(req.body.fecha_turno);
        if (!Number.isInteger(idPaciente) || idPaciente <= 0 ||
            !Number.isInteger(idHorario) || idHorario <= 0 ||
            !req.body.fecha_turno || Number.isNaN(fecha.getTime())) {
            return res.status(400).json({ mensaje: "Paciente, horario y fecha válidos son obligatorios." });
        }
        if (fecha <= new Date() || fecha.getSeconds() !== 0 || fecha.getMilliseconds() !== 0) {
            return res.status(400).json({ mensaje: "Seleccioná un turno futuro válido." });
        }
        const [horario, paciente] = await Promise.all([
            Horario.findByPk(idHorario), Paciente.findByPk(idPaciente)
        ]);
        if (!horario || !horario.disponible) {
            return res.status(404).json({ mensaje: "El horario no existe o fue desactivado." });
        }
        if (!paciente) {
            return res.status(404).json({ mensaje: "El paciente no existe." });
        }
        const dias = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
        if (dias[fecha.getDay()] !== horario.dia) {
            return res.status(400).json({ mensaje: `El horario corresponde al día ${horario.dia}.` });
        }
        // Si el administrativo asignó una fecha exacta, se impide reservar ese bloque otro día.
        const fechaSolicitada = `${fecha.getFullYear()}-${String(fecha.getMonth() + 1).padStart(2, "0")}-${String(fecha.getDate()).padStart(2, "0")}`;
        if (horario.fecha && horario.fecha !== fechaSolicitada) {
            return res.status(400).json({ mensaje: "Este horario corresponde a otra fecha." });
        }
        const aMinutos = (hora) => {
            const [h, m] = hora.split(":").map(Number);
            return h * 60 + m;
        };
        const inicioBloque = aMinutos(horario.hora_inicio);
        const finBloque = aMinutos(horario.hora_fin);
        const minutosFecha = fecha.getHours() * 60 + fecha.getMinutes();
        // Impide que el paciente invente una hora dentro del bloque.
        if (minutosFecha !== inicioBloque || finBloque <= inicioBloque) {
            return res.status(400).json({ mensaje: "Elegí uno de los horarios definidos por el profesional." });
        }
        const finNuevo = new Date(fecha.getTime() + (finBloque - inicioBloque) * 60000);
        const comienzoDia = new Date(fecha.getFullYear(), fecha.getMonth(), fecha.getDate());
        const finDia = new Date(fecha.getFullYear(), fecha.getMonth(), fecha.getDate() + 1);
        const turno = await sequelize.transaction(async (transaction) => {
            await sequelize.query("SELECT pg_advisory_xact_lock(CAST(:idProfesional AS BIGINT))", { replacements: { idProfesional: horario.id_profesional }, transaction });
            // Revisar de nuevo si fue desactivado mientras se esperaba el bloqueo.
            const horarioActual = await Horario.findByPk(idHorario, { transaction });
            if (!horarioActual || !horarioActual.disponible) {
                const err = new Error("Este horario ya no está disponible.");
                err.status = 409;
                throw err;
            }
            const reservas = await Turno.findAll({
                where: { fecha_turno: { [Op.gte]: comienzoDia, [Op.lt]: finDia } },
                include: [{
                        model: Horario,
                        required: true,
                        where: { id_profesional: horario.id_profesional }
                    }],
                transaction
            });
            const conflicto = reservas.some(reserva => {
                const inicioExistente = new Date(reserva.fecha_turno).getTime();
                const minutosExistente = aMinutos(reserva.Horario.hora_fin) -
                    aMinutos(reserva.Horario.hora_inicio);
                const finExistente = inicioExistente + minutosExistente * 60000;
                return fecha.getTime() < finExistente && finNuevo.getTime() > inicioExistente;
            });
            if (conflicto) {
                const err = new Error("Ese turno ya está reservado. Elegí otro horario.");
                err.status = 409;
                throw err;
            }
            return Turno.create({
                id_paciente: idPaciente,
                id_horario: idHorario,
                fecha_turno: fecha
            }, { transaction });
        });
        res.status(201).json(turno);
    }
    catch (error) {
        console.error("Error al reservar turno:", error);
        res.status(error.status || 500).json({
            mensaje: error.status ? error.message : "No se pudo registrar el turno."
        });
    }
});
// GET /turnos/paciente/:id_paciente: Consulta turnos correspondientes a un paciente.
app.get("/turnos/paciente/:id_paciente", async (req, res) => {
    try {
        const idPaciente = Number(req.params.id_paciente);
        if (!Number.isInteger(idPaciente) || idPaciente <= 0) {
            return res.status(400).json({
                mensaje: "El identificador del paciente no es válido"
            });
        }
        const turnos = await Turno.findAll({
            where: {
                id_paciente: idPaciente
            },
            include: [Horario],
            order: [["fecha_turno", "ASC"]]
        });
        res.json(turnos);
    }
    catch (error) {
        res.status(500).json({
            mensaje: error.message
        });
    }
});
// GET /turnos/profesional/:id_profesional: Consulta turnos correspondientes a un profesional.
app.get("/turnos/profesional/:id_profesional", async (req, res) => {
    try {
        const idProfesional = Number(req.params.id_profesional);
        if (!Number.isInteger(idProfesional) || idProfesional <= 0) {
            return res.status(400).json({
                mensaje: "El identificador del profesional no es válido"
            });
        }
        const turnos = await Turno.findAll({
            include: [
                {
                    model: Horario,
                    where: {
                        id_profesional: idProfesional
                    }
                },
                {
                    model: Paciente,
                    include: [Persona]
                }
            ],
            order: [["fecha_turno", "ASC"]]
        });
        res.json(turnos);
    }
    catch (error) {
        res.status(500).json({
            mensaje: error.message
        });
    }
});
// ==================== CONTROL DE ASISTENCIA ====================
// PATCH /turnos/:id/estado: Cambia el estado de un turno.
app.patch("/turnos/:id/estado", async (req, res) => {
    try {
        const idTurno = Number(req.params.id);
        const idProfesional = Number(req.body.id_profesional);
        const nuevoEstado = req.body.estado;
        // Verificar identificadores
        if (!Number.isInteger(idTurno) ||
            idTurno <= 0 ||
            !Number.isInteger(idProfesional) ||
            idProfesional <= 0) {
            return res.status(400).json({
                mensaje: "Identificadores no válidos"
            });
        }
        // Estados permitidos
        const estadosPermitidos = [
            "reservado",
            "en_espera",
            "en_consulta",
            "atendido",
            "no_asistio"
        ];
        if (!estadosPermitidos.includes(nuevoEstado)) {
            return res.status(400).json({
                mensaje: "Estado no válido"
            });
        }
        // Buscar el turno con su horario
        const turno = await Turno.findByPk(idTurno, {
            include: [Horario]
        });
        if (!turno) {
            return res.status(404).json({
                mensaje: "Turno no encontrado"
            });
        }
        // Comprobar que el horario corresponde al profesional
        if (!turno.Horario ||
            Number(turno.Horario.id_profesional) !== idProfesional) {
            return res.status(403).json({
                mensaje: "El turno no pertenece a ese profesional"
            });
        }
        // Validar los cambios de estado
        const transiciones = {
            // Después del control de enfermería, el profesional inicia la consulta
            // directamente desde "reservado", sin marcar llegada manualmente.
            reservado: ["en_consulta", "no_asistio"],
            // Permite continuar los turnos registrados con el flujo anterior.
            en_espera: ["en_consulta", "no_asistio"],
            en_consulta: ["atendido"],
            atendido: [],
            no_asistio: []
        };
        if (!transiciones[turno.estado].includes(nuevoEstado)) {
            return res.status(400).json({
                mensaje: "No se puede realizar ese cambio de estado"
            });
        }
        // Para iniciar la consulta debe existir el control completo de enfermería.
        // Se verifica también en el backend, aunque el frontend oculte el botón.
        if (nuevoEstado === "en_consulta" && !await tieneControlEnfermeriaCompleto(idTurno)) {
            return res.status(409).json({
                mensaje: "Este paciente todavía no tiene el control de enfermería completo."
            });
        }
        // Guardar hora real de inicio
        if (nuevoEstado === "en_consulta") {
            turno.inicio_atencion = new Date();
        }
        // Guardar hora real de finalización
        if (nuevoEstado === "atendido") {
            // Tampoco se permite completar un turno que omita el control previo.
            if (!await tieneControlEnfermeriaCompleto(idTurno)) {
                return res.status(409).json({
                    mensaje: "No se puede finalizar sin control de enfermería completo."
                });
            }
            // La consulta solo puede finalizar si ya se guardó su atención médica.
            // No basta con el control de enfermería: también debe existir el diagnóstico.
            const atencionRegistrada = await Atencion.findOne({
                where: { id_turno: idTurno },
                attributes: ["id_atencion"]
            });
            if (!atencionRegistrada) {
                return res.status(409).json({
                    mensaje: "Registrá primero la atención médica antes de finalizar el turno."
                });
            }
            turno.fin_atencion = new Date();
        }
        // Actualizar estado
        turno.estado = nuevoEstado;
        await turno.save();
        res.json({
            mensaje: "Estado actualizado correctamente",
            turno: turno
        });
    }
    catch (error) {
        console.error("Error al actualizar estado:", error);
        res.status(500).json({
            mensaje: "No se pudo actualizar el estado"
        });
    }
});
// GET /turnos: Permite reservar o consultar turnos.
app.get("/turnos", async (req, res) => {
    try {
        // Los pacientes solo necesitan datos de ocupación, no datos personales ajenos.
        const turnos = await Turno.findAll({
            attributes: req.rolAutenticado === 2
                ? ["id_horario", "fecha_turno", "estado"]
                : undefined,
            include: req.rolAutenticado === 2 ? [] : [Paciente, Horario]
        });
        res.json(turnos);
    }
    catch (error) {
        res.status(500).json({
            mensaje: error.message
        });
    }
});
// DELETE /turnos/:id: Elimina o cancela el turno indicado según la lógica de la ruta.
app.delete("/turnos/:id", async (req, res) => {
    try {
        const idPaciente = Number(req.query.id_paciente);
        if (!Number.isInteger(idPaciente) || idPaciente <= 0) {
            return res.status(400).json({
                mensaje: "Se necesita un identificador de paciente válido"
            });
        }
        const turno = await Turno.findByPk(req.params.id);
        if (!turno) {
            return res.status(404).json({
                mensaje: "Turno no encontrado"
            });
        }
        if (turno.id_paciente !== idPaciente) {
            return res.status(403).json({
                mensaje: "No puedes cancelar un turno de otro paciente"
            });
        }
        await turno.destroy();
        res.json({
            mensaje: "Turno cancelado correctamente"
        });
    }
    catch (error) {
        res.status(500).json({
            mensaje: error.message
        });
    }
});
// ==================== CONTROL DE ENFERMERÍA ====================
// Enfermería registra controles previos. El profesional puede consultar los controles de sus turnos.
app.get("/enfermeria/turnos", async (req, res) => {
    if (req.rolAutenticado !== ROLES.ENFERMERIA)
        return res.status(403).json({ mensaje: "Acceso exclusivo de enfermería." });
    try {
        // Solo se preparan controles para reservas pendientes, nunca para turnos atendidos o ausentes.
        const inicioHoy = new Date();
        inicioHoy.setHours(0, 0, 0, 0);
        const turnos = await Turno.findAll({
            where: { estado: "reservado", fecha_turno: { [Op.gte]: inicioHoy } },
            include: [Horario, { model: Paciente, include: [Persona] }],
            order: [["fecha_turno", "ASC"]],
            limit: 150
        });
        res.json(turnos);
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ mensaje: "No se pudieron consultar los turnos." });
    }
});
app.post("/enfermeria/controles", async (req, res) => {
    if (req.rolAutenticado !== ROLES.ENFERMERIA)
        return res.status(403).json({ mensaje: "Acceso exclusivo de enfermería." });
    try {
        const id_turno = Number(req.body.id_turno);
        if (!Number.isInteger(id_turno) || id_turno <= 0)
            return res.status(400).json({ mensaje: "Turno inválido." });
        const turno = await Turno.findByPk(id_turno);
        if (!turno)
            return res.status(404).json({ mensaje: "Turno inexistente." });
        // No se permite cargar controles para consultas finalizadas, ausentes o canceladas.
        if (turno.estado !== "reservado") {
            return res.status(409).json({ mensaje: "Solo se pueden registrar controles para turnos reservados." });
        }
        const campos = ["peso", "altura", "temperatura", "presion_sistolica", "presion_diastolica", "frecuencia_cardiaca"];
        const datos = {};
        for (const campo of campos) {
            const valor = req.body[campo];
            if (valor === "" || valor == null) {
                datos[campo] = null;
                continue;
            }
            const numero = Number(valor);
            if (!Number.isFinite(numero) || numero < 0 || numero > 1000)
                return res.status(400).json({ mensaje: `Valor inválido: ${campo}.` });
            datos[campo] = numero;
        }
        // Estos seis datos conforman el control previo obligatorio.
        if (campos.some(campo => datos[campo] === null)) {
            return res.status(400).json({
                mensaje: "Completá peso, altura, temperatura, las dos presiones y frecuencia cardíaca."
            });
        }
        if (datos.peso != null && (datos.peso < 1 || datos.peso > 400))
            return res.status(400).json({ mensaje: "Peso fuera de rango permitido." });
        if (datos.altura != null && (datos.altura < 0.3 || datos.altura > 2.6))
            return res.status(400).json({ mensaje: "Altura fuera de rango permitido (30 a 260 cm)." });
        const [registro, creado] = await ControlEnfermeria.findOrCreate({
            where: { id_turno },
            defaults: { ...datos, id_paciente: turno.id_paciente, id_usuario_enfermeria: req.usuarioAutenticado.id_usuario }
        });
        if (!creado)
            await registro.update({ ...datos, id_usuario_enfermeria: req.usuarioAutenticado.id_usuario });
        res.status(creado ? 201 : 200).json({ mensaje: "Control registrado correctamente.", control: registro });
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ mensaje: "No se pudo guardar el control." });
    }
});
app.get("/enfermeria/controles/turno/:id", async (req, res) => {
    try {
        const turno = await Turno.findByPk(Number(req.params.id), { include: [Horario] });
        if (!turno)
            return res.status(404).json({ mensaje: "Turno inexistente." });
        if (req.rolAutenticado === ROLES.PROFESIONAL) {
            const profesional = await Profesional.findOne({ where: { id_persona: req.usuarioAutenticado.id_persona } });
            if (!profesional || Number(turno.Horario?.id_profesional) !== Number(profesional.id_profesional)) {
                return res.status(403).json({ mensaje: "No podés consultar controles de otro profesional." });
            }
        }
        const control = await ControlEnfermeria.findOne({ where: { id_turno: turno.id_turno } });
        res.json(control);
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ mensaje: "No se pudo consultar el control." });
    }
});
// ==================== LOGIN CON JWT ====================
// POST /login: Comprueba credenciales y establece los datos de sesión.
app.post("/login", async (req, res) => {
    try {
        const { nombre, contraseña } = req.body;
        // Buscar usuario en PostgreSQL
        const usuario = await Usuario.findOne({
            where: { nombre: nombre },
            include: [Persona, Rol]
        });
        if (!usuario || !comprobarClave(String(contraseña || ""), usuario.contraseña)) {
            return res.status(401).json({ mensaje: "Usuario o contraseña incorrectos" });
        }
        // Se comprueba el estado antes de entregar el token de inicio de sesión.
        // Bloquea cuentas deshabilitadas aunque conserven un token anterior.
        if (!usuario.activo) {
            return res.status(403).json({ mensaje: "Tu cuenta está deshabilitada. Contactá al administrador." });
        }
        // Buscar si el usuario es paciente
        // Busca el perfil que pertenece a la persona autenticada.
        const paciente = await Paciente.findOne({
            where: {
                id_persona: usuario.id_persona
            }
        });
        // Generar token de autenticación
        // Genera el JWT que identifica la sesión y se utiliza en las rutas protegidas.
        const token = jwt.sign({
            id_usuario: usuario.id_usuario,
            id_persona: usuario.id_persona
        }, process.env.JWT_SECRET, {
            algorithm: "HS256",
            expiresIn: "2h"
        });
        // Enviar respuesta al frontend
        res.json({
            mensaje: "Login correcto",
            usuario: usuario.nombre,
            rol: usuario.Rol.tipo_rol,
            persona: usuario.Persona,
            id_paciente: paciente
                ? paciente.id_paciente
                : null,
            token: token
        });
    }
    catch (error) {
        console.error("Error al iniciar sesión:", error);
        res.status(500).json({
            mensaje: "Error al iniciar sesión"
        });
    }
});
// | INICIAR SERVIDOR ====================
// ==========================================
// VERIFICAR AUTENTICACIÓN DEL PACIENTE
// ==========================================
// Comprueba que el token corresponda a un paciente para consultar su historial.
async function verificarPaciente(req, res, next) {
    try {
        // Obtener token enviado desde el frontend
        const autorizacion = req.headers.authorization || "";
        const [tipo, token] = autorizacion.split(" ");
        // Rechaza accesos que no presentan un token de sesión en el formato esperado.
        if (tipo !== "Bearer" || !token) {
            return res.status(401).json({
                mensaje: "Debés iniciar sesión para consultar tus atenciones."
            });
        }
        // Comprobar que el token sea válido
        let datosToken;
        try {
            datosToken = jwt.verify(token, process.env.JWT_SECRET, {
                algorithms: ["HS256"]
            });
        }
        catch (error) {
            return res.status(401).json({
                mensaje: "Tu sesión venció o no es válida. Iniciá sesión nuevamente."
            });
        }
        // Buscar el usuario en PostgreSQL
        // Busca un usuario por su clave primaria antes de editarlo.
        const usuario = await Usuario.findByPk(datosToken.id_usuario, {
            include: [Rol]
        });
        if (!usuario) {
            return res.status(404).json({
                mensaje: "Usuario no encontrado."
            });
        }
        // Verificar que el token corresponda a ese usuario
        if (Number(usuario.id_persona) !==
            Number(datosToken.id_persona)) {
            return res.status(403).json({
                mensaje: "No tenés autorización para acceder."
            });
        }
        // Comprobar el rol
        const nombreRol = String(usuario.Rol?.tipo_rol || "").trim().toLowerCase();
        if (nombreRol !== "paciente" &&
            nombreRol !== "alumno") {
            return res.status(403).json({
                mensaje: "Esta sección es exclusiva para pacientes."
            });
        }
        // Buscar al paciente vinculado con el usuario
        // Busca el perfil que pertenece a la persona autenticada.
        const paciente = await Paciente.findOne({
            where: {
                id_persona: usuario.id_persona
            }
        });
        if (!paciente) {
            return res.status(404).json({
                mensaje: "No se encontró el paciente asociado a esta cuenta."
            });
        }
        // Guardar paciente autenticado en la petición
        req.pacienteAutenticado = paciente;
        // Permite continuar hacia el siguiente middleware o ruta si se cumplieron las condiciones.
        next();
    }
    catch (error) {
        console.error("Error de autenticación:", error);
        res.status(500).json({
            mensaje: "No se pudo comprobar la autenticación."
        });
    }
}
// ==========================================
// MIS ATENCIONES DEL PACIENTE
// ==========================================
// GET /mis-atenciones: Devuelve al paciente autenticado sus propias atenciones.
app.get("/mis-atenciones", verificarPaciente, async (req, res) => {
    try {
        // Obtenemos el ID desde la autenticación,
        // NO desde localStorage ni de la URL.
        const idPaciente = req.pacienteAutenticado.id_paciente;
        // Buscar todas las atenciones del paciente
        const atenciones = await Atencion.findAll({
            where: {
                id_paciente: idPaciente
            },
            attributes: [
                "id_atencion",
                "id_turno",
                "fecha_atencion",
                "motivo_consulta",
                "diagnostico",
                "observacion",
                "indicaciones"
            ],
            include: [
                {
                    model: Profesional,
                    attributes: [
                        "id_profesional"
                    ],
                    include: [
                        {
                            model: Persona,
                            attributes: [
                                "nombre",
                                "apellido"
                            ]
                        },
                        {
                            model: Especialidad,
                            attributes: [
                                "nombre"
                            ]
                        }
                    ]
                }
            ],
            order: [
                ["fecha_atencion", "DESC"]
            ]
        });
        // Los controles se consultan solo para los turnos del paciente autenticado.
        // No se acepta ningún id_paciente enviado desde el navegador.
        const idsTurnos = [...new Set(
            atenciones.map(atencion => atencion.id_turno).filter(id => id != null)
        )];

        let controlesPorTurno = new Map();
        if (idsTurnos.length > 0) {
            const controles = await ControlEnfermeria.findAll({
                where: {
                    id_paciente: idPaciente,
                    id_turno: { [Op.in]: idsTurnos }
                },
                attributes: [
                    "id_turno", "peso", "altura", "temperatura",
                    "presion_sistolica", "presion_diastolica", "frecuencia_cardiaca"
                ]
            });
            controlesPorTurno = new Map(
                controles.map(control => [String(control.id_turno), control])
            );
        }

        // Asociamos a cada atención el control del mismo turno, si existe.
        // No devolvemos datos de otros pacientes ni del usuario de enfermería.
        const historial = atenciones.map(atencion => ({
            ...atencion.toJSON(),
            control_enfermeria: atencion.id_turno == null
                ? null
                : (controlesPorTurno.get(String(atencion.id_turno))?.toJSON() ?? null)
        }));
        res.json(historial);
    }
    catch (error) {
        console.error("Error al consultar mis atenciones:", error);
        res.status(500).json({
            mensaje: "No se pudieron consultar las atenciones médicas."
        });
    }
});
// Crea tablas faltantes según modelos, sin intentar alterar la estructura de las existentes.
sequelize.sync({ alter: false })
    .then(() => {

        // Muestra un mensaje cuando la base de datos se sincroniza.
        console.log("Base sincronizada");

        // Utiliza el puerto de Render o el puerto 3001 en modo local.
        const PORT = process.env.PORT || 3001;

        // Inicia el servidor para recibir solicitudes HTTP.
        app.listen(PORT, "0.0.0.0", () => {

            // Muestra el puerto donde está funcionando el servidor.
            console.log(`Servidor en puerto ${PORT}`);

        });

    })
    .catch(error => {

        // Muestra el error si falla la conexión o sincronización.
        console.error("Error al sincronizar la base de datos:", error);

    });