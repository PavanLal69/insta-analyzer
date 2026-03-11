"use client";

import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
    Users,
    UserPlus,
    BarChart3,
    TrendingUp,
    ArrowUpRight,
    ShieldCheck,
    AlertCircle,
    Link2
} from 'lucide-react';
import StatCard from '@/components/StatCard';
import ScoreRing from '@/components/ScoreRing';
import PostCard from '@/components/PostCard';
import { postAnalyze } from '@/lib/api';
import { formatNumber } from '@/lib/utils';
import { motion } from 'framer-motion';

export default function DashboardOverview() {
    const searchParams = useSearchParams();
    const username = searchParams.get('u') || 'cristiano';
    const [data, setData] = useState<any>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function loadData() {
            setLoading(true);
            try {
                const result = await postAnalyze(username);
                setData(result);
            } catch (error) {
                console.error("Error loading analysis:", error);
            } finally {
                setLoading(false);
            }
        }
        loadData();
    }, [username]);

    if (loading) {
        return (
            <div className="flex items-center justify-center h-full">
                <div className="flex flex-col items-center gap-4">
                    <div className="w-12 h-12 border-4 border-emerald-500/20 border-t-emerald-500 rounded-full animate-spin"></div>
                    <p className="text-gray-400 font-bold animate-pulse">Analyzing @{username}...</p>
                </div>
            </div>
        );
    }

    if (!data) return <div>Error loading analysis. Please try again.</div>;

    const { profile, posts, score, audit } = data;

    return (
        <div className="space-y-8 animate-in">
            {/* Partial data banner — real profile but no posts (search-only) */}
            {data.isReal && data.isPartial && (
                <div className="flex items-start gap-4 px-5 py-4 rounded-2xl bg-indigo-500/10 border border-indigo-500/30">
                    <div className="w-2 h-2 rounded-full bg-indigo-400 mt-1.5 shrink-0" />
                    <div className="flex-1">
                        <p className="text-sm text-indigo-200 font-bold">Real profile loaded — posts need Instagram connection</p>
                        <p className="text-xs text-indigo-300/70 mt-0.5">
                            Profile picture, name and follower count are real. To see real posts, engagement and full analytics, connect your Instagram session in Settings.
                        </p>
                    </div>
                    <a
                        href={`/dashboard/settings?u=${username}`}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-300 font-black text-xs transition-all shrink-0"
                    >
                        <Link2 className="w-3 h-3" /> Connect →
                    </a>
                </div>
            )}

            {/* Full demo mode — show big CTA card */}
            {!data.isReal && (
                <div className="relative overflow-hidden flex flex-col md:flex-row items-start md:items-center gap-6 px-6 py-5 rounded-2xl bg-gradient-to-r from-amber-500/10 to-orange-500/5 border border-amber-500/30">
                    <div className="w-10 h-10 rounded-2xl bg-amber-500/20 flex items-center justify-center shrink-0">
                        <AlertCircle className="w-5 h-5 text-amber-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                        <p className="text-amber-200 font-black text-sm uppercase tracking-wide">Demo Mode — Not Real Data</p>
                        <p className="text-amber-300/70 text-xs mt-1 leading-relaxed">
                            Everything you see is sample/fake data. Connect your Instagram session to get the <span className="text-amber-200 font-bold">real profile picture, real posts, real engagement</span> and full analytics.
                        </p>
                    </div>
                    <a
                        href={`/dashboard/settings?u=${username}`}
                        className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-black text-sm transition-all shadow-lg shadow-amber-500/20 shrink-0 whitespace-nowrap"
                    >
                        <Link2 className="w-4 h-4" /> Connect Instagram
                    </a>
                </div>
            )}
            <div className="flex items-end justify-between">
                <div>
                    <h1 className="text-4xl font-black tracking-tight text-white uppercase italic">
                        Dashboard <span className="text-emerald-500">Overview</span>
                    </h1>
                    <p className="text-gray-400 font-medium mt-1">Real-time growth analytics for @{username}</p>
                </div>
                <div className="flex items-center gap-3 glass px-6 py-3 rounded-2xl border-white/10">
                    <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
                    <span className="text-xs font-bold text-gray-400 uppercase tracking-widest">Live Updates Enabled</span>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Profile Summary Card */}
                <div className="lg:col-span-2 glass-card p-10 flex flex-col md:flex-row items-center gap-12 bg-gradient-to-br from-white/[0.03] to-emerald-500/[0.05]">
                    <ScoreRing score={score} />
                    <div className="flex-1 space-y-6">
                        <div className="flex items-center gap-6">
                            <img
                                src={profile.profilePicUrl}
                                className="w-20 h-20 rounded-3xl border-4 border-emerald-500/20 object-cover bg-gray-800"
                                alt="Avatar"
                                onError={(e) => { (e.target as HTMLImageElement).src = `https://api.dicebear.com/7.x/avataaars/svg?seed=${profile.username}`; }}
                            />
                            <div>
                                <h2 className="text-2xl font-black text-white">{profile.fullName}</h2>
                                <p className="text-emerald-400 font-bold">@{profile.username}</p>
                                {data.isReal && <span className="text-[10px] font-black text-emerald-500/60 uppercase tracking-widest">● Live Data</span>}
                            </div>
                        </div>
                        <div className="grid grid-cols-3 gap-4 border-t border-white/5 pt-6">
                            <div>
                                <p className="text-[10px] text-gray-500 font-black uppercase">Followers</p>
                                <p className="text-xl font-black text-white">{formatNumber(profile.followers)}</p>
                            </div>
                            <div>
                                <p className="text-[10px] text-gray-500 font-black uppercase">Engagement</p>
                                <p className="text-xl font-black text-emerald-400 text-shadow-sm shadow-emerald-500/50">{profile.engagementRate.toFixed(2)}%</p>
                            </div>
                            <div>
                                <p className="text-[10px] text-gray-500 font-black uppercase">Growth</p>
                                <p className="text-xl font-black text-indigo-400">+{profile.growthRate.toFixed(1)}%</p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Audit Highlights */}
                <div className="glass-card flex flex-col justify-between">
                    <div className="flex items-center justify-between mb-6">
                        <h3 className="text-lg font-black uppercase tracking-tight">AI Audit <span className="text-gray-500">Highlights</span></h3>
                        <ShieldCheck className="w-5 h-5 text-emerald-400" />
                    </div>
                    <div className="space-y-4">
                        <div className="flex items-start gap-3 p-3 rounded-xl bg-white/5 border border-white/5">
                            <div className="w-2 h-2 rounded-full bg-emerald-500 mt-2 shrink-0"></div>
                            <div>
                                <p className="text-xs font-bold text-white mb-1">Consistency Spike</p>
                                <p className="text-[11px] text-gray-500 leading-tight">Your posting frequency has increased by 15% this week. Keep it up!</p>
                            </div>
                        </div>
                        <div className="flex items-start gap-3 p-3 rounded-xl bg-white/5 border border-white/5">
                            <div className="w-2 h-2 rounded-full bg-indigo-500 mt-2 shrink-0"></div>
                            <div>
                                <p className="text-xs font-bold text-white mb-1">Bio Optimization</p>
                                <p className="text-[11px] text-gray-500 leading-tight">{audit.bio.recommendation}</p>
                            </div>
                        </div>
                        <div className="flex items-start gap-3 p-3 rounded-xl bg-white/5 border border-white/5">
                            <div className="w-2 h-2 rounded-full bg-rose-500 mt-2 shrink-0"></div>
                            <div>
                                <p className="text-xs font-bold text-white mb-1">Visual Consistency</p>
                                <p className="text-[11px] text-gray-500 leading-tight">{audit.feedAesthetic.recommendation}</p>
                            </div>
                        </div>
                    </div>
                    <button className="w-full py-3 mt-6 rounded-xl bg-emerald-500/10 text-emerald-400 font-black text-xs uppercase tracking-widest hover:bg-emerald-500/20 transition-all">View Full Audit</button>
                </div>
            </div>

            {/* Main Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <StatCard label="Followers" value={formatNumber(profile.followers)} change={data.score % 10} icon={Users} color="emerald" />
                <StatCard label="Reach" value={formatNumber(profile.followers * 12)} change={-(data.score % 5)} icon={TrendingUp} color="indigo" />
                <StatCard label="Avg. Likes" value={formatNumber(profile.avgLikes)} change={data.score % 8} icon={BarChart3} color="rose" />
                <StatCard label="Engagement" value={`${profile.engagementRate.toFixed(2)}%`} change={2.4} icon={ArrowUpRight} color="amber" />
            </div>

            {/* Top Performing Posts */}
            <div className="space-y-6">
                <div className="flex items-center justify-between">
                    <h3 className="text-2xl font-black uppercase tracking-tight">Recent <span className="text-emerald-500">Performers</span></h3>
                    <button className="text-xs font-black uppercase tracking-widest text-emerald-400 hover:text-white transition-colors">View All Posts</button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-6">
                    {posts.slice(0, 5).map((post: any) => (
                        <PostCard key={post.id} post={post} />
                    ))}
                </div>
            </div>
        </div>
    );
}
