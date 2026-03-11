"use client";

import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { CheckCircle2, Circle, Target, Rocket, Star, MessageSquare } from 'lucide-react';
import { fetchWithUsername } from '@/lib/api';
import { cn } from '@/lib/utils';

export default function DailyTasksPage() {
    const searchParams = useSearchParams();
    const username = searchParams.get('u') || 'cristiano';
    const [tasks, setTasks] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function loadData() {
            try {
                const data = await fetchWithUsername('daily-tasks', username);
                setTasks(data.map((t: any) => ({ ...t, completed: false })));
            } catch (err) {
                console.error(err);
            } finally {
                setLoading(false);
            }
        }
        loadData();
    }, [username]);

    const toggleTask = (index: number) => {
        const newTasks = [...tasks];
        newTasks[index].completed = !newTasks[index].completed;
        setTasks(newTasks);
    };

    const completedCount = tasks.filter(t => t.completed).length;

    if (loading) return <div className="p-8 text-gray-400 font-bold">Generating daily plan...</div>;

    return (
        <div className="space-y-8 animate-in">
            <div className="flex items-end justify-between">
                <div>
                    <h1 className="text-4xl font-black uppercase tracking-tight italic">
                        Daily <span className="text-emerald-500">Growth Tasks</span>
                    </h1>
                    <p className="text-gray-500 font-medium">Your AI-generated checklist for {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}.</p>
                </div>
                <div className="glass px-6 py-3 rounded-2xl border-white/10">
                    <span className="text-xs font-black uppercase tracking-widest text-emerald-400">
                        {completedCount} / {tasks.length} COMPLETED
                    </span>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2 space-y-4">
                    {tasks.map((task, i) => (
                        <div
                            key={i}
                            onClick={() => toggleTask(i)}
                            className={cn(
                                "glass-card p-6 flex items-center gap-6 cursor-pointer transition-all duration-300",
                                task.completed ? "opacity-50 grayscale border-none shadow-none" : "hover:scale-[1.01] hover:border-emerald-500/30"
                            )}
                        >
                            <div className={cn(
                                "w-12 h-12 rounded-2xl flex items-center justify-center shrink-0",
                                task.completed ? "bg-emerald-500/20 text-emerald-400" : "bg-white/5 text-gray-400"
                            )}>
                                {task.completed ? <CheckCircle2 className="w-6 h-6" /> : <Circle className="w-6 h-6" />}
                            </div>
                            <div className="flex-1">
                                <div className="flex items-center gap-2 mb-1">
                                    <span className={cn(
                                        "text-[9px] font-black uppercase px-2 py-0.5 rounded border",
                                        task.type === 'Engagement' ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20" :
                                            task.type === 'Content' ? "bg-indigo-500/10 text-indigo-400 border-indigo-500/20" :
                                                task.type === 'Research' ? "bg-amber-500/10 text-amber-400 border-amber-500/20" : "bg-rose-500/10 text-rose-400 border-rose-500/20"
                                    )}>
                                        {task.type}
                                    </span>
                                </div>
                                <p className={cn(
                                    "text-lg font-bold leading-tight",
                                    task.completed ? "line-through text-gray-500" : "text-white"
                                )}>{task.task}</p>
                            </div>
                            <ChevronRight className="w-5 h-5 text-gray-600" />
                        </div>
                    ))}
                </div>

                <div className="space-y-6">
                    <div className="glass-card bg-emerald-500/[0.03] border-emerald-500/20 text-center p-10">
                        <div className="w-16 h-16 rounded-3xl bg-emerald-500/20 flex items-center justify-center mx-auto mb-6">
                            <Rocket className="w-8 h-8 text-emerald-400" />
                        </div>
                        <h3 className="text-xl font-black uppercase tracking-tight mb-2">Growth Streak</h3>
                        <p className="text-4xl font-black text-white italic">12 DAYS</p>
                        <p className="text-xs text-gray-500 font-bold mt-4 uppercase tracking-widest leading-relaxed">
                            You are in the top 5% of consistent creators in your niche.
                        </p>
                    </div>

                    <div className="glass-card">
                        <h3 className="text-sm font-black uppercase text-gray-500 tracking-widest mb-6">Upcoming Milestones</h3>
                        <div className="space-y-6">
                            <div className="flex items-center gap-4">
                                <div className="w-10 h-10 rounded-full bg-indigo-500/20 flex items-center justify-center">
                                    <Star className="w-5 h-5 text-indigo-400" />
                                </div>
                                <div>
                                    <p className="text-xs font-bold text-white uppercase">10k Followers</p>
                                    <p className="text-[10px] text-gray-500 font-medium">Estimated arrival: 14 days</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-4">
                                <div className="w-10 h-10 rounded-full bg-rose-500/20 flex items-center justify-center">
                                    <Target className="w-5 h-5 text-rose-400" />
                                </div>
                                <div>
                                    <p className="text-xs font-bold text-white uppercase">Verified Badge</p>
                                    <p className="text-[10px] text-gray-500 font-medium">Audit compatibility: 85%</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

const ChevronRight = ({ className }: { className?: string }) => (
    <svg className={className} width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m9 18 6-6-6-6" /></svg>
);
