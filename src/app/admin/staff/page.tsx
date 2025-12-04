
"use client";

import { useRequireAuth } from "@/hooks/use-require-auth";
import { DashboardLayout } from "@/components/dashboard/dashboard-layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Trash2, Pencil } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { useData } from "@/context/data-context";
import { useToast } from "@/hooks/use-toast";
import { useState, useMemo } from "react";
import { AddEditStaffDialog } from "@/components/staff/add-edit-staff-dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import type { User } from "@/lib/types";
import { useAuth } from "@/context/auth-context";

export default function AdminStaffPage() {
  const { user: currentUser } = useAuth();
  useRequireAuth("administrator");
  const { users, deleteUser } = useData();
  const { toast } = useToast();
  const [staffToDelete, setStaffToDelete] = useState<User | null>(null);

  const staff = useMemo(() => {
    // Superadmin sees all staff except themselves
    if(currentUser?.role === 'superadmin') {
      return users.filter(u => u.role !== 'superadmin');
    }
    // Regular admin sees only staff from their center
    return users.filter(u => u.centerId === currentUser?.centerId && u.role !== 'administrator');
  }, [users, currentUser]);


  const getRoleLabel = (role: string) => {
    switch (role) {
      case 'administrator': return 'Admin de Centro';
      case 'doctor': return 'Médico';
      case 'nurse': return 'Enfermero/a';
      default: return 'N/A';
    }
  }
  
  const handleDelete = () => {
    if(staffToDelete){
      deleteUser(staffToDelete.id);
      toast({
        title: "Personal Eliminado",
        description: `El registro de ${staffToDelete.name} ha sido eliminado.`,
      });
      setStaffToDelete(null);
    }
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold">Gestionar Personal</h1>
            <p className="text-muted-foreground">Añada, edite o elimine registros de personal.</p>
          </div>
          <AddEditStaffDialog 
            onSuccess={() => toast({ title: "Éxito", description: "Personal añadido correctamente."})}
          />
        </div>
        <Card>
          <CardHeader>
            <CardTitle>Lista de Personal</CardTitle>
            <CardDescription>
              Personal médico y de enfermería registrado en el sistema.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nombre Completo</TableHead>
                  <TableHead>Rol</TableHead>
                  <TableHead>Usuario</TableHead>
                  <TableHead className="text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {staff.map((member) => (
                  <TableRow key={member.id}>
                    <TableCell className="font-medium">{member.name}</TableCell>
                    <TableCell><Badge variant={member.role === 'doctor' ? 'default' : 'secondary'}>{getRoleLabel(member.role)}</Badge></TableCell>
                    <TableCell>{member.username}</TableCell>
                    <TableCell className="text-right space-x-2">
                       <AddEditStaffDialog 
                        staffMember={member}
                        onSuccess={() => toast({ title: "Éxito", description: "Personal actualizado."})}
                       >
                          <Button variant="outline" size="icon" title="Editar">
                            <Pencil className="h-4 w-4" />
                          </Button>
                       </AddEditStaffDialog>

                       <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button variant="destructive" size="icon" title="Eliminar" onClick={() => setStaffToDelete(member)}>
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>¿Está seguro?</AlertDialogTitle>
                              <AlertDialogDescription>
                                Esta acción no se puede deshacer. Esto eliminará permanentemente el registro de 
                                <span className="font-bold">{staffToDelete && ` ${staffToDelete.name}`}</span>.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel onClick={() => setStaffToDelete(null)}>Cancelar</AlertDialogCancel>
                              <AlertDialogAction onClick={handleDelete}>Eliminar</AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
