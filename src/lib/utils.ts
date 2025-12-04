
import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function calculateAge(birthDate: string): number {
  if (!birthDate || !/^\d{4}-\d{2}-\d{2}/.test(birthDate)) {
    return 0;
  }
  try {
    const today = new Date();
    const birthDateObj = new Date(birthDate);

    // To prevent issues with timezone, we get the UTC dates
    const todayUTC = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()));
    const birthDateUTC = new Date(Date.UTC(birthDateObj.getUTCFullYear(), birthDateObj.getUTCMonth(), birthDateObj.getUTCDate() + 1));


    if (isNaN(birthDateUTC.getTime())) {
       return 0;
    }
    
    let age = todayUTC.getUTCFullYear() - birthDateUTC.getUTCFullYear();
    const monthDifference = todayUTC.getUTCMonth() - birthDateUTC.getUTCMonth();
    const dayDifference = todayUTC.getUTCDate() - birthDateUTC.getUTCDate();

    if (monthDifference < 0 || (monthDifference === 0 && dayDifference < 0)) {
        age--;
    }

    return age;
  } catch (error) {
    return 0;
  }
}

    
