"use client";

import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { AreaChart, TrendingUp, Users, Eye, Target } from 'lucide-react';
import MetricsChart from '@/components/MetricsChart';
import { postAnalyze } from '@/lib/api';
import StatCard from '@/components/StatCard';
import { forecastGrowth } from '@/server/lib/analytics';

export default function MetricsPage() {
    const searchParams = useSearchParams();
    const username = searchParams.get('u') || 'cristiano';
    const [data, setData] = useState<any>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function loadData() {
            try {
                const result = await postAnalyze(username);
                const { profile } = result;
                const forecastVals = forecastGrowth(profile.followers, 30, profile.growthRate);
                const historicalData = forecastVals.map((val: number, i: number) => ({
                    name: `Day ${i}`,
                    followers: val,
                    engagement: +(profile.engagementRate * (0.9 + Math.random() * 0.2)).toFixed(2),
                    reach: val * 5
                }));
                setData({ profile, historicalData });
            } catch (err) {
                console.error(err);
            } finally {
                setLoading(false);
            }
        }
        loadData();
    }, [username]);

    if (loading) return <div className="text-gray-400 font-bold p-8">Loading metrics...</div>;
    if (!data) return <div>Error loading metrics.</div>;

    return (
        <div className="space-y-8 animate-in">
            <div>
                <h1 className="text-4xl font-black uppercase tracking-tight italic">
                    Audience <span className="text-emerald-500">Analytics</span>
                </h1>
                <p className="text-gray-500 font-medium">Deep dive into @{username}'s performance metrics.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <StatCard label="Follower Base" value={data.profile.followers.toLocaleString()} icon={Users} color="emerald" />
                <StatCard label="Total Reach" value={(data.profile.followers * 12).toLocaleString()} icon={Eye} color="indigo" />
                <StatCard label="Conversion" value="3.2%" icon={Target} color="rose" />
                <StatCard label="Engagement" value={data.profile.engagementRate.toFixed(2) + "%"} icon={TrendingUp} color="amber" />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="glass-card">
                    <h3 className="text-lg font-black uppercase mb-6 tracking-tight">Follower <span className="text-emerald-500">Growth</span></h3>
                    <MetricsChart data={data.historicalData} dataKey="followers" color="#10B981" />
                </div>
                <div className="glass-card">
                    <h3 className="text-lg font-black uppercase mb-6 tracking-tight">Reach <span className="text-indigo-500">Expansion</span></h3>
                    <MetricsChart data={data.historicalData} dataKey="reach" color="#6366F1" />
                </div>
                <div className="glass-card">
                    <h3 className="text-lg font-black uppercase mb-6 tracking-tight">Avg. <span className="text-rose-500">Engagement</span> Rate</h3>
                    <MetricsChart data={data.historicalData} dataKey="engagement" type="bar" color="#F43F5E" />
                </div>
                <div className="glass-card">
                    <h3 className="text-lg font-black uppercase mb-6 tracking-tight">Demographic <span className="text-amber-500">Distribution</span></h3>
                    <div className="space-y-4">
                        {data.profile.demographics.labels.map((label: string, i: number) => (
                            <div key={label} className="space-y-1">
                                <div className="flex justify-between text-xs font-bold uppercase tracking-wider">
                                    <span className="text-gray-400">{label}</span>
                                    <span className="text-white">{data.profile.demographics.values[i].toFixed(1)}%</span>
                                </div>
                                <div className="h-2 w-full bg-white/5 rounded-full overflow-hidden">
                                    <div
                                        className="h-full bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.5)] transition-all duration-1000"
                                        style={{ width: `${data.profile.demographics.values[i]}%` }}
                                    ></div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}
