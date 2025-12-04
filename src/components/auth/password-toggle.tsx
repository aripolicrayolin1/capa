
"use client";

import { Eye, EyeOff } from "lucide-react";

interface PasswordToggleProps {
    show: boolean;
    onToggle: () => void;
}

export function PasswordToggle({ show, onToggle }: PasswordToggleProps) {
    return (
        <button
            type="button"
            onClick={onToggle}
            className="neu-toggle absolute right-4 top-1/2 -translate-y-1/2 w-9 h-9 rounded-lg cursor-pointer flex items-center justify-center text-muted-foreground hover:text-primary"
        >
            {show ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
        </button>
    );
}
