"use client"

import React from 'react';
import { cn } from "@/lib/utils";

interface HumanBodySvgProps {
  view: 'front' | 'back';
  className?: string;
}

export function HumanBodySvg({ view, className }: HumanBodySvgProps) {
  const baseFillClass = "fill-slate-200/50 dark:fill-slate-800/50";
  const strokeClass = "stroke-slate-400 dark:stroke-slate-600";
  const featureFillClass = "fill-slate-300/50 dark:fill-slate-700/50";

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 300 550"
      className={cn("w-full h-auto select-none", className)}
      aria-label={`Silueta humana - vista ${view}`}
    >
      <defs>
        <filter id="glow">
          <feGaussianBlur stdDeviation="3.5" result="coloredBlur" />
          <feMerge>
            <feMergeNode in="coloredBlur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      
      <g strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={strokeClass}>
        {/* Head */}
        <path className={baseFillClass} d="M150,55 C122.4,55 100,77.4 100,105 C100,132.6 122.4,155 150,155 C177.6,155 200,132.6 200,105 C200,77.4 177.6,55 150,55 Z" />
        
        {/* Torso */}
        <path className={baseFillClass} d="M125,160 C120,160 115,220 115,220 L110,310 C110,310 100,330 150,330 C200,330 190,310 190,310 L185,220 C185,220 180,160 175,160 H125Z" />
        
        {/* Left Arm */}
        <path className={baseFillClass} d="M100,170 C80,180 70,210 70,250 L65,360 C65,370 55,370 55,360 L50,250 C50,210 60,180 80,170 Z" />

        {/* Right Arm */}
        <path className={baseFillClass} d="M200,170 C220,180 230,210 230,250 L235,360 C235,370 245,370 245,360 L250,250 C250,210 240,180 220,170 Z" />
        
        {/* Left Leg */}
        <path className={baseFillClass} d="M140,330 L130,500 C130,510 110,510 110,500 L100,330 Z" />
        
        {/* Right Leg */}
        <path className={baseFillClass} d="M160,330 L170,500 C170,510 190,510 190,500 L200,330 Z" />
      </g>

      {/* Front Details */}
      <g style={{ display: view === 'front' ? 'block' : 'none' }}>
        <path className={featureFillClass} d="M135,170 L165,170 L170,190 L130,190Z" /> {/* Clavicles */}
        <path className={featureFillClass} d="M120,230 a20,20 0 1,1 60,0 a20,20 0 1,1 -60,0" /> {/* Abs */}
        <path className={featureFillClass} d="M145,330 L155,330 L150,350Z" /> {/* Pelvis */}
      </g>
    </svg>
  );
}
