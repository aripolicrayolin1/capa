
"use client";

import { useRequireAuth } from "@/hooks/use-require-auth";
import { DashboardLayout } from "@/components/dashboard/dashboard-layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Eye } from "lucide-react";
import Link from "next/link";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useData } from "@/context/data-context";
import { calculateAge } from "@/lib/utils";

export default function NurseResidentsPage() {
  useRequireAuth("nurse");
  const { residents } = useData();

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Residentes</h1>
          <p className="text-muted-foreground">Lista de todos los residentes asignados.</p>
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

    