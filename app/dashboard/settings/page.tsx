"use client";

import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { Settings, User, Bell, Shield, Palette, Zap, Check, ChevronRight, Link2, Unlink, AlertCircle, Eye, EyeOff, ExternalLink, RefreshCw, Copy, CheckCheck, LogIn } from 'lucide-react';
import { cn } from '@/lib/utils';

const sections = [
    { id: 'instagram', label: 'Connect Instagram', icon: Link2 },
    { id: 'profile', label: 'Profile', icon: User },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'security', label: 'Security', icon: Shield },
    { id: 'appearance', label: 'Appearance', icon: Palette },
];

function InstagramConnectSection() {
    const searchParams = useSearchParams();
    const [sessionId, setSessionId] = useState('');
    const [showSession, setShowSession] = useState(false);
    const [status, setStatus] = useState<'idle' | 'checking' | 'saving' | 'success' | 'error'>('idle');
    const [message, setMessage] = useState('');
    const [connected, setConnected] = useState(false);
    const [igUsername, setIgUsername] = useState('');
    const [connectionMethod, setConnectionMethod] = useState<'oauth' | 'session' | ''>('');
    const [copied, setCopied] = useState(false);

    useEffect(() => {
        fetch('/api/auth/instagram').then(r => r.json()).then(d => {
            setConnected(d.connected);
            if (d.igUsername) setIgUsername(d.igUsername);
            if (d.method) setConnectionMethod(d.method);
        });

        // Handle OAuth callback results
        const oauthSuccess = searchParams.get('oauth_success');
        const oauthError   = searchParams.get('oauth_error');
        const oauthUser    = searchParams.get('ig_user');
        if (oauthSuccess === '1') {
            setStatus('success');
            setConnected(true);
            setConnectionMethod('oauth');
            if (oauthUser) setIgUsername(oauthUser);
            setMessage(`Instagram connected via Official API${oauthUser ? ` (@${oauthUser})` : ''}! Reload the dashboard to see real posts.`);
            const url = new URL(window.location.href);
            url.searchParams.delete('oauth_success');
            url.searchParams.delete('ig_user');
            window.history.replaceState({}, '', url.toString());
        } else if (oauthError) {
            setStatus('error');
            setMessage(`OAuth failed: ${decodeURIComponent(oauthError)}. Try again or use the Session ID method below.`);
            const url = new URL(window.location.href);
            url.searchParams.delete('oauth_error');
            window.history.replaceState({}, '', url.toString());
        }

        // Auto-connect if sessionid is in URL (e.g. from a helper bookmark)
        const urlSession = searchParams.get('sessionid');
        if (urlSession) {
            setSessionId(urlSession);
            // Remove from URL without reload
            const url = new URL(window.location.href);
            url.searchParams.delete('sessionid');
            window.history.replaceState({}, '', url.toString());
        }
    }, [searchParams]);

    const handleConnect = async () => {
        if (!sessionId.trim()) return;
        setStatus('saving');
        setMessage('Validating session…');
        try {
            const res = await fetch('/api/auth/instagram', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ sessionId: sessionId.trim() }),
            });
            const data = await res.json();
            if (res.ok) {
                setStatus('success');
                setConnected(true);
                setIgUsername(data.igUsername || '');
                setMessage(data.message || 'Connected! Reload the dashboard to see real data.');
                setSessionId('');
            } else {
                setStatus('error');
                setMessage(data.error || 'Connection failed. Make sure the session ID is fresh.');
            }
        } catch {
            setStatus('error');
            setMessage('Network error. Make sure the dev server is running.');
        }
    };

    const handleDisconnect = async () => {
        await fetch('/api/auth/instagram', { method: 'DELETE' });
        setConnected(false);
        setIgUsername('');
        setConnectionMethod('');
        setStatus('idle');
        setMessage('');
    };

    const copyCommand = `javascript:(function(){var d=document.cookie.split(';').map(c=>c.trim());window.location='http://localhost:3000/dashboard/settings?sessionid=PASTE_MANUALLY';})();`;

    return (
        <div className="space-y-6">
            {/* Status Card */}
            <div className={cn(
                "glass-card flex items-start gap-4 border",
                connected ? "border-emerald-500/30 bg-emerald-500/5" : "border-amber-500/30 bg-amber-500/5"
            )}>
                <div className={cn("w-3 h-3 rounded-full mt-1 shrink-0", connected ? "bg-emerald-500 animate-pulse" : "bg-amber-500")} />
                <div className="flex-1">
                    <h3 className="font-black text-white mb-1 flex items-center gap-2 flex-wrap">
                        {connected ? `✓ Instagram Connected${igUsername ? ` (@${igUsername})` : ''}` : 'Instagram Not Connected'}
                        {connectionMethod === 'oauth' && (
                            <span className="text-[10px] font-black uppercase tracking-widest bg-indigo-500/20 border border-indigo-500/30 text-indigo-300 px-2 py-0.5 rounded-full">Official API</span>
                        )}
                        {connectionMethod === 'session' && (
                            <span className="text-[10px] font-black uppercase tracking-widest bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 px-2 py-0.5 rounded-full">Session ID</span>
                        )}
                    </h3>
                    <p className={cn("text-sm", connected ? "text-emerald-300/80" : "text-amber-300/80")}>
                        {connected
                            ? connectionMethod === 'oauth'
                                ? 'Connected via Official Instagram API. Real posts, reels and thumbnails are available.'
                                : 'All analytics pages are showing real data from Instagram.'
                            : 'You\'re seeing demo/fake data. Connect to get the real profile picture, real posts and real engagement stats.'}
                    </p>
                </div>
                {connected && (
                    <button onClick={handleDisconnect} className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-gray-400 hover:text-rose-400 hover:border-rose-500/30 text-xs font-black transition-all">
                        <Unlink className="w-3 h-3" /> Disconnect
                    </button>
                )}
            </div>


            {/* ── Official OAuth option ────────────────────────────────────────── */}
            {!connected && (
                <div className="glass-card space-y-4 border border-indigo-500/20 bg-indigo-500/5">
                    <div className="flex items-start gap-3">
                        <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-purple-500 to-pink-500 flex items-center justify-center shrink-0">
                            <LogIn className="w-5 h-5 text-white" />
                        </div>
                        <div>
                            <h3 className="text-lg font-black uppercase tracking-tight text-white">
                                Login with Instagram <span className="text-indigo-400">Official API</span>
                            </h3>
                            <p className="text-gray-400 text-sm mt-0.5">
                                One-click login. No cookie hunting. Real posts + reels with thumbnails. Token lasts 60 days.
                            </p>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3 text-xs">
                        {[
                            { label: 'Real post thumbnails', ok: true },
                            { label: 'Real captions', ok: true },
                            { label: 'No cookie required', ok: true },
                            { label: 'Likes / comments count', ok: false },
                        ].map(f => (
                            <div key={f.label} className={cn("flex items-center gap-2", f.ok ? "text-emerald-400" : "text-gray-600")}>
                                {f.ok ? <Check className="w-3 h-3 shrink-0" /> : <span className="w-3 h-3 shrink-0 text-center leading-3">✕</span>}
                                {f.label}
                            </div>
                        ))}
                    </div>

                    <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-300 text-xs leading-relaxed">
                        <span className="font-bold">Requires one-time setup:</span> Create a free App at{' '}
                        <a href="https://developers.facebook.com" target="_blank" rel="noopener noreferrer" className="underline hover:text-amber-200">developers.facebook.com</a>
                        {' '}→ Add Instagram Basic Display → copy App ID + Secret into your <code className="bg-black/20 px-1 rounded">.env</code> file.
                        See the <code className="bg-black/20 px-1 rounded">.env</code> file in your project for step-by-step instructions.
                    </div>

                    <a
                        href="/api/auth/instagram/oauth"
                        className="inline-flex items-center gap-2 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white font-black py-3 px-8 rounded-2xl transition-all shadow-xl shadow-purple-500/20 active:scale-95"
                    >
                        <LogIn className="w-4 h-4" /> Login with Instagram →
                    </a>
                </div>
            )}

            {/* ── Alternative: Session ID method ──────────────────────────────── */}
            {!connected && (
                <div className="glass-card space-y-5">
                    <div className="flex items-center gap-3">
                        <div className="flex-1 h-px bg-white/10" />
                        <span className="text-xs font-black uppercase tracking-widest text-gray-500">Or — Session ID Method</span>
                        <div className="flex-1 h-px bg-white/10" />
                    </div>
                    <h3 className="text-xl font-black uppercase tracking-tight">
                        How to Get Your <span className="text-emerald-500">Session ID</span>
                    </h3>

                    <div className="space-y-3">
                        {[
                            {
                                num: 1,
                                title: 'Open Instagram in Chrome/Edge',
                                desc: 'Go to instagram.com and make sure you are logged in.',
                                action: (
                                    <a href="https://www.instagram.com" target="_blank" rel="noopener noreferrer"
                                        className="inline-flex items-center gap-1.5 text-xs text-emerald-400 font-bold hover:text-emerald-300 border border-emerald-500/20 px-3 py-1 rounded-lg mt-1 transition-colors">
                                        <ExternalLink className="w-3 h-3" /> Open Instagram
                                    </a>
                                )
                            },
                            {
                                num: 2,
                                title: 'Open DevTools',
                                desc: 'Press F12 (Windows) or Cmd+Option+I (Mac). A panel will open at the bottom or side.',
                            },
                            {
                                num: 3,
                                title: 'Go to Application → Cookies',
                                desc: 'Click the "Application" tab at the top of DevTools. In the left sidebar expand "Cookies" → click "https://www.instagram.com".',
                            },
                            {
                                num: 4,
                                title: 'Find "sessionid" and copy the value',
                                desc: 'Scroll until you see the cookie named exactly "sessionid". Click on it. Copy the long text in the "Value" column (it looks like "123456%3AabcDEF...").',
                            },
                            {
                                num: 5,
                                title: 'Paste it below and click Connect',
                                desc: 'Paste the copied value in the field below and click the green Connect button.',
                            },
                        ].map(step => (
                            <div key={step.num} className="flex gap-4 p-3 rounded-xl hover:bg-white/5 transition-colors">
                                <div className="w-7 h-7 rounded-full bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400 font-black text-xs shrink-0 mt-0.5">{step.num}</div>
                                <div className="flex-1">
                                    <p className="font-bold text-white text-sm">{step.title}</p>
                                    <p className="text-gray-500 text-xs mt-0.5 leading-relaxed">{step.desc}</p>
                                    {'action' in step && step.action}
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* Visual hint image placeholder */}
                    <div className="p-4 rounded-xl bg-white/5 border border-white/10 text-center">
                        <p className="text-[11px] text-gray-500 font-bold uppercase tracking-widest mb-1">Quick Reference</p>
                        <code className="text-xs text-emerald-400 font-mono">DevTools → Application → Cookies → instagram.com → sessionid → Value</code>
                    </div>
                </div>
            )}

            {/* Input form */}
            {!connected && (
                <div className="glass-card space-y-4">
                    <h3 className="text-xl font-black uppercase tracking-tight">
                        Paste Your <span className="text-emerald-500">Session ID</span>
                    </h3>
                    <div className="relative">
                        <input
                            type={showSession ? 'text' : 'password'}
                            value={sessionId}
                            onChange={e => { setSessionId(e.target.value); setStatus('idle'); setMessage(''); }}
                            onKeyDown={e => e.key === 'Enter' && handleConnect()}
                            placeholder="Paste your Instagram sessionid here…"
                            className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 pr-12 text-white placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 font-mono text-sm"
                            autoComplete="off"
                            spellCheck={false}
                        />
                        <button onClick={() => setShowSession(v => !v)} className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300 transition-colors">
                            {showSession ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                    </div>

                    {message && status !== 'saving' && (
                        <div className={cn("flex items-center gap-2 p-3 rounded-xl text-sm font-medium",
                            status === 'error' ? "bg-rose-500/10 border border-rose-500/20 text-rose-300"
                                : "bg-emerald-500/10 border border-emerald-500/20 text-emerald-300")}>
                            {status === 'error' ? <AlertCircle className="w-4 h-4 shrink-0" /> : <Check className="w-4 h-4 shrink-0" />}
                            {message}
                        </div>
                    )}

                    <div className="flex items-center gap-3 flex-wrap">
                        <button
                            onClick={handleConnect}
                            disabled={!sessionId.trim() || status === 'saving'}
                            className="flex items-center gap-2 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 disabled:cursor-not-allowed text-white font-black py-3 px-8 rounded-2xl transition-all shadow-xl shadow-emerald-500/20 active:scale-95"
                        >
                            {status === 'saving' ? <><RefreshCw className="w-4 h-4 animate-spin" /> Validating…</> : <><Link2 className="w-4 h-4" /> Connect Instagram</>}
                        </button>
                        {sessionId && (
                            <button onClick={() => { setSessionId(''); setStatus('idle'); setMessage(''); }}
                                className="text-xs text-gray-500 hover:text-gray-300 transition-colors font-bold px-2">
                                Clear
                            </button>
                        )}
                    </div>

                    <p className="text-[11px] text-gray-600 leading-relaxed">
                        <span className="text-gray-500 font-bold">Your session ID is stored only in</span>{' '}
                        <code className="bg-white/5 px-1 rounded">.env.local</code> on your own machine.
                        It is never sent to any third-party server — only to Instagram's API to fetch your data.
                        Your password is never required.
                    </p>
                </div>
            )}

            {/* Success state — what to do next */}
            {connected && (
                <div className="glass-card space-y-3 border border-emerald-500/20 bg-emerald-500/5">
                    <h3 className="text-lg font-black uppercase text-emerald-400">What's Now Available</h3>
                    {message && status === 'success' && (
                        <div className="flex items-center gap-2 p-3 rounded-xl text-sm font-medium bg-emerald-500/10 border border-emerald-500/20 text-emerald-300">
                            <Check className="w-4 h-4 shrink-0" />
                            {message}
                        </div>
                    )}
                    <ul className="space-y-2 text-sm text-gray-300">
                        {[
                            'Real profile picture from Instagram',
                            'Real follower count, following, post count',
                            'Real posts and reels with actual thumbnails',
                            'Real engagement rates and like/comment counts',
                            'Real competitors based on your follower count',
                            'AI analysis based on your actual content',
                        ].map(item => (
                            <li key={item} className="flex items-center gap-2">
                                <Check className="w-4 h-4 text-emerald-500 shrink-0" />
                                {item}
                            </li>
                        ))}
                    </ul>
                    <a href="/dashboard" className="inline-flex items-center gap-2 mt-2 text-xs text-emerald-400 font-bold hover:text-emerald-300 transition-colors">
                        → Go to Dashboard
                    </a>
                </div>
            )}
        </div>
    );
}

export default function SettingsPage() {
    const searchParams = useSearchParams();
    const username = searchParams.get('u') || '';
    const [active, setActive] = useState('instagram');
    const [saved, setSaved] = useState(false);
    const [notifications, setNotifications] = useState({ email: true, weekly: true, viral: false });

    const handleSave = () => {
        setSaved(true);
        setTimeout(() => setSaved(false), 2000);
    };

    return (
        <div className="space-y-8 animate-in">
            <div>
                <h1 className="text-4xl font-black uppercase tracking-tight italic">
                    Account <span className="text-emerald-500">Settings</span>
                </h1>
                <p className="text-gray-500 font-medium">Connect your Instagram account to enable real analytics.</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
                {/* Sidebar */}
                <div className="lg:col-span-1 space-y-1">
                    {sections.map(s => (
                        <button
                            key={s.id}
                            onClick={() => setActive(s.id)}
                            className={cn(
                                "w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all text-left",
                                active === s.id
                                    ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                                    : "text-gray-400 hover:bg-white/5 hover:text-white"
                            )}
                        >
                            <s.icon className="w-5 h-5" />
                            <span className="font-bold">{s.label}</span>
                            <ChevronRight className="w-4 h-4 ml-auto" />
                        </button>
                    ))}
                </div>

                {/* Content */}
                <div className="lg:col-span-3 space-y-6">
                    {active === 'instagram' && <InstagramConnectSection />}

                    {active === 'profile' && (
                        <div className="glass-card space-y-6">
                            <h3 className="text-xl font-black uppercase tracking-tight">Profile <span className="text-emerald-500">Info</span></h3>
                            <div className="flex items-center gap-6 pb-6 border-b border-white/5">
                                <div className="w-20 h-20 rounded-3xl bg-gradient-to-tr from-emerald-500 to-indigo-500 flex items-center justify-center text-2xl font-black text-white">
                                    {username ? username[0].toUpperCase() : 'U'}
                                </div>
                                <div>
                                    <p className="font-black text-white text-lg">@{username || 'your_username'}</p>
                                    <p className="text-gray-500 text-sm">Premium Plan · Active</p>
                                    <div className="flex items-center gap-2 mt-2">
                                        <Zap className="w-4 h-4 text-emerald-400" />
                                        <span className="text-xs text-emerald-400 font-bold">AI Analysis Enabled</span>
                                    </div>
                                </div>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className="text-[10px] font-black uppercase tracking-widest text-gray-500 block mb-2">Display Name</label>
                                    <input type="text" defaultValue="Nikki Pro" className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/40" />
                                </div>
                                <div>
                                    <label className="text-[10px] font-black uppercase tracking-widest text-gray-500 block mb-2">Email</label>
                                    <input type="email" defaultValue="nikki@pandapilot.ai" className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/40" />
                                </div>
                                <div className="md:col-span-2">
                                    <label className="text-[10px] font-black uppercase tracking-widest text-gray-500 block mb-2">Instagram Username</label>
                                    <input type="text" defaultValue={username} placeholder="your_instagram_handle" className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/40" />
                                </div>
                            </div>
                        </div>
                    )}

                    {active === 'notifications' && (
                        <div className="glass-card space-y-6">
                            <h3 className="text-xl font-black uppercase tracking-tight">Notification <span className="text-emerald-500">Preferences</span></h3>
                            {[
                                { key: 'email', label: 'Weekly Email Reports', desc: 'Get a summary of your growth every Monday.' },
                                { key: 'weekly', label: 'Weekly Digest', desc: 'Competitor changes and performance deltas.' },
                                { key: 'viral', label: 'Viral Alert', desc: 'Notify when a post exceeds 2x your average engagement.' },
                            ].map(item => (
                                <div key={item.key} className="flex items-center justify-between py-4 border-b border-white/5 last:border-0">
                                    <div>
                                        <p className="font-bold text-white">{item.label}</p>
                                        <p className="text-sm text-gray-500">{item.desc}</p>
                                    </div>
                                    <button
                                        onClick={() => setNotifications(prev => ({ ...prev, [item.key]: !prev[item.key as keyof typeof prev] }))}
                                        className={cn("w-12 h-6 rounded-full transition-all relative", notifications[item.key as keyof typeof notifications] ? "bg-emerald-500" : "bg-white/10")}
                                    >
                                        <div className={cn("absolute top-1 w-4 h-4 rounded-full bg-white transition-all", notifications[item.key as keyof typeof notifications] ? "left-7" : "left-1")}></div>
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}

                    {active === 'security' && (
                        <div className="glass-card space-y-6">
                            <h3 className="text-xl font-black uppercase tracking-tight">Security <span className="text-emerald-500">Settings</span></h3>
                            <div className="space-y-4">
                                <div>
                                    <label className="text-[10px] font-black uppercase tracking-widest text-gray-500 block mb-2">Current Password</label>
                                    <input type="password" className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/40" />
                                </div>
                                <div>
                                    <label className="text-[10px] font-black uppercase tracking-widest text-gray-500 block mb-2">New Password</label>
                                    <input type="password" className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/40" />
                                </div>
                            </div>
                            <div className="flex items-center gap-3 p-4 rounded-2xl bg-emerald-500/5 border border-emerald-500/20">
                                <Shield className="w-5 h-5 text-emerald-400" />
                                <p className="text-sm text-gray-400">Your data is encrypted and never shared with third parties.</p>
                            </div>
                        </div>
                    )}

                    {active === 'appearance' && (
                        <div className="glass-card space-y-6">
                            <h3 className="text-xl font-black uppercase tracking-tight">Appearance <span className="text-emerald-500">Settings</span></h3>
                            <div>
                                <p className="text-[10px] font-black uppercase tracking-widest text-gray-500 mb-4">Accent Color</p>
                                <div className="flex gap-4">
                                    {['#10b981', '#6366f1', '#f43f5e', '#f59e0b', '#3b82f6'].map(color => (
                                        <button key={color} className="w-10 h-10 rounded-full border-4 border-white/10 hover:border-white/40 transition-all" style={{ backgroundColor: color }} />
                                    ))}
                                </div>
                            </div>
                            <div>
                                <p className="text-[10px] font-black uppercase tracking-widest text-gray-500 mb-4">Theme</p>
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="glass border-2 border-emerald-500/50 rounded-2xl p-4 cursor-pointer">
                                        <div className="h-16 rounded-xl bg-[#030712] mb-3 border border-white/10"></div>
                                        <p className="text-xs font-black text-emerald-400 uppercase text-center">Dark (Active)</p>
                                    </div>
                                    <div className="glass border border-white/10 rounded-2xl p-4 cursor-pointer opacity-50">
                                        <div className="h-16 rounded-xl bg-gray-100 mb-3"></div>
                                        <p className="text-xs font-black text-gray-500 uppercase text-center">Light (Soon)</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {active !== 'instagram' && (
                        <div className="flex justify-end">
                            <button
                                onClick={handleSave}
                                className="flex items-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-white font-black py-3 px-8 rounded-2xl transition-all shadow-xl shadow-emerald-500/20 active:scale-95"
                            >
                                {saved ? <><Check className="w-4 h-4" /> Saved!</> : 'Save Changes'}
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}


