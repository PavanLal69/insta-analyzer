"use client";

import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Clock, Calendar, Info } from 'lucide-react';
import { fetchWithUsername } from '@/lib/api';
import { cn } from '@/lib/utils';

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const HOURS = Array.from({ length: 24 }, (_, i) => i);

export default function BestTimePage() {
    const searchParams = useSearchParams();
    const username = searchParams.get('u') || 'cristiano';
    const [heatmap, setHeatmap] = useState<number[][] | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function loadData() {
            try {
                const data = await fetchWithUsername('best-time', username);
                setHeatmap(data);
            } catch (err) {
                console.error(err);
            } finally {
                setLoading(false);
            }
        }
        loadData();
    }, [username]);

    if (loading) return <div className="p-8 text-gray-400 font-bold">Calculating best times...</div>;
    if (!heatmap) return <div>Error loading heatmap.</div>;

    return (
        <div className="space-y-8 animate-in">
            <div className="flex items-end justify-between">
                <div>
                    <h1 className="text-4xl font-black uppercase tracking-tight italic">
                        Best <span className="text-emerald-500">Posting Time</span>
                    </h1>
                    <p className="text-gray-500 font-medium">Optimal engagement windows based on follower activity.</p>
                </div>
                <div className="glass px-6 py-3 rounded-2xl border-white/10 flex items-center gap-2">
                    <Info className="w-4 h-4 text-emerald-400" />
                    <span className="text-[10px] font-black uppercase tracking-widest text-gray-400">Timezone: UTC +0</span>
                </div>
            </div>

            <div className="glass-card p-10 overflow-x-auto">
                <div className="min-w-[800px]">
                    {/* Header Row (Hours) */}
                    <div className="flex mb-4 pl-12">
                        {HOURS.map(h => (
                            <div key={h} className="flex-1 text-[10px] font-black text-gray-600 text-center">
                                {h === 0 ? "12AM" : h === 12 ? "12PM" : h > 12 ? `${h - 12}PM` : `${h}AM`}
                            </div>
                        ))}
                    </div>

                    {/* Grid Rows (Days) */}
                    <div className="space-y-2">
                        {DAYS.map((day, dIdx) => (
                            <div key={day} className="flex items-center">
                                <div className="w-12 text-xs font-black text-gray-500 uppercase">{day}</div>
                                <div className="flex-1 flex gap-1 h-8">
                                    {heatmap[dIdx].map((val, hIdx) => (
                                        <div
                                            key={hIdx}
                                            className="flex-1 rounded-sm transition-all hover:scale-110 hover:z-10 cursor-help"
                                            style={{
                                                backgroundColor: `rgba(16, 185, 129, ${val / 100})`,
                                                boxShadow: val > 80 ? '0 0 10px rgba(16, 185, 129, 0.3)' : 'none'
                                            }}
                                            title={`${val.toFixed(1)}% Engagement Score`}
                                        ></div>
                                    ))}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                <div className="glass-card border-emerald-500/20 bg-emerald-500/[0.02]">
                    <h4 className="text-emerald-400 font-black uppercase text-sm mb-4 flex items-center gap-2 tracking-tighter">
                        <span className="w-2 h-2 rounded-full bg-emerald-500"></span> Primary Window
                    </h4>
                    <p className="text-3xl font-black text-white">6 PM - 9 PM</p>
                    <p className="text-xs text-gray-500 font-bold mt-2 uppercase">Highest overall engagement probability</p>
                </div>
                <div className="glass-card border-indigo-500/20 bg-indigo-500/[0.02]">
                    <h4 className="text-indigo-400 font-black uppercase text-sm mb-4 flex items-center gap-2 tracking-tighter">
                        <span className="w-2 h-2 rounded-full bg-indigo-500"></span> Secondary Window
                    </h4>
                    <p className="text-3xl font-black text-white">9 AM - 11 AM</p>
                    <p className="text-xs text-gray-500 font-bold mt-2 uppercase">Best for Reels and Story discovery</p>
                </div>
                <div className="glass-card border-rose-500/20 bg-rose-500/[0.02]">
                    <h4 className="text-rose-400 font-black uppercase text-sm mb-4 flex items-center gap-2 tracking-tighter">
                        <span className="w-2 h-2 rounded-full bg-rose-500"></span> Best Day
                    </h4>
                    <p className="text-3xl font-black text-white">WEDNESDAY</p>
                    <p className="text-xs text-gray-500 font-bold mt-2 uppercase">Historical peak in interactions</p>
                </div>
            </div>
        </div>
    );
}
