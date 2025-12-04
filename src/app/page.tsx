"use client";

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/auth-context';

export default function Home() {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  
  useEffect(() => {
    // Si aún está cargando la información de autenticación, no hacemos nada.
    if (isLoading) {
      return;
    }

    // Una vez que la carga ha terminado, decidimos a dónde redirigir.
    if (user && user.role) {
      // Si hay un usuario con un rol, lo mandamos a su dashboard.
      let targetPath = `/${user.role}`;
      if (user.role === 'administrator') {
        targetPath = '/admin';
      }
      // No es necesario un 'else if' para 'superadmin' porque la ruta ya es correcta.
      
      router.replace(targetPath);
    } else {
      // Si no hay usuario, lo mandamos a la página de login.
      router.replace('/login');
    }
  }, [user, isLoading, router]);

  // Muestra un indicador de carga solo mientras se determina el estado de autenticación.
  return (
      <div className="flex min-h-screen items-center justify-center">
        <p>Cargando...</p>
      </div>
  );
}
