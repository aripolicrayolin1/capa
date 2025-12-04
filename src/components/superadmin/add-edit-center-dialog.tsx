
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
import { Loader2, PlusCircle, Building, Pencil, Eye, EyeOff } from "lucide-react";
import { useData } from "@/context/data-context";
import { Center, availableModules, Module } from "@/lib/types";
import { useToast } from "@/hooks/use-toast";
import { Textarea } from "../ui/textarea";
import { Checkbox } from "../ui/checkbox";
import { Separator } from "../ui/separator";

const centerSchemaBase = z.object({
  name: z.string().min(1, "El nombre es obligatorio."),
  tagline: z.string().min(1, "El lema es obligatorio."),
  accessKey: z.string().min(4, "La clave de acceso debe tener al menos 4 caracteres."),
  logoUrl: z.string().optional(),
  loginImageUrl: z.string().optional(),
  theme: z.object({
    primaryColor: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Debe ser un color hexadecimal válido. Ej: #6d28d9"),
    backgroundColor: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Debe ser un color hexadecimal válido. Ej: #f5f3ff"),
  }),
  enabledModules: z.array(z.enum(availableModules)).min(1, "Debe habilitar al menos un módulo."),
});


type CenterFormValues = z.infer<typeof centerSchemaBase> & { password?: string };

interface AddEditCenterDialogProps {
  center?: Center;
  onSuccess: () => void;
  children?: React.ReactNode;
}

const moduleLabels: Record<Module, string> = {
    residents: "Gestionar Residentes",
    staff: "Gestionar Personal",
    reports: "Generar Reportes",
}

export function AddEditCenterDialog({ center, onSuccess, children }: AddEditCenterDialogProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const { addCenter, updateCenter } = useData();
  const { toast } = useToast();
  const isEditMode = !!center;

  const formSchema = centerSchemaBase.extend({
      password: isEditMode
          ? z.string().optional() // Password is not required when editing
          : z.string().min(6, "La contraseña debe tener al menos 6 caracteres.")
  });
  
  const form = useForm<CenterFormValues>({
    resolver: zodResolver(formSchema),
  });

  const { register, handleSubmit, reset, setValue, watch, control, formState: { errors, isSubmitting } } = form;

  useEffect(() => {
    if (isOpen) {
      if (isEditMode && center) {
        reset({ ...center, password: '' });
      } else {
        reset({
          name: '',
          tagline: '',
          accessKey: '',
          password: '',
          logoUrl: '',
          loginImageUrl: '',
          theme: { primaryColor: '#6d28d9', backgroundColor: '#f5f3ff' },
          enabledModules: ['residents', 'staff', 'reports'],
        });
      }
    }
  }, [isOpen, isEditMode, center, reset]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>, field: 'logoUrl' | 'loginImageUrl') => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setValue(field, reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const onSubmit = async (data: CenterFormValues) => {
    try {
      if (isEditMode && center) {
        const updateData = { ...center, ...data };
        if (!data.password || data.password.trim() === '') {
          // If password field is empty, keep the old password
          updateData.password = center.password;
        }
        await updateCenter(updateData);
      } else {
        await addCenter(data as Omit<Center, 'id'>);
      }
      onSuccess();
      setIsOpen(false);
    } catch (error) {
      console.error("Failed to save center:", error);
      toast({ variant: 'destructive', title: 'Error', description: 'No se pudo guardar el centro.' });
    }
  };
  
  const trigger = children ? (
    <DialogTrigger asChild onClick={() => setIsOpen(true)}>{children}</DialogTrigger>
  ) : (
    <DialogTrigger asChild onClick={() => setIsOpen(true)}>
      <Button><PlusCircle className="mr-2 h-4 w-4" />Añadir Nuevo Centro</Button>
    </DialogTrigger>
  );

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      {trigger || <Button variant="outline"><Pencil className="mr-2 h-4 w-4" /> Editar Centro</Button>}
      <DialogContent className="sm:max-w-4xl">
        <DialogHeader>
          <DialogTitle>{isEditMode ? "Editar Centro" : "Añadir Nuevo Centro"}</DialogTitle>
          <DialogDescription>
            {isEditMode ? "Modifique la información y permisos del centro." : "Complete la información y configure los módulos para el nuevo centro."}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)}>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6 py-4 max-h-[70vh] overflow-y-auto pr-4">
            {/* Column 1: Basic Info & Theme */}
            <div className="space-y-6">
              <div>
                <h4 className="font-semibold text-lg mb-2">Información General</h4>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">Nombre del Centro</Label>
                    <Input id="name" {...register("name")} />
                    {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="tagline">Lema o Descripción Corta</Label>
                    <Textarea id="tagline" {...register("tagline")} />
                    {errors.tagline && <p className="text-xs text-destructive">{errors.tagline.message}</p>}
                  </div>
                   <div className="space-y-2">
                    <Label htmlFor="logoUrl">Logo del Centro</Label>
                    <Input id="logoUrl" type="file" accept="image/*" onChange={(e) => handleImageUpload(e, 'logoUrl')} className="text-sm" />
                    {watch('logoUrl') && <img src={watch('logoUrl')} alt="Logo preview" className="h-16 w-16 mt-2 rounded-md object-cover" />}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="loginImageUrl">Imagen de Fondo (Login)</Label>
                    <Input id="loginImageUrl" type="file" accept="image/*" onChange={(e) => handleImageUpload(e, 'loginImageUrl')} className="text-sm" />
                    {watch('loginImageUrl') && <img src={watch('loginImageUrl')} alt="Login background preview" className="h-16 w-auto mt-2 rounded-md object-cover" />}
                  </div>
                </div>
              </div>
               <Separator />
               <div>
                  <h4 className="font-semibold text-lg mb-2">Personalización de Tema</h4>
                   <div className="flex items-center gap-4">
                        <div className="space-y-2 flex-1">
                          <Label htmlFor="primaryColor">Color Primario</Label>
                          <Input id="primaryColor" type="color" {...register("theme.primaryColor")} className="p-0 h-10"/>
                          {errors.theme?.primaryColor && <p className="text-xs text-destructive">{errors.theme.primaryColor.message}</p>}
                        </div>
                         <div className="space-y-2 flex-1">
                          <Label htmlFor="backgroundColor">Color de Fondo</Label>
                          <Input id="backgroundColor" type="color" {...register("theme.backgroundColor")} className="p-0 h-10"/>
                          {errors.theme?.backgroundColor && <p className="text-xs text-destructive">{errors.theme.backgroundColor.message}</p>}
                        </div>
                    </div>
               </div>
            </div>

            {/* Column 2: Permissions */}
            <div className="space-y-6">
               <div>
                <h4 className="font-semibold text-lg mb-2">Credenciales de Acceso</h4>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="accessKey">Clave de Acceso del Centro</Label>
                    <Input id="accessKey" {...register("accessKey")} placeholder="Ej. CAPA_2024" />
                    {errors.accessKey && <p className="text-xs text-destructive">{errors.accessKey.message}</p>}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="centerPassword">Contraseña del Centro</Label>
                     <div className="relative">
                        <Input id="centerPassword" type={showPassword ? "text" : "password"} {...register("password")} placeholder={isEditMode ? "Dejar en blanco para no cambiar" : ""}/>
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
                    {errors.password && <p className="text-xs text-destructive">{errors.password.message}</p>}
                  </div>
                </div>
               </div>
               <Separator />
               <div>
                 <h4 className="font-semibold text-lg mb-2">Módulos Habilitados</h4>
                 <div className="space-y-3 rounded-md border p-4">
                    <Controller
                        name="enabledModules"
                        control={control}
                        render={({ field }) => (
                            <>
                                {availableModules.map((module) => (
                                    <div key={module} className="flex items-center space-x-3">
                                        <Checkbox
                                            id={`module-${module}`}
                                            checked={field.value?.includes(module)}
                                            onCheckedChange={(checked) => {
                                                const newValue = checked
                                                    ? [...(field.value || []), module]
                                                    : (field.value || []).filter((v) => v !== module);
                                                field.onChange(newValue);
                                            }}
                                        />
                                        <Label htmlFor={`module-${module}`} className="font-medium text-sm">
                                            {moduleLabels[module]}
                                        </Label>
                                    </div>
                                ))}
                            </>
                        )}
                    />
                    {errors.enabledModules && <p className="text-xs text-destructive pt-2">{errors.enabledModules.message}</p>}
                 </div>
                 <p className="text-xs text-muted-foreground mt-2">Seleccione las secciones que el administrador de este centro podrá ver y utilizar.</p>
               </div>
            </div>
          </div>
          <DialogFooter className="pt-4 mt-4 border-t">
            <DialogClose asChild>
              <Button type="button" variant="ghost" disabled={isSubmitting}>Cancelar</Button>
            </DialogClose>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {isEditMode ? "Guardar Cambios" : "Añadir Centro"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
