
import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
  DialogClose
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Loader2, PlusCircle, Mic, MicOff } from "lucide-react";
import { useData } from "@/context/data-context";
import type { Resident } from "@/lib/types";
import { useToast } from "@/hooks/use-toast";
import { useSpeechRecognition } from "@/hooks/use-speech-recognition";
import { cn } from "@/lib/utils";

const noteSchema = z.object({
  subjetivo: z.string().min(1, "El campo subjetivo es obligatorio."),
  objetivo: z.string().min(1, "El campo objetivo es obligatorio."),
  diagnosis: z.string().min(1, "El diagnóstico es obligatorio."),
  pronostico: z.string().min(1, "El pronóstico es obligatorio."),
  tratamiento: z.string().min(1, "El tratamiento es obligatorio."),
});

type NoteFormValues = z.infer<typeof noteSchema>;
type FieldName = keyof NoteFormValues;

interface AddMedicalNoteDialogProps {
    resident: Resident;
    doctorId: string;
    doctorName: string;
    onSuccess: () => void;
    children?: React.ReactNode;
}

export function AddMedicalNoteDialog({ resident, doctorId, doctorName, onSuccess, children }: AddMedicalNoteDialogProps) {
    const [isOpen, setIsOpen] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [activeField, setActiveField] = useState<FieldName | null>(null);
    const { updateResident } = useData();
    const { toast } = useToast();
    
    const { transcript, listening, browserSupportsSpeechRecognition, startListening, stopListening } = useSpeechRecognition();

    const { register, handleSubmit, reset, setValue, getValues, formState: { errors } } = useForm<NoteFormValues>({
        resolver: zodResolver(noteSchema),
        defaultValues: resident.evolutionNote || {}
    });
    
    useEffect(() => {
        if(isOpen) {
            reset(resident.evolutionNote || { subjetivo: '', objetivo: '', diagnosis: '', pronostico: '', tratamiento: '' });
        }
    }, [isOpen, resident, reset]);

    useEffect(() => {
      if (listening && activeField) {
        const existingText = getValues(activeField);
        setValue(activeField, existingText ? `${existingText} ${transcript}` : transcript);
      }
    }, [transcript, listening, activeField, setValue, getValues]);


    const toggleListening = (field: FieldName) => {
        if (listening && activeField === field) {
            stopListening();
            setActiveField(null);
        } else {
            stopListening(); // Stop any previous listening
            const existingText = getValues(field);
            startListening({ continuous: true, lang: 'es-MX' });
            setActiveField(field);
        }
    };
    

    const onSubmit = async (data: NoteFormValues) => {
        setIsSubmitting(true);
        const updatedResident = {
            ...resident,
            evolutionNote: {
                ...data,
                lastUpdateDate: new Date().toISOString(),
                lastUpdatedByDoctorId: doctorId,
                lastUpdatedByDoctorName: doctorName,
            }
        };
        try {
            await updateResident(updatedResident);
            onSuccess();
            setIsOpen(false);
        } catch(error) {
            console.error("Failed to update evolution note:", error);
            toast({ variant: 'destructive', title: 'Error', description: 'No se pudo actualizar la nota de evolución.' });
        } finally {
            setIsSubmitting(false);
        }
    };

    const trigger = children ? (
        <DialogTrigger asChild onClick={() => setIsOpen(true)}>{children}</DialogTrigger>
    ) : (
        <DialogTrigger asChild onClick={() => setIsOpen(true)}>
            <Button><PlusCircle className="mr-2 h-4 w-4" />Actualizar Nota</Button>
        </DialogTrigger>
    );

    const renderTextareaWithMic = (name: FieldName, label: string) => {
      const isListening = listening && activeField === name;
      return (
        <div className="space-y-2">
            <Label htmlFor={name}>{label}</Label>
            <div className="relative">
                <Textarea 
                    id={name} 
                    {...register(name)} 
                    className={cn("pr-10", isListening && "border-primary ring-2 ring-primary")}
                />
                {browserSupportsSpeechRecognition && (
                    <Button 
                        type="button" 
                        variant="ghost" 
                        size="icon" 
                        onClick={() => toggleListening(name)}
                        className="absolute right-1 top-1/2 -translate-y-1/2 h-8 w-8 text-muted-foreground"
                    >
                        {isListening ? <MicOff className="h-4 w-4 text-primary"/> : <Mic className="h-4 w-4" />}
                    </Button>
                )}
            </div>
            {errors[name] && <p className="text-xs text-destructive">{errors[name]?.message}</p>}
        </div>
      );
    }

  return (
    <Dialog open={isOpen} onOpenChange={(open) => { setIsOpen(open); if(!open) stopListening(); }}>
        {trigger}
        <DialogContent className="sm:max-w-2xl">
            <DialogHeader>
                <DialogTitle>Actualizar Nota de Evolución</DialogTitle>
                <DialogDescription>
                    Modifique la información de la nota de evolución del residente. Puede usar el micrófono para dictar.
                </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit(onSubmit)}>
                <div className="grid gap-4 py-4 max-h-[60vh] overflow-y-auto pr-2">
                    {renderTextareaWithMic('subjetivo', 'Subjetivo')}
                    {renderTextareaWithMic('objetivo', 'Objetivo')}
                    {renderTextareaWithMic('diagnosis', 'Diagnóstico')}
                    {renderTextareaWithMic('pronostico', 'Pronóstico')}
                    {renderTextareaWithMic('tratamiento', 'Tratamiento e Indicaciones Médicas')}
                </div>
                <DialogFooter className="mt-4">
                    <DialogClose asChild>
                         <Button type="button" variant="ghost" disabled={isSubmitting}>Cancelar</Button>
                    </DialogClose>
                    <Button type="submit" disabled={isSubmitting}>
                        {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Guardar Cambios
                    </Button>
                </DialogFooter>
            </form>
        </DialogContent>
    </Dialog>
  );
}
