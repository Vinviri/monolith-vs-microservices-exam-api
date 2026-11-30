const { Pool } = require('pg');

const pool = new Pool({
    user: process.env.DB_USER || 'postgres',
    host: process.env.DB_HOST || 'localhost',
    database: process.env.DB_NAME || 'auth_db', // Nama database khusus Auth
    password: process.env.DB_PASSWORD,
    port: Number(process.env.DB_PORT) || 5434, // Pintu masuk khusus Auth
});

const setupDatabase = async () => {
    if (!process.env.SEED_USER_PASSWORD) {
        console.error('SEED_USER_PASSWORD belum diisi. Salin .env.example menjadi .env lalu isi nilainya.');
        process.exit(1);
    }
    try {
        await pool.query('CREATE EXTENSION IF NOT EXISTS "uuid-ossp";');
        await pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        username VARCHAR(50) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        nama_lengkap VARCHAR(100) NOT NULL
      );
    `);

        await pool.query(`
      INSERT INTO users (username, password, nama_lengkap) 
      VALUES ('rafisatria', $1, 'Rafi Satria Pradana')
      ON CONFLICT (username) DO NOTHING;
    `, [process.env.SEED_USER_PASSWORD]);

        console.log('Tabel users berhasil dibuat di auth_db! ✅');
        process.exit(0);
    } catch (err) {
        console.error('Error:', err);
        process.exit(1);
    }
};

setupDatabase();