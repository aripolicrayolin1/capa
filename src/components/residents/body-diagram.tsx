"use client"

import { useState, useRef, useMemo } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose, DialogDescription } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";
import { useData } from "@/context/data-context";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Trash2 } from "lucide-react";
import type { BodyMapLog } from "@/lib/types";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { HumanBodySvg } from "./human-body-svg";

const findingSchema = z.object({
  finding: z.string().min(1, "El hallazgo es requerido. Ej: Ematoma, sarpullido, herida..."),
});

type FindingFormValues = z.infer<typeof findingSchema>;

interface BodyDiagramProps {
  residentId: string;
  nurseId: string;
  nurseName: string;
  logs: BodyMapLog[];
  isNurse: boolean;
}

export function BodyDiagram({ residentId, nurseId, nurseName, logs, isNurse }: BodyDiagramProps) {
  const [view, setView] = useState<'front' | 'back'>('front');
  const [isFindingDialogOpen, setIsFindingDialogOpen] = useState(false);
  const [clickCoords, setClickCoords] = useState<{ x: number, y: number } | null>(null);
  const [logToDelete, setLogToDelete] = useState<BodyMapLog | null>(null);
  const imageContainerRef = useRef<HTMLDivElement>(null);
  
  const { addBodyMapLog, deleteBodyMapLog } = useData();
  const { toast } = useToast();

  const form = useForm<FindingFormValues>({
    resolver: zodResolver(findingSchema),
    defaultValues: { finding: "" },
  });

  const handleImageClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isNurse || !imageContainerRef.current) return;
    
    const rect = imageContainerRef.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;

    setClickCoords({ x, y });
    setIsFindingDialogOpen(true);
  };
  
  const onSubmit = async (data: FindingFormValues) => {
    if (!clickCoords) return;
    try {
      addBodyMapLog({
        residentId,
        nurseId,
        nurseName,
        timestamp: new Date().toISOString(),
        view,
        x: clickCoords.x,
        y: clickCoords.y,
        ...data,
      });
      toast({ title: "Éxito", description: "Hallazgo registrado correctamente." });
      form.reset();
      setIsFindingDialogOpen(false);
      setClickCoords(null);
    } catch (error) {
      toast({ variant: 'destructive', title: "Error", description: "No se pudo registrar el hallazgo." });
    }
  };

  const handleDelete = () => {
    if (logToDelete) {
        deleteBodyMapLog(logToDelete.id);
        toast({ title: "Hallazgo eliminado", description: "El marcador ha sido borrado." });
        setLogToDelete(null);
    }
  }

  const currentViewLogs = useMemo(() => logs.filter(log => log.view === view), [logs, view]);

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
      <div className="md:col-span-1 space-y-4">
        <h4 className="font-semibold text-center text-muted-foreground">Historial de Hallazgos ({logs.length})</h4>
        <div className="space-y-2 max-h-96 overflow-y-auto pr-2">
            {logs.length > 0 ? logs.sort((a,b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()).map(log => (
                <div key={log.id} className="text-sm p-3 border rounded-lg relative group glass-effect">
                    <p className="font-semibold pr-8">{log.finding}</p>
                    <p className="text-xs text-muted-foreground mt-1">
                        <span className="capitalize font-medium">{log.view === 'front' ? 'Frontal' : 'Trasera'}</span> - {new Date(log.timestamp).toLocaleTimeString('es-ES', {hour: '2-digit', minute: '2-digit'})}
                    </p>
                     <p className="text-xs text-muted-foreground">por {log.nurseName}</p>
                    {isNurse && (
                        <Button 
                            variant="ghost" 
                            size="icon" 
                            className="absolute top-1 right-1 h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity"
                            onClick={() => setLogToDelete(log)}
                        >
                            <Trash2 className="h-4 w-4 text-destructive"/>
                        </Button>
                    )}
                </div>
            )) : <p className="text-sm text-muted-foreground italic text-center py-8">No hay hallazgos registrados para esta fecha.</p>}
        </div>
      </div>

      <div className="md:col-span-2 space-y-2">
         <div 
            ref={imageContainerRef}
            className="relative w-full max-w-sm mx-auto cursor-crosshair"
            onClick={handleImageClick}
         >
            <HumanBodySvg view={view} />
            {currentViewLogs.map(log => (
                <div
                    key={log.id}
                    className="absolute w-6 h-6 rounded-full bg-primary/30 border-2 border-primary/80 transform -translate-x-1/2 -translate-y-1/2 group cursor-pointer flex items-center justify-center"
                    style={{ left: `${log.x}%`, top: `${log.y}%` }}
                >
                   <div className="w-1 h-1 bg-primary rounded-full"></div>
                   <div 
                        className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 w-max p-2 text-xs bg-black text-white rounded-md opacity-0 group-hover:opacity-100 transition-opacity z-10 pointer-events-none"
                   >
                        {log.finding}
                   </div>
                </div>
            ))}
        </div>
         <div className="flex justify-center gap-2">
            <Button variant={view === 'front' ? 'default' : 'outline'} onClick={() => setView('front')}>Vista Frontal</Button>
            <Button variant={view === 'back' ? 'default' : 'outline'} onClick={() => setView('back')}>Vista Trasera</Button>
        </div>
        {isNurse && <p className="text-xs text-center text-muted-foreground mt-2">Haga clic en el diagrama para añadir un hallazgo.</p>}
      </div>

      {isNurse && (
        <>
            <Dialog open={isFindingDialogOpen} onOpenChange={(open) => { if (!open) { form.reset(); setIsFindingDialogOpen(open); }}}>
            <DialogContent>
                <DialogHeader>
                <DialogTitle>Registrar Hallazgo</DialogTitle>
                <DialogDescription>Describa la lesión, marca o condición encontrada en el punto seleccionado.</DialogDescription>
                </DialogHeader>
                <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                    <FormField
                    control={form.control}
                    name="finding"
                    render={({ field }) => (
                        <FormItem>
                        <FormLabel>Descripción del Hallazgo</FormLabel>
                        <FormControl>
                            <Textarea placeholder="Ej: Ematoma de 2cm, coloración morada..." {...field} />
                        </FormControl>
                        <FormMessage />
                        </FormItem>
                    )}
                    />
                    <DialogFooter>
                    <DialogClose asChild>
                        <Button type="button" variant="ghost">Cancelar</Button>
                    </DialogClose>
                    <Button type="submit" disabled={form.formState.isSubmitting}>
                        {form.formState.isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Guardar Hallazgo
                    </Button>
                    </DialogFooter>
                </form>
                </Form>
            </DialogContent>
            </Dialog>
            
            <AlertDialog open={!!logToDelete} onOpenChange={(open) => !open && setLogToDelete(null)}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                    <AlertDialogTitle>¿Eliminar este hallazgo?</AlertDialogTitle>
                    <AlertDialogDescription>
                        Esta acción no se puede deshacer. Se borrará el registro del historial.
                        <br/><br/>
                        <span className="font-semibold">Hallazgo:</span> "{logToDelete?.finding}"
                    </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                    <AlertDialogCancel>Cancelar</AlertDialogCancel>
                    <AlertDialogAction onClick={handleDelete} className="bg-destructive hover:bg-destructive/90">
                        <Trash2 className="mr-2 h-4 w-4"/>
                        Eliminar
                    </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
      )}
    </div>
  );
}
