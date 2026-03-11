"use client";

import React from 'react';
import { Heart, MessageCircle, Share2, Bookmark, Zap } from 'lucide-react';
import { cn, formatNumber } from '@/lib/utils';

interface PostCardProps {
    post: {
        id: string;
        thumbnail: string;
        likes: number;
        comments: number;
        shares: number;
        saves: number;
        score: number;
        viralScore: number;
        type: string;
        engagementRate: number;
    };
}

export default function PostCard({ post }: PostCardProps) {
    const isViral = post.viralScore > 7;

    return (
        <div className="glass-card p-0 overflow-hidden group">
            <div className="relative aspect-square">
                <img
                    src={post.thumbnail}
                    alt="Post Thumbnail"
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                />
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-6">
                    <div className="flex flex-col items-center text-white">
                        <Heart className="w-6 h-6 fill-white" />
                        <span className="text-sm font-bold mt-1">{formatNumber(post.likes)}</span>
                    </div>
                    <div className="flex flex-col items-center text-white">
                        <MessageCircle className="w-6 h-6 fill-white" />
                        <span className="text-sm font-bold mt-1">{formatNumber(post.comments)}</span>
                    </div>
                </div>

                {/* Badges */}
                <div className="absolute top-3 left-3 flex flex-col gap-2">
                    <div className={cn(
                        "px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider backdrop-blur-md border",
                        post.score > 8 ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/30" :
                            post.score > 5 ? "bg-indigo-500/20 text-indigo-400 border-indigo-500/30" : "bg-rose-500/20 text-rose-400 border-rose-500/30"
                    )}>
                        Score: {post.score.toFixed(1)}
                    </div>
                    {isViral && (
                        <div className="px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider backdrop-blur-md bg-amber-500/20 text-amber-400 border border-amber-500/30 flex items-center gap-1">
                            <Zap className="w-3 h-3 fill-amber-400" />
                            Viral
                        </div>
                    )}
                </div>
            </div>

            <div className="p-4 grid grid-cols-4 gap-2">
                <div className="text-center">
                    <p className="text-[10px] text-gray-500 font-bold uppercase">Reach</p>
                    <p className="text-xs font-bold text-white">{formatNumber(Math.floor(post.likes * 12))}</p>
                </div>
                <div className="text-center">
                    <p className="text-[10px] text-gray-500 font-bold uppercase">Saves</p>
                    <p className="text-xs font-bold text-white">{formatNumber(post.saves)}</p>
                </div>
                <div className="text-center">
                    <p className="text-[10px] text-gray-500 font-bold uppercase">ER</p>
                    <p className="text-xs font-bold text-emerald-400">{post.engagementRate.toFixed(1)}%</p>
                </div>
                <div className="text-center">
                    <p className="text-[10px] text-gray-500 font-bold uppercase">Type</p>
                    <p className="text-xs font-bold text-indigo-400 uppercase">{post.type}</p>
                </div>
            </div>
        </div>
    );
}
