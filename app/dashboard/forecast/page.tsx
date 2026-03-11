"use client";

import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { TrendingUp, TrendingDown, Target, Zap, Clock, Sparkles } from 'lucide-react';
import MetricsChart from '@/components/MetricsChart';
import { postAnalyze } from '@/lib/api';
import { formatNumber } from '@/lib/utils';
import { forecastGrowth } from '@/server/lib/analytics';

export default function ForecastPage() {
    const searchParams = useSearchParams();
    const username = searchParams.get('u') || 'cristiano';
    const [data, setData] = useState<any>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function loadData() {
            try {
                const result = await postAnalyze(username);
                const { profile } = result;
                const followerForecast = forecastGrowth(profile.followers, 30, profile.growthRate);
                const chartData = followerForecast.map((val: number, i: number) => ({
                    name: `Day ${i}`,
                    followers: val
                }));
                setData({ chartData, profile });
            } catch (err) {
                console.error(err);
            } finally {
                setLoading(false);
            }
        }
        loadData();
    }, [username]);

    if (loading) return <div className="p-8 text-gray-400 font-bold">Predicting future trends...</div>;

    const currentFollowers = data.profile.followers;
    const projectedFollowers = data.chartData[data.chartData.length - 1].followers;
    const lift = projectedFollowers - currentFollowers;

    return (
        <div className="space-y-8 animate-in">
            <div className="flex items-end justify-between">
                <div>
                    <h1 className="text-4xl font-black uppercase tracking-tight italic">
                        Growth <span className="text-emerald-500">Forecasting</span>
                    </h1>
                    <p className="text-gray-500 font-medium">Predicting @{username}'s trajectory over the next 30 days.</p>
                </div>
                <div className="glass px-6 py-3 rounded-2xl border-white/10 flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-emerald-400" />
                    <span className="text-[10px] font-black uppercase tracking-widest text-white">AI Confidence: 94%</span>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2 glass-card">
                    <div className="flex items-center justify-between mb-8">
                        <h3 className="text-xl font-black uppercase tracking-tight italic">Follower <span className="text-emerald-500">Projection</span> (30 Days)</h3>
                        <div className="flex items-center gap-2">
                            <span className="text-emerald-400 font-black">+{formatNumber(lift)}</span>
                            <span className="text-[10px] text-gray-500 font-bold uppercase tracking-widest">Est. Gain</span>
                        </div>
                    </div>
                    <MetricsChart data={data.chartData} dataKey="followers" color="#10B981" />
                </div>

                <div className="space-y-6">
                    <div className="glass-card bg-emerald-500/[0.03] border-emerald-500/20">
                        <h4 className="text-sm font-black uppercase text-gray-500 tracking-widest mb-4">Milestone: 100k</h4>
                        <p className="text-3xl font-black text-white">ETA: 18 Days</p>
                        <div className="mt-4 h-2 w-full bg-white/5 rounded-full overflow-hidden">
                            <div className="h-full bg-emerald-500 w-3/4 shadow-[0_0_10px_rgba(16,185,129,0.5)]"></div>
                        </div>
                        <p className="text-[11px] text-gray-500 font-bold mt-2 uppercase tracking-tight text-center">75% of the way there</p>
                    </div>

                    <div className="glass-card">
                        <h3 className="text-sm font-black uppercase text-gray-500 tracking-widest mb-6">Trend Signals</h3>
                        <div className="space-y-6">
                            <div className="flex items-center gap-4">
                                <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center">
                                    <TrendingUp className="w-5 h-5 text-emerald-400" />
                                </div>
                                <div>
                                    <p className="text-xs font-bold text-white uppercase">Engagement Spike</p>
                                    <p className="text-[10px] text-gray-500 font-medium">ER likely to hit 4.5% due to current Reel momentum.</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-4">
                                <div className="w-10 h-10 rounded-xl bg-rose-500/10 flex items-center justify-center">
                                    <TrendingDown className="w-5 h-5 text-rose-400" />
                                </div>
                                <div>
                                    <p className="text-xs font-bold text-white uppercase">Saturated Niche</p>
                                    <p className="text-[10px] text-gray-500 font-medium">Follower acquisition cost may rise by 5%.</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="glass-card text-center py-10">
                    <Clock className="w-8 h-8 text-indigo-400 mx-auto mb-4" />
                    <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest">Active Time Drift</p>
                    <p className="text-xl font-black text-white mt-1">+12.4m</p>
                    <p className="text-[10px] text-indigo-400 font-bold mt-1">FOLLOWERS STAYING ACTIVE LONGER</p>
                </div>
                <div className="glass-card text-center py-10">
                    <Zap className="w-8 h-8 text-amber-400 mx-auto mb-4" />
                    <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest">Viral Probability</p>
                    <p className="text-xl font-black text-white mt-1">68.2%</p>
                    <p className="text-[10px] text-amber-400 font-bold mt-1">NEXT REEL HAS HIGH VIRAL POTENTIAL</p>
                </div>
                <div className="glass-card text-center py-10">
                    <Target className="w-8 h-8 text-emerald-400 mx-auto mb-4" />
                    <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest">Conversion Rate</p>
                    <p className="text-xl font-black text-white mt-1">3.8%</p>
                    <p className="text-[10px] text-emerald-400 font-bold mt-1">LINK CLICKS TRENDING UPWARDS</p>
                </div>
            </div>
        </div>
    );
}
