// Importación del módulo mysql2 para gestionar la conexión con la base de datos
const mysql = require('mysql2');

// Configuración de parámetros de conexión hacia MySQL local (XAMPP / Workbench)
const conexion = mysql.createConnection({
    host: 'localhost',      // Servidor de base de datos local
    user: 'root',           // Usuario
    password: '',           // Contraseña
    database: 'parkeo_db'   // Nombre de la base de datos
});

// Establecer la conexión y verificar si existen errores
conexion.connect((error) => {
    if (error) {
        console.error('Error al conectar con la base de datos parkeo_db:', error.message);
        return;
    }
    console.log('Conexión exitosa a la base de datos MySQL (parkeo_db).');
});

// Exportar la conexión para utilizarla en los servicios web
module.exports = conexion;