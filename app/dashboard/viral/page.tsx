"use client";

import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Zap, TrendingUp, Film, Image, LayoutTemplate } from 'lucide-react';

const TYPE_ICON: Record<string, React.ReactNode> = {
    reel:     <Film className="w-4 h-4" />,
    carousel: <LayoutTemplate className="w-4 h-4" />,
    image:    <Image className="w-4 h-4" />,
};

const TYPE_COLOR: Record<string, string> = {
    reel:     'bg-amber-500/10 text-amber-400 border-amber-500/20',
    carousel: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20',
    image:    'bg-cyan-500/10   text-cyan-400   border-cyan-500/20',
};

export default function ViralPage() {
    const searchParams = useSearchParams();
    const username = searchParams.get('u') || 'cristiano';
    const [ideas, setIdeas]     = useState<any[]>([]);
    const [niche, setNiche]     = useState('');
    const [loading, setLoading] = useState(true);
    const [error, setError]     = useState('');

    useEffect(() => {
        setLoading(true);
        setError('');
        fetch('/api/ai-insights', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username }),
        })
            .then(r => r.json())
            .then(d => {
                if (d.error) throw new Error(d.error);
                setIdeas(d.viralIdeas ?? []);
                setNiche(d.niche ?? '');
            })
            .catch(e => setError(e.message))
            .finally(() => setLoading(false));
    }, [username]);

    if (loading) return (
        <div className="flex items-center justify-center h-64">
            <div className="flex flex-col items-center gap-4">
                <div className="w-12 h-12 border-4 border-amber-500/20 border-t-amber-500 rounded-full animate-spin" />
                <p className="text-gray-400 font-bold animate-pulse">AI is crafting viral ideas for @{username}…</p>
                <p className="text-gray-600 text-xs font-medium">Analysing your content style and niche — may take up to 30 s</p>
            </div>
        </div>
    );

    if (error) return (
        <div className="p-8 space-y-2">
            <p className="text-red-400 font-bold">Error: {error}</p>
            <p className="text-gray-500 text-sm">Make sure the Python server is running and OPENAI_API_KEY is set.</p>
        </div>
    );

    return (
        <div className="space-y-8 animate-in">
            <div className="flex items-end justify-between flex-wrap gap-4">
                <div>
                    <h1 className="text-4xl font-black uppercase tracking-tight italic">
                        Viral Content <span className="text-emerald-500">Detector</span>
                    </h1>
                    <p className="text-gray-500 font-medium">
                        AI-generated viral ideas specifically for <span className="text-white font-black">@{username}</span>'s {niche} audience.
                    </p>
                </div>
                <div className="glass px-6 py-3 rounded-2xl border-white/10 flex items-center gap-2">
                    <Zap className="w-5 h-5 text-amber-500 fill-amber-500" />
                    <span className="text-xs font-black uppercase tracking-widest text-white">{ideas.length} Viral Ideas Generated</span>
                </div>
            </div>

            <div className="space-y-6">
                {ideas.map((idea, i) => {
                    const typeKey = idea.type ?? 'reel';
                    const colorClass = TYPE_COLOR[typeKey] ?? TYPE_COLOR.reel;
                    return (
                        <div key={i} className="glass-card hover:border-amber-500/20 transition-all duration-300">
                            {/* Header */}
                            <div className="flex items-start justify-between gap-4 mb-5">
                                <div className="flex items-start gap-4">
                                    <div className="w-10 h-10 rounded-xl bg-amber-500/20 flex items-center justify-center shrink-0 text-amber-400">
                                        {TYPE_ICON[typeKey] ?? TYPE_ICON.reel}
                                    </div>
                                    <div>
                                        <div className="flex items-center gap-2 mb-1">
                                            <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full border ${colorClass}`}>
                                                {typeKey}
                                            </span>
                                            <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                                                {idea.estimatedReachMultiplier}× reach
                                            </span>
                                        </div>
                                        <h3 className="text-xl font-black uppercase tracking-tight text-white">{idea.title}</h3>
                                    </div>
                                </div>
                                <span className="text-4xl font-black text-white/5 select-none shrink-0">#{i + 1}</span>
                            </div>

                            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                                {/* Hook & Why Viral */}
                                <div className="space-y-4">
                                    <div className="p-4 rounded-xl bg-amber-500/5 border border-amber-500/15">
                                        <p className="text-[10px] font-black text-amber-400 uppercase tracking-widest mb-2">Opening Hook</p>
                                        <p className="text-sm font-bold text-white leading-relaxed">"{idea.hook}"</p>
                                    </div>
                                    <div className="p-4 rounded-xl bg-emerald-500/5 border border-emerald-500/15">
                                        <p className="text-[10px] font-black text-emerald-400 uppercase tracking-widest mb-2">Why This Goes Viral</p>
                                        <p className="text-xs font-medium text-gray-300 leading-relaxed">{idea.whyViral}</p>
                                    </div>
                                </div>

                                {/* Script outline */}
                                <div className="lg:col-span-2 p-4 rounded-xl bg-white/[0.03] border border-white/5">
                                    <p className="text-[10px] font-black text-indigo-400 uppercase tracking-widest mb-4">Script / Content Outline</p>
                                    <div className="space-y-3">
                                        {(idea.scriptOutline ?? []).map((step: string, si: number) => (
                                            <div key={si} className="flex gap-3">
                                                <div className="w-6 h-6 rounded-lg bg-indigo-500/20 flex items-center justify-center shrink-0">
                                                    <span className="text-[10px] font-black text-indigo-400">{si + 1}</span>
                                                </div>
                                                <p className="text-xs font-medium text-gray-300 leading-relaxed pt-0.5">{step}</p>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>

                            {/* Stats row */}
                            <div className="mt-5 pt-5 border-t border-white/5 flex items-center gap-6">
                                <div className="flex items-center gap-2">
                                    <TrendingUp className="w-4 h-4 text-emerald-400" />
                                    <span className="text-xs font-black text-emerald-400 uppercase">Est. {idea.estimatedReachMultiplier}× your normal reach</span>
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}

