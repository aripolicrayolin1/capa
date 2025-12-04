
"use client";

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
import { Loader2, PlusCircle, UserPlus, Eye, EyeOff } from "lucide-react";
import { useData } from "@/context/data-context";
import type { User, UserRole } from "@/lib/types";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/context/auth-context";

const staffSchema = z.object({
  name: z.string().min(1, "El nombre es obligatorio."),
  username: z.string().min(1, "El usuario es obligatorio."),
  password: z.string().min(1, "La contraseña es obligatoria."),
  role: z.enum(["administrator", "doctor", "nurse"], { required_error: "El rol es obligatorio." }),
  centerId: z.string().min(1, "Debe asignar un centro."),
  imageUrl: z.string().optional(),
});

type StaffFormValues = z.infer<typeof staffSchema>;

interface AddEditStaffDialogProps {
  staffMember?: User;
  onSuccess: () => void;
  children?: React.ReactNode;
  forceRole?: 'administrator';
  forceCenterId?: string;
}

export function AddEditStaffDialog({ staffMember, onSuccess, children, forceRole, forceCenterId }: AddEditStaffDialogProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const { addUser, updateUser, centers } = useData();
  const { user: currentUser } = useAuth();
  const { toast } = useToast();
  const isEditMode = !!staffMember;
  
  const currentPassword = staffMember?.password || '';

  const form = useForm<StaffFormValues>({
    resolver: zodResolver(staffSchema),
  });

  const { register, handleSubmit, control, reset, setValue, formState: { errors } } = form;

  useEffect(() => {
    if (isOpen) {
        if(isEditMode && staffMember) {
             reset({ ...staffMember, password: 'password-placeholder' }); // Reset with a placeholder password for editing
        } else {
             reset({ 
               name: '', 
               username: '', 
               password: '', 
               role: forceRole, 
               centerId: forceCenterId || currentUser?.centerId,
               imageUrl: '' 
              });
        }
    }
  }, [isOpen, isEditMode, staffMember, reset, forceRole, forceCenterId, currentUser]);
  
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setValue('imageUrl', reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };


  const onSubmit = async (data: StaffFormValues) => {
    setIsSubmitting(true);
    try {
        if (isEditMode && staffMember) {
            const updatedData = { 
              ...staffMember, 
              ...data, 
              password: data.password === 'password-placeholder' ? currentPassword : data.password 
            };
            await updateUser(updatedData);
        } else {
          await addUser(data);
        }
        onSuccess();
        setIsOpen(false);
    } catch(error) {
        console.error("Failed to save staff member:", error);
        toast({ variant: 'destructive', title: 'Error', description: 'No se pudo guardar el registro del personal.' });
    } finally {
        setIsSubmitting(false);
    }
  };
  
  const trigger = children ? (
    <DialogTrigger asChild onClick={() => setIsOpen(true)}>{children}</DialogTrigger>
  ) : (
     <DialogTrigger asChild onClick={() => setIsOpen(true)}>
        <Button>
          <UserPlus className="mr-2 h-4 w-4" />
          Añadir Nuevo Personal
        </Button>
      </DialogTrigger>
  );

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      {trigger}
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{isEditMode ? "Editar Personal" : "Añadir Nuevo Personal"}</DialogTitle>
          <DialogDescription>
            {isEditMode ? "Modifique la información del miembro del personal." : "Complete la información del nuevo miembro."}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)}>
          <div className="grid gap-4 py-4">
             <div className="space-y-2">
                <Label htmlFor="imageUrl">Foto de Perfil</Label>
                <Input id="imageUrl" type="file" accept="image/*" onChange={handleImageUpload} />
              </div>
            <div className="space-y-2">
              <Label htmlFor="name">Nombre Completo</Label>
              <Input id="name" {...register("name")} />
              {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="username">Nombre de Usuario</Label>
              <Input id="username" {...register("username")} />
              {errors.username && <p className="text-xs text-destructive">{errors.username.message}</p>}
            </div>
             <div className="space-y-2">
                <Label htmlFor="password">Contraseña</Label>
                <div className="relative">
                  <Input id="password" type={showPassword ? "text" : "password"} {...register("password")} />
                  <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="absolute right-1 top-1/2 h-8 w-8 -translate-y-1/2 text-muted-foreground"
                      onClick={() => setShowPassword(prev => !prev)}
                  >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </Button>
                </div>
                {errors.password?.message && errors.password.message !== 'La contraseña es obligatoria.' && <p className="text-xs text-destructive">{errors.password.message}</p>}
                {isEditMode && <p className="text-xs text-muted-foreground">Dejar en blanco para no cambiar la contraseña.</p>}
            </div>
             <div className="space-y-2">
                <Label>Rol</Label>
                <Controller
                    control={control}
                    name="role"
                    render={({ field }) => (
                        <Select onValueChange={field.onChange} value={field.value} disabled={!!forceRole}>
                            <SelectTrigger><SelectValue placeholder="Seleccione un rol..." /></SelectTrigger>
                            <SelectContent>
                                {currentUser?.role === 'superadmin' && <SelectItem value="administrator">Admin de Centro</SelectItem>}
                                <SelectItem value="doctor">Médico</SelectItem>
                                <SelectItem value="nurse">Enfermero/a</SelectItem>
                            </SelectContent>
                        </Select>
                    )}
                />
                 {errors.role && <p className="text-xs text-destructive">{errors.role.message}</p>}
            </div>
            {currentUser?.role === 'superadmin' && (
               <div className="space-y-2">
                  <Label>Centro</Label>
                  <Controller
                      control={control}
                      name="centerId"
                      render={({ field }) => (
                          <Select onValueChange={field.onChange} value={field.value} disabled={!!forceCenterId}>
                              <SelectTrigger><SelectValue placeholder="Asignar a un centro..." /></SelectTrigger>
                              <SelectContent>
                                  {centers.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                              </SelectContent>
                          </Select>
                      )}
                  />
                   {errors.centerId && <p className="text-xs text-destructive">{errors.centerId.message}</p>}
              </div>
            )}
          </div>
          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="ghost" disabled={isSubmitting}>Cancelar</Button>
            </DialogClose>
            <Button type="submit" disabled={isSubmitting}>
                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {isEditMode ? "Guardar Cambios" : "Añadir Personal"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
