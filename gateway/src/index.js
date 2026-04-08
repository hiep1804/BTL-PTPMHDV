const express = require('express');
const { createProxyMiddleware } = require('http-proxy-middleware');
const cors = require('cors');
const morgan = require('morgan');
const helmet = require('helmet');

const app = express();
const PORT = process.env.PORT || 8080;

app.use(helmet());
app.use(cors());
app.use(morgan('combined'));

app.get('/health', (req, res) => {
    res.status(200).json({ status: 'ok' });
});

// Routes that need /api stripped (user, booking, payment)
const rewriteServices = [
    { path: '/api/users',    target: 'http://user-service:5000' },
    { path: '/api/bookings', target: 'http://booking-service:5000' },
    { path: '/api/webhook',  target: 'http://payment-service:5001' },
];

for (const { path, target } of rewriteServices) {
    app.use(createProxyMiddleware({
        target,
        changeOrigin: true,
        pathFilter: path,
        pathRewrite: { '^/api': '' },
        on: {
            error: (err, req, res) => {
                console.error(`Proxy Error for ${path}:`, err.message);
                res.status(502).json({ message: 'Bad Gateway', error: err.message });
            }
        }
    }));
}

// Routes that pass through as-is (movie, cinema — they already have /api/v1 prefix)
const passthroughServices = [
    { path: '/api/v1/movies',    target: 'http://movie-service:5000' },
    { path: '/api/v1/cinemas',   target: 'http://cinema-service:5000' },
    { path: '/api/v1/showtimes', target: 'http://cinema-service:5000' },
    { path: '/api/payments',     target: 'http://payment-service:5000' },
];

for (const { path, target } of passthroughServices) {
    app.use(createProxyMiddleware({
        target,
        changeOrigin: true,
        pathFilter: path,
        on: {
            error: (err, req, res) => {
                console.error(`Proxy Error for ${path}:`, err.message);
                res.status(502).json({ message: 'Bad Gateway', error: err.message });
            }
        }
    }));
}

app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({ message: 'Internal Server Error in Gateway' });
});

app.listen(PORT, () => {
    console.log(`🚀 API Gateway is running on http://localhost:${PORT}`);
    console.log('Registered Routes:');
    for (const { path, target } of [...rewriteServices, ...passthroughServices]) {
        console.log(` - ${path} -> ${target}`);
    }
});
