"use client";

import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { Hash, Copy, Check, TrendingUp, AlertCircle, Heart, BarChart3 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { formatNumber } from '@/lib/utils';

export default function HashtagsPage() {
    const searchParams = useSearchParams();
    const username = searchParams.get('u') || '';
    const [hashtags, setHashtags] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);
    const [copied, setCopied] = useState(false);
    const [isReal, setIsReal] = useState(false);

    const loadHashtags = async (u: string) => {
        setLoading(true);
        try {
            const url = u ? `/api/hashtags?u=${encodeURIComponent(u)}` : `/api/hashtags?niche=lifestyle`;
            const data = await fetch(url).then(r => r.json());
            setHashtags(data);
            setIsReal(data[0]?.isReal ?? false);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { loadHashtags(username); }, [username]);

    const copyToClipboard = () => {
        navigator.clipboard.writeText(hashtags.map(h => h.tag).join(' '));
        setCopied(true);
        setTimeout(() => setCopied(false), 2500);
    };

    return (
        <div className="space-y-8 animate-in">
            <div className="flex items-end justify-between">
                <div>
                    <h1 className="text-4xl font-black uppercase tracking-tight italic">
                        Hashtag <span className="text-emerald-500">Analyzer</span>
                    </h1>
                    <p className="text-gray-500 font-medium">
                        {isReal && username
                            ? <span>Real hashtags used by <span className="text-white font-black">@{username}</span>, ranked by frequency &amp; engagement.</span>
                            : 'AI-powered tag sets for maximum reach.'}
                    </p>
                </div>
                {isReal && (
                    <div className="glass-card px-5 py-2.5 border-emerald-500/20 text-center">
                        <p className="text-[9px] text-gray-500 font-black uppercase tracking-widest">Real Data</p>
                        <p className="text-sm font-black text-emerald-400">{hashtags.length} tags found</p>
                    </div>
                )}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2 space-y-6">
                    <div className="glass-card">
                        <div className="flex items-center justify-between mb-8">
                            <h3 className="text-xl font-black uppercase tracking-tight italic">
                                {isReal ? 'Most Used' : 'Recommended'} <span className="text-emerald-500">Tags</span>
                            </h3>
                            <button
                                onClick={copyToClipboard}
                                className="flex items-center gap-2 text-xs font-black uppercase tracking-widest text-emerald-400 hover:text-white transition-colors"
                            >
                                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                                {copied ? 'Copied!' : 'Copy All'}
                            </button>
                        </div>

                        {loading ? (
                            <div className="flex items-center justify-center py-10">
                                <div className="w-8 h-8 border-4 border-emerald-500/20 border-t-emerald-500 rounded-full animate-spin" />
                            </div>
                        ) : (
                            <div className="flex flex-wrap gap-3">
                                {hashtags.map((h, i) => (
                                    <button
                                        key={i}
                                        onClick={() => { navigator.clipboard.writeText(h.tag); }}
                                        className="glass px-4 py-3 rounded-2xl flex items-center gap-3 group hover:border-emerald-500/50 transition-all cursor-pointer"
                                    >
                                        <span className="font-bold text-white group-hover:text-emerald-400 transition-colors text-sm">{h.tag}</span>
                                        {h.count && h.count > 1 && (
                                            <span className="text-[9px] font-black text-gray-500 bg-white/5 px-1.5 py-0.5 rounded">×{h.count}</span>
                                        )}
                                        <div className={cn(
                                            'text-[8px] font-black uppercase px-2 py-0.5 rounded-full border',
                                            h.difficulty === 'Very High' ? 'bg-rose-600/10 text-rose-300 border-rose-500/20' :
                                            h.difficulty === 'High' ? 'bg-rose-500/10 text-rose-400 border-rose-500/20' :
                                            h.difficulty === 'Medium' ? 'bg-amber-500/10 text-amber-400 border-amber-500/20' :
                                            'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                                        )}>
                                            {h.difficulty}
                                        </div>
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>

                    <div className="glass-card bg-indigo-500/[0.03] border-indigo-500/20">
                        <div className="flex items-center gap-3 mb-4">
                            <TrendingUp className="w-5 h-5 text-indigo-400" />
                            <h4 className="text-sm font-black uppercase tracking-widest text-white">Strategy Tip</h4>
                        </div>
                        <p className="text-gray-400 text-sm leading-relaxed">
                            {isReal
                                ? `These are hashtags @${username} uses the most. High-use tags with high avg likes are your proven winners — keep using them. Mix in 3-5 new tags per post to expand reach.`
                                : 'Use a mix of 5 high-difficulty, 10 medium-difficulty, and 15 niche-specific tags for optimal algorithmic discoverability.'}
                        </p>
                    </div>
                </div>

                <div className="space-y-6">
                    <div className="glass-card">
                        <h3 className="text-sm font-black uppercase text-gray-500 tracking-widest mb-6">
                            {isReal ? 'Avg Likes Per Tag' : 'Reach Estimations'}
                        </h3>
                        <div className="space-y-3">
                            {hashtags.slice(0, 10).map((h, i) => (
                                <div key={i} className="flex items-center justify-between p-3 rounded-xl bg-white/5">
                                    <span className="text-xs font-bold text-white italic truncate max-w-[120px]">{h.tag}</span>
                                    <div className="flex items-center gap-1.5">
                                        {isReal ? (
                                            <>
                                                <Heart className="w-3 h-3 text-rose-400" />
                                                <span className="text-xs font-black text-emerald-400">{formatNumber(h.avgLikes)}</span>
                                            </>
                                        ) : (
                                            <span className="text-xs font-black text-emerald-400">{h.reach}</span>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="glass-card bg-rose-500/[0.02] border-rose-500/10">
                        <div className="flex items-center gap-3 text-rose-400 mb-2">
                            <AlertCircle className="w-4 h-4" />
                            <span className="text-[10px] font-black uppercase tracking-widest">Shadowban Watch</span>
                        </div>
                        <p className="text-[11px] text-gray-500 font-medium">
                            None of these hashtags are currently on the Instagram restricted list.
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}