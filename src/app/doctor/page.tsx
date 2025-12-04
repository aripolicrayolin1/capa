
"use client";

import { useRequireAuth } from "@/hooks/use-require-auth";
import { DashboardLayout } from "@/components/dashboard/dashboard-layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Eye } from "lucide-react";
import Link from "next/link";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useData } from "@/context/data-context";
import { NurseHealthDashboard } from "@/components/nurse/nurse-health-dashboard";
import type { VitalSignsLog } from "@/lib/types";
import { calculateAge } from "@/lib/utils";
import { WelcomeBanner } from "@/components/dashboard/welcome-banner";

export default function DoctorDashboardPage() {
  const { user, isLoading: authLoading } = useRequireAuth("doctor");
  const { residents, getAllVitalSignsLogs, isLoading: dataLoading } = useData();
  
  const vitalSignsLogs: VitalSignsLog[] = getAllVitalSignsLogs();


  if (authLoading || dataLoading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p>Cargando...</p>
      </div>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <WelcomeBanner
          user={user}
          imageUrl="https://images.unsplash.com/photo-1532938911079-1b06ac7ceec7?q=80&w=2172&auto=format&fit=crop"
          title="Dashboard del Médico"
          description="Resumen de salud de los residentes y acceso a perfiles."
        />
        
        <NurseHealthDashboard residents={residents} vitalSignsLogs={vitalSignsLogs} />

        <Card>
          <CardHeader>
            <CardTitle>Lista de Residentes</CardTitle>
            <CardDescription>
              A continuación se muestran los residentes actualmente en el sistema.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nombre Completo</TableHead>
                  <TableHead>Edad</TableHead>
                  <TableHead>Área</TableHead>
                  <TableHead className="text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {residents.map((resident) => {
                  const age = calculateAge(resident.personalInfo.birthDate);
                  return (
                    <TableRow key={resident.id}>
                        <TableCell className="font-medium">{`${resident.personalInfo.name} ${resident.personalInfo.lastName}`}</TableCell>
                        <TableCell>{age > 0 ? `${age} años` : 'Menos de un año'}</TableCell>
                        <TableCell>{resident.personalInfo.area}</TableCell>
                        <TableCell className="text-right">
                           <Link href={`/residents/${resident.id}`} passHref>
                              <Button variant="outline" size="sm">
                                <Eye className="mr-2 h-4 w-4" /> Ver Perfil
                              </Button>
                           </Link>
                        </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
