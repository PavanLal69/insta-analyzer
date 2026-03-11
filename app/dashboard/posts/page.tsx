"use client";

import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Instagram, Eye, Heart, MessageCircle, TrendingUp, ExternalLink } from 'lucide-react';
import { postAnalyze } from '@/lib/api';
import { formatNumber } from '@/lib/utils';
import { motion } from 'framer-motion';

export default function PostsPage() {
    const searchParams = useSearchParams();
    const username = searchParams.get('u') || 'cristiano';
    const [data, setData] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState<'all' | 'image' | 'reel' | 'carousel'>('all');

    useEffect(() => {
        async function loadData() {
            try {
                const result = await postAnalyze(username);
                setData(result);
            } catch (err) {
                console.error(err);
            } finally {
                setLoading(false);
            }
        }
        loadData();
    }, [username]);

    if (loading) return (
        <div className="flex items-center justify-center h-64">
            <div className="flex flex-col items-center gap-4">
                <div className="w-12 h-12 border-4 border-emerald-500/20 border-t-emerald-500 rounded-full animate-spin"></div>
                <p className="text-gray-400 font-bold animate-pulse">Loading posts for @{username}...</p>
            </div>
        </div>
    );
    if (!data) return <div className="p-8 text-red-400">Error loading posts.</div>;

    const filtered = filter === 'all' ? data.posts : data.posts.filter((p: any) => p.type === filter);

    return (
        <div className="space-y-8 animate-in">
            <div className="flex items-end justify-between">
                <div>
                    <h1 className="text-4xl font-black uppercase tracking-tight italic">
                        Posts <span className="text-emerald-500">Library</span>
                    </h1>
                    <p className="text-gray-500 font-medium">All media for @{username} with AI scoring.</p>
                </div>
                <div className="flex items-center gap-2">
                    {(['all', 'image', 'reel', 'carousel'] as const).map(f => (
                        <button
                            key={f}
                            onClick={() => setFilter(f)}
                            className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${filter === f ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/20' : 'glass text-gray-400 hover:text-white border border-white/10'}`}
                        >{f}</button>
                    ))}
                </div>
            </div>

            {/* Stats row */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="glass-card text-center">
                    <p className="text-[10px] text-gray-500 font-black uppercase tracking-widest">Total Posts</p>
                    <p className="text-3xl font-black text-white mt-2">{data.profile.posts}</p>
                </div>
                <div className="glass-card text-center">
                    <p className="text-[10px] text-gray-500 font-black uppercase tracking-widest">Avg Likes</p>
                    <p className="text-3xl font-black text-emerald-400 mt-2">{formatNumber(data.profile.avgLikes)}</p>
                </div>
                <div className="glass-card text-center">
                    <p className="text-[10px] text-gray-500 font-black uppercase tracking-widest">Avg Comments</p>
                    <p className="text-3xl font-black text-indigo-400 mt-2">{formatNumber(data.profile.avgComments)}</p>
                </div>
                <div className="glass-card text-center">
                    <p className="text-[10px] text-gray-500 font-black uppercase tracking-widest">Engagement Rate</p>
                    <p className="text-3xl font-black text-amber-400 mt-2">{data.profile.engagementRate.toFixed(2)}%</p>
                </div>
            </div>

            {/* Posts grid */}
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {filtered.map((post: any, i: number) => (
                    <motion.a
                        key={post.id}
                        href={post.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.05 }}
                        className="group relative rounded-2xl overflow-hidden border border-white/10 hover:border-emerald-500/40 transition-all duration-300 hover:-translate-y-1 bg-gray-900"
                    >
                        <div className="aspect-square relative overflow-hidden">
                            <img
                                src={post.thumbnail}
                                alt={`Post ${i + 1}`}
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                onError={(e) => { (e.target as HTMLImageElement).src = `https://picsum.photos/seed/${post.id}/400/400`; (e.target as HTMLImageElement).onerror = null; }}
                            />
                            <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-4">
                                <div className="flex items-center gap-1 text-white font-bold text-sm">
                                    <Heart className="w-4 h-4 text-rose-400" />
                                    {formatNumber(post.likes)}
                                </div>
                                <div className="flex items-center gap-1 text-white font-bold text-sm">
                                    <MessageCircle className="w-4 h-4 text-indigo-400" />
                                    {formatNumber(post.comments)}
                                </div>
                            </div>
                        </div>
                        <div className="p-3">
                            <div className="flex items-center justify-between">
                                <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded border ${
                                    post.type === 'reel' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' :
                                    post.type === 'carousel' ? 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20' :
                                    'bg-amber-500/10 text-amber-400 border-amber-500/20'
                                }`}>{post.type}</span>
                                <div className="flex items-center gap-1">
                                    <TrendingUp className="w-3 h-3 text-emerald-400" />
                                    <span className="text-[10px] font-black text-emerald-400">{post.viralScore.toFixed(1)}</span>
                                </div>
                            </div>
                            <p className="text-[10px] text-gray-500 mt-1">
                                {new Date(post.timestamp).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                            </p>
                        </div>
                    </motion.a>
                ))}
            </div>
        </div>
    );
}
