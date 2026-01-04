/**
 * ScoutHeroCard - Premium Athlete Summary Card
 *
 * Clean, minimal card with AI summary, key info, and quick actions.
 */

import React, { useState } from 'react';
import { Athlete } from './types';
import { Copy, Check, Youtube, ExternalLink, MapPin, User, DollarSign, GraduationCap } from 'lucide-react';

interface ScoutHeroCardProps {
    athlete: Athlete;
}

export const ScoutHeroCard: React.FC<ScoutHeroCardProps> = ({ athlete }) => {
    const [copied, setCopied] = useState(false);

    // One-Liner Logic
    const oneLiner = athlete.ai.quickSummary || athlete.scores.notes || `${athlete.cohort} ${athlete.position.primary} from ${athlete.citizenship}.`;

    const handleCopy = () => {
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
        <div className="bg-slate-900/50 border border-slate-800/60 rounded-xl overflow-hidden">
            {/* AI Summary */}
            <div className="p-4 border-b border-slate-800/40">
                <p className="text-sm text-slate-300 leading-relaxed line-clamp-3">
                    "{oneLiner}"
                </p>
                {athlete.ai.strengths.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-3">
                        {athlete.ai.strengths.slice(0, 3).map(s => (
                            <span key={s} className="text-[9px] uppercase font-semibold tracking-wide bg-indigo-500/15 text-indigo-400 px-2 py-0.5 rounded">
                                {s}
                            </span>
                        ))}
                    </div>
                )}
            </div>

            {/* Key Info Row */}
            <div className="grid grid-cols-4 divide-x divide-slate-800/40">
                <InfoItem
                    icon={<User size={12} />}
                    label="Position"
                    value={athlete.position.primary}
                />
                <InfoItem
                    icon={<MapPin size={12} />}
                    label="Country"
                    value={athlete.citizenship || '—'}
                />
                <InfoItem
                    icon={<GraduationCap size={12} />}
                    label="Major"
                    value={athlete.academic.major || 'Undecided'}
                />
                <InfoItem
                    icon={<DollarSign size={12} />}
                    label="Budget"
                    value={athlete.budget.max > 0 ? `$${(athlete.budget.max/1000).toFixed(0)}k` : 'Full'}
                    highlight
                />
            </div>

            {/* Actions Row */}
            <div className="flex items-center justify-between p-3 border-t border-slate-800/40 bg-slate-950/30">
                <div className="flex gap-2">
                    <ActionButton
                        href={athlete.links.highlightVideo}
                        icon={<Youtube size={14} />}
                        label="Video"
                        variant="red"
                    />
                    <ActionButton
                        href={athlete.links.profile}
                        icon={<ExternalLink size={14} />}
                        label="Profile"
                    />
                </div>
                <button
                    onClick={handleCopy}
                    className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs text-slate-400 hover:text-white hover:bg-slate-800/60 rounded-lg transition-all"
                >
                    {copied ? <><Check size={12} className="text-emerald-400" /> Copied</> : <><Copy size={12} /> Copy</>}
                </button>
            </div>
        </div>
    );
};

// --- Sub-components ---

const InfoItem: React.FC<{ icon: React.ReactNode; label: string; value: string; highlight?: boolean }> = ({ icon, label, value, highlight }) => (
    <div className="p-3 text-center">
        <div className="flex items-center justify-center gap-1 text-slate-500 mb-1">
            {icon}
            <span className="text-[9px] uppercase font-medium tracking-wide">{label}</span>
        </div>
        <div className={`text-xs font-medium truncate ${highlight ? 'text-emerald-400' : 'text-white'}`} title={value}>
            {value}
        </div>
    </div>
);

const ActionButton: React.FC<{ href?: string; icon: React.ReactNode; label: string; variant?: 'red' | 'default' }> = ({ href, icon, label, variant = 'default' }) => {
    const hasLink = !!href;
    const baseClass = "flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-all";
    const colorClass = variant === 'red'
        ? (hasLink ? 'bg-red-500/15 text-red-400 hover:bg-red-500/25' : 'bg-slate-800/50 text-slate-600')
        : (hasLink ? 'bg-slate-800/60 text-slate-300 hover:bg-slate-700/60' : 'bg-slate-800/50 text-slate-600');

    return (
        <a
            href={href || '#'}
            target="_blank"
            rel="noreferrer"
            className={`${baseClass} ${colorClass} ${!hasLink ? 'cursor-not-allowed' : ''}`}
            onClick={(e) => !hasLink && e.preventDefault()}
        >
            {icon} {label}
        </a>
    );
};
