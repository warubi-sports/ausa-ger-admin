/**
 * OverviewTab - Main athlete overview with scores and insights
 *
 * Displays ScoutHeroCard, ScoreCard, SmartLogWidget, ComparablesWidget,
 * and career consistency timeline.
 */

import React from 'react';
import { Trophy, Activity, Bot, Loader2, Sparkles } from 'lucide-react';
import { Athlete } from '../../types';
import { ScoreCard } from '../../ScoreCard';
import { ScoutHeroCard } from '../../ScoutHeroCard';
import { StatsTimeline } from '../../StatsTimeline';
import { ComparablesWidget } from '../../ComparablesWidget';
import { SmartLogWidget } from '../../SmartLogWidget';
import { InfoTooltip } from '../../InfoTooltip';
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
}

// Format relative time (e.g., "2 hours ago", "3 days ago")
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
}) => {
    return (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
            {/* Placed Banner */}
            {isPlaced && (
                <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-4 flex items-center gap-4">
                    <div className="bg-amber-500/20 p-2.5 rounded-lg text-amber-400"><Trophy size={18}/></div>
                    <div>
                        <div className="font-semibold text-amber-400">Successfully Placed at {athlete.commitment?.university}</div>
                        <div className="text-xs text-amber-300/60 mt-0.5">Start Date: {athlete.placement.season} • Division: {athlete.commitment?.division}</div>
                    </div>
                </div>
            )}

            {/* Highlight Video Focus Input */}
            {initialFocus === 'highlightVideo' && (
                <div className="bg-indigo-500/10 border border-indigo-500/20 p-4 rounded-xl animate-pulse">
                    <div className="text-xs text-indigo-400 uppercase font-semibold mb-2">Required: Highlight Video</div>
                    <input
                        autoFocus
                        type="text"
                        placeholder="Paste YouTube/Vimeo Link..."
                        className="w-full bg-slate-950 border border-indigo-500/50 text-white p-2.5 rounded-lg text-sm outline-none focus:border-indigo-400"
                        value={formData.links.highlightVideo || ''}
                        onChange={(e) => onInputChange('links', e.target.value, 'highlightVideo')}
                    />
                </div>
            )}

            {/* Main Content Grid */}
            <div className="grid grid-cols-5 gap-5">
                {/* Left Column - Hero Card & Scores */}
                <div className="col-span-3 space-y-5">
                    <ScoutHeroCard athlete={formData} />

                    {/* Evaluation Section */}
                    <div>
                        <h4 className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-3 flex items-center gap-2">
                            Evaluation & Grading
                        </h4>
                        <ScoreCard scores={formData.scores} onChange={onInputChange} isEditing={true} />
                    </div>
                </div>

                {/* Right Column - Smart Log */}
                <div className="col-span-2 row-span-2">
                    <div className="h-full min-h-[420px]">
                        <SmartLogWidget athlete={formData} onUpdate={onSmartLogUpdate} />
                    </div>
                </div>

                {/* Comparables */}
                <div className="col-span-3">
                    <ComparablesWidget athlete={athlete} allAthletes={allAthletes} />
                </div>
            </div>

            {/* Career Consistency */}
            <div>
                <h4 className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-3 flex items-center gap-2">
                    <Activity size={12}/> Career Consistency (4 Seasons)
                    <InfoTooltip text="Visualizes games played and minutes across the last 4 seasons to identify consistency and availability." />
                </h4>
                <div className="bg-slate-900/50 border border-slate-800/60 rounded-xl p-4 h-56">
                    <StatsTimeline history={athlete.history} />
                </div>
            </div>

            {/* AI Analysis Section */}
            <div className="bg-slate-900/50 border border-slate-800/60 rounded-xl overflow-hidden">
                <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800/40">
                    <div className="flex items-center gap-3">
                        <h4 className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider flex items-center gap-2">
                            <Bot size={12} className="text-indigo-400" /> AI Placement Analysis
                            <InfoTooltip text="AI-generated assessment of the athlete's placement potential, division fit, and key selling points for coaches." />
                        </h4>
                        {aiAnalysisAt && !loadingAi && (
                            <span className="text-[10px] text-slate-600 bg-slate-800/50 px-2 py-0.5 rounded-md">
                                {formatRelativeTime(aiAnalysisAt)}
                            </span>
                        )}
                    </div>
                    {onGenerateAIAnalysis && (
                        <button
                            onClick={onGenerateAIAnalysis}
                            disabled={loadingAi}
                            className="flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-lg bg-indigo-500/15 text-indigo-400 hover:bg-indigo-500/25 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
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
                    )}
                </div>
                <div className="p-5">
                    {loadingAi ? (
                        <div className="flex items-center justify-center py-10 text-slate-500">
                            <Loader2 size={20} className="animate-spin mr-3" />
                            <span className="text-sm">Generating AI analysis...</span>
                        </div>
                    ) : aiAnalysis ? (
                        <div
                            className="prose prose-sm prose-invert max-w-none
                                prose-headings:text-indigo-400 prose-headings:font-bold prose-headings:text-sm prose-headings:mt-4 prose-headings:mb-2
                                prose-p:text-slate-300 prose-p:leading-relaxed prose-p:my-2
                                prose-strong:text-white
                                prose-ul:my-2 prose-li:text-slate-300 prose-li:my-0.5"
                            dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(aiAnalysis) }}
                        />
                    ) : (
                        <div className="text-center py-10 text-slate-500">
                            <Bot size={28} className="mx-auto mb-3 opacity-40" />
                            <p className="text-sm">Click "Generate" to get AI-powered placement insights</p>
                            <p className="text-xs mt-1 text-slate-600">Division fit, selling points, and gaps to address</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};
