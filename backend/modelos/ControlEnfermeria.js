// Control realizado por personal de enfermería antes de la consulta.
// Se vincula al turno, al paciente y al usuario que registró las mediciones.
module.exports = (sequelize, DataTypes) => {
    const ControlEnfermeria = sequelize.define("ControlEnfermeria", {
        id_control: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
        id_turno: { type: DataTypes.INTEGER, allowNull: false, unique: true },
        id_paciente: { type: DataTypes.INTEGER, allowNull: false },
        id_usuario_enfermeria: { type: DataTypes.INTEGER, allowNull: false },
        peso: { type: DataTypes.FLOAT, allowNull: true },
        altura: { type: DataTypes.FLOAT, allowNull: true },
        temperatura: { type: DataTypes.FLOAT, allowNull: true },
        presion_sistolica: { type: DataTypes.INTEGER, allowNull: true },
        presion_diastolica: { type: DataTypes.INTEGER, allowNull: true },
        frecuencia_cardiaca: { type: DataTypes.INTEGER, allowNull: true }
    });
    ControlEnfermeria.associate = (models) => {
        ControlEnfermeria.belongsTo(models.Turno, { foreignKey: "id_turno" });
        ControlEnfermeria.belongsTo(models.Paciente, { foreignKey: "id_paciente" });
        ControlEnfermeria.belongsTo(models.Usuario, { foreignKey: "id_usuario_enfermeria" });
    };
    return ControlEnfermeria;
};
