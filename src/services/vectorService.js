const db = require('../config/db');
const { getEmbeddingModel } = require('./aiConfig');

const textToVector = async (text) => {
  try {
    const model = getEmbeddingModel();
    const result = await model.embedContent(text);
    return result.embedding.values;
  } catch (error) {
    console.error("Error en Google Embeddings (Posible cuota agotada):", error.message);
    throw new Error("GOOGLE_QUOTA_REACHED");
  }
};

const searchMedicalContext = async (queryText) => {
  try {
    const vector = await textToVector(queryText);
    const vectorString = `[${vector.join(',')}]`;

    const { rows } = await db.raw(
      `SELECT content, category, 1 - (embedding <=> ?) as similarity 
       FROM medical_knowledge 
       WHERE 1 - (embedding <=> ?) > 0.5 
       ORDER BY similarity DESC 
       LIMIT 3`,
      [vectorString, vectorString]
    );

    if (rows.length === 0) return "";
    
    return rows.map(r => `[${r.category}]: ${r.content}`).join("\n");

  } catch (error) {
    console.warn("Búsqueda RAG omitida: Respondiendo sin contexto de base de datos.");
    return "";
  }
};

module.exports = { searchMedicalContext, textToVector };