
"use client"

import { useState, useEffect, useMemo } from "react";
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
import { Input } from "@/components/ui/input";
import { Loader2, PlusCircle, Mic, MicOff } from "lucide-react";
import { useData } from "@/context/data-context";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Form, FormField, FormControl, FormItem, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { useSpeechRecognition } from "@/hooks/use-speech-recognition";
import { cn } from "@/lib/utils";

const vitalSignsSchema = z.object({
  shift: z.enum(['matutino', 'vespertino', 'nocturno'], { required_error: "Requerido"}),
  bloodPressure: z.string().optional(),
  heartRate: z.coerce.number().optional(),
  spo2: z.coerce.number().optional(),
  temperature: z.coerce.number().optional(),
  glucose: z.coerce.number().optional(),
}).refine(data => {
    return !!data.bloodPressure || !!data.heartRate || !!data.spo2 || !!data.temperature || !!data.glucose;
}, {
    message: "Debe rellenar al menos un campo de signos vitales.",
    path: ["shift"], // Show error message under a field that's always visible
});


const feedingSchema = z.object({
    meal: z.enum(['desayuno', 'hidratacion_1', 'refrigerio', 'comida', 'hidratacion_2', 'merienda']),
    assistance: z.enum(['asistencia', 'insistencia', 'voluntariamente']),
    percentageEaten: z.coerce.number().min(0).max(100),
});

const hygieneSchema = z.object({
    handWashing: z.boolean().default(false),
    oralHygiene: z.boolean().default(false),
    bath: z.boolean().default(false),
    clothingChange: z.boolean().default(false),
    diaperChange: z.coerce.number().min(1).max(5),
    micturition: z.coerce.number().min(1).max(5),
    evacuation: z.coerce.number().min(1).max(5),
    deimpaction: z.coerce.number().min(1).max(5),
});

const moodSchema = z.object({
    mood: z.enum(['inquieto', 'somnoliento', 'tranquilo']),
});

const therapySchema = z.object({
    therapyType: z.enum(['fisica', 'cognitiva', 'deambulacion']),
    attended: z.boolean().default(false),
    shift: z.enum(['matutino', 'vespertino']).optional(),
}).refine(data => data.attended ? data.shift !== undefined : true, {
    message: "Debe seleccionar un turno si asistió",
    path: ["shift"],
});

const activitySchema = z.object({
    activity: z.string().min(1, "La descripción es requerida."),
});

const observationSchema = z.object({
    observation: z.string().min(1, "La observación es requerida."),
});

const schemas = {
    vitals: vitalSignsSchema,
    feeding: feedingSchema,
    hygiene: hygieneSchema,
    mood: moodSchema,
    therapy: therapySchema,
    observation: observationSchema,
};

// A full schema that includes all fields from all tabs, making them optional.
const fullSchema = z.object({
    // Vitals
    shift: z.enum(['matutino', 'vespertino', 'nocturno']).optional(),
    bloodPressure: z.string().optional(),
    heartRate: z.coerce.number().optional(),
    spo2: z.coerce.number().optional(),
    temperature: z.coerce.number().optional(),
    glucose: z.coerce.number().optional(),
    // Feeding
    meal: z.enum(['desayuno', 'hidratacion_1', 'refrigerio', 'comida', 'hidratacion_2', 'merienda']).optional(),
    assistance: z.enum(['asistencia', 'insistencia', 'voluntariamente']).optional(),
    percentageEaten: z.coerce.number().optional(),
    // Hygiene
    handWashing: z.boolean().optional(),
    oralHygiene: z.boolean().optional(),
    bath: z.boolean().optional(),
    clothingChange: z.boolean().optional(),
    diaperChange: z.coerce.number().optional(),
    micturition: z.coerce.number().optional(),
    evacuation: z.coerce.number().optional(),
    deimpaction: z.coerce.number().optional(),
    // Mood
    mood: z.enum(['inquieto', 'somnoliento', 'tranquilo']).optional(),
    // Therapy
    therapyType: z.enum(['fisica', 'cognitiva', 'deambulacion']).optional(),
    attended: z.boolean().optional(),
    // Activity / Observation
    observation: z.string().optional(),
});

type FormValues = z.infer<typeof fullSchema>;

interface AddDailyLogDialogProps {
  residentId: string;
  nurseId: string;
  nurseName: string;
  onLogAdded: () => void;
  children?: React.ReactNode;
}

export function AddDailyLogDialog({ residentId, nurseId, nurseName, onLogAdded, children }: AddDailyLogDialogProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [activeTab, setActiveTab] = useState<keyof typeof schemas>("vitals");
  const { addVitalSignsLog, addFeedingLog, addHygieneLog, addMoodLog, addTherapyLog, addActivityLog, addObservationLog } = useData();
  const { toast } = useToast();
  const { transcript, listening, browserSupportsSpeechRecognition, startListening, stopListening } = useSpeechRecognition();

  const currentSchema = useMemo(() => schemas[activeTab], [activeTab]);

  const form = useForm<FormValues>({
    resolver: zodResolver(currentSchema),
    defaultValues: {
        shift: 'matutino',
        bloodPressure: '',
        heartRate: undefined, spo2: undefined, temperature: undefined,
        glucose: undefined,
        meal: 'desayuno', 
        assistance: 'voluntariamente', 
        percentageEaten: 100,
        handWashing: false, 
        oralHygiene: false, 
        bath: false, 
        clothingChange: false,
        diaperChange: 1, 
        micturition: 1, 
        evacuation: 1, 
        deimpaction: 1,
        mood: 'tranquilo',
        therapyType: 'fisica', 
        attended: false,
        observation: '',
    },
  });
  
  // This effect will update the resolver whenever the active tab changes.
  useEffect(() => {
    form.reset(undefined, { keepValues: true }); // Keep the current form values
    (form as any).resolver = zodResolver(schemas[activeTab]); // Update resolver
  }, [activeTab, form]);
  
   useEffect(() => {
        if (listening && activeTab === 'observation') {
            const existingText = form.getValues('observation');
            form.setValue('observation', existingText ? `${existingText} ${transcript}` : transcript);
        }
    }, [transcript, listening, activeTab, form]);

  const toggleListening = () => {
    if (activeTab === 'observation') {
        if (listening) {
            stopListening();
        } else {
            startListening({ continuous: true, lang: 'es-MX' });
        }
    }
  };


  const onSubmit = async (data: FormValues) => {
    setIsSubmitting(true);
    const timestamp = new Date().toISOString();
    
    try {
        switch(activeTab) {
            case 'vitals': {
                const validatedData = vitalSignsSchema.parse(data);
                if (Object.values(validatedData).every(v => v === undefined || v === null || v === '')) {
                     toast({ variant: 'destructive', title: 'Error', description: 'Debe rellenar al menos un campo de signos vitales.' });
                     setIsSubmitting(false);
                     return;
                }
                await addVitalSignsLog({ residentId, nurseId, nurseName, timestamp, ...validatedData });
                break;
            }
            case 'feeding': {
                const validatedData = feedingSchema.parse(data);
                await addFeedingLog({ residentId, nurseId, nurseName, timestamp, ...validatedData });
                break;
            }
            case 'hygiene': {
                const validatedData = hygieneSchema.parse(data);
                await addHygieneLog({ residentId, nurseId, nurseName, timestamp, ...validatedData });
                break;
            }
            case 'mood': {
                const validatedData = moodSchema.parse(data);
                await addMoodLog({ residentId, nurseId, nurseName, timestamp, ...validatedData });
                break;
            }
            case 'therapy': {
                const validatedData = therapySchema.parse(data);
                await addTherapyLog({ residentId, nurseId, nurseName, timestamp, ...validatedData });
                break;
            }
            case 'observation': {
                const validatedData = observationSchema.parse(data);
                await addObservationLog({ residentId, nurseId, nurseName, timestamp, ...validatedData });
                break;
            }
        }
        onLogAdded(); // This will trigger a re-fetch in the parent component
        form.reset(); // Reset to default values after successful submission
        setIsOpen(false);
    } catch(error) {
         if (error instanceof z.ZodError) {
            // This will handle the custom refine error message
         } else {
            console.error("Submission failed:", error);
            toast({ variant: 'destructive', title: 'Error', description: 'No se pudo guardar el registro.' });
         }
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
          Añadir Registro
        </Button>
      </DialogTrigger>
  );

  return (
    <Dialog open={isOpen} onOpenChange={(open) => { setIsOpen(open); if(!open) stopListening(); }}>
      {trigger}
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Añadir Registro de Cuidado Diario</DialogTitle>
          <DialogDescription>
            Seleccione una pestaña y complete la información.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)}>
                <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as keyof typeof schemas)} className="w-full">
                    <TabsList className="grid w-full grid-cols-3 sm:grid-cols-6">
                        <TabsTrigger value="vitals">S. Vitales</TabsTrigger>
                        <TabsTrigger value="feeding">Alim.</TabsTrigger>
                        <TabsTrigger value="hygiene">Higiene</TabsTrigger>
                        <TabsTrigger value="mood">Ánimo</TabsTrigger>
                        <TabsTrigger value="therapy">Terapias</TabsTrigger>
                        <TabsTrigger value="observation">Obs.</TabsTrigger>
                    </TabsList>

                    <div className="py-4">
                        <TabsContent value="vitals">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <FormField control={form.control} name="shift" render={({ field }) => (
                                    <FormItem><Label>Turno</Label><Select onValueChange={field.onChange} defaultValue={field.value}><FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl><SelectContent><SelectItem value="matutino">Matutino</SelectItem><SelectItem value="vespertino">Vespertino</SelectItem><SelectItem value="nocturno">Nocturno</SelectItem></SelectContent></Select><FormMessage /></FormItem>
                                )} />
                                <FormField control={form.control} name="bloodPressure" render={({ field }) => (
                                    <FormItem><Label>TA (Presión Arterial)</Label><FormControl><Input placeholder="ej. 120/80" {...field} value={field.value ?? ''} /></FormControl><FormMessage /></FormItem>
                                )} />
                                <FormField control={form.control} name="heartRate" render={({ field }) => (
                                    <FormItem><Label>FC (Frec. Cardíaca)</Label><FormControl><Input type="number" {...field} value={field.value ?? ''} onChange={e => field.onChange(e.target.value === '' ? undefined : +e.target.value)} /></FormControl><FormMessage /></FormItem>
                                )} />
                                <FormField control={form.control} name="spo2" render={({ field }) => (
                                    <FormItem><Label>SpO2 (%)</Label><FormControl><Input type="number" {...field} value={field.value ?? ''} onChange={e => field.onChange(e.target.value === '' ? undefined : +e.target.value)}/></FormControl><FormMessage /></FormItem>
                                )} />
                                <FormField control={form.control} name="temperature" render={({ field }) => (
                                    <FormItem><Label>Temp (°C)</Label><FormControl><Input type="number" step="0.1" {...field} value={field.value ?? ''} onChange={e => field.onChange(e.target.value === '' ? undefined : +e.target.value)}/></FormControl><FormMessage /></FormItem>
                                )} />
                                <FormField control={form.control} name="glucose" render={({ field }) => (
                                    <FormItem><Label>Glucosa (mg/dL) (Opcional)</Label><FormControl><Input type="number" {...field} value={field.value ?? ''} onChange={e => field.onChange(e.target.value === '' ? undefined : +e.target.value)} /></FormControl><FormMessage /></FormItem>
                                )} />
                            </div>
                        </TabsContent>
                        <TabsContent value="feeding">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
                                 <FormField control={form.control} name="meal" render={({ field }) => (
                                    <FormItem><Label>Comida</Label><Select onValueChange={field.onChange} defaultValue={field.value}><FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl><SelectContent><SelectItem value="desayuno">Desayuno (8am)</SelectItem><SelectItem value="hidratacion_1">Hidratación (10am)</SelectItem><SelectItem value="refrigerio">Refrigerio (12pm)</SelectItem><SelectItem value="comida">Comida (2pm)</SelectItem><SelectItem value="hidratacion_2">Hidratación (4pm)</SelectItem><SelectItem value="merienda">Merienda (6pm)</SelectItem></SelectContent></Select><FormMessage /></FormItem>
                                )} />
                                <FormField control={form.control} name="assistance" render={({ field }) => (
                                    <FormItem><Label>Tipo de ingesta</Label><FormControl><RadioGroup onValueChange={field.onChange} defaultValue={field.value} className="flex gap-4 pt-2"><FormItem className="flex items-center space-x-2"><FormControl><RadioGroupItem value="voluntariamente" id="voluntariamente"/></FormControl><Label htmlFor="voluntariamente">Voluntaria</Label></FormItem><FormItem className="flex items-center space-x-2"><FormControl><RadioGroupItem value="asistencia" id="asistencia"/></FormControl><Label htmlFor="asistencia">Asistencia</Label></FormItem><FormItem className="flex items-center space-x-2"><FormControl><RadioGroupItem value="insistencia" id="insistencia"/></FormControl><Label htmlFor="insistencia">Insistencia</Label></FormItem></RadioGroup></FormControl><FormMessage /></FormItem>
                                )} />
                                <FormField control={form.control} name="percentageEaten" render={({ field }) => (
                                    <FormItem className="col-span-1"><Label>Porcentaje de Ingesta (%)</Label><FormControl><Input type="number" placeholder="ej. 80" {...field} /></FormControl><FormMessage /></FormItem>
                                )} />
                            </div>
                        </TabsContent>
                        <TabsContent value="hygiene">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="space-y-4">
                                    <FormField control={form.control} name="handWashing" render={({ field }) => (<FormItem className="flex items-center space-x-2"><FormControl><Checkbox checked={field.value} onCheckedChange={field.onChange} /></FormControl><Label>Lavado de manos</Label></FormItem>)} />
                                    <FormField control={form.control} name="oralHygiene" render={({ field }) => (<FormItem className="flex items-center space-x-2"><FormControl><Checkbox checked={field.value} onCheckedChange={field.onChange} /></FormControl><Label>Aseo bucal</Label></FormItem>)} />
                                    <FormField control={form.control} name="bath" render={({ field }) => (<FormItem className="flex items-center space-x-2"><FormControl><Checkbox checked={field.value} onCheckedChange={field.onChange} /></FormControl><Label>Baño</Label></FormItem>)} />
                                    <FormField control={form.control} name="clothingChange" render={({ field }) => (<FormItem className="flex items-center space-x-2"><FormControl><Checkbox checked={field.value} onCheckedChange={field.onChange} /></FormControl><Label>Cambio de ropa</Label></FormItem>)} />
                                </div>
                                <div className="space-y-4">
                                    <FormField control={form.control} name="diaperChange" render={({ field }) => (<FormItem><Label>Cambio de pañal (1-5)</Label><FormControl><Input type="number" min="1" max="5" {...field} /></FormControl><FormMessage /></FormItem>)} />
                                    <FormField control={form.control} name="micturition" render={({ field }) => (<FormItem><Label>Micción (1-5)</Label><FormControl><Input type="number" min="1" max="5" {...field} /></FormControl><FormMessage /></FormItem>)} />
                                    <FormField control={form.control} name="evacuation" render={({ field }) => (<FormItem><Label>Evacuación (1-5)</Label><FormControl><Input type="number" min="1" max="5" {...field} /></FormControl><FormMessage /></FormItem>)} />
                                    <FormField control={form.control} name="deimpaction" render={({ field }) => (<FormItem><Label>Desimpactación (1-5)</Label><FormControl><Input type="number" min="1" max="5" {...field} /></FormControl><FormMessage /></FormItem>)} />
                                </div>
                            </div>
                        </TabsContent>
                        <TabsContent value="mood">
                            <FormField control={form.control} name="mood" render={({ field }) => (
                                <FormItem><Label>Estado de Ánimo</Label><FormControl><RadioGroup onValueChange={field.onChange} defaultValue={field.value} className="space-y-2"><FormItem className="flex items-center space-x-2"><FormControl><RadioGroupItem value="tranquilo" id="tranquilo"/></FormControl><Label htmlFor="tranquilo">Tranquilo</Label></FormItem><FormItem className="flex items-center space-x-2"><FormControl><RadioGroupItem value="inquieto" id="inquieto"/></FormControl><Label htmlFor="inquieto">Inquieto</Label></FormItem><FormItem className="flex items-center space-x-2"><FormControl><RadioGroupItem value="somnoliento" id="somnoliento"/></FormControl><Label htmlFor="somnoliento">Somnoliento</Label></FormItem></RadioGroup></FormControl><FormMessage /></FormItem>
                            )} />
                        </TabsContent>
                        <TabsContent value="therapy">
                             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <FormField control={form.control} name="therapyType" render={({ field }) => (
                                    <FormItem><Label>Tipo de Terapia</Label><Select onValueChange={field.onChange} defaultValue={field.value}><FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl><SelectContent><SelectItem value="fisica">Física</SelectItem><SelectItem value="cognitiva">Cognitiva</SelectItem><SelectItem value="deambulacion">Deambulación</SelectItem></SelectContent></Select><FormMessage /></FormItem>
                                )} />
                                <div className="flex items-center gap-4 pt-6">
                                     <FormField control={form.control} name="attended" render={({ field }) => (<FormItem className="flex items-center space-x-2"><FormControl><Checkbox checked={field.value} onCheckedChange={field.onChange} /></FormControl><Label>Asistió</Label></FormItem>)} />
                                     {form.watch("attended") && (
                                        <FormField control={form.control} name="shift" render={({ field }) => (
                                            <FormItem><Select onValueChange={field.onChange} defaultValue={field.value}><FormControl><SelectTrigger><SelectValue placeholder="Turno..."/></SelectTrigger></FormControl><SelectContent><SelectItem value="matutino">Matutino</SelectItem><SelectItem value="vespertino">Vespertino</SelectItem></SelectContent></Select><FormMessage /></FormItem>
                                        )} />
                                     )}
                                </div>
                             </div>
                        </TabsContent>
                         <TabsContent value="observation">
                           <FormField control={form.control} name="observation" render={({ field }) => (
                                <FormItem>
                                  <Label>Observación general (Incluir visitas, salidas, etc.)</Label>
                                  <div className="relative">
                                    <Textarea 
                                      {...field} 
                                      className={cn("pr-10", listening && activeTab === 'observation' && "border-primary ring-2 ring-primary")}
                                    />
                                     {browserSupportsSpeechRecognition && (
                                      <Button 
                                          type="button" 
                                          variant="ghost" 
                                          size="icon" 
                                          onClick={toggleListening}
                                          className="absolute right-1 top-1/2 -translate-y-1/2 h-8 w-8 text-muted-foreground"
                                      >
                                          {listening ? <MicOff className="h-4 w-4 text-primary"/> : <Mic className="h-4 w-4" />}
                                      </Button>
                                    )}
                                  </div>
                                  <FormMessage />
                                </FormItem>
                            )} />
                        </TabsContent>
                    </div>
                </Tabs>
                <DialogFooter>
                    <DialogClose asChild>
                        <Button type="button" variant="ghost" disabled={isSubmitting}>Cancelar</Button>
                    </DialogClose>
                    <Button type="submit" disabled={isSubmitting}>
                        {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Guardar Registro
                    </Button>
                </DialogFooter>
            </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
