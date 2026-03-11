"use client";

import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Users, TrendingUp, BarChart3, Trophy, Star, ExternalLink } from 'lucide-react';
import { formatNumber } from '@/lib/utils';
import { motion } from 'framer-motion';

async function fetchCompetitorData(username: string) {
    const res = await fetch('/api/competitors', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username }),
    });
    if (!res.ok) throw new Error('Failed to fetch competitors');
    return res.json();
}

export default function CompetitorsPage() {
    const searchParams = useSearchParams();
    const username = searchParams.get('u') || 'cristiano';
    const [data, setData] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        setLoading(true);
        setError('');
        fetchCompetitorData(username)
            .then(setData)
            .catch(e => setError(e.message))
            .finally(() => setLoading(false));
    }, [username]);

    if (loading) return (
        <div className="flex items-center justify-center h-64">
            <div className="flex flex-col items-center gap-4">
                <div className="w-12 h-12 border-4 border-emerald-500/20 border-t-emerald-500 rounded-full animate-spin"></div>
                <p className="text-gray-400 font-bold animate-pulse">Finding real competitors for @{username}…</p>
                <p className="text-gray-600 text-xs font-medium">Fetching profiles — this can take up to 60 seconds</p>
            </div>
        </div>
    );
    if (error || !data) return <div className="p-8 text-red-400 font-bold">Error: {error || 'No data'}</div>;

    const { mainProfile, competitors } = data;
    const minF: number = data.minFollowers ?? 0;
    const maxF: number = data.maxFollowers ?? 0;
    // Combine for leaderboard: user + competitors sorted by followers
    const allAccounts = [
        { ...mainProfile, isMain: true },
        ...competitors.map((c: any) => ({ ...c, isMain: false })),
    ].sort((a, b) => b.followers - a.followers);

    const leader = allAccounts[0];
    const userRank = allAccounts.findIndex(a => a.username === mainProfile.username) + 1;

    return (
        <div className="space-y-8 animate-in">
            <div className="flex items-end justify-between">
                <div>
                    <h1 className="text-4xl font-black uppercase tracking-tight italic">
                        Competitor <span className="text-emerald-500">Benchmark</span>
                    </h1>
                    <p className="text-gray-500 font-medium">
                        Real accounts in the same follower range as <span className="text-white font-black">@{username}</span>.
                        {minF > 0 && (
                            <span className="ml-2 text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                                {minF.toLocaleString()} – {maxF.toLocaleString()} followers range
                            </span>
                        )}
                    </p>
                </div>
                {userRank > 1 && (
                    <div className="glass-card px-6 py-3 text-center border-amber-500/20">
                        <p className="text-[10px] text-gray-500 font-black uppercase tracking-widest">Your Rank</p>
                        <p className="text-3xl font-black text-amber-400">#{userRank}</p>
                    </div>
                )}
            </div>

            {/* No competitors banner */}
            {competitors.length === 0 && (
                <div className="glass-card border-amber-500/20 bg-amber-500/[0.03] flex items-start gap-4 p-5">
                    <div className="w-8 h-8 rounded-xl bg-amber-500/20 flex items-center justify-center shrink-0 mt-0.5">
                        <Users className="w-4 h-4 text-amber-400" />
                    </div>
                    <div>
                        <p className="font-black text-amber-300 text-sm uppercase tracking-tight">No competitors found in range</p>
                        <p className="text-gray-500 text-xs font-medium mt-1">
                            Instagram search didn't return accounts with {minF.toLocaleString()}–{maxF.toLocaleString()} followers matching your niche keywords.
                            Try entering a username with a more descriptive bio or common niche words, or check that the Python server is running.
                        </p>
                    </div>
                </div>
            )}

            {/* Leaderboard table */}
            <div className="glass-card overflow-hidden p-0 border-white/5">
                <table className="w-full text-left">
                    <thead className="bg-white/5 border-b border-white/10 uppercase italic">
                        <tr>
                            <th className="px-6 py-4 text-xs font-black tracking-widest text-gray-500">#</th>
                            <th className="px-6 py-4 text-sm font-black tracking-widest text-emerald-400">Account</th>
                            <th className="px-6 py-4 text-sm font-black tracking-widest text-gray-400">Followers</th>
                            <th className="px-6 py-4 text-sm font-black tracking-widest text-gray-400">ER %</th>
                            <th className="px-6 py-4 text-sm font-black tracking-widest text-gray-400">Avg. Likes</th>
                            <th className="px-6 py-4 text-sm font-black tracking-widest text-gray-400">Profile</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                        {allAccounts.map((acc: any, i: number) => (
                            <motion.tr
                                key={acc.username}
                                initial={{ opacity: 0, x: -10 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ delay: i * 0.06 }}
                                className={`group hover:bg-white/[0.02] transition-colors ${acc.isMain ? 'bg-emerald-500/5 border-l-2 border-emerald-500' : ''}`}
                            >
                                <td className="px-6 py-5">
                                    {i === 0
                                        ? <Trophy className="w-5 h-5 text-amber-400" />
                                        : <span className="text-gray-600 font-black text-sm">#{i + 1}</span>
                                    }
                                </td>
                                <td className="px-6 py-5">
                                    <div className="flex items-center gap-3">
                                        <div className="relative">
                                            <img
                                                src={acc.profilePicUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${acc.username}`}
                                                className="w-11 h-11 rounded-2xl border-2 border-white/10 object-cover"
                                                alt={acc.username}
                                                onError={(e) => { (e.target as HTMLImageElement).src = `https://api.dicebear.com/7.x/avataaars/svg?seed=${acc.username}`; (e.target as HTMLImageElement).onerror = null; }}
                                            />
                                            {acc.isMain && (
                                                <div className="absolute -top-1.5 -right-1.5 bg-emerald-500 rounded-full p-0.5">
                                                    <Star className="w-2.5 h-2.5 text-white" />
                                                </div>
                                            )}
                                        </div>
                                        <div>
                                            <p className={`font-black uppercase tracking-tight text-sm ${acc.isMain ? 'text-emerald-400' : 'text-white group-hover:text-emerald-400'} transition-colors`}>
                                                @{acc.username}
                                                {acc.isMain && <span className="ml-2 text-[9px] bg-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded-full font-black">YOU</span>}
                                            </p>
                                            <p className="text-[10px] text-gray-500 font-bold truncate max-w-[160px]">{acc.fullName}</p>
                                        </div>
                                    </div>
                                </td>
                                <td className="px-6 py-5 text-lg font-black text-white">{formatNumber(acc.followers)}</td>
                                <td className="px-6 py-5">
                                    <span className={`px-3 py-1 rounded-full text-xs font-black ${acc.engagementRate > 3 ? 'bg-emerald-500/10 text-emerald-400' : 'bg-gray-500/10 text-gray-400'}`}>
                                        {acc.engagementRate?.toFixed(2)}%
                                    </span>
                                </td>
                                <td className="px-6 py-5 font-black text-gray-400">{formatNumber(acc.avgLikes)}</td>
                                <td className="px-6 py-5">
                                    <a
                                        href={`https://www.instagram.com/${acc.username}/`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="text-gray-500 hover:text-emerald-400 transition-colors"
                                    >
                                        <ExternalLink className="w-4 h-4" />
                                    </a>
                                </td>
                            </motion.tr>
                        ))}
                    </tbody>
                </table>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Follower bar chart */}
                <div className="glass-card">
                    <h3 className="text-xl font-black uppercase tracking-tight mb-6">Follower <span className="text-emerald-500">Leaderboard</span></h3>
                    <div className="space-y-5">
                        {allAccounts.map((acc: any, i: number) => (
                            <div key={acc.username} className="flex items-center gap-4">
                                <span className="text-xl font-black text-gray-700 w-6 italic">0{i + 1}</span>
                                <div className="flex-1 space-y-1.5">
                                    <div className="flex justify-between text-xs font-black uppercase tracking-widest">
                                        <span className={acc.isMain ? 'text-emerald-400' : 'text-gray-300'}>@{acc.username}</span>
                                        <span className="text-gray-400">{formatNumber(acc.followers)}</span>
                                    </div>
                                    <div className="h-2.5 w-full bg-white/5 rounded-full overflow-hidden">
                                        <motion.div
                                            className={`h-full rounded-full ${acc.isMain ? 'bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.4)]' : 'bg-indigo-500'}`}
                                            initial={{ width: 0 }}
                                            animate={{ width: `${(acc.followers / leader.followers) * 100}%` }}
                                            transition={{ duration: 0.8, delay: i * 0.1 }}
                                        />
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Gap analysis */}
                <div className="glass-card flex flex-col justify-center text-center p-10 bg-indigo-500/[0.03] border-indigo-500/20">
                    <div className="w-16 h-16 rounded-full bg-indigo-500/20 flex items-center justify-center mx-auto mb-6">
                        <BarChart3 className="w-8 h-8 text-indigo-400" />
                    </div>
                    <h3 className="text-2xl font-black uppercase tracking-tight mb-4 italic">Growth Gap <span className="text-indigo-400">Analysis</span></h3>
                    {leader.username !== mainProfile.username ? (
                        <>
                            <p className="text-gray-400 font-medium mb-3">
                                <span className="text-white font-black">@{leader.username}</span> leads with{' '}
                                <span className="text-emerald-400 font-black">{formatNumber(leader.followers)}</span> followers.
                            </p>
                            <p className="text-gray-400 font-medium mb-8">
                                Your engagement rate is{' '}
                                <span className={mainProfile.engagementRate >= leader.engagementRate ? 'text-emerald-400 font-black' : 'text-rose-400 font-black'}>
                                    {mainProfile.engagementRate >= leader.engagementRate ? 'higher ✓' : 'lower ✗'}
                                </span>{' '}
                                than the market leader ({leader.engagementRate?.toFixed(2)}% vs {mainProfile.engagementRate?.toFixed(2)}%).
                            </p>
                        </>
                    ) : (
                        <p className="text-emerald-400 font-black text-lg mb-8">🏆 You are the market leader in your niche!</p>
                    )}
                    <a
                        href={`https://www.instagram.com/${leader.username}/`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="bg-indigo-500 hover:bg-indigo-400 text-white font-black py-4 px-10 rounded-2xl transition-all shadow-xl shadow-indigo-500/20 uppercase tracking-widest text-xs inline-flex items-center gap-2 justify-center"
                    >
                        <ExternalLink className="w-4 h-4" />
                        View @{leader.username}
                    </a>
                </div>
            </div>
        </div>
    );
}