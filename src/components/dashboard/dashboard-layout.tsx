import { Sidebar, SidebarProvider } from "@/components/ui/sidebar";
import { DashboardHeader } from "@/components/dashboard/dashboard-header";
import { DashboardSidebar } from "@/components/dashboard/dashboard-sidebar";
import { QueryAssistant } from "../chatbot/query-assistant";

interface DashboardLayoutProps {
  children: React.ReactNode;
}

export function DashboardLayout({ children }: DashboardLayoutProps) {
  return (
    <SidebarProvider>
      <div className="flex min-h-screen bg-gray-100">
        
        {/* Sidebar */}
        <DashboardSidebar />

        {/* Contenido principal */}
        <div className="flex flex-1 flex-col">

          {/* Header */}
          <DashboardHeader />

          {/* Área del contenido */}
          <main className="flex flex-1 items-center justify-center p-4 sm:p-6 lg:p-8 overflow-auto">
            <div className="w-full h-full">
              {children}
            </div>
          </main>
        </div>
        <QueryAssistant />
      </div>
    </SidebarProvider>
  );
}
