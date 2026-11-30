const express = require('express');
const { Pool } = require('pg');
const cors = require('cors');

const app = express();
const port = Number(process.env.PORT) || 3002;

app.use(cors());
app.use(express.json());

const pool = new Pool({
    user: process.env.DB_USER || 'postgres',
    host: process.env.DB_HOST || 'localhost',
    database: process.env.DB_NAME || 'soal_db',
    password: process.env.DB_PASSWORD,
    port: Number(process.env.DB_PORT) || 5435,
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

app.listen(port, () => {
    console.log(`Soal Service berjalan di http://localhost:${port}`);
});