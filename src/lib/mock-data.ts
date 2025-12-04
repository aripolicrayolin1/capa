

import type { User, Resident, MedicalNote, DailyLog, AreaManagement, Center, Module, Prescription, VitalSignsLog } from '@/lib/types';

// This file provides initial mock data.
// When connected to a real API, this data will be replaced by live data from the database.
// However, it can be useful for initial development or as a fallback.

const defaultModules: Module[] = ['residents', 'staff', 'reports'];

export const centers: Center[] = [
  {
    id: 'center1',
    name: 'C.A.P.A A.C',
    tagline: 'Calidad y Dignidad a la Edad',
    logoUrl: '/logo-icon.png',
    loginImageUrl: 'https://images.unsplash.com/photo-1593165272658-59b73c4f73c6?q=80&w=1974&auto=format&fit=crop',
    accessKey: 'capa',
    password: 'password',
    theme: {
      primaryColor: '#0F1F45',
      backgroundColor: '#FFFFFF',
    },
    enabledModules: defaultModules,
  }
];

export const users: User[] = [
  { id: 'superadmin1', username: 'superadmin', password: 'superadmin', role: 'superadmin', name: 'Super Admin' },
  { id: 'admin1', username: 'admin', password: 'password', role: 'administrator', name: 'Admin C.A.P.A', centerId: 'center1' },
  { id: 'doc1', username: 'doctor', password: 'password', role: 'doctor', name: 'Dr. Alejandro G.', cedula: '123456', specialty: 'Geriatría', centerId: 'center1' },
  { id: 'nurse1', username: 'enfermera', password: 'password', role: 'nurse', name: 'Enf. Sofía L.', centerId: 'center1' },
  { id: 'doc2', username: 'dr.martinez', password: 'password', role: 'doctor', name: 'Dra. Isabel Martinez', cedula: '654321', specialty: 'Cardiología', centerId: 'center1' },
  { id: 'nurse2', username: 'enf.perez', password: 'password', role: 'nurse', name: 'Enf. Carlos Perez', centerId: 'center1' },
];

export const residents: Resident[] = [
  {
    id: 'res1',
    centerId: 'center1',
    personalInfo: {
      name: 'Carlos',
      lastName: 'Santana',
      gender: 'Masculino',
      birthDate: '1946-07-20',
      admissionDate: '2022-01-15',
      area: 'Planta Alta',
    },
    medicalInfo: {
      admissionDiagnosis: 'Hipertensión, Diabetes Tipo 2',
      allergies: 'Penicilina',
      medicationHistory: 'Losartán 50mg, Metformina 850mg',
    },
    evolutionNote: {
        lastUpdateDate: '2023-10-26T10:00:00Z',
        lastUpdatedByDoctorId: 'doc1',
        lastUpdatedByDoctorName: 'Dr. Alejandro G.',
        subjetivo: 'Paciente refiere sentirse bien, sin mareos ni fatiga. Sigue su dieta y tratamiento de forma regular.',
        objetivo: 'TA 130/80, FC 72, Sat 98%, Temp 36.5°C. Sin edemas. Buena coloración de piel.',
        diagnosis: 'Control de Hipertensión',
        pronostico: 'Favorable, se espera mantener la estabilidad con el tratamiento actual.',
        tratamiento: 'Continuar con Losartán 50mg cada 24 horas. Cita en 30 días.'
    }
  },
  {
    id: 'res2',
    centerId: 'center1',
    personalInfo: {
      name: 'Elena',
      lastName: 'Rodriguez',
      gender: 'Femenino',
      birthDate: '1942-03-10',
      admissionDate: '2021-11-20',
      area: 'Planta Baja',
    },
    medicalInfo: {
      admissionDiagnosis: 'Artritis reumatoide',
      allergies: 'Ninguna conocida',
      medicationHistory: 'Metotrexato, Analgésicos',
    },
    evolutionNote: {
        lastUpdateDate: '2023-10-25T11:30:00Z',
        lastUpdatedByDoctorId: 'doc2',
        lastUpdatedByDoctorName: 'Dra. Isabel Martinez',
        subjetivo: 'Paciente refiere dolor moderado en articulaciones de las manos, especialmente por la mañana.',
        objetivo: 'Leve inflamación y eritema en articulaciones interfalángicas proximales. Movilidad limitada por dolor.',
        diagnosis: 'Seguimiento de Artritis',
        pronostico: 'Reservado a evolución, se espera mejoría con ajuste de tratamiento.',
        tratamiento: 'Aumentar dosis de analgésico a demanda. Iniciar ciclo de 5 días de prednisona 5mg. Revalorar en 1 semana.'
    }
  },
    {
    id: 'res3',
    centerId: 'center1',
    personalInfo: {
      name: 'Roberto',
      lastName: 'Jiménez',
      gender: 'Masculino',
      birthDate: '1949-11-05',
      admissionDate: '2023-02-10',
      area: 'Terraza',
    },
    medicalInfo: {
      admissionDiagnosis: 'EPOC',
      allergies: 'Ibuprofeno',
      medicationHistory: 'Salbutamol, Tiotropio',
    },
     evolutionNote: {
        lastUpdateDate: '',
        lastUpdatedByDoctorId: '',
        lastUpdatedByDoctorName: '',
        subjetivo: '',
        objetivo: '',
        diagnosis: '',
        pronostico: '',
        tratamiento: ''
    }
  },
  {
    id: 'res4',
    centerId: 'center1',
    personalInfo: {
      name: 'Laura',
      lastName: 'Gómez',
      gender: 'Femenino',
      birthDate: '1938-05-12',
      admissionDate: '2020-08-01',
      area: 'Planta Baja',
    },
    medicalInfo: {
      admissionDiagnosis: 'Demencia tipo Alzheimer en etapa inicial',
      allergies: 'Sulfas',
      medicationHistory: 'Donepezilo 10mg, Memantina 20mg',
    },
     evolutionNote: {
        lastUpdateDate: '2023-10-28T09:15:00Z',
        lastUpdatedByDoctorId: 'doc1',
        lastUpdatedByDoctorName: 'Dr. Alejandro G.',
        subjetivo: 'Familia reporta que ha estado más olvidadiza pero coopera con las actividades diarias. Ánimo estable.',
        objetivo: 'Mini-Mental Test: 19/30. Camina con supervisión, sin caídas recientes. Se orienta en persona pero no en tiempo.',
        diagnosis: 'Seguimiento de Alzheimer',
        pronostico: 'Progresión lenta esperada. Estable dentro de su condición.',
        tratamiento: 'Continuar con tratamiento actual. Terapia cognitiva 3 veces por semana. Revalorar en 3 meses.'
    }
  },
  {
    id: 'res5',
    centerId: 'center1',
    personalInfo: {
      name: 'Jorge',
      lastName: 'Núñez',
      gender: 'Masculino',
      birthDate: '1951-09-23',
      admissionDate: '2023-03-20',
      area: 'Planta Alta',
    },
    medicalInfo: {
      admissionDiagnosis: 'Secuelas de EVC isquémico',
      allergies: 'Ninguna conocida',
      medicationHistory: 'Clopidogrel 75mg, Atorvastatina 40mg',
    },
     evolutionNote: {
        lastUpdateDate: '',
        lastUpdatedByDoctorId: '',
        lastUpdatedByDoctorName: '',
        subjetivo: '',
        objetivo: '',
        diagnosis: '',
        pronostico: '',
        tratamiento: ''
    }
  },
  {
    id: 'res6',
    centerId: 'center1',
    personalInfo: {
      name: 'Marta',
      lastName: 'Castillo',
      gender: 'Femenino',
      birthDate: '1940-01-30',
      admissionDate: '2019-05-18',
      area: 'Planta Baja',
    },
    medicalInfo: {
      admissionDiagnosis: 'Osteoporosis severa',
      allergies: 'Yodo',
      medicationHistory: 'Calcio + Vitamina D, Alendronato',
    },
     evolutionNote: {
        lastUpdateDate: '2023-10-20T14:00:00Z',
        lastUpdatedByDoctorId: 'doc2',
        lastUpdatedByDoctorName: 'Dra. Isabel Martinez',
        subjetivo: 'Refiere dolor de espalda ocasional. Se moviliza con andador.',
        objetivo: 'Densitometría ósea muestra T-score de -3.1 en columna lumbar. Sin nuevas fracturas.',
        diagnosis: 'Control de Osteoporosis',
        pronostico: 'Riesgo de fracturas elevado. Se debe continuar con manejo y prevención.',
        tratamiento: 'Continuar con Alendronato semanal. Incrementar terapia física para fortalecimiento. Cita para densitometría en 1 año.'
    }
  },
  {
    id: 'res7',
    centerId: 'center1',
    personalInfo: {
      name: 'Alfredo',
      lastName: 'Vargas',
      gender: 'Masculino',
      birthDate: '1935-12-01',
      admissionDate: '2022-10-10',
      area: 'Terraza',
    },
    medicalInfo: {
      admissionDiagnosis: 'Insuficiencia Cardíaca Congestiva',
      allergies: 'Ninguna',
      medicationHistory: 'Furosemida, Enalapril, Espironolactona',
    },
     evolutionNote: {
        lastUpdateDate: '',
        lastUpdatedByDoctorId: '',
        lastUpdatedByDoctorName: '',
        subjetivo: '',
        objetivo: '',
        diagnosis: '',
        pronostico: '',
        tratamiento: ''
    }
  }
];

export const areas: AreaManagement[] = [
    { id: 'planta_baja', name: 'Planta Baja', bedCount: 10 },
    { id: 'planta_alta', name: 'Planta Alta', bedCount: 12 },
    { id: 'terraza', name: 'Terraza', bedCount: 5 },
];


// Kept for historical reference. Evolution notes are now part of the Resident object.
export const medicalNotes: MedicalNote[] = [];

// Daily logs are also fetched from the API. This can serve as an example of the data structure.
export const dailyLogs: DailyLog[] = [];

// Added exports for prescriptions and vitalSignsLogs
export const prescriptions: Prescription[] = [];
export const vitalSignsLogs: VitalSignsLog[] = [];
