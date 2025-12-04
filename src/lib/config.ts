
// src/lib/config.ts

/**
 * Este archivo centraliza la configuración específica de la institución.
 * Cambiar los valores aquí afectará a toda la aplicación, permitiendo
 * una fácil adaptación para diferentes centros de asilo.
 */

import { useAuth } from "@/context/auth-context";

// This is the default config if no center-specific theme is loaded
export const siteConfig = {
  name: "ResiCare",
  description: "Plataforma profesional de atención para adultos.",
  footer: "Calidad y Dignidad a la Edad",
};

export const useSiteConfig = () => {
    const { center, activeCenter } = useAuth();
    const currentCenter = center || activeCenter;

    if (currentCenter) {
        return {
            name: currentCenter.name,
            description: currentCenter.tagline,
            footer: currentCenter.name,
            logoUrl: currentCenter.logoUrl,
        }
    }
    
    // Fallback to default if no center is configured for the user
    return {
        ...siteConfig,
        logoUrl: '/logo-icon.png'
    };
};
