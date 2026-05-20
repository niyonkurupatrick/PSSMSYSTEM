const mysql = require('mysql2');
require('dotenv').config();

const pool = mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASS,
    database: process.env.DB_NAME,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

// THIS PART IS KEY: It tests the connection right away
pool.getConnection((err, connection) => {
    if (err) {
        console.error('❌ Database Connection Failed! Error:', err.message);
    } else {
        console.log('✅ MySQL Connected to PSSMS Database!');
        connection.release();
    }
});

module.exports = pool.promise();