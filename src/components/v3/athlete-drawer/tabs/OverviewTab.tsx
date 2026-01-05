/**
 * OverviewTab - Premium Athlete Overview
 *
 * Spacious, elegant layout with refined visual hierarchy.
 */

import React from 'react';
import { Trophy, Activity, Bot, Loader2, Sparkles } from 'lucide-react';
import { Athlete } from '../../types';
import { ScoreCard } from '../../ScoreCard';
import { ScoutHeroCard } from '../../ScoutHeroCard';
import { StatsTimeline } from '../../StatsTimeline';
import { ComparablesWidget } from '../../ComparablesWidget';
import { SmartLogWidget } from '../../SmartLogWidget';
import DOMPurify from 'dompurify';

export interface OverviewTabProps {
    formData: Athlete;
    athlete: Athlete;
    allAthletes: Athlete[];
    initialFocus: string | null;
    isPlaced: boolean;
    onInputChange: (field: string, value: any, nestedField?: string) => void;
    onSmartLogUpdate: (updated: Athlete) => void;
    aiAnalysis?: string | null;
    aiAnalysisAt?: string | null;
    loadingAi?: boolean;
    onGenerateAIAnalysis?: () => void;
    onViewComparison?: (prospectId: string, matchId: string) => void;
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

export const OverviewTab: React.FC<OverviewTabProps> = ({
    formData,
    athlete,
    allAthletes,
    initialFocus,
    isPlaced,
    onInputChange,
    onSmartLogUpdate,
    aiAnalysis,
    aiAnalysisAt,
    loadingAi,
    onGenerateAIAnalysis,
    onViewComparison,
}) => {
    return (
        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            {/* Placed Banner */}
            {isPlaced && (
                <div className="relative overflow-hidden rounded-lg bg-amber-500/10 border border-amber-500/30 p-5">
                    <div className="absolute top-0 left-0 w-1 h-full bg-amber-500" />
                    <div className="flex items-center gap-4 pl-4">
                        <div className="p-3 rounded-lg bg-amber-500/20 text-amber-400">
                            <Trophy size={20} />
                        </div>
                        <div>
                            <h3 className="text-lg font-semibold text-amber-400">
                                Successfully Placed
                            </h3>
                            <p className="text-sm text-amber-300/60 mt-0.5">
                                {athlete.commitment?.university} • {athlete.commitment?.division} • {athlete.placement.season}
                            </p>
                        </div>
                    </div>
                </div>
            )}

            {/* Highlight Video Focus */}
            {initialFocus === 'highlightVideo' && (
                <div className="rounded-lg bg-[var(--fm-pink-dim)] border border-[var(--fm-pink)]/30 p-5 animate-pulse">
                    <label className="text-xs uppercase tracking-wider text-[var(--fm-pink)] font-semibold">
                        Required: Highlight Video
                    </label>
                    <input
                        autoFocus
                        type="text"
                        placeholder="Paste YouTube or Vimeo link..."
                        className="mt-3 w-full bg-[var(--fm-bg-primary)] border border-[var(--fm-pink)]/40 text-white px-4 py-3 rounded-lg text-sm outline-none focus:border-[var(--fm-pink)] transition-colors"
                        value={formData.links.highlightVideo || ''}
                        onChange={(e) => onInputChange('links', e.target.value, 'highlightVideo')}
                    />
                </div>
            )}

            {/* Main Content - Full Width */}
            <div className="space-y-6">
                <ScoutHeroCard athlete={formData} />

                {/* Two Column: Scores + Smart Log */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <ScoreCard scores={formData.scores} onChange={onInputChange} isEditing={true} />
                    <SmartLogWidget athlete={formData} onUpdate={onSmartLogUpdate} />
                </div>

                <ComparablesWidget athlete={athlete} allAthletes={allAthletes} onViewComparison={onViewComparison} />
            </div>

            {/* Career Consistency - Only show if athlete has history data */}
            {athlete.history && athlete.history.length > 0 && (
                <section>
                    <SectionHeader
                        icon={<Activity size={14} />}
                        title="Career Consistency"
                        subtitle={`${athlete.history.length} season${athlete.history.length !== 1 ? 's' : ''}`}
                    />
                    <div className="rounded-lg bg-[var(--fm-bg-secondary)] border border-[var(--fm-border)] p-6 h-60">
                        <StatsTimeline history={athlete.history} />
                    </div>
                </section>
            )}

            {/* AI Analysis */}
            <section>
                <div className="flex items-center justify-between mb-4">
                    <SectionHeader
                        icon={<Bot size={14} className="text-[var(--fm-pink)]" />}
                        title="AI Placement Analysis"
                        timestamp={aiAnalysisAt && !loadingAi ? formatRelativeTime(aiAnalysisAt) : undefined}
                    />
                    {onGenerateAIAnalysis && (
                        <button
                            onClick={onGenerateAIAnalysis}
                            disabled={loadingAi}
                            className="flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg bg-[var(--fm-pink-dim)] text-[var(--fm-pink)] hover:bg-[var(--fm-pink)]/25 border border-[var(--fm-pink)]/30 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200"
                        >
                            {loadingAi ? (
                                <>
                                    <Loader2 size={14} className="animate-spin" />
                                    Analyzing...
                                </>
                            ) : (
                                <>
                                    <Sparkles size={14} />
                                    {aiAnalysis ? 'Regenerate' : 'Generate Analysis'}
                                </>
                            )}
                        </button>
                    )}
                </div>

                <div className="rounded-lg bg-[var(--fm-bg-secondary)] border border-[var(--fm-border)] overflow-hidden">
                    <div className="p-6">
                        {loadingAi ? (
                            <div className="flex flex-col items-center justify-center py-16 text-slate-500">
                                <div className="relative">
                                    <Loader2 size={32} className="animate-spin text-[var(--fm-pink)]" />
                                    <div className="absolute inset-0 blur-xl bg-[var(--fm-pink)]/20" />
                                </div>
                                <p className="text-sm mt-4">Generating AI analysis...</p>
                            </div>
                        ) : aiAnalysis ? (
                            <div
                                className="prose prose-sm prose-invert max-w-none
                                    prose-headings:text-[var(--fm-pink)] prose-headings:font-semibold prose-headings:text-base prose-headings:mt-6 prose-headings:mb-3
                                    prose-p:text-slate-300 prose-p:leading-relaxed prose-p:my-3
                                    prose-strong:text-white prose-strong:font-semibold
                                    prose-ul:my-3 prose-li:text-slate-300 prose-li:my-1"
                                dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(aiAnalysis) }}
                            />
                        ) : (
                            <div className="flex flex-col items-center justify-center py-16 text-center">
                                <div className="p-4 rounded-lg bg-[var(--fm-bg-tertiary)] text-slate-600 mb-4">
                                    <Bot size={32} />
                                </div>
                                <p className="text-sm text-slate-400 font-medium">
                                    Generate AI-powered placement insights
                                </p>
                                <p className="text-xs text-slate-600 mt-1.5 max-w-xs">
                                    Division fit assessment, key selling points, and profile gaps
                                </p>
                            </div>
                        )}
                    </div>
                </div>
            </section>
        </div>
    );
};

// --- Section Header ---

const SectionHeader: React.FC<{
    icon: React.ReactNode;
    title: string;
    subtitle?: string;
    timestamp?: string;
}> = ({ icon, title, subtitle, timestamp }) => (
    <div className="flex items-center gap-3 mb-4">
        <span className="text-slate-500">{icon}</span>
        <h3 className="text-[11px] uppercase tracking-wider text-slate-500 font-semibold">
            {title}
        </h3>
        {subtitle && (
            <span className="text-[10px] text-slate-600 bg-[var(--fm-bg-tertiary)] px-2 py-0.5 rounded">
                {subtitle}
            </span>
        )}
        {timestamp && (
            <span className="text-[10px] text-slate-600 bg-[var(--fm-bg-tertiary)] px-2 py-0.5 rounded">
                {timestamp}
            </span>
        )}
    </div>
);
