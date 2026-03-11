"use client";

import React, { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Search, Bell, User, Download, Share2 } from 'lucide-react';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';

export default function Navbar() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const [input, setInput] = useState(searchParams.get('u') || '');

    const handleSearch = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter' && input.trim()) {
            router.push(`/dashboard?u=${encodeURIComponent(input.trim())}`);
        }
    };
    const downloadReport = async () => {
        const main = document.querySelector('main');
        if (!main) return;

        const canvas = await html2canvas(main, {
            backgroundColor: '#030712',
            scale: 2,
        });
        const imgData = canvas.toDataURL('image/png');
        const pdf = new jsPDF('p', 'mm', 'a4');
        const imgProps = pdf.getImageProperties(imgData);
        const pdfWidth = pdf.internal.pageSize.getWidth();
        const pdfHeight = (imgProps.height * pdfWidth) / imgProps.width;

        pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
        pdf.save('panda-pilot-report.pdf');
    };

    return (
        <header className="h-20 glass border-b border-white/10 flex items-center justify-between px-8 sticky top-0 z-40">
            <div className="flex-1 max-w-xl">
                <div className="relative group">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-emerald-400 transition-colors w-5 h-5" />
                    <input
                        type="text"
                        value={input}
                        onChange={e => setInput(e.target.value)}
                        onKeyDown={handleSearch}
                        placeholder="Search Instagram username & press Enter..."
                        className="w-full bg-white/5 border border-white/10 rounded-2xl py-3 pl-12 pr-4 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 transition-all"
                    />
                </div>
            </div>

            <div className="flex items-center gap-6">
                <button
                    onClick={downloadReport}
                    className="hidden md:flex items-center gap-2 px-6 py-2.5 rounded-xl border border-white/10 text-xs font-black uppercase tracking-widest text-emerald-400 hover:bg-emerald-500/10 transition-all active:scale-95"
                >
                    <Download className="w-4 h-4" />
                    Download Report
                </button>

                <button className="relative p-2 text-gray-400 hover:text-white transition-colors">
                    <Bell className="w-6 h-6" />
                    <span className="absolute top-2 right-2 w-2 h-2 bg-emerald-500 rounded-full border-2 border-[#0a0f1e]"></span>
                </button>

                <div className="h-8 w-px bg-white/10 opacity-50"></div>

                <div className="flex items-center gap-3 pl-2 cursor-pointer group">
                    <div className="text-right">
                        <p className="text-sm font-semibold text-white group-hover:text-emerald-400 transition-colors">Nikki Pro</p>
                        <p className="text-xs text-gray-500">Premium Plan</p>
                    </div>
                    <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-emerald-500 to-indigo-500 p-[2px]">
                        <div className="w-full h-full rounded-full bg-gray-900 flex items-center justify-center overflow-hidden">
                            <User className="text-white w-6 h-6" />
                        </div>
                    </div>
                </div>
            </div>
        </header>
    );
}
