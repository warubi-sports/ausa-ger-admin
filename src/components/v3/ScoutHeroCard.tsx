
import React, { useState } from 'react';
import { Athlete } from './types';
import { Copy, Check, ExternalLink, Youtube, GraduationCap, DollarSign, Quote } from 'lucide-react';

interface ScoutHeroCardProps {
    athlete: Athlete;
}

export const ScoutHeroCard: React.FC<ScoutHeroCardProps> = ({ athlete }) => {
    const [copied, setCopied] = useState(false);

    // One-Liner Logic: Prioritize AI Summary, then Scout Notes, then fallback construction
    const oneLiner = athlete.ai.quickSummary || athlete.scores.notes || `${athlete.cohort} ${athlete.position.primary} from ${athlete.citizenship}.`;

    const handleCopy = () => {
        // Strict "Simon Doll" legacy format for WhatsApp/Text
        const lines = [
            athlete.fullName,
            athlete.cohort === 'Historic' ? 'Graduate' : athlete.cohort,
            `${athlete.strongFoot} footed`,
            `Position: ${athlete.position.primary}${athlete.position.secondary ? ` , ${athlete.position.secondary}` : ''}`,
            `Profile: ${athlete.links.profile || ''}`,
            `Video: ${athlete.links.highlightVideo || ''}`,
            `Major: ${athlete.academic.major || 'Undecided'}`,
            athlete.academic.toefl ? `TOEFL: ${athlete.academic.toefl}` : null,
            `Budget: ${athlete.budget.max > 0 ? `${(athlete.budget.max/1000).toFixed(0)}k` : 'Full Scholarship'}`
        ].filter(Boolean); // Remove null lines

        navigator.clipboard.writeText(lines.join('\n'));
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    return (
        <div className="bg-gradient-to-br from-indigo-900/40 to-slate-900 border border-indigo-500/30 rounded-xl p-6 relative overflow-hidden group shadow-lg">
            {/* Background Decor */}
            <div className="absolute top-0 right-0 w-48 h-48 bg-indigo-500/10 blur-[60px] rounded-full pointer-events-none"></div>
            <div className="absolute bottom-0 left-0 w-32 h-32 bg-emerald-500/5 blur-[40px] rounded-full pointer-events-none"></div>

            <div className="relative z-10">
                {/* 1. THE HOOK (One-Liner) */}
                <div className="mb-6 flex gap-3 pr-8">
                    <Quote size={24} className="text-indigo-400 shrink-0 opacity-50 fill-indigo-400/20" />
                    <div>
                        <h3 className="text-xl font-bold text-white leading-snug font-medium italic opacity-95">
                            {oneLiner}
                        </h3>
                        {/* Tags */}
                        <div className="flex gap-2 mt-3">
                            {athlete.ai.strengths.slice(0, 3).map(s => (
                                <span key={s} className="text-[10px] uppercase font-bold bg-white/5 text-slate-300 px-2 py-1 rounded border border-white/10">
                                    {s}
                                </span>
                            ))}
                        </div>
                    </div>
                </div>

                <div className="h-px bg-white/10 w-full mb-5"></div>

                {/* 2. THE CHEAT SHEET (Grid) */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    
                    {/* Academics */}
                    <div className="space-y-1">
                        <div className="text-[10px] text-indigo-300 uppercase font-bold flex items-center gap-1.5 opacity-80">
                            <GraduationCap size={12}/> Academic Focus
                        </div>
                        <div className="text-sm font-bold text-white truncate" title={athlete.academic.major}>
                            {athlete.academic.major || 'Undecided'}
                        </div>
                        <div className="text-xs text-slate-400 font-mono">
                            {athlete.academic.toefl ? <span className="text-slate-300">TOEFL: {athlete.academic.toefl}</span> : 'No TOEFL'}
                            <span className="mx-1 text-slate-600">|</span> 
                            GPA: {athlete.academic.gpa?.toFixed(1) || '0.0'}
                        </div>
                    </div>

                    {/* Financials */}
                    <div className="space-y-1">
                        <div className="text-[10px] text-emerald-400 uppercase font-bold flex items-center gap-1.5 opacity-80">
                            <DollarSign size={12}/> Max Budget
                        </div>
                        <div className="text-2xl font-black text-white tracking-tight">
                            {athlete.budget.max > 0 ? `$${(athlete.budget.max/1000).toFixed(1)}k` : 'Full Ride'}
                        </div>
                        <div className="text-[10px] text-slate-500 uppercase font-bold">{athlete.budget.currency} / Year</div>
                    </div>

                    {/* Quick Assets */}
                    <div className="flex flex-col justify-center gap-2">
                        <a 
                            href={athlete.links.highlightVideo || '#'} 
                            target="_blank" 
                            rel="noreferrer"
                            className={`flex items-center justify-center gap-2 text-xs font-bold py-2 rounded-lg transition-all border ${athlete.links.highlightVideo ? 'bg-red-600/10 text-red-400 border-red-500/30 hover:bg-red-600 hover:text-white' : 'bg-slate-800 text-slate-600 border-slate-700 cursor-not-allowed'}`}
                            onClick={(e) => !athlete.links.highlightVideo && e.preventDefault()}
                        >
                            <Youtube size={14} /> {athlete.links.highlightVideo ? 'Watch Highlight' : 'No Video'}
                        </a>
                        <a 
                            href={athlete.links.profile || '#'} 
                            target="_blank" 
                            rel="noreferrer"
                            className={`flex items-center justify-center gap-2 text-xs font-bold border py-2 rounded-lg transition-all ${athlete.links.profile ? 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700 hover:text-white' : 'bg-slate-800 text-slate-600 border-slate-700 cursor-not-allowed'}`}
                            onClick={(e) => !athlete.links.profile && e.preventDefault()}
                        >
                            <ExternalLink size={14} /> View Full Profile
                        </a>
                    </div>
                </div>

                {/* 3. Ghost Copy Button */}
                <button 
                    onClick={handleCopy}
                    className="absolute top-0 right-0 p-3 text-slate-500 hover:text-white transition-all opacity-50 hover:opacity-100 z-20"
                    title="Copy Summary to Clipboard"
                >
                    {copied ? (
                        <div className="flex items-center gap-1 text-emerald-400 bg-slate-900/90 border border-emerald-500/30 px-2 py-1 rounded text-xs shadow-lg backdrop-blur-md">
                            <Check size={14} /> Copied!
                        </div>
                    ) : (
                        <Copy size={16}/>
                    )}
                </button>
            </div>
        </div>
    );
};
