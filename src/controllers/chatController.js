const db = require('../config/db');
const { getChatModel } = require('../services/aiConfig');
const { searchMedicalContext } = require('../services/vectorService');

const isValidUUID = (uuid) => {
  const regex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-5][0-9a-f]{3}-[089ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  return regex.test(uuid);
};

const formatBiometric = (record) => {
  const type = record.type ? record.type.toLowerCase() : 'medida';
  const val1 = record.value_1;
  const val2 = record.value_2; 
  
  const fecha = new Date(record.created_at).toLocaleString('es-CL', { 
    timeZone: 'America/Santiago',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });

  if (type === 'blood_pressure' || type === 'presión' || type === 'presion') {
    return `Presión: ${val1}/${val2 || '?'} mmHg (${fecha})`;
  } else if (type === 'glucose' || type === 'glucosa') {
    return `Glucosa: ${val1} mg/dL (${fecha})`;
  } else {
    return `${record.type}: ${val1} ${val2 ? '/ ' + val2 : ''} (${fecha})`;
  }
};

const chatWithAI = async (req, res) => {
  const { userId, message } = req.body;

  if (!userId || !message) return res.status(400).json({ error: "Faltan datos" });
  if (!isValidUUID(userId)) return res.status(400).json({ error: "UUID inválido" });

  try {
    let patientSummary = "Datos no disponibles.";
    
    try {
      const profile = await db('profiles').where('id', userId).first();
      const record = await db('medical_records').where('user_id', userId).first();
      
      const biometrics = await db('biometrics_history')
        .where('user_id', userId)
        .orderBy('created_at', 'desc')
        .limit(5);

      const bioList = biometrics.length > 0 
        ? biometrics.map(b => formatBiometric(b)).join('. ')
        : "Sin registros de glucosa/presión recientes.";

      const peso = record?.initial_weight ? `${record.initial_weight} kg` : 'Desconocido';
      const altura = record?.height ? `${record.height} cm` : 'Desconocida';
      const sangre = record?.blood_type || 'Desconocido';
      
      let imcData = "";
      if (record?.initial_weight && record?.height) {
         const metros = record.height / 100;
         const imc = (record.initial_weight / (metros * metros)).toFixed(1);
         imcData = ` (IMC Calculado: ${imc})`;
      }

      patientSummary = `
        - Nombre: ${profile?.first_names || 'Usuario'}.
        - Ficha Física: Peso ${peso}, Altura ${altura}${imcData}.
        - Tipo de Sangre: ${sangre}.
        - Enfermedades Crónicas: ${record?.chronic_diseases || 'Ninguna'}.
        - Alergias: ${record?.allergies || 'Ninguna'}.
        - ÚLTIMAS MEDICIONES: ${bioList}.
      `;
      
    } catch (e) {
      console.error("Error al leer base de datos:", e.message);
    }

    const vectorContext = await searchMedicalContext(message);

    const recentHistory = await db('ia_chat_history')
      .where({ user_id: userId })
      .orderBy('created_at', 'desc')
      .limit(10)
      .select('role', 'content');

    const formattedHistory = recentHistory.reverse().map(h => ({
      role: h.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: h.content }],
    }));

    const chatModel = getChatModel();
    const chatSession = chatModel.startChat({ history: formattedHistory });

    const enrichedPrompt = `
      [HISTORIAL CLÍNICO DEL PACIENTE]
      ${patientSummary}

      [GUÍAS TÉCNICAS (MINSAL)]
      ${vectorContext || "Usar criterio clínico general preventivo."}

      [CONSULTA DEL USUARIO]
      "${message}"
    `;

    const result = await chatSession.sendMessage(enrichedPrompt);
    const aiResponse = result.response.text();

    await db('ia_chat_history').insert({ user_id: userId, role: 'user', content: message });
    await new Promise(r => setTimeout(r, 50)); 
    await db('ia_chat_history').insert({ user_id: userId, role: 'assistant', content: aiResponse });

    res.json({ response: aiResponse });

  } catch (error) {
    console.error("Error crítico:", error.message);
    res.status(500).json({ error: "El Doctor Chapatín no está disponible ahora." });
  }
};

module.exports = { chatWithAI };