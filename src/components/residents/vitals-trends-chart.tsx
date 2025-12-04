
"use client"

import * as React from "react"
import { Line, LineChart, CartesianGrid, XAxis, YAxis, ResponsiveContainer, Tooltip } from "recharts"
import { format } from "date-fns";
import { es } from "date-fns/locale";
import type { VitalSignsLog } from "@/lib/types"
import { ChartContainer, ChartTooltipContent } from "@/components/ui/chart"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"


const chartConfig = {
  value: {
    label: "Valor",
    color: "hsl(var(--primary))",
  },
  systolic: {
    label: "Sistólica",
    color: "hsl(var(--chart-1))",
  },
  diastolic: {
    label: "Diastólica",
    color: "hsl(var(--chart-2))",
  },
} satisfies React.ComponentProps<typeof ChartContainer>["config"]

type VitalKey = 'heartRate' | 'spo2' | 'temperature' | 'glucose' | 'bloodPressure';
const VITAL_OPTIONS: { value: VitalKey, label: string }[] = [
    { value: 'bloodPressure', label: 'Presión Arterial (TA)' },
    { value: 'heartRate', label: 'Frecuencia Cardíaca (FC)' },
    { value: 'spo2', label: 'Saturación de Oxígeno (SpO2)' },
    { value: 'temperature', label: 'Temperatura' },
    { value: 'glucose', label: 'Glucosa' },
]


export function VitalsTrendsChart({ allLogs }: { allLogs: VitalSignsLog[] }) {
    const [selectedVital, setSelectedVital] = React.useState<VitalKey>('heartRate');
    
    const chartData = React.useMemo(() => {
        return allLogs
            .filter(log => log[selectedVital] != null) // Filter logs that have the selected vital
            .sort((a,b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime())
            .map(log => {
                if (selectedVital === 'bloodPressure' && log.bloodPressure) {
                    const [systolic, diastolic] = log.bloodPressure.split('/').map(Number);
                    return {
                        date: new Date(log.timestamp),
                        systolic: !isNaN(systolic) ? systolic : null,
                        diastolic: !isNaN(diastolic) ? diastolic : null,
                    }
                }
                return {
                    date: new Date(log.timestamp),
                    value: log[selectedVital]
                }
            });
    }, [allLogs, selectedVital]);
    
    const isBloodPressure = selectedVital === 'bloodPressure';
    const yAxisDomain = isBloodPressure ? [40, 180] : [];


  return (
    <div className="space-y-4">
        <Select value={selectedVital} onValueChange={(v) => setSelectedVital(v as VitalKey)}>
            <SelectTrigger className="w-[280px]">
                <SelectValue placeholder="Seleccionar un signo vital..." />
            </SelectTrigger>
            <SelectContent>
                {VITAL_OPTIONS.map(option => (
                    <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
                ))}
            </SelectContent>
        </Select>

        {chartData.length > 0 ? (
            <ChartContainer config={chartConfig} className="h-[300px] w-full">
                <ResponsiveContainer>
                    <LineChart data={chartData} margin={{ top: 5, right: 20, left: -10, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis
                            dataKey="date"
                            tickFormatter={(tick) => format(tick, 'MMM d, HH:mm')}
                            fontSize={12}
                            tickLine={false}
                            axisLine={false}
                        />
                        <YAxis domain={yAxisDomain} fontSize={12} tickLine={false} axisLine={false} />
                        <Tooltip
                            cursor={false}
                            content={
                                <ChartTooltipContent
                                    labelFormatter={(label, payload) => {
                                        const datePoint = payload[0]?.payload?.date;
                                        if (datePoint) {
                                            return format(new Date(datePoint), 'PPP p', { locale: es });
                                        }
                                        return label;
                                    }}
                                />
                            }
                        />
                        {isBloodPressure ? (
                            <>
                                <Line type="monotone" dataKey="systolic" stroke="var(--color-systolic)" dot={false} />
                                <Line type="monotone" dataKey="diastolic" stroke="var(--color-diastolic)" dot={false} />
                            </>
                        ) : (
                             <Line type="monotone" dataKey="value" stroke="var(--color-value)" dot={false} />
                        )}
                    </LineChart>
                </ResponsiveContainer>
            </ChartContainer>
        ) : (
            <div className="flex h-[300px] w-full items-center justify-center rounded-md border border-dashed">
                <p className="text-sm text-muted-foreground">No hay datos suficientes para mostrar la gráfica de este signo vital.</p>
            </div>
        )}
    </div>
  )
}
