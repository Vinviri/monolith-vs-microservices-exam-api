const { Pool } = require('pg');

const pool = new Pool({
    user: process.env.DB_USER || 'postgres',
    host: process.env.DB_HOST || 'localhost',
    database: process.env.DB_NAME || 'ujian_db',
    password: process.env.DB_PASSWORD,
    port: Number(process.env.DB_PORT) || 5436, // Pintu masuk khusus Ujian
});

const setupDatabase = async () => {
    try {
        await pool.query('CREATE EXTENSION IF NOT EXISTS "uuid-ossp";');

        // Perhatikan: Tidak ada "REFERENCES" di sini karena beda database!
        await pool.query(`
      CREATE TABLE IF NOT EXISTS ujian (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        user_id UUID NOT NULL,
        soal_id UUID NOT NULL,
        jawaban_user CHAR(1) NOT NULL
      );
    `);

        console.log('Tabel ujian berhasil dibuat di ujian_db! ✅');
        process.exit(0);
    } catch (err) {
        console.error('Error:', err);
        process.exit(1);
    }
};

setupDatabase();