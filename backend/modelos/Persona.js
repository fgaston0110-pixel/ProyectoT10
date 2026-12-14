// Persona: define la estructura de datos y sus relaciones en PostgreSQL.
// sequelize.define describe los campos; cada DataTypes indica su tipo en la base.
// Exporta una función que recibe la conexión Sequelize y los tipos de datos para definir el modelo.
module.exports = (sequelize, DataTypes) => {
    // Define el modelo Persona que Sequelize relaciona con su tabla de PostgreSQL.
    const Persona = sequelize.define("Persona", {
        // Identificador de la persona; permite vincular sus datos con otras tablas.
        id_persona: {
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
            allowNull: false
        },
        // Apellido de la persona.
        apellido: {
            // Campo de texto corto: por ejemplo nombre, usuario o apellido.
            type: DataTypes.STRING(50),
            // Obliga a proporcionar un valor; impide guardar NULL en ese campo.
            allowNull: false
        },
        // Documento de identidad; se configura como único cuando así lo indica el modelo.
        dni: {
            // Campo de texto corto: por ejemplo nombre, usuario o apellido.
            type: DataTypes.STRING(20),
            // Obliga a proporcionar un valor; impide guardar NULL en ese campo.
            allowNull: false,
            unique: true
        },
        telefono: {
            // Campo de texto corto: por ejemplo nombre, usuario o apellido.
            type: DataTypes.STRING(20),
            allowNull: true
        },
        // Correo electrónico de contacto; Sequelize puede validar su formato.
        email: {
            // Campo de texto corto: por ejemplo nombre, usuario o apellido.
            type: DataTypes.STRING(100),
            allowNull: true,
            validate: {
                isEmail: true
            }
        },
        direccion: {
            // Campo de texto corto: por ejemplo nombre, usuario o apellido.
            type: DataTypes.STRING(100),
            allowNull: true
        },
        sexo: {
            // Campo de texto corto: por ejemplo nombre, usuario o apellido.
            type: DataTypes.STRING(20),
            allowNull: true
        },
        edad: {
            // Un número entero: suele usarse para identificadores y claves foráneas.
            type: DataTypes.INTEGER,
            // Obliga a proporcionar un valor; impide guardar NULL en ese campo.
            allowNull: false
        },
        zona: {
            // Campo de texto corto: por ejemplo nombre, usuario o apellido.
            type: DataTypes.STRING(50),
            allowNull: true
        },
        nacionalidad: {
            // Campo de texto corto: por ejemplo nombre, usuario o apellido.
            type: DataTypes.STRING(50),
            allowNull: true
        }
    });
    // Relaciones
    // Aquí se definen relaciones como hasOne, belongsTo o hasMany.
    Persona.associate = (models) => {
        // Persona 1:1 Usuario
        Persona.hasOne(models.Usuario, {
            foreignKey: "id_persona"
        });
        // Persona 1:1 Paciente
        Persona.hasOne(models.Paciente, {
            foreignKey: "id_persona"
        });
        // Persona 1:1 Profesional
        Persona.hasOne(models.Profesional, {
            foreignKey: "id_persona"
        });
    };
    // Devuelve el modelo para que otros archivos puedan realizar consultas con él.
    return Persona;
};
