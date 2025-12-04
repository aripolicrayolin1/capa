
"use client";

import { SidebarTrigger } from "@/components/ui/sidebar";
import { useAuth } from "@/context/auth-context";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { GlobalSearch } from "./global-search";

export function DashboardHeader() {
  const { user } = useAuth();
  
  const getInitials = (name: string) => {
    if (!name) return 'U';
    const nameParts = name.replace(/Dr\.|Dra\.|Enf\./g, '').trim().split(' ');
    if (nameParts.length > 1 && nameParts[0] !== 'Super') {
      return `${nameParts[0][0]}${nameParts[1][0]}`.toUpperCase();
    }
    if(nameParts[0] === 'Super') return 'SA';
    return nameParts[0].substring(0, 2).toUpperCase();
  }

  return (
    <header className="sticky top-0 z-10 flex h-20 items-center gap-4 border-b border-border/0 bg-transparent px-4 md:px-6">
      <div className="md:hidden">
        <SidebarTrigger />
      </div>
      <div className="flex w-full items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold">Dashboard</h1>
          <p className="text-sm text-muted-foreground">Bienvenido, {user?.name}</p>
        </div>
        <div className="flex items-center gap-4">
          <GlobalSearch />
          <Avatar className="neu-icon rounded-full p-1">
            <AvatarImage src={user?.imageUrl} alt={user?.name} className="rounded-full"/>
            <AvatarFallback className="bg-transparent">{user ? getInitials(user.name) : 'U'}</AvatarFallback>
          </Avatar>
        </div>
      </div>
    </header>
  );
}
