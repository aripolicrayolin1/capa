
'use server';

import { residents as mockResidents, prescriptions as mockPrescriptions, vitalSignsLogs as mockVitalSigns } from '@/lib/mock-data';
import type { Resident, Prescription, VitalSignsLog } from './types';
import { subDays } from 'date-fns';

/**
 * This file simulates fetching data from a database or context.
 * In a real application, this would interact with `useData` or a backend API.
 * For the AI tool to work on the server, we simulate direct access to the data source.
 */

// A simplified, server-side data fetcher.
const getResidents = (): Resident[] => mockResidents;
const getAllPrescriptionsFromSource = (): Prescription[] => mockPrescriptions;
const getVitalSigns = (): VitalSignsLog[] => mockVitalSigns;

/**
 * Finds a resident by their full name. This is optimized to be the first step.
 */
export async function getResidentByName(fullName: string): Promise<{ id: string } | { error: string }> {
    const residents = getResidents();
    const lowerCaseName = fullName.toLowerCase();
    const resident = residents.find(r => 
        `${r.personalInfo.name} ${r.personalInfo.lastName}`.toLowerCase().includes(lowerCaseName)
    );

    if (!resident) {
        return { error: `No se encontró al residente con el nombre '${fullName}'.` };
    }
    return { id: resident.id };
}

/**
 * Gets specific medical info for a resident by ID.
 */
export async function getMedicalInfo(residentId: string): Promise<{ allergies: string, admissionDiagnosis: string }> {
    const resident = getResidents().find(r => r.id === residentId);
    if (!resident) return { allergies: 'Residente no encontrado', admissionDiagnosis: 'Residente no encontrado' };
    return {
        allergies: resident.medicalInfo.allergies,
        admissionDiagnosis: resident.medicalInfo.admissionDiagnosis,
    };
}

/**
 * Gets only the prescriptions for a resident by ID.
 */
export async function getPrescriptions(residentId: string): Promise<Partial<Prescription>[]> {
    const residentPrescriptions = getAllPrescriptionsFromSource()
        .filter(p => p.residentId === residentId)
        .map(p => ({
            medicationName: p.medicationName,
            dose: p.dose,
            frequency: p.frequency,
        }));
    return residentPrescriptions;
}

/**
 * Gets recent vital signs for a resident by ID.
 */
export async function getRecentVitalSigns(residentId: string): Promise<Partial<VitalSignsLog>[]> {
    const sevenDaysAgo = subDays(new Date(), 7);
    const recentVitals = getVitalSigns()
        .filter(v => v.residentId === residentId && new Date(v.timestamp) > sevenDaysAgo)
        .map(v => ({
            timestamp: v.timestamp,
            bloodPressure: v.bloodPressure,
            heartRate: v.heartRate,
            spo2: v.spo2,
            temperature: v.temperature,
            status: v.status,
        }));
    return recentVitals;
}
