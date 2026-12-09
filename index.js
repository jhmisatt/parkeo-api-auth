// Importación de dependencias principales
const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const db = require('./db');

// Inicialización de la aplicación Express
const app = express();
const PUERTO = 3000;

// Middlewares para habilitar CORS y procesar peticiones en formato JSON
app.use(cors());
app.use(express.json());

/**
 * SERVICIO 1: REGISTRO DE USUARIOS
 * Método: POST
 * Ruta: /api/registro
 * Descripción: Recibe nombre_completo, usuario y contrasena; valida los datos
 * y registra un nuevo usuario en la base de datos de Parkeo.
 */
app.post('/api/registro', async (req, res) => {
    // Extraer los datos enviados en el cuerpo (body) de la petición
    const { nombre_completo, usuario, contrasena, rol } = req.body;

    // Validación 1: Verificar que no existan campos obligatorios vacíos
    if (!nombre_completo || !usuario || !contrasena) {
        return res.status(400).json({
            estado: 'error',
            mensaje: 'Todos los campos (nombre_completo, usuario, contrasena) son obligatorios.'
        });
    }

    // Validación 2: Verificar longitud mínima de la contraseña
    if (contrasena.length < 4) {
        return res.status(400).json({
            estado: 'error',
            mensaje: 'La contraseña debe tener al menos 4 caracteres.'
        });
    }

    try {
        // Validación 3: Consultar si el nombre de usuario ya está registrado
        const sqlVerificar = 'SELECT id_usuario FROM usuarios WHERE usuario = ?';
        db.query(sqlVerificar, [usuario.trim()], async (err, resultados) => {
            if (err) {
                return res.status(500).json({
                    estado: 'error',
                    mensaje: 'Error interno al consultar la base de datos.'
                });
            }

            // Si el arreglo tiene registros, el usuario ya existe
            if (resultados.length > 0) {
                return res.status(409).json({
                    estado: 'error',
                    mensaje: 'El nombre de usuario ya se encuentra registrado en Parkeo.'
                });
            }

            // Encriptar la contraseña antes de guardarla por seguridad
            const salt = await bcrypt.genSalt(10);
            const contrasenaEncriptada = await bcrypt.hash(contrasena, salt);

            // Definir el rol por defecto si no se envía en la petición
            const rolUsuario = rol || 'conductor';

            // Consulta SQL parametrizada para insertar el nuevo usuario
            const sqlInsertar = 'INSERT INTO usuarios (nombre_completo, usuario, contrasena, rol) VALUES (?, ?, ?, ?)';
            db.query(
                sqlInsertar,
                [nombre_completo.trim(), usuario.trim(), contrasenaEncriptada, rolUsuario],
                (errInsert, resultadoInsert) => {
                    if (errInsert) {
                        return res.status(500).json({
                            estado: 'error',
                            mensaje: 'Error al registrar el usuario en la base de datos.'
                        });
                    }

                    // Respuesta exitosa de creación de recurso (HTTP 201)
                    return res.status(201).json({
                        estado: 'ok',
                        mensaje: 'Registro exitoso. Usuario creado en Parkeo.',
                        datos: {
                            id_usuario: resultadoInsert.insertId,
                            nombre_completo: nombre_completo.trim(),
                            usuario: usuario.trim(),
                            rol: rolUsuario
                        }
                    });
                }
            );
        });
    } catch (error) {
        return res.status(500).json({
            estado: 'error',
            mensaje: 'Error inesperado en el servidor durante el registro.'
        });
    }
});

/**
 * SERVICIO 2: INICIO DE SESIÓN (AUTENTICACIÓN)
 * Método: POST
 * Ruta: /api/login
 * Descripción: Recibe usuario y contrasena. Si las credenciales son válidas,
 * devuelve "Autenticación satisfactoria"; de lo contrario, "Error en la autenticación".
 */
app.post('/api/login', (req, res) => {
    // Extraer usuario y contraseña enviados en la petición
    const { usuario, contrasena } = req.body;

    // Validación 1: Comprobar que se enviaron ambos parámetros
    if (!usuario || !contrasena) {
        return res.status(400).json({
            estado: 'error',
            mensaje: 'Error en la autenticación: debe ingresar usuario y contraseña.'
        });
    }

    // Consultar el usuario en la base de datos
    const sqlBuscar = 'SELECT id_usuario, nombre_completo, usuario, contrasena, rol FROM usuarios WHERE usuario = ?';
    db.query(sqlBuscar, [usuario.trim()], async (err, resultados) => {
        if (err) {
            return res.status(500).json({
                estado: 'error',
                mensaje: 'Error interno al verificar las credenciales.'
            });
        }

        // Validación 2: Si no se encuentra ningún usuario con ese nombre
        if (resultados.length === 0) {
            return res.status(401).json({
                estado: 'error',
                mensaje: 'Error en la autenticación'
            });
        }

        const usuarioEncontrado = resultados[0];

        // Validación 3: Comparar la contraseña ingresada contra el hash almacenado
        const contrasenaValida = await bcrypt.compare(contrasena, usuarioEncontrado.contrasena);

        if (!contrasenaValida) {
            // Contraseña incorrecta: devolver mensaje de error solicitado
            return res.status(401).json({
                estado: 'error',
                mensaje: 'Error en la autenticación'
            });
        }

        // Credenciales correctas: devolver mensaje de autenticación satisfactoria
        return res.status(200).json({
            estado: 'ok',
            mensaje: 'Autenticación satisfactoria',
            usuario: {
                id_usuario: usuarioEncontrado.id_usuario,
                nombre_completo: usuarioEncontrado.nombre_completo,
                usuario: usuarioEncontrado.usuario,
                rol: usuarioEncontrado.rol
            }
        });
    });
});

// Iniciar el servidor HTTP en el puerto configurado
app.listen(PUERTO, () => {
    console.log(`Servidor API de Parkeo ejecutándose en http://localhost:${PUERTO}`);
});