
"use client";

import { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { useData } from '@/context/data-context';
import { useAuth } from '@/context/auth-context';
import { Popover, PopoverContent, PopoverAnchor } from '@/components/ui/popover';
import { Search, User, Layers } from 'lucide-react';
import type { Resident, Module } from '@/lib/types';
import { allLinks } from './nav-links';

interface SearchResult {
  type: 'resident' | 'module';
  id: string;
  label: string;
  path: string;
}

export function GlobalSearch() {
  const [searchTerm, setSearchTerm] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const router = useRouter();

  const { user, center } = useAuth();
  const { residents } = useData();

  const searchResults = useMemo(() => {
    if (!searchTerm.trim() || !user) return [];

    const lowerCaseSearch = searchTerm.toLowerCase();
    const results: SearchResult[] = [];

    // 1. Search Residents
    const matchingResidents = residents
      .filter(r => 
        `${r.personalInfo.name} ${r.personalInfo.lastName}`.toLowerCase().includes(lowerCaseSearch) &&
        (user.role === 'superadmin' || r.centerId === user.centerId) // Filter residents by center
      )
      .map(r => ({
        type: 'resident' as const,
        id: r.id,
        label: `${r.personalInfo.name} ${r.personalInfo.lastName}`,
        path: `/residents/${r.id}`
      }));
    
    results.push(...matchingResidents);

    // 2. Search Modules
    const roleLinks = allLinks[user.role] || [];
    const enabledModules = user.role === 'administrator' ? center?.enabledModules : null;

    const matchingModules = roleLinks
      .filter(link => {
        const matchesLabel = link.label.toLowerCase().includes(lowerCaseSearch);
        if (!matchesLabel) return false;
        // If it's an admin, check if the module is enabled
        if (enabledModules && link.module) {
          return enabledModules.includes(link.module);
        }
        // Show if not an admin or if it's a link without a specific module
        return true;
      })
      .map(link => ({
        type: 'module' as const,
        id: link.href,
        label: link.label,
        path: link.href,
      }));

    results.push(...matchingModules);

    return results.slice(0, 10); // Limit to 10 results
  }, [searchTerm, residents, user, center]);
  
  const handleSelect = (path: string) => {
    setSearchTerm('');
    setIsOpen(false);
    router.push(path);
  };
  
   const handleOpenChange = (open: boolean) => {
    // Only close the popover if there's no search term
    if (!open && !searchTerm) {
      setIsOpen(false);
    } else {
       setIsOpen(open);
    }
  };

  return (
    <Popover open={isOpen && searchTerm.length > 0 && searchResults.length > 0} onOpenChange={handleOpenChange}>
      <PopoverAnchor asChild>
        <div className="relative w-full max-w-sm">
          <div className="relative neu-input rounded-full">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              placeholder="Buscar residente o módulo..."
              className="bg-transparent h-10 pl-12 pr-4 text-sm w-full outline-none"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onFocus={() => setIsOpen(true)}
            />
          </div>
        </div>
      </PopoverAnchor>
      <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-1">
        {searchResults.length > 0 ? (
          <div className="space-y-1">
            {searchResults.map((result) => (
              <button
                key={`${result.type}-${result.id}`}
                className="w-full text-left flex items-center gap-3 p-2 rounded-md hover:bg-muted"
                onClick={() => handleSelect(result.path)}
              >
                {result.type === 'resident' ? <User className="h-4 w-4 text-muted-foreground" /> : <Layers className="h-4 w-4 text-muted-foreground" />}
                <span className="text-sm">{result.label}</span>
              </button>
            ))}
          </div>
        ) : (
          <p className="text-sm text-center text-muted-foreground p-4">No se encontraron resultados.</p>
        )}
      </PopoverContent>
    </Popover>
  );
}
