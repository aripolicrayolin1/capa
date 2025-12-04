

import { z } from 'zod';

export type UserRole = 'superadmin' | 'administrator' | 'doctor' | 'nurse';

// Define available modules that can be enabled/disabled for a center
export const availableModules = ['residents', 'staff', 'reports'] as const;
export type Module = typeof availableModules[number];

export interface Center {
  id: string;
  name: string;
  tagline: string;
  accessKey: string;
  password?: string;
  logoUrl?: string;
  loginImageUrl?: string;
  theme: {
    primaryColor: string;
    backgroundColor: string;
  };
  enabledModules: Module[]; // Array of enabled module keys
}

export interface User {
  id: string;
  username: string;
  password?: string; // Should not be sent to client
  role: UserRole;
  name: string;
  centerId?: string; // Which center the user belongs to
  cedula?: string;
  specialty?: string;
  imageUrl?: string;
}

export interface Resident {
  id: string;
  centerId: string; // Which center the resident belongs to
  personalInfo: {
    name: string;
    lastName: string;
    gender: 'Masculino' | 'Femenino';
    birthDate: string;
    admissionDate: string;
    dischargeDate?: string;
    dischargeReason?: 'Mejora' | 'Traslado a...' | 'Defunción';
    dischargeDetails?: string;
    weight?: number;
    area: 'Planta Baja' | 'Planta Alta' | 'Terraza';
    imageUrl?: string;
  };
  medicalInfo: {
    admissionDiagnosis: string;
    allergies: string;
    medicationHistory: string;
  };
  evolutionNote?: {
    lastUpdatedByDoctorId?: string;
    lastUpdatedByDoctorName?: string;
    lastUpdateDate?: string;
    subjetivo: string;
    objetivo: string;
    diagnosis: string;
    pronostico: string;
    tratamiento: string;
  };
}

export interface Prescription {
  id: string;
  residentId: string;
  doctorId: string;
  doctorName: string;
  medicationName: string;
  dose: string;
  frequency: string; // e.g., "Cada 8 horas", "Por la mañana"
  createdAt: string;
  startDate: string;
  endDate: string;
}

export interface MedicationLog {
  id: string;
  prescriptionId: string;
  residentId: string;
  nurseId: string;
  nurseName: string;
  timestamp: string;
  status: 'Administrado';
}

export interface Task {
  id: string;
  residentId: string;
  assignedBy: string; // User ID
  assignedTo: string; // User ID or "matutino", "vespertino", etc.
  description: string;
  isCompleted: boolean;
  createdAt: string;
  completedAt?: string;
}

export interface AuditLog {
    id: string;
    timestamp: string;
    userId: string;
    userName: string;
    action: string; // e.g., 'login', 'create_resident', 'update_medication'
    details: string; // e.g., "Resident 'Carlos Santana' was created."
}

export interface AreaManagement {
    id: 'planta_baja' | 'planta_alta' | 'terraza';
    name: 'Planta Baja' | 'Planta Alta' | 'Terraza';
    bedCount: number;
}


// Kept for backward compatibility and potential future use
export interface MedicalNote {
  id: string;
  residentId: string;
  doctorId: string;
  doctorName: string;
  date: string;
  subjetivo: string;
  objetivo: string;
  diagnosis: string;
  pronostico: string;
  tratamiento: string;
}

export interface VitalSignsLog {
  id: string;
  residentId: string;
  nurseId: string;
  nurseName: string;
  timestamp: string;
  shift: 'matutino' | 'vespertino' | 'nocturno';
  bloodPressure?: string;
  heartRate?: number;
  spo2?: number;
  temperature?: number;
  glucose?: number;
  status: 'normal' | 'atencion' | 'anormal';
}

export interface FeedingLog {
    id: string;
    residentId: string;
    nurseId: string;
    nurseName: string;
    timestamp: string;
    meal: 'desayuno' | 'hidratacion_1' | 'refrigerio' | 'comida' | 'hidratacion_2' | 'merienda';
    assistance: 'asistencia' | 'insistencia' | 'voluntariamente';
    percentageEaten: number;
}

export interface HygieneLog {
    id: string;
    residentId: string;
    nurseId: string;
    nurseName: string;
    timestamp: string;
    handWashing: boolean;
    oralHygiene: boolean;
    bath: boolean;
    clothingChange: boolean;
    diaperChange: number; // 1-5
    micturition: number; // 1-5
    evacuation: number; // 1-5
    deimpaction: number; // 1-5
}

export interface MoodLog {
    id: string;
    residentId: string;
    nurseId: string;
    nurseName: string;
    timestamp: string;
    mood: 'inquieto' | 'somnoliento' | 'tranquilo';
}

export interface TherapyLog {
    id: string;
    residentId: string;
    nurseId: string;
    nurseName: string;
    timestamp: string;
    therapyType: 'fisica' | 'cognitiva' | 'deambulacion';
    attended: boolean;
    shift?: 'matutino' | 'vespertino';
}

export interface ActivityLog {
    id: string;
    residentId: string;
    nurseId: string;
    nurseName: string;
    timestamp: string;
    activity: string; // visita, salida, consulta externa
}

export interface ObservationLog {
    id: string;
    residentId: string;
    nurseId: string;
    nurseName: string;
    timestamp: string;
    observation: string;
}

export interface BodyMapLog {
    id: string;
    residentId: string;
    nurseId: string;
    nurseName: string;
    timestamp: string;
    finding: string;
    view: 'front' | 'back';
    x: number; // Position percentage from left
    y: number; // Position percentage from top
}


// This type is kept for backward compatibility with old data structure.
// It is no longer actively used for new data but might be needed if old localStorage data exists.
export interface DailyLog {
  id: string;
  residentId: string;
  nurseId: string;
  nurseName: string;
  timestamp: string;
  vitalSigns?: string;
  feeding?: string;
  hygiene?: string;
  mood?: string;
  therapies?: string;
  familyVisits?: string;
  observations?: string;
  glucose?: number;
}

// AI Flow Schemas and Types
const AILogSchema = z.union([
  z.object({ type: z.literal('vital'), data: z.any() }),
  z.object({ type: z.literal('feeding'), data: z.any() }),
  z.object({ type: z.literal('hygiene'), data: z.any() }),
  z.object({ type: z.literal('mood'), data: z.any() }),
  z.object({ type: z.literal('therapy'), data: z.any() }),
  z.object({ type: z.literal('activity'), data: z.any() }),
  z.object({ type: z.literal('observation'), data: z.any() }),
]);

export const SummarizeLogsInputSchema = z.object({
  residentName: z.string().describe("The name of the resident."),
  logs: z.array(AILogSchema).describe("An array of all logs from the last 24 hours for the resident."),
});
export type SummarizeLogsInput = z.infer<typeof SummarizeLogsInputSchema>;

export const SummarizeLogsOutputSchema = z.object({
  summary: z.string().describe("A concise summary in Spanish of the resident's state based on the logs."),
});
export type SummarizeLogsOutput = z.infer<typeof SummarizeLogsOutputSchema>;

// Types for Predictive Analysis Flow
export const PredictiveAnalysisInputSchema = z.object({
  residentName: z.string(),
  logs: z.array(z.any()), // Simplified for now
});
export type PredictiveAnalysisInput = z.infer<typeof PredictiveAnalysisInputSchema>;

export const PredictiveAnalysisOutputSchema = z.object({
  analysis: z.string(),
  hasConcern: z.boolean(),
  riskLevel: z.enum(['none', 'low', 'medium', 'high']),
});
export type PredictiveAnalysisOutput = z.infer<typeof PredictiveAnalysisOutputSchema>;

// AI Tool Data Schema
export const ResidentDataSchema = z.object({
  id: z.string().optional(),
  name: z.string().optional(),
  lastName: z.string().optional(),
  allergies: z.string().optional(),
  admissionDiagnosis: z.string().optional(),
  prescriptions: z.array(z.object({
    medicationName: z.string(),
    dose: z.string(),
    frequency: z.string(),
    startDate: z.string(),
    endDate: z.string(),
  })).optional(),
  recentVitalSigns: z.array(z.any()).optional(),
  error: z.string().optional().describe("If the resident is not found, this field will contain an error message."),
});
export type ResidentData = z.infer<typeof ResidentDataSchema>;


// AI Query Assistant Types
export const QueryInputSchema = z.object({
  query: z.string(),
});
export type QueryInput = z.infer<typeof QueryInputSchema>;

export const QueryOutputSchema = z.object({
  answer: z.string(),
});
export type QueryOutput = z.infer<typeof QueryOutputSchema>;
