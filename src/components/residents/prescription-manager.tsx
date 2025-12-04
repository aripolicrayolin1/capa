
"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useData } from "@/context/data-context";
import type { User, Prescription } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { PlusCircle, Pill, Trash2, Pencil, Calendar as CalendarIcon } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogClose } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Loader2 } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import type { DateRange } from "react-day-picker";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";


const prescriptionSchema = z.object({
  medicationName: z.string().min(1, "El nombre del medicamento es obligatorio."),
  dose: z.string().min(1, "La dosis es obligatoria."),
  frequency: z.string().min(1, "La frecuencia es obligatoria."),
  dateRange: z.object({
      from: z.date({ required_error: "La fecha de inicio es obligatoria."}),
      to: z.date({ required_error: "La fecha de fin es obligatoria."}),
  })
});

type PrescriptionFormValues = z.infer<typeof prescriptionSchema>;

interface PrescriptionManagerProps {
  residentId: string;
  currentUser: User;
}

export function PrescriptionManager({ residentId, currentUser }: PrescriptionManagerProps) {
  const { getPrescriptionsForResident, addPrescription, updatePrescription, deletePrescription } = useData();
  const prescriptions = getPrescriptionsForResident(residentId);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingPrescription, setEditingPrescription] = useState<Prescription | null>(null);
  const [deletingPrescription, setDeletingPrescription] = useState<Prescription | null>(null);
  const { toast } = useToast();

  const form = useForm<PrescriptionFormValues>({
    resolver: zodResolver(prescriptionSchema),
  });

  const handleOpenDialog = (prescription: Prescription | null = null) => {
    setEditingPrescription(prescription);
    form.reset(prescription ? {
      medicationName: prescription.medicationName,
      dose: prescription.dose,
      frequency: prescription.frequency,
      dateRange: {
          from: new Date(prescription.startDate),
          to: new Date(prescription.endDate)
      }
    } : { medicationName: "", dose: "", frequency: "", dateRange: { from: undefined, to: undefined } });
    setIsDialogOpen(true);
  };
  
  const onSubmit = async (data: PrescriptionFormValues) => {
    setIsSubmitting(true);
    try {
      if (editingPrescription) {
        updatePrescription({
          ...editingPrescription,
          medicationName: data.medicationName,
          dose: data.dose,
          frequency: data.frequency,
          startDate: data.dateRange.from.toISOString(),
          endDate: data.dateRange.to.toISOString(),
        });
        toast({ title: "Prescripción Actualizada", description: "El medicamento ha sido actualizado." });
      } else {
        addPrescription({
          residentId,
          doctorId: currentUser.id,
          doctorName: currentUser.name,
          createdAt: new Date().toISOString(),
          medicationName: data.medicationName,
          dose: data.dose,
          frequency: data.frequency,
          startDate: data.dateRange.from.toISOString(),
          endDate: data.dateRange.to.toISOString(),
        });
        toast({ title: "Prescripción Añadida", description: "El nuevo medicamento ha sido añadido." });
      }
      setIsDialogOpen(false);
      setEditingPrescription(null);
    } catch(error) {
       toast({ variant: 'destructive', title: "Error", description: "No se pudo guardar la prescripción." });
    } finally {
      setIsSubmitting(false);
    }
  };
  
  const handleDelete = () => {
    if (deletingPrescription) {
      deletePrescription(deletingPrescription.id);
      toast({ title: "Prescripción Eliminada", description: "El medicamento ha sido eliminado." });
      setDeletingPrescription(null);
    }
  };

  return (
    <>
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-medium">Lista de Prescripciones</h3>
        {currentUser.role === 'doctor' && (
            <Button onClick={() => handleOpenDialog()}>
            <PlusCircle className="mr-2 h-4 w-4" />
            Añadir Prescripción
            </Button>
        )}
      </div>

      <div className="mt-4 space-y-4">
        {prescriptions.length > 0 ? (
            prescriptions.map(p => (
            <div key={p.id} className="flex items-center justify-between p-4 border rounded-lg">
                <div className="flex items-center gap-4">
                    <Pill className="h-6 w-6 text-primary"/>
                    <div>
                    <p className="font-bold text-base">{p.medicationName}</p>
                    <p className="text-sm text-muted-foreground">Dosis: {p.dose} - Frecuencia: {p.frequency}</p>
                    <p className="text-xs text-muted-foreground/80">
                        Activo: {format(new Date(p.startDate), 'PPP', { locale: es })} - {format(new Date(p.endDate), 'PPP', { locale: es })}
                    </p>
                    </div>
                </div>
                {currentUser.role === 'doctor' && (
                <div className="flex gap-2">
                    <Button variant="outline" size="icon" onClick={() => handleOpenDialog(p)}><Pencil className="h-4 w-4" /></Button>
                    <Button variant="destructive" size="icon" onClick={() => setDeletingPrescription(p)}><Trash2 className="h-4 w-4" /></Button>
                </div>
                )}
            </div>
            ))
        ) : (
            <p className="text-sm text-muted-foreground text-center py-4">No hay medicamentos prescritos.</p>
        )}
        </div>
      
      {/* Add/Edit Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogContent className="sm:max-w-md">
              <DialogHeader>
                  <DialogTitle>{editingPrescription ? "Editar Prescripción" : "Añadir Nueva Prescripción"}</DialogTitle>
              </DialogHeader>
              <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
                      <FormField control={form.control} name="medicationName" render={({ field }) => (
                          <FormItem><FormLabel>Nombre del Medicamento</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                      )} />
                      <FormField control={form.control} name="dose" render={({ field }) => (
                           <FormItem><FormLabel>Dosis</FormLabel><FormControl><Input placeholder="Ej. 1 comprimido, 500mg, 10ml" {...field} /></FormControl><FormMessage /></FormItem>
                      )} />
                      <FormField control={form.control} name="frequency" render={({ field }) => (
                           <FormItem><FormLabel>Frecuencia / Horario</FormLabel><FormControl><Textarea placeholder="Ej. Cada 8 horas, Por la mañana y noche, Antes de dormir" {...field} /></FormControl><FormMessage /></FormItem>
                      )} />
                      <FormField control={form.control} name="dateRange" render={({ field }) => (
                        <FormItem className="flex flex-col">
                            <FormLabel>Duración del Tratamiento</FormLabel>
                             <Popover>
                                <PopoverTrigger asChild>
                                <FormControl>
                                    <Button
                                    variant={"outline"}
                                    className={cn(
                                        "w-full justify-start text-left font-normal",
                                        !field.value?.from && "text-muted-foreground"
                                    )}
                                    >
                                    <CalendarIcon className="mr-2 h-4 w-4" />
                                    {field.value?.from ? (
                                        field.value.to ? (
                                        <>
                                            {format(field.value.from, "LLL dd, y")} -{" "}
                                            {format(field.value.to, "LLL dd, y")}
                                        </>
                                        ) : (
                                        format(field.value.from, "LLL dd, y")
                                        )
                                    ) : (
                                        <span>Seleccione un rango</span>
                                    )}
                                    </Button>
                                </FormControl>
                                </PopoverTrigger>
                                <PopoverContent className="w-auto p-0" align="start">
                                <Calendar
                                    initialFocus
                                    mode="range"
                                    defaultMonth={field.value?.from}
                                    selected={field.value}
                                    onSelect={field.onChange}
                                    numberOfMonths={2}
                                    locale={es}
                                />
                                </PopoverContent>
                            </Popover>
                            <FormMessage />
                        </FormItem>
                        )}
                      />
                      <DialogFooter>
                          <DialogClose asChild><Button type="button" variant="ghost">Cancelar</Button></DialogClose>
                          <Button type="submit" disabled={isSubmitting}>
                              {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                              {editingPrescription ? "Guardar Cambios" : "Añadir"}
                          </Button>
                      </DialogFooter>
                  </form>
              </Form>
          </DialogContent>
      </Dialog>
      
      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!deletingPrescription} onOpenChange={(open) => !open && setDeletingPrescription(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Está seguro?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta acción eliminará la prescripción de "{deletingPrescription?.medicationName}". No se puede deshacer.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive hover:bg-destructive/90">
              <Trash2 className="mr-2 h-4 w-4" />
              Eliminar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
