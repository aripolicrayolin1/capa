import Link from 'next/link'
import { Stethoscope } from 'lucide-react';
import { siteConfig } from '@/lib/config';
 
export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center p-4 relative">
        <div className="flex items-center justify-center text-center">
            <div className="flex items-center gap-6">
                <h1 className="text-6xl font-bold text-foreground">404</h1>
                <div className="h-16 w-px bg-border"></div>
                <p className="text-lg text-muted-foreground">
                    Esta página no pudo ser encontrada.
                    <br />
                     <Link href="/" className="text-primary hover:underline">
                        Volver al inicio
                    </Link>
                </p>
            </div>
        </div>
        <div className="absolute bottom-6 left-6 flex items-center gap-2">
            <div className="bg-foreground/10 rounded-full p-2 flex items-center justify-center">
                 <Stethoscope className="h-5 w-5 text-foreground/80"/>
            </div>
        </div>
    </div>
  )
}
