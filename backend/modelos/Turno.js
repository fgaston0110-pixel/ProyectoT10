// Turno: define la estructura de datos y sus relaciones en PostgreSQL.
// sequelize.define describe los campos; cada DataTypes indica su tipo en la base.
// Exporta una función que recibe la conexión Sequelize y los tipos de datos para definir el modelo.
module.exports = (sequelize, DataTypes) => {
    // Define el modelo de reservas médicas y su estado.
    const Turno = sequelize.define("Turno", {
        // Identificador único del turno médico.
        id_turno: {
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
        // Identificador del bloque horario generado por el profesional.
        id_horario: {
            // Un número entero: suele usarse para identificadores y claves foráneas.
            type: DataTypes.INTEGER,
            // Obliga a proporcionar un valor; impide guardar NULL en ese campo.
            allowNull: false
        },
        // Fecha y hora concretas del turno reservado.
        fecha_turno: {
            type: DataTypes.DATE,
            // Obliga a proporcionar un valor; impide guardar NULL en ese campo.
            allowNull: false
        },
        // Estado del turno del paciente
        // Indica la situación actual del turno.
        estado: {
            type: DataTypes.ENUM("reservado", "en_espera", "en_consulta", "atendido", "no_asistio"),
            // Obliga a proporcionar un valor; impide guardar NULL en ese campo.
            allowNull: false,
            defaultValue: "reservado"
        },
        // Hora real en la que comienza la consulta
        inicio_atencion: {
            type: DataTypes.DATE,
            allowNull: true
        },
        // Hora real en la que termina la consulta
        fin_atencion: {
            type: DataTypes.DATE,
            allowNull: true
        }
    });
    // Relaciones de Turno
    // Aquí se definen relaciones como hasOne, belongsTo o hasMany.
    Turno.associate = (models) => {
        // Turno pertenece a un Paciente
        Turno.belongsTo(models.Paciente, {
            foreignKey: "id_paciente"
        });
        // Turno pertenece a un Horario
        Turno.belongsTo(models.Horario, {
            foreignKey: "id_horario"
        });
    };
    return Turno;
};
