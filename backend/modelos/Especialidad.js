// Especialidad: define la estructura de datos y sus relaciones en PostgreSQL.
// sequelize.define describe los campos; cada DataTypes indica su tipo en la base.
// Exporta una función que recibe la conexión Sequelize y los tipos de datos para definir el modelo.
module.exports = (sequelize, DataTypes) => {
    // Define las especialidades disponibles para registrar profesionales.
    const Especialidad = sequelize.define("Especialidad", {
        // Relaciona al profesional con su especialidad médica.
        id_especialidad: {
            // Un número entero: suele usarse para identificadores y claves foráneas.
            type: DataTypes.INTEGER,
            // Marca este campo como clave primaria que identifica cada registro.
            primaryKey: true,
            // Hace que el identificador se genere automáticamente al insertar un registro.
            autoIncrement: true
        },
        // Nombre utilizado para identificar el registro.
        nombre: {
            // Campo de texto corto: por ejemplo nombre, usuario o apellido.
            type: DataTypes.STRING(50),
            // Obliga a proporcionar un valor; impide guardar NULL en ese campo.
            allowNull: false,
            unique: true
        }
    });
    // Relaciones de Especialidad
    // Aquí se definen relaciones como hasOne, belongsTo o hasMany.
    Especialidad.associate = (models) => {
        // Especialidad 1:N Profesional
        Especialidad.hasMany(models.Profesional, {
            foreignKey: "id_especialidad"
        });
    };
    return Especialidad;
};
