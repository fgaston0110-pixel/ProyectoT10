// Usuario: define la estructura de datos y sus relaciones en PostgreSQL.
// sequelize.define describe los campos; cada DataTypes indica su tipo en la base.
// Exporta una función que recibe la conexión Sequelize y los tipos de datos para definir el modelo.
module.exports = (sequelize, DataTypes) => {
    // Define el modelo Usuario, que guarda credenciales, rol y persona asociada.
    const Usuario = sequelize.define("Usuario", {
        // Clave primaria de la cuenta con la que se inicia sesión.
        id_usuario: {
            // Un número entero: suele usarse para identificadores y claves foráneas.
            type: DataTypes.INTEGER,
            // Marca este campo como clave primaria que identifica cada registro.
            primaryKey: true,
            // Hace que el identificador se genere automáticamente al insertar un registro.
            autoIncrement: true
        },
        // Identificador de la persona; permite vincular sus datos con otras tablas.
        id_persona: {
            // Un número entero: suele usarse para identificadores y claves foráneas.
            type: DataTypes.INTEGER,
            // Obliga a proporcionar un valor; impide guardar NULL en ese campo.
            allowNull: false,
            unique: true
        },
        // Nombre utilizado para identificar el registro.
        nombre: {
            // Campo de texto corto: por ejemplo nombre, usuario o apellido.
            type: DataTypes.STRING(30),
            // Obliga a proporcionar un valor; impide guardar NULL en ese campo.
            allowNull: false,
            unique: true
        },
        // Credencial del usuario; su tratamiento seguro se realiza desde el backend.
        contraseña: {
            // Campo de texto corto: por ejemplo nombre, usuario o apellido.
            type: DataTypes.STRING(255),
            // Obliga a proporcionar un valor; impide guardar NULL en ese campo.
            allowNull: false
        },
        // El administrador puede bloquear el acceso sin borrar turnos ni atenciones.
        activo: {
            // Valor verdadero/falso: permite representar un estado como activo/inactivo.
            type: DataTypes.BOOLEAN,
            // Obliga a proporcionar un valor; impide guardar NULL en ese campo.
            allowNull: false,
            defaultValue: true
        },
        // Identifica el rol que determina qué operaciones puede hacer el usuario.
        id_rol: {
            // Un número entero: suele usarse para identificadores y claves foráneas.
            type: DataTypes.INTEGER,
            // Obliga a proporcionar un valor; impide guardar NULL en ese campo.
            allowNull: false
        }
    });
    // Relaciones de Usuario
    // Aquí se definen relaciones como hasOne, belongsTo o hasMany.
    Usuario.associate = (models) => {
        // Usuario pertenece a una Persona
        Usuario.belongsTo(models.Persona, {
            foreignKey: "id_persona"
        });
        // Usuario pertenece a un Rol
        Usuario.belongsTo(models.Rol, {
            foreignKey: "id_rol"
        });
    };
    // Devuelve el modelo Usuario para que otros archivos lo utilicen.
    return Usuario;
};
