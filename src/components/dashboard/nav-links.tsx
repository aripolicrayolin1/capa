
"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";
import {
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
} from "@/components/ui/sidebar";
import { LayoutDashboard, Users, Stethoscope, FileText, Pill, Notebook, Shield, Home } from "lucide-react";
import type { UserRole, Module } from "@/lib/types";
import { useAuth } from "@/context/auth-context";

interface NavLink {
  href: string;
  label: string;
  icon: React.ElementType;
  module?: Module;
}

// Define all possible links with their required module/permission
export const allLinks: Record<UserRole, NavLink[]> = {
  superadmin: [
    { href: "/superadmin", label: "Dashboard", icon: Home },
    { href: "/superadmin/management", label: "Gestión Global", icon: Notebook },
  ],
  administrator: [
    { href: "/admin", label: "Dashboard", icon: Home },
    { href: "/admin/residents", label: "Residentes", icon: Users, module: 'residents' as Module },
    { href: "/admin/staff", label: "Personal", icon: Stethoscope, module: 'staff' as Module },
    { href: "/admin/reports", label: "Reportes", icon: FileText, module: 'reports' as Module },
  ],
  doctor: [
    { href: "/doctor", label: "Dashboard", icon: Home },
    { href: "/doctor/residents", label: "Residentes", icon: Users },
  ],
  nurse: [
    { href: "/nurse", label: "Dashboard", icon: Home },
    { href: "/nurse/residents", label: "Residentes", icon: Users },
    { href: "/nurse/medications", label: "Medicamentos", icon: Pill },
  ],
};

export function NavLinks({ role }: { role: UserRole }) {
  const pathname = usePathname();
  const { center } = useAuth();
  const navLinksForRole = allLinks[role] || [];
  
  // For admins, filter links based on the center's enabled modules
  const filteredNavLinks = role === 'administrator'
    ? navLinksForRole.filter(link => {
        // If a link doesn't have a module property, it's always shown (like the dashboard)
        if (!link.module) return true;
        // Otherwise, check if the module is in the center's enabled list
        return center?.enabledModules.includes(link.module);
      })
    : navLinksForRole;


  const isActive = (href: string) => {
    if (href === '/superadmin' || href === '/admin' || href === '/doctor' || href === '/nurse') {
        return pathname === href;
    }
    return pathname.startsWith(href);
  }

  return (
    <SidebarMenu>
      {filteredNavLinks.map((link) => (
        <SidebarMenuItem key={link.href}>
          <SidebarMenuButton
            asChild
            isActive={isActive(link.href)}
            className="w-full"
            tooltip={link.label}
          >
            <Link href={link.href}>
              <link.icon />
              <span>{link.label}</span>
            </Link>
          </SidebarMenuButton>
        </SidebarMenuItem>
      ))}
    </SidebarMenu>
  );
}
