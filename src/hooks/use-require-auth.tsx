"use client";

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/auth-context';
import type { UserRole } from '@/lib/types';

export function useRequireAuth(requiredRole?: UserRole | UserRole[]) {
  const { user, isLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (isLoading) {
      return; // Wait for the auth state to be determined
    }

    if (!user) {
      router.replace('/login');
      return;
    }

    if (requiredRole) {
      const roles = Array.isArray(requiredRole) ? requiredRole : [requiredRole];
      if (!roles.includes(user.role)) {
        // Redirect to their own dashboard if they try to access a page they don't have permission for
        const targetPath = user.role === 'superadmin' ? '/superadmin' : `/${user.role}`;
        router.replace(targetPath);
      }
    }
  }, [user, isLoading, router, requiredRole]);

  return { user, isLoading };
}
