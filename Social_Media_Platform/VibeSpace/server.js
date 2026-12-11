require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const db = require('./src/database');
const authRoutes = require('./src/routes');

const app = express();
const PORT = process.env.PORT || 5000;
app.use(cors());
app.use(express.json({ limit: '1mb' }));
app.use(express.static(path.join(__dirname, 'public')));
app.use('/api', authRoutes);
app.get('/api/health', (_req, res) => res.json({ status: 'ok', app: 'VibeSpace' }));
app.get('*', (_req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));
app.listen(PORT, () => console.log(`\n✨ VibeSpace is running at http://localhost:${PORT}\n`));
