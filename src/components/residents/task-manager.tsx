
"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useData } from "@/context/data-context";
import type { User, Task } from "@/lib/types";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { PlusCircle, ClipboardList, Check, Trash2, Edit } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogClose } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2 } from "lucide-react";
import { format, formatDistanceToNow } from 'date-fns';
import { es } from 'date-fns/locale';
import { useToast } from "@/hooks/use-toast";
import { Separator } from "../ui/separator";

const taskSchema = z.object({
  description: z.string().min(3, "La descripción es obligatoria."),
  assignedTo: z.string().min(1, "Debe asignar la tarea a alguien."),
});

type TaskFormValues = z.infer<typeof taskSchema>;

interface TaskManagerProps {
  residentId: string;
  currentUser: User;
}

export function TaskManager({ residentId, currentUser }: TaskManagerProps) {
  const { users, tasks, addTask, updateTask, findUser } = useData();
  const { toast } = useToast();
  
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<TaskFormValues>({ resolver: zodResolver(taskSchema) });

  const residentTasks = tasks.filter(t => t.residentId === residentId);
  const nurses = users.filter(u => u.role === 'nurse');

  const assignmentOptions = [
    ...nurses.map(n => ({ value: n.id, label: n.name })),
    { value: 'matutino', label: 'Turno Matutino' },
    { value: 'vespertino', label: 'Turno Vespertino' },
    { value: 'nocturno', label: 'Turno Nocturno' },
  ];

  const onSubmit = async (data: TaskFormValues) => {
    setIsSubmitting(true);
    try {
        addTask({
            residentId,
            assignedBy: currentUser.id,
            isCompleted: false,
            createdAt: new Date().toISOString(),
            ...data
        });
        toast({ title: "Tarea Creada", description: "La tarea ha sido asignada." });
        form.reset({ description: '', assignedTo: undefined });
        setIsDialogOpen(false);
    } catch(error) {
        toast({ variant: 'destructive', title: "Error", description: "No se pudo crear la tarea." });
    } finally {
        setIsSubmitting(false);
    }
  };
  
  const handleToggleComplete = (task: Task) => {
    updateTask({
        ...task,
        isCompleted: !task.isCompleted,
        completedAt: !task.isCompleted ? new Date().toISOString() : undefined,
    });
    toast({ title: `Tarea ${task.isCompleted ? 'marcada como pendiente' : 'completada'}`});
  };

  const getAssigneeName = (id: string) => {
    const user = findUser(id);
    if (user) return user.name;
    const shiftMap: Record<string, string> = { matutino: "Turno Matutino", vespertino: "Turno Vespertino", nocturno: "Turno Nocturno" };
    return shiftMap[id] || id;
  }

  return (
    <>
        <Card>
            <CardHeader className="flex flex-row items-start justify-between">
                <div>
                    <CardTitle className="text-lg">Tareas y Pendientes</CardTitle>
                </div>
                 {(currentUser.role === 'doctor' || currentUser.role === 'administrator') && (
                    <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                        <DialogTrigger asChild>
                            <Button variant="ghost" size="icon"><PlusCircle className="h-5 w-5" /></Button>
                        </DialogTrigger>
                         <DialogContent>
                            <DialogHeader>
                                <DialogTitle>Crear Nueva Tarea</DialogTitle>
                            </DialogHeader>
                            <Form {...form}>
                                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
                                    <FormField control={form.control} name="description" render={({ field }) => (
                                        <FormItem><FormLabel>Descripción de la Tarea</FormLabel><FormControl><Textarea placeholder="Ej: Realizar curación en pierna izquierda..." {...field} /></FormControl><FormMessage /></FormItem>
                                    )} />
                                    <FormField control={form.control} name="assignedTo" render={({ field }) => (
                                        <FormItem><FormLabel>Asignar A</FormLabel>
                                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                                                <FormControl><SelectTrigger><SelectValue placeholder="Seleccionar enfermera o turno..." /></SelectTrigger></FormControl>
                                                <SelectContent><SelectItem value="general">General</SelectItem>{assignmentOptions.map(opt => <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>)}</SelectContent>
                                            </Select>
                                        <FormMessage /></FormItem>
                                    )} />
                                    <DialogFooter>
                                        <DialogClose asChild><Button type="button" variant="ghost">Cancelar</Button></DialogClose>
                                        <Button type="submit" disabled={isSubmitting}>
                                            {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                            Asignar Tarea
                                        </Button>
                                    </DialogFooter>
                                </form>
                            </Form>
                        </DialogContent>
                    </Dialog>
                 )}
            </CardHeader>
            <CardContent>
                {residentTasks.length > 0 ? (
                    <div className="space-y-3 max-h-60 overflow-y-auto pr-2">
                        {residentTasks.sort((a,b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).map(task => (
                            <div key={task.id} className="text-sm p-2 border rounded-md relative group">
                                <p className={`font-medium ${task.isCompleted ? 'line-through text-muted-foreground' : ''}`}>{task.description}</p>
                                <p className="text-xs text-muted-foreground">
                                    Asignada a <span className="font-semibold">{getAssigneeName(task.assignedTo)}</span> por {findUser(task.assignedBy)?.name || 'N/A'}
                                </p>
                                <p className="text-xs text-muted-foreground">{formatDistanceToNow(new Date(task.createdAt), { addSuffix: true, locale: es })}</p>
                                {task.isCompleted && task.completedAt && (
                                     <p className="text-xs text-green-600">Completada el {format(new Date(task.completedAt), 'PPP p', { locale: es })}</p>
                                )}
                                {(currentUser.role === 'nurse' || currentUser.id === task.assignedTo) && (
                                    <Button
                                        variant="ghost" size="icon" className="absolute top-1 right-1 h-7 w-7"
                                        onClick={() => handleToggleComplete(task)}
                                    >
                                       <Check className={`h-5 w-5 ${task.isCompleted ? 'text-green-600' : 'text-gray-400'}`}/>
                                    </Button>
                                )}
                            </div>
                        ))}
                    </div>
                ) : (
                    <p className="text-sm text-muted-foreground text-center py-4">No hay tareas para este residente.</p>
                )}
            </CardContent>
        </Card>
    </>
  );
}
