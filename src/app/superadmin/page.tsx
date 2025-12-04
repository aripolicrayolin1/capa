
"use client";

import { useRequireAuth } from "@/hooks/use-require-auth";
import { DashboardLayout } from "@/components/dashboard/dashboard-layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Building, Palette, Lock, Notebook } from "lucide-react";
import Link from "next/link";
import { WelcomeBanner } from "@/components/dashboard/welcome-banner";

export default function SuperAdminDashboardPage() {
  const { user, isLoading: authLoading } = useRequireAuth("superadmin");

  if (authLoading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p>Cargando...</p>
      </div>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6 fade-in">
        <WelcomeBanner
          user={user}
          imageUrl="https://images.unsplash.com/photo-1451187580459-43490279c0fa?q=80&w=2072&auto=format&fit=crop"
          title="Panel de Super Administrador"
          description="Gestión central de la plataforma, clientes y personalización."
        />

        <Card>
            <CardHeader>
                <CardTitle>Acciones Globales</CardTitle>
                 <CardDescription>
                    Desde aquí puedes gestionar la configuración de toda la plataforma.
                </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-4 justify-center md:justify-start">
                 <Link href="/superadmin/management" passHref>
                    <Button variant="outline">
                        <Notebook className="mr-2 h-4 w-4" />
                        Centro de Gestión
                    </Button>
                </Link>
                <Link href="/superadmin/management" passHref>
                    <Button variant="outline">
                        <Building className="mr-2 h-4 w-4" />
                        Administrar Centros
                    </Button>
                </Link>
                 <Link href="/superadmin/management" passHref>
                    <Button variant="outline">
                        <Palette className="mr-2 h-4 w-4" />
                        Personalizar Apariencia
                    </Button>
                 </Link>
                 <Link href="/superadmin/management" passHref>
                    <Button variant="outline">
                        <Lock className="mr-2 h-4 w-4" />
                        Gestionar Permisos de Rol
                    </Button>
                 </Link>
            </CardContent>
        </Card>

      </div>
    </DashboardLayout>
  );
}
