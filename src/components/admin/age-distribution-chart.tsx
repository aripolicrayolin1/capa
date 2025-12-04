
"use client";

import React, { useMemo } from 'react';
import { Area, AreaChart, CartesianGrid, XAxis, YAxis, ResponsiveContainer, Tooltip } from "recharts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ChartContainer, ChartTooltipContent } from "@/components/ui/chart";
import type { Resident } from "@/lib/types";
import { calculateAge } from "@/lib/utils";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';

const chartConfig = {
  residents: { 
    label: "Residentes",
    color: 'hsl(var(--primary))'
  },
};

interface AgeDistributionChartProps {
  residents: Resident[];
  onBarClick?: (data: any) => void;
}

export function AgeDistributionChart({ residents, onBarClick }: AgeDistributionChartProps) {
  const ageDistributionData = useMemo(() => {
    const groups: { [range: string]: number } = {};
    residents.forEach(resident => {
      const age = calculateAge(resident.personalInfo.birthDate);
      const groupKey = `${Math.floor(age / 5) * 5}-${Math.floor(age / 5) * 5 + 4}`;
      if (!groups[groupKey]) {
        groups[groupKey] = 0;
      }
      groups[groupKey]++;
    });

    // Create a full range of age groups for a smoother graph
    const allAgeGroups = Array.from({length: 10}, (_, i) => `${60 + i*5}-${64 + i*5}`);
    
    return allAgeGroups.map(name => ({
        name,
        value: groups[name] || 0
    }));

  }, [residents]);

  return (
    <Card className="xl:col-span-3">
      <CardHeader className="flex flex-row justify-between items-center">
        <div>
          <CardTitle>Resumen</CardTitle>
          <CardDescription>Distribución de residentes por rango de edad.</CardDescription>
        </div>
        <Select defaultValue="monthly">
          <SelectTrigger className="w-[120px] rounded-full">
            <SelectValue/>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="monthly">Mensual</SelectItem>
            <SelectItem value="yearly">Anual</SelectItem>
          </SelectContent>
        </Select>
      </CardHeader>
      <CardContent>
        <ChartContainer config={chartConfig} className="h-[250px] w-full">
          <ResponsiveContainer>
            <AreaChart data={ageDistributionData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }} onClick={onBarClick}>
               <defs>
                  <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.8}/>
                    <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                  </linearGradient>
                </defs>
              <CartesianGrid vertical={false} strokeDasharray="3 3" />
              <XAxis dataKey="name" fontSize={12} tickLine={false} axisLine={false} />
              <YAxis fontSize={12} tickLine={false} axisLine={false} allowDecimals={false} />
              <Tooltip cursor={{ fill: 'hsl(var(--primary) / 0.1)' }} content={<ChartTooltipContent hideLabel />} />
              <Area type="monotone" dataKey="value" stroke="hsl(var(--primary))" strokeWidth={2} fillOpacity={1} fill="url(#colorValue)" />
            </AreaChart>
          </ResponsiveContainer>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}
