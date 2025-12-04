
import { useState, useEffect } from "react";
import { useForm, Controller } from "react-hook-form";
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
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Loader2, PlusCircle } from "lucide-react";
import { useData } from "@/context/data-context";
import type { Resident } from "@/lib/types";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select";
import { Textarea } from "../ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/context/auth-context";

const residentSchema = z.object({
  personalInfo: z.object({
    name: z.string().min(1, "El nombre es obligatorio."),
    lastName: z.string().min(1, "El apellido es obligatorio."),
    birthDate: z.string().min(1, "La fecha de nacimiento es obligatoria."),
    admissionDate: z.string().min(1, "La fecha de ingreso es obligatoria."),
    gender: z.enum(["Masculino", "Femenino"], { required_error: "El género es obligatorio." }),
    area: z.enum(["Planta Baja", "Planta Alta", "Terraza"], { required_error: "El área es obligatoria." }),
    weight: z.coerce.number().optional(),
    dischargeDate: z.string().optional(),
    dischargeReason: z.enum(['Mejora', 'Traslado a...', 'Defunción']).optional(),
    dischargeDetails: z.string().optional(),
    imageUrl: z.string().optional(),
  }),
  medicalInfo: z.object({
    admissionDiagnosis: z.string().min(1, "Este campo es obligatorio."),
    allergies: z.string().min(1, "Este campo es obligatorio."),
    medicationHistory: z.string().min(1, "Este campo es obligatorio."),
  }),
}).refine(data => {
    if (data.personalInfo.dischargeReason === 'Traslado a...') {
        return !!data.personalInfo.dischargeDetails && data.personalInfo.dischargeDetails.length > 0;
    }
    return true;
}, {
    message: "Por favor, especifique los detalles del traslado.",
    path: ['personalInfo', 'dischargeDetails'],
});

type ResidentFormValues = z.infer<typeof residentSchema>;

interface AddEditResidentDialogProps {
  resident?: Resident;
  onSuccess: () => void;
  children?: React.ReactNode;
}

export function AddEditResidentDialog({ resident, onSuccess, children }: AddEditResidentDialogProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { addResident, updateResident } = useData();
  const { user } = useAuth();
  const { toast } = useToast();
  const isEditMode = !!resident;

  const form = useForm<ResidentFormValues>({
    resolver: zodResolver(residentSchema),
    defaultValues: isEditMode ? resident : {
        personalInfo: { gender: undefined, area: undefined, dischargeReason: undefined },
    }
  });

  const { register, handleSubmit, control, reset, setValue, watch, formState: { errors } } = form;
  
  const dischargeReasonValue = watch("personalInfo.dischargeReason");

  useEffect(() => {
    if (isEditMode && isOpen) {
      reset(resident);
    }
    if(!isEditMode && isOpen) {
      reset({
        personalInfo: { name: '', lastName: '', birthDate: '', admissionDate: new Date().toISOString().split('T')[0], gender: undefined, area: undefined, imageUrl: '', dischargeReason: undefined, dischargeDetails: '' },
        medicalInfo: { admissionDiagnosis: '', allergies: '', medicationHistory: '' },
      });
    }
  }, [isOpen, isEditMode, resident, reset]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setValue('personalInfo.imageUrl', reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const onSubmit = async (data: ResidentFormValues) => {
    if (!user || !user.centerId) {
      toast({ variant: 'destructive', title: 'Error', description: 'No se pudo identificar el centro. Inicie sesión de nuevo.' });
      return;
    }

    setIsSubmitting(true);
    try {
        if (isEditMode) {
          await updateResident({ ...resident, ...data, centerId: user.centerId });
        } else {
          await addResident({ ...data, centerId: user.centerId });
        }
        onSuccess();
        setIsOpen(false);
    } catch(error) {
        console.error("Failed to save resident:", error);
        toast({ variant: 'destructive', title: 'Error', description: 'No se pudo guardar el registro del residente.' });
    } finally {
        setIsSubmitting(false);
    }
  };
  
  const trigger = children ? (
    <DialogTrigger asChild onClick={() => setIsOpen(true)}>{children}</DialogTrigger>
  ) : (
     <DialogTrigger asChild onClick={() => setIsOpen(true)}>
        <Button>
          <PlusCircle className="mr-2 h-4 w-4" />
          Añadir Nuevo Residente
        </Button>
      </DialogTrigger>
  );

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      {trigger}
      <DialogContent className="sm:max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEditMode ? "Editar Residente" : "Añadir Nuevo Residente"}</DialogTitle>
          <DialogDescription>
            {isEditMode ? "Modifique la información del residente." : "Complete la información del nuevo residente."}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)}>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4 py-4">
            
            {/* Personal Info Column */}
            <div className="space-y-4">
              <h3 className="font-semibold text-lg border-b pb-2">Información Personal</h3>
              <div className="space-y-2">
                <Label htmlFor="imageUrl">Foto de Perfil</Label>
                <Input id="imageUrl" type="file" accept="image/*" onChange={handleImageUpload} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Nombre(s)</Label>
                  <Input id="name" {...register("personalInfo.name")} />
                  {errors.personalInfo?.name && <p className="text-xs text-destructive">{errors.personalInfo.name.message}</p>}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="lastName">Apellidos</Label>
                  <Input id="lastName" {...register("personalInfo.lastName")} />
                  {errors.personalInfo?.lastName && <p className="text-xs text-destructive">{errors.personalInfo.lastName.message}</p>}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="birthDate">Fecha de Nacimiento</Label>
                  <Input id="birthDate" type="date" {...register("personalInfo.birthDate")} />
                  {errors.personalInfo?.birthDate && <p className="text-xs text-destructive">{errors.personalInfo.birthDate.message}</p>}
                </div>
                 <div className="space-y-2">
                    <Label>Género</Label>
                    <Controller
                        control={control}
                        name="personalInfo.gender"
                        render={({ field }) => (
                            <Select onValueChange={field.onChange} value={field.value}>
                                <SelectTrigger><SelectValue placeholder="Seleccione..." /></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="Masculino">Masculino</SelectItem>
                                    <SelectItem value="Femenino">Femenino</SelectItem>
                                </SelectContent>
                            </Select>
                        )}
                    />
                     {errors.personalInfo?.gender && <p className="text-xs text-destructive">{errors.personalInfo.gender.message}</p>}
                </div>
              </div>

               <div className="grid grid-cols-2 gap-4">
                 <div className="space-y-2">
                    <Label>Área</Label>
                    <Controller
                        control={control}
                        name="personalInfo.area"
                        render={({ field }) => (
                            <Select onValueChange={field.onChange} value={field.value}>
                                <SelectTrigger><SelectValue placeholder="Seleccione..." /></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="Planta Baja">Planta Baja</SelectItem>
                                    <SelectItem value="Planta Alta">Planta Alta</SelectItem>
                                    <SelectItem value="Terraza">Terraza</SelectItem>
                                </SelectContent>
                            </Select>
                        )}
                    />
                    {errors.personalInfo?.area && <p className="text-xs text-destructive">{errors.personalInfo.area.message}</p>}
                 </div>
                 <div className="space-y-2">
                    <Label htmlFor="weight">Peso (kg) (Opcional)</Label>
                    <Input id="weight" type="number" step="0.1" {...register("personalInfo.weight")} />
                    {errors.personalInfo?.weight && <p className="text-xs text-destructive">{errors.personalInfo.weight.message}</p>}
                </div>
              </div>

              <div className="space-y-2">
                  <Label htmlFor="admissionDate">Fecha de Ingreso</Label>
                  <Input id="admissionDate" type="date" {...register("personalInfo.admissionDate")} />
                  {errors.personalInfo?.admissionDate && <p className="text-xs text-destructive">{errors.personalInfo.admissionDate.message}</p>}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                    <Label htmlFor="dischargeDate">Fecha de Egreso (Opcional)</Label>
                    <Input id="dischargeDate" type="date" {...register("personalInfo.dischargeDate")} />
                </div>
                 <div className="space-y-2">
                    <Label>Motivo de Egreso (Opcional)</Label>
                    <Controller
                        control={control}
                        name="personalInfo.dischargeReason"
                        render={({ field }) => (
                            <Select onValueChange={field.onChange} value={field.value}>
                                <SelectTrigger><SelectValue placeholder="Seleccione..." /></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="Mejora">Mejora</SelectItem>
                                    <SelectItem value="Traslado a...">Traslado a...</SelectItem>
                                    <SelectItem value="Defunción">Defunción</SelectItem>
                                </SelectContent>
                            </Select>
                        )}
                    />
                </div>
              </div>

              {dischargeReasonValue === 'Traslado a...' && (
                 <div className="space-y-2">
                  <Label htmlFor="dischargeDetails">Detalles del Traslado</Label>
                  <Input id="dischargeDetails" {...register("personalInfo.dischargeDetails")} placeholder="Nombre del lugar o dirección"/>
                  {errors.personalInfo?.dischargeDetails && <p className="text-xs text-destructive">{errors.personalInfo.dischargeDetails.message}</p>}
                </div>
              )}

            </div>

            {/* Medical Info Column */}
            <div className="space-y-4">
               <h3 className="font-semibold text-lg border-b pb-2">Información Médica</h3>
                <div className="space-y-2">
                  <Label htmlFor="admissionDiagnosis">Diagnóstico de Ingreso</Label>
                  <Textarea id="admissionDiagnosis" {...register("medicalInfo.admissionDiagnosis")} rows={3} />
                  {errors.medicalInfo?.admissionDiagnosis && <p className="text-xs text-destructive">{errors.medicalInfo.admissionDiagnosis.message}</p>}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="allergies">Alergias</Label>
                  <Textarea id="allergies" {...register("medicalInfo.allergies")} rows={3} />
                  {errors.medicalInfo?.allergies && <p className="text-xs text-destructive">{errors.medicalInfo.allergies.message}</p>}
                </div>
                 <div className="space-y-2">
                  <Label htmlFor="medicationHistory">Historial de Medicación</Label>
                  <Textarea id="medicationHistory" {...register("medicalInfo.medicationHistory")} rows={5} />
                  {errors.medicalInfo?.medicationHistory && <p className="text-xs text-destructive">{errors.medicalInfo.medicationHistory.message}</p>}
                </div>
            </div>
          </div>
          <DialogFooter className="pt-4 border-t">
            <DialogClose asChild>
              <Button type="button" variant="ghost" disabled={isSubmitting}>Cancelar</Button>
            </DialogClose>
            <Button type="submit" disabled={isSubmitting}>
                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {isEditMode ? "Guardar Cambios" : "Añadir Residente"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
