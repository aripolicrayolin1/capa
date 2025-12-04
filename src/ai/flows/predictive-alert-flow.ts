
'use server';
/**
 * @fileOverview Flow to analyze vital sign trends and predict potential issues.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';

const PredictiveAnalysisInputSchema = z.object({
  residentName: z.string(),
  logs: z.array(z.object({
    timestamp: z.string(),
    bloodPressure: z.string().optional(),
    heartRate: z.number().optional(),
    spo2: z.number().optional(),
    temperature: z.number().optional(),
    glucose: z.number().optional(),
  })),
});
export type PredictiveAnalysisInput = z.infer<typeof PredictiveAnalysisInputSchema>;

const PredictiveAnalysisOutputSchema = z.object({
  analysis: z.string().describe("A detailed analysis in Spanish of the vital sign trends over the last 7 days, highlighting any subtle but concerning patterns. If there are no concerns, state that the resident appears stable."),
  hasConcern: z.boolean().describe("Whether a potential future concern has been identified."),
  riskLevel: z.enum(['none', 'low', 'medium', 'high']).describe("The estimated risk level based on the trend analysis."),
});
export type PredictiveAnalysisOutput = z.infer<typeof PredictiveAnalysisOutputSchema>;


const predictiveAnalysisFlow = ai.defineFlow(
  {
    name: 'predictiveAnalysisFlow',
    inputSchema: PredictiveAnalysisInputSchema,
    outputSchema: PredictiveAnalysisOutputSchema,
  },
  async (input) => {

    const formattedLogs = input.logs.map(log => {
      const details = [
        log.bloodPressure && `TA: ${log.bloodPressure}`,
        log.heartRate && `FC: ${log.heartRate}`,
        log.spo2 && `SpO2: ${log.spo2}%`,
        log.temperature && `Temp: ${log.temperature}°C`,
        log.glucose && `Glucosa: ${log.glucose}mg/dL`,
      ].filter(Boolean).join(', ');
      return `Fecha: ${new Date(log.timestamp).toLocaleString('es-ES')}, Registros: ${details}`;
    }).join('\n');

    const prompt = `
      Eres un médico geriatra experto en análisis de datos clínicos. Tu tarea es analizar el historial de signos vitales de los últimos 7 días para el residente ${input.residentName}.

      No te centres en alertas de un solo día, sino en TENDENCIAS a lo largo del tiempo. Busca patrones sutiles que, aunque no sean una alerta inmediata, podrían indicar un problema de salud en desarrollo. Por ejemplo:
      - Una subida lenta pero constante de la presión arterial.
      - Una disminución gradual en la saturación de oxígeno.
      - Niveles de glucosa que tienden a aumentar con el tiempo.
      - Un incremento progresivo de la frecuencia cardíaca en reposo.

      Basado en tu análisis, determina si hay una preocupación potencial (hasConcern), estima un nivel de riesgo (riskLevel: none, low, medium, high), y proporciona un análisis detallado (analysis) explicando tus hallazgos de forma clara y profesional en español. Si todo parece estable, indícalo.

      Historial de Signos Vitales:
      ${formattedLogs}
    `;

    const { output } = await ai.generate({
      prompt: prompt,
      output: {
        schema: PredictiveAnalysisOutputSchema,
      }
    });

    return output!;
  }
);


export async function getPredictiveAnalysis(input: PredictiveAnalysisInput): Promise<PredictiveAnalysisOutput> {
  return await predictiveAnalysisFlow(input);
}
