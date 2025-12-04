
"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useAuth } from "@/context/auth-context";
import { useState } from "react";
import { User, Lock } from "lucide-react";
import { PasswordToggle } from "./password-toggle";

const formSchema = z.object({
  username: z.string().min(1, { message: "El nombre de usuario es obligatorio." }),
  password: z.string().min(1, { message: "La contraseña es obligatoria." }),
});

interface LoginFormProps {
  onBack: () => void;
  isSuperAdminLogin?: boolean;
}

export function LoginForm({ onBack, isSuperAdminLogin = false }: LoginFormProps) {
  const { login } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      username: "",
      password: "",
    },
  });

  async function onSubmit(values: z.infer<typeof formSchema>) {
    setIsLoading(true);
    setError(null);
    const success = await login(values.username, values.password);
    if (!success) {
      setError("Usuario no encontrado o contraseña incorrecta.");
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
                <User className="w-full h-full" />
            </div>
            <input 
                id="username"
                type="text" 
                {...form.register("username")}
                placeholder="Nombre de Usuario"
                className="w-full bg-transparent border-none p-5 pl-14 text-foreground text-base font-medium outline-none placeholder:text-transparent"
            />
            <label htmlFor="username" className="absolute left-14 top-1/2 -translate-y-1/2 text-muted-foreground text-base pointer-events-none transition-all duration-300">Nombre de Usuario</label>
        </div>
        {form.formState.errors.username && <p className="text-xs font-medium text-destructive mt-2 ml-5">{form.formState.errors.username.message}</p>}
      </div>
      
      <div className="relative">
          <div className="neu-input rounded-xl pr-12">
            <div className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground">
                <Lock className="w-full h-full" />
            </div>
            <input 
              id="password"
              type={showPassword ? "text" : "password"} 
              {...form.register("password")}
              placeholder="Contraseña"
              className="w-full bg-transparent border-none p-5 pl-14 text-foreground text-base font-medium outline-none placeholder:text-transparent"
            />
            <label htmlFor="password" className="absolute left-14 top-1/2 -translate-y-1/2 text-muted-foreground text-base pointer-events-none transition-all duration-300">Contraseña</label>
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
              <span className="btn-text">Iniciar Sesión</span>
              <div className="btn-loader absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 opacity-0">
                  <div className="neu-spinner"></div>
              </div>
            </button>
            <div className="text-center mt-4">
              <button type="button" className="text-xs text-muted-foreground hover:text-primary" onClick={onBack}>
                {isSuperAdminLogin ? 'Volver' : 'Acceder a otro centro'}
              </button>
            </div>
      </div>
    </form>
  );
}
