
"use client";

import { useRequireAuth } from "@/hooks/use-require-auth";
import { DashboardLayout } from "@/components/dashboard/dashboard-layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Eye, Check } from "lucide-react";
import Link from "next/link";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useData } from "@/context/data-context";
import { NurseHealthDashboard } from "@/components/nurse/nurse-health-dashboard";
import type { Task, VitalSignsLog } from "@/lib/types";
import { calculateAge } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { WelcomeBanner } from "@/components/dashboard/welcome-banner";

export default function NurseDashboardPage() {
  const { user, isLoading: authLoading } = useRequireAuth("nurse");
  const { residents, getAllVitalSignsLogs, getTasksForUser, updateTask, isLoading: dataLoading } = useData();
  
  const vitalSignsLogs: VitalSignsLog[] = getAllVitalSignsLogs();
  const { toast } = useToast();

  if (authLoading || dataLoading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p>Cargando...</p>
      </div>
    );
  }
  
  const tasks = getTasksForUser(user.id);

  const handleCompleteTask = (task: Task) => {
    updateTask({ ...task, isCompleted: true, completedAt: new Date().toISOString() });
    toast({ title: "Tarea Completada", description: "La tarea ha sido marcada como completada." });
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <WelcomeBanner
          user={user}
          imageUrl="https://images.unsplash.com/photo-1584515933487-779824d29309?q=80&w=2070&auto=format&fit=crop"
          title="Dashboard de Enfermería"
          description="Tus tareas pendientes y resumen de salud de los residentes."
        />

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
          <div className="lg:col-span-4">
             <NurseHealthDashboard residents={residents} vitalSignsLogs={vitalSignsLogs} />
          </div>
          <Card className="lg:col-span-3">
              <CardHeader>
                  <CardTitle>Tareas Pendientes</CardTitle>
                  <CardDescription>Tus tareas asignadas para hoy.</CardDescription>
              </CardHeader>
              <CardContent>
                  {tasks.length > 0 ? (
                      <ul className="space-y-3">
                          {tasks.map(task => (
                              <li key={task.id} className="flex items-center justify-between p-2 rounded-md bg-muted/50">
                                  <div className="text-sm">
                                      <p className="font-medium">{task.description}</p>
                                      <p className="text-xs text-muted-foreground">
                                          Para: {residents.find(r => r.id === task.residentId)?.personalInfo.name || 'N/A'}
                                      </p>
                                  </div>
                                  <Button size="icon" variant="outline" onClick={() => handleCompleteTask(task)} title="Marcar como completada">
                                      <Check className="h-4 w-4 text-green-600" />
                                  </Button>
                              </li>
                          ))}
                      </ul>
                  ) : (
                      <p className="text-sm text-center text-muted-foreground pt-8">No tienes tareas pendientes.</p>
                  )}
              </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Lista de Residentes</CardTitle>
            <CardDescription>
              Seleccione un residente para ver su perfil y registrar cuidados diarios.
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
                )})}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
