/**
 * OverviewTab - FM-Style Athlete Overview
 *
 * Premium layout with FM panel depth, chunky score bars,
 * and proper visual hierarchy.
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
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
            {/* Placed Banner */}
            {isPlaced && (
                <div className="
                    relative overflow-hidden rounded-lg
                    bg-gradient-to-r from-amber-500/10 to-amber-600/5
                    border border-amber-500/30
                    shadow-[0_0_20px_rgba(245,158,11,0.1)]
                ">
                    <div className="absolute top-0 left-0 w-1 h-full bg-gradient-to-b from-amber-400 to-amber-600" />
                    <div className="flex items-center gap-4 p-6 pl-7">
                        <div className="
                            p-3 rounded-lg
                            bg-amber-500/20 text-amber-400
                            shadow-[inset_0_2px_4px_rgba(0,0,0,0.2)]
                        ">
                            <Trophy size={20} />
                        </div>
                        <div>
                            <h3 className="text-base font-semibold text-amber-400">
                                Successfully Placed
                            </h3>
                            <p className="text-[12px] text-amber-300/60 mt-0.5">
                                {athlete.commitment?.university} • {athlete.commitment?.division} • {athlete.placement.season}
                            </p>
                        </div>
                    </div>
                </div>
            )}

            {/* Highlight Video Focus */}
            {initialFocus === 'highlightVideo' && (
                <div className="
                    rounded-lg bg-[var(--fm-pink)]/10
                    border border-[var(--fm-pink)]/30 p-5
                    animate-pulse
                ">
                    <label className="text-[10px] uppercase tracking-widest text-[var(--fm-pink)] font-bold">
                        Required: Highlight Video
                    </label>
                    <input
                        autoFocus
                        type="text"
                        placeholder="Paste YouTube or Vimeo link..."
                        className="
                            mt-3 w-full bg-[var(--fm-bg-header)]
                            border border-[var(--fm-pink)]/40 text-white
                            px-4 py-3 rounded text-sm
                            outline-none focus:border-[var(--fm-pink)]
                            shadow-[inset_0_2px_4px_rgba(0,0,0,0.3)]
                            transition-colors
                        "
                        value={formData.links.highlightVideo || ''}
                        onChange={(e) => onInputChange('links', e.target.value, 'highlightVideo')}
                    />
                </div>
            )}

            {/* Scout Hero Card */}
            <ScoutHeroCard athlete={formData} />

            {/* Two Column: Scores + Smart Log */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
                <ScoreCard scores={formData.scores} onChange={onInputChange} isEditing={true} />
                <SmartLogWidget athlete={formData} onUpdate={onSmartLogUpdate} />
            </div>

            {/* Comparable Alumni */}
            <ComparablesWidget athlete={athlete} allAthletes={allAthletes} onViewComparison={onViewComparison} />

            {/* Career Consistency */}
            {athlete.history && athlete.history.length > 0 && (
                <section>
                    <FMSectionHeader
                        icon={<Activity size={14} />}
                        title="Career Consistency"
                        badge={`${athlete.history.length} season${athlete.history.length !== 1 ? 's' : ''}`}
                    />
                    <div className="
                        rounded-lg overflow-hidden h-60
                        bg-gradient-to-b from-[var(--fm-bg-secondary)] to-[var(--fm-bg-primary)]
                        border border-[var(--fm-border)]
                        shadow-[0_4px_20px_rgba(0,0,0,0.4),inset_0_1px_0_rgba(255,255,255,0.03)]
                        p-6
                    ">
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
                                className="
                                    flex items-center gap-2 px-4 py-2
                                    text-[10px] font-bold uppercase tracking-wider rounded
                                    bg-[var(--fm-pink)]/15 text-[var(--fm-pink)]
                                    hover:bg-[var(--fm-pink)]/25
                                    border border-[var(--fm-pink)]/30
                                    disabled:opacity-50 disabled:cursor-not-allowed
                                    transition-all duration-200
                                "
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

                <div className="
                    rounded-lg overflow-hidden
                    bg-gradient-to-b from-[var(--fm-bg-secondary)] to-[var(--fm-bg-primary)]
                    border border-[var(--fm-border)]
                    shadow-[0_4px_20px_rgba(0,0,0,0.4),inset_0_1px_0_rgba(255,255,255,0.03)]
                ">
                    <div className="p-7">
                        {loadingAi ? (
                            <div className="flex flex-col items-center justify-center py-16 text-slate-500">
                                <div className="relative">
                                    <Loader2 size={32} className="animate-spin text-[var(--fm-pink)]" />
                                    <div className="absolute inset-0 blur-xl bg-[var(--fm-pink)]/20" />
                                </div>
                                <p className="text-[12px] mt-4">Generating AI analysis...</p>
                            </div>
                        ) : aiAnalysis ? (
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
                                dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(aiAnalysis) }}
                            />
                        ) : (
                            <div className="flex flex-col items-center justify-center py-16 text-center">
                                <div className="
                                    p-4 rounded-lg
                                    bg-[var(--fm-bg-header)] text-slate-600
                                    shadow-[inset_0_2px_4px_rgba(0,0,0,0.4)]
                                    mb-4
                                ">
                                    <Bot size={32} />
                                </div>
                                <p className="text-[13px] text-slate-400 font-medium">
                                    Generate AI-powered placement insights
                                </p>
                                <p className="text-[11px] text-slate-600 mt-1.5 max-w-xs">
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

// --- FM Section Header ---

const FMSectionHeader: React.FC<{
    icon: React.ReactNode;
    title: string;
    badge?: string;
    timestamp?: string;
    action?: React.ReactNode;
}> = ({ icon, title, badge, timestamp, action }) => (
    <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2.5">
            <span className="text-[var(--fm-pink)]">{icon}</span>
            <h3 className="text-[10px] uppercase tracking-widest font-bold text-slate-400">
                {title}
            </h3>
            {badge && (
                <span className="
                    text-[9px] font-medium text-slate-600
                    bg-[var(--fm-bg-tertiary)] px-2 py-0.5 rounded
                ">
                    {badge}
                </span>
            )}
            {timestamp && (
                <span className="text-[9px] text-slate-600">
                    {timestamp}
                </span>
            )}
        </div>
        {action}
    </div>
);
