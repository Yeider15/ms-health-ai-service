const db = require('./src/config/db');
const { textToVector } = require('./src/services/vectorService');

const dataToSeed = [
  {
    category: "Primeros Auxilios",
    content: "En caso de quemaduras leves, lave con agua fría por 10 minutos. No aplique pomadas ni hielo directo."
  },
  {
    category: "Prevención Lumbar",
    content: "Para evitar dolores de espalda, mantenga la espalda recta al sentarse y doble las rodillas al levantar objetos pesados."
  },
  {
    category: "Alertas Médicas",
    content: "Un dolor intenso y opresivo en el pecho que se irradia al brazo izquierdo es un síntoma de alarma cardíaca."
  }
];

const seed = async () => {
  console.log("Iniciando carga de conocimiento médico...");

  for (const item of dataToSeed) {
    try {
      console.log(`Procesando categoría: ${item.category}`);
      
      const vector = await textToVector(item.content);
      const vectorString = `[${vector.join(',')}]`;

      await db.raw(
        `INSERT INTO medical_knowledge (content, category, embedding) 
         VALUES (?, ?, ?::vector)`, 
        [item.content, item.category, vectorString]
      );

    } catch (error) {
      console.error(`Error en categoría ${item.category}:`, error.message);
    }
  }

  console.log("Proceso de carga finalizado.");
  process.exit();
};

seed();