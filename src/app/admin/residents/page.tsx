
"use client";

import { useRequireAuth } from "@/hooks/use-require-auth";
import { DashboardLayout } from "@/components/dashboard/dashboard-layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Eye, Trash2, Pencil } from "lucide-react";
import Link from "next/link";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { useData } from "@/context/data-context";
import { useToast } from "@/hooks/use-toast";
import { useState, useMemo } from "react";
import { AddEditResidentDialog } from "@/components/residents/add-edit-resident-dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import type { Resident } from "@/lib/types";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { calculateAge } from "@/lib/utils";
import { useAuth } from "@/context/auth-context";

export default function AdminResidentsPage() {
  const { user: currentUser } = useAuth();
  useRequireAuth("administrator");
  const { residents, deleteResident } = useData();
  const { toast } = useToast();
  const [residentToDelete, setResidentToDelete] = useState<Resident | null>(null);

  const centerResidents = useMemo(() => {
    if (currentUser?.role === 'superadmin') return residents;
    return residents.filter(r => r.centerId === currentUser?.centerId);
  }, [residents, currentUser]);

  const handleDelete = () => {
    if (residentToDelete) {
      deleteResident(residentToDelete.id);
      toast({
        title: "Residente Eliminado",
        description: `El registro de ${residentToDelete.personalInfo.name} ${residentToDelete.personalInfo.lastName} ha sido eliminado.`,
      });
      setResidentToDelete(null);
    }
  }
  
  const getInitials = (name: string, lastName: string) => {
    if (!name || !lastName) return 'R';
    return `${name[0]}${lastName[0]}`.toUpperCase();
  }


  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold">Gestionar Residentes</h1>
            <p className="text-muted-foreground">Añada, edite o elimine registros de residentes.</p>
          </div>
          <AddEditResidentDialog 
            onSuccess={() => toast({ title: "Éxito", description: "Residente añadido correctamente."})}
          />
        </div>
        <Card>
          <CardHeader>
            <CardTitle>Lista de Residentes</CardTitle>
            <CardDescription>
              A continuación se muestran todos los residentes en el sistema.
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
                {centerResidents.map((resident) => {
                  const age = calculateAge(resident.personalInfo.birthDate);
                  return (
                  <TableRow key={resident.id}>
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-3">
                        <Avatar>
                          <AvatarImage src={resident.personalInfo.imageUrl} />
                          <AvatarFallback>{getInitials(resident.personalInfo.name, resident.personalInfo.lastName)}</AvatarFallback>
                        </Avatar>
                        <span>{`${resident.personalInfo.name} ${resident.personalInfo.lastName}`}</span>
                      </div>
                    </TableCell>
                    <TableCell>{age > 0 ? `${age} años` : 'Menos de un año'}</TableCell>
                    <TableCell><Badge variant="secondary">{resident.personalInfo.area}</Badge></TableCell>
                    <TableCell className="text-right space-x-2">
                       <Link href={`/residents/${resident.id}`} passHref>
                          <Button variant="outline" size="icon" title="Ver Perfil">
                            <Eye className="h-4 w-4" />
                          </Button>
                       </Link>
                        <AddEditResidentDialog 
                          resident={resident}
                          onSuccess={() => toast({ title: "Éxito", description: "Residente actualizado correctamente."})}
                        >
                          <Button variant="outline" size="icon" title="Editar">
                           <Pencil className="h-4 w-4" />
                          </Button>
                        </AddEditResidentDialog>
                       <AlertDialog>
                          <AlertDialogTrigger asChild>
                             <Button variant="destructive" size="icon" title="Eliminar" onClick={() => setResidentToDelete(resident)}>
                                <Trash2 className="h-4 w-4" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>¿Está seguro?</AlertDialogTitle>
                              <AlertDialogDescription>
                                Esta acción no se puede deshacer. Esto eliminará permanentemente el registro del residente
                                <span className="font-bold">{residentToDelete && ` ${residentToDelete.personalInfo.name} ${residentToDelete.personalInfo.lastName}`}</span>.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel onClick={() => setResidentToDelete(null)}>Cancelar</AlertDialogCancel>
                              <AlertDialogAction onClick={handleDelete}>Eliminar</AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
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

    
