
"use client";

import Image from 'next/image';
import type { User } from '@/lib/types';

interface WelcomeBannerProps {
  user: User;
  imageUrl: string;
  title: string;
  description: string;
}

export function WelcomeBanner({ user, imageUrl, title, description }: WelcomeBannerProps) {
  return (
    <div className="relative w-full h-48 rounded-2xl overflow-hidden glass-effect border-0 shadow-lg">
      <Image
        src={imageUrl}
        alt="Welcome Banner"
        layout="fill"
        objectFit="cover"
        className="opacity-20"
      />
      <div className="absolute inset-0 bg-gradient-to-r from-primary/20 via-transparent to-transparent"></div>
      <div className="relative h-full flex flex-col justify-end p-8 text-white">
        <h1 className="text-4xl font-bold tracking-tight text-shadow-lg">{title}</h1>
        <p className="text-lg text-foreground/80 mt-1 text-shadow-md">{description}</p>
      </div>
    </div>
  );
}
