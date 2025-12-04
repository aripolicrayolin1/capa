'use client';
import "./globals.css";
import type { Metadata } from "next";
import { PT_Sans } from "next/font/google";
import { AuthProvider, useAuth } from "@/context/auth-context";
import { DataProvider } from "@/context/data-context";
import { Toaster } from "@/components/ui/toaster";
import { useSiteConfig } from "@/lib/config";
import { useEffect } from "react";

const ptSans = PT_Sans({
  subsets: ["latin"],
  weight: ["400", "700"],
  style: ["normal", "italic"],
  variable: '--font-pt-sans',
});

function hexToHsl(hex: string): string {
    if (!hex) return "0 0% 0%";
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    if (!result) return "0 0% 0%";

    let r = parseInt(result[1], 16) / 255;
    let g = parseInt(result[2], 16) / 255;
    let b = parseInt(result[3], 16) / 255;

    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    let h = 0, s = 0, l = (max + min) / 2;

    if (max !== min) {
        const d = max - min;
        s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
        switch (max) {
            case r: h = (g - b) / d + (g < b ? 6 : 0); break;
            case g: h = (b - r) / d + 2; break;
            case b: h = (r - g) / d + 4; break;
        }
        h /= 6;
    }

    h = Math.round(h * 360);
    s = Math.round(s * 100);
    l = Math.round(l * 100);

    return `${h} ${s}% ${l}%`;
}


function ThemeUpdater() {
  const { center, activeCenter } = useAuth();
  const themeCenter = center || activeCenter;

  useEffect(() => {
    const root = document.documentElement;
    if (themeCenter?.theme) {
      const primaryHsl = hexToHsl(themeCenter.theme.primaryColor);
      const backgroundHsl = hexToHsl(themeCenter.theme.backgroundColor);

      root.style.setProperty('--primary', primaryHsl);

      const bgParts = backgroundHsl.split(" ");
      const bgH = bgParts[0];
      const bgS = bgParts[1];
      const bgL = parseInt(bgParts[2]);

      // Generate palette from background
      root.style.setProperty('--background', backgroundHsl);
      root.style.setProperty('--card', `0 0% 100% / 0.6`);
      root.style.setProperty('--popover', `0 0% 100% / 0.8`);
      
      const isDark = bgL < 50;
      if (isDark) {
        root.style.setProperty('--foreground', '0 0% 98%');
        root.style.setProperty('--card-foreground', '0 0% 98%');
        root.style.setProperty('--popover-foreground', '0 0% 98%');
        root.style.setProperty('--secondary', `${bgH} ${bgS} 12%`);
        root.style.setProperty('--muted', `${bgH} ${bgS} 12%`);
        root.style.setProperty('--accent', `${bgH} ${bgS} 12%`);
        root.style.setProperty('--secondary-foreground', '0 0% 98%');
        root.style.setProperty('--muted-foreground', '0 0% 63%');
        root.style.setProperty('--accent-foreground', '0 0% 98%');
        root.classList.add('dark-theme-from-center');
      } else {
        root.style.setProperty('--foreground', '224 60% 16%');
        root.style.setProperty('--card-foreground', '224 60% 16%');
        root.style.setProperty('--popover-foreground', '224 60% 16%');
        root.style.setProperty('--secondary', `206 20% 94%`);
        root.style.setProperty('--muted', `206 20% 94%`);
        root.style.setProperty('--accent', `228 56% 87%`);
        root.style.setProperty('--secondary-foreground', '224 60% 25%');
        root.style.setProperty('--muted-foreground', '224 5% 50%');
        root.style.setProperty('--accent-foreground', '224 60% 25%');
        root.classList.remove('dark-theme-from-center');
      }

    } else {
       // Reset to default theme from globals.css
        root.style.setProperty('--background', '0 0% 100%');
        root.style.setProperty('--foreground', '224 60% 16%');
        root.style.setProperty('--primary', '224 60% 16%');
        root.style.setProperty('--primary-foreground', '0 0% 100%');
        root.style.setProperty('--secondary', '206 20% 94%');
        root.style.setProperty('--accent', '228 56% 87%');
        root.classList.remove('dark-theme-from-center');
    }
  }, [themeCenter]);

  return null;
}

function AppMetadata() {
  const config = useSiteConfig();
  
  useEffect(() => {
    document.title = config.name;
    const descriptionTag = document.querySelector('meta[name="description"]');
    if (descriptionTag) {
      descriptionTag.setAttribute('content', config.description);
    }
  }, [config]);

  return null;
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" className="">
      <head>
        {/* Default metadata for initial load */}
        <title>ResiCare</title>
        <meta name="description" content="Plataforma profesional de atención para adultos." />
      </head>
      <body className={`${ptSans.variable} font-body antialiased`}>
        <AuthProvider>
          <DataProvider>
            <AppMetadata />
            <ThemeUpdater />
            {children}
            <Toaster />
          </DataProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
