

"use client"

import * as React from "react"
import { Bar, BarChart, CartesianGrid, XAxis, YAxis, Pie, PieChart, Cell, ResponsiveContainer, Legend, Tooltip } from "recharts"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { ChartContainer, ChartTooltipContent } from "@/components/ui/chart"
import type { User, Resident, VitalSignsLog, DailyLog, ActivityLog, FeedingLog, HygieneLog, MedicalNote, MoodLog, ObservationLog, TherapyLog } from "@/lib/types" 
import { ActivityFeed } from "./activity-feed"
import { AgeDistributionChart } from "./age-distribution-chart"
import { useAuth } from "@/context/auth-context"


interface AdminHealthDashboardProps {
    residents: Resident[];
    users: User[];
    vitalSignsLogs: VitalSignsLog[];
    dailyLogs: (VitalSignsLog | FeedingLog | HygieneLog | MoodLog | TherapyLog | ActivityLog | ObservationLog)[];
    onBarClick: (data: any) => void;
}

type HealthStatus = 'Estable' | 'En Observación' | 'Crítico';


export function AdminHealthDashboard({ residents, users, vitalSignsLogs, dailyLogs, onBarClick }: AdminHealthDashboardProps) {
  const { user } = useAuth();

  const centerResidents = React.useMemo(() => {
    if (user?.role === 'superadmin') return residents;
    return residents.filter(r => r.centerId === user?.centerId);
  }, [residents, user]);

  const centerDailyLogs = React.useMemo(() => {
    const residentIds = new Set(centerResidents.map(r => r.id));
    return dailyLogs.filter(log => residentIds.has(log.residentId));
  }, [dailyLogs, centerResidents]);

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
        <AgeDistributionChart residents={centerResidents} onBarClick={onBarClick} />
        <ActivityFeed dailyLogs={centerDailyLogs} residents={centerResidents} />
    </div>
  )
}
