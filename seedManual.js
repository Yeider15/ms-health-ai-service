const db = require('./src/config/db');
const { textToVector } = require('./src/services/vectorService');

const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

const KNOWLEDGE_BASE = [
    {
        category: "Protocolo Cardiovascular (Minsal)",
        content: "CRITERIOS DE INGRESO AL PROGRAMA DE SALUD CARDIOVASCULAR (PSCV): 1) Hipertensión Arterial (HTA): Perfil de presión arterial con PAS >= 140 mmHg o PAD >= 90 mmHg. 2) Diabetes Mellitus: Glicemia en ayunas >= 126 mg/dl en 2 ocasiones o Glicemia >= 200 mg/dl al azar con síntomas. 3) Dislipidemia: Colesterol Total >= 240 mg/dl o LDL >= 160 mg/dl. 4) Antecedente de enfermedad cardiovascular ateroesclerótica (infarto, ACV)."
    },
    {
        category: "Protocolo Cardiovascular (Minsal)",
        content: "METAS DE COMPENSACIÓN TERAPÉUTICA: Meta general: < 140/90 mmHg. Meta en Diabéticos o Enfermedad Renal: < 130/80 mmHg. Meta Hemoglobina Glicosilada (HbA1c): < 7.0% (general) y < 8.0% (adulto mayor frágil). Meta Colesterol LDL: Riesgo Alto < 70 mg/dL, Moderado < 100 mg/dL, Bajo < 130 mg/dL."
    },
    {
        category: "Guía Clínica Diabetes",
        content: "ALGORITMO DE DIAGNÓSTICO DM2: Glicemia >= 200 mg/dL con síntomas clásicos = Diabetes. Glicemia ayunas >= 126 mg/dL (confirmar con segunda muestra) = Diabetes. Glicemia entre 100-125 mg/dL = Pre-diabetes (Glicemia de ayuno alterada)."
    },
    {
        category: "Guía Clínica Diabetes",
        content: "TRATAMIENTO INICIAL DM2: Cambios de Estilo de Vida (Dieta + Ejercicio) es el primer paso. Fármaco de primera elección: METFORMINA. Si hay síntomas severos o HbA1c > 9%, considerar inicio inmediato de Insulina."
    },
    {
        category: "Nutrición y Dieta",
        content: "MENSAJES CLAVES GUÍAS ALIMENTARIAS CHILE: 1) Evitar azúcar, dulces y jugos azucarados. 2) Comer 5 porciones de frutas y verduras al día. 3) Consumir lácteos bajos en grasa 3 veces al día. 4) Evitar frituras y alimentos con sellos 'ALTO EN'."
    },
    {
        category: "Nutrición y Dieta",
        content: "CONSEJOS ESPECÍFICOS: Comer pescado (horno/plancha) 2 veces por semana. Consumir legumbres 2 veces por semana. Tomar 6 a 8 vasos de agua al día para hidratación óptima."
    },
    {
        category: "Urgencia Vital y Banderas Rojas",
        content: "SIGNOS DE ALERTA PARA IR A URGENCIAS: 1) Dolor al pecho opresivo (sospecha infarto). 2) Dificultad para hablar o mover un lado del cuerpo (sospecha ACV). 3) Presión arterial >= 180/110 mmHg. 4) Glicemia < 70 mg/dL con sudoración fría y confusión."
    }
];

async function seedManual() {
    console.log("Iniciando Inyección Manual de Datos...");
    let successCount = 0;
    for (let i = 0; i < KNOWLEDGE_BASE.length; i++) {
        const item = KNOWLEDGE_BASE[i];
        try {
            const vector = await textToVector(item.content);
            const vectorString = `[${vector.join(',')}]`;
            await db.raw(
                `INSERT INTO medical_knowledge (content, category, embedding) VALUES (?, ?, ?::vector)`, 
                [item.content, item.category, vectorString]
            );
            console.log(`Insertado: ${item.category}`);
            successCount++;
            await sleep(1500);
        } catch (error) {
            console.error(`Error en dato ${i + 1}: ${error.message}`);
        }
    }
    console.log(`Finalizado: ${successCount} registros nuevos.`);
    process.exit(0);
}

seedManual();