// Carga las variables de entorno del archivo .env.
require("dotenv").config();

// Importa Sequelize para conectarnos a PostgreSQL.
const { Sequelize } = require("sequelize");

// Declara la variable que almacenará la conexión.
let sequelize;

// Comprueba si tenemos configurada una base de datos en Neon.
if (process.env.DATABASE_URL) {

    // Utiliza la dirección de conexión proporcionada por Neon.
    sequelize = new Sequelize(process.env.DATABASE_URL, {

        // Indica que nuestra base de datos es PostgreSQL.
        dialect: "postgres",

        // Evita mostrar las consultas SQL en la terminal.
        logging: false
    });

} else {

    // Si no tenemos DATABASE_URL, utiliza PostgreSQL local.
    sequelize = new Sequelize(
        "hospital",
        process.env.DB_USER,
        process.env.DB_PASSWORD,
        {
            host: process.env.DB_HOST || "localhost",
            dialect: "postgres",
            logging: false
        }
    );
}

// Exporta la conexión para utilizarla en los modelos.
module.exports = sequelize;