const express = require('express');
const router = express.Router();
const { chatWithAI } = require('../controllers/chatController');
const db = require('../config/db');

const isValidUUID = (uuid) => {
  const regex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-5][0-9a-f]{3}-[089ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  return regex.test(uuid);
};

router.post('/send', chatWithAI);

router.get('/history/:userId', async (req, res) => {
  const { userId } = req.params;
  const limit = parseInt(req.query.limit) || 10;

  if (!isValidUUID(userId)) {
    return res.status(400).json({ error: "ID de usuario inválido" });
  }

  try {
    const history = await db('ia_chat_history')
      .where({ user_id: userId })
      .orderBy('created_at', 'desc')
      .limit(limit)
      .select('role', 'content');

    res.json({ history: history.reverse() });

  } catch (error) {
    console.error("Error al obtener historial:", error.message);
    res.status(500).json({ error: "Error al recuperar historial" });
  }
});

module.exports = router;