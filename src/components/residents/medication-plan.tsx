
"use client";

import { useState, useMemo } from "react";
import { useData } from "@/context/data-context";
import type { User, Prescription } from "@/lib/types";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { es } from 'date-fns/locale';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, isToday, isPast, parseISO, startOfDay, endOfDay } from 'date-fns';
import { CheckCircle2, XCircle, Pill, ChevronLeft, ChevronRight } from "lucide-react";
import { PrescriptionManager } from "./prescription-manager";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "../ui/scroll-area";


interface MedicationPlanProps {
  residentId: string;
  currentUser: User;
}

export function MedicationPlan({ residentId, currentUser }: MedicationPlanProps) {
  const { getPrescriptionsForResident, getMedicationLogsForResident } = useData();
  const [currentMonth, setCurrentMonth] = useState(new Date());

  const prescriptions = getPrescriptionsForResident(residentId);
  const medicationLogs = getMedicationLogsForResident(residentId);
  
  const daysInMonth = useMemo(() => {
    const start = startOfMonth(currentMonth);
    const end = endOfMonth(currentMonth);
    return eachDayOfInterval({ start, end });
  }, [currentMonth]);

  const getStatusForDay = (prescription: Prescription, day: Date) => {
      const logsForDay = medicationLogs.filter(log => 
          log.prescriptionId === prescription.id && isSameDay(parseISO(log.timestamp), day)
      );

      if (logsForDay.length > 0) {
          return 'administered';
      }

      const prescriptionStart = startOfDay(parseISO(prescription.startDate));
      const prescriptionEnd = endOfDay(parseISO(prescription.endDate));

      if (day >= prescriptionStart && day <= prescriptionEnd) {
          if (isPast(day) && !isToday(day)) {
              return 'missed';
          }
          return 'pending';
      }
      return 'inactive';
  }
  
  const StatusIcon = ({ status }: { status: 'administered' | 'missed' | 'pending' | 'inactive' }) => {
    switch (status) {
      case 'administered':
        return <CheckCircle2 className="h-4 w-4 text-green-500" title="Administrado" />;
      case 'missed':
        return <XCircle className="h-4 w-4 text-red-500" title="Omitido" />;
      case 'pending':
        return <Pill className="h-4 w-4 text-yellow-500" title="Pendiente" />;
      default:
        return null;
    }
  };

  const changeMonth = (amount: number) => {
      setCurrentMonth(prev => new Date(prev.getFullYear(), prev.getMonth() + amount, 1));
  }


  return (
    <Card>
      <CardHeader>
        <CardTitle>Plan de Medicación</CardTitle>
        <CardDescription>Calendario de administración y gestión de prescripciones.</CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="calendar">
            <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="calendar">Calendario de Administración</TabsTrigger>
                <TabsTrigger value="manage">Gestionar Prescripciones</TabsTrigger>
            </TabsList>
            <TabsContent value="calendar" className="mt-4">
                <div className="flex items-center justify-between mb-4">
                    <Button variant="outline" size="icon" onClick={() => changeMonth(-1)}>
                        <ChevronLeft className="h-4 w-4" />
                    </Button>
                    <h3 className="text-lg font-semibold capitalize">
                        {format(currentMonth, 'MMMM yyyy', { locale: es })}
                    </h3>
                    <Button variant="outline" size="icon" onClick={() => changeMonth(1)}>
                        <ChevronRight className="h-4 w-4" />
                    </Button>
                </div>
                <ScrollArea className="h-96">
                    <div className="grid grid-cols-1 gap-2 pr-4">
                        {daysInMonth.map(day => (
                            <div key={day.toString()} className={`p-3 rounded-lg border ${isToday(day) ? 'border-primary bg-primary/5' : ''}`}>
                                <p className={`font-semibold text-sm ${isToday(day) ? 'text-primary' : ''}`}>{format(day, 'd, EEEE', { locale: es })}</p>
                                <div className="mt-2 space-y-2">
                                {prescriptions.map(p => {
                                    const status = getStatusForDay(p, day);
                                    if (status === 'inactive') return null;
                                    return (
                                        <div key={p.id} className="flex items-center justify-between text-xs">
                                            <span className="text-muted-foreground">{p.medicationName}</span>
                                            <StatusIcon status={status} />
                                        </div>
                                    )
                                })}
                                {prescriptions.filter(p => getStatusForDay(p, day) !== 'inactive').length === 0 && (
                                     <p className="text-xs text-muted-foreground italic">Sin medicamentos programados.</p>
                                )}
                                </div>
                            </div>
                        ))}
                    </div>
                </ScrollArea>
            </TabsContent>
            <TabsContent value="manage" className="mt-4">
                <PrescriptionManager residentId={residentId} currentUser={currentUser} />
            </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
