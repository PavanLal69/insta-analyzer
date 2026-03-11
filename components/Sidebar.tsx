"use client";

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import {
    LayoutDashboard,
    BarChart3,
    Clock,
    Users,
    Lightbulb,
    Hash,
    FileText,
    TrendingUp,
    ShieldCheck,
    Zap,
    Settings,
    LogOut,
    Link2
} from 'lucide-react';
import { cn } from '@/lib/utils';

const navItems = [
    { name: 'Overview', href: '/dashboard', icon: LayoutDashboard },
    { name: 'Metrics', href: '/dashboard/metrics', icon: BarChart3 },
    { name: 'Best Time', href: '/dashboard/best-time', icon: Clock },
    { name: 'Competitors', href: '/dashboard/competitors', icon: Users },
    { name: 'AI Ideas', href: '/dashboard/content-ideas', icon: Lightbulb },
    { name: 'Hashtags', href: '/dashboard/hashtags', icon: Hash },
    { name: 'Blueprints', href: '/dashboard/blueprints', icon: FileText },
    { name: 'Forecasting', href: '/dashboard/forecast', icon: TrendingUp },
    { name: 'Profile Audit', href: '/dashboard/audit', icon: ShieldCheck },
    { name: 'Viral Detector', href: '/dashboard/viral', icon: Zap },
];

export default function Sidebar() {
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const u = searchParams.get('u') || '';
    const uParam = u ? `?u=${u}` : '';
    const [igConnected, setIgConnected] = useState<boolean | null>(null);

    useEffect(() => {
        fetch('/api/auth/instagram')
            .then(r => r.json())
            .then(d => setIgConnected(d.connected ?? false))
            .catch(() => setIgConnected(false));
    }, []);

    return (
        <aside className="w-64 h-screen glass border-r border-white/10 flex flex-col fixed left-0 top-0 z-50">
            <div className="p-6">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-emerald-500 flex items-center justify-center shadow-lg shadow-emerald-500/20">
                        <Zap className="text-white w-6 h-6 fill-white" />
                    </div>
                    <span className="text-xl font-bold tracking-tight text-white">PandaPilot</span>
                </div>
            </div>

            <nav className="flex-1 px-4 py-4 space-y-1 overflow-y-auto custom-scrollbar">
                {navItems.map((item) => {
                    const isActive = pathname === item.href;
                    return (
                        <Link
                            key={item.href}
                            href={item.href + uParam}
                            className={cn(
                                "flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group",
                                isActive
                                    ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shadow-[0_0_20px_rgba(16,185,129,0.1)]"
                                    : "text-gray-400 hover:bg-white/5 hover:text-white"
                            )}
                        >
                            <item.icon className={cn(
                                "w-5 h-5 transition-transform duration-200",
                                isActive ? "text-emerald-400 scale-110" : "group-hover:scale-110"
                            )} />
                            <span className="font-medium">{item.name}</span>
                        </Link>
                    );
                })}
            </nav>

            <div className="p-4 border-t border-white/5 space-y-1">
                {/* Instagram connect CTA when not connected */}
                {igConnected === false && (
                    <Link
                        href={`/dashboard/settings${uParam}`}
                        className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-400 hover:bg-amber-500/20 transition-all group"
                    >
                        <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse shrink-0" />
                        <span className="font-black text-xs uppercase tracking-wide flex-1">Connect Instagram</span>
                        <Link2 className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                    </Link>
                )}
                <Link
                    href={`/dashboard/settings${uParam}`}
                    className="flex items-center gap-3 px-4 py-3 rounded-xl text-gray-400 hover:bg-white/5 hover:text-white transition-all group"
                >
                    <Settings className="w-5 h-5 group-hover:rotate-45 transition-transform" />
                    <span className="font-medium flex-1">Settings</span>
                    {igConnected !== null && (
                        <span className={cn("w-2 h-2 rounded-full shrink-0", igConnected ? "bg-emerald-500" : "bg-amber-500/60")} />
                    )}
                </Link>
                <button className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-red-400 hover:bg-red-500/10 transition-all group">
                    <LogOut className="w-5 h-5 group-hover:-translate-x-1 transition-transform" />
                    <span className="font-medium">Logout</span>
                </button>
            </div>
        </aside>
    );
}
