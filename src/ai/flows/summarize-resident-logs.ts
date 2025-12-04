
'use server';
/**
 * @fileOverview Flow to summarize resident's daily logs.
 */

import { ai } from '@/ai/genkit';
import { SummarizeLogsOutputSchema } from '@/lib/types';
import type { SummarizeLogsInput, SummarizeLogsOutput } from '@/lib/types';


const summarizeLogsFlow = ai.defineFlow(
  {
    name: 'summarizeLogsFlow',
    // Input schema is implicitly handled by the prompt, no need to define it here
    outputSchema: SummarizeLogsOutputSchema,
  },
  async (input: SummarizeLogsInput) => {

    const formattedLogs = input.logs.map(log => {
      // Stringify the data part of each log for the prompt
      return `Tipo de Registro: ${log.type}, Datos: ${JSON.stringify(log.data)}`;
    }).join('\n');

    const prompt = `
      Eres un asistente médico experto en geriatría. Tu tarea es analizar los siguientes registros de las últimas 24 horas para el residente ${input.residentName} y generar un resumen conciso y claro en español.

      Debes destacar cualquier anomalía, cambios significativos en el estado de ánimo, ingesta de alimentos, o signos vitales que requieran atención. Si no hay nada fuera de lo normal, indícalo.

      Registros:
      ${formattedLogs}

      Por favor, proporciona un resumen profesional y fácil de entender.
    `;

    const { output } = await ai.generate({
      prompt: prompt,
      output: {
        schema: SummarizeLogsOutputSchema,
      }
    });

    return output!;
  }
);


export async function getSummary(input: SummarizeLogsInput): Promise<SummarizeLogsOutput> {
  return await summarizeLogsFlow(input);
}
