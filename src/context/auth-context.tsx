
"use client";

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useToast } from "@/hooks/use-toast"
import type { User, UserRole, Center } from '@/lib/types';
import { users as mockUsers, centers as mockCenters } from '@/lib/mock-data';

interface AuthContextType {
  user: User | null;
  center: Center | null; // Center associated with logged in user
  activeCenter: Center | null; // Center being accessed in login flow
  centerVerified: boolean;
  verifyCenter: (accessKey: string, password: string) => Promise<boolean>;
  resetCenterVerification: () => void;
  login: (username: string, password: string) => Promise<boolean>;
  logout: () => void;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Simplified and robust data loader
function getData<T>(key: string, mockData: T[]): T[] {
    if (typeof window === 'undefined') {
        return mockData;
    }
    try {
        const storedData = localStorage.getItem(key);
        if (storedData) {
            // This ensures that if mockData has new items, they are added to what's in storage.
            const parsedData = JSON.parse(storedData);
            const mockDataMap = new Map(mockData.map(item => [(item as any).id, item]));
            const storedDataMap = new Map(parsedData.map((item: any) => [item.id, item]));
            const mergedMap = new Map([...mockDataMap, ...storedDataMap]);
            return Array.from(mergedMap.values());
        } else {
            localStorage.setItem(key, JSON.stringify(mockData));
            return mockData;
        }
    } catch (error) {
        console.error(`Error reading ${key} from localStorage:`, error);
        return mockData;
    }
}


export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [center, setCenter] = useState<Center | null>(null);
  const [activeCenter, setActiveCenter] = useState<Center | null>(null);
  const [centerVerified, setCenterVerified] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();
  const { toast } = useToast();
  
  const addAuditLog = (action: string, details: string) => {
    try {
        if (typeof window === 'undefined') return;
        const loggedInUser = user || JSON.parse(localStorage.getItem('resi-care-user') || 'null');
        if (!loggedInUser) return;
        
        const storedLogs = localStorage.getItem('resi-care-audit') || '[]';
        const auditLogs = JSON.parse(storedLogs);
        const newLog = {
          id: `audit_${Date.now()}`,
          timestamp: new Date().toISOString(),
          userId: loggedInUser.id,
          userName: loggedInUser.name,
          action,
          details,
        };
        const updatedLogs = [newLog, ...auditLogs];
        localStorage.setItem('resi-care-audit', JSON.stringify(updatedLogs));
    } catch(e) {
        console.error("Failed to add audit log:", e);
    }
  }

  useEffect(() => {
    try {
      const storedUser = localStorage.getItem('resi-care-user');
      const storedCenter = localStorage.getItem('resi-care-center-theme');
      if (storedUser) {
        const parsedUser = JSON.parse(storedUser);
        setUser(parsedUser);
        
        if(parsedUser.role === 'superadmin') {
            setCenterVerified(false); 
        } else if (storedCenter) {
            const parsedCenter = JSON.parse(storedCenter);
            setCenter(parsedCenter);
            setActiveCenter(parsedCenter); 
            setCenterVerified(true);
        }
      }
    } catch (error) {
      console.error("Failed to parse user from localStorage", error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const verifyCenter = useCallback(async (accessKey: string, password: string): Promise<boolean> => {
    const allCenters = getData('resi-care-centers', mockCenters);
    const foundCenter = allCenters.find(c => c.accessKey === accessKey && c.password === password);
    
    if (foundCenter) {
      setActiveCenter(foundCenter);
      setCenterVerified(true);
      return true;
    } else {
      toast({
        variant: "destructive",
        title: "Acceso Denegado",
        description: "Clave de acceso o contraseña del centro incorrecta.",
      });
      return false;
    }
  }, [toast]);

  const resetCenterVerification = useCallback(() => {
      setActiveCenter(null);
      setCenterVerified(false);
  }, []);


  const login = useCallback(async (username: string, password: string): Promise<boolean> => {
     const allUsers = getData('resi-care-users', mockUsers);

     const foundUser: User | undefined = allUsers.find(
        (u) => u.username === username && u.password === password
     );

    if (!foundUser) {
      toast({
        variant: "destructive",
        title: "Error de autenticación",
        description: "Usuario o contraseña incorrecta.",
      });
      return false;
    }

    // Now, apply logic based on the found user
    if (foundUser.role === 'superadmin') {
      // Superadmin can login without a center
    } else {
      // All other users must have a verified center
      if (!activeCenter) {
          toast({ variant: 'destructive', title: 'Error', description: 'Por favor, verifique un centro antes de iniciar sesión.' });
          return false;
      }
      if (foundUser.centerId !== activeCenter.id) {
          toast({ variant: "destructive", title: "Acceso Denegado", description: "Este usuario no pertenece al centro verificado." });
          return false;
      }
    }
        
      const userData = { id: foundUser.id, name: foundUser.name, role: foundUser.role, username: foundUser.username, cedula: foundUser.cedula, specialty: foundUser.specialty, centerId: foundUser.centerId };
      setUser(userData);
      localStorage.setItem('resi-care-user', JSON.stringify(userData));
      
      if (foundUser.role !== 'superadmin' && activeCenter) {
        setCenter(activeCenter);
        localStorage.setItem('resi-care-center-theme', JSON.stringify(activeCenter));
      }
      
       try {
            const storedLogs = localStorage.getItem('resi-care-audit') || '[]';
            const auditLogs = JSON.parse(storedLogs);
            const newLog = {
              id: `audit_${Date.now()}`,
              timestamp: new Date().toISOString(),
              userId: userData.id,
              userName: userData.name,
              action: 'user_login',
              details: `Usuario '${userData.name}' inició sesión.`,
            };
            const updatedLogs = [newLog, ...auditLogs];
            localStorage.setItem('resi-care-audit', JSON.stringify(updatedLogs));
        } catch(e) { console.error(e) }

      let targetPath = `/${foundUser.role}`;
      if (foundUser.role === 'administrator') {
        targetPath = '/admin';
      } else if (foundUser.role === 'superadmin') {
        targetPath = '/superadmin';
      }

      router.push(targetPath);
      return true;
  }, [router, toast, activeCenter]);

  const logout = useCallback(() => {
    addAuditLog('user_logout', `Usuario '${user?.name}' cerró sesión.`);
    setUser(null);
    setCenter(null);
    setActiveCenter(null);
    setCenterVerified(false);
    localStorage.removeItem('resi-care-user');
    localStorage.removeItem('resi-care-center-theme');
    router.push('/login');
  }, [router, user]);

  return (
    <AuthContext.Provider value={{ user, center, activeCenter, centerVerified, verifyCenter, resetCenterVerification, login, logout, isLoading }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
