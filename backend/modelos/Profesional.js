// Profesional: define la estructura de datos y sus relaciones en PostgreSQL.
// sequelize.define describe los campos; cada DataTypes indica su tipo en la base.
// Exporta una función que recibe la conexión Sequelize y los tipos de datos para definir el modelo.
module.exports = (sequelize, DataTypes) => {
    // Define el modelo Profesional con su matrícula y especialidad.
    const Profesional = sequelize.define("Profesional", {
        // Identifica al profesional responsable del horario o de la atención.
        id_profesional: {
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
        // Matrícula que identifica al profesional.
        matricula: {
            // Campo de texto corto: por ejemplo nombre, usuario o apellido.
            type: DataTypes.STRING(30),
            // Obliga a proporcionar un valor; impide guardar NULL en ese campo.
            allowNull: false,
            unique: true
        },
        // Relaciona al profesional con su especialidad médica.
        id_especialidad: {
            // Un número entero: suele usarse para identificadores y claves foráneas.
            type: DataTypes.INTEGER,
            // Obliga a proporcionar un valor; impide guardar NULL en ese campo.
            allowNull: false
        }
    });
    // Relaciones de Profesional
    // Aquí se definen relaciones como hasOne, belongsTo o hasMany.
    Profesional.associate = (models) => {
        // Profesional pertenece a una Persona
        Profesional.belongsTo(models.Persona, {
            foreignKey: "id_persona"
        });
        // Profesional pertenece a una Especialidad
        Profesional.belongsTo(models.Especialidad, {
            foreignKey: "id_especialidad"
        });
        // Profesional tiene muchos Horarios
        Profesional.hasMany(models.Horario, {
            foreignKey: "id_profesional"
        });
        // Profesional tiene muchas Atenciones
        Profesional.hasMany(models.Atencion, {
            foreignKey: "id_profesional"
        });
    };
    return Profesional;
};
