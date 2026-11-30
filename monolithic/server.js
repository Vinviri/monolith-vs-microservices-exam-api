require('dotenv').config();
const express = require('express');
const { Pool } = require('pg');
const cors = require('cors');

const app = express();
const port = Number(process.env.PORT) || 3000;

app.use(cors());
app.use(express.json());

const pool = new Pool({
    user: process.env.DB_USER || 'postgres',
    host: process.env.DB_HOST || 'localhost',
    database: process.env.DB_NAME || 'ujian_online',
    password: process.env.DB_PASSWORD,
    port: Number(process.env.DB_PORT) || 5433,
});

app.post('/api/auth/login', async (req, res) => {
    const { username, password } = req.body;
    try {
        const result = await pool.query(
            'SELECT id, username, nama_lengkap FROM users WHERE username = $1 AND password = $2',
            [username, password]
        );
        if (result.rows.length > 0) {
            res.json({ message: 'Login sukses', user: result.rows[0] });
        } else {
            res.status(401).json({ message: 'Username atau password salah' });
        }
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/users', async (req, res) => {
    const result = await pool.query('SELECT id, username FROM users');
    res.json(result.rows);
});

app.get('/api/soal', async (req, res) => {
    try {
        const result = await pool.query(
            'SELECT id, pertanyaan, pilihan_a, pilihan_b, pilihan_c, pilihan_d FROM bank_soal'
        );
        res.json({ jumlah_soal: result.rows.length, data: result.rows });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/ujian/submit', async (req, res) => {
    const { user_id, jawaban_array } = req.body;

    try {
        await pool.query('BEGIN');

        let skor = 0;

        for (let item of jawaban_array) {
            const soalRes = await pool.query('SELECT kunci_jawaban FROM bank_soal WHERE id = $1', [item.soal_id]);
            const kunci = soalRes.rows[0].kunci_jawaban;

            await pool.query(
                'INSERT INTO ujian (user_id, soal_id, jawaban_user) VALUES ($1, $2, $3)',
                [user_id, item.soal_id, item.jawaban_user]
            );

            if (item.jawaban_user.toUpperCase() === kunci.toUpperCase()) {
                skor += 50;
            }
        }

        await pool.query(
            'INSERT INTO penilaian (user_id, skor_total) VALUES ($1, $2)',
            [user_id, skor]
        );

        await pool.query('COMMIT');

        res.json({ message: 'Ujian berhasil disubmit!', skor_akhir: skor });
    } catch (err) {
        await pool.query('ROLLBACK');
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/penilaian/:user_id', async (req, res) => {
    const { user_id } = req.params;
    try {
        const result = await pool.query(
            'SELECT skor_total FROM penilaian WHERE user_id = $1 ORDER BY id DESC LIMIT 1',
            [user_id]
        );
        if (result.rows.length > 0) {
            res.json({ user_id: user_id, skor_terakhir: result.rows[0].skor_total });
        } else {
            res.status(404).json({ message: 'Nilai tidak ditemukan' });
        }
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.listen(port, () => {
    console.log(`Server Monolithic berjalan di http://localhost:${port}`);
    console.log(`Database terkoneksi di port ${pool.options.port}`);
});