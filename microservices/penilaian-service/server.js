const express = require('express');
const { Pool } = require('pg');
const cors = require('cors');

const app = express();
const port = Number(process.env.PORT) || 3004;

app.use(cors());
app.use(express.json());

const pool = new Pool({
    user: process.env.DB_USER || 'postgres',
    host: process.env.DB_HOST || 'localhost',
    database: process.env.DB_NAME || 'penilaian_db',
    password: process.env.DB_PASSWORD,
    port: Number(process.env.DB_PORT) || 5437,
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
    console.log(`Penilaian Service berjalan di http://localhost:${port}`);
});