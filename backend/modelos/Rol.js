// Rol: define la estructura de datos y sus relaciones en PostgreSQL.
// sequelize.define describe los campos; cada DataTypes indica su tipo en la base.
// Exporta una función que recibe la conexión Sequelize y los tipos de datos para definir el modelo.
module.exports = (sequelize, DataTypes) => {
    // Define el modelo Rol, que permite identificar permisos por tipo de cuenta.
    const Rol = sequelize.define("Rol", {
        // Identifica el rol que determina qué operaciones puede hacer el usuario.
        id_rol: {
            // Un número entero: suele usarse para identificadores y claves foráneas.
            type: DataTypes.INTEGER,
            // Marca este campo como clave primaria que identifica cada registro.
            primaryKey: true,
            // Hace que el identificador se genere automáticamente al insertar un registro.
            autoIncrement: true
        },
        tipo_rol: {
            // Campo de texto corto: por ejemplo nombre, usuario o apellido.
            type: DataTypes.STRING(30),
            // Obliga a proporcionar un valor; impide guardar NULL en ese campo.
            allowNull: false
        }
    });
    // Relaciones de Rol
    // Aquí se definen relaciones como hasOne, belongsTo o hasMany.
    Rol.associate = (models) => {
        // Rol 1:N Usuario
        Rol.hasMany(models.Usuario, {
            foreignKey: "id_rol"
        });
    };
    // Devuelve el modelo Rol para usarlo en consultas y relaciones.
    return Rol;
};
