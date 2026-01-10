/**
 * OverviewTab - FM-Style Athlete Overview
 *
 * Uses drawer__* CSS classes for consistent spacing.
 * Premium layout with FM panel depth, chunky score bars,
 * and proper visual hierarchy.
 *
 * Note: AI analysis HTML is sanitized with DOMPurify before rendering.
 */

import React, { useMemo } from 'react';
import { Trophy, Activity, Bot, Loader2, Sparkles } from 'lucide-react';
import { Athlete } from '../../types';
import { ScoreCard } from '../../ScoreCard';
import { ScoutHeroCard } from '../../ScoutHeroCard';
import { StatsTimeline } from '../../StatsTimeline';
import { ComparablesWidget } from '../../ComparablesWidget';
import { SmartLogWidget } from '../../SmartLogWidget';
import { PlacementProbabilityCard } from '../../PlacementProbabilityCard';
import { BudgetCard } from '../components';
import { type ScoreBreakdown } from '../../ui';
import { type AthleticBreakdown } from '../../types';
import DOMPurify from 'dompurify';

export interface OverviewTabProps {
    formData: Athlete;
    athlete: Athlete;
    allAthletes: Athlete[];
    initialFocus: string | null;
    isPlaced: boolean;
    onInputChange: (field: string, value: any, nestedField?: string) => void;
    onQuickSave: (field: string, value: any, nestedField?: string) => Promise<void>;
    onSmartLogUpdate: (updated: Athlete) => void;
    aiAnalysis?: string | null;
    aiAnalysisAt?: string | null;
    loadingAi?: boolean;
    onGenerateAIAnalysis?: () => void;
    onViewComparison?: (prospectId: string, matchId: string) => void;
    athleticBreakdown?: AthleticBreakdown;  // Score breakdown for tooltip
}

const formatRelativeTime = (dateString: string | null): string => {
    if (!dateString) return '';
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
};

// Sanitize AI-generated HTML content
const sanitizeHtml = (html: string): string => DOMPurify.sanitize(html);

export const OverviewTab: React.FC<OverviewTabProps> = ({
    formData,
    athlete,
    allAthletes,
    initialFocus,
    isPlaced,
    onInputChange,
    onQuickSave,
    onSmartLogUpdate,
    aiAnalysis,
    aiAnalysisAt,
    loadingAi,
    onGenerateAIAnalysis,
    onViewComparison,
    athleticBreakdown: athleticBreakdownProp,
}) => {
    // Debug: Log athleticBreakdownProp
    console.log('[OverviewTab] athleticBreakdownProp received:', athleticBreakdownProp);

    // Pre-sanitize AI content
    const sanitizedAnalysis = aiAnalysis ? sanitizeHtml(aiAnalysis) : null;

    // Convert AthleticBreakdown to ScoreBreakdown format for tooltip
    const athleticBreakdown = useMemo((): ScoreBreakdown | undefined => {
        console.log('[OverviewTab useMemo] athleticBreakdownProp:', athleticBreakdownProp);
        if (!athleticBreakdownProp) return undefined;

        const result = {
            base: athleticBreakdownProp.base * 10,  // Scale to 0-100 for display
            statsModifier: athleticBreakdownProp.leagueBonus * 10,  // League bonus as modifier
            heightBonus: athleticBreakdownProp.physicalBonus * 10,  // Physical includes height
            speedBonus: athleticBreakdownProp.dominanceBonus * 10,  // Dominance as speed-like bonus
            source: 'calculated' as const,
            explanation: `Base ${athleticBreakdownProp.base.toFixed(1)} + League ${athleticBreakdownProp.leagueBonus >= 0 ? '+' : ''}${athleticBreakdownProp.leagueBonus.toFixed(1)} + Physical ${athleticBreakdownProp.physicalBonus >= 0 ? '+' : ''}${athleticBreakdownProp.physicalBonus.toFixed(1)} + Dominance ${athleticBreakdownProp.dominanceBonus >= 0 ? '+' : ''}${athleticBreakdownProp.dominanceBonus.toFixed(1)}`
        };
        console.log('[OverviewTab useMemo] returning:', result);
        return result;
    }, [athleticBreakdownProp]);

    return (
        <div className="drawer__tab-content">
            {/* Placed Banner */}
            {isPlaced && (
                <div className="drawer__banner drawer__banner--warning">
                    <div className="drawer__banner-icon drawer__banner-icon--warning">
                        <Trophy size={20} />
                    </div>
                    <div className="drawer__banner-content">
                        <h3>Successfully Placed</h3>
                        <p>
                            {athlete.commitment?.university} • {athlete.commitment?.division} • {athlete.placement.season}
                        </p>
                    </div>
                </div>
            )}

            {/* Highlight Video Focus */}
            {initialFocus === 'highlightVideo' && (
                <div className="drawer__card" style={{ borderColor: 'var(--fm-pink)', animation: 'pulse 2s infinite' }}>
                    <div className="drawer__card-body">
                        <label className="drawer__section-title" style={{ color: 'var(--fm-pink)' }}>
                            Required: Highlight Video
                        </label>
                        <input
                            autoFocus
                            type="text"
                            placeholder="Paste YouTube or Vimeo link..."
                            className="drawer__field-input"
                            style={{ marginTop: 'var(--space-md)', borderColor: 'rgba(236, 72, 153, 0.4)' }}
                            value={formData.links.highlightVideo || ''}
                            onChange={(e) => onInputChange('links', e.target.value, 'highlightVideo')}
                        />
                    </div>
                </div>
            )}

            {/* Scout Hero Card */}
            <ScoutHeroCard
                athlete={formData}
                onUpdateLink={async (dbField, value) => {
                    await onQuickSave(dbField, value);
                }}
            />

            {/* Budget Card - Prominent display with gap indicator */}
            <BudgetCard
                budget={formData.budget || { min: 0, max: 0, selfReported: 0 }}
                onSave={onQuickSave}
            />

            {/* Two Column: Scores + Smart Log */}
            <div className="drawer__two-col">
                <ScoreCard scores={formData.scores} onChange={onInputChange} isEditing={true} athleticBreakdown={athleticBreakdown} />
                <SmartLogWidget athlete={formData} onUpdate={onSmartLogUpdate} />
            </div>

            {/* Comparable Alumni */}
            <ComparablesWidget athlete={athlete} allAthletes={allAthletes} onViewComparison={onViewComparison} />

            {/* Placement Probability - Only for non-placed athletes */}
            {!isPlaced && (
                <PlacementProbabilityCard athlete={athlete} onViewComparison={onViewComparison} />
            )}

            {/* Career Consistency */}
            {athlete.history && athlete.history.length > 0 && (
                <section>
                    <FMSectionHeader
                        icon={<Activity size={14} />}
                        title="Career Consistency"
                        badge={`${athlete.history.length} season${athlete.history.length !== 1 ? 's' : ''}`}
                    />
                    <div className="drawer__card" style={{ height: '240px' }}>
                        <StatsTimeline history={athlete.history} />
                    </div>
                </section>
            )}

            {/* AI Placement Analysis */}
            <section>
                <FMSectionHeader
                    icon={<Bot size={14} />}
                    title="AI Placement Analysis"
                    timestamp={aiAnalysisAt && !loadingAi ? formatRelativeTime(aiAnalysisAt) : undefined}
                    action={
                        onGenerateAIAnalysis && (
                            <button
                                onClick={onGenerateAIAnalysis}
                                disabled={loadingAi}
                                className="drawer__btn-action"
                            >
                                {loadingAi ? (
                                    <>
                                        <Loader2 size={12} className="animate-spin" />
                                        Analyzing...
                                    </>
                                ) : (
                                    <>
                                        <Sparkles size={12} />
                                        {aiAnalysis ? 'Regenerate' : 'Generate'}
                                    </>
                                )}
                            </button>
                        )
                    }
                />

                <div className="drawer__card">
                    <div className="drawer__card-body">
                        {loadingAi ? (
                            <AILoadingState />
                        ) : sanitizedAnalysis ? (
                            <AIAnalysisContent html={sanitizedAnalysis} />
                        ) : (
                            <AIEmptyState />
                        )}
                    </div>
                </div>
            </section>
        </div>
    );
};

// --- Sub-components ---

const AILoadingState: React.FC = () => (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 'var(--space-3xl) 0', color: 'var(--fm-text-muted)' }}>
        <div style={{ position: 'relative' }}>
            <Loader2 size={32} className="animate-spin" style={{ color: 'var(--fm-pink)' }} />
            <div style={{ position: 'absolute', inset: 0, filter: 'blur(16px)', background: 'rgba(236, 72, 153, 0.2)' }} />
        </div>
        <p style={{ fontSize: '0.75rem', marginTop: 'var(--space-lg)' }}>Generating AI analysis...</p>
    </div>
);

const AIAnalysisContent: React.FC<{ html: string }> = ({ html }) => (
    <div
        className="
            prose prose-sm prose-invert max-w-none
            prose-headings:text-[var(--fm-pink)]
            prose-headings:font-bold
            prose-headings:text-sm
            prose-headings:uppercase
            prose-headings:tracking-wider
            prose-headings:mt-6
            prose-headings:mb-3
            prose-headings:pb-2
            prose-headings:border-b
            prose-headings:border-[var(--fm-border)]/50
            prose-p:text-slate-300
            prose-p:text-[13px]
            prose-p:leading-relaxed
            prose-p:my-3
            prose-strong:text-white
            prose-strong:font-semibold
            prose-ul:my-3
            prose-li:text-slate-300
            prose-li:text-[13px]
            prose-li:my-1
            prose-li:marker:text-[var(--fm-pink)]
        "
        dangerouslySetInnerHTML={{ __html: html }}
    />
);

const AIEmptyState: React.FC = () => (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 'var(--space-3xl) 0', textAlign: 'center' }}>
        <div style={{ padding: 'var(--space-xl)', borderRadius: 'var(--radius-lg)', background: 'var(--fm-bg-header)', color: 'var(--fm-text-muted)', boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.4)' }}>
            <Bot size={32} />
        </div>
        <p style={{ fontSize: '0.8125rem', color: 'var(--fm-text-secondary)', fontWeight: 500, marginTop: 'var(--space-lg)' }}>
            Generate AI-powered placement insights
        </p>
        <p style={{ fontSize: '0.6875rem', color: 'var(--fm-text-muted)', maxWidth: '280px', marginTop: 'var(--space-xs)' }}>
            Division fit assessment, key selling points, and profile gaps
        </p>
    </div>
);

// --- FM Section Header ---
const FMSectionHeader: React.FC<{
    icon: React.ReactNode;
    title: string;
    badge?: string;
    timestamp?: string;
    action?: React.ReactNode;
}> = ({ icon, title, badge, timestamp, action }) => (
    <div className="drawer__section-between">
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-sm)' }}>
            <span style={{ color: 'var(--fm-pink)' }}>{icon}</span>
            <h3 className="drawer__section-title">{title}</h3>
            {badge && (
                <span style={{
                    fontSize: '0.5625rem',
                    fontWeight: 500,
                    color: 'var(--fm-text-muted)',
                    background: 'var(--fm-bg-tertiary)',
                    padding: 'var(--space-xs) var(--space-sm)',
                    borderRadius: 'var(--radius-sm)',
                }}>
                    {badge}
                </span>
            )}
            {timestamp && (
                <span style={{ fontSize: '0.5625rem', color: 'var(--fm-text-muted)' }}>{timestamp}</span>
            )}
        </div>
        {action}
    </div>
);
