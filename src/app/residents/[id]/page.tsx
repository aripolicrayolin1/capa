
"use client";

import { useState, useMemo, useCallback } from "react";
import { useParams } from "next/navigation";
import { useRequireAuth } from "@/hooks/use-require-auth";
import { DashboardLayout } from "@/components/dashboard/dashboard-layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import { FilePenLine, PlusCircle, Calendar as CalendarIcon, ShieldAlert, AlertTriangle, Download, FileText, HeartPulse, Stethoscope, Pill, ClipboardList, Sparkles, Loader2, BrainCircuit } from "lucide-react";
import { useData } from "@/context/data-context";
import { useToast } from "@/hooks/use-toast";
import { AddMedicalNoteDialog } from "@/components/residents/add-medical-note-dialog";
import { AddDailyLogDialog } from "@/components/residents/add-daily-log-dialog";
import { AddEditResidentDialog } from "@/components/residents/add-edit-resident-dialog";
import type { User, SummarizeLogsInput, PredictiveAnalysisInput, PredictiveAnalysisOutput } from "@/lib/types";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { format, isSameDay, subDays } from 'date-fns';
import { es } from 'date-fns/locale';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { calculateAge } from "@/lib/utils";
import { generatePrescriptionDoc } from "@/components/residents/generate-prescription-doc";
import { BodyDiagram } from "@/components/residents/body-diagram";
import { TaskManager } from "@/components/residents/task-manager";
import { MedicationPlan } from "@/components/residents/medication-plan";
import { getSummary } from "@/ai/flows/summarize-resident-logs";
import { getPredictiveAnalysis } from "@/ai/flows/predictive-alert-flow";
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel } from "@/components/ui/alert-dialog";
import { VitalsTrendsChart } from "@/components/residents/vitals-trends-chart";
import { useAuth } from "@/context/auth-context";


export default function ResidentProfilePage() {
  const params = useParams();
  const residentId = params.id as string;
  
  const { user, center, isLoading: authLoading } = useAuth();
  useRequireAuth(["administrator", "doctor", "nurse"]);

  const { toast } = useToast();
  const { 
    findResident, 
    findUser,
    isLoading: dataLoading,
    getVitalSignsForResident, getFeedingForResident, getHygieneForResident, 
    getMoodForResident, getTherapyForResident, getActivityForResident, getObservationForResident,
    getBodyMapForResident
  } = useData();
  
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date());
  const [isSummaryLoading, setIsSummaryLoading] = useState(false);
  const [summaryResult, setSummaryResult] = useState<string | null>(null);
  const [isPredictionLoading, setIsPredictionLoading] = useState(false);
  const [predictionResult, setPredictionResult] = useState<PredictiveAnalysisOutput | null>(null);

  const resident = findResident(residentId);
  
  // Memoize logs for the specific resident
  const vitalSignsLogs = useMemo(() => getVitalSignsForResident(residentId), [residentId, getVitalSignsForResident]);
  const feedingLogs = useMemo(() => getFeedingForResident(residentId), [residentId, getFeedingForResident]);
  const hygieneLogs = useMemo(() => getHygieneForResident(residentId), [residentId, getHygieneForResident]);
  const moodLogs = useMemo(() => getMoodForResident(residentId), [residentId, getMoodForResident]);
  const therapyLogs = useMemo(() => getTherapyForResident(residentId), [residentId, getTherapyForResident]);
  const activityLogs = useMemo(() => getActivityForResident(residentId), [residentId, getActivityForResident]);
  const observationLogs = useMemo(() => getObservationForResident(residentId), [residentId, getObservationForResident]);
  const bodyMapLogs = useMemo(() => getBodyMapForResident(residentId), [residentId, getBodyMapForResident]);
  
  const handleGenerateSummary = useCallback(async () => {
    if (!resident) return;
    setIsSummaryLoading(true);
    setSummaryResult(null);

    const twentyFourHoursAgo = subDays(new Date(), 1);

    const filterLogsByDate = <T extends { timestamp: string }>(logs: T[]): T[] => 
        logs.filter(log => new Date(log.timestamp) > twentyFourHoursAgo);

    const logsForSummary: SummarizeLogsInput['logs'] = [
        ...filterLogsByDate(vitalSignsLogs).map(l => ({ type: 'vital' as const, data: l })),
        ...filterLogsByDate(feedingLogs).map(l => ({ type: 'feeding' as const, data: l })),
        ...filterLogsByDate(hygieneLogs).map(l => ({ type: 'hygiene' as const, data: l })),
        ...filterLogsByDate(moodLogs).map(l => ({ type: 'mood' as const, data: l })),
        ...filterLogsByDate(therapyLogs).map(l => ({ type: 'therapy' as const, data: l })),
        ...filterLogsByDate(activityLogs).map(l => ({ type: 'activity' as const, data: l })),
        ...filterLogsByDate(observationLogs).map(l => ({ type: 'observation'as const, data: l })),
    ];
    
    try {
        const result = await getSummary({ residentName: resident.personalInfo.name, logs: logsForSummary });
        setSummaryResult(result.summary);
    } catch (error) {
        console.error("Failed to generate summary:", error);
        setSummaryResult("No se pudo generar el resumen. Por favor, intente de nuevo.");
        toast({ variant: 'destructive', title: 'Error de IA', description: 'No se pudo conectar con el servicio de IA.' });
    } finally {
        setIsSummaryLoading(false);
    }
  }, [resident, vitalSignsLogs, feedingLogs, hygieneLogs, moodLogs, therapyLogs, activityLogs, observationLogs, toast]);


  const handleGeneratePrediction = useCallback(async () => {
    if (!resident) return;
    setIsPredictionLoading(true);
    setPredictionResult(null);

    const sevenDaysAgo = subDays(new Date(), 7);
    const recentVitalLogs = vitalSignsLogs.filter(log => new Date(log.timestamp) >= sevenDaysAgo);

    if (recentVitalLogs.length < 5) {
        toast({ variant: 'destructive', title: 'Datos Insuficientes', description: 'Se necesitan más registros de signos vitales en los últimos 7 días para un análisis predictivo.' });
        setIsPredictionLoading(false);
        return;
    }

    try {
        const result = await getPredictiveAnalysis({ residentName: resident.personalInfo.name, logs: recentVitalLogs });
        setPredictionResult(result);
    } catch (error) {
        console.error("Failed to generate prediction:", error);
        setPredictionResult({ analysis: "No se pudo generar el análisis predictivo. Por favor, intente de nuevo.", hasConcern: true, riskLevel: 'high' });
        toast({ variant: 'destructive', title: 'Error de IA', description: 'No se pudo conectar con el servicio de IA.' });
    } finally {
        setIsPredictionLoading(false);
    }
  }, [resident, vitalSignsLogs, toast]);


  if (authLoading || dataLoading || !user) {
    return <div className="flex min-h-screen items-center justify-center"><p>Cargando...</p></div>;
  }
  
  if (!resident || (user.role !== 'superadmin' && user.centerId !== resident.centerId)) {
    return <div className="flex min-h-screen items-center justify-center"><p>Residente no encontrado o no tiene permiso para verlo.</p></div>
  }

  const handleLogAdded = () => {
    toast({ title: "Éxito", description: "Registro diario añadido correctamente."});
  };
  
  const getLogsForSelectedDay = <T extends { timestamp: string; }>(logs: T[]): T[] => {
      if (!selectedDate) return [];
      return logs.filter(log => isSameDay(new Date(log.timestamp), selectedDate));
  };

  const getInitials = (name: string, lastName: string) => {
    if (!name || !lastName) return 'R';
    return `${name[0]}${lastName[0]}`.toUpperCase();
  }

  const getMealLabel = (meal: string) => ({ desayuno: 'Desayuno (8am)', hidratacion_1: 'Hidratación (10am)', refrigerio: 'Refrigerio (12pm)', comida: 'Comida (2pm)', hidratacion_2: 'Hidratación (4pm)', merienda: 'Merienda (6pm)' }[meal] || 'N/A');
  const getAssistanceLabel = (assistance: string) => ({ asistencia: 'Asistencia', insistencia: 'Insistencia', voluntariamente: 'Voluntariamente' }[assistance] || 'N/A');
  const getTherapyLabel = (type: string) => ({ fisica: 'Física', cognitiva: 'Cognitiva', deambulacion: 'Deambulación' }[type] || 'N/A');

  const StatusIcon = ({ status }: { status: 'normal' | 'atencion' | 'anormal' }) => {
    const statusConfig = {
      normal: { icon: HeartPulse, color: 'text-green-600', label: 'Normal' },
      atencion: { icon: ShieldAlert, color: 'text-yellow-500', label: 'Atención' },
      anormal: { icon: AlertTriangle, color: 'text-red-600', label: 'Anormal' },
    };
    const { icon: Icon, color, label } = statusConfig[status];
    return (
      <div className={`flex items-center gap-1 font-medium ${color}`}>
        <Icon className="h-4 w-4" />
        <span className="capitalize">{label}</span>
      </div>
    );
  };
  
  const age = calculateAge(resident.personalInfo.birthDate);
  const evolutionNote = resident.evolutionNote;

  const doctor = resident.evolutionNote?.lastUpdatedByDoctorId 
    ? findUser(resident.evolutionNote.lastUpdatedByDoctorId) 
    : null;

  const handleGenerateDoc = () => {
    if (resident && doctor && evolutionNote && center) {
      generatePrescriptionDoc(resident, doctor, evolutionNote, center);
    } else {
      toast({ variant: 'destructive', title: 'Error', description: 'Faltan datos para generar la receta.' });
    }
  };
  
  const RiskBadge = ({ level }: { level: 'none' | 'low' | 'medium' | 'high' }) => {
    const config = {
      none: { label: 'Ninguno', className: 'bg-green-100 text-green-800' },
      low: { label: 'Bajo', className: 'bg-yellow-100 text-yellow-800' },
      medium: { label: 'Medio', className: 'bg-orange-100 text-orange-800' },
      high: { label: 'Alto', className: 'bg-red-100 text-red-800' },
    };
    const { label, className } = config[level];
    return <Badge className={className}>{label}</Badge>
  }


  return (
    <DashboardLayout>
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-1 space-y-6">
            <Card>
                <CardHeader className="flex flex-col items-center text-center">
                    <Avatar className="h-24 w-24 mb-4">
                        <AvatarImage src={resident.personalInfo.imageUrl} />
                        <AvatarFallback className="text-3xl">{getInitials(resident.personalInfo.name, resident.personalInfo.lastName)}</AvatarFallback>
                    </Avatar>
                    <CardTitle className="text-2xl">{`${resident.personalInfo.name} ${resident.personalInfo.lastName}`}</CardTitle>
                    <CardDescription>{age > 0 ? `${age} años` : 'Menos de un año'}</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="flex justify-between items-center text-sm">
                        <span className="text-muted-foreground">Género</span>
                        <span>{resident.personalInfo.gender}</span>
                    </div>
                    <Separator className="my-2" />
                    <div className="flex justify-between items-center text-sm">
                        <span className="text-muted-foreground">Área</span>
                        <Badge variant="secondary">{resident.personalInfo.area}</Badge>
                    </div>
                    {resident.personalInfo.admissionDate && (
                    <>
                        <Separator className="my-2" />
                        <div className="flex justify-between items-center text-sm">
                            <span className="text-muted-foreground">Fecha de Ingreso</span>
                            <span>{format(new Date(resident.personalInfo.admissionDate), 'PPP', { locale: es })}</span>
                        </div>
                    </>
                    )}
                    {typeof resident.personalInfo.weight === 'number' && resident.personalInfo.weight > 0 && (
                      <>
                        <Separator className="my-2" />
                        <div className="flex justify-between items-center text-sm">
                            <span className="text-muted-foreground">Peso</span>
                            <span>{resident.personalInfo.weight} kg</span>
                        </div>
                      </>
                    )}
                     {resident.personalInfo.dischargeDate && (
                      <>
                        <Separator className="my-2" />
                        <div className="flex justify-between items-center text-sm">
                            <span className="text-muted-foreground">Fecha de Egreso</span>
                            <span>{format(new Date(resident.personalInfo.dischargeDate), 'PPP', { locale: es })}</span>
                        </div>
                        <Separator className="my-2" />
                        <div className="flex justify-between items-center text-sm">
                            <span className="text-muted-foreground">Motivo de Egreso</span>
                            <span>{resident.personalInfo.dischargeReason}</span>
                        </div>
                         {resident.personalInfo.dischargeReason === 'Traslado a...' && resident.personalInfo.dischargeDetails && (
                            <>
                            <Separator className="my-2" />
                            <div className="flex justify-between items-center text-sm">
                                <span className="text-muted-foreground">Detalles del Traslado</span>
                                <span>{resident.personalInfo.dischargeDetails}</span>
                            </div>
                            </>
                         )}
                      </>
                    )}
                </CardContent>
            </Card>

            <Card>
                <CardHeader className="flex flex-row items-center justify-between pb-4">
                    <CardTitle className="text-lg">Información Médica</CardTitle>
                    {(user.role === 'administrator' || user.role === 'doctor') && (
                       <AddEditResidentDialog
                          resident={resident}
                          onSuccess={() => toast({ title: "Éxito", description: "Información médica actualizada."})}
                       >
                         <Button variant="ghost" size="icon"><FilePenLine className="h-4 w-4" /></Button>
                       </AddEditResidentDialog>
                    )}
                </CardHeader>
                <CardContent className="space-y-3 text-sm">
                    <div>
                        <h4 className="font-semibold">Diagnóstico de Ingreso</h4>
                        <p className="text-muted-foreground whitespace-pre-wrap">{resident.medicalInfo.admissionDiagnosis}</p>
                    </div>
                    <div>
                        <h4 className="font-semibold">Alergias</h4>
                        <p className="text-muted-foreground whitespace-pre-wrap">{resident.medicalInfo.allergies}</p>
                    </div>
                    <div>
                        <h4 className="font-semibold">Historial de Medicación</h4>
                        <p className="text-muted-foreground whitespace-pre-wrap">{resident.medicalInfo.medicationHistory}</p>
                    </div>
                </CardContent>
            </Card>
            
            <TaskManager residentId={residentId} currentUser={user} />
            
        </div>

        <div className="lg:col-span-2 space-y-6">
            <Tabs defaultValue="evolution" className="w-full">
                <TabsList className="grid w-full grid-cols-2 md:grid-cols-4">
                    <TabsTrigger value="evolution"><FileText className="mr-2 h-4 w-4"/>Nota de Evolución</TabsTrigger>
                    <TabsTrigger value="prescriptions"><Pill className="mr-2 h-4 w-4"/>Medicación</TabsTrigger>
                    <TabsTrigger value="daily"><Stethoscope className="mr-2 h-4 w-4"/>Registros Diarios</TabsTrigger>
                    <TabsTrigger value="trends"><Sparkles className="mr-2 h-4 w-4"/>Evolución Gráfica</TabsTrigger>
                </TabsList>
                
                <TabsContent value="evolution" className="mt-6">
                    <Card>
                        <CardHeader className="flex flex-col md:flex-row items-start md:items-center justify-between pb-4 gap-2">
                            <div className="flex flex-col gap-1">
                                <CardTitle>Nota de Evolución Médica</CardTitle>
                                <CardDescription>
                                    {evolutionNote?.lastUpdateDate 
                                        ? `Última actualización: ${format(new Date(evolutionNote.lastUpdateDate), 'PPP p', { locale: es })} por ${evolutionNote.lastUpdatedByDoctorName}`
                                        : 'No se ha registrado una nota de evolución.'}
                                </CardDescription>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                                {user.role === 'doctor' && (
                                    <AddMedicalNoteDialog
                                        resident={resident}
                                        doctorId={user.id}
                                        doctorName={user.name}
                                        onSuccess={() => toast({ title: "Éxito", description: "Nota de evolución actualizada." })}
                                    />
                                )}
                                {user.role === 'doctor' && evolutionNote?.lastUpdateDate && (
                                    <Button variant="outline" onClick={handleGenerateDoc}><Download className="mr-2 h-4 w-4"/>Receta</Button>
                                )}
                            </div>
                        </CardHeader>
                        <CardContent className="space-y-4 text-sm">
                            {evolutionNote && evolutionNote.lastUpdateDate ? (
                                <div className="space-y-4">
                                    <div>
                                        <h4 className="font-bold">Subjetivo</h4>
                                        <p className="text-muted-foreground whitespace-pre-wrap">{evolutionNote.subjetivo}</p>
                                    </div>
                                    <div>
                                        <h4 className="font-bold">Objetivo</h4>
                                        <p className="text-muted-foreground whitespace-pre-wrap">{evolutionNote.objetivo}</p>
                                    </div>
                                    <div>
                                        <h4 className="font-bold">Diagnóstico</h4>
                                        <p className="text-muted-foreground whitespace-pre-wrap">{evolutionNote.diagnosis}</p>
                                    </div>
                                    <div>
                                        <h4 className="font-bold">Pronóstico</h4>
                                        <p className="text-muted-foreground whitespace-pre-wrap">{evolutionNote.pronostico}</p>
                                    </div>
                                    <div>
                                        <h4 className="font-bold">Tratamiento e Indicaciones</h4>
                                        <p className="text-muted-foreground whitespace-pre-wrap">{evolutionNote.tratamiento}</p>
                                    </div>
                                </div>
                            ) : (
                                <p className="text-muted-foreground">No hay contenido en la nota de evolución.</p>
                            )}
                        </CardContent>
                    </Card>
                </TabsContent>

                <TabsContent value="prescriptions" className="mt-6">
                  <MedicationPlan residentId={residentId} currentUser={user} />
                </TabsContent>

                <TabsContent value="daily" className="mt-6">
                    <Card>
                        <CardHeader className="flex flex-col md:flex-row items-start md:items-center justify-between pb-4 gap-2">
                            <div>
                              <CardTitle>Registros de Cuidado Diario</CardTitle>
                              <CardDescription>
                                {selectedDate ? `Mostrando registros para ${format(selectedDate, 'PPP', { locale: es })}` : 'Seleccione una fecha'}
                              </CardDescription>
                            </div>
                             <div className="flex items-center gap-2 shrink-0">
                                { (user.role === 'doctor' || user.role === 'administrator') && 
                                    <>
                                        <Button variant="outline" size="sm" onClick={handleGenerateSummary} disabled={isSummaryLoading}>
                                            {isSummaryLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : <Sparkles className="mr-2 h-4 w-4" />}
                                            Resumen 24h
                                        </Button>
                                        <Button variant="outline" size="sm" onClick={handleGeneratePrediction} disabled={isPredictionLoading}>
                                            {isPredictionLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : <BrainCircuit className="mr-2 h-4 w-4" />}
                                            Análisis Predictivo
                                        </Button>
                                    </>
                                }
                                <Popover>
                                    <PopoverTrigger asChild>
                                        <Button
                                        variant={"outline"}
                                        className="w-[180px] justify-start text-left font-normal"
                                        >
                                        <CalendarIcon className="mr-2 h-4 w-4" />
                                        {selectedDate ? format(selectedDate, 'PPP', { locale: es }) : <span>Seleccionar fecha</span>}
                                        </Button>
                                    </PopoverTrigger>
                                    <PopoverContent className="w-auto p-0">
                                        <Calendar
                                            mode="single"
                                            selected={selectedDate}
                                            onSelect={setSelectedDate}
                                            initialFocus
                                            locale={es}
                                        />
                                    </PopoverContent>
                                </Popover>
                                {user.role === 'nurse' && (
                                    <AddDailyLogDialog
                                        residentId={residentId}
                                        nurseId={user.id}
                                        nurseName={user.name}
                                        onLogAdded={handleLogAdded}
                                    />
                                )}
                            </div>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <Tabs defaultValue="vitals">
                                <TabsList className="grid w-full grid-cols-4 md:grid-cols-7">
                                    <TabsTrigger value="vitals">S. Vitales</TabsTrigger>
                                    <TabsTrigger value="bodymap">M. Corporal</TabsTrigger>
                                    <TabsTrigger value="feeding">Alim.</TabsTrigger>
                                    <TabsTrigger value="hygiene">Higiene</TabsTrigger>
                                    <TabsTrigger value="mood">Ánimo</TabsTrigger>
                                    <TabsTrigger value="therapies">Terapias</TabsTrigger>
                                    <TabsTrigger value="observations">Obs.</TabsTrigger>
                                </TabsList>
                                <TabsContent value="vitals" className="pt-4">
                                    {getLogsForSelectedDay(vitalSignsLogs).length > 0 ? getLogsForSelectedDay(vitalSignsLogs).map((log) => (
                                        <div key={log.id} className="p-3 mb-2 rounded-lg border">
                                            <div className="flex justify-between items-center text-xs text-muted-foreground">
                                                <span>{log.shift.charAt(0).toUpperCase() + log.shift.slice(1)} - {new Date(log.timestamp).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit'})}</span>
                                                <div className="flex items-center gap-2">
                                                    <StatusIcon status={log.status} />
                                                    <span>{log.nurseName}</span>
                                                </div>
                                            </div>
                                            <Separator className="my-2" />
                                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-sm">
                                                <p><strong>TA:</strong> {log.bloodPressure || 'N/A'}</p>
                                                <p><strong>FC:</strong> {log.heartRate ? `${log.heartRate} lpm` : 'N/A'}</p>
                                                <p><strong>SpO2:</strong> {log.spo2 ? `${log.spo2}%` : 'N/A'}</p>
                                                <p><strong>Temp:</strong> {log.temperature ? `${log.temperature}°C` : 'N/A'}</p>
                                                {log.glucose && <p><strong>Glucosa:</strong> {log.glucose} mg/dL</p>}
                                            </div>
                                        </div>
                                    )) : <p className="text-sm text-muted-foreground pt-4">No hay registros de signos vitales para esta fecha.</p>}
                                </TabsContent>
                                 <TabsContent value="bodymap" className="pt-4">
                                     <BodyDiagram 
                                        residentId={residentId}
                                        nurseId={user.id}
                                        nurseName={user.name}
                                        logs={getLogsForSelectedDay(bodyMapLogs)}
                                        isNurse={user.role === 'nurse'}
                                     />
                                </TabsContent>
                                <TabsContent value="feeding" className="pt-4">
                                     {getLogsForSelectedDay(feedingLogs).length > 0 ? getLogsForSelectedDay(feedingLogs).map((log) => (
                                        <div key={log.id} className="p-3 mb-2 rounded-lg border">
                                            <div className="flex justify-between items-center text-xs text-muted-foreground">
                                                <span>{getMealLabel(log.meal)} - {new Date(log.timestamp).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit'})}</span>
                                                <span>{log.nurseName}</span>
                                            </div>
                                            <Separator className="my-2" />
                                            <p className="text-sm"><strong>Ingesta:</strong> {getAssistanceLabel(log.assistance)} ({log.percentageEaten}%)</p>
                                        </div>
                                    )) : <p className="text-sm text-muted-foreground pt-4">No hay registros de alimentación para esta fecha.</p>}
                                </TabsContent>
                                <TabsContent value="hygiene" className="pt-4">
                                     {getLogsForSelectedDay(hygieneLogs).length > 0 ? getLogsForSelectedDay(hygieneLogs).map((log) => (
                                        <div key={log.id} className="p-3 mb-2 rounded-lg border">
                                            <div className="flex justify-between items-center text-xs text-muted-foreground">
                                                <span>{new Date(log.timestamp).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit'})}</span>
                                                <span>{log.nurseName}</span>
                                            </div>
                                            <Separator className="my-2" />
                                            <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-sm">
                                                <p><strong>Lav. Manos:</strong> {log.handWashing ? 'Sí' : 'No'}</p>
                                                <p><strong>Aseo Bucal:</strong> {log.oralHygiene ? 'Sí' : 'No'}</p>
                                                <p><strong>Baño:</strong> {log.bath ? 'Sí' : 'No'}</p>
                                                <p><strong>Cambio Ropa:</strong> {log.clothingChange ? 'Sí' : 'No'}</p>
                                                <p><strong>Cambio Pañal:</strong> {log.diaperChange}/5</p>
                                                <p><strong>Micción:</strong> {log.micturition}/5</p>
                                                <p><strong>Evacuación:</strong> {log.evacuation}/5</p>
                                                <p><strong>Desimpactación:</strong> {log.deimpaction}/5</p>
                                            </div>
                                        </div>
                                    )) : <p className="text-sm text-muted-foreground pt-4">No hay registros de higiene para esta fecha.</p>}
                                </TabsContent>
                                <TabsContent value="mood" className="pt-4">
                                    {getLogsForSelectedDay(moodLogs).length > 0 ? getLogsForSelectedDay(moodLogs).map((log) => (
                                        <div key={log.id} className="p-3 mb-2 rounded-lg border">
                                             <div className="flex justify-between items-center text-xs text-muted-foreground">
                                                <span>{new Date(log.timestamp).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit'})}</span>
                                                <span>{log.nurseName}</span>
                                            </div>
                                            <Separator className="my-2" />
                                            <p className="text-sm"><strong>Estado de ánimo:</strong> {log.mood.charAt(0).toUpperCase() + log.mood.slice(1)}</p>
                                        </div>
                                    )) : <p className="text-sm text-muted-foreground pt-4">No hay registros de estado de ánimo para esta fecha.</p>}
                                </TabsContent>
                                 <TabsContent value="therapies" className="pt-4">
                                    {getLogsForSelectedDay(therapyLogs).length > 0 ? getLogsForSelectedDay(therapyLogs).map((log) => (
                                        <div key={log.id} className="p-3 mb-2 rounded-lg border">
                                             <div className="flex justify-between items-center text-xs text-muted-foreground">
                                                <span>{new Date(log.timestamp).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit'})}</span>
                                                <span>{log.nurseName}</span>
                                            </div>
                                            <Separator className="my-2" />
                                            <p className="text-sm"><strong>Terapia:</strong> {getTherapyLabel(log.therapyType)}</p>
                                            <p className="text-sm"><strong>Asistió:</strong> {log.attended ? `Sí (${log.shift})` : 'No'}</p>
                                        </div>
                                    )) : <p className="text-sm text-muted-foreground pt-4">No hay registros de terapias para esta fecha.</p>}
                                </TabsContent>
                                <TabsContent value="observations" className="pt-4">
                                     {getLogsForSelectedDay(observationLogs).length > 0 ? getLogsForSelectedDay(observationLogs).map((log) => (
                                        <div key={log.id} className="p-3 mb-2 rounded-lg border">
                                             <div className="flex justify-between items-center text-xs text-muted-foreground">
                                                <span>{new Date(log.timestamp).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit'})}</span>
                                                <span>{log.nurseName}</span>
                                            </div>
                                            <Separator className="my-2" />
                                            <p className="text-sm">{log.observation}</p>
                                        </div>
                                    )) : <p className="text-sm text-muted-foreground pt-4">No hay observaciones para esta fecha.</p>}
                                </TabsContent>
                            </Tabs>
                        </CardContent>
                    </Card>
                </TabsContent>
                 <TabsContent value="trends" className="mt-6">
                    <Card>
                        <CardHeader>
                            <CardTitle>Evolución de Signos Vitales</CardTitle>
                            <CardDescription>Gráfica de tendencias históricas para un signo vital específico.</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <VitalsTrendsChart allLogs={vitalSignsLogs} />
                        </CardContent>
                    </Card>
                </TabsContent>
            </Tabs>
        </div>
      </div>
      <AlertDialog open={!!summaryResult} onOpenChange={(open) => !open && setSummaryResult(null)}>
        <AlertDialogContent>
            <AlertDialogHeader>
                <AlertDialogTitle className="flex items-center gap-2">
                    <Sparkles className="text-primary"/>
                    Resumen generado con IA
                </AlertDialogTitle>
                <AlertDialogDescription>Resumen de las últimas 24 horas para {resident?.personalInfo.name}.</AlertDialogDescription>
            </AlertDialogHeader>
            <div className="max-h-60 overflow-y-auto text-sm whitespace-pre-wrap">
                {summaryResult}
            </div>
            <AlertDialogFooter>
                <AlertDialogCancel>Cerrar</AlertDialogCancel>
            </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

       <AlertDialog open={!!predictionResult} onOpenChange={(open) => !open && setPredictionResult(null)}>
        <AlertDialogContent>
            <AlertDialogHeader>
                <AlertDialogTitle className="flex items-center gap-2">
                    <BrainCircuit className="text-primary"/>
                    Análisis Predictivo de Tendencias
                </AlertDialogTitle>
                 <AlertDialogDescription>Análisis de los signos vitales de los últimos 7 días para {resident?.personalInfo.name}.</AlertDialogDescription>
            </AlertDialogHeader>
            <div className="max-h-60 overflow-y-auto text-sm whitespace-pre-wrap space-y-4">
                {predictionResult?.hasConcern && (
                    <div className="flex items-center gap-4 p-3 rounded-lg bg-amber-50 border border-amber-200">
                        <AlertTriangle className="h-6 w-6 text-amber-500"/>
                        <div>
                             <p className="font-semibold">Posible Preocupación Detectada</p>
                             <p className="text-xs">Nivel de Riesgo Estimado: <RiskBadge level={predictionResult.riskLevel} /></p>
                        </div>
                    </div>
                )}
                <p>{predictionResult?.analysis}</p>
            </div>
            <AlertDialogFooter>
                <AlertDialogCancel>Cerrar</AlertDialogCancel>
            </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </DashboardLayout>
  );
}
