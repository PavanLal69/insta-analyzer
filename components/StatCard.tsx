import React from 'react';
import { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

interface StatCardProps {
    label: string;
    value: string | number;
    change?: number;
    icon: LucideIcon;
    color?: "emerald" | "indigo" | "rose" | "amber";
    className?: string;
}

export default function StatCard({ label, value, change, icon: Icon, color = "emerald", className }: StatCardProps) {
    const colors = {
        emerald: "text-emerald-400 bg-emerald-500/10 border-emerald-500/20 shadow-emerald-500/10",
        indigo: "text-indigo-400 bg-indigo-500/10 border-indigo-500/20 shadow-indigo-500/10",
        rose: "text-rose-400 bg-rose-500/10 border-rose-500/20 shadow-rose-500/10",
        amber: "text-amber-400 bg-amber-500/10 border-amber-500/20 shadow-amber-500/10",
    };

    return (
        <div className={cn("glass-card group", className)}>
            <div className="flex items-start justify-between">
                <div>
                    <p className="text-sm font-medium text-gray-400 group-hover:text-emerald-400/80 transition-colors uppercase tracking-wider">{label}</p>
                    <p className="text-3xl font-bold text-white mt-1">{value}</p>
                </div>
                <div className={cn("p-3 rounded-xl border transition-all duration-300 group-hover:scale-110 shadow-lg", colors[color])}>
                    <Icon className="w-6 h-6" />
                </div>
            </div>

            {change !== undefined && (
                <div className="mt-4 flex items-center gap-2">
                    <div className={cn(
                        "px-2 py-0.5 rounded-full text-xs font-bold",
                        change >= 0 ? "bg-emerald-500/20 text-emerald-400" : "bg-rose-500/20 text-rose-400"
                    )}>
                        {change >= 0 ? "+" : ""}{change}%
                    </div>
                    <span className="text-xs text-gray-500 font-medium">vs last month</span>
                </div>
            )}
        </div>
    );
}
