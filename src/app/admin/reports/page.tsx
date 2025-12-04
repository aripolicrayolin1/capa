
"use client";

import { useState, useMemo } from "react";
import { useRequireAuth } from "@/hooks/use-require-auth";
import { DashboardLayout } from "@/components/dashboard/dashboard-layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Download, Loader2, FileText, FileSpreadsheet, FileCode, ChevronDown, Filter } from "lucide-react";
import { useData } from "@/context/data-context";
import { useToast } from "@/hooks/use-toast";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Input } from "@/components/ui/input";
import { Calendar as CalendarIcon } from "lucide-react";
import { format, isWithinInterval, parseISO } from "date-fns";
import { es } from "date-fns/locale";
import type { DateRange } from "react-day-picker";
import type { Resident, MedicalNote, VitalSignsLog, FeedingLog, HygieneLog, MoodLog, TherapyLog, ActivityLog, ObservationLog } from "@/lib/types";
import { jsPDF } from "jspdf";
import "jspdf-autotable";
import * as XLSX from "xlsx";
import { Document, Packer, Paragraph, TextRun, Table as DocxTable, TableRow, TableCell, WidthType, HeadingLevel } from "docx";
import { saveAs } from "file-saver";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";

type ReportType = "medical_notes" | "vital_signs" | "feeding" | "hygiene" | "mood" | "therapy" | "activity" | "observation";
type ExportFormat = "pdf" | "excel" | "word";
type LogType = MedicalNote | VitalSignsLog | FeedingLog | HygieneLog | MoodLog | TherapyLog | ActivityLog | ObservationLog;

const reportTypesOptions: { id: ReportType; label: string }[] = [
    { id: 'medical_notes', label: 'Notas Médicas' },
    { id: 'vital_signs', label: 'Signos Vitales' },
    { id: 'feeding', label: 'Alimentación' },
    { id: 'hygiene', label: 'Higiene' },
    { id: 'mood', label: 'Estado de Ánimo' },
    { id: 'therapy', label: 'Terapias' },
    { id: 'activity', label: 'Actividades/Visitas' },
    { id: 'observation', label: 'Observaciones' },
];

const getMealLabel = (meal: string) => ({ desayuno: 'Desayuno (8am)', hidratacion_1: 'Hidratación (10am)', refrigerio: 'Refrigerio (12pm)', comida: 'Comida (2pm)', hidratacion_2: 'Hidratación (4pm)', merienda: 'Merienda (6pm)' }[meal] || 'N/A');
const getAssistanceLabel = (assistance: string) => ({ asistencia: 'Asistencia', insistencia: 'Insistencia', voluntariamente: 'Voluntariamente' }[assistance] || 'N/A');
const getTherapyLabel = (type: string) => ({ fisica: 'Física', cognitiva: 'Cognitiva', deambulacion: 'Deambulación' }[type] || 'N/A');
const getMoodLabel = (mood: string) => ({ inquieto: 'Inquieto', somnoliento: 'Somnoliento', tranquilo: 'Tranquilo'}[mood] || 'N/A');


export default function AdminReportsPage() {
    useRequireAuth("administrator");
    const { 
        residents, 
        medicalNotes, 
        getAllVitalSignsLogs,
        getAllFeedingLogs,
        getAllHygieneLogs,
        getAllMoodLogs,
        getAllTherapyLogs,
        getAllActivityLogs,
        getAllObservationLogs,
    } = useData();
    const { toast } = useToast();
    const [isGenerating, setIsGenerating] = useState(false);
    const [selectedReportTypes, setSelectedReportTypes] = useState<ReportType[]>([]);
    const [selectedResidentId, setSelectedResidentId] = useState<string>("all");
    const [dateRange, setDateRange] = useState<DateRange | undefined>();
    const [filterText, setFilterText] = useState('');
    const [vitalStatus, setVitalStatus] = useState<('normal' | 'atencion' | 'anormal')[]>([]);

    const handleReportTypeChange = (type: 'all' | ReportType) => {
        if (type === 'all') {
            if (selectedReportTypes.length === reportTypesOptions.length) {
                setSelectedReportTypes([]);
            } else {
                setSelectedReportTypes(reportTypesOptions.map(t => t.id));
            }
        } else {
            setSelectedReportTypes(prev =>
                prev.includes(type) ? prev.filter(t => t !== type) : [...prev, type]
            );
        }
    };
    
    const getReportData = (type: ReportType): LogType[] => {
        switch (type) {
            case 'medical_notes': return medicalNotes as MedicalNote[];
            case 'vital_signs': return getAllVitalSignsLogs() as VitalSignsLog[];
            case 'feeding': return getAllFeedingLogs() as FeedingLog[];
            case 'hygiene': return getAllHygieneLogs() as HygieneLog[];
            case 'mood': return getAllMoodLogs() as MoodLog[];
            case 'therapy': return getAllTherapyLogs() as TherapyLog[];
            case 'activity': return getAllActivityLogs() as ActivityLog[];
            case 'observation': return getAllObservationLogs() as ObservationLog[];
            default: return [];
        }
    };

    const filterData = (data: LogType[], residentId: string, range?: DateRange): LogType[] => {
        let filtered = data ? [...data] : [];

        if (residentId !== 'all') {
            filtered = filtered.filter(item => item.residentId === residentId);
        }

        if (range?.from) {
            const endOfDay = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate(), 23, 59, 59, 999);
            const to = range.to ? endOfDay(range.to) : endOfDay(range.from);
            
            filtered = filtered.filter(item => {
                const itemDate = parseISO('date' in item && item.date ? item.date : 'timestamp' in item ? item.timestamp : new Date(0).toISOString());
                return isWithinInterval(itemDate, { start: range.from!, end: to });
            });
        }
        
        // Advanced Filters
        if (selectedReportTypes.includes('vital_signs') && vitalStatus.length > 0) {
            filtered = filtered.filter(item => 'status' in item && vitalStatus.includes(item.status as 'normal' | 'atencion' | 'anormal'));
        }

        if (filterText) {
            const lowerFilterText = filterText.toLowerCase();
            filtered = filtered.filter(item => {
                // Check across multiple possible text fields in different log types
                if ('diagnosis' in item) return (item.diagnosis as string)?.toLowerCase().includes(lowerFilterText);
                if ('subjetivo' in item) return (item.subjetivo as string)?.toLowerCase().includes(lowerFilterText);
                if ('objetivo' in item) return (item.objetivo as string)?.toLowerCase().includes(lowerFilterText);
                if ('tratamiento' in item) return (item.tratamiento as string)?.toLowerCase().includes(lowerFilterText);
                if ('activity' in item) return (item.activity as string)?.toLowerCase().includes(lowerFilterText);
                if ('observation' in item) return (item.observation as string)?.toLowerCase().includes(lowerFilterText);
                return false;
            });
        }
        
        return filtered;
    }


    const generateReport = async (format: ExportFormat) => {
        setIsGenerating(true);

        if (selectedReportTypes.length === 0) {
            toast({ variant: 'destructive', title: 'Error', description: 'Por favor, seleccione al menos un tipo de reporte.' });
            setIsGenerating(false);
            return;
        }
        
        const residentsToReport = selectedResidentId === 'all' 
            ? residents
            : [residents.find(r => r.id === selectedResidentId)].filter(Boolean) as Resident[];

        const reportData: Record<string, Record<ReportType, LogType[]>> = {};

        residentsToReport.forEach(resident => {
            reportData[resident.id] = {} as Record<ReportType, LogType[]>;
            selectedReportTypes.forEach(type => {
                const data = getReportData(type);
                reportData[resident.id][type] = filterData(data, resident.id, dateRange);
            });
        });

        try {
            switch(format) {
                case 'pdf': await generatePdf(reportData, residentsToReport); break;
                case 'excel': await generateExcel(reportData, residentsToReport); break;
                case 'word': await generateWord(reportData, residentsToReport); break;
            }
            toast({ title: 'Reporte Generado', description: `Su reporte en formato ${format.toUpperCase()} ha sido descargado.` });
        } catch (error) {
            console.error("Error generating report:", error);
            toast({ variant: 'destructive', title: 'Error', description: `No se pudo generar el reporte. ${error instanceof Error ? error.message : ''}`});
        } finally {
            setIsGenerating(false);
        }
    };

    const getResidentName = (id: string) => {
        const resident = residents.find(r => r.id === id);
        return resident ? `${resident.personalInfo.name} ${resident.personalInfo.lastName}` : 'Desconocido';
    }


    const generatePdf = async (data: Record<string, Record<ReportType, LogType[]>>, residentsToReport: Resident[]) => {
        const doc = new jsPDF();
        let yPos = 15;

        const addTitle = (title: string) => {
            if (yPos > 260) doc.addPage();
            doc.setFontSize(16);
            doc.text(title, 14, yPos);
            yPos += 10;
        };
        
        const addNoDataMessage = () => {
            doc.setFontSize(10);
            doc.text("No se encontraron datos para los filtros seleccionados.", 14, yPos);
            yPos += 15;
        }

        const addTable = (head: any[], body: any[][]) => {
            (doc as any).autoTable({
                startY: yPos,
                head: head,
                body: body,
                didDrawPage: (data: any) => { yPos = data.cursor.y + 15; },
                styles: { fontSize: 8 },
                headStyles: { fillColor: [62, 44, 98] }
            });
             yPos = (doc as any).autoTable.previous.finalY + 15;
        };
        
        for (const resident of residentsToReport) {
             if (yPos > 200) doc.addPage();
             doc.setFontSize(18);
             doc.text(`Reporte para: ${getResidentName(resident.id)}`, 14, yPos);
             yPos += 15;

            for (const reportType of reportTypesOptions) {
                const type = reportType.id;
                if (!selectedReportTypes.includes(type)) continue;

                addTitle(reportType.label);
                const records = data[resident.id]?.[type] || [];

                if(!records || records.length === 0){
                    addNoDataMessage();
                    continue;
                }

                let head: any[] = [];
                let body: any[][] = [];

                switch (type) {
                    case 'medical_notes':
                        head = [['Fecha', 'Diagnóstico', 'Subjetivo', 'Objetivo', 'Pronóstico', 'Tratamiento', 'Doctor']];
                        body = (records as MedicalNote[]).map(r => [ format(parseISO(r.date), 'PPpp', { locale: es }), r.diagnosis, r.subjetivo, r.objetivo, r.pronostico, r.tratamiento, r.doctorName ]);
                        break;
                    case 'vital_signs':
                        head = [['Fecha', 'Turno', 'TA', 'FC', 'SpO2', 'Temp', 'Glucosa', 'Estado']];
                        body = (records as VitalSignsLog[]).map(r => [ format(parseISO(r.timestamp), 'Pp', { locale: es }), r.shift, r.bloodPressure, r.heartRate, r.spo2, r.temperature, r.glucose || 'N/A', r.status ]);
                        break;
                    case 'feeding':
                         head = [['Fecha', 'Comida', 'Ingesta', '% Comido']];
                         body = (records as FeedingLog[]).map(r => [ format(parseISO(r.timestamp), 'Pp', { locale: es }), getMealLabel(r.meal), getAssistanceLabel(r.assistance), r.percentageEaten ]);
                        break;
                     case 'hygiene':
                        head = [['Fecha', 'Lav. Manos', 'Aseo Bucal', 'Baño', 'Cambio Ropa', 'C. Pañal', 'Micción', 'Evacuación', 'Desimpac.']];
                        body = (records as HygieneLog[]).map(r => [format(parseISO(r.timestamp), 'Pp', { locale: es }), r.handWashing ? 'Sí' : 'No', r.oralHygiene ? 'Sí' : 'No', r.bath ? 'Sí' : 'No', r.clothingChange ? 'Sí' : 'No', r.diaperChange, r.micturition, r.evacuation, r.deimpaction]);
                        break;
                     case 'mood':
                        head = [['Fecha', 'Estado de Ánimo']];
                        body = (records as MoodLog[]).map(r => [format(parseISO(r.timestamp), 'Pp', { locale: es }), getMoodLabel(r.mood)]);
                        break;
                     case 'therapy':
                        head = [['Fecha', 'Terapia', 'Asistió', 'Turno']];
                        body = (records as TherapyLog[]).map(r => [format(parseISO(r.timestamp), 'Pp', { locale: es }), getTherapyLabel(r.therapyType), r.attended ? 'Sí' : 'No', r.shift || 'N/A']);
                        break;
                     case 'activity':
                        head = [['Fecha', 'Actividad/Visita']];
                        body = (records as ActivityLog[]).map(r => [format(parseISO(r.timestamp), 'Pp', { locale: es }), r.activity]);
                        break;
                    case 'observation':
                        head = [['Fecha', 'Observación']];
                        body = (records as ObservationLog[]).map(r => [format(parseISO(r.timestamp), 'Pp', { locale: es }), r.observation]);
                        break;
                }
                if (head.length > 0 && body.length > 0) {
                    addTable(head, body);
                }
            }
        }
        
        doc.save(`reporte-${new Date().toISOString().split('T')[0]}.pdf`);
    }

    const generateExcel = async (data: Record<string, Record<ReportType, LogType[]>>, residentsToReport: Resident[]) => {
        const wb = XLSX.utils.book_new();

        for (const reportType of reportTypesOptions) {
             const type = reportType.id;
            if (!selectedReportTypes.includes(type)) continue;

            let allRecordsForType: any[] = [];
            residentsToReport.forEach(resident => {
                const residentRecords = data[resident.id]?.[type] || [];
                const namedRecords = residentRecords.map(r => ({...r, residentName: getResidentName(resident.id)}));
                allRecordsForType.push(...namedRecords);
            });
            
            let sheetData: any[] = [];
            
            if (allRecordsForType.length === 0) {
                sheetData = [{ 'Mensaje': 'No se encontraron datos para los filtros seleccionados.' }];
            } else {
                 switch (type) {
                    case 'medical_notes':
                        sheetData = (allRecordsForType as (MedicalNote & {residentName: string})[]).map(r => ({ 'Fecha': format(parseISO(r.date), 'PPpp', { locale: es }), 'Residente': r.residentName, 'Diagnóstico': r.diagnosis, 'Subjetivo': r.subjetivo, 'Objetivo': r.objetivo, 'Pronóstico': r.pronostico, 'Tratamiento': r.tratamiento, 'Doctor': r.doctorName }));
                        break;
                    case 'vital_signs':
                        sheetData = (allRecordsForType as (VitalSignsLog & {residentName: string})[]).map(r => ({ 'Fecha': format(parseISO(r.timestamp), 'Pp', { locale: es }), 'Residente': r.residentName, 'Turno': r.shift, 'TA': r.bloodPressure, 'FC': r.heartRate, 'SpO2': r.spo2, 'Temp': r.temperature, 'Glucosa': r.glucose || 'N/A', 'Estado': r.status }));
                        break;
                    case 'feeding':
                        sheetData = (allRecordsForType as (FeedingLog & {residentName: string})[]).map(r => ({ 'Fecha': format(parseISO(r.timestamp), 'Pp', { locale: es }), 'Residente': r.residentName, 'Comida': getMealLabel(r.meal), 'Ingesta': getAssistanceLabel(r.assistance), '% Comido': r.percentageEaten }));
                        break;
                    case 'hygiene':
                        sheetData = (allRecordsForType as (HygieneLog & {residentName: string})[]).map(r => ({ 'Fecha': format(parseISO(r.timestamp), 'Pp', { locale: es }), 'Residente': r.residentName, 'Lav. Manos': r.handWashing ? 'Sí' : 'No', 'Aseo Bucal': r.oralHygiene ? 'Sí' : 'No', 'Baño': r.bath ? 'Sí' : 'No', 'Cambio Ropa': r.clothingChange ? 'Sí' : 'No', 'C. Pañal': r.diaperChange, 'Micción': r.micturition, 'Evacuación': r.evacuation, 'Desimpactación': r.deimpaction }));
                        break;
                    case 'mood':
                        sheetData = (allRecordsForType as (MoodLog & {residentName: string})[]).map(r => ({ 'Fecha': format(parseISO(r.timestamp), 'Pp', { locale: es }), 'Residente': r.residentName, 'Estado de Ánimo': getMoodLabel(r.mood) }));
                        break;
                    case 'therapy':
                        sheetData = (allRecordsForType as (TherapyLog & {residentName: string})[]).map(r => ({ 'Fecha': format(parseISO(r.timestamp), 'Pp', { locale: es }), 'Residente': r.residentName, 'Terapia': getTherapyLabel(r.therapyType), 'Asistió': r.attended ? 'Sí' : 'No', 'Turno': r.shift || 'N/A' }));
                        break;
                    case 'activity':
                        sheetData = (allRecordsForType as (ActivityLog & {residentName: string})[]).map(r => ({ 'Fecha': format(parseISO(r.timestamp), 'Pp', { locale: es }), 'Residente': r.residentName, 'Actividad/Visita': r.activity }));
                        break;
                    case 'observation':
                        sheetData = (allRecordsForType as (ObservationLog & {residentName: string})[]).map(r => ({ 'Fecha': format(parseISO(r.timestamp), 'Pp', { locale: es }), 'Residente': r.residentName, 'Observación': r.observation }));
                        break;
                }
            }
            
            const sanitizedLabel = reportType.label.replace(/[\\/*?[\]:]/g, '-').substring(0, 30);
            const ws = XLSX.utils.json_to_sheet(sheetData);
            XLSX.utils.book_append_sheet(wb, ws, sanitizedLabel);
        }

        XLSX.writeFile(wb, `reporte-${new Date().toISOString().split('T')[0]}.xlsx`);
    }

    const generateWord = async (data: Record<string, Record<ReportType, LogType[]>>, residentsToReport: Resident[]) => {
        const docChildren: any[] = [];
        const noDataParagraph = new Paragraph({ text: "No se encontraron datos para los filtros seleccionados." });

        for (const resident of residentsToReport) {
            docChildren.push(new Paragraph({ text: `Reporte para: ${getResidentName(resident.id)}`, heading: HeadingLevel.HEADING_1, spacing: { after: 300 } }));
            
            for (const reportType of reportTypesOptions) {
                const type = reportType.id;
                if (!selectedReportTypes.includes(type)) continue;

                const records = (data[resident.id]?.[type] || []);
                docChildren.push(new Paragraph({ text: reportType.label, heading: HeadingLevel.HEADING_2, spacing: { after: 200 } }));
                
                if (!records || records.length === 0) {
                    docChildren.push(noDataParagraph);
                    docChildren.push(new Paragraph({ text: "", spacing: { after: 400 } }));
                    continue;
                }

                let headers: string[] = [];
                let rows: any[][] = [];

                switch (type) {
                    case 'medical_notes':
                        headers = ['Fecha', 'Diagnóstico', 'Subjetivo', 'Objetivo', 'Pronóstico', 'Tratamiento', 'Doctor'];
                        rows = (records as MedicalNote[]).map(r => [format(parseISO(r.date), 'PPpp', { locale: es }), r.diagnosis, r.subjetivo, r.objetivo, r.pronostico, r.tratamiento, r.doctorName]);
                        break;
                    case 'vital_signs':
                        headers = ['Fecha', 'Turno', 'TA', 'FC', 'SpO2', 'Temp', 'Glucosa', 'Estado'];
                        rows = (records as VitalSignsLog[]).map(r => [format(parseISO(r.timestamp), 'Pp', { locale: es }), r.shift, r.bloodPressure, r.heartRate.toString(), r.spo2.toString(), r.temperature.toString(), r.glucose?.toString() || 'N/A', r.status]);
                        break;
                    case 'feeding':
                         headers = ['Fecha', 'Comida', 'Ingesta', '% Comido'];
                         rows = (records as FeedingLog[]).map(r => [ format(parseISO(r.timestamp), 'Pp', { locale: es }), getMealLabel(r.meal), getAssistanceLabel(r.assistance), r.percentageEaten.toString() ]);
                        break;
                    case 'hygiene':
                        headers = ['Fecha', 'Lav. Manos', 'Aseo Bucal', 'Baño', 'C. Ropa', 'C. Pañal', 'Micción', 'Evac.', 'Desimp.'];
                        rows = (records as HygieneLog[]).map(r => [format(parseISO(r.timestamp), 'Pp', { locale: es }), r.handWashing ? 'Sí' : 'No', r.oralHygiene ? 'Sí' : 'No', r.bath ? 'Sí' : 'No', r.clothingChange ? 'Sí' : 'No', r.diaperChange.toString(), r.micturition.toString(), r.evacuation.toString(), r.deimpaction.toString()]);
                        break;
                    case 'mood':
                        headers = ['Fecha', 'Estado de Ánimo'];
                        rows = (records as MoodLog[]).map(r => [format(parseISO(r.timestamp), 'Pp', { locale: es }), getMoodLabel(r.mood)]);
                        break;
                    case 'therapy':
                        headers = ['Fecha', 'Terapia', 'Asistió', 'Turno'];
                        rows = (records as TherapyLog[]).map(r => [format(parseISO(r.timestamp), 'Pp', { locale: es }), getTherapyLabel(r.therapyType), r.attended ? 'Sí' : 'No', r.shift || 'N/A']);
                        break;
                    case 'activity':
                        headers = ['Fecha', 'Actividad/Visita'];
                        rows = (records as ActivityLog[]).map(r => [format(parseISO(r.timestamp), 'Pp', { locale: es }), r.activity]);
                        break;
                    case 'observation':
                        headers = ['Fecha', 'Observación'];
                        rows = (records as ObservationLog[]).map(r => [format(parseISO(r.timestamp), 'Pp', { locale: es }), r.observation]);
                        break;
                     default:
                        continue;
                }

                if (headers.length > 0 && rows.length > 0) {
                     const tableRows = [
                        new TableRow({ children: headers.map(h => new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: h, bold: true })]})], width: { size: 100 / headers.length, type: WidthType.PERCENTAGE } })) }),
                        ...rows.map(row => new TableRow({ children: row.map(cell => new TableCell({ children: [new Paragraph({text: String(cell)})] })) }))
                    ];
                     docChildren.push(new DocxTable({ rows: tableRows, width: { size: 9000, type: WidthType.DXA } }));
                     docChildren.push(new Paragraph({ text: "", spacing: { after: 400 } }));
                }
            }
        }
        
        const doc = new Document({ sections: [{ children: docChildren }] });
        const blob = await Packer.toBlob(doc);
        saveAs(blob, `reporte-${new Date().toISOString().split('T')[0]}.docx`);
    }

    return (
        <DashboardLayout>
            <div className="space-y-6">
                <div>
                    <h1 className="text-3xl font-bold">Generación de Reportes Avanzados</h1>
                    <p className="text-muted-foreground">Configure y genere reportes detallados con filtros personalizados.</p>
                </div>
                <Card>
                    <CardHeader>
                        <CardTitle>Configuración de Reporte</CardTitle>
                        <CardDescription>Seleccione los filtros para generar un reporte a medida.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-8">
                        <div className="space-y-4">
                            <Label className="font-semibold">Tipos de Reporte a Incluir</Label>
                            <div className="flex items-center space-x-2">
                                <Checkbox
                                    id="all-reports"
                                    checked={selectedReportTypes.length === reportTypesOptions.length}
                                    onCheckedChange={() => handleReportTypeChange('all')}
                                />
                                <Label htmlFor="all-reports" className="font-medium">
                                    Seleccionar Todos / Deseleccionar Todos
                                </Label>
                            </div>
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                {reportTypesOptions.map(option => (
                                    <div key={option.id} className="flex items-center space-x-2">
                                        <Checkbox
                                            id={option.id}
                                            checked={selectedReportTypes.includes(option.id)}
                                            onCheckedChange={() => handleReportTypeChange(option.id)}
                                        />
                                        <Label htmlFor={option.id}>{option.label}</Label>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="space-y-2">
                                <Label htmlFor="resident" className="font-semibold">Residente</Label>
                                <Select value={selectedResidentId} onValueChange={setSelectedResidentId}>
                                    <SelectTrigger id="resident">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">Todos los residentes</SelectItem>
                                        {residents.map(r => (
                                            <SelectItem key={r.id} value={r.id}>
                                                {r.personalInfo.name} {r.personalInfo.lastName}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-2">
                                <Label className="font-semibold">Rango de Fechas</Label>
                                 <Popover>
                                    <PopoverTrigger asChild>
                                        <Button
                                        variant={"outline"}
                                        className="w-full justify-start text-left font-normal"
                                        >
                                        <CalendarIcon className="mr-2 h-4 w-4" />
                                        {dateRange?.from ? (
                                            dateRange.to ? (
                                            <>
                                                {format(dateRange.from, "LLL dd, y", { locale: es })} -{" "}
                                                {format(dateRange.to, "LLL dd, y", { locale: es })}
                                            </>
                                            ) : (
                                            format(dateRange.from, "LLL dd, y", { locale: es })
                                            )
                                        ) : (
                                            <span>Seleccionar un rango</span>
                                        )}
                                        </Button>
                                    </PopoverTrigger>
                                    <PopoverContent className="w-auto p-0" align="start">
                                        <Calendar
                                            initialFocus
                                            mode="range"
                                            defaultMonth={dateRange?.from}
                                            selected={dateRange}
                                            onSelect={setDateRange}
                                            numberOfMonths={2}
                                            locale={es}
                                        />
                                    </PopoverContent>
                                </Popover>
                            </div>
                        </div>
                        
                         <div className="space-y-4">
                            <Label className="font-semibold flex items-center gap-2"><Filter className="h-4 w-4" /> Filtros Avanzados</Label>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 rounded-lg border p-4">
                               <div className="space-y-2">
                                    <Label>Filtro de Texto Libre</Label>
                                    <Input 
                                        placeholder="Buscar en notas, observaciones..."
                                        value={filterText}
                                        onChange={e => setFilterText(e.target.value)}
                                        disabled={!selectedReportTypes.some(t => ['medical_notes', 'observation', 'activity'].includes(t))}
                                    />
                                    <p className="text-xs text-muted-foreground">Aplica a Notas Médicas, Observaciones y Actividades.</p>
                               </div>
                               <div className="space-y-2">
                                    <Label>Estado de Signos Vitales</Label>
                                     <div className="flex flex-wrap gap-2">
                                        {(['atencion', 'anormal'] as const).map(status => (
                                            <Button
                                                key={status}
                                                variant={vitalStatus.includes(status) ? 'default' : 'outline'}
                                                size="sm"
                                                onClick={() => {
                                                    setVitalStatus(prev => 
                                                        prev.includes(status) 
                                                        ? prev.filter(s => s !== status) 
                                                        : [...prev, status]
                                                    )
                                                }}
                                                disabled={!selectedReportTypes.includes('vital_signs')}
                                            >
                                                <Badge variant={status === 'anormal' ? 'destructive' : 'secondary'} className="mr-2 capitalize">{status}</Badge>
                                                {status.charAt(0).toUpperCase() + status.slice(1)}
                                            </Button>
                                        ))}
                                     </div>
                                     <p className="text-xs text-muted-foreground">Aplica solo al reporte de Signos Vitales.</p>
                               </div>
                            </div>
                        </div>

                    </CardContent>
                    <CardContent>
                         <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                 <Button disabled={isGenerating}>
                                    {isGenerating ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}
                                    Generar Reporte
                                    <ChevronDown className="ml-2 h-4 w-4" />
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent>
                                <DropdownMenuItem onSelect={() => generateReport('pdf')}><FileText className="mr-2 h-4 w-4" />PDF</DropdownMenuItem>
                                <DropdownMenuItem onSelect={() => generateReport('excel')}><FileSpreadsheet className="mr-2 h-4 w-4" />Excel</DropdownMenuItem>
                                <DropdownMenuItem onSelect={() => generateReport('word')}><FileCode className="mr-2 h-4 w-4" />Word</DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>
                    </CardContent>
                </Card>
            </div>
        </DashboardLayout>
    );

}
