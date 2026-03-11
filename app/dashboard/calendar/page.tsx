"use client";

import React from 'react';
import { Calendar as CalendarIcon, Plus, ChevronLeft, ChevronRight, Zap, Target, Video } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function CalendarPage() {
    const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const dates = Array.from({ length: 35 }, (_, i) => i - 2); // Sample grid

    const events: any = {
        10: { type: 'reel', title: 'Viral Hack', time: '6:00 PM', color: 'bg-emerald-500' },
        12: { type: 'image', title: 'Product Launch', time: '10:00 AM', color: 'bg-indigo-500' },
        15: { type: 'reel', title: 'BTS Story', time: '8:00 PM', color: 'bg-amber-500' },
        20: { type: 'carousel', title: '5 Tips for Growth', time: '5:00 PM', color: 'bg-emerald-500' }
    };

    return (
        <div className="space-y-8 animate-in">
            <div className="flex items-end justify-between">
                <div>
                    <h1 className="text-4xl font-black uppercase tracking-tight italic">
                        Content <span className="text-emerald-500">Calendar</span>
                    </h1>
                    <p className="text-gray-500 font-medium">Plan, schedule, and automate your content strategy.</p>
                </div>
                <div className="flex items-center gap-4">
                    <div className="flex items-center glass rounded-2xl p-1 px-3">
                        <button className="p-2 hover:text-emerald-400 transition-colors"><ChevronLeft className="w-4 h-4" /></button>
                        <span className="px-4 text-xs font-black uppercase tracking-widest text-white">March 2026</span>
                        <button className="p-2 hover:text-emerald-400 transition-colors"><ChevronRight className="w-4 h-4" /></button>
                    </div>
                    <button className="bg-emerald-500 hover:bg-emerald-400 text-white font-black py-3 px-8 rounded-2xl flex items-center gap-2 transition-all shadow-xl shadow-emerald-500/20 active:scale-95">
                        <Plus className="w-5 h-5" />
                        Schedule Post
                    </button>
                </div>
            </div>

            <div className="glass-card p-0 border-white/5 overflow-hidden">
                <div className="grid grid-cols-7 border-b border-white/10">
                    {days.map(day => (
                        <div key={day} className="py-4 text-center text-[10px] font-black text-gray-500 uppercase tracking-widest">{day}</div>
                    ))}
                </div>
                <div className="grid grid-cols-7 grid-rows-5 h-[700px]">
                    {dates.map((date, i) => (
                        <div key={i} className={cn(
                            "border-r border-b border-white/5 p-4 flex flex-col gap-2 transition-colors hover:bg-white/[0.02]",
                            i % 7 === 6 && "border-r-0"
                        )}>
                            <span className={cn(
                                "text-sm font-black italic",
                                date <= 0 || date > 31 ? "text-gray-800" : "text-gray-500"
                            )}>
                                {date <= 0 ? 31 + date : date > 31 ? date - 31 : date}
                            </span>

                            {events[date] && (
                                <div className={cn(
                                    "p-3 rounded-xl border border-white/10 shadow-lg cursor-pointer transform hover:scale-105 transition-all duration-300",
                                    events[date].color + "/10"
                                )}>
                                    <div className="flex items-center gap-2 mb-2">
                                        {events[date].type === 'reel' ? <Video className="w-3 h-3 text-white" /> : <Zap className="w-3 h-3 text-white" />}
                                        <span className="text-[9px] font-black text-white uppercase tracking-tighter truncate">{events[date].title}</span>
                                    </div>
                                    <p className="text-[10px] font-bold text-gray-400">{events[date].time}</p>
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
