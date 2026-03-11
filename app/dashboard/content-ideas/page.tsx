"use client";

import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Lightbulb, Video, Image, LayoutGrid, Copy, Check } from 'lucide-react';
import { cn } from '@/lib/utils';

const typeIcon = (type: string) => {
    if (type === 'reel') return <Video className="w-4 h-4" />;
    if (type === 'carousel') return <LayoutGrid className="w-4 h-4" />;
    return <Image className="w-4 h-4" />;
};

const typeColor = (type: string) => {
    if (type === 'reel') return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
    if (type === 'carousel') return 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20';
    return 'bg-amber-500/10 text-amber-400 border-amber-500/20';
};

export default function ContentIdeasPage() {
    const searchParams = useSearchParams();
    const username = searchParams.get('u') || '';
    const [niche, setNiche]     = useState('');
    const [ideas, setIdeas]     = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError]     = useState('');
    const [copiedId, setCopiedId] = useState<number | null>(null);

    useEffect(() => {
        if (!username) { setLoading(false); return; }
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
                setIdeas(d.contentIdeas ?? []);
                setNiche(d.niche ?? '');
            })
            .catch(e => setError(e.message))
            .finally(() => setLoading(false));
    }, [username]);

    const copyIdea = (i: number) => {
        const idea = ideas[i];
        navigator.clipboard.writeText(
            `Title: ${idea.title}\nHook: ${idea.hook}\n\n${idea.description}\n\nHashtags: ${(idea.hashtags ?? []).join(' ')}`
        );
        setCopiedId(i);
        setTimeout(() => setCopiedId(null), 2000);
    };

    if (loading) return (
        <div className="flex items-center justify-center h-64">
            <div className="flex flex-col items-center gap-4">
                <div className="w-12 h-12 border-4 border-emerald-500/20 border-t-emerald-500 rounded-full animate-spin" />
                <p className="text-gray-400 font-bold animate-pulse">AI is generating ideas for @{username}…</p>
                <p className="text-gray-600 text-xs font-medium">Analysing your real posts — may take up to 30 s</p>
            </div>
        </div>
    );

    if (error) return (
        <div className="p-8 space-y-2">
            <p className="text-red-400 font-bold">Error: {error}</p>
            <p className="text-gray-500 text-sm">Make sure the Python server is on port 8000 and OPENAI_API_KEY is set.</p>
        </div>
    );

    if (!username) return (
        <div className="p-8">
            <p className="text-gray-400 font-bold">Search for a username on the Overview page first.</p>
        </div>
    );

    return (
        <div className="space-y-8 animate-in">
            <div className="flex items-end justify-between flex-wrap gap-4">
                <div>
                    <h1 className="text-4xl font-black uppercase tracking-tight italic">
                        AI Content <span className="text-emerald-500">Ideas</span>
                    </h1>
                    <p className="text-gray-500 font-medium">
                        Personalised ideas for <span className="text-white font-black">@{username}</span>
                        {niche && <> · <span className="text-emerald-400">{niche}</span></>}
                    </p>
                </div>
                <div className="glass px-6 py-3 rounded-2xl border-white/10 flex items-center gap-2">
                    <Lightbulb className="w-4 h-4 text-amber-400" />
                    <span className="text-xs font-black uppercase tracking-widest text-white">{ideas.length} Ideas Generated</span>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {ideas.map((idea, i) => (
                    <div key={i} className="glass-card group hover:border-emerald-500/30 transition-all duration-300 space-y-4">
                        <div className="flex items-center justify-between">
                            <span className={cn("flex items-center gap-2 text-[10px] font-black uppercase px-3 py-1 rounded-full border", typeColor(idea.type))}>
                                {typeIcon(idea.type)} {idea.type}
                            </span>
                            <button
                                onClick={() => copyIdea(i)}
                                className="flex items-center gap-1 text-[10px] font-black uppercase text-gray-500 hover:text-emerald-400 transition-colors"
                            >
                                {copiedId === i ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                                {copiedId === i ? 'Copied' : 'Copy'}
                            </button>
                        </div>

                        <div>
                            <h3 className="text-lg font-black text-white group-hover:text-emerald-400 transition-colors leading-tight">{idea.title}</h3>
                        </div>

                        <div className="space-y-3 border-t border-white/5 pt-4">
                            <div>
                                <p className="text-[9px] font-black uppercase tracking-widest text-emerald-500 mb-1">Hook</p>
                                <p className="text-sm text-gray-300 leading-relaxed italic">"{idea.hook}"</p>
                            </div>
                            <div>
                                <p className="text-[9px] font-black uppercase tracking-widest text-indigo-400 mb-1">Description</p>
                                <p className="text-xs text-gray-400 leading-relaxed">{idea.description}</p>
                            </div>
                            {idea.hashtags && idea.hashtags.length > 0 && (
                                <div className="flex flex-wrap gap-1.5 pt-1">
                                    {idea.hashtags.map((tag: string, ti: number) => (
                                        <span key={ti} className="text-[10px] font-bold text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded-full">
                                            {tag}
                                        </span>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}


// (old ContentIdeasPage removed — see the new implementation above)

