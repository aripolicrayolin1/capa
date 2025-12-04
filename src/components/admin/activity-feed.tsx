
"use client"

import React, { useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import type { ActivityLog, FeedingLog, HygieneLog, MoodLog, ObservationLog, TherapyLog, VitalSignsLog, Resident } from '@/lib/types';
import { formatDistanceToNow } from 'date-fns';
import { es } from 'date-fns/locale';
import { Pill, Stethoscope, Utensils, Droplets, Smile, Brain, Footprints, FileText, Eye } from 'lucide-react';
import { useData } from '@/context/data-context';
import { Button } from '../ui/button';

type LogItem = VitalSignsLog | FeedingLog | HygieneLog | MoodLog | TherapyLog | ActivityLog | ObservationLog;

interface ActivityFeedProps {
    dailyLogs: LogItem[];
    residents: Resident[];
}

const getLogInfo = (log: LogItem, residents: any[]): { icon: React.ReactNode, text: string } => {
    const residentName = residents.find(r => r.id === log.residentId)?.personalInfo.name || 'Residente';

    if ('status' in log) { // VitalSignsLog
        return { icon: <Stethoscope className="h-4 w-4" />, text: `Signos vitales para ${residentName}` };
    }
    if ('meal' in log) { // FeedingLog
        return { icon: <Utensils className="h-4 w-4" />, text: `Alimentación para ${residentName}` };
    }
    if ('bath' in log) { // HygieneLog
        return { icon: <Droplets className="h-4 w-4" />, text: `Higiene para ${residentName}` };
    }
    if ('mood' in log) { // MoodLog
        return { icon: <Smile className="h-4 w-4" />, text: `Ánimo de ${residentName} actualizado` };
    }
    if ('therapyType' in log) { // TherapyLog
        const therapyType = { 'fisica': 'física', 'cognitiva': 'cognitiva', 'deambulacion': 'deambulación' }[log.therapyType];
        return { icon: <Brain className="h-4 w-4" />, text: `Terapia ${therapyType} para ${residentName}` };
    }
    if ('activity' in log) { // ActivityLog
        return { icon: <Footprints className="h-4 w-4" />, text: `Actividad para ${residentName}` };
    }
    if ('observation' in log) { // ObservationLog
        return { icon: <Eye className="h-4 w-4" />, text: `Observación para ${residentName}` };
    }
    return { icon: <FileText className="h-4 w-4" />, text: "Nuevo registro" };
};


export function ActivityFeed({ dailyLogs, residents }: ActivityFeedProps) {

    const sortedLogs = useMemo(() => {
        return dailyLogs
            .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
            .slice(0, 20); // Show more logs
    }, [dailyLogs]);

    return (
        <Card className="h-full">
            <CardHeader className='flex flex-row justify-between items-center'>
                <div>
                    <CardTitle>Actividad</CardTitle>
                </div>
                <div className='flex gap-2'>
                    <Button variant='outline' size='sm' className='rounded-full'>Actividades</Button>
                    <Button variant='ghost' size='sm' className='rounded-full'>En línea</Button>
                </div>
            </CardHeader>
            <CardContent>
                <ScrollArea className="h-[calc(100vh-18rem)]">
                    <div className="space-y-4">
                        {sortedLogs.length > 0 ? sortedLogs.map(log => {
                            const { icon, text } = getLogInfo(log, residents);
                            const resident = residents.find(r => r.id === log.residentId);
                            return (
                                <div key={log.id} className="flex items-center gap-4">
                                     <div className="flex h-10 w-10 items-center justify-center rounded-full bg-secondary text-secondary-foreground">
                                        {resident?.personalInfo.imageUrl ? 
                                            <img src={resident.personalInfo.imageUrl} className="rounded-full h-10 w-10 object-cover" /> :
                                            icon
                                        }
                                    </div>
                                    <div className="text-sm">
                                        <p className="font-medium">{text}</p>
                                        <p className="text-xs text-muted-foreground">
                                            {formatDistanceToNow(new Date(log.timestamp), { addSuffix: true, locale: es })}
                                        </p>
                                    </div>
                                </div>
                            );
                        }) : <p className="text-sm text-center text-muted-foreground pt-8">No hay actividad reciente.</p>}
                    </div>
                </ScrollArea>
            </CardContent>
        </Card>
    );
}
