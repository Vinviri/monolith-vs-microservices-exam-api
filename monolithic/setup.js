require('dotenv').config();
const { Pool } = require('pg');

const pool = new Pool({
    user: process.env.DB_USER || 'postgres',
    host: process.env.DB_HOST || 'localhost',
    database: process.env.DB_NAME || 'ujian_online',
    password: process.env.DB_PASSWORD,
    port: Number(process.env.DB_PORT) || 5433,
});

const setupDatabase = async () => {
    if (!process.env.SEED_USER_PASSWORD) {
        console.error('SEED_USER_PASSWORD belum diisi. Salin .env.example menjadi .env lalu isi nilainya.');
        process.exit(1);
    }
    try {
        console.log('Memulai kuli bangunan tabel... 🏗️');

        // Mengaktifkan fitur UUID (Primary Key acak) bawaan PostgreSQL
        await pool.query('CREATE EXTENSION IF NOT EXISTS "uuid-ossp";');

        // 1. Buat Tabel users
        await pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        username VARCHAR(50) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        nama_lengkap VARCHAR(100) NOT NULL
      );
    `);

        // 2. Buat Tabel bank_soal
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

        // 3. Buat Tabel ujian
        await pool.query(`
      CREATE TABLE IF NOT EXISTS ujian (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        user_id UUID REFERENCES users(id),
        soal_id UUID REFERENCES bank_soal(id),
        jawaban_user CHAR(1) NOT NULL
      );
    `);

        // 4. Buat Tabel penilaian
        await pool.query(`
      CREATE TABLE IF NOT EXISTS penilaian (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        user_id UUID REFERENCES users(id),
        skor_total INTEGER NOT NULL
      );
    `);
        console.log('Semua tabel (users, bank_soal, ujian, penilaian) berhasil dibangun! ✅');

        // 5. Masukkan Data Dummy untuk Bahan Tes
        console.log('Memasukkan data mahasiswa dan soal perdana... 💉');

        await pool.query(`
      INSERT INTO users (username, password, nama_lengkap)
      VALUES ('rafisatria', $1, 'Rafi Satria Pradana')
      ON CONFLICT (username) DO NOTHING;
    `, [process.env.SEED_USER_PASSWORD]);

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

        console.log('Suntik data selesai! Database siap tempur! 🚀');
        process.exit(0);

    } catch (err) {
        console.error('Ada yang error nih pas bikin tabel ❌', err);
        process.exit(1);
    }
};

setupDatabase();