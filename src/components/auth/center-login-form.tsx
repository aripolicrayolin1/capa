
"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useAuth } from "@/context/auth-context";
import { useState } from "react";
import { Loader2, KeyRound, Lock } from "lucide-react";
import { PasswordToggle } from "./password-toggle";

const formSchema = z.object({
  accessKey: z.string().min(1, { message: "La clave de acceso es obligatoria." }),
  password: z.string().min(1, { message: "La contraseña del centro es obligatoria." }),
});

export function CenterLoginForm() {
  const { verifyCenter } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      accessKey: "",
      password: "",
    },
  });

  async function onSubmit(values: z.infer<typeof formSchema>) {
    setIsLoading(true);
    setError(null);
    const success = await verifyCenter(values.accessKey, values.password);
    if (!success) {
      setError("Clave de acceso o contraseña del centro incorrecta.");
    }
    if (!success) {
        setIsLoading(false);
    }
  }

  return (
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-7">
        <div className="relative">
            <div className="neu-input rounded-xl">
                <div className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground">
                    <KeyRound className="w-full h-full" />
                </div>
                <input 
                    id="accessKey"
                    type="text" 
                    {...form.register("accessKey")}
                    placeholder="Clave de Acceso"
                    className="w-full bg-transparent border-none p-5 pl-14 text-foreground text-base font-medium outline-none placeholder:text-transparent"
                />
                <label htmlFor="accessKey" className="absolute left-14 top-1/2 -translate-y-1/2 text-muted-foreground text-base pointer-events-none transition-all duration-300">Clave de Acceso</label>
            </div>
            {form.formState.errors.accessKey && <p className="text-xs font-medium text-destructive mt-2 ml-5">{form.formState.errors.accessKey.message}</p>}
        </div>
        
        <div className="relative">
            <div className="neu-input rounded-xl pr-12">
                <div className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground">
                    <Lock className="w-full h-full" />
                </div>
                <input 
                    id="centerPassword"
                    type={showPassword ? "text" : "password"} 
                    {...form.register("password")}
                    placeholder="Contraseña del Centro"
                    className="w-full bg-transparent border-none p-5 pl-14 text-foreground text-base font-medium outline-none placeholder:text-transparent"
                />
                <label htmlFor="centerPassword" className="absolute left-14 top-1/2 -translate-y-1/2 text-muted-foreground text-base pointer-events-none transition-all duration-300">Contraseña del Centro</label>
                <PasswordToggle show={showPassword} onToggle={() => setShowPassword(p => !p)} />
            </div>
            {form.formState.errors.password && <p className="text-xs font-medium text-destructive mt-2 ml-5">{form.formState.errors.password.message}</p>}
        </div>

        {error && <p className="text-sm font-medium text-destructive text-center">{error}</p>}

        <div className="pt-2">
            <button 
                type="submit" 
                className={`neu-button w-full rounded-xl py-4 text-foreground text-base font-semibold cursor-pointer relative overflow-hidden ${isLoading ? 'loading' : ''}`}
                disabled={isLoading}
            >
                <span className="btn-text">Verificar Centro</span>
                <div className="btn-loader absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 opacity-0">
                    <div className="neu-spinner"></div>
                </div>
            </button>
        </div>
      </form>
  );
}
