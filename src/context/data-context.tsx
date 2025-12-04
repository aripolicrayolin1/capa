

"use client";

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import type { User, Resident, MedicalNote, VitalSignsLog, FeedingLog, HygieneLog, MoodLog, TherapyLog, ActivityLog, ObservationLog, BodyMapLog, Prescription, MedicationLog, Task, AuditLog, AreaManagement, Center } from '@/lib/types';
import { users as mockUsers, residents as mockResidents, areas as mockAreas, centers as mockCenters } from '@/lib/mock-data';
import { sendDesktopNotification, sendUrgentNotification } from '@/lib/notifications';
import { useAuth } from './auth-context';

// Helper function to get data from localStorage or fallback to mock data
function getFromLocalStorage<T extends {id: string}>(key: string, mockData: T[]): T[] {
    try {
        if (typeof window === 'undefined') return mockData; // Return mock data during SSR
        const stored = localStorage.getItem(key);
        if (stored) {
            const storedData = JSON.parse(stored);
            // Smart merging: ensure mock data items are always present if not in stored data.
            const dataMap = new Map<string, T>();
            mockData.forEach(item => dataMap.set(item.id, item));
            storedData.forEach((item: T) => dataMap.set(item.id, item));
            return Array.from(dataMap.values());
        }
    } catch (error) {
        console.error(`Failed to parse ${key} from localStorage`, error);
    }
    // If nothing in localStorage, set it with mock data
    if (typeof window !== 'undefined') {
        localStorage.setItem(key, JSON.stringify(mockData));
    }
    return mockData;
}

// Helper function to save data to localStorage
function saveToLocalStorage<T>(key: string, data: T[]): void {
    if (typeof window !== 'undefined') {
      localStorage.setItem(key, JSON.stringify(data));
    }
}

// Helper to determine the status of vital signs
const determineVitalStatus = (log: Partial<Omit<VitalSignsLog, 'id' | 'status'>>): 'normal' | 'atencion' | 'anormal' => {
    let isAnormal = false;
    let isAtencion = false;

    if (log.bloodPressure) {
        const [systolic, diastolic] = log.bloodPressure.split('/').map(Number);
        if (!isNaN(systolic) && !isNaN(diastolic)) {
            if (systolic > 140 || systolic < 100 || diastolic > 90 || diastolic < 60) {
                isAnormal = true;
            } else if (systolic > 130 || diastolic > 85) {
                isAtencion = true;
            }
        }
    }
  
    if (typeof log.heartRate === 'number' && (log.heartRate > 100 || log.heartRate < 60)) isAnormal = true;
    if (typeof log.spo2 === 'number' && log.spo2 < 92) isAnormal = true;
    if (typeof log.temperature === 'number' && (log.temperature > 38.0 || log.temperature < 35.5)) isAnormal = true;
    if (typeof log.glucose === 'number' && (log.glucose > 200 || log.glucose < 70)) isAnormal = true;
  
    if (!isAnormal) {
        if (typeof log.spo2 === 'number' && log.spo2 < 95) isAtencion = true;
        if (typeof log.temperature === 'number' && log.temperature > 37.5) isAtencion = true;
        if (typeof log.glucose === 'number' && log.glucose > 180) isAtencion = true;
    }

    if (isAnormal) return 'anormal';
    if (isAtencion) return 'atencion';
  
    return 'normal';
};


interface DataContextType {
  users: User[];
  residents: Resident[];
  medicalNotes: MedicalNote[];
  prescriptions: Prescription[];
  medicationLogs: MedicationLog[];
  tasks: Task[];
  auditLogs: AuditLog[];
  areas: AreaManagement[];
  centers: Center[];
  isLoading: boolean;
  findResident: (id: string) => Resident | undefined;
  findUser: (id: string) => User | undefined;
  getNotesForResident: (residentId: string) => MedicalNote[];
  updateResident: (resident: Resident) => void;
  addResident: (resident: Omit<Resident, 'id'>) => void;
  deleteResident: (residentId: string) => void;
  addUser: (user: Omit<User, 'id'>) => void;
  updateUser: (user: User) => void;
  deleteUser: (userId: string) => void;
  addCenter: (center: Omit<Center, 'id'>) => void;
  updateCenter: (center: Center) => void;
  deleteCenter: (centerId: string) => void;
  updateArea: (area: AreaManagement) => void;
  addAuditLog: (action: string, details: string) => void;
  
  // Daily Log Getters
  getVitalSignsForResident: (residentId: string) => VitalSignsLog[];
  getFeedingForResident: (residentId: string) => FeedingLog[];
  getHygieneForResident: (residentId: string) => HygieneLog[];
  getMoodForResident: (residentId: string) => MoodLog[];
  getTherapyForResident: (residentId: string) => TherapyLog[];
  getActivityForResident: (residentId: string) => ActivityLog[];
  getObservationForResident: (residentId: string) => ObservationLog[];
  getBodyMapForResident: (residentId: string) => BodyMapLog[];
  getAllVitalSignsLogs: () => VitalSignsLog[];
  getAllFeedingLogs: () => FeedingLog[];
  getAllHygieneLogs: () => HygieneLog[];
  getAllMoodLogs: () => MoodLog[];
  getAllTherapyLogs: () => TherapyLog[];
  getAllActivityLogs: () => ActivityLog[];
  getAllObservationLogs: () => ObservationLog[];
  getAllBodyMapLogs: () => BodyMapLog[];
  getAllPrescriptions: () => Prescription[];
  getPrescriptionsForResident: (residentId: string) => Prescription[];
  getAllMedicationLogs: () => MedicationLog[];
  getMedicationLogsForResident: (residentId: string) => MedicationLog[];
  getAllTasks: () => Task[];
  getTasksForUser: (userId: string) => Task[];


  // Daily Log Setters
  addVitalSignsLog: (log: Omit<VitalSignsLog, 'status' | 'id'>) => void;
  addFeedingLog: (log: Omit<FeedingLog, 'id'>) => void;
  addHygieneLog: (log: Omit<HygieneLog, 'id'>) => void;
  addMoodLog: (log: Omit<MoodLog, 'id'>) => void;
  addTherapyLog: (log: Omit<TherapyLog, 'id'>) => void;
  addActivityLog: (log: Omit<ActivityLog, 'id'>) => void;
  addObservationLog: (log: Omit<ObservationLog, 'id'>) => void;
  addBodyMapLog: (log: Omit<BodyMapLog, 'id'>) => void;
  deleteBodyMapLog: (logId: string) => void;

  addPrescription: (prescription: Omit<Prescription, 'id'>) => void;
  updatePrescription: (prescription: Prescription) => void;
  deletePrescription: (prescriptionId: string) => void;
  addMedicationLog: (log: Omit<MedicationLog, 'id' | 'status'>) => void;

  addTask: (task: Omit<Task, 'id'>) => void;
  updateTask: (task: Task) => void;
}

const DataContext = createContext<DataContextType | undefined>(undefined);

export function DataProvider({ children }: { children: React.ReactNode }) {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState<User[]>([]);
  const [residents, setResidents] = useState<Resident[]>([]);
  const [medicalNotes, setMedicalNotes] = useState<MedicalNote[]>([]); // Kept for history
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [medicationLogs, setMedicationLogs] = useState<MedicationLog[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [areas, setAreas] = useState<AreaManagement[]>([]);
  const [centers, setCenters] = useState<Center[]>([]);
  const [vitalSignsLogs, setVitalSignsLogs] = useState<VitalSignsLog[]>([]);
  const [feedingLogs, setFeedingLogs] = useState<FeedingLog[]>([]);
  const [hygieneLogs, setHygieneLogs] = useState<HygieneLog[]>([]);
  const [moodLogs, setMoodLogs] = useState<MoodLog[]>([]);
  const [therapyLogs, setTherapyLogs] = useState<TherapyLog[]>([]);
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>([]);
  const [observationLogs, setObservationLogs] = useState<ObservationLog[]>([]);
  const [bodyMapLogs, setBodyMapLogs] = useState<BodyMapLog[]>([]);

  const [isLoading, setIsLoading] = useState(true);
  
  useEffect(() => {
    setIsLoading(true);
    setUsers(getFromLocalStorage('resi-care-users', mockUsers));
    setResidents(getFromLocalStorage('resi-care-residents', mockResidents));
    setCenters(getFromLocalStorage('resi-care-centers', mockCenters));
    setVitalSignsLogs(getFromLocalStorage('resi-care-vitals', []));
    setFeedingLogs(getFromLocalStorage('resi-care-feeding', []));
    setHygieneLogs(getFromLocalStorage('resi-care-hygiene', []));
    setMoodLogs(getFromLocalStorage('resi-care-mood', []));
    setTherapyLogs(getFromLocalStorage('resi-care-therapy', []));
    setActivityLogs(getFromLocalStorage('resi-care-activity', []));
    setObservationLogs(getFromLocalStorage('resi-care-observation', []));
    setBodyMapLogs(getFromLocalStorage('resi-care-bodymap', []));
    setPrescriptions(getFromLocalStorage('resi-care-prescriptions', []));
    setMedicationLogs(getFromLocalStorage('resi-care-medicationlogs', []));
    setTasks(getFromLocalStorage('resi-care-tasks', []));
    setAuditLogs(getFromLocalStorage('resi-care-audit', []));
    setAreas(getFromLocalStorage('resi-care-areas', mockAreas));
    setIsLoading(false);
  }, []);

  const addAuditLog = useCallback((action: string, details: string) => {
    if (!currentUser) return;
    const newLog: AuditLog = {
      id: `audit_${Date.now()}`,
      timestamp: new Date().toISOString(),
      userId: currentUser.id,
      userName: currentUser.name,
      action,
      details,
    };
    setAuditLogs(prev => {
        const updatedLogs = [newLog, ...prev];
        saveToLocalStorage('resi-care-audit', updatedLogs);
        return updatedLogs;
    });
  }, [currentUser]);

  // === DATA FINDERS ===
  const findResident = useCallback((id: string) => residents.find(r => r.id === id), [residents]);
  const findUser = useCallback((id: string) => users.find(u => u.id === id), [users]);
  const getNotesForResident = useCallback((residentId: string) => medicalNotes.filter(note => note.residentId === residentId), [medicalNotes]);

  // === RESIDENT CRUD ===
  const addResident = (residentData: Omit<Resident, 'id'>) => {
    const newResident: Resident = { id: `res_${Date.now()}`, ...residentData };
    const updatedResidents = [...residents, newResident];
    setResidents(updatedResidents);
    saveToLocalStorage('resi-care-residents', updatedResidents);
    addAuditLog('create_resident', `Residente '${newResident.personalInfo.name} ${newResident.personalInfo.lastName}' fue creado.`);
  };

  const updateResident = (residentData: Resident) => {
    const updatedResidents = residents.map(res => res.id === residentData.id ? residentData : res);
    setResidents(updatedResidents);
    saveToLocalStorage('resi-care-residents', updatedResidents);
  };
  
  const deleteResident = (residentId: string) => {
    const resident = findResident(residentId);
    const updatedResidents = residents.filter(res => res.id !== residentId);
    setResidents(updatedResidents);
    saveToLocalStorage('resi-care-residents', updatedResidents);
    if(resident) addAuditLog('delete_resident', `Residente '${resident.personalInfo.name} ${resident.personalInfo.lastName}' fue eliminado.`);
  };

  // === USER (STAFF) CRUD ===
  const addUser = (userData: Omit<User, 'id'>) => {
    const newUser: User = { id: `user_${Date.now()}`, ...userData };
    const updatedUsers = [...users, newUser];
    setUsers(updatedUsers);
    saveToLocalStorage('resi-care-users', updatedUsers);
     addAuditLog('create_user', `Usuario '${newUser.name}' (${newUser.role}) fue creado.`);
  };

  const updateUser = (userData: User) => {
    const updatedUsers = users.map(user => user.id === userData.id ? userData : user);
    setUsers(updatedUsers);
    saveToLocalStorage('resi-care-users', updatedUsers);
  };
  
  const deleteUser = (userId: string) => {
    const user = findUser(userId);
    const updatedUsers = users.filter(u => u.id !== userId);
    setUsers(updatedUsers);
    saveToLocalStorage('resi-care-users', updatedUsers);
    if(user) addAuditLog('delete_user', `Usuario '${user.name}' fue eliminado.`);
  };
  
  // === CENTER CRUD ===
  const addCenter = (centerData: Omit<Center, 'id'>) => {
    const newCenter: Center = { id: `center_${Date.now()}`, ...centerData };
    setCenters(prev => {
        const updatedCenters = [...prev, newCenter];
        saveToLocalStorage('resi-care-centers', updatedCenters);
        addAuditLog('create_center', `Centro '${newCenter.name}' fue creado.`);
        return updatedCenters;
    });
  };
  
  const updateCenter = (centerData: Center) => {
    const updatedCenters = centers.map(c => c.id === centerData.id ? centerData : c);
    setCenters(updatedCenters);
    saveToLocalStorage('resi-care-centers', updatedCenters);
    addAuditLog('update_center', `Centro '${centerData.name}' fue actualizado.`);
  }

  const deleteCenter = (centerId: string) => {
    const center = centers.find(c => c.id === centerId);
    const updatedCenters = centers.filter(c => c.id !== centerId);
    setCenters(updatedCenters);
    saveToLocalStorage('resi-care-centers', updatedCenters);
    // Also orphan users of that center
    const updatedUsers = users.map(u => u.centerId === centerId ? {...u, centerId: undefined} : u);
    setUsers(updatedUsers);
    saveToLocalStorage('resi-care-users', updatedUsers);
    if (center) addAuditLog('delete_center', `Centro '${center.name}' fue eliminado.`);
  }


  // === AREA MANAGEMENT ===
  const updateArea = (areaData: AreaManagement) => {
    const updatedAreas = areas.map(a => a.id === areaData.id ? areaData : a);
    setAreas(updatedAreas);
    saveToLocalStorage('resi-care-areas', updatedAreas);
    addAuditLog('update_area', `Área '${areaData.name}' actualizada a ${areaData.bedCount} camas.`);
  };

  // === LOGS, PRESCRIPTIONS, TASKS (GENERIC) ===
  const addGeneric = <T,>(key: string, data: Omit<T, 'id'>, setter: React.Dispatch<React.SetStateAction<T[]>>) => {
      const newItem = { ...data, id: `${key.slice(0, 3)}_${Date.now()}` } as T;
      setter(prev => {
          const updatedItems = [...prev, newItem];
          saveToLocalStorage(`resi-care-${key}`, updatedItems);
          return updatedItems;
      });
  };

  const updateGeneric = <T extends {id: string}>(key: string, data: T, setter: React.Dispatch<React.SetStateAction<T[]>>) => {
      setter(prev => {
          const updatedItems = prev.map(item => item.id === data.id ? data : item);
          saveToLocalStorage(`resi-care-${key}`, updatedItems);
          return updatedItems;
      });
  };

  const deleteGeneric = <T extends {id: string}>(key: string, id: string, setter: React.Dispatch<React.SetStateAction<T[]>>) => {
      setter(prev => {
          const updatedItems = prev.filter(item => item.id !== id);
          saveToLocalStorage(`resi-care-${key}`, updatedItems);
          return updatedItems;
      });
  };
  
  const addVitalSignsLog = (logData: Omit<VitalSignsLog, 'id' | 'status'>) => {
      const status = determineVitalStatus(logData);
      const newLog = { ...logData, id: `log_${Date.now()}`, status };
      setVitalSignsLogs(prev => {
          const updatedLogs = [...prev, newLog];
          saveToLocalStorage('resi-care-vitals', updatedLogs);
          return updatedLogs;
      });

      if (status === 'anormal' || status === 'atencion') {
          const resident = findResident(logData.residentId);
          const residentName = resident ? `${resident.personalInfo.name} ${resident.personalInfo.lastName}` : 'Desconocido';
          
          const title = `Alerta de Signos Vitales - ${status.toUpperCase()}`;
          const detailsString = [
              logData.bloodPressure && `TA: ${logData.bloodPressure}`,
              logData.heartRate && `FC: ${logData.heartRate} lpm`,
              logData.spo2 && `SpO2: ${logData.spo2}%`,
              logData.temperature && `Temp: ${logData.temperature}°C`,
              logData.glucose && `Glucosa: ${logData.glucose}mg/dL`,
          ].filter(Boolean).join(', ');
          sendDesktopNotification(title, { body: `Residente: ${residentName}\n${detailsString}` });
          sendUrgentNotification({
              residentName,
              status,
              details: detailsString,
              nurseName: logData.nurseName,
          });
      }
  };
  const addFeedingLog = (logData: Omit<FeedingLog, 'id'>) => addGeneric<FeedingLog>('feeding', logData, setFeedingLogs);
  const addHygieneLog = (logData: Omit<HygieneLog, 'id'>) => addGeneric<HygieneLog>('hygiene', logData, setHygieneLogs);
  const addMoodLog = (logData: Omit<MoodLog, 'id'>) => addGeneric<MoodLog>('mood', logData, setMoodLogs);
  const addTherapyLog = (logData: Omit<TherapyLog, 'id'>) => addGeneric<TherapyLog>('therapy', logData, setTherapyLogs);
  const addActivityLog = (logData: Omit<ActivityLog, 'id'>) => addGeneric<ActivityLog>('activity', logData, setActivityLogs);
  const addObservationLog = (logData: Omit<ObservationLog, 'id'>) => addGeneric<ObservationLog>('observation', logData, setObservationLogs);
  const addBodyMapLog = (logData: Omit<BodyMapLog, 'id'>) => addGeneric<BodyMapLog>('bodymap', logData, setBodyMapLogs);
  const deleteBodyMapLog = (logId: string) => deleteGeneric<BodyMapLog>('bodymap', logId, setBodyMapLogs);

  const addPrescription = (data: Omit<Prescription, 'id'>) => addGeneric<Prescription>('prescriptions', data, setPrescriptions);
  const updatePrescription = (data: Prescription) => updateGeneric<Prescription>('prescriptions', data, setPrescriptions);
  const deletePrescription = (id: string) => deleteGeneric<Prescription>('prescriptions', id, setPrescriptions);

  const addMedicationLog = (data: Omit<MedicationLog, 'id' | 'status'>) => {
    const newLog = { ...data, id: `medlog_${Date.now()}`, status: 'Administrado' } as MedicationLog;
      setMedicationLogs(prev => {
          const updatedLogs = [...prev, newLog];
          saveToLocalStorage('resi-care-medicationlogs', updatedLogs);
          return updatedLogs;
      });
  };

  const addTask = (data: Omit<Task, 'id'>) => addGeneric<Task>('tasks', data, setTasks);
  const updateTask = (data: Task) => updateGeneric<Task>('tasks', data, setTasks);

  const value: DataContextType = {
    users,
    residents,
    medicalNotes,
    prescriptions,
    medicationLogs,
    tasks,
    auditLogs,
    areas,
    centers,
    isLoading,
    findResident,
    findUser,
    getNotesForResident,
    updateResident,
    addResident,
    deleteResident,
    addUser,
    updateUser,
    deleteUser,
    addCenter,
    updateCenter,
    deleteCenter,
    updateArea,
    addAuditLog,
    getVitalSignsForResident: useCallback((residentId) => vitalSignsLogs.filter(log => log.residentId === residentId), [vitalSignsLogs]),
    getFeedingForResident: useCallback((residentId) => feedingLogs.filter(log => log.residentId === residentId), [feedingLogs]),
    getHygieneForResident: useCallback((residentId) => hygieneLogs.filter(log => log.residentId === residentId), [hygieneLogs]),
    getMoodForResident: useCallback((residentId) => moodLogs.filter(log => log.residentId === residentId), [moodLogs]),
    getTherapyForResident: useCallback((residentId) => therapyLogs.filter(log => log.residentId === residentId), [therapyLogs]),
    getActivityForResident: useCallback((residentId) => activityLogs.filter(log => log.residentId === residentId), [activityLogs]),
    getObservationForResident: useCallback((residentId) => observationLogs.filter(log => log.residentId === residentId), [observationLogs]),
    getBodyMapForResident: useCallback((residentId) => bodyMapLogs.filter(log => log.residentId === residentId), [bodyMapLogs]),
    getPrescriptionsForResident: useCallback((residentId) => prescriptions.filter(p => p.residentId === residentId), [prescriptions]),
    getMedicationLogsForResident: useCallback((residentId) => medicationLogs.filter(log => log.residentId === residentId), [medicationLogs]),
    getTasksForUser: useCallback((userId: string) => tasks.filter(task => task.assignedTo === userId && !task.isCompleted), [tasks]),
    getAllVitalSignsLogs: useCallback(() => vitalSignsLogs, [vitalSignsLogs]),
    getAllFeedingLogs: useCallback(() => feedingLogs, [feedingLogs]),
    getAllHygieneLogs: useCallback(() => hygieneLogs, [hygieneLogs]),
    getAllMoodLogs: useCallback(() => moodLogs, [moodLogs]),
getAllTherapyLogs: useCallback(() => therapyLogs, [therapyLogs]),
    getAllActivityLogs: useCallback(() => activityLogs, [activityLogs]),
    getAllObservationLogs: useCallback(() => observationLogs, [observationLogs]),
    getAllBodyMapLogs: useCallback(() => bodyMapLogs, [bodyMapLogs]),
    getAllPrescriptions: useCallback(() => prescriptions, [prescriptions]),
    getAllMedicationLogs: useCallback(() => medicationLogs, [medicationLogs]),
    getAllTasks: useCallback(() => tasks, [tasks]),
    addVitalSignsLog,
    addFeedingLog,
    addHygieneLog,
    addMoodLog,
    addTherapyLog,
    addActivityLog,
    addObservationLog,
    addBodyMapLog,
    deleteBodyMapLog,
    addPrescription,
    updatePrescription,
    deletePrescription,
    addMedicationLog,
    addTask,
    updateTask,
  };

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useData() {
  const context = useContext(DataContext);
  if (context === undefined) {
    throw new Error('useData must be used within a DataProvider');
  }
  return context;
}

    

