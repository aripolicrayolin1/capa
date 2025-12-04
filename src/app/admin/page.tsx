
"use client";

import { useRequireAuth } from "@/hooks/use-require-auth";
import { DashboardLayout } from "@/components/dashboard/dashboard-layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Users, UserPlus, FileText, BedDouble, UserCheck, AlertTriangle, Notebook, Search, Bell } from "lucide-react";
import Link from "next/link";
import { useData } from "@/context/data-context";
import { useMemo, useState } from "react";
import { calculateAge } from "@/lib/utils";
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel } from "@/components/ui/alert-dialog";
import type { Resident, User } from "@/lib/types";
import { AdminHealthDashboard } from "@/components/admin/admin-health-dashboard";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";

export default function AdminDashboardPage() {
  const { user, isLoading: authLoading } = useRequireAuth("administrator");
  const { 
    users, 
    residents,
    areas,
    getAllVitalSignsLogs,
    getAllFeedingLogs,
    getAllHygieneLogs,
    getAllMoodLogs,
    getAllTherapyLogs,
    getAllActivityLogs,
    getAllObservationLogs,
    isLoading: dataLoading 
  } = useData();
  
  const [modalContent, setModalContent] = useState<{ title: string; description: string; data: React.ReactNode } | null>(null);

  const dailyLogs = useMemo(() => [
    ...getAllVitalSignsLogs(), ...getAllFeedingLogs(), ...getAllHygieneLogs(), 
    ...getAllMoodLogs(), ...getAllTherapyLogs(), ...getAllActivityLogs(), 
    ...getAllObservationLogs()
  ], [getAllVitalSignsLogs, getAllFeedingLogs, getAllHygieneLogs, getAllMoodLogs, getAllTherapyLogs, getAllActivityLogs, getAllObservationLogs]);


  const { kpiData, criticalAlertsDetails, residentsByAgeGroup } = useMemo(() => {
    const totalBeds = areas.reduce((sum, area) => sum + area.bedCount, 0);
    const residentCount = residents.length;
    const occupationRate = totalBeds > 0 ? (residentCount / totalBeds) * 100 : 0;
    
    const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    
    const criticalLogs = getAllVitalSignsLogs().filter(log => 
        new Date(log.timestamp) > twentyFourHoursAgo && log.status === 'anormal'
    );
    
    const residentAlerts: Record<string, string[]> = {};
    criticalLogs.forEach(log => {
      if (!residentAlerts[log.residentId]) {
        residentAlerts[log.residentId] = [];
      }
      const details = [
        log.bloodPressure && `TA: ${log.bloodPressure}`,
        log.heartRate && `FC: ${log.heartRate}`,
        log.spo2 && `SpO2: ${log.spo2}%`,
        log.temperature && `Temp: ${log.temperature}°C`,
        log.glucose && `Glucosa: ${log.glucose}mg/dL`,
      ].filter(Boolean).join(', ');
      residentAlerts[log.residentId].push(details);
    });

    const criticalAlertsDetails = Object.entries(residentAlerts).map(([residentId, details]) => ({
        resident: residents.find(r => r.id === residentId),
        details,
    }));

    const residentsByAgeGroup = residents.reduce((acc, resident) => {
      const age = calculateAge(resident.personalInfo.birthDate);
      let group = '90+';
      if (age < 70) group = '60-69';
      else if (age < 80) group = '70-79';
      else if (age < 90) group = '80-89';
      
      if (!acc[group]) acc[group] = [];
      acc[group].push(resident);
      return acc;
    }, {} as Record<string, Resident[]>);


    return {
      kpiData: {
        occupationRate: occupationRate.toFixed(1),
        staffCount: users.filter(u => u.role !== 'administrator').length,
        criticalAlertsToday: criticalAlertsDetails.length,
        totalBeds,
        residentCount
      },
      criticalAlertsDetails,
      residentsByAgeGroup
    };
  }, [residents, users, areas, getAllVitalSignsLogs]);


  if (authLoading || dataLoading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p>Cargando...</p>
      </div>
    );
  }

  const handleKpiClick = (kpi: 'occupation' | 'staff' | 'alerts' | 'age', group?: string) => {
        let title = '', description = '', dataNode: React.ReactNode = null;

        switch (kpi) {
            case 'occupation':
                title = 'Lista de Residentes';
                description = `Actualmente hay ${residents.length} residente(s) en el centro.`;
                dataNode = (
                    <ul className="space-y-2">
                        {residents.map(r => <li key={r.id} className="text-sm">{r.personalInfo.name} {r.personalInfo.lastName}</li>)}
                    </ul>
                );
                break;
            case 'staff':
                const staff = users.filter(u => u.role !== 'administrator');
                title = 'Personal Registrado';
                description = `Hay ${staff.length} miembro(s) del personal.`;
                 dataNode = (
                    <ul className="space-y-2">
                        {staff.map(s => <li key={s.id} className="text-sm">{s.name} - <span className="capitalize font-medium">{s.role === 'doctor' ? 'Médico' : 'Enfermero/a'}</span></li>)}
                    </ul>
                );
                break;
            case 'alerts':
                title = 'Detalle de Alertas Críticas (24h)';
                description = `Se han registrado ${criticalAlertsDetails.length} residente(s) con signos vitales anormales.`;
                 dataNode = (
                    <ul className="space-y-3">
                        {criticalAlertsDetails.map(({ resident, details }, index) => resident ? (
                           <li key={index} className="text-sm p-2 border rounded-lg">
                                <p className="font-semibold">{resident.personalInfo.name} {resident.personalInfo.lastName}</p>
                                <ul className="list-disc pl-5 mt-1">
                                  {details.map((d, i) => <li key={i} className="text-xs text-destructive">{d}</li>)}
                                </ul>
                           </li>
                        ) : null)}
                    </ul>
                );
                break;
            case 'age':
                if (group) {
                    const residentsInGroup = residentsByAgeGroup[group] || [];
                    title = `Residentes en el rango de edad: ${group}`;
                    description = `Hay ${residentsInGroup.length} residente(s) en este grupo.`;
                    dataNode = (
                        <ul className="space-y-2">
                            {residentsInGroup.map(r => 
                                <li key={r.id} className="text-sm">
                                    {r.personalInfo.name} {r.personalInfo.lastName} ({calculateAge(r.personalInfo.birthDate)} años)
                                </li>
                            )}
                        </ul>
                    );
                }
                break;
        }

        setModalContent({ title, description, data: dataNode });
  };
  

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
            <h1 className="text-3xl font-bold">Resumen del Centro</h1>
             <div className="relative w-full max-w-sm">
                 <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                 <Input placeholder="Buscar residente..." className="pl-10" />
            </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card className="cursor-pointer hover:shadow-md transition-shadow" onClick={() => handleKpiClick('occupation')}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Ocupación</CardTitle>
                <BedDouble className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
                <div className="text-2xl font-bold">{kpiData.occupationRate}%</div>
                <p className="text-xs text-muted-foreground">{kpiData.residentCount} de {kpiData.totalBeds} camas</p>
            </CardContent>
          </Card>
          <Card className="cursor-pointer hover:shadow-md transition-shadow" onClick={() => handleKpiClick('staff')}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Personal Registrado</CardTitle>
                <UserCheck className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
                <div className="text-2xl font-bold">+{kpiData.staffCount}</div>
                <p className="text-xs text-muted-foreground">médicos y enfermeras</p>
            </CardContent>
          </Card>
          <Card className="cursor-pointer hover:shadow-md transition-shadow" onClick={() => handleKpiClick('alerts')}>
             <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Alertas Críticas (24h)</CardTitle>
                <AlertTriangle className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
                <div className="text-2xl font-bold">{kpiData.criticalAlertsToday}</div>
                <p className="text-xs text-muted-foreground">{kpiData.criticalAlertsToday === 1 ? 'residente con anomalías' : 'residentes con anomalías'}</p>
            </CardContent>
          </Card>
          <Card>
             <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Notificaciones</CardTitle>
                <Bell className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
                <div className="text-2xl font-bold">+5</div>
                <p className="text-xs text-muted-foreground">actualizaciones y tareas</p>
            </CardContent>
          </Card>
        </div>

        <AdminHealthDashboard 
            residents={residents}
            users={users}
            vitalSignsLogs={getAllVitalSignsLogs()}
            dailyLogs={dailyLogs}
            onBarClick={(data: any) => handleKpiClick('age', data.activePayload[0].payload.name)}
        />
        
        <AlertDialog open={!!modalContent} onOpenChange={(open) => !open && setModalContent(null)}>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>{modalContent?.title}</AlertDialogTitle>
                    <AlertDialogDescription>
                       {modalContent?.description}
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <div className="max-h-60 overflow-y-auto pr-2">
                    {modalContent?.data}
                </div>
                <AlertDialogFooter>
                    <AlertDialogCancel>Cerrar</AlertDialogCancel>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
      </div>
    </DashboardLayout>
  );
}
