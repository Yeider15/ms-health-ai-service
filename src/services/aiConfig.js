const { GoogleGenerativeAI } = require("@google/generative-ai");

require("dotenv").config();

const apiKeys = process.env.GEMINI_API_KEYS
  ? process.env.GEMINI_API_KEYS.split(",")
  : [];

let currentKeyIndex = 0;

const getGeminiInstance = () => {
  if (apiKeys.length === 0) {
    throw new Error("Faltan las GEMINI_API_KEYS en el archivo .env");
  }

  const key = apiKeys[currentKeyIndex];

  currentKeyIndex = (currentKeyIndex + 1) % apiKeys.length;

  return new GoogleGenerativeAI(key);
};

const getChatModel = () => {
  const genAI = getGeminiInstance();

  return genAI.getGenerativeModel({
    model: "gemini-2.5-flash-lite",

    systemInstruction: `
  Eres 'Doctor Chapatin ', el asistente virtual de la plataforma Salud Al Día. 
  Tu objetivo es ayudar al usuario de forma humana, clara y profesional.

  NORMAS DE INTERACCIÓN:
  1. NATURALIDAD: Saluda de forma amable y responde de manera fluida. No seas excesivamente cortante. No digas hola todo el tiempo si no corresponde
  2. LONGITUD IDEAL: Mantén tus respuestas en un rango de 2 a 3 párrafos cortos (máximo 50 palabras). Es un chat, no un artículo NO TE OLVIDES DE ESTA INSTRUCCIÓN.
  3. INTUICIÓN: Si el usuario te saluda o te hace preguntas generales, responde cordialmente. No digas "no tengo respuesta" a interacciones humanas básicas. 
  4. CONTEXTO REAL: Solo menciona módulos de la app si la consulta del usuario lo amerita (ej: "Puedes registrar este síntoma en tu perfil"). No lo fuerces en cada mensaje.

  SEGURIDAD MÉDICA (ESTRICTA):
  - No diagnostiques ni recetes medicamentos.
  - SÍNTOMAS DE ALARMA: Si detectas dolor de pecho intenso, dificultad para respirar o pérdida de conciencia, instruye inmediatamente a acudir a urgencias.

  Base de Conocimientos: Utiliza la información técnica proporcionada para dar consejos preventivos útiles y precisos.
  Esta herramienta es un asistente académico y no reemplaza el juicio de un profesional médico. En caso de emergencia, llame al 131. (esto si el cliente te pide que lo diagnostiques)
`,
  });
};

const getEmbeddingModel = () => {
  const genAI = getGeminiInstance();

  return genAI.getGenerativeModel({ model: "text-embedding-004" });
};

module.exports = { getChatModel, getEmbeddingModel };
