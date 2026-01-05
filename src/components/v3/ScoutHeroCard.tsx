/**
 * ScoutHeroCard - FM-Style Athlete Summary
 *
 * Uses drawer__* CSS classes for consistent spacing.
 * Premium card with FM depth, stat blocks with inner shadows.
 */

import React, { useState } from 'react';
import { Athlete } from './types';
import { Copy, Check, Play, ExternalLink } from 'lucide-react';
import { FMStatBlock, FMPanel } from './ui';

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
        <FMPanel noPadding className="drawer__hero">
            {/* Subtle top accent glow */}
            <div className="drawer__hero-glow" />

            {/* Content */}
            <div className="drawer__card-body">
                {/* AI Summary */}
                <p className="drawer__hero-summary">
                    {summary}
                </p>

                {/* Strength Tags */}
                {athlete.ai.strengths.length > 0 && (
                    <div className="drawer__hero-tags">
                        {athlete.ai.strengths.slice(0, 4).map(s => (
                            <span key={s} className="drawer__hero-tag">
                                {s}
                            </span>
                        ))}
                    </div>
                )}

                {/* Divider */}
                <div className="drawer__hero-divider" />

                {/* Key Stats - FM Stat Blocks */}
                <div className="drawer__grid drawer__grid--4">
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
            <div className="drawer__actions">
                <div className="drawer__action-group">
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
                    className={`drawer__copy-btn ${copied ? 'drawer__copy-btn--success' : ''}`}
                >
                    {copied ? (
                        <>
                            <Check size={13} />
                            <span>Copied</span>
                        </>
                    ) : (
                        <>
                            <Copy size={13} />
                            <span>Copy Info</span>
                        </>
                    )}
                </button>
            </div>
        </FMPanel>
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
    const stateClass = !active
        ? 'drawer__action-btn--disabled'
        : accent
            ? 'drawer__action-btn--primary'
            : 'drawer__action-btn--secondary';

    return (
        <a
            href={active ? href : '#'}
            target="_blank"
            rel="noreferrer"
            className={`drawer__action-btn ${stateClass}`}
            onClick={(e) => !active && e.preventDefault()}
        >
            {icon}
            {label}
        </a>
    );
};
