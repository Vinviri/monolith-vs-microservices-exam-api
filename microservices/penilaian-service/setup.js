const { Pool } = require('pg');

const pool = new Pool({
    user: process.env.DB_USER || 'postgres',
    host: process.env.DB_HOST || 'localhost',
    database: process.env.DB_NAME || 'penilaian_db',
    password: process.env.DB_PASSWORD,
    port: Number(process.env.DB_PORT) || 5437, // Pintu masuk khusus Penilaian
});

const setupDatabase = async () => {
    try {
        await pool.query('CREATE EXTENSION IF NOT EXISTS "uuid-ossp";');

        await pool.query(`
      CREATE TABLE IF NOT EXISTS penilaian (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        user_id UUID NOT NULL,
        skor_total INTEGER NOT NULL
      );
    `);

        console.log('Tabel penilaian berhasil dibuat di penilaian_db! ✅');
        process.exit(0);
    } catch (err) {
        console.error('Error:', err);
        process.exit(1);
    }
};

setupDatabase();