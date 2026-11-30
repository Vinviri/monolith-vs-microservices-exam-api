const { Pool } = require('pg');

const pool = new Pool({
    user: process.env.DB_USER || 'postgres',
    host: process.env.DB_HOST || 'localhost',
    database: process.env.DB_NAME || 'soal_db',
    password: process.env.DB_PASSWORD,
    port: Number(process.env.DB_PORT) || 5435, // Pintu masuk khusus Soal
});

const setupDatabase = async () => {
    try {
        await pool.query('CREATE EXTENSION IF NOT EXISTS "uuid-ossp";');
        await pool.query(`
      CREATE TABLE IF NOT EXISTS bank_soal (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        pertanyaan TEXT NOT NULL,
        pilihan_a TEXT NOT NULL,
        pilihan_b TEXT NOT NULL,
        pilihan_c TEXT NOT NULL,
        pilihan_d TEXT NOT NULL,
        kunci_jawaban CHAR(1) NOT NULL
      );
    `);

        // Soal contoh hanya dimasukkan jika tabel masih kosong, supaya
        // menjalankan setup berulang (misalnya setiap docker compose up) tidak menggandakan soal.
        await pool.query(`
      INSERT INTO bank_soal (pertanyaan, pilihan_a, pilihan_b, pilihan_c, pilihan_d, kunci_jawaban)
      SELECT * FROM (VALUES
      ('Apa kepanjangan dari CPU?', 'Central Process Unit', 'Computer Personal Unit', 'Central Processing Unit', 'Central Processor Unit', 'C'),
      ('Protokol apa yang digunakan oleh REST API?', 'FTP', 'HTTP', 'SMTP', 'SSH', 'B')
      ) AS seed (pertanyaan, pilihan_a, pilihan_b, pilihan_c, pilihan_d, kunci_jawaban)
      WHERE NOT EXISTS (SELECT 1 FROM bank_soal)
    `);

        console.log('Tabel bank_soal berhasil dibuat di soal_db! ✅');
        process.exit(0);
    } catch (err) {
        console.error('Error:', err);
        process.exit(1);
    }
};

setupDatabase();