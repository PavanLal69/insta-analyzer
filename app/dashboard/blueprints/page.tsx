"use client";

import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { FileText, Copy, Check, Info, Sparkles, BookOpen, Plus, Star } from 'lucide-react';

const COLOR_MAP: Record<string, { bg: string; text: string; border: string }> = {
    emerald: { bg: 'bg-emerald-500/10', text: 'text-emerald-400', border: 'border-emerald-500/30' },
    indigo:  { bg: 'bg-indigo-500/10',  text: 'text-indigo-400',  border: 'border-indigo-500/30' },
    amber:   { bg: 'bg-amber-500/10',   text: 'text-amber-400',   border: 'border-amber-500/30' },
    rose:    { bg: 'bg-rose-500/10',    text: 'text-rose-400',    border: 'border-rose-500/30' },
    cyan:    { bg: 'bg-cyan-500/10',    text: 'text-cyan-400',    border: 'border-cyan-500/30' },
    violet:  { bg: 'bg-violet-500/10',  text: 'text-violet-400',  border: 'border-violet-500/30' },
};

export default function BlueprintsPage() {
    const searchParams = useSearchParams();
    const username = searchParams.get('u') || '';
    const [blueprints, setBlueprints] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [copiedId, setCopiedId] = useState<number | null>(null);

    useEffect(() => {
        async function loadData() {
            try {
                const res = await fetch('/api/ai-insights', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ username }),
                });
                const data = await res.json();
                if (data.error) throw new Error(data.error);
                setBlueprints(data.blueprints ?? []);
            } catch (err) {
                console.error(err);
            } finally {
                setLoading(false);
            }
        }
        loadData();
    }, [username]);

    const copyBlueprint = (id: number) => {
        const bp = blueprints[id];
        const text = `${bp.name}\n\n` + bp.structure.map((s: any) => `${s.step}:\n${s.content}`).join('\n\n');
        navigator.clipboard.writeText(text);
        setCopiedId(id);
        setTimeout(() => setCopiedId(null), 2000);
    };

    if (loading) return (
        <div className="flex items-center justify-center h-64">
            <div className="flex flex-col items-center gap-4">
                <div className="w-12 h-12 border-4 border-emerald-500/20 border-t-emerald-500 rounded-full animate-spin"></div>
                <p className="text-gray-400 font-bold animate-pulse">AI is building personalised blueprints{username ? ` for @${username}` : ''}…</p>
                <p className="text-gray-600 text-xs font-medium">Analysing your content style — may take up to 30 s</p>
            </div>
        </div>
    );

    return (
        <div className="space-y-8 animate-in">
            <div className="flex items-end justify-between">
                <div>
                    <h1 className="text-4xl font-black uppercase tracking-tight italic">
                        Post <span className="text-emerald-500">Blueprints</span>
                    </h1>
                    <p className="text-gray-500 font-medium">
                        {username
                            ? <>Proven structures tailored for <span className="text-white font-black">@{username}</span>.</>
                            : 'Proven structures for viral growth and engagement.'}
                    </p>
                </div>
                <div className="glass px-6 py-3 rounded-2xl border-white/10 flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-emerald-400" />
                    <span className="text-xs font-black uppercase tracking-widest text-white">{blueprints.length} TEMPLATES</span>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {blueprints.map((bp, i) => {
                    const colors = COLOR_MAP[bp.color ?? 'emerald'];
                    const isPersonal = bp.category === 'Personalised';
                    return (
                        <div
                            key={i}
                            className={`glass-card group hover:${colors.border} transition-all duration-300 relative ${isPersonal ? 'ring-2 ring-emerald-500/30' : ''}`}
                        >
                            {isPersonal && (
                                <div className="absolute -top-3 left-6 bg-emerald-500 text-white text-[9px] font-black uppercase tracking-widest px-3 py-1 rounded-full flex items-center gap-1.5 shadow-lg shadow-emerald-500/30">
                                    <Star className="w-3 h-3 fill-white" /> Your Blueprint
                                </div>
                            )}
                            <div className="flex items-center justify-between mb-5">
                                <div className="flex items-center gap-3">
                                    <div className={`p-2.5 rounded-xl ${colors.bg} ${colors.text}`}>
                                        <Sparkles className="w-5 h-5" />
                                    </div>
                                    <span className={`text-[9px] font-black uppercase tracking-widest px-2.5 py-1 rounded-full border ${colors.bg} ${colors.text} ${colors.border}`}>
                                        {bp.category}
                                    </span>
                                </div>
                                <button
                                    onClick={() => copyBlueprint(i)}
                                    className="flex items-center gap-1.5 text-[9px] font-black uppercase tracking-widest text-gray-500 hover:text-emerald-400 transition-colors"
                                >
                                    {copiedId === i ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                                    {copiedId === i ? 'Copied' : 'Copy'}
                                </button>
                            </div>

                            <h3 className={`text-lg font-black uppercase tracking-tight italic mb-2 ${colors.text}`}>{bp.name}</h3>
                            {bp.description && <p className="text-[11px] text-gray-500 mb-5 leading-relaxed">{bp.description}</p>}

                            <div className="space-y-3 border-t border-white/5 pt-4">
                                {bp.structure.map((step: any, sIdx: number) => (
                                    <div key={sIdx} className="flex gap-3">
                                        <div className={`w-1.5 shrink-0 rounded-full ${colors.bg} mt-1`} style={{ minHeight: '100%' }}></div>
                                        <div className="flex-1 min-w-0">
                                            <p className={`text-[9px] font-black uppercase tracking-widest mb-0.5 ${colors.text}`}>{step.step}</p>
                                            <p className="text-xs font-medium text-gray-400 leading-relaxed">{step.content}</p>
                                        </div>
                                    </div>
                                ))}
                            </div>

                            <div className="mt-6 pt-5 border-t border-white/5">
                                <button className={`w-full py-3 rounded-xl text-[10px] font-black uppercase tracking-widest border transition-all ${colors.border} ${colors.text} hover:${colors.bg}`}>
                                    Use This Blueprint
                                </button>
                            </div>
                        </div>
                    );
                })}

                <div className="glass-card border-dashed border-white/10 flex flex-col items-center justify-center text-center p-12 group hover:border-emerald-500/30 transition-all cursor-pointer">
                    <div className="w-16 h-16 rounded-full bg-white/5 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                        <Plus className="w-8 h-8 text-gray-600 group-hover:text-emerald-400" />
                    </div>
                    <p className="text-sm font-black uppercase tracking-widest text-gray-600 group-hover:text-emerald-400">Create Custom Blueprint</p>
                </div>
            </div>

            <div className="glass-card bg-indigo-500/[0.03] border-indigo-500/20 flex items-start gap-6 p-10">
                <div className="w-12 h-12 rounded-xl bg-indigo-500/20 flex items-center justify-center shrink-0">
                    <Info className="w-6 h-6 text-indigo-400" />
                </div>
                <div>
                    <h4 className="text-lg font-black uppercase italic tracking-tight mb-2">Strategy: <span className="text-indigo-400">The Hook-First Protocol</span></h4>
                    <p className="text-gray-400 font-medium leading-relaxed max-w-2xl">
                        80% of viral posts share one thing: a high-contrast visual followed by a gap-theory hook. Use these blueprints to ensure your content always has a clear structure that optimises for retention and shares.
                    </p>
                </div>
            </div>
        </div>
    );
}