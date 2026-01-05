/**
 * ScoutHeroCard - FM-Style Athlete Summary
 *
 * Premium card with FM depth, stat blocks with inner shadows,
 * and refined visual hierarchy.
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
        <div className="
            relative overflow-hidden rounded-lg
            bg-gradient-to-b from-[var(--fm-bg-secondary)] to-[var(--fm-bg-primary)]
            border border-[var(--fm-border)]
            shadow-[0_4px_20px_rgba(0,0,0,0.4),inset_0_1px_0_rgba(255,255,255,0.03)]
        ">
            {/* Subtle top accent glow */}
            <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-[var(--fm-pink)]/30 to-transparent" />

            {/* Content */}
            <div className="p-6">
                {/* AI Summary */}
                <p className="text-[15px] text-slate-300 leading-relaxed">
                    {summary}
                </p>

                {/* Strength Tags */}
                {athlete.ai.strengths.length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-5">
                        {athlete.ai.strengths.slice(0, 4).map(s => (
                            <span
                                key={s}
                                className="
                                    text-[9px] uppercase font-bold tracking-widest
                                    text-[var(--fm-pink)] bg-[var(--fm-pink)]/10
                                    px-3 py-1.5 rounded
                                    border border-[var(--fm-pink)]/25
                                    shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]
                                "
                            >
                                {s}
                            </span>
                        ))}
                    </div>
                )}

                {/* Divider */}
                <div className="my-6 h-px bg-gradient-to-r from-transparent via-[var(--fm-border)] to-transparent" />

                {/* Key Stats - FM Stat Blocks */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    <FMStatBlock label="Position" value={athlete.position.primary} />
                    <FMStatBlock label="Country" value={athlete.citizenship || '—'} />
                    <FMStatBlock label="Major" value={athlete.academic.major || 'Undecided'} />
                    <FMStatBlock
                        label="Budget"
                        value={athlete.budget.max > 0 ? `$${(athlete.budget.max/1000).toFixed(0)}k/yr` : 'Full Scholarship'}
                        accent="cyan"
                    />
                </div>
            </div>

            {/* Actions Footer */}
            <div className="
                px-6 py-4
                bg-[var(--fm-bg-header)]
                border-t border-[var(--fm-border)]
                flex items-center justify-between
            ">
                <div className="flex items-center gap-2.5">
                    <ActionLink
                        href={athlete.links.highlightVideo}
                        icon={<Play size={13} />}
                        label="Watch Video"
                        active={hasVideo}
                        accent
                    />
                    <ActionLink
                        href={athlete.links.profile}
                        icon={<ExternalLink size={13} />}
                        label="Full Profile"
                        active={hasProfile}
                    />
                </div>

                <button
                    onClick={handleCopy}
                    className="
                        flex items-center gap-2
                        text-[11px] font-medium text-slate-500
                        hover:text-slate-300 transition-colors duration-200
                        px-3 py-1.5 rounded
                        hover:bg-[var(--fm-bg-tertiary)]
                    "
                >
                    {copied ? (
                        <>
                            <Check size={13} className="text-[var(--fm-green)]" />
                            <span className="text-[var(--fm-green)]">Copied</span>
                        </>
                    ) : (
                        <>
                            <Copy size={13} />
                            <span>Copy Info</span>
                        </>
                    )}
                </button>
            </div>
        </div>
    );
};

// --- FM Stat Block (inline) ---

const FMStatBlock: React.FC<{
    label: string;
    value: string;
    accent?: 'cyan' | 'pink' | 'green';
}> = ({ label, value, accent }) => {
    const accentColors = {
        cyan: 'text-[var(--fm-cyan)]',
        pink: 'text-[var(--fm-pink)]',
        green: 'text-[var(--fm-green)]',
    };

    return (
        <div className="
            bg-[var(--fm-bg-secondary)]
            border border-[var(--fm-border)]
            rounded
            px-4 py-3.5
            min-h-[68px]
            shadow-[inset_0_2px_4px_rgba(0,0,0,0.3)]
        ">
            <span className="
                text-[9px] uppercase tracking-widest
                text-slate-500 font-semibold
                block mb-0.5
            ">
                {label}
            </span>
            <span className={`
                text-[13px] font-medium
                ${accent ? accentColors[accent] : 'text-slate-200'}
                block truncate
            `}>
                {value}
            </span>
        </div>
    );
};

// --- Action Link ---

const ActionLink: React.FC<{
    href?: string;
    icon: React.ReactNode;
    label: string;
    active: boolean;
    accent?: boolean;
}> = ({ href, icon, label, active, accent }) => {
    const baseStyles = "flex items-center gap-1.5 px-3 py-2 text-[11px] font-medium rounded transition-all duration-200";
    const activeStyles = accent
        ? "bg-[var(--fm-pink)]/15 text-[var(--fm-pink)] hover:bg-[var(--fm-pink)]/25 border border-[var(--fm-pink)]/30"
        : "bg-[var(--fm-bg-tertiary)] text-slate-300 hover:bg-[var(--fm-bg-secondary)] border border-[var(--fm-border)]";
    const inactiveStyles = "bg-[var(--fm-bg-primary)] text-slate-600 cursor-not-allowed border border-[var(--fm-border)]/50";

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
