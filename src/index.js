import 'dotenv/config';
import express from 'express';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import agentRoutes from './api/routes.js';

const __dirname = dirname(fileURLToPath(import.meta.url));

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: '1mb' }));

app.use(express.static(join(__dirname, 'public')));

app.get('/health', (req, res) => {
  res.json({ status: 'ok', agent: 'ShopMind', version: '1.0.0' });
});

app.use('/api', agentRoutes);

app.use((req, res) => {
  res.status(404).json({ error: 'Rota não encontrada.' });
});

app.use((err, req, res, next) => {
  console.error('[ShopMind] Erro não tratado:', err);
  res.status(500).json({ error: 'Erro interno do servidor.' });
});

app.listen(PORT, () => {
  console.log(`🛍️  ShopMind rodando em http://localhost:${PORT}`);
  console.log(`   POST /api/agent  — envie { message, session_id }`);
  console.log(`   GET  /health     — status do servidor`);
});
