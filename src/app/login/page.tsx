'use client';

import { useState } from 'react';
import { useAuth } from '@/context/auth-context';
import { CenterLoginForm } from '@/components/auth/center-login-form';
import { LoginForm } from '@/components/auth/login-form';
import { Stethoscope } from 'lucide-react';
import { useSiteConfig } from '@/lib/config';

export default function LoginPage() {
  const { activeCenter, centerVerified, resetCenterVerification } = useAuth();
  const [isSuperAdminLogin, setIsSuperAdminLogin] = useState(false);
  const config = useSiteConfig();

  const handleSuperAdminToggle = () => {
    setIsSuperAdminLogin(prev => !prev);
    if (centerVerified) {
      resetCenterVerification();
    }
  };

  const getTitle = () => {
    if (isSuperAdminLogin) return 'Acceso Global';
    if (centerVerified) return `Bienvenido a ${activeCenter?.name}`;
    return config.name;
  };

  const getDescription = () => {
    if (isSuperAdminLogin)
      return 'Ingrese sus credenciales de superadministrador.';
    if (centerVerified)
      return `Ingrese sus credenciales para ${activeCenter?.name}.`;
    return 'Verifique la clave de acceso de su centro para continuar.';
  };

  return (
    <main className="flex h-screen w-screen items-center justify-center bg-gray-100 p-4">
      <div className="w-full max-w-md flex flex-col items-center justify-center">
        <div className="neu-card w-full p-10 sm:p-12">
          {/* ICONO */}
          <div className="text-center mb-10">
            <div className="neu-icon w-20 h-20 mx-auto mb-6 rounded-full flex items-center justify-center">
              <div className="w-10 h-10 flex items-center justify-center text-primary">
                <Stethoscope strokeWidth={1.5} className="w-full h-full" />
              </div>
            </div>

            {/* TÍTULO */}
            <h2 className="text-foreground text-3xl font-semibold mb-2">
              {getTitle()}
            </h2>

            {/* DESCRIPCIÓN */}
            <p className="text-muted-foreground text-sm">
              {getDescription()}
            </p>
          </div>

          {/* FORMULARIOS */}
          {isSuperAdminLogin ? (
            <LoginForm onBack={handleSuperAdminToggle} isSuperAdminLogin />
          ) : centerVerified ? (
            <LoginForm onBack={resetCenterVerification} />
          ) : (
            <CenterLoginForm />
          )}

          {/* BOTÓN DE CAMBIO */}
          <div className="text-center mt-8">
            <button
              onClick={handleSuperAdminToggle}
              className="text-xs text-muted-foreground hover:text-primary transition-colors"
            >
              {isSuperAdminLogin
                ? 'Acceder a un centro'
                : '¿Es Superadministrador? Ingrese aquí'}
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}
