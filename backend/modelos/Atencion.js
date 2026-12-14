// Atencion: define la estructura de datos y sus relaciones en PostgreSQL.
// sequelize.define describe los campos; cada DataTypes indica su tipo en la base.
// Exporta una función que recibe la conexión Sequelize y los tipos de datos para definir el modelo.
module.exports = (sequelize, DataTypes) => {
    // Define la información clínica registrada tras la consulta.
    const Atencion = sequelize.define("Atencion", {
        // Clave primaria del registro de atención médica.
        id_atencion: {
            // Un número entero: suele usarse para identificadores y claves foráneas.
            type: DataTypes.INTEGER,
            // Marca este campo como clave primaria que identifica cada registro.
            primaryKey: true,
            // Hace que el identificador se genere automáticamente al insertar un registro.
            autoIncrement: true
        },
        // Identifica al paciente relacionado con una reserva o consulta.
        id_paciente: {
            // Un número entero: suele usarse para identificadores y claves foráneas.
            type: DataTypes.INTEGER,
            // Obliga a proporcionar un valor; impide guardar NULL en ese campo.
            allowNull: false
        },
        // Identifica al profesional responsable del horario o de la atención.
        id_profesional: {
            // Un número entero: suele usarse para identificadores y claves foráneas.
            type: DataTypes.INTEGER,
            // Obliga a proporcionar un valor; impide guardar NULL en ese campo.
            allowNull: false
        },
        // Relaciona la atención con un turno
        // Identificador único del turno médico.
        id_turno: {
            // Un número entero: suele usarse para identificadores y claves foráneas.
            type: DataTypes.INTEGER,
            allowNull: true,
            unique: true
        },
        // Motivo por el que el paciente solicita atención.
        motivo_consulta: {
            type: DataTypes.TEXT,
            allowNull: true
        },
        // Notas u observaciones registradas por el profesional.
        observacion: {
            type: DataTypes.TEXT,
            allowNull: true
        },
        // Diagnóstico registrado durante la atención.
        diagnostico: {
            type: DataTypes.TEXT,
            allowNull: true
        },
        // Recomendaciones registradas al finalizar la atención.
        indicaciones: {
            type: DataTypes.TEXT,
            allowNull: true
        },
        fecha_atencion: {
            type: DataTypes.DATE,
            // Obliga a proporcionar un valor; impide guardar NULL en ese campo.
            allowNull: false
        }
    });
    // Relaciones de Atencion
    // Aquí se definen relaciones como hasOne, belongsTo o hasMany.
    Atencion.associate = (models) => {
        // Atencion pertenece a un Paciente
        Atencion.belongsTo(models.Paciente, {
            foreignKey: "id_paciente"
        });
        // Atencion pertenece a un Profesional
        Atencion.belongsTo(models.Profesional, {
            foreignKey: "id_profesional"
        });
        Atencion.belongsTo(models.Turno, {
            foreignKey: "id_turno"
        });
    };
    return Atencion;
};
