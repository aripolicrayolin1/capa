
"use client";

import { useState, useMemo } from "react";
import { useRequireAuth } from "@/hooks/use-require-auth";
import { DashboardLayout } from "@/components/dashboard/dashboard-layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useData } from "@/context/data-context";
import { useToast } from "@/hooks/use-toast";
import type { AreaManagement, AuditLog, Center, User } from "@/lib/types";
import { BedDouble, BookUser, Save, Building, Users, UserPlus, Trash2, Pencil } from "lucide-react";
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { AddEditCenterDialog } from "@/components/superadmin/add-edit-center-dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { AddEditStaffDialog } from "@/components/staff/add-edit-staff-dialog";

export default function SuperAdminManagementPage() {
    useRequireAuth("superadmin");
    const { areas, updateArea, auditLogs, centers, users, deleteCenter, deleteUser } = useData();
    const { toast } = useToast();
    const [bedCounts, setBedCounts] = useState<Record<string, number>>(() => 
        (areas || []).reduce((acc, area) => ({ ...acc, [area.id]: area.bedCount }), {})
    );
    const [centerToDelete, setCenterToDelete] = useState<Center | null>(null);
    const [staffToDelete, setStaffToDelete] = useState<User | null>(null);

    const handleBedCountChange = (areaId: string, value: string) => {
        const count = parseInt(value, 10);
        if (!isNaN(count)) {
            setBedCounts(prev => ({ ...prev, [areaId]: count }));
        }
    };

    const handleSaveChanges = (area: AreaManagement) => {
        const newBedCount = bedCounts[area.id];
        if (typeof newBedCount === 'number') {
            updateArea({ ...area, bedCount: newBedCount });
            toast({ title: "Guardado", description: `El número de camas para ${area.name} ha sido actualizado.` });
        }
    };
    
    const sortedAuditLogs = useMemo(() => {
        if (!auditLogs) return [];
        return [...auditLogs].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    }, [auditLogs]);

    const getCenterAdmins = (centerId: string) => {
        if (!users) return [];
        return users.filter(u => u.role === 'administrator' && u.centerId === centerId);
    }
    
    const handleDeleteCenter = () => {
        if (!centerToDelete) return;
        deleteCenter(centerToDelete.id);
        toast({ title: "Centro Eliminado", description: `El centro '${centerToDelete.name}' ha sido eliminado.` });
        setCenterToDelete(null);
    }
    
    const handleDeleteStaff = () => {
        if (!staffToDelete) return;
        deleteUser(staffToDelete.id);
        toast({ title: "Personal Eliminado", description: `El usuario '${staffToDelete.name}' ha sido eliminado.` });
        setStaffToDelete(null);
    }


    return (
        <DashboardLayout>
            <div className="space-y-6">
                <div>
                    <h1 className="text-3xl font-bold">Centro de Gestión Global</h1>
                    <p className="text-muted-foreground">Administre la configuración de los centros, áreas y audite la actividad del sistema.</p>
                </div>
                <div className="space-y-6">
                     <Card>
                        <CardHeader className="flex flex-row justify-between items-center">
                            <div>
                                <CardTitle className="flex items-center gap-2"><Building /> Administrar Centros</CardTitle>
                                <CardDescription>Añada, edite o elimine los centros de asilo en la plataforma.</CardDescription>
                            </div>
                            <AddEditCenterDialog onSuccess={() => toast({title: 'Éxito', description: 'Centro guardado'})} />
                        </CardHeader>
                        <CardContent className="space-y-4">
                            {centers && centers.map(center => (
                                <Card key={center.id}>
                                    <CardHeader>
                                        <div className="flex justify-between items-start">
                                            <div>
                                                <CardTitle className="text-xl">{center.name}</CardTitle>
                                                <CardDescription>{center.tagline}</CardDescription>
                                            </div>
                                            <div className="flex gap-2">
                                                 <AddEditCenterDialog center={center} onSuccess={() => toast({title: 'Éxito', description: 'Centro actualizado'})}>
                                                    <Button variant="outline" size="icon"><Pencil className="h-4 w-4" /></Button>
                                                 </AddEditCenterDialog>
                                                 <Button variant="destructive" size="icon" onClick={() => setCenterToDelete(center)}><Trash2 className="h-4 w-4" /></Button>
                                            </div>
                                        </div>
                                    </CardHeader>
                                    <CardContent>
                                        <h4 className="font-semibold mb-2 flex items-center gap-2"><Users className="h-4 w-4"/>Administradores del Centro</h4>
                                        <div className="space-y-2">
                                            {getCenterAdmins(center.id).map(admin => (
                                                <div key={admin.id} className="flex justify-between items-center text-sm p-2 bg-muted/50 rounded-md">
                                                    <span>{admin.name} ({admin.username})</span>
                                                     <Button variant="ghost" size="icon" onClick={() => setStaffToDelete(admin)}><Trash2 className="h-4 w-4 text-destructive"/></Button>
                                                </div>
                                            ))}
                                            <AddEditStaffDialog 
                                                forceRole="administrator"
                                                forceCenterId={center.id}
                                                onSuccess={() => toast({title: 'Éxito', description: 'Administrador añadido.'})}
                                            >
                                                <Button variant="outline" size="sm"><UserPlus className="mr-2 h-4 w-4"/>Añadir Administrador</Button>
                                            </AddEditStaffDialog>
                                        </div>
                                    </CardContent>
                                </Card>
                            ))}
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2"><BedDouble /> Gestión de Áreas y Camas</CardTitle>
                            <CardDescription>Defina el número de camas disponibles para cada área (global).</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="space-y-4">
                                {areas && areas.map(area => (
                                    <div key={area.id} className="flex items-center justify-between gap-4 p-2 rounded-lg border">
                                        <span className="font-medium">{area.name}</span>
                                        <div className="flex items-center gap-2">
                                            <Input 
                                                type="number" 
                                                className="w-20 h-9"
                                                value={bedCounts[area.id] || ''}
                                                onChange={(e) => handleBedCountChange(area.id, e.target.value)}
                                            />
                                            <Button size="icon" className="h-9 w-9" onClick={() => handleSaveChanges(area)}>
                                                <Save className="h-4 w-4" />
                                            </Button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </CardContent>
                    </Card>
                     <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2"><BookUser/> Log de Auditoría</CardTitle>
                            <CardDescription>Registro de acciones importantes en el sistema.</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Fecha</TableHead>
                                        <TableHead>Usuario</TableHead>
                                        <TableHead>Acción</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {sortedAuditLogs.slice(0, 10).map(log => (
                                        <TableRow key={log.id}>
                                            <TableCell className="text-xs">{format(new Date(log.timestamp), 'Pp', { locale: es })}</TableCell>
                                            <TableCell>{log.userName}</TableCell>
                                            <TableCell>{log.details}</TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </CardContent>
                    </Card>
                </div>
            </div>
            
            <AlertDialog open={!!centerToDelete} onOpenChange={(open) => !open && setCenterToDelete(null)}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                    <AlertDialogTitle>¿Eliminar este centro?</AlertDialogTitle>
                    <AlertDialogDescription>
                        Esta acción no se puede deshacer. Se borrará el centro "{centerToDelete?.name}" y se desvinculará a todo su personal. Los residentes no serán eliminados pero quedarán huérfanos.
                    </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                    <AlertDialogCancel>Cancelar</AlertDialogCancel>
                    <AlertDialogAction onClick={handleDeleteCenter} className="bg-destructive hover:bg-destructive/90">
                        <Trash2 className="mr-2 h-4 w-4"/>
                        Eliminar Centro
                    </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
            <AlertDialog open={!!staffToDelete} onOpenChange={(open) => !open && setStaffToDelete(null)}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                    <AlertDialogTitle>¿Eliminar a este usuario?</AlertDialogTitle>
                    <AlertDialogDescription>
                        Esta acción no se puede deshacer. Se borrará permanentemente el registro de "{staffToDelete?.name}".
                    </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                    <AlertDialogCancel>Cancelar</AlertDialogCancel>
                    <AlertDialogAction onClick={handleDeleteStaff} className="bg-destructive hover:bg-destructive/90">
                        <Trash2 className="mr-2 h-4 w-4"/>
                        Eliminar Usuario
                    </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </DashboardLayout>
    );
}
