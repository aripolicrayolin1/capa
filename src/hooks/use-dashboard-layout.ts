
"use client";

import { useState, useEffect, useCallback } from 'react';
import type { Layout } from 'react-grid-layout';
import type { UserRole } from '@/lib/types';
import { useAuth } from '@/context/auth-context';

const defaultLayouts: Record<UserRole, Layout[]> = {
  administrator: [
    { i: 'ageDistribution', x: 0, y: 0, w: 9, h: 4 },
    { i: 'activityFeed', x: 9, y: 0, w: 3, h: 8 },
    { i: 'kpiOccupation', x: 0, y: 4, w: 3, h: 2 },
    { i: 'kpiStaff', x: 3, y: 4, w: 3, h: 2 },
    { i: 'kpiAlerts', x: 6, y: 4, w: 3, h: 2 },
  ],
  doctor: [
    { i: 'welcome', x: 0, y: 0, w: 12, h: 2 },
    { i: 'healthSummary', x: 0, y: 2, w: 12, h: 3 },
    { i: 'residentList', x: 0, y: 5, w: 12, h: 5 },
  ],
  nurse: [
    { i: 'welcome', x: 0, y: 0, w: 12, h: 2 },
    { i: 'healthSummary', x: 0, y: 2, w: 7, h: 3 },
    { i: 'tasks', x: 7, y: 2, w: 5, h: 3 },
    { i: 'residentList', x: 0, y: 5, w: 12, h: 5 },
  ],
  superadmin: [], // Superadmin has a different kind of dashboard
};

export function useDashboardLayout(role: UserRole) {
  const { user } = useAuth();
  const storageKey = `dashboard-layout-${user?.id}-${role}`;
  const [layout, setLayout] = useState<Layout[]>([]);

  useEffect(() => {
    let savedLayout: Layout[] | null = null;
    try {
      const savedLayoutString = localStorage.getItem(storageKey);
      if (savedLayoutString) {
        savedLayout = JSON.parse(savedLayoutString);
      }
    } catch (e) {
      console.error("Failed to parse dashboard layout from localStorage", e);
    }

    // Deep merge saved layout with default to ensure all items are present
    const defaultLayout = defaultLayouts[role] || [];
    if (savedLayout) {
        const defaultMap = new Map(defaultLayout.map(item => [item.i, item]));
        const savedMap = new Map(savedLayout.map(item => [item.i, item]));
        const mergedLayout = defaultLayout.map(defaultItem => {
            const savedItem = savedMap.get(defaultItem.i);
            return savedItem ? { ...defaultItem, ...savedItem } : defaultItem;
        });
        setLayout(mergedLayout);
    } else {
        setLayout(defaultLayout);
    }
  }, [role, storageKey]);

  const onLayoutChange = useCallback((newLayout: Layout[]) => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(newLayout));
      setLayout(newLayout);
    } catch (e) {
      console.error("Failed to save dashboard layout to localStorage", e);
    }
  }, [storageKey]);
  
  const resetLayout = useCallback(() => {
    localStorage.removeItem(storageKey);
    setLayout(defaultLayouts[role] || []);
  }, [storageKey, role]);


  return { layout, onLayoutChange, resetLayout };
}
