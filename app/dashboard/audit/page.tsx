"use client";

import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { ShieldCheck, AlertCircle, CheckCircle, ListChecks, Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';
import ScoreRing from '@/components/ScoreRing';

export default function AuditPage() {
    const searchParams = useSearchParams();
    const username = searchParams.get('u') || 'cristiano';
    const [data, setData] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        setLoading(true);
        setError('');
        fetch('/api/ai-insights', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username }),
        })
            .then(r => r.json())
            .then(d => { if (d.error) throw new Error(d.error); setData(d); })
            .catch(e => setError(e.message))
            .finally(() => setLoading(false));
    }, [username]);

    if (loading) return (
        <div className="flex items-center justify-center h-64">
            <div className="flex flex-col items-center gap-4">
                <div className="w-12 h-12 border-4 border-emerald-500/20 border-t-emerald-500 rounded-full animate-spin" />
                <p className="text-gray-400 font-bold animate-pulse">AI is auditing @{username}…</p>
                <p className="text-gray-600 text-xs font-medium">Analysing real posts and profile data — this may take up to 30 s</p>
            </div>
        </div>
    );

    if (error || !data) return (
        <div className="p-8 space-y-2">
            <p className="text-red-400 font-bold">Audit failed: {error || 'No data returned'}</p>
            <p className="text-gray-500 text-sm">Make sure the Python server is running on port 8000 and your OPENAI_API_KEY is set.</p>
        </div>
    );

    const audit = data.audit;

    const sections = [
        { key: 'bio',              title: 'Bio & Profile Link',      ...audit.bio },
        { key: 'contentStrategy',  title: 'Content Strategy',        ...audit.contentStrategy },
        { key: 'engagement',       title: 'Engagement Quality',      ...audit.engagement },
        { key: 'hashtagStrategy',  title: 'Hashtag Strategy',        ...audit.hashtagStrategy },
        { key: 'postingFrequency', title: 'Posting Frequency',       ...audit.postingFrequency },
    ];

    return (
        <div className="space-y-8 animate-in">
            <div className="flex items-end justify-between flex-wrap gap-4">
                <div>
                    <h1 className="text-4xl font-black uppercase tracking-tight italic">
                        Profile <span className="text-emerald-500">Audit</span>
                    </h1>
                    <p className="text-gray-500 font-medium">AI-powered deep assessment of <span className="text-white font-black">@{username}</span>'s account.</p>
                </div>
                <div className="glass px-6 py-3 rounded-2xl border-white/10 flex items-center gap-3">
                    <ShieldCheck className="w-5 h-5 text-emerald-400" />
                    <span className="text-xs font-black uppercase tracking-widest text-white">Niche: {data.niche}</span>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Score ring + summary */}
                <div className="lg:col-span-1 glass-card flex flex-col items-center justify-center p-12 bg-gradient-to-br from-emerald-500/[0.05] to-indigo-500/[0.05]">
                    <ScoreRing score={audit.overallScore} size={220} strokeWidth={18} label="Overall Score" />

                    <div className="mt-8 w-full space-y-4">
                        <div>
                            <p className="text-[10px] font-black text-emerald-500 uppercase tracking-widest mb-2">Key Strengths</p>
                            <ul className="space-y-1.5">
                                {(audit.strengths ?? []).map((s: string, i: number) => (
                                    <li key={i} className="flex items-start gap-2 text-xs font-bold text-gray-300">
                                        <CheckCircle className="w-3 h-3 text-emerald-500 mt-0.5 shrink-0" />
                                        {s}
                                    </li>
                                ))}
                            </ul>
                        </div>
                        <div>
                            <p className="text-[10px] font-black text-rose-500 uppercase tracking-widest mb-2">Key Weaknesses</p>
                            <ul className="space-y-1.5">
                                {(audit.weaknesses ?? []).map((w: string, i: number) => (
                                    <li key={i} className="flex items-start gap-2 text-xs font-bold text-gray-300">
                                        <AlertCircle className="w-3 h-3 text-rose-500 mt-0.5 shrink-0" />
                                        {w}
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </div>
                </div>

                {/* Individual section cards */}
                <div className="lg:col-span-2 space-y-5">
                    {sections.map((section, i) => (
                        <div key={i} className="glass-card">
                            <div className="flex items-center justify-between mb-4">
                                <div className="flex items-center gap-3">
                                    <h3 className="text-lg font-black uppercase tracking-tight italic">{section.title}</h3>
                                    <span className={cn(
                                        "text-[10px] font-black uppercase px-2 py-0.5 rounded border",
                                        section.score >= 70
                                            ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                                            : section.score >= 40
                                            ? "bg-amber-500/10 text-amber-400 border-amber-500/20"
                                            : "bg-rose-500/10 text-rose-400 border-rose-500/20"
                                    )}>
                                        {section.score}/100
                                    </span>
                                </div>
                                {/* Mini progress bar */}
                                <div className="hidden sm:flex items-center gap-2">
                                    <div className="w-24 h-1.5 bg-white/10 rounded-full overflow-hidden">
                                        <div
                                            className={cn(
                                                "h-full rounded-full transition-all",
                                                section.score >= 70 ? "bg-emerald-500" : section.score >= 40 ? "bg-amber-500" : "bg-rose-500"
                                            )}
                                            style={{ width: `${section.score}%` }}
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* Issues list */}
                            {section.issues && section.issues.length > 0 && (
                                <ul className="mb-4 space-y-1">
                                    {section.issues.map((issue: string, idx: number) => (
                                        <li key={idx} className="flex items-start gap-2 text-xs font-medium text-gray-400">
                                            <AlertCircle className="w-3 h-3 text-amber-500 mt-0.5 shrink-0" />
                                            {issue}
                                        </li>
                                    ))}
                                </ul>
                            )}

                            {/* Bio "current" note */}
                            {section.key === 'bio' && section.current && (
                                <p className="mb-4 text-xs text-gray-500 italic border-l-2 border-white/10 pl-3">{section.current}</p>
                            )}

                            {/* Posting frequency tip */}
                            {section.key === 'postingFrequency' && section.suggestedFrequency && (
                                <div className="mb-4 inline-flex items-center gap-2 bg-indigo-500/10 border border-indigo-500/20 px-3 py-1.5 rounded-lg">
                                    <Sparkles className="w-3 h-3 text-indigo-400" />
                                    <span className="text-xs font-black text-indigo-400">Suggested: {section.suggestedFrequency}</span>
                                </div>
                            )}

                            {/* AI Recommendation */}
                            <div className="p-4 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-start gap-4">
                                <div className="w-8 h-8 rounded-lg bg-indigo-500/20 flex items-center justify-center shrink-0">
                                    <ListChecks className="w-4 h-4 text-indigo-400" />
                                </div>
                                <div>
                                    <p className="text-xs font-black text-indigo-400 uppercase tracking-widest mb-1">AI Recommendation</p>
                                    <p className="text-xs font-medium text-gray-300 leading-relaxed">{section.recommendation}</p>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}

