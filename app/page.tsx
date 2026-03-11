"use client";

import React, { useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  Zap,
  BarChart3,
  Search,
  ChevronRight,
  Instagram,
  ArrowRight,
  Target,
  Rocket,
  Shield,
  MessageSquare
} from 'lucide-react';
import { cn } from '@/lib/utils';

const features = [
  {
    title: "AI Profile Audit",
    desc: "Get an instant score for your profile and actionable optimization tips.",
    icon: Shield,
    color: "emerald"
  },
  {
    title: "Growth Forecasting",
    desc: "Predict your follower and reach growth using AI time-series models.",
    icon: BarChart3,
    color: "indigo"
  },
  {
    title: "Competitor Tracking",
    desc: "Benchmark your performance against 10+ competitors in real-time.",
    icon: Target,
    color: "rose"
  },
  {
    title: "Viral Detector",
    desc: "Identify which posts have the highest potential to go viral.",
    icon: Zap,
    color: "amber"
  }
];

export default function LandingPage() {
  const [username, setUsername] = useState("");

  return (
    <div className="min-h-screen bg-[#030712] text-white selection:bg-emerald-500/30">
      {/* Nav */}
      <nav className="fixed top-0 w-full z-50 glass border-b border-white/5 px-8 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500 flex items-center justify-center">
            <Zap className="text-white w-6 h-6 fill-white" />
          </div>
          <span className="text-2xl font-black tracking-tighter">PandaPilot</span>
        </div>
        <div className="hidden md:flex items-center gap-8">
          <Link href="#features" className="text-sm font-medium text-gray-400 hover:text-white transition-colors">Features</Link>
          <Link href="#pricing" className="text-sm font-medium text-gray-400 hover:text-white transition-colors">Pricing</Link>
          <Link href="/dashboard" className="px-6 py-2.5 rounded-full bg-white text-black text-sm font-bold hover:bg-emerald-400 hover:text-white transition-all">Launch Dashboard</Link>
        </div>
      </nav>

      <main className="pt-32">
        {/* Hero */}
        <section className="px-8 max-w-7xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
          >
            <span className="px-4 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-bold uppercase tracking-widest">
              Available Now for Beta
            </span>
            <h1 className="text-6xl md:text-8xl font-black mt-8 tracking-tighter leading-[0.9]">
              Scale Your Instagram <br />
              <span className="gradient-text">With AI Intelligence.</span>
            </h1>
            <p className="max-w-2xl mx-auto mt-8 text-xl text-gray-400 font-medium">
              The data-driven growth assistant that audits profiles, scores posts, and generates viral strategies for creators and brands.
            </p>

            <div className="mt-12 max-w-xl mx-auto relative group">
              <div className="absolute -inset-1 bg-gradient-to-r from-emerald-500 to-indigo-500 rounded-3xl blur opacity-25 group-focus-within:opacity-100 transition duration-1000 group-hover:duration-200"></div>
              <div className="relative flex items-center bg-gray-900 border border-white/10 rounded-3xl p-2 pl-6">
                <Instagram className="text-gray-500 w-6 h-6" />
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Enter Instagram username..."
                  className="bg-transparent border-none focus:ring-0 text-white placeholder-gray-500 w-full mx-4 font-medium"
                />
                <Link
                  href={`/dashboard?u=${username}`}
                  className="bg-emerald-500 hover:bg-emerald-400 text-white font-bold py-3 px-8 rounded-2xl flex items-center gap-2 transition-all group/btn"
                >
                  Analyze
                  <ArrowRight className="w-5 h-5 group-hover/btn:translate-x-1 transition-transform" />
                </Link>
              </div>
            </div>
          </motion.div>

          {/* Social Proof */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1, duration: 1 }}
            className="mt-20 flex flex-wrap justify-center items-center gap-12 opacity-40 grayscale"
          >
            <div className="text-2xl font-bold italic">FORBES</div>
            <div className="text-2xl font-bold tracking-tighter">TechCrunch</div>
            <div className="text-2xl font-black">WSJ</div>
            <div className="text-2xl font-extrabold rotate-3">The Verge</div>
          </motion.div>
        </section>

        {/* Features Grid */}
        <section id="features" className="mt-40 px-8 max-w-7xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {features.map((f, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
                viewport={{ once: true }}
                className="glass-card p-8 group hover:-translate-y-2 transition-all duration-500"
              >
                <div className={cn(
                  "w-12 h-12 rounded-xl flex items-center justify-center mb-6",
                  f.color === "emerald" ? "bg-emerald-500/20 text-emerald-400" :
                    f.color === "indigo" ? "bg-indigo-500/20 text-indigo-400" :
                      f.color === "rose" ? "bg-rose-500/20 text-rose-400" : "bg-amber-500/20 text-amber-400"
                )}>
                  <f.icon className="w-6 h-6" />
                </div>
                <h3 className="text-xl font-bold mb-3 group-hover:text-emerald-400 transition-colors uppercase tracking-tight">{f.title}</h3>
                <p className="text-gray-400 leading-relaxed">{f.desc}</p>
              </motion.div>
            ))}
          </div>
        </section>

        {/* Content Preview */}
        <section className="mt-40 px-8 relative overflow-hidden">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-4xl h-96 bg-emerald-500/10 blur-[120px] rounded-full -z-10"></div>
          <div className="max-w-6xl mx-auto glass rounded-[40px] border border-white/10 p-4 shadow-2xl relative">
            <div className="flex items-center gap-2 mb-4 px-4">
              <div className="w-3 h-3 rounded-full bg-rose-500"></div>
              <div className="w-3 h-3 rounded-full bg-amber-500"></div>
              <div className="w-3 h-3 rounded-full bg-emerald-500"></div>
            </div>
            <img
              src="https://images.unsplash.com/photo-1611162617474-5b21e879e113?auto=format&fit=crop&q=80&w=2000"
              alt="Dashboard Preview"
              className="rounded-3xl w-full h-[600px] object-cover opacity-80"
            />
            <div className="absolute inset-0 flex items-center justify-center bg-black/40 backdrop-blur-sm opacity-0 hover:opacity-100 transition-opacity rounded-[40px]">
              <Link href="/dashboard" className="bg-white text-black font-black px-12 py-5 rounded-2xl text-xl hover:scale-110 active:scale-95 transition-all shadow-2xl">VIEW LIVE DEMO</Link>
            </div>
          </div>
        </section>

        {/* Pricing */}
        <section id="pricing" className="mt-40 mb-40 px-8 max-w-5xl mx-auto text-center">
          <h2 className="text-5xl font-black tracking-tighter mb-16">Simple Plans for <br /><span className="text-gray-400">Serious Growth.</span></h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 text-left">
            <div className="glass-card p-10 border-white/5 relative overflow-hidden">
              <h4 className="text-gray-400 font-bold uppercase tracking-widest text-sm mb-4">Free Plan</h4>
              <div className="flex items-baseline gap-1 mb-8">
                <span className="text-6xl font-black">$0</span>
                <span className="text-gray-500 font-bold">/MO</span>
              </div>
              <ul className="space-y-4 mb-10">
                <li className="flex items-center gap-3 text-gray-300 font-medium"><ChevronRight className="w-5 h-5 text-emerald-500" /> Basic Profile Audit</li>
                <li className="flex items-center gap-3 text-gray-300 font-medium"><ChevronRight className="w-5 h-5 text-emerald-500" /> 10 Profile Metrics</li>
                <li className="flex items-center gap-3 text-gray-300 font-medium"><ChevronRight className="w-5 h-5 text-emerald-500" /> Limited AI Insights</li>
              </ul>
              <Link href="/dashboard" className="block text-center w-full py-4 rounded-2xl bg-white/5 border border-white/10 font-bold hover:bg-white/10 transition-colors">Start Free</Link>
            </div>

            <div className="glass-card p-10 border-emerald-500/30 bg-emerald-500/[0.03] relative overflow-hidden">
              <div className="absolute top-0 right-0 p-4">
                <span className="bg-emerald-500 text-white text-[10px] font-black uppercase px-2 py-1 rounded">Popular</span>
              </div>
              <h4 className="text-emerald-400 font-bold uppercase tracking-widest text-sm mb-4">Pro Plan</h4>
              <div className="flex items-baseline gap-1 mb-8">
                <span className="text-6xl font-black">$29</span>
                <span className="text-gray-500 font-bold">/MO</span>
              </div>
              <ul className="space-y-4 mb-10">
                <li className="flex items-center gap-3 text-white font-medium"><ChevronRight className="w-5 h-5 text-emerald-500" /> Advanced Forecasting</li>
                <li className="flex items-center gap-3 text-white font-medium"><ChevronRight className="w-5 h-5 text-emerald-500" /> Unlimited Competitors</li>
                <li className="flex items-center gap-3 text-white font-medium"><ChevronRight className="w-5 h-5 text-emerald-500" /> AI Content Calendar</li>
                <li className="flex items-center gap-3 text-white font-medium"><ChevronRight className="w-5 h-5 text-emerald-500" /> Export PDF Reports</li>
              </ul>
              <Link href="/dashboard" className="block text-center w-full py-4 rounded-2xl bg-emerald-500 text-white font-bold hover:bg-emerald-400 transition-colors shadow-xl shadow-emerald-500/20">Get Started Now</Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="py-20 border-t border-white/5 px-8 text-center text-gray-500 font-medium">
        <div className="flex items-center justify-center gap-2 mb-6">
          <Zap className="w-6 h-6 text-emerald-500" />
          <span className="text-2xl font-black text-white">PandaPilot</span>
        </div>
        <p>© 2026 PandaPilot AI. Powered by Growth Engineering.</p>
      </footer>
    </div>
  );
}
