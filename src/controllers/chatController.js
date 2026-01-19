const db = require('../config/db');
const { getChatModel } = require('../services/aiConfig');
const { searchMedicalContext } = require('../services/vectorService');

const isValidUUID = (uuid) => {
  const regex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-5][0-9a-f]{3}-[089ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  return regex.test(uuid);
};

const chatWithAI = async (req, res) => {
  const { userId, message } = req.body;

  if (!userId || !message) {
    return res.status(400).json({ error: "Faltan datos requeridos" });
  }

  if (!isValidUUID(userId)) {
    return res.status(400).json({ error: "UUID inválido" });
  }

  try {
    let patientData = "No disponible.";
    try {
      const userProfile = await db('profiles').where('id', userId).first();
      if (userProfile) {
        const record = await db('medical_records').where('user_id', userId).first();
        patientData = `Nombre: ${userProfile.first_names}. Enfermedades: ${record?.chronic_diseases || 'Ninguna'}. Alergias: ${record?.allergies || 'Ninguna'}.`;
      }
    } catch (e) {
      console.error("Error al recuperar perfil:", e.message);
    }

    const vectorContext = await searchMedicalContext(message);

    const recentHistory = await db('ia_chat_history')
      .where({ user_id: userId })
      .orderBy('created_at', 'desc')
      .orderBy('id', 'desc')
      .limit(10)
      .select('role', 'content');

    let historyArray = recentHistory.reverse();

    if (historyArray.length > 0 && historyArray[0].role === 'assistant') {
      historyArray.shift();
    }

    const formattedHistory = historyArray.map(h => ({
      role: h.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: h.content }],
    }));

    const chatModel = getChatModel();
    const chatSession = chatModel.startChat({
      history: formattedHistory,
    });

    const enrichedPrompt = `
      [CONTEXTO]
      PACIENTE: ${patientData}
      CONOCIMIENTO: ${vectorContext || "General"}
      
      [MENSAJE USUARIO]
      "${message}"
    `;

    const result = await chatSession.sendMessage(enrichedPrompt);
    const aiResponse = result.response.text();

    await db('ia_chat_history').insert({
      user_id: userId,
      role: 'user',
      content: message
    });

    await new Promise(resolve => setTimeout(resolve, 50));

    await db('ia_chat_history').insert({
      user_id: userId,
      role: 'assistant',
      content: aiResponse
    });

    res.json({ response: aiResponse });

  } catch (error) {
    console.error("Error en ChatController:", error.message);
    res.status(500).json({ error: "Error interno en el servicio de IA" });
  }
};

module.exports = { chatWithAI };