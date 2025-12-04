"use client"

import * as React from "react"
import { Bar, BarChart, CartesianGrid, XAxis, YAxis, Pie, PieChart, Cell, ResponsiveContainer, Legend, Tooltip } from "recharts"

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { ChartContainer, ChartTooltipContent } from "@/components/ui/chart"
import type { DailyLog, MedicalNote, Resident } from "@/lib/types"

interface ResidentHealthDashboardProps {
    residents: Resident[];
    medicalNotes: MedicalNote[];
    dailyLogs: DailyLog[];
}

const healthChartConfig = {
  residents: {
    label: "Residentes",
  },
  Estable: {
    label: "Estable",
    color: "hsl(var(--chart-1))",
  },
  'En Observación': {
    label: "En Observación",
    color: "hsl(var(--chart-2))",
  },
  Crítico: {
    label: "Crítico",
    color: "hsl(var(--chart-5))",
  },
} satisfies React.ComponentProps<typeof ChartContainer>["config"]

const moodChartConfig = {
    mood: {
        label: "Estado de Ánimo",
    },
    Tranquilo: {
        label: "Tranquilo",
        color: 'hsl(var(--chart-1))'
    },
    Animada: {
        label: "Animada",
        color: 'hsl(var(--chart-2))'
    },
    Cooperador: {
        label: "Cooperador",
        color: 'hsl(var(--chart-3))'
    },
    Irritable: {
        label: "Irritable",
        color: 'hsl(var(--chart-4))'
    },
    Ansioso: {
        label: "Ansioso",
        color: 'hsl(var(--chart-5))'
    },
} satisfies React.ComponentProps<typeof ChartContainer>["config"]


export function ResidentHealthDashboard({ residents, medicalNotes, dailyLogs }: ResidentHealthDashboardProps) {
    const healthStatusData = React.useMemo(() => {
        let stable = 0;
        let observation = 0;
        let critical = 0;

        residents.forEach(resident => {
            const notes = medicalNotes.filter(note => note.residentId === resident.id)
                .sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime());
            
            if (notes.length > 0) {
                const lastNote = notes[0].evolutionNote.toLowerCase() + " " + notes[0].diagnosis.toLowerCase();
                if (lastNote.includes('critico') || lastNote.includes('grave') || lastNote.includes('urgencia')) {
                    critical++;
                } else if (lastNote.includes('observacion') || lastNote.includes('seguimiento') || lastNote.includes('ajuste')) {
                    observation++;
                } else {
                    stable++;
                }
            } else {
                stable++;
            }
        });

        return [
            { name: 'Estable', value: stable, fill: 'var(--color-Estable)' },
            { name: 'En Observación', value: observation, fill: 'var(--color-En Observación)' },
            { name: 'Crítico', value: critical, fill: 'var(--color-Crítico)' },
        ].filter(d => d.value > 0);
    }, [residents, medicalNotes]);

    const moodData = React.useMemo(() => {
        const moodCounts: { [key: string]: number } = {};
        dailyLogs.forEach(log => {
            const mood = log.mood.trim();
            if(mood) {
                const capitalizedMood = mood.charAt(0).toUpperCase() + mood.slice(1);
                moodCounts[capitalizedMood] = (moodCounts[capitalizedMood] || 0) + 1;
            }
        });

        return Object.entries(moodCounts).map(([name, value]) => ({
            name,
            value,
            fill: `var(--color-${name})`
        }));
    }, [dailyLogs]);


  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
        <Card className="lg:col-span-4">
            <CardHeader>
            <CardTitle>Análisis de Salud de Residentes</CardTitle>
            <CardDescription>Basado en las últimas notas de evolución y registros diarios.</CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
                 <ChartContainer config={healthChartConfig} className="h-[250px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                             <Tooltip content={<ChartTooltipContent nameKey="name" hideLabel />} />
                            <Pie
                                data={healthStatusData}
                                cx="50%"
                                cy="50%"
                                labelLine={false}
                                outerRadius={80}
                                dataKey="value"
                                label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                            >
                                {healthStatusData.map((entry) => (
                                <Cell key={`cell-${entry.name}`} fill={entry.fill} />
                                ))}
                            </Pie>
                            <Legend />
                        </PieChart>
                    </ResponsiveContainer>
                </ChartContainer>
                 <ChartContainer config={moodChartConfig} className="h-[250px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                       <BarChart data={moodData} margin={{ top: 5, right: 20, left: -10, bottom: 5 }}>
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis dataKey="name" fontSize={12} tickLine={false} axisLine={false} />
                            <YAxis fontSize={12} tickLine={false} axisLine={false}/>
                             <Tooltip cursor={false} content={<ChartTooltipContent hideLabel />} />
                            <Bar dataKey="value" name="Registros" radius={[4, 4, 0, 0]}>
                                 {moodData.map((entry) => (
                                    <Cell key={`cell-${entry.name}`} fill={entry.fill} />
                                ))}
                            </Bar>
                        </BarChart>
                    </ResponsiveContainer>
                </ChartContainer>
            </CardContent>
        </Card>
        <Card className="lg:col-span-3">
             <CardHeader>
                <CardTitle>Actividad Reciente</CardTitle>
                <CardDescription>Últimos registros y notas añadidas.</CardDescription>
             </CardHeader>
             <CardContent className="space-y-4">
                {[...medicalNotes, ...dailyLogs]
                    .sort((a,b) => new Date('timestamp' in b ? b.timestamp : b.date).getTime() - new Date('timestamp' in a ? a.timestamp : a.date).getTime())
                    .slice(0, 4)
                    .map(item => (
                        <div key={item.id} className="flex items-start gap-3">
                             <div className="text-xs text-muted-foreground mt-1 min-w-max">
                                {'timestamp' in item ? new Date(item.timestamp).toLocaleTimeString() : new Date(item.date).toLocaleTimeString()}
                            </div>
                            <div className="text-sm">
                                <p className="font-medium">
                                    {'diagnosis' in item ? item.diagnosis : `Registro para ${residents.find(r => r.id === item.residentId)?.personalInfo.name}`}
                                </p>
                                <p className="text-muted-foreground">
                                    Por: {'doctorName' in item ? item.doctorName : item.nurseName}
                                </p>
                            </div>
                        </div>
                    ))
                }
             </CardContent>
        </Card>
    </div>
  )
}
