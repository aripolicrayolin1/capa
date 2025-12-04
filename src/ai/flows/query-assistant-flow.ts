
'use server';
/**
 * @fileOverview A quick query assistant chatbot flow.
 * This flow uses tools to answer natural language questions about residents.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';
import { getResidentByName, getMedicalInfo, getPrescriptions, getRecentVitalSigns } from '@/lib/ai-tools';
import type { QueryInput, QueryOutput } from '@/lib/types';
import { QueryInputSchema, QueryOutputSchema } from '@/lib/types';


// Define the tools that the AI can use.
const getResidentByNameTool = ai.defineTool(
    {
        name: 'getResidentByName',
        description: 'Get the basic information (including ID) for a resident by their full name. This is the first step for any query.',
        inputSchema: z.object({ fullName: z.string().describe("The full name of the resident.") }),
        outputSchema: z.object({ id: z.string().optional(), error: z.string().optional() }),
    },
    async (input) => getResidentByName(input.fullName)
);

const getMedicalInfoTool = ai.defineTool(
    {
        name: 'getMedicalInfo',
        description: 'Get medical information like allergies and admission diagnosis for a resident using their ID.',
        inputSchema: z.object({ residentId: z.string() }),
        outputSchema: z.object({ allergies: z.string(), admissionDiagnosis: z.string() }),
    },
    async (input) => getMedicalInfo(input.residentId)
);

const getPrescriptionsTool = ai.defineTool(
    {
        name: 'getPrescriptions',
        description: 'Get the list of prescribed medications for a resident using their ID.',
        inputSchema: z.object({ residentId: z.string() }),
        outputSchema: z.array(z.object({
            medicationName: z.string().optional(),
            dose: z.string().optional(),
            frequency: z.string().optional()
        })),
    },
    async (input) => getPrescriptions(input.residentId)
);

const getRecentVitalSignsTool = ai.defineTool(
    {
        name: 'getRecentVitalSigns',
        description: 'Get recent vital signs for a resident using their ID.',
        inputSchema: z.object({ residentId: z.string() }),
        outputSchema: z.array(z.any()), // Keeping it simple for now
    },
    async (input) => getRecentVitalSigns(input.residentId)
);


// Define the main flow for the query assistant
const queryAssistantFlow = ai.defineFlow(
  {
    name: 'queryAssistantFlow',
    inputSchema: QueryInputSchema,
    outputSchema: QueryOutputSchema,
  },
  async (input) => {
    try {
        const { output } = await ai.generate({
            prompt: `
                Eres un asistente virtual experto en el sistema de gestión de residencias de ancianos.
                Tu tarea es responder a las preguntas del usuario sobre los residentes utilizando las herramientas disponibles de forma eficiente.
                Sé conciso, profesional y responde siempre en español.
                
                No inventes información. Basa tus respuestas únicamente en los datos que te proporcionan las herramientas.

                Si la herramienta 'getResidentByName' devuelve un error, informa amablemente al usuario de que no se encontró el residente y no intentes usar otras herramientas.

                Pregunta del usuario: "${input.query}"
            `,
            tools: [getResidentByNameTool, getMedicalInfoTool, getPrescriptionsTool, getRecentVitalSignsTool],
            output: {
                schema: QueryOutputSchema,
            }
        });

        if (!output) {
          return { answer: 'Lo siento, no pude procesar una respuesta en este momento. Por favor, intenta de nuevo.' };
        }

        return output;
    } catch (error) {
        console.error("Error in queryAssistantFlow:", error);
        return { answer: 'Ocurrió un error al contactar al asistente de IA. Por favor, revisa la configuración y vuelve a intentarlo.' };
    }
  }
);

// Expose the flow to the application
export async function getQueryAnswer(input: QueryInput): Promise<QueryOutput> {
  return await queryAssistantFlow(input);
}
