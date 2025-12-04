
"use client"

import * as React from "react"
import { Pie, PieChart, Cell, ResponsiveContainer, Legend, Tooltip } from "recharts"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { ChartContainer, ChartTooltipContent } from "@/components/ui/chart"
import type { VitalSignsLog, Resident } from "@/lib/types"
import { Separator } from "../ui/separator"
import { AlertTriangle, ShieldAlert, HeartPulse } from "lucide-react"

// Configuración de colores y etiquetas para la gráfica de signos vitales.
const chartConfig = {
  vitals: {
    label: "Signos Vitales",
  },
  Normal: {
    label: "Normal",
    color: "hsl(var(--chart-1))",
  },
  Atención: {
    label: "Atención",
    color: "hsl(var(--chart-2))",
  },
  Anormal: {
    label: "Anormal",
    color: "hsl(var(--chart-5))",
  },
} satisfies React.ComponentProps<typeof ChartContainer>["config"]

interface NurseHealthDashboardProps {
    residents: Resident[];
    vitalSignsLogs: VitalSignsLog[];
}

export function NurseHealthDashboard({ residents, vitalSignsLogs }: NurseHealthDashboardProps) {
    // ---- LÓGICA PARA LA GRÁFICA DE SIGNOS VITALES ----
    // Esta sección prepara los datos para la gráfica de anillo.
    const vitalSignsSummary = React.useMemo(() => {
        // 1. Calcula el tiempo de hace 24 horas para filtrar solo los registros recientes.
        const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
        
        // 2. Filtra los `vitalSignsLogs` para quedarse solo con los de las últimas 24 horas.
        const recentLogs = vitalSignsLogs.filter(log => new Date(log.timestamp) > twentyFourHoursAgo);

        // 3. Agrupa y cuenta los registros según su `status` ('normal', 'atencion', 'anormal').
        //    Usa un objeto 'acc' (acumulador) para mantener el conteo.
        const summary = recentLogs.reduce((acc, log) => {
            const statusLabel = log.status.charAt(0).toUpperCase() + log.status.slice(1);
            const key = statusLabel === 'Atencion' ? 'Atención' : statusLabel;
            acc[key] = (acc[key] || 0) + 1;
            return acc;
        }, {} as Record<string, number>);
        
        // 4. Formatea los datos para que la librería de gráficas (Recharts) pueda mostrarlos.
        //    Convierte el objeto de conteo en un array de objetos.
        return Object.entries(summary).map(([name, value]) => ({
            name,
            value,
            fill: `var(--color-${name})`
        }));
    }, [vitalSignsLogs]);
    
    // ---- LÓGICA PARA LA LISTA DE ALERTAS RECIENTES ----
    // Esta sección prepara los datos para la tarjeta de "Alertas Recientes".
    const recentAbnormalLogs = React.useMemo(() => {
        return vitalSignsLogs
            // 1. Filtra los registros para mostrar solo los que tienen estado 'anormal' o 'atencion'.
            .filter(log => log.status === 'anormal' || log.status === 'atencion')
            // 2. Ordena los resultados para mostrar los más recientes primero (de más nuevo a más viejo).
            .sort((a,b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
            // 3. Se queda solo con los 5 resultados más recientes.
            .slice(0, 5);
    }, [vitalSignsLogs]);

    const getResidentName = (id: string) => {
        const resident = residents.find(r => r.id === id);
        return resident ? `${resident.personalInfo.name} ${resident.personalInfo.lastName}` : 'N/A';
    }

    const AlertIcon = ({ status }: { status: 'anormal' | 'atencion' | 'normal' }) => {
        switch (status) {
            case 'anormal': return <AlertTriangle className="h-5 w-5 text-red-500 mt-1" />;
            case 'atencion': return <ShieldAlert className="h-5 w-5 text-yellow-500 mt-1" />;
            default: return <HeartPulse className="h-5 w-5 text-green-500 mt-1" />;
        }
    }


  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
        <Card className="lg:col-span-4">
            <CardHeader>
                <CardTitle>Resumen de Signos Vitales (Últimas 24h)</CardTitle>
                <CardDescription>Proporción de registros por estado de salud.</CardDescription>
            </CardHeader>
            <CardContent className="h-[250px]">
                 <ChartContainer config={chartConfig} className="w-full h-full">
                    <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                            <Tooltip content={<ChartTooltipContent nameKey="name" hideLabel />} />
                            <Pie
                                data={vitalSignsSummary}
                                cx="50%"
                                cy="50%"
                                labelLine={false}
                                innerRadius={60}
                                outerRadius={80}
                                paddingAngle={5}
                                dataKey="value"
                                label={({ name, percent }) => `${(percent * 100).toFixed(0)}%`}
                            >
                                {vitalSignsSummary.map((entry) => (
                                <Cell key={`cell-${entry.name}`} fill={entry.fill} stroke={entry.fill} />
                                ))}
                            </Pie>
                            <Legend iconType="circle" />
                        </PieChart>
                    </ResponsiveContainer>
                 </ChartContainer>
            </CardContent>
        </Card>
        <Card className="lg:col-span-3">
             <CardHeader>
                <CardTitle>Alertas de Signos Vitales Recientes</CardTitle>
                <CardDescription>Últimos registros que requieren atención.</CardDescription>
             </CardHeader>
             <CardContent className="space-y-4">
                {recentAbnormalLogs.length > 0 ? recentAbnormalLogs.map(log => (
                    <div key={log.id} className="flex items-start gap-4 p-2 rounded-lg hover:bg-muted/50 transition-colors">
                        <div className="flex flex-col items-center">
                            <AlertIcon status={log.status} />
                        </div>
                        <div className="text-sm w-full">
                            <div className="flex justify-between">
                                <p className="font-medium">
                                    {getResidentName(log.residentId)}
                                </p>
                                <p className="text-xs text-muted-foreground">
                                    {new Date(log.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                                </p>
                            </div>
                            <Separator className="my-1"/>
                             <p className="text-xs text-muted-foreground">
                                {`TA: ${log.bloodPressure || 'N/A'}, FC: ${log.heartRate || 'N/A'}, SpO2: ${log.spo2 || 'N/A'}%, Temp: ${log.temperature || 'N/A'}°C`}
                            </p>
                            
                        </div>
                    </div>
                ))
                : <p className="text-sm text-center text-muted-foreground pt-8">No hay alertas recientes.</p>
                }
             </CardContent>
        </Card>
    </div>
  )
}
