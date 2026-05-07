import { Router } from 'express';
import { runAgent } from '../agent/agent.js';

const router = Router();

const UUID_V4_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

router.post('/agent', async (req, res) => {
  const { message, session_id } = req.body;

  if (!message || typeof message !== 'string' || message.trim() === '') {
    return res.status(400).json({ error: 'Campo "message" é obrigatório e deve ser uma string não vazia.' });
  }

  if (!session_id || !UUID_V4_REGEX.test(session_id)) {
    return res.status(400).json({ error: 'Campo "session_id" deve ser um UUID v4 válido.' });
  }

  try {
    const result = await runAgent({ message: message.trim(), session_id });
    return res.json({
      session_id,
      response: result.response,
      tool_calls_log: result.tool_calls_log
    });
  } catch (err) {
    console.error('[ShopMind] Erro no agente:', err);
    return res.status(500).json({ error: 'Erro interno ao processar a mensagem. Tente novamente.' });
  }
});

export default router;
