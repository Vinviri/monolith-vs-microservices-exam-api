const express = require('express');
const cors = require('cors');
const { createProxyMiddleware } = require('http-proxy-middleware');

const app = express();
const port = Number(process.env.PORT) || 3000;

app.use(cors());

const proxyConfig = (target) => ({
    target,
    changeOrigin: true,
    pathRewrite: (path, req) => req.originalUrl
});

app.use('/api/auth', createProxyMiddleware(proxyConfig(process.env.AUTH_SERVICE_URL || 'http://localhost:3001')));
app.use('/api/soal', createProxyMiddleware(proxyConfig(process.env.SOAL_SERVICE_URL || 'http://localhost:3002')));
app.use('/api/ujian', createProxyMiddleware(proxyConfig(process.env.UJIAN_SERVICE_URL || 'http://localhost:3003')));
app.use('/api/penilaian', createProxyMiddleware(proxyConfig(process.env.PENILAIAN_SERVICE_URL || 'http://localhost:3004')));

app.listen(port, () => {
    console.log(`API Gateway (Pintu Utama) SIAP di http://localhost:${port}`);
});