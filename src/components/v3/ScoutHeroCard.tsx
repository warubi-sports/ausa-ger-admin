/**
 * ScoutHeroCard - Premium Athlete Summary Card
 *
 * Clean, modern card displaying AI summary, key stats, and quick actions.
 */

import React, { useState } from 'react';
import { Athlete } from './types';
import { Copy, Check, ExternalLink, Youtube, GraduationCap, DollarSign, Globe, Video, FileText } from 'lucide-react';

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
        ].filter(Boolean);

        navigator.clipboard.writeText(lines.join('\n'));
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    return (
        <div className="relative bg-slate-900/50 border border-slate-800/60 rounded-xl overflow-hidden">
            {/* AI Summary Section */}
            <div className="p-5 border-b border-slate-800/40">
                <p className="text-[15px] text-slate-200 leading-relaxed italic">
                    "{oneLiner}"
                </p>
                {/* Strength Tags */}
                {athlete.ai.strengths.length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-4">
                        {athlete.ai.strengths.slice(0, 4).map(s => (
                            <span key={s} className="text-[10px] uppercase font-semibold tracking-wide bg-slate-800/60 text-slate-400 px-2.5 py-1 rounded-md">
                                {s}
                            </span>
                        ))}
                    </div>
                )}
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-3 divide-x divide-slate-800/40">
                {/* International Experience */}
                <div className="p-4">
                    <div className="flex items-center gap-2 mb-2">
                        <Globe size={14} className="text-slate-500" />
                        <span className="text-[10px] uppercase font-semibold tracking-wide text-slate-500">International</span>
                    </div>
                    <div className="text-sm font-medium text-white">
                        {athlete.citizenship || 'Not specified'}
                    </div>
                </div>

                {/* Position */}
                <div className="p-4">
                    <div className="flex items-center gap-2 mb-2">
                        <FileText size={14} className="text-slate-500" />
                        <span className="text-[10px] uppercase font-semibold tracking-wide text-slate-500">Position</span>
                    </div>
                    <div className="text-sm font-medium text-white">
                        {athlete.position.primary}
                    </div>
                </div>

                {/* Video Status */}
                <div className="p-4">
                    <div className="flex items-center gap-2 mb-2">
                        <Video size={14} className="text-slate-500" />
                        <span className="text-[10px] uppercase font-semibold tracking-wide text-slate-500">Highlight Video</span>
                    </div>
                    <div className={`text-sm font-medium ${athlete.links.highlightVideo ? 'text-emerald-400' : 'text-slate-500'}`}>
                        {athlete.links.highlightVideo ? 'Available' : 'Not uploaded'}
                    </div>
                </div>
            </div>

            {/* Bottom Row: Academics + Budget + Actions */}
            <div className="grid grid-cols-3 divide-x divide-slate-800/40 border-t border-slate-800/40">
                {/* Academic Focus */}
                <div className="p-4">
                    <div className="flex items-center gap-2 mb-2">
                        <GraduationCap size={14} className="text-indigo-400" />
                        <span className="text-[10px] uppercase font-semibold tracking-wide text-slate-500">Academic Focus</span>
                    </div>
                    <div className="text-sm font-medium text-white truncate" title={athlete.academic.major}>
                        {athlete.academic.major || 'Undecided'}
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5">
                        {athlete.academic.toefl ? `TOEFL: ${athlete.academic.toefl}` : 'No TOEFL'} • GPA: {athlete.academic.gpa?.toFixed(1) || '—'}
                    </div>
                </div>

                {/* Max Budget */}
                <div className="p-4">
                    <div className="flex items-center gap-2 mb-2">
                        <DollarSign size={14} className="text-emerald-400" />
                        <span className="text-[10px] uppercase font-semibold tracking-wide text-slate-500">Max Budget</span>
                    </div>
                    <div className="text-xl font-bold text-white">
                        {athlete.budget.max > 0 ? `$${(athlete.budget.max/1000).toFixed(0)}k` : 'Full Ride'}
                    </div>
                    <div className="text-[10px] text-slate-500 uppercase">{athlete.budget.currency || 'USD'} / Year</div>
                </div>

                {/* Quick Actions */}
                <div className="p-4 flex flex-col gap-2">
                    <a
                        href={athlete.links.highlightVideo || '#'}
                        target="_blank"
                        rel="noreferrer"
                        className={`flex items-center justify-center gap-2 text-xs font-medium py-2 rounded-lg transition-all ${
                            athlete.links.highlightVideo
                                ? 'bg-red-500/10 text-red-400 hover:bg-red-500/20'
                                : 'bg-slate-800/50 text-slate-600 cursor-not-allowed'
                        }`}
                        onClick={(e) => !athlete.links.highlightVideo && e.preventDefault()}
                    >
                        <Youtube size={14} /> Watch Highlight
                    </a>
                    <a
                        href={athlete.links.profile || '#'}
                        target="_blank"
                        rel="noreferrer"
                        className={`flex items-center justify-center gap-2 text-xs font-medium py-2 rounded-lg transition-all ${
                            athlete.links.profile
                                ? 'bg-slate-800/50 text-slate-300 hover:bg-slate-800'
                                : 'bg-slate-800/50 text-slate-600 cursor-not-allowed'
                        }`}
                        onClick={(e) => !athlete.links.profile && e.preventDefault()}
                    >
                        <ExternalLink size={14} /> View Full Profile
                    </a>
                </div>
            </div>

            {/* Copy Button - Floating */}
            <button
                onClick={handleCopy}
                className="absolute top-4 right-4 p-2 text-slate-500 hover:text-white hover:bg-slate-800/60 rounded-lg transition-all"
                title="Copy Summary to Clipboard"
            >
                {copied ? (
                    <div className="flex items-center gap-1 text-emerald-400 text-xs">
                        <Check size={14} /> Copied!
                    </div>
                ) : (
                    <Copy size={16}/>
                )}
            </button>
        </div>
    );
};
