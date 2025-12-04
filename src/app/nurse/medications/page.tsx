
"use client";

import { useRequireAuth } from "@/hooks/use-require-auth";
import { DashboardLayout } from "@/components/dashboard/dashboard-layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CheckCircle, Pill } from "lucide-react";
import { useData } from "@/context/data-context";
import { useToast } from "@/hooks/use-toast";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { format, isToday, isWithinInterval, startOfDay, endOfDay } from 'date-fns';
import { es } from 'date-fns/locale';
import type { Prescription } from "@/lib/types";

export default function NurseMedicationsPage() {
  const { user, isLoading } = useRequireAuth("nurse");
  const { residents, getPrescriptionsForResident, getMedicationLogsForResident, addMedicationLog } = useData();
  const { toast } = useToast();

  if (isLoading || !user) {
    return <div className="flex min-h-screen items-center justify-center"><p>Cargando...</p></div>;
  }
  
  const getActivePrescriptionsForToday = (residentId: string): Prescription[] => {
      const allPrescriptions = getPrescriptionsForResident(residentId);
      const today = new Date();
      return allPrescriptions.filter(p => {
          const startDate = startOfDay(new Date(p.startDate));
          const endDate = endOfDay(new Date(p.endDate));
          return isWithinInterval(today, { start: startDate, end: endDate });
      });
  }

  const handleAdminister = (prescriptionId: string, residentId: string) => {
    addMedicationLog({
      prescriptionId,
      residentId,
      nurseId: user.id,
      nurseName: user.name,
      timestamp: new Date().toISOString()
    });
    toast({ title: "Medicamento Registrado", description: "La administración ha sido registrada con éxito." });
  };
  
  const wasAdministeredToday = (prescriptionId: string, residentId: string) => {
      const logs = getMedicationLogsForResident(residentId);
      return logs.some(log => log.prescriptionId === prescriptionId && isToday(new Date(log.timestamp)));
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Hoja de Administración de Medicamentos</h1>
          <p className="text-muted-foreground">Registre la administración de los medicamentos activos para hoy.</p>
        </div>
        <Card className="glass-effect">
          <CardHeader>
            <CardTitle>Prescripciones Activas por Residente</CardTitle>
            <CardDescription>
              Expanda la sección de un residente para ver y administrar sus medicamentos del día.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Accordion type="single" collapsible className="w-full">
              {residents.map(resident => {
                const prescriptions = getActivePrescriptionsForToday(resident.id);
                return (
                  <AccordionItem value={resident.id} key={resident.id}>
                    <AccordionTrigger>
                      <span className="font-semibold text-lg">{resident.personalInfo.name} {resident.personalInfo.lastName}</span>
                    </AccordionTrigger>
                    <AccordionContent>
                      {prescriptions.length > 0 ? (
                        <div className="space-y-4">
                          {prescriptions.map(p => {
                            const administered = wasAdministeredToday(p.id, resident.id);
                            return(
                               <div key={p.id} className="flex items-center justify-between p-4 border rounded-lg">
                                <div>
                                  <p className="font-bold text-base">{p.medicationName}</p>
                                  <p className="text-sm text-muted-foreground">
                                    Dosis: {p.dose} - Frecuencia: {p.frequency}
                                  </p>
                                  <p className="text-xs text-muted-foreground/80">
                                    Tratamiento hasta: {format(new Date(p.endDate), 'PPP', { locale: es })}
                                  </p>
                                </div>
                                <Button 
                                    onClick={() => handleAdminister(p.id, resident.id)}
                                    disabled={administered}
                                    variant={administered ? "secondary" : "default"}
                                >
                                  {administered ? (
                                    <>
                                        <CheckCircle className="mr-2 h-4 w-4" /> Administrado
                                    </>
                                  ) : (
                                    <>
                                        <Pill className="mr-2 h-4 w-4" /> Marcar como Administrado
                                    </>
                                  )}
                                </Button>
                              </div>
                            )
                          })}
                        </div>
                      ) : (
                        <p className="text-sm text-muted-foreground text-center py-4">
                          Este residente no tiene medicamentos activos para hoy.
                        </p>
                      )}
                    </AccordionContent>
                  </AccordionItem>
                );
              })}
            </Accordion>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
