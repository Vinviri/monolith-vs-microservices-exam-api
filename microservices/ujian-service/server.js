const express = require('express');
const { Pool } = require('pg');
const cors = require('cors');

const app = express();
const port = Number(process.env.PORT) || 3003;

app.use(cors());
app.use(express.json());

const pool = new Pool({
    user: process.env.DB_USER || 'postgres',
    host: process.env.DB_HOST || 'localhost',
    database: process.env.DB_NAME || 'ujian_db',
    password: process.env.DB_PASSWORD,
    port: Number(process.env.DB_PORT) || 5436,
});

app.post('/api/ujian/submit', async (req, res) => {
    const { user_id, jawaban_array } = req.body;

    try {
        await pool.query('BEGIN');
        for (let item of jawaban_array) {
            await pool.query(
                'INSERT INTO ujian (user_id, soal_id, jawaban_user) VALUES ($1, $2, $3)',
                [user_id, item.soal_id, item.jawaban_user]
            );
        }

        await pool.query('COMMIT');

        res.json({ message: 'Semua jawaban berhasil direkam oleh Ujian Service!' });
    } catch (err) {
        await pool.query('ROLLBACK');
        res.status(500).json({ error: err.message });
    }
});

app.listen(port, () => {
    console.log(`Ujian Service berjalan di http://localhost:${port}`);
});