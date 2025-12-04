
"use client";

import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarFooter,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
} from "@/components/ui/sidebar";
import { useAuth } from "@/context/auth-context";
import { NavLinks } from "./nav-links";
import { LogOut, Stethoscope } from "lucide-react";
import { useSiteConfig } from "@/lib/config";
import Image from "next/image";

export function DashboardSidebar() {
  const { user, logout } = useAuth();
  const config = useSiteConfig();


  return (
    <Sidebar className="bg-primary text-primary-foreground">
      <SidebarHeader>
        <div className="flex items-center gap-3 p-4 justify-center">
            <div className="bg-white/20 rounded-lg p-2 flex items-center justify-center neu-icon">
                {config.logoUrl ? (
                    <Image src={config.logoUrl} alt={config.name} width={28} height={28} className="h-7 w-7"/>
                ) : (
                    <Stethoscope className="h-7 w-7 text-primary-foreground"/>
                )}
            </div>
            <h1 className="text-2xl font-bold text-primary-foreground group-data-[collapsible=icon]:hidden">{config.name}</h1>
        </div>
      </SidebarHeader>
      <SidebarContent className="p-2">
        {user && <NavLinks role={user.role} />}
      </SidebarContent>
      <SidebarFooter className="p-2">
         <SidebarMenu>
            <SidebarMenuItem>
                <SidebarMenuButton onClick={logout} className="w-full justify-start text-white/80 hover:bg-white/10 hover:text-white" variant="ghost">
                    <LogOut className="h-5 w-5"/>
                    <span className="group-data-[collapsible=icon]:hidden">Cerrar sesión</span>
                </SidebarMenuButton>
            </SidebarMenuItem>
         </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
