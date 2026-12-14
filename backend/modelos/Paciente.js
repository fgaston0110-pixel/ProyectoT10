// Paciente: define la estructura de datos y sus relaciones en PostgreSQL.
// sequelize.define describe los campos; cada DataTypes indica su tipo en la base.
// Exporta una función que recibe la conexión Sequelize y los tipos de datos para definir el modelo.
module.exports = (sequelize, DataTypes) => {
    // Define el modelo Paciente y su relación con una persona.
    const Paciente = sequelize.define("Paciente", {
        // Identifica al paciente relacionado con una reserva o consulta.
        id_paciente: {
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
        historial: {
            type: DataTypes.TEXT,
            allowNull: true
        },
        obra_social: {
            // Campo de texto corto: por ejemplo nombre, usuario o apellido.
            type: DataTypes.STRING(100),
            allowNull: true
        },
        condicion: {
            // Campo de texto corto: por ejemplo nombre, usuario o apellido.
            type: DataTypes.STRING(100),
            allowNull: true
        },
        numero_turno: {
            // Un número entero: suele usarse para identificadores y claves foráneas.
            type: DataTypes.INTEGER,
            allowNull: true
        }
    });
    // Relaciones de Paciente
    // Aquí se definen relaciones como hasOne, belongsTo o hasMany.
    Paciente.associate = (models) => {
        // Paciente pertenece a una Persona
        Paciente.belongsTo(models.Persona, {
            foreignKey: "id_persona"
        });
        // Paciente tiene muchas Atenciones
        Paciente.hasMany(models.Atencion, {
            foreignKey: "id_paciente"
        });
    };
    return Paciente;
};
