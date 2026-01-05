/**
 * ScoutHeroCard - Premium Athlete Summary
 *
 * Refined luxury aesthetic with generous spacing and purposeful hierarchy.
 */

import React, { useState } from 'react';
import { Athlete } from './types';
import { Copy, Check, Play, ExternalLink } from 'lucide-react';

interface ScoutHeroCardProps {
    athlete: Athlete;
}

export const ScoutHeroCard: React.FC<ScoutHeroCardProps> = ({ athlete }) => {
    const [copied, setCopied] = useState(false);

    const summary = athlete.ai.quickSummary || athlete.scores.notes ||
        `${athlete.cohort} ${athlete.position.primary} from ${athlete.citizenship}.`;

    const handleCopy = () => {
        const text = [
            athlete.fullName,
            athlete.cohort === 'Historic' ? 'Graduate' : athlete.cohort,
            `${athlete.strongFoot} footed`,
            `Position: ${athlete.position.primary}${athlete.position.secondary ? `, ${athlete.position.secondary}` : ''}`,
            `Profile: ${athlete.links.profile || ''}`,
            `Video: ${athlete.links.highlightVideo || ''}`,
            `Major: ${athlete.academic.major || 'Undecided'}`,
            athlete.academic.toefl ? `TOEFL: ${athlete.academic.toefl}` : null,
            `Budget: ${athlete.budget.max > 0 ? `$${(athlete.budget.max/1000).toFixed(0)}k` : 'Full Scholarship'}`
        ].filter(Boolean).join('\n');
        navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    const hasVideo = !!athlete.links.highlightVideo;
    const hasProfile = !!athlete.links.profile;

    return (
        <div className="relative overflow-hidden rounded-lg bg-[var(--fm-bg-secondary)] border border-[var(--fm-border)]">
            {/* Subtle top accent line */}
            <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-[var(--fm-border)] to-transparent" />

            {/* Content */}
            <div className="p-8">
                {/* AI Summary */}
                <p className="text-base text-slate-300 leading-relaxed font-light">
                    {summary}
                </p>

                {/* Strength Tags */}
                {athlete.ai.strengths.length > 0 && (
                    <div className="flex flex-wrap gap-2.5 mt-6">
                        {athlete.ai.strengths.slice(0, 4).map(s => (
                            <span
                                key={s}
                                className="text-[10px] uppercase font-semibold tracking-wider text-[var(--fm-pink)] bg-[var(--fm-pink-dim)] px-3 py-1.5 rounded-full border border-[var(--fm-pink)]/30"
                            >
                                {s}
                            </span>
                        ))}
                    </div>
                )}

                {/* Divider */}
                <div className="my-8 h-px bg-[var(--fm-border)]" />

                {/* Key Stats - 4-Column Layout */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-6">
                    <StatBlock label="Position" value={athlete.position.primary} />
                    <StatBlock label="Country" value={athlete.citizenship || '—'} />
                    <StatBlock label="Major" value={athlete.academic.major || 'Undecided'} />
                    <StatBlock
                        label="Budget"
                        value={athlete.budget.max > 0 ? `$${(athlete.budget.max/1000).toFixed(0)}k/yr` : 'Full Scholarship'}
                        accent="emerald"
                    />
                </div>
            </div>

            {/* Actions Footer */}
            <div className="px-6 py-4 bg-[var(--fm-bg-tertiary)] border-t border-[var(--fm-border)] flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <ActionLink
                        href={athlete.links.highlightVideo}
                        icon={<Play size={14} />}
                        label="Watch Video"
                        active={hasVideo}
                        accent
                    />
                    <ActionLink
                        href={athlete.links.profile}
                        icon={<ExternalLink size={14} />}
                        label="Full Profile"
                        active={hasProfile}
                    />
                </div>

                <button
                    onClick={handleCopy}
                    className="flex items-center gap-2 text-xs font-medium text-slate-500 hover:text-slate-300 transition-colors duration-200"
                >
                    {copied ? (
                        <>
                            <Check size={14} className="text-[var(--fm-green)]" />
                            <span className="text-[var(--fm-green)]">Copied</span>
                        </>
                    ) : (
                        <>
                            <Copy size={14} />
                            <span>Copy Info</span>
                        </>
                    )}
                </button>
            </div>
        </div>
    );
};

// --- Sub-components ---

const StatBlock: React.FC<{
    label: string;
    value: string;
    accent?: 'emerald' | 'indigo'
}> = ({ label, value, accent }) => (
    <div className="space-y-1.5">
        <span className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold block">
            {label}
        </span>
        <span className={`text-sm font-medium block truncate ${
            accent === 'emerald' ? 'text-[var(--fm-green)]' :
            accent === 'indigo' ? 'text-[var(--fm-pink)]' :
            'text-slate-200'
        }`}>
            {value}
        </span>
    </div>
);

const ActionLink: React.FC<{
    href?: string;
    icon: React.ReactNode;
    label: string;
    active: boolean;
    accent?: boolean;
}> = ({ href, icon, label, active, accent }) => {
    const baseStyles = "flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg transition-all duration-200";
    const activeStyles = accent
        ? "bg-[var(--fm-pink-dim)] text-[var(--fm-pink)] hover:bg-[var(--fm-pink)]/25 border border-[var(--fm-pink)]/30"
        : "bg-[var(--fm-bg-tertiary)] text-slate-300 hover:bg-[var(--fm-bg-secondary)] border border-[var(--fm-border)]";
    const inactiveStyles = "bg-[var(--fm-bg-primary)] text-slate-600 cursor-not-allowed border border-[var(--fm-border)]";

    return (
        <a
            href={active ? href : '#'}
            target="_blank"
            rel="noreferrer"
            className={`${baseStyles} ${active ? activeStyles : inactiveStyles}`}
            onClick={(e) => !active && e.preventDefault()}
        >
            {icon}
            {label}
        </a>
    );
};
